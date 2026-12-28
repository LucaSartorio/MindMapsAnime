# Social cloud worker

One container that makes one finished video from one request: original render, voice, subtitles, checks, saved results. It
runs the engine that already exists ([render](SOCIAL_ENGINE.md), [script](SOCIAL_NARRATION_CONTRACT.md), [voice and
subtitles](SOCIAL_MEDIA_ENGINE.md)); this layer only adds what a machine that can disappear needs.

> **State: prepared and tested on a local machine, not deployed.** Nobody has run it on Google Cloud yet, no resource has been
> created, and production still renders on GitHub Actions. The two lanes that exist (`shadow`, `benchmark`) are for tests.

- [How it works](#how-it-works) · [Request](#request) · [Storage](#storage) · [Failures](#failures) · [Container](#container)
- [Configuration](#configuration) · [Quality](#quality) · [Measurements](#measurements) · [Costs](#costs)
- [Set up Google Cloud](#set-up-google-cloud) · [Shadow test](#shadow-test) · [Activation and rollback](#activation-and-rollback)
- [Security](#security) · [Tests](#tests) · [Troubleshooting](#troubleshooting) · [Limits](#limits)

## How it works

```
submit (person or, later, a workflow)                       Google Cloud
  content JSON ─► request with hashes ─► bucket ─► Cloud Run job, one request each
                                                   1 check request, data, machine, daily limit
                                                   2 lock the render, bring back finished stages
                                                   3 render      social:render:queue, private folder   ─► saved
                                                   4 voice · audio · narrated · subtitles · final · validate
                                                                 media engine, each stage             ─► saved
                                                   5 result.json (only if every check passed), report, unlock
  fetch ◄──────────────────────────────────────── bucket
```

| File (`tools/social-engine/cloud/`) | Does |
| --- | --- |
| `config.ts` | lanes, machine sizes, limits, exit codes |
| `request.ts` | the contract: write, check, compare with the data in the image |
| `job.ts` | the whole run and its report |
| `render.ts` | starts `social:render:queue` for one content in a private folder |
| `checkpoint.ts`, `lease.ts` | finished stages, lock |
| `store.ts`, `gcs.ts` | folder or Cloud Storage bucket, same interface |
| `compare.ts`, `summary.ts`, `metrics.ts`, `log.ts` | two videos side by side, monthly totals, CPU and memory, events |
| `Dockerfile`, `smoke.sh`, `infra/` | container, its check, Google Cloud commands |

**The repository stays the only source of truth.** The worker reads a request and writes a results folder. It does not
read or write queue, history, catalog, receipts or publication state, does not choose a content and does not publish.

**One job instead of two.** Render and voice in the same run is the simplest path: one start, no hand-over, and the render is
saved before the voice begins, so a failure in the second half never repeats the first. The two halves can still run apart:
`--mode render`, then `--mode media`, or `--mode media` on a video made by GitHub Actions.

## Request

Written by `submit`, stored as `requests/<id>.json`, never changed. At most 64 KB, unknown fields refused.

| Field | |
| --- | --- |
| `contract` | `cloud-job/1` |
| `requestId` | `job-` + hash of everything else: a changed request no longer matches its name |
| `correlationId`, `createdAt` | to find the run of the caller |
| `mode` | `full` · `render` · `media` · `validate` |
| `lane` | `shadow` (results shared by equal requests) · `benchmark` (always from nothing) |
| `profile` | `cpu2-mem2` (voice only) · `cpu2-mem4` · `cpu4-mem8` |
| `dryRun` | checks everything, writes nothing |
| `renderId`, `contentId`, `locale`, `template` | must agree with each other and with the content |
| `sourceCommit` | commit of the data and code that wrote the request |
| `source` | **content**: the queue JSON + SHA-256 of data drawn, assets, script, timeline · **artifact**: name, SHA-256, size of each file |

The image contains the code and the data. Before rendering, the worker computes the same four hashes from its own copy: if one
differs, the image is not of that data and the request is refused (exit 3). After rendering it checks the video's manifest
again. So a retry can never make another video, and an old image can never make an old one.

There is no field for a command, a path, a destination or a secret.

## Storage

**Cloud Storage, not Google Drive.**

| | Cloud Storage | Google Drive |
| --- | --- | --- |
| Access of the job | its own identity, no key | a service account has no space of its own: needs a Shared Drive (Workspace) or acting as a person |
| Lock and "write only if unchanged" | yes, atomic | no |
| Checksum on arrival | MD5 checked by the service, SHA-256 kept with the file | MD5 readable after |
| Interrupted upload goes on | yes | yes |
| Automatic deletion after N days | yes | no |
| Same region as the job | yes, transfer free | no |

Drive can still receive a copy of the approved videos for people, as a later step that reads from the bucket.

```
requests/<id>.json
<lane>/renders/<video name>/<key>/
  source/…              original video, manifest, script, timeline, cover: never deleted or replaced
  media/…               audio, subtitles, derivatives, reports (names in SOCIAL_MEDIA_ENGINE.md)
  state.json            finished files with their SHA-256, attempts, last outcome
  lock.json             only while a worker is on it
  result.json           only when everything is finished and valid: every file with its SHA-256
<lane>/executions/<day>/<request>.<execution>.<attempt>.json     report of each run
```

`<key>` comes from the render id and the input hashes: another version of the data gets another folder and never overwrites this
one. Two requests for the same input share the folder, and the second finds the work done.

**`result.json` is the only sign that a video may be used.** It is removed before a stage is made again, and written last.

## Failures

| Code | Meaning | Again? |
| --- | --- | --- |
| 0 | done, every check passed | nothing to do |
| 1 | malfunction, storage unreachable, render busy, daily limit reached | yes |
| 2 | wrong command | no |
| 3 | request refused: changed, other data, missing file, machine too small, 3 failed attempts | no |
| 4 | content blocked: the voice does not fit, subtitles not reliable | no |
| 5 | checks failed | no |
| 143 | stopped | yes |

- **Finished stages survive.** After the render and after each voice stage the new files go to the bucket, then `state.json`.
  The next attempt downloads them, checks each SHA-256 and goes on. A missing or damaged file makes only its stage run again.
- **Cloud Run repeats every failed task**, also when it is useless: for codes 2-5 the second attempt with the same image finds
  the outcome in `state.json` and answers it again in a second.
- **At most 3 attempts per request** (`SOCIAL_CLOUD_MAX_ATTEMPTS`), then a person must look. Kills without a word (out of memory)
  count too.
- **At most 20 runs per lane and day** (`SOCIAL_CLOUD_MAX_RUNS_PER_DAY`). At the limit the job fails and names the video that was
  not made: a limit never becomes a missing video nobody notices.
- **One worker per render.** The lock is a conditional write: only one wins. It lasts 5 minutes and is renewed every minute; a dead
  worker is replaced when it expires, or at once by the next attempt of the same execution. A worker that lost it stops writing.
- **Storage errors** 408, 429, 5xx and broken connections: 6 attempts with growing pauses; an upload goes on from the last byte
  received. 401, 403, 404 fail at once.
- **SIGTERM** (Cloud Run gives 10 seconds): programs stopped, outcome and report written, lock freed, exit 143.
- **Never a silent or partial video instead.** Without a valid voice there is no `result.json`.

### Logs and reports

One JSON object per line: `severity`, `message`, `job`, `execution`, `attempt`, `requestId`, `correlationId`, `renderId`,
`commit`, `imageCommit`, `lane`, `phase`, `status`, and per phase `seconds`, `cpuSeconds`, `peakMemoryMiB`, `cache`. In Logs Explorer:

```
resource.type="cloud_run_job" jsonPayload.renderId="character-journey:naruto:itachi-uchiha@en"
```

Each attempt also leaves `cloud-job-report/1` (phases, transfers, peak memory, seconds × machine). Totals of a month, with
failures, retries and runs that never ended:

```bash
npm run social:cloud -- report --store gs://<bucket> --month 2026-12
```

Warnings and the versions of voice, FFmpeg and engine are in the report and in `media/reports/media-manifest.json`.

## Container

`cloud/Dockerfile`, x86-64, Ubuntu 24.04.

- **Pinned**: base images by digest; Ubuntu packages from the archive as it was on a fixed day; npm by lockfile; Python packages by
  hash; Kokoro model and voices by SHA-256 (the full model, no reduced version); Chrome is the one Remotion pins.
- **Complete**: nothing is downloaded at run time. The build itself starts the voice and fails if FFmpeg, model or packages are
  not the expected ones.
- **Not root**, works with a read-only system, no capabilities, no network: only `/work` and `/tmp` are written. On Cloud Run
  files are kept in memory, so the measurements below keep them in memory too.
- **Fonts**: Liberation, Noto CJK, JetBrains Mono. Some maps have Japanese names drawn with a system font: the GitHub runner has none
  and today leaves them out; here they appear.
- **Size**: 1.0 GB to upload, about 2.1 GB unpacked: system, Chrome and fonts 0.6 GB, Node modules 0.65 GB, voice 0.75 GB, site data and
  images 40 MB.

Licences of what is redistributed inside: FFmpeg, x264 and espeak-ng are GPL, Ubuntu packages with sources in the Ubuntu
archive; Kokoro is Apache-2.0; Remotion has [its own licence](https://remotion.dev/license) (free for individuals and small
companies). The image is for private use: before giving it to others, GPL sources and notices must go with it.

Not done, on purpose: the browser bundle is built again in each run. Keeping Webpack's cache in the image would save about
15 seconds a run but add 557 MB of files.

## Configuration

| | |
| --- | --- |
| `SOCIAL_CLOUD_STORE` | `gs://bucket[/folder]` or an absolute folder |
| `SOCIAL_CLOUD_REQUEST` | request to run, set at each execution |
| `SOCIAL_RENDER_CONCURRENCY`, `SOCIAL_MEDIA_THREADS` | browser tabs and threads: the number of vCPUs |
| `SOCIAL_CLOUD_MAX_RUNS_PER_DAY`, `SOCIAL_CLOUD_MAX_ATTEMPTS` | limits, 20 and 3 |
| `SOCIAL_LOG_FORMAT=json` | events for Cloud Logging (set in the image) |

**Recommended: 2 vCPU, 4 GiB, everything in one job.** Compared on the same machine:

| | Time | vCPU-s | GiB-s | Highest memory | |
| --- | --- | --- | --- | --- | --- |
| **B, 2 vCPU · 4 GiB**, whole video (average of six) | 130 s | 260 | 521 | 2,412 MiB of 4,096 | fewest vCPU-seconds, 1.7 GiB free |
| B, 4 vCPU · 8 GiB, whole video (two of them) | 89 s | 357 | 713 | 2,537 MiB | 40% faster, 19% more vCPU-seconds than the same two at 2 |
| A, 2 vCPU · 2 GiB, voice only (heaviest video) | 71 s | 141 | 141 | 676 MiB | right if GitHub keeps rendering |
| C, two jobs: render on 2 · 4, voice on 2 · 2 (heaviest video) | 181 s | 362 | 581 | as above | two starts and a hand-over: +9% vCPU-seconds before the second start |

2 GiB can't render (the request is refused). 3 GiB would hold today's videos with 20% to spare, too little for a heavier map, and memory is
not what fills the free quota. Time is not a problem: nobody waits for a video, so the faster machine only costs more.

## Quality

Nothing in this layer changes how a video is made: resolution, frames, encoding, voice, timing, subtitles and every
threshold are the ones of the renderer and of `media/config.ts`. No setting here can lower them.

`compare` puts two results side by side: data, script, timeline, format, each frame, voice samples, level, word times, subtitles.

```bash
npm run social:cloud -- compare --render-id <id> --reference <folder> --candidate <folder>
```

Six demo videos of the voice engine, made again in the container and compared with the approved ones (2026-12-28):

| | Result |
| --- | --- |
| Data, script, timeline, format (1080×1920, 30 fps, H.264 High, frames, length) | identical, 6 of 6 |
| Word times, SRT, ASS with karaoke | identical, 6 of 6 |
| Original video, every frame | 47.5-51.8 dB on average, lowest frame 43.6 dB |
| Final video, every frame | 46.8-50.3 dB on average, lowest frame 43.3 dB |
| Voice | identical samples when the number of threads is the same |
| Level | within 0.1 LUFS and 0.1 dB |

- **Picture**: above 40 dB a difference is not visible. Looking at the frames that differ most, it is the edge of small letters and the
  typeface of the Japanese names drawn in some maps (Noto here, another font on the machine of the demos).
- **Voice**: the model adds numbers in another order with 2 or 4 threads, and a few lines change slightly (same length, same word
  times, similarity of the whole track at least 0.999). Itachi's demo was made with 4 threads: the container with 4 gives exactly those samples,
  with 2 gives exactly what the same code gives outside the container with 2. `compare` says "different" for such a line on purpose.

A real published content (Zoro vs Alphonse, rendered by GitHub before the new identity) has the same frames, format and scenes; the
picture differs because colours and logo changed in the meantime.

## Measurements

2026-12-28, 4-core Xeon 2.1 GHz, the container limited to the CPU and memory shown, swap off, files in memory. **Not Google Cloud.**
Time = life of the process; the start of the container is not in it.

| Video, 2 vCPU · 4 GiB, from nothing | Render | Voice | Final | Checks | Whole job | CPU | Highest memory | Saved |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Goku part 2, 27 s, very detailed map | 105 s | 8.9 s | 34 s | 12.6 s | **166 s** | 312 s | 2,081 MiB | 76 MB |
| Itachi, 27 s, journey | 101 s | 9.7 s | 28 s | 10.0 s | **154 s** | 287 s | 2,104 MiB | 30 MB |
| Choso, 24 s, journey | 107 s | 6.8 s | 19 s | 7.8 s | **145 s** | 272 s | 2,135 MiB | 26 MB |
| Mikasa, 24 s, guess | 98 s | 8.3 s | 17 s | 7.2 s | **134 s** | 248 s | 2,296 MiB | 23 MB |
| Ichigo vs Edward, 22 s | 63 s | 6.7 s | 14 s | 6.8 s | **94 s** | 167 s | 2,229 MiB | 19 MB |
| Gon vs Luffy, 22 s | 56 s | 5.4 s | 16 s | 7.2 s | **89 s** | 157 s | 2,412 MiB | 23 MB |

On 4 vCPU · 8 GiB: Itachi 91 s (2,537 MiB), Choso 88 s (2,509 MiB).

| Situation | |
| --- | --- |
| Voice failed after the render, same request again | 47 s instead of 154: render not repeated |
| SIGTERM after the render, same request again | exit 143, then finished without rendering again |
| Request that can't run on that machine | refused in 1.8 s |
| Browser bundle inside "render" | 18 s of it; 3.5 s with a warm Webpack cache |

## Costs

**List prices read on 2026-12-28** ([Cloud Run](https://cloud.google.com/run/pricing), [Cloud
Storage](https://cloud.google.com/storage/pricing), [Artifact Registry](https://cloud.google.com/artifact-registry/pricing)), US dollars,
region us-central1, no tax. Prices change: read them again before deciding.

| | Price | Free each month |
| --- | --- | --- |
| Cloud Run Jobs, CPU | $0.000018 per vCPU-second | 240,000 vCPU-seconds |
| Cloud Run Jobs, memory | $0.000002 per GiB-second | 450,000 GiB-seconds |
| Minimum per run | 1 minute | |
| Storage, Standard | about $0.020 per GB and month | 5 GB, only us-central1, us-east1, us-west1 |
| Storage, writes / reads | $0.005 / $0.0004 per 1,000 | 5,000 / 50,000, same regions |
| Download from Google | $0.12 per GB | 100 GB from North America |
| Artifact Registry | $0.10 per GB and month | 0.5 GB |

**The free quota belongs to the billing account**, not to the project: what other projects use is no longer there.

**Projection** from the measured times + 20 s for the start of the container (assumed). Per video: 150 s on average, 186 s for the
heaviest.

| Videos per month | vCPU-s | GiB-s | Free quota used | At list price |
| --- | --- | --- | --- | --- |
| 60 | 18,000 | 36,000 | 8% | $0.40 |
| 62 | 18,600 | 37,200 | 8% | $0.41 |
| 62, 10% repeated from the start | 20,460 | 40,920 | 9% | $0.45 |
| 62, 25% repeated from the start | 23,250 | 46,500 | 10% | $0.51 |
| 62, all like the heaviest, 25% repeated, a CPU twice as slow | 57,660 | 115,320 | 26% | $1.27 |
| 62 on 4 vCPU · 8 GiB (98 s) | 24,300 | 48,610 | 11% | $0.53 |

| Kept in the bucket, 33 MB a video | Size | List price a month | After the free 5 GB |
| --- | --- | --- | --- |
| 30 days | 2 GB | $0.04 | $0.00 |
| 90 days | 6 GB | $0.12 | $0.02 |
| 365 days | 25 GB | $0.49 | $0.39 |

Deleted objects stay 7 more days by default (soft delete), about 0.5 GB. Image: 1.0 GB, more versions share most of it: about $0.06
a month after the free 0.5 GB. Downloading every result: 2 GB, $0.24 at list price, inside the free 100 GB. Writes: about 50 a
video, 3,000 a month. Logs: a few MB, 50 GB free.

**Expected bill for 62 videos kept 30 days: about $0.80 a month at list price; about $0.06, the image, if the free quotas are not
used by anything else.** It is an estimate until a real run is measured, and it is not zero. Nothing has been spent so far.

What keeps it there without touching quality: one attempt never repeats finished work, useless retries end in a second, at most 3
attempts and 20 runs a day (at the worst, 20 heaviest videos every day use 230,640 vCPU-seconds and 461,280 GiB-seconds: about
the whole free quota, $0.02 over it), same region for
job and bucket, old images removed.

## Set up Google Cloud

By a person with access to the project. **1 changes nothing; 2 creates resources and needs the owner's approval.**

1. Inventory. Read-only; the output names accounts and resources, so keep it private.

   ```bash
   PROJECT=<project> tools/social-engine/cloud/infra/audit.sh inventory.txt
   ```

   Look for: a worker or image that already exists, a bucket to reuse, who has Owner or Editor, keys created by hand, other projects
   on the same billing account (they share the free quota).

2. Commands that would run, then the real run. What exists is not touched: a registry or a bucket that was already
   there keeps its own deletion rules, and the script says so.

   ```bash
   PROJECT=<project> tools/social-engine/cloud/infra/setup.sh
   ```

   ```bash
   PROJECT=<project> RETENTION_DAYS=30 tools/social-engine/cloud/infra/setup.sh --apply
   ```

   It makes: a private registry (old images removed, last three kept), a private bucket, an identity for the worker with
   `roles/storage.objectUser` **on that bucket only**, the image, the job (2 vCPU, 4 GiB, 45 minutes, 2 retries). Without
   `RETENTION_DAYS` nothing in the bucket is ever deleted. No scheduler and no trigger: nothing starts by itself.

3. A budget alert on the billing account (Console › Billing › Budgets), for example at $1. An alert warns, it does not stop.

4. Who starts a run needs `roles/run.jobsExecutorWithOverrides` on the job and `roles/storage.objectUser` on the bucket. If one day
   it is a GitHub workflow: Workload Identity Federation limited to this repository and to `main`, never a key file.

## Shadow test

Same content as production, another place, nothing published. Each run costs at most what [Costs](#costs) says for one video.

```bash
gcloud auth application-default login
```

```bash
export SOCIAL_CLOUD_STORE=gs://<bucket>
```

```bash
npm run social:cloud -- submit --content tools/social-engine/content/rendered/<file>.json
```

```bash
gcloud run jobs execute social-media --region us-central1 --wait --update-env-vars SOCIAL_CLOUD_REQUEST=<job-…>
```

```bash
npm run social:cloud -- fetch --request <job-…> --out tools/social-engine/output/shadow
```

Then `compare` with the video of the GitHub artifact (`--reference` = the unpacked artifact), and a person watches both.
The artifact has no voice: to compare that too, give it one with `social:media`, otherwise `compare` reports it as missing.
Submit from the commit the image was built from: `submit` uses the data of your checkout.

## Activation and rollback

Each step is the owner's decision. None has been taken.

1. Inventory and setup. 2. One shadow video, compared. 3. The heaviest and the lightest video, one interruption. 4. A week of shadow
runs next to production: same number of videos, no difference unexplained, costs as expected. 5. A `production` lane and a
workflow that submits what the queue already chose, while GitHub Actions still renders. 6. The production agent takes the video from the
bucket, first narrated, later subtitled: `SUBTITLED_DISTRIBUTION_ENABLED` stays `false` until a separate approval.

**Rollback**: production does not depend on this worker, so until step 5 there is nothing to undo: stop executing the job. To
remove a bad image, deploy the previous one (`gcloud run jobs update social-media --image <previous digest>`). To close
everything: delete job, image, bucket and identity, after saving what is needed.

## Security

- No key file anywhere: Google's own library (`google-auth-library`) uses the identity of the job on Cloud Run, and the login of the person
  on a computer. No credential passes through the engine's code, its logs or the environment of the render process.
- The identity can read and write one bucket. No project role, no Owner, no Editor. No public endpoint: a job has no address.
- A request can't name a command, a path or a destination. Names of files and objects are checked (`safeJoin`, `objectName`), hashes
  are checked before use.
- The queue content is untrusted and goes through the same validation as in production.
- The bucket has public access prevention: a file can't be made public by mistake.

## Tests

| | Runs | Needs |
| --- | --- | --- |
| `tests/cloud.test.ts` in `npm run social:validate` | contract, identity, storage, lock, checkpoints, retries, limits, logs, image against configuration | nothing |
| `npm run social:cloud:test` | whole jobs, damaged and interrupted, SIGTERM, comparison | FFmpeg |
| `tools/social-engine/cloud/smoke.sh` | the real container with Cloud Run's limits, stop and resume | Docker |
| [Shadow test](#shadow-test) | the real cloud | a project, a small cost, approval |

The first three use a Cloud Storage made for the tests: no cloud resource, no cost.

## Troubleshooting

| Message | Do |
| --- | --- |
| `this image does not hold the data or code of commit …` | build the image again from that commit, or submit from the commit of the image |
| `this container has … MiB, … needs …` | the job's memory and the request's `--profile` disagree |
| `… is working on this render` | another run is on it; after a crash wait 5 minutes |
| `3 attempts already failed` | read the last error in `state.json`, fix, submit again |
| `daily limit reached` | look why so many runs; raise `SOCIAL_CLOUD_MAX_RUNS_PER_DAY` only if they are wanted |
| `failed to map segment` from the voice | `/tmp` does not allow programs (`noexec`): the voice library is loaded from there |
| `403` from storage | the worker lacks `roles/storage.objectUser` on the bucket |
| run listed as `unfinished` in the report | killed: look for out of memory in the Cloud Run logs |

## Limits

- Never run on Google Cloud: start time, speed of a cloud vCPU and real bill are unknown until the shadow test.
- An image holds the data of its commit: when the data of a video change, a new image comes first (about 1 GB to upload, only the
  changed part after the first).
- The daily limit counts runs that have already written their report: runs started in the same second can pass it together.
- Videos with their own soundtrack are refused, as in the voice engine.

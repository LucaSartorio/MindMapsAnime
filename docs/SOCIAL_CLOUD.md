# Social cloud worker

One container that makes one finished video from one request: original render, voice, subtitles, checks, saved results. It
runs the engine that already exists ([render](SOCIAL_ENGINE.md), [script](SOCIAL_NARRATION_CONTRACT.md), [voice and
subtitles](SOCIAL_MEDIA_ENGINE.md)); this layer only adds what a machine that can disappear needs.

> **State (2026-12-29).** The worker is installed on Google Cloud (`europe-west1`) and has made real videos that the owner approved
> ([Measurements](#measurements)). The owner has seen deployment, retries after a crash, the archive on Drive and the first orchestrated runs work there; the
> orchestrator is in `dry-run`. Production still renders on GitHub Actions and is published by today's agents. The lane `production` and
> [publishing](SOCIAL_CLOUD_PUBLISHING.md) exist and are off. What is left before it can replace today's production: [readiness](SOCIAL_CLOUD_READINESS.md).

- [How it works](#how-it-works) · [Request](#request) · [Storage](#storage) · [Failures](#failures) · [Container](#container)
- [Deployment](#deployment) · [Orchestration](#orchestration) · [Archive on Google Drive](#archive-on-google-drive) · [Identities](#identities)
- [Configuration](#configuration) · [Quality](#quality) · [Measurements](#measurements) · [Costs](#costs)
- [Set up Google Cloud](#set-up-google-cloud) · [Switch on](#switch-on) · [Tests on the real cloud](#tests-on-the-real-cloud) · [Rollback](#rollback)
- [Security](#security) · [Tests](#tests) · [Troubleshooting](#troubleshooting) · [Limits](#limits) · [End-to-end test by hand](SOCIAL_CLOUD_E2E.md)

## How it works

```
main ──(something a video depends on changed)──► Social cloud deploy ──► image by digest ──► Cloud Run job
catalog/next.json ──► Social cloud orchestrate (Rome time) ──► request ──► Cloud Run job ──► result ──► hand-off document
                                                                                              └──► social-archive ──► Google Drive
```

One run of the worker:

```
submit (a person or the orchestrator)                       Google Cloud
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
| `errors.ts`, `fault.ts` | which failures are worth another attempt, test faults |
| `store.ts`, `gcs.ts`, `http.ts`, `resumable.ts` | folder or Cloud Storage bucket, same interface; calls to Google with limits and pauses |
| `fetch.ts` | results to a computer, and where the time goes |
| `fingerprint.ts`, `deploy.ts`, `google.ts` | does a commit need a new image, install, roll back |
| `orchestrate.ts`, `schedule.ts` | the two daily videos, hours of Rome |
| `batch.ts`, `follow.ts` | the day in one file ([daily batch](SOCIAL_CLOUD_BATCH.md)), and a run that stays while something is at work |
| `archive.ts`, `drive.ts` | copies on Google Drive |
| `publish/` | from a finished video to the planner ([its own page](SOCIAL_CLOUD_PUBLISHING.md)), and the pictures asked to the [agents](SOCIAL_CLOUD_AGENTS.md) |
| `cleanup.ts` | the only one that deletes videos from the bucket |
| `access.ts` | before anything else: is the identity accepted, and has it what it needs? |
| `compare.ts`, `summary.ts`, `costs.ts`, `metrics.ts`, `log.ts` | two videos side by side, monthly totals and cost, CPU and memory, events |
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
| Same region as the job | yes, transfer free | no |

Drive receives the finished files, to be kept: [Archive on Google Drive](#archive-on-google-drive).

```
requests/<id>.json
<lane>/renders/<video name>/<key>/
  source/…              original video, manifest, script, timeline, cover: never replaced
  media/…               audio, subtitles, derivatives, reports (names in SOCIAL_MEDIA_ENGINE.md)
  state.json            finished files with their SHA-256, attempts, last outcome
  lock.json             only while a worker is on it
  result.json           only when everything is finished and valid: every file with its SHA-256
<lane>/executions/<day>/<request>.<execution>.<attempt>.json     report of each run
deployments/…             one record per installed image
orchestration/<mode>/…    one record per slot        handoff/<mode>/…    what may be published, when, with which words
archive/…                 pending/ and done/ items, files made elsewhere, reports
```

`<key>` comes from the render id and the input hashes: another version of the data gets another folder and never overwrites this
one. Two requests for the same input share the folder, and the second finds the work done.

**`result.json` is the only sign that a video may be used.** It is removed before a stage is made again, and written last.

### What is deleted, and when

A rule by age can't know whether a video is in Drive. So **no lifecycle rule covers videos**: `infra/lifecycle.json` deletes only small records (requests,
slots, hand-offs, reports), after a year. Videos are deleted by `cleanup.ts`, run by the orchestrator between the two daily videos, and only
if the archive is on. A folder goes when all of this is true:

- nothing in it has changed for 30 days;
- every validated version is in Drive, same SHA-256, for at least 7 days, and nothing of it still waits for the archive;
- no slot is working on it, and its lock could be taken;
- if it was meant for the public, the receipts say it is published on every platform. In shadow mode nothing is meant for the public.

Attempts that never finished go after 30 quiet days. **Any doubt keeps the folder** and the run says why. If the archive is off, broken or full, or GitHub
is silent, nothing is deleted: the bucket grows by about 2 GB a month ($0.05) and no video is lost. Files are deleted only if they are still the ones that
were looked at, and Cloud Storage keeps them 7 more days (soft delete). Videos made by hand are not in the archive, so they stay until a person deletes them; those of an [end-to-end test](SOCIAL_CLOUD_E2E.md#what-stays-and-for-how-long) are deleted by a later test.

```bash
npm run social:cloud -- cleanup --dry-run --store gs://<bucket>
```

## Failures

| Code | Meaning | Again? |
| --- | --- | --- |
| 0 | done, every check passed | nothing to do |
| 1 | malfunction, storage unreachable, render busy, daily limit reached | yes, up to the limits below |
| 2 | wrong command | no |
| 3 | request refused: changed, other data, missing file, machine too small, too many failed attempts | no |
| 4 | content blocked: the voice does not fit, subtitles not reliable | no |
| 5 | checks failed | no |
| 143 | stopped | yes |

- **Finished stages survive.** After the render and after each voice stage the new files go to the bucket, then `state.json`.
  The next attempt downloads them, checks each SHA-256 and goes on. A missing or damaged file makes only its stage run again.
- **Cloud Run repeats every failed task**, also when it is useless: for codes 2-5 the second attempt with the same image finds
  the outcome in `state.json` and answers it again in a second.
- **Each failure has a class** (`errorClass` in the report). `temporary`: storage, network, busy render, full disk. `permanent`: codes 2-5.
  `unknown`: anything else, tried again because a browser can stumble.
- **At most 5 attempts per video in all, not per execution** (`SOCIAL_CLOUD_MAX_ATTEMPTS`), counted in `state.json`: the 3 of Cloud Run and 2 of a second
  execution; the sixth start is refused before any work. A request written again for a new image keeps the count (`--attempts-before`). The same unknown error 3 times in a row, or 3 kills without a word (out of memory), end it earlier. Then a person must look.
- **Pauses**: Cloud Run starts again at once, so the worker itself waits about 10, then 20 seconds before a second and third attempt.
- **At most 20 runs per lane and day** (`SOCIAL_CLOUD_MAX_RUNS_PER_DAY`). At the limit the job fails and names the video that was
  not made: a limit never becomes a missing video nobody notices.
- **One worker per render.** The lock is a conditional write: only one wins. It lasts 5 minutes and is renewed every minute. The
  next attempt of the same execution takes it at once; another execution waits: a lock that is renewed has a living owner and the
  second worker leaves, one that is not is taken when it expires. A worker that lost it stops writing.
- **Storage errors** 408, 429, 5xx and broken connections: 6 attempts with growing pauses; an upload goes on from the last byte
  received. 401, 403, 404 fail at once.
- **SIGTERM** (Cloud Run gives 10 seconds): programs stopped, outcome and report written, lock freed, exit 143.
- **Downloads have no total time limit, only a limit on silence** (60 seconds). What has arrived stays in a `.partial` file: a
  broken connection, or the same command after a stop, goes on from the last byte.
- **Never a silent or partial video instead.** Without a valid voice there is no `result.json`.

### Faults on purpose

To see that Cloud Run really starts again. `SOCIAL_CLOUD_FAULT=<error|crash|permanent>@<render|voice|audio|narrated|subtitles|final|validate>[#attempts]`,
given to **one execution**: it fails after that stage is saved, on the first attempt (or the first `#n`). It changes no file, setting or
check. It exists only in the test lanes and only for requests sent by hand: in any other lane, and for a video of the day, the variable is ignored with a warning,
even if somebody left it in the job. The report says which fault was armed.

### Logs and reports

One JSON object per line: `severity`, `message`, `job`, `execution`, `attempt`, `requestId`, `correlationId`, `renderId`,
`commit`, `imageCommit`, `lane`, `phase`, `status`, and per phase `seconds`, `cpuSeconds`, `peakMemoryMiB`, `cache`. In Logs Explorer:

```
resource.type="cloud_run_job" jsonPayload.renderId="character-journey:naruto:itachi-uchiha@en"
```

Each attempt also leaves `cloud-job-report/1` (phases, transfers, peak memory, seconds × machine, attempts so far, pause, class of the
error). Totals of a month, with failures, retries, runs that never ended, consumption next to the free quota, bytes in the bucket and
cost at list price:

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

## Deployment

`.github/workflows/social-cloud-deploy.yml`. Nobody updates the job by hand: a world, a character, an asset, a package or a change of
the engine that lands on `main` becomes an image.

1. **Plan.** `fingerprint.ts` makes one hash of everything a video depends on: the files `Dockerfile.dockerignore` lets in, and of `src/`
   only what the engine reaches by following the imports (456 files of 879 today). Same hash as the installed image: nothing to do. So a page of
   the site, a document or the daily state commits build nothing. An import that can't be followed is an error, never a guess.
2. **Check**, without any access to Google Cloud: `social:validate`.
3. **Build, try, push** (`infra/build.sh`): image of that commit, then `smoke.sh` makes a real video in it with the limits of Cloud Run,
   then the same layers are pushed. Unchanged layers come from the cache of GitHub, never from the registry: downloading from Google costs. In a local test a change
   of data took 52 seconds, 0 MB downloaded and 9 MB more in the registry; a change of packages 270 MB more; from nothing 7 minutes and 1 GB.
4. **Install** by digest, never by tag, only if the job still is the one that was read (`etag`). Commit, fingerprint and the image before are
   labels and annotations of the job itself. The archive job follows.
5. **One dry run** on Cloud Run. If it fails, the image before comes back and the workflow is red.

| | |
| --- | --- |
| Two at once | one workflow at a time; the last one waiting contains the others |
| Late or out of order | refused: the installed commit must be an ancestor of the new one |
| A run that failed or never started | repaired by the run of every night |
| Which image is installed | labels `source-commit`, `image-fingerprint` of the job · `deployments/` in the bucket · `npm run social:cloud:deploy -- status` |

**Commit of the request = commit of the image, always.** When `main` moves and the image stays, requests are written from the *installed*
commit: the orchestrator reads it from the job and puts its checkout there (`infra/at-installed.sh`), with the social state of `main` on
top. The fingerprint only decides when to build; the four hashes of each request are still checked by the worker.

## Orchestration

`.github/workflows/social-cloud-orchestrate.yml` runs `orchestrate.ts` a few times before each video. Each run does the next step and ends;
a late or lost run is made up by the next, so nothing waits and nothing is always on.

| Slot | Chosen and started from | Last start | Publication |
| --- | --- | --- | --- |
| morning | 05:30 | 08:30 | 09:00 |
| evening | 16:00 | 19:30 | 20:00 |

Hours of `Europe/Rome`; summer time comes from the time zone database. The image post of 14:00 has its own [brief](SOCIAL_CLOUD_AGENTS.md#files-they-read), written in the first run of the day.

- **What**: `catalog/next.json`, the decision of the growth engine, checked like a pull request of the daily agent; in backlog, the video already chosen.
  No second selection, no AI service.
- **Once**: one record per slot (`orchestration/<mode>/<date>-<slot>.json`), written only if nobody has. The same video is never in two slots.
- **Status**: `planned → running → rendered → ready → scheduled → published`, or `failed`, `missed`. `rendered`: the worker finished. `ready`: every
  file found again with its size and hash, hand-off document written. `scheduled` and `published` are only read from the receipts in the repository.
- **Recovery**: an execution that ends without a result is started once more and goes on from the last finished stage. If the answer of Cloud
  Run is lost, the execution is found by the report it writes when it starts; only after 10 minutes without a sign another one is started. A permanent error
  ends the slot at once.
- **Missed**: a slot nobody looked at, even days ago because GitHub was silent, is recorded as `missed` with an alert (up to 3 days back). It is not made late: its
  content is still the next choice and goes to the next slot. Slots from before the first run are not counted.
- **Limits**: 2 executions per slot, 60,000 vCPU-seconds a month over all lanes (`SOCIAL_CLOUD_MONTHLY_VCPU_SECONDS`), then nothing starts.
- **Alerts**: a slot that failed, was missed or has nothing valid makes the workflow red, and GitHub writes to the owner. With [monitoring](SOCIAL_CLOUD_READINESS.md#monitoring) on, once and not at every run.

| Mode | |
| --- | --- |
| `dry-run` | says what it would do; writes nothing, starts nothing |
| `shadow` | makes the videos next to today's production. The hand-off always says `publishable: false` |
| `production` | the same in a lane, records and archive folder of its own, and the hand-off may be published. Not switched on |

What is ready is described in `handoff/` (`cloud-handoff/1`: video, cover, words for each platform, instant of publication). Publishing it is a second,
separate switch: [Social cloud publishing](SOCIAL_CLOUD_PUBLISHING.md).

**Daily batch**: with the variable `SOCIAL_CLOUD_BATCH_FROM` both videos of a day are chosen together and made the day before, and runs start from merges, not only from the clock: [Social cloud batch](SOCIAL_CLOUD_BATCH.md). Empty = the slots of this page.

**Why GitHub Actions and not Cloud Scheduler**: the decision is in the repository, the state it needs is there, and it needs no
service that stays on. Its runs can be late: that is why there are eleven for the morning and twelve for the evening. A Cloud Scheduler
would still have to call something that reads the repository.

## Archive on Google Drive

Cloud Storage is where the work happens; Drive is where finished files are kept. The job `social-archive` (same image, 1 vCPU, 1 GiB) copies them.

```
AniMapVerse Social/2026-12/Reels/                                   the version with voice, the one meant to be distributed
                           Reels with subtitles/                   validated, selected by the approved hand-off
                           Covers/                                   artistic ones, and the one the engine draws for each video
                           Image posts/  Receipts/  Publishing/      Publishing: what the agents read, and how each slot went
AniMapVerse Social/Test/…                                            everything made in shadow mode
AniMapVerse Social/Test/E2E/<run>/                                   one end-to-end test
```

- **Once**: an item is named after its content (`archive/pending/` → `archive/done/`, with file id, address, MD5). The id of the Drive file is
  taken before the upload, so a lost answer, a stop, or an upload whose result could not be written down never makes a second copy: the next run finds it. A copy the
  owner deleted before it was written down is made again with a new id; one deleted later is not.
- **Checked**: SHA-256 before the upload, and again on what Drive says it holds.
- **Errors stay here**: 10 attempts, from 15 minutes to a day apart. A video is never made again, and nothing about its publication changes. No
  permission or no space: it stops and says so, using up no attempt.
- **Covers and image posts** are made outside the engine, by the [agents](SOCIAL_CLOUD_AGENTS.md), and saved in the same folders. `deliver` hands one in from
  a computer; a file without a brief is only kept, with

  ```bash
  npm run social:cloud -- archive-add --store gs://<bucket> --kind cover --render-id <id> --date 2026-12-28 --file cover.png --area production
  ```

  (`--kind post` for the image of 14:00).

**Why the permission of a person.** A service account has no storage space of its own in Drive, and a folder shared with it does not change that; the
ways around are a Shared Drive or acting for a user, and both need Workspace. So the owner gives permission once
(OAuth, `drive.file`: the program sees only the files it made). **No existing folder is in the repository or visible to this permission**, so the
archive makes its own top folder; the owner can move or rename it, it is found again by a hidden mark.

## Identities

None has a key or a role in the whole project (`infra/setup-automation.sh`).

| Service account | Used by | May |
| --- | --- | --- |
| `social-media-worker` | the worker | objects of the bucket |
| `social-deployer` | the deploy workflow, from `main` only | push to the registry (`artifactregistry.writer`) · change our two jobs (`run.developer` on them) · act as worker and archiver (`iam.serviceAccountUser` on them) · write `deployments/`, `requests/` |
| `social-orchestrator` | the orchestrate workflow, from `main` only | start the worker with a request (`run.jobsExecutorWithOverrides`) and the archive as it is (`run.jobsExecutor`: who could change its variables could make it reveal the secret) · read both jobs · read the bucket · write `requests/`, `orchestration/`, `handoff/`, `archive/` · delete in `*/renders/` |
| `social-archiver` | the archive job | read the bucket · write `archive/` · read the secret `social-drive-oauth` |

The workflows sign in with Google's own action (`google-github-actions/auth`, pinned by commit), then `social:cloud:deploy -- access` checks, before any work and
without changing anything, that the identity is accepted and has each permission it needs. An error names the step: token of GitHub, STS, impersonation,
or the permission missing. The name of the project is always given to Google's library: if it had to ask for it, it would need a role in the whole project.

GitHub is recognised by Workload Identity Federation: tokens of this repository (by number, not only by name), branch `main`, and of the
one workflow that belongs to each account. The registry is shared with the previous infrastructure: `artifactregistry.writer` covers all its
images, because Google gives this role by registry.

## Configuration

| | |
| --- | --- |
| `SOCIAL_CLOUD_STORE` | `gs://bucket[/folder]` or an absolute folder |
| `SOCIAL_CLOUD_REQUEST` | request to run, set at each execution |
| `SOCIAL_RENDER_CONCURRENCY`, `SOCIAL_MEDIA_THREADS` | browser tabs and threads: the number of vCPUs |
| `SOCIAL_CLOUD_MAX_RUNS_PER_DAY`, `SOCIAL_CLOUD_MAX_ATTEMPTS` | limits, 20 and 5 |
| `SOCIAL_CLOUD_FAULT` | test fault, for one execution |
| `SOCIAL_DRIVE_CREDENTIALS` | file with the permission on Drive, mounted from Secret Manager in the archive job |
| `SOCIAL_LOG_FORMAT=json` | events for Cloud Logging (set in the image) |

Variables of the GitHub repository (names, not secrets):

| | |
| --- | --- |
| `GCP_PROJECT`, `GCP_WORKLOAD_PROVIDER` | printed by `setup-automation.sh` |
| `SOCIAL_CLOUD_DEPLOY` | `on`: deployments are automatic |
| `SOCIAL_CLOUD_ORCHESTRATE` | `dry-run`, `shadow` or `production`; anything else: off |
| `SOCIAL_CLOUD_BRIEFS` | `on`: covers and image post are asked to the [agents](SOCIAL_CLOUD_AGENTS.md) |
| `SOCIAL_CLOUD_PUBLISH`, `SOCIAL_CLOUD_PUBLISH_FROM` | who publishes, and from which slot; empty: nobody ([publishing](SOCIAL_CLOUD_PUBLISHING.md)) |
| `SOCIAL_CLOUD_ARCHIVE` | `on`: ready videos go to Drive |
| `SOCIAL_CLOUD_MONTHLY_VCPU_SECONDS` | optional, instead of 60,000 |
| `SOCIAL_CLOUD_MONITOR` | `on`: [monitoring](SOCIAL_CLOUD_READINESS.md#monitoring), notices without repetitions |
| `SOCIAL_CLOUD_MONTHLY_BUDGET_USD`, `SOCIAL_CLOUD_MAX_BUCKET_GIB` | optional, instead of 3 and 10: only [warnings](SOCIAL_CLOUD_READINESS.md#limits-that-can-be-set) |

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

**On Google Cloud**, `europe-west1`, 2 vCPU · 4 GiB, commit 842c682, given by the owner on 2026-12-28:

| Video | Whole job | Checks | Lowest frame |
| --- | --- | --- | --- |
| Itachi | 217.96 s | 28 of 28 | 46.9 dB |
| Goku part 1 | 276.74 s | 28 of 28 | 45.8 dB |
| Mikasa vs Noelle | 175.76 s | 28 of 28 | 44.9 dB |
| Orihime, guess | 217.91 s | 28 of 28 | 51.7 dB |

All four watched and approved by the owner. Also seen there: two renders at once; the same request again in 4.62 s without uploads; stopped
before and after the first checkpoint, then finished by a second execution started by hand (Goku part 3: render 111 s, stopped with 143, then 68.57 s
with the render from the checkpoint and the same SHA-256). **Not seen yet: Cloud Run starting again by itself** ([how to](#tests-on-the-real-cloud)).

**On a local machine**, 2026-12-28, 4-core Xeon 2.1 GHz, the container limited to the CPU and memory shown, swap off, files in memory. **Not Google Cloud.**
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

**List prices read on 2026-12-28**, US dollars, `europe-west1`, no tax. They change: read them again before deciding. In the code: `costs.ts`.

| | Price | Free each month |
| --- | --- | --- |
| [Cloud Run](https://cloud.google.com/run/pricing) Jobs, CPU | $0.000018 per vCPU-second | 240,000 vCPU-seconds |
| Cloud Run Jobs, memory | $0.000002 per GiB-second | 450,000 GiB-seconds |
| [Cloud Storage](https://cloud.google.com/storage/pricing), Standard | $0.020 to $0.025 per GB and month (the sources disagree on Belgium; the higher one is used) | **none in Europe**: the 5 GB are only for us-central1, us-east1, us-west1 |
| Cloud Storage, writes / reads | $0.005 / $0.0004 per 1,000 | none in Europe |
| [Artifact Registry](https://cloud.google.com/artifact-registry/pricing) | $0.10 per GB and month | 0.5 GB |
| [Secret Manager](https://cloud.google.com/secret-manager/pricing) | $0.06 per version | 6 versions, 10,000 reads |
| Cloud Scheduler | $0.10 per job | 3 jobs; **we use none** |
| GitHub Actions | | free for public repositories, as this one is |
| Cloud Build | | not used |
| From Cloud Run to Drive | listed as free [between Google Cloud machines and Google products](https://cloud.google.com/vpc/network-pricing) | |
| From Google to a computer (`fetch`), or to GitHub | about $0.12 per GB | the 100 GB are only from North America |

The free quota belongs to the **billing account**: what other projects use is no longer there. It is permanent; promotional credits
are another thing, and end.

**62 videos, 62 covers and 31 image posts a month**, from the real runs of the owner (28,009 vCPU-seconds, 56,048 GiB-seconds, 2.1 GB):

| | At list price | If only this project uses the free quota |
| --- | --- | --- |
| Worker | $0.62 | $0.00 (12% of the quota) |
| Archive, about 2 minutes a day on 1 vCPU · 1 GiB (assumed) | $0.07 | $0.00 |
| Bucket, 30 days: 2.1 GB, and 7 more days of deleted files (0.5 GB) | $0.07 | $0.07 |
| Writes, lists and reads, about 20,000 and 100,000, orchestrator and cleanup included (assumed) | $0.14 | $0.14 |
| Artifact Registry, 2.6 GB: installed image 1.0, data versions of 14 days 0.1, two changes of packages 0.5, one image made from nothing 1.0 | $0.26 | $0.21 |
| 30 deployments: one dry run each on Cloud Run, a minute at 2 vCPU · 4 GiB | $0.08 | $0.00 |
| 30 builds and 750 runs of the orchestrator on GitHub Actions; the layers in its cache (1.7 GB of 10) | $0.00 | $0.00 |
| Secret | $0.06 | $0.00 |
| **Total** | **about $1.30** | **about $0.42** |

An estimate, not a bill, and not zero. One deployment a day is assumed; its sizes were measured on a local registry. Keeping a digest for the rollback costs only the
layers no other image has: about $0.001 a month for a change of data, $0.10 for a whole image. If the repository became private, GitHub's minutes would no
longer be free. A video that can't be archived adds its megabytes until it is. Covers and image posts cost only their space. Space in the owner's Drive: about 1 GB a month for the
versions with and without subtitles (assumed: 7 to 8 MB each); a free Drive has 15 GB in all.

What keeps it there without touching quality: finished work is never repeated · 5 attempts per request, 20 runs a day, 2 executions per slot,
60,000 vCPU-seconds a month for the orchestrator (at most $1.32 at list price) · videos deleted after 30 days, once they are in Drive ([when](#what-is-deleted-and-when)), records after a year · images deleted after 14 days, never the installed one, the one of the rollback and the last five
(`infra/cleanup-policy.json`; a running execution lasts at most 45 minutes, on an image that was just installed).

`npm run social:cloud -- report` gives the same lines for a real month, each marked as measured or assumed ([kinds of numbers](SOCIAL_CLOUD_READINESS.md#costs)).

**Budget alert**: Console › Billing › Budgets & alerts › Create budget, this project, for example $3 a month, alerts at 50, 90 and 100%. It only
warns: it stops nothing.

## Set up Google Cloud

By a person with access to the project. Every script prints its commands and does nothing without `--apply`; again = completes what is missing.

| `cloud/infra/` | |
| --- | --- |
| `audit.sh` | inventory, read-only. The output names accounts and resources: keep it private |
| `setup.sh` | registry, bucket, worker, image, job. **Already done** for the project in use |
| `setup-automation.sh` | access for GitHub, three identities, secret, deletion and cleanup rules, archive job |
| `settings.sh` | names; each can be replaced from the environment |

Jobs, schedulers and images of the previous infrastructure are never touched. Deletion rules already on the bucket are never replaced without
`REPLACE_LIFECYCLE=yes`, except the one an earlier `setup.sh` could write (`RETENTION_DAYS`), which deleted videos by age. Rules that could delete a video before
it is archived make the script end with an error; cleanup rules of others in the registry stay next to ours.

## Switch on

Once, in this order, in Cloud Shell. Afterwards nothing is done by hand. **It changes real permissions: the owner decides.**

Before it: the rulesets on `main` must be active (pull request and Site CI, no force push). With `SOCIAL_CLOUD_DEPLOY` on, what lands on `main` runs in the project.

1. The code, on the branch that will deploy (after the merge).

   ```bash
   git clone https://github.com/LucaSartorio/MindMapsAnime.git && cd MindMapsAnime
   ```

   ```bash
   export PROJECT=animapverse-media-engine-01
   ```

2. What would be done, then do it. The archive job is left for later: the script says so.

   ```bash
   tools/social-engine/cloud/infra/setup-automation.sh
   ```

   ```bash
   tools/social-engine/cloud/infra/setup-automation.sh --apply
   ```

   A new account can need a minute before Google knows it everywhere: if a command says it does not exist, run the same line again.

3. GitHub › Settings › Secrets and variables › Actions › **Variables**: the three lines printed at the end (`GCP_PROJECT`,
   `GCP_WORKLOAD_PROVIDER`, `SOCIAL_CLOUD_DEPLOY` = `on`). Then Actions › **Social cloud deploy** › Run workflow. Wait for green: about 15 to 20 minutes the
   first time (estimate).

4. Google Drive. In the Console › Google Auth Platform: app name and email; audience **External**; **Publish app** ("In production": while it
   is in "Testing" the permission ends after 7 days); scope `…/auth/drive.file` (not sensitive, no verification by Google); Clients › Create › **Desktop
   app**. Then:

   ```bash
   npm ci
   ```

   ```bash
   npm run social:cloud:drive-login -- --secret social-drive-oauth
   ```

   It asks for client id and secret, gives an address to open, and stores the permission in Secret Manager. Nothing stays on the machine.

5. The archive job, and a first real contact with Drive.

   ```bash
   tools/social-engine/cloud/infra/setup-automation.sh --apply
   ```

   ```bash
   gcloud run jobs execute social-archive --project=$PROJECT --region=europe-west1 --wait --args=archive,--check
   ```

6. Variable `SOCIAL_CLOUD_ORCHESTRATE` = `dry-run` for a day, then `shadow`; `SOCIAL_CLOUD_ARCHIVE` = `on`. A budget alert ([Costs](#costs)).

## Tests on the real cloud

The short way is the workflow **Social cloud E2E test**: whole cycles and one fault at a time, with a report ([SOCIAL_CLOUD_E2E](SOCIAL_CLOUD_E2E.md)). By hand:

**Automatic retry.** Still to be seen; it needs an image that knows the faults, so after step 3. From a checkout of the installed commit (`npm run social:cloud:deploy -- status` says which one):

```bash
export SOCIAL_CLOUD_STORE=gs://animapverse-media-engine-01-social-media
```

```bash
REQUEST=$(npm run -s social:cloud -- submit --lane benchmark --correlation retry-test --content tools/social-engine/content/rendered/<file>.json)
```

```bash
gcloud run jobs execute social-media --project=$PROJECT --region=europe-west1 --wait --args=run,--request,$REQUEST --update-env-vars=SOCIAL_CLOUD_FAULT=error@render
```

`benchmark` starts from nothing, so there is a render to save. Expected: **one** execution with two attempts, ended well; the first report has exit 1,
`errorClass: "temporary"`, `fault: "error@render"`; the second has `attempt: 1`, `attemptsOfRequest: 2`, `waitedSeconds` about 10, the phase `render` with `cached: true`.

```bash
gcloud storage cat "gs://animapverse-media-engine-01-social-media/benchmark/executions/$(date -u +%F)/$REQUEST.*" | jq '{execution, attempt, exitCode, errorClass, fault, attemptsOfRequest, waitedSeconds, phases: [.phases[] | {name, cached, seconds}]}'
```

The same with `crash@voice` (killed without a word), and with `permanent@render`: there the second and third attempts must end in seconds,
without a render.

**A video next to production**: `submit` without `--lane`, `execute` as above without the fault, then

```bash
npm run social:cloud -- fetch --request $REQUEST --out tools/social-engine/output/shadow
```

and `compare` with the video of the GitHub artifact (it has no voice: give it one with `social:media` first). Slow download? `diagnose --request $REQUEST` tells
identity, answers and stream apart; `fetch --parallel 8` uses more streams; stopped, the same command goes on.

## Rollback

GitHub › Actions › **Social cloud deploy** › Run workflow › `rollback`: the image before, in a minute. With a digest (`deployments/` in the bucket lists
them): any image still in the registry. The content that was rolled back is not installed again by itself; the next real change, or `force`, is.
From a computer:

```bash
PROJECT=animapverse-media-engine-01 npm run social:cloud:deploy -- rollback
```

**Stop everything**: remove the variables `SOCIAL_CLOUD_ORCHESTRATE`, `SOCIAL_CLOUD_ARCHIVE`, `SOCIAL_CLOUD_DEPLOY`. Production does not depend on this worker.
**Take back access**: disable the provider (`gcloud iam workload-identity-pools providers update-oidc mindmapsanime --location=global --workload-identity-pool=github --disabled`);
for Drive, myaccount.google.com › Security › third-party access.

**What production still needs**, each step decided by the owner: a week of shadow runs, then [Switch on](SOCIAL_CLOUD_PUBLISHING.md#switch-on) of the
publishing. The owner separately approved subtitled distribution on 2026-12-31; new reels use the verified subtitled derivative.

## Security

- No key file anywhere: Google's own library (`google-auth-library`) uses the identity of the job on Cloud Run, and the login of the person
  on a computer. No credential passes through the engine's code, its logs or the environment of the render process.
- One identity per task, each on its own resources ([Identities](#identities)). No project role, no Owner, no Editor. No public endpoint: a job has no address.
- GitHub gets access for minutes, without a stored key, only for the two workflows on `main`. Pull requests never get any.
- The permission on Drive is only in Secret Manager; one identity can read it. It is limited to the files the archive made.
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
| `tests/cloud{Transfer,Retry,Deploy,Orchestrate,Archive,Cleanup,Setup,Access,Publish,Briefs,Monitor,E2e}.test.ts`, also in `social:validate` | broken downloads, retries, faults, order of deployments, rollback, hours of Rome, slots, Drive, scripts and workflows, whole [simulated days](SOCIAL_CLOUD_READINESS.md#tests) | nothing |
| `npm run social:cloud:e2e:test` | the [end-to-end test](SOCIAL_CLOUD_E2E.md) itself, whole, with a simulated cloud | FFmpeg |
| [Tests on the real cloud](#tests-on-the-real-cloud) | the real thing | a project, a small cost, approval |

All but the last use a Cloud Storage made for the tests: no cloud resource, no cost.

## Troubleshooting

| Message | Do |
| --- | --- |
| `this image does not hold the data or code of commit …` | build the image again from that commit, or submit from the commit of the image |
| `this container has … MiB, … needs …` | the job's memory and the request's `--profile` disagree |
| `… is working on this render` | another run is on it; after a crash the next one waits by itself |
| `… attempts already failed` | read the last error in `state.json`, fix, submit again |
| `the installed job does not say its commit yet` | run the workflow "Social cloud deploy" once |
| `step "GitHub token (OIDC)"` | the job lost `id-token: write` |
| `step "STS (Workload Identity Federation)"`, or the auth action says `Failed to generate Google Cloud federated token` | the provider refuses the token: state, audience, condition on repository and `main` |
| `step "impersonation of the service account"` | `roles/iam.workloadIdentityUser` is missing on that account for `attribute.task/deploy` or `/orchestrate` |
| `step "name of the project (Cloud Resource Manager)"` | the identity is fine: set `PROJECT`. No role is needed |
| `the identity is accepted, but a permission is missing` | run `infra/setup-automation.sh --apply` again: it adds only what is missing |
| `job … was changed by somebody else` | somebody changed the job during a deployment: run it again |
| `vCPU seconds used this month` | look why (`report`), then raise `SOCIAL_CLOUD_MONTHLY_VCPU_SECONDS` |
| `Google no longer accepts the permission given to Drive` | `drive-login` again; every 7 days = the app is still in "Testing" |
| `no space left in Google Drive` | make space: the files wait in the bucket, for as long as it takes |
| `daily limit reached` | look why so many runs; raise `SOCIAL_CLOUD_MAX_RUNS_PER_DAY` only if they are wanted |
| `failed to map segment` from the voice | `/tmp` does not allow programs (`noexec`): the voice library is loaded from there |
| `403` from storage | the worker lacks `roles/storage.objectUser` on the bucket |
| run listed as `unfinished` in the report | killed: look for out of memory in the Cloud Run logs |

## Limits

- The tests use stand-ins for Google's services. The shadow mode over several days, and everything about production, has not been seen on the real cloud.
- An archive that stays broken loses nothing, but the bucket grows: it warns every morning from the day it gives up.
- Who can deploy can reach what the worker and the archiver reach, because it chooses their code. Only `main` can,
  and its rulesets are what protects the project: who can merge there, or bypass them, can deploy.
- Scheduled runs of GitHub can be late, and stop after 60 days without activity in the repository.
- The daily limit counts runs that have already written their report: runs started in the same second can pass it together.
- In shadow mode the statuses `scheduled` and `published` are of the same content published by today's production.
- Videos with their own soundtrack are refused, as in the voice engine.

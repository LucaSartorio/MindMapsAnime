# Social cloud: end-to-end test by hand

One real cycle of the [cloud pipeline](SOCIAL_CLOUD.md), at any hour, without the daily slots and without the ChatGPT automations: choice, video, voice, subtitles, storage, Drive.
Publishing is simulated. Nothing is published, scheduled, queued or written in the social state.

> **State (2026-12-30).** Written and tested here with a simulated cloud and real FFmpeg. **The first cycle on the real cloud is still to be run**: the workflow can only start from `main`.
> Until it has passed, and until the chain with the real ChatGPT agents was tried apart, the system is not ready for production.

- [Start it](#start-it) · [Scenarios](#scenarios) · [What is real](#what-is-real) · [How it works](#how-it-works) · [Protections](#protections)
- [Report](#report) · [Costs](#costs) · [What stays and for how long](#what-stays-and-for-how-long) · [Permissions](#permissions) · [Tests](#tests) · [When it fails](#when-it-fails) · [Limits](#limits)

## Start it

After the merge, first wait for the workflow **Social cloud deploy** on that commit: the test runs with the code of the installed image, and says so if it is not there yet.

GitHub → Actions → **Social cloud E2E test** → *Run workflow* → branch `main` → *Run workflow*. Or:

```bash
gh workflow run social-cloud-e2e.yml --ref main -f scenario=full -f content_type=auto -f archive_to_drive=true
```

| Input | Values | Default |
| --- | --- | --- |
| `scenario` | see below | `full` |
| `content_type` | `auto`, `character-journey`, `guess-character`, `character-versus`: every format the engine has | `auto` |
| `render_id` | a precise video, `<contentId>@en` | empty |
| `archive_to_drive` | copy the results to Drive | on |

`auto` takes the very choice of the next daily video (`catalog/next.json`). A type or a `render_id` only narrows the catalog that the same growth engine chooses from: its
rules stay, so a video already made or refused by the rotation ends in a clear error.

## Scenarios

One at a time, on request. `full` is one video and one archive run.

| `scenario` | What happens | Must be seen |
| --- | --- | --- |
| `full` | a cycle without errors | every phase PASS |
| `retry` | temporary error after the render (`error@render`) | a second attempt by itself, one render |
| `resume` | killed after the render (`crash@render`) | the next attempt goes on from the checkpoint |
| `resume-voice` | killed after the voice (`crash@voice`) | the voice is not made again |
| `cache` | the same request twice | the second run makes and uploads nothing |
| `failure` | permanent error after the render (`permanent@render`) | later attempts do no work, no result, nothing prepared to publish |
| `archive-recovery` | a small file is missing when the archive looks for it, then it comes back; then its "done" note is lost | tried again, one copy in Drive |
| `publishing` | only the simulated part, no Google service but the installed-image check | see [Metricool](#what-is-real) |

A lost answer of Metricool, temporary and permanent errors, and duplicates are checked in **every** run that reaches publishing: they are local and cost nothing. The faults are those of
[`cloud/fault.ts`](SOCIAL_CLOUD.md#faults-on-purpose), given to that one execution; the job itself is not changed.

## What is real

| Phase | | How |
| --- | --- | --- |
| Growth Engine | real | `planNext` on the catalog and history of today, the checks of a queue pull request, nothing queued |
| Render, voice, subtitles | real | job `social-media`, installed image, same quality settings; the files are read again from the bucket and checked |
| Storage | real | size and SHA-256 of every file; video and cover downloaded and hashed again; checkpoint |
| Google Drive | real | job `social-archive`, folder `AniMapVerse Social/Test/E2E/<run>/`, SHA-256 of Drive, no second copy |
| Artistic cover, image post | brief, texts and checks real, **picture simulated** | the cover of the engine and a drawn picture take the place of the ones of ChatGPT |
| Metricool | **simulated** | the real [publisher](SOCIAL_CLOUD_PUBLISHING.md) with a planner that lives in the memory of the test: Instagram, Facebook, YouTube, TikTok, Threads |
| Safety | real | queue, history, catalog and receipts have the same content before and after; every write in the bucket is looked at |

**Not covered, needs the ChatGPT agents**: drawing the pictures, saving them in Drive, scheduling through the Metricool connector, writing the receipts. GitHub Actions can't call them; the
report says it on every run. Pronunciation is checked on the phonemes, nobody listens. Try the agents apart, as in [Activation](SOCIAL_CLOUD_READINESS.md#activation).

## How it works

Google accepts two workflows only, `social-cloud-deploy.yml` and `social-cloud-orchestrate.yml` on `main`. So **Social cloud E2E test** has no identity at Google: it asks GitHub to run *Social cloud
orchestrate* with a test in place of its usual work (job `e2e`), waits for it, and shows its report. No role, no provider and no variable had to change. The two kinds of run have different
concurrency groups: a test never holds up the videos of the day, and at most one test runs at a time.

Code in `tools/social-engine/cloud/e2e/`: `launch` (starts and waits), `run` (the phases), `select`, `checks`, `publication` (simulation), `store` (what may be written), `report`, `clean`. The
engine, the worker, the archive and the publisher are the ones of production, not copies.

## Protections

| A test must never | Because |
| --- | --- |
| become a post | lane `benchmark`, which no publisher reads; documents carry `simulated: true`, `publishable: false`, a reason in `blockedBy`; the agents' contract stops at `publishable: false` |
| call Metricool | the program does not load the adapter (a test follows every import); the job has none of the publishing variables; the publisher refuses the simulated planner on a real bucket |
| leave a receipt production could apply | simulated receipts have no version and one unknown field: the reader refuses them; they never enter `publication/` |
| touch a slot, hand-off or manifest | `TestStore` refuses every write outside the folders of the run, before it reaches the bucket |
| start a fallback | after a failed phase the ones that need it are SKIPPED: nothing is prepared |
| show a secret | the test has none; logs and report are searched for tokens and keys, which are removed and make the run fail |
| disturb the daily jobs | own request, own render folder, own lock, own group; above 75% of the monthly allowance (`SOCIAL_CLOUD_MONTHLY_VCPU_SECONDS`) no test starts |
| be mistaken for the real thing in Drive | folder `Test/E2E/<run>`, names that begin with `E2E-TEST_`, never the folders the agents read |

The variable `SOCIAL_CLOUD_ORCHESTRATE` = `off` stops the daily videos, not the tests: a test only starts when a person asks for it.

## Report

On the page of the run, in Italian: one line per phase (state, duration, real or simulated, detail), every check, what was used, links to Cloud Run and Drive. The same as JSON in the artifact
`social-e2e-report` (30 days) and in the bucket. **The repository is public and so are its artifacts: no video and no picture is ever put there**, they are in the bucket and in Drive.

`PASS` needs at least one check carried out, and all of them right. What was not carried out is `SKIPPED`, with the reason.

## Costs

An estimate for each run, from the start and end that Cloud Run gives (at least a minute per execution), at list price and after the free quota.

| `full` | Expected | List price |
| --- | --- | --- |
| Cloud Run, worker (3 to 5 minutes, 2 vCPU, 4 GiB) | up to 600 vCPU-s, 1,200 GiB-s | $0.013 |
| Cloud Run, archive (about 1 minute, 1 vCPU, 1 GiB) | 60 vCPU-s | $0.001 |
| Storage and traffic to GitHub (30 to 90 MB) | | less than $0.01 |
| **One run** | 0.3% of the free quota of a month | **about $0.02, less than $0.01 after the free quota** |

`cache`, `retry` and the others cost at most about twice that; `publishing` nothing. The figures of the worker are those of the [videos already measured](SOCIAL_CLOUD.md#measurements); the real ones of a test are in its report.
GitHub minutes are free in a public repository. No new service, no budget alert, no new image: the installed one is used.

## What stays and for how long

- **Bucket**: `benchmark/renders/…` of the test, its request, `orchestration/e2e/<run>/`. Deleted at the first test after 7 days, only if the note of the test and the request both name it and nothing of it waits for
  the archive. The daily cleanup does not touch it. Production is never looked at.
- **Drive**: the folder of the run stays until a person deletes it. The program can't delete files in Drive, on purpose.
- **History, queue, catalog**: nothing.

## Permissions

Nothing to apply. If one day the launcher must talk to Google by itself, the mapping of the provider in `cloud/infra/setup-automation.sh` would need a third workflow with a role of its own; it is
not needed and was not done.

## Tests

`tests/cloudE2eTest.test.ts` in `npm run social:validate` (every protection above, form, report, workflows, start). Whole cycles with real FFmpeg and a simulated cloud, all or some scenarios:

```bash
npm run social:cloud:e2e:test -- full
```

They say that the test tells the truth, nothing about the real cloud.

## When it fails

| Message | Do |
| --- | --- |
| `non contiene ancora il test E2E` | wait for *Social cloud deploy*, start again |
| `il test non risulta avviato` | look at the runs of *Social cloud orchestrate* before starting another |
| `l’immagine installata è del commit …` | a deployment ended in between: start again |
| `usati … vCPU-secondi questo mese` | the rest of the month is for the daily videos |
| `il motore editoriale non ha un contenuto valido` | another type or `render_id`, or `auto` |
| `daily limit reached` | 20 attempts a day in the lane of the tests: tomorrow |
| `Google Drive ha bisogno di una persona` | permission or space, [Troubleshooting](SOCIAL_CLOUD.md#troubleshooting) |

## Limits

- A run of the archive also takes what production has waiting, as every run of it does; it never changes what goes where.
- The optional alert of Cloud Monitoring on failed executions counts those of `failure` too; the monitor of the orchestrator does not.
- The launcher finds its run by its title, and waits up to two hours. If it stops waiting, the test goes on.
- The daily videos still depend on the schedule of GitHub, which on some days starts a few of the runs asked for: a test says nothing about that.

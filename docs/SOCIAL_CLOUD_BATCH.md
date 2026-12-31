# Social cloud: daily batch (V3)

Two videos and one image post made ahead of time, checked, and planned in Metricool by 08:00 Europe/Rome. Publication stays at 09:00, 14:00 and 20:00.

> **State (2026-12-30).** Written and tested with simulated services, **off**. Production is V2 (slot by slot). No real batch was ever made: neither the events of GitHub, nor the agents V3,
> nor Metricool have been seen working together. Switch on: [checklist](#switch-on). Go back: [one variable](#go-back).

- [Why](#why-v2-was-late) · [How a day goes](#how-a-day-goes) · [What starts it](#what-starts-it) · [Selection](#selection) · [States](#states) · [The batch file](#the-batch-file)
- [Notes in the repository](#notes-in-the-repository) · [Agents](#agents) · [Monitoring](#monitoring) · [Switch on](#switch-on) · [Go back](#go-back) · [Costs](#costs) · [Tests](#tests) · [Limits and risks](#limits-and-risks)

## Why V2 was late

**GitHub's scheduler, not our hours.** The workflow asks for 27 runs a day. Between 29 and 30 December 2026 five of them started, some hours apart:

| | Evidence |
| --- | --- |
| Runs that started on schedule | 29/12 16:46 and 21:48, 30/12 01:35, 12:10 and 12:45 UTC. Between 02:35 and 13:10 in Rome, none: the whole morning window (05:37–08:51) was lost |
| Is it our time zone? | No. `timezone: Europe/Rome` is a [documented key](https://docs.github.com/en/actions/reference/workflows-and-actions/workflow-syntax), and workflows of this repository with plain UTC hours are as late: the deployment of 03:23 UTC started at 10:59 |
| What GitHub promises | [Nothing](https://docs.github.com/en/actions/reference/workflows-and-actions/events-that-trigger-workflows): scheduled runs "can be delayed during periods of high loads", and "some queued jobs may be dropped" |
| Other events | Merges and runs by hand started within seconds, on the same days |

Two choices of ours turned a delay into a lost brief:

- **One run, one step.** A video needs a run to start it, one to collect it and one to write its files. Three runs on time, in a window of three hours.
- **No slack.** Production of a slot opened three to four hours before publication. A brief was written only by those runs, and there was one selection at a time.

More cron lines would not have helped: they are dropped together.

## How a day goes

| Rome | Who | What |
| --- | --- | --- |
| the day before, about 07:45 | the receipts merged by the Publishing Agent | free the next two selections: both videos and the briefs of **tomorrow** are made, 21 hours ahead |
| 05:00 | Content Agent | puts those two videos in the queue. If the choice has changed since, the slot takes the one of the queue |
| about 05:10 | cloud, started by that merge | waits for *Social render* (3 minutes today), then makes only what is missing |
| 06:45 | Image Agent | two covers and the image post |
| 07:30 | Publishing Agent | everything in Metricool, one pull request of proofs |
| 08:00 | Recovery Agent | `complete`: stops at once. Otherwise only what is missing |
| 09:00 · 14:00 · 20:00 | Metricool | publication |

Hours of production (`BATCH`) and of publication (`SLOTS`) are separate constants in `cloud/schedule.ts`. Early production publishes nothing: posts carry the hour of publication, and the
publisher refuses a slot without it.

## What starts it

`Social cloud orchestrate` starts from **something that has just happened**, and stays (30 minutes at most, one look every 45 seconds, `cloud/follow.ts`) while Google Cloud is at work, or while the workflows of the state are writing what was just merged (15 minutes at most).

| Start | Whose clock |
| --- | --- |
| A merge in `content/queue/`, `publication/pending/` or `publication/batch/` | the ChatGPT agents: 05:00, 07:30, 08:00 |
| The cron lines of V2 | GitHub, when it can: an extra |
| By hand | a person |

The commits of the State Bot start nothing, on purpose, and `workflow_run` is forbidden here ([SEC-01](SECURITY_SEC-01.md)): this is why the run waits for the state instead of being started by it.

One run waits at most, one works: the group of V2 is unchanged. Each look reads again the state on `main` (`infra/refresh-state.sh`), with the code of the installed image.

**Is it an independent trigger?** Independent of GitHub's *scheduler*: yes, the clock is ChatGPT's. Independent of *GitHub*: no. If Actions is down nothing starts, and if ChatGPT does not run its agents
nobody merges. Two clocks must fail on the same day, but they can.

**A truly independent one** can not be had with what is there: something outside GitHub has to call it with a permission of its own. The best alternative, **not made, to be authorised**: one Cloud Scheduler
job at 05:35, 07:50 and 08:10 that calls the GitHub API (`workflow_dispatch`). It needs the Cloud Scheduler job ($0.10 a month at list price, three are free) and a GitHub token limited to *Actions: write* of this repository,
kept in Google Cloud: a new long-lived credential, which this project has avoided so far. The existing `media-engine-trigger` belongs to something else and must not be reused.

## Selection

The growth engine stays the only selector. `next.json` has one more field, `batch`:

- the first video is the choice of always, `request`; the second is chosen by the same function with the first **already in the feed**. Rotation of anime and characters, order and distance of the parts, hooks, CTAs, duplicates and `en`
  are the same code, not a copy;
- `backlog`: videos made and never published take a place each, oldest first;
- `selections`: what to queue, in order; `short`: why there are fewer than two. Nothing is chosen while a video is still being recorded.

*Editorial rules* in *Social validate* accepts the one video of V2, or the videos of `batch.selections` in their order; never a third. `next.json` gets the field the first time the State Bot writes it after the merge;
until then the orchestrator works it out.

The videos of tomorrow are made before their pull request exists. If metrics or receipts change the plan during the night, the queue wins: the slot takes the new video, the other is out nowhere and can be chosen again. It costs one render (about $0.02).

## States

Three levels, each worked out from the one below. Nothing is set by hand.

| | Where | States |
| --- | --- | --- |
| Slot of a video | `orchestration/<mode>/<slot>.json` | `planned → running → rendered → ready → scheduled → published`, or `failed`, `missed`: [the ones of V2](SOCIAL_CLOUD.md#orchestration) |
| Content | `contents[].status` | `waiting · preparing · ready · partial · scheduled · published · blocked` |
| Day | `handoff/<mode>/batches/<date>.json` | `status`: `preparing · ready · partial · complete`<br>`outlook`: `on-time · late · blocked`<br>`publication`: `none · scheduled · confirmed · unverified` |

| Asked for | How |
| --- | --- |
| Checkpoints | the record of each slot, each finished stage of a render, each file archived. A run that dies loses the step it was in |
| Limited attempts | 2 executions for each slot, 5 attempts for each request, 3 for each post, 20 runs of the worker a day: unchanged |
| Only what is missing | a stage that is in the bucket with its hash is not made again; the agents read `missing[]` |
| One at a time | one group in GitHub, conditional writes in the bucket, a lock for each render and each publication |
| Late or skipped runs | any later start does all the steps that are due |
| Already published | receipts and history first; then the planner, looked at by the agent before it creates |
| Lost answers | an execution is recognised by its report; a post by network, hour and text |
| No duplicates | a video has one slot; the same one twice makes the file not valid |

## The batch file

`social-daily-batch/1`, [schema](../tools/social-engine/publication/schemas/social-daily-batch.schema.json), about 4 KB. In Drive: `AniMapVerse Social/<YYYY-MM>/Publishing/<date>-batch.r<N>.json`; the highest N is valid. It is copied when nothing is on
its way in the cloud any more, and from 06:30 at every change.

| Field | |
| --- | --- |
| `publishable` | `false` in a rehearsal: do nothing with it |
| `contents[]` | morning, image, evening: `renderId`, `video` (name, SHA-256, address), `brief`, `picture` (name to save it under), `publication` (its manifest), `publishAtRome`, `notAfter`, `networks[]` with the state of each, `blocks[]` |
| `missing[]` | `slot`, `step`, `who` has to do it. `known: false` = the cloud can not see it (a picture in Drive, the planner): look first |
| `confirm[]` | the image post of the day before, not confirmed yet |

It **decides nothing and repeats nothing**: words, networks, settings stay in the [manifest](SOCIAL_CLOUD_PUBLISHING.md#manifest) and in the [brief](SOCIAL_CLOUD_AGENTS.md#files-they-read) of each content, unchanged. The agents of V2 can read them on a
day of V3. No token, no credential, no path of the bucket.

## Notes in the repository

`tools/social-engine/publication/batch/`, written by the agents with a pull request, checked by `social:publication:validate` and `social:validate`. They are not state of the videos: `history.json` and the receipts do not change.

| File | |
| --- | --- |
| `<date>-image.json` | `social-image-receipt/1`: the image post is in the planner, with its ids. In V2 nobody wrote it anywhere. Written again the day after with `published` |
| `<date>-wake.json` | `social-batch-wake/1`: "look again". Its merge starts the orchestrator |

A pull request of receipts may contain them, and nothing else. **CODEOWNERS was not changed**: today `main` does not ask for the review of an owner. If one day it does, add `/tools/social-engine/publication/batch/*.json` to the exceptions, or the agents will be
stopped.

## Agents

| Prompt | Rome | Effort | Tool calls, estimated |
| --- | --- | --- | --- |
| [Content Agent](../tools/social-engine/agents/v3/content-agent.md) | 05:00 | low | 8–12 |
| [Image Agent](../tools/social-engine/agents/v3/image-agent.md) | 06:45 | normal, with image generation | 14–20, three pictures |
| [Publishing Agent](../tools/social-engine/agents/v3/publishing-agent.md) | 07:30 | low | 26–36, ten posts, plus the transfer of three files |
| [Recovery Agent](../tools/social-engine/agents/v3/recovery-agent.md) | 08:00 | low | 2 if all is there |

Four starts a day, the last nearly empty, instead of [five plus the Content Agent](SOCIAL_CLOUD_AGENTS.md#the-three-agents). The pictures and the posts are the same number, so what is saved is starts, reading and looks at the planner, not the pictures.
These are counts of steps, **not measured**: only ChatGPT shows its usage. Compare one week before and one after.

**One thing is missing in two prompts, on purpose.** The temporary transfer of private files from Drive to Metricool lives in the automations of today and is not in this repository. The prompts have a marked block where the owner
pastes it word for word. It was not invented here.

## Monitoring

`SOCIAL_CLOUD_MONITOR`, no new agent and no new check that costs anything. In the page of every run, and in the summary of the day:

| | Shown as | Notice |
| --- | --- | --- |
| Complete | `complete` | no |
| Partly done | `partial`, with what is missing and whose it is | after 08:20 |
| Late, can be recovered | `outlook: late`, `batch-late` | only if it is still so after 2 hours |
| Blocked | `outlook: blocked`, `batch-blocked` | at once |
| Publication confirmed | `publication: confirmed` | no |
| Not verified | `publication: unverified`, `image-unverified` | once |

**A green workflow proves nothing**: `scheduled` is only written from a receipt or an image note with the id of the post in the planner.

## Switch on

Only the owner. V2 goes on until the last step. Each step can be undone by emptying the variable.

1. **Merge.** Wait for *Social cloud deploy* to be green: it installs the new image. `SOCIAL_CLOUD_BATCH_FROM` is empty, so production is still V2.
2. **Rehearsal** on the real cloud, for a day at least two days ahead. Two videos in the lane of tests, about $0.04; nothing is published, no variable changes:

   ```bash
   gh workflow run social-cloud-orchestrate.yml --repo LucaSartorio/MindMapsAnime --ref main -f mode=shadow -f batch_day=2027-01-15
   ```

   In Drive, `AniMapVerse Social/Test/<YYYY-MM>/Publishing/<date>-batch.r<N>.json` must say `ready`. Watch the two videos, read briefs and manifests.
3. **Events first, V2 slots.** `SOCIAL_CLOUD_BATCH_FROM` = `2099-01-01`. The agents of V2 do not notice, but each of their merges starts the orchestrator. Watch one or two days: does a run start within a minute of each merge?

   ```bash
   gh variable set SOCIAL_CLOUD_BATCH_FROM --repo LucaSartorio/MindMapsAnime --body 2099-01-01
   ```

4. **Agents**: create the four V3 automations **paused**, with the hours of the table, the zone Europe/Rome and only the apps each prompt names. Replace the two marked blocks. Write down the automations of today (prompt, hour, apps).
5. **Choose the first day D**, not before the day after tomorrow, and before 07:00 of D−1 set it:

   ```bash
   gh variable set SOCIAL_CLOUD_BATCH_FROM --repo LucaSartorio/MindMapsAnime --body 2027-01-20
   ```

6. **D−1**: the agents of V2 do their whole day, evening included. The videos of D start only after the evening of D−1 has its own.
7. **D−1, after the evening is in the planner**: pause **all** the agents of V2 (content, covers, image post, publishing), then switch on the four of V3. Never old and new together on the same day.
8. **D, 08:20**: the batch says `complete`, and ten posts are in Metricool: four at 09:00, two at 14:00, four at 20:00 (Threads goes with Instagram). At 09:05, 14:05 and 20:05 look at the accounts.
9. After a good week delete the automations of V2.

| Variable | V2, today | V3 |
| --- | --- | --- |
| `SOCIAL_CLOUD_BATCH_FROM` | not there | `2099-01-01`, then the first day |
| `SOCIAL_CLOUD_ORCHESTRATE` `_ARCHIVE` `_BRIEFS` `_PUBLISH` `_PUBLISH_FROM` `_MONITOR` | `production` `on` `on` `connector` `2026-12-30-evening` `on` | the same |

Nothing changes in Google Cloud: no role, no job, no service. Subtitled distribution is separately owner-approved (2026-12-31).

## Go back

1. Pause the four agents of V3.
2. Empty the variable:

   ```bash
   gh variable delete SOCIAL_CLOUD_BATCH_FROM --repo LucaSartorio/MindMapsAnime
   ```

3. Look at the planner: what is scheduled goes out.
4. Switch the agents of V2 on, from the first slot that is not in the planner.

Nothing is lost: records, videos, briefs, manifests, receipts and history have the same names and contracts in both. Videos already made for tomorrow are used by V2 as they are. Notes and batch files stay, unread. To take the code away too, revert the pull request:
an older image ignores what it does not know.

## Costs

| A month | V2 | V3 |
| --- | --- | --- |
| Google Cloud, list price | about $1.30 | about $1.35: same videos, a few more copies to Drive and reads of the bucket (assumed) |
| After the free tier, if nothing else uses it | about $0.42 | about $0.45 |
| A choice that changes during the night | | $0.02 each time |
| Rehearsal | | $0.04 each |
| GitHub Actions | free, public repository | the same; more minutes, about 1 to 2 hours a day |
| Metricool API, AI services | none | none |
| ChatGPT | the plan of today | the same plan, fewer starts: [above](#agents) |

Estimates on [these prices](SOCIAL_CLOUD.md#costs), not a bill.

## Tests

`tests/cloudBatch.test.ts`, in `npm run social:validate`. Growth engine, queue checks, orchestrator, documents and receipts are the real code; GitHub, Cloud Run, Drive, Metricool and the agents are **simulated**.

| Asked | |
| --- | --- |
| Two selections that fit together | twelve days in a row, every rule checked on each video; third, foreign and reversed videos refused |
| Early production | a day made only by events, from the day before |
| Scheduler late or silent | no scheduled run at all; the merge of 05:20 alone brings the day to `ready` |
| Change of date and of hour | both Sundays of 2027 |
| Interruption | stopped after 1 to 28 writes, then taken up: two executions, never three |
| Batch partly done, blocked video | the rest is scheduled, the block is said |
| Missing cover, missing picture | cover of the engine; the image post waits, and the recovery makes it |
| Metricool refuses for a while, or its answer is lost | only the missing posts are made |
| Receipts already there | read as scheduled, nothing handed over again |
| Concurrency | three runs together |
| Test and production | a rehearsal writes only in its lane and in `Test/` |
| From V2 and back | last evening of V2; back in the middle of a day |

## Limits and risks

- **Never seen for real**: a batch in the cloud, the events of GitHub for these files, the four prompts, the transfer to Metricool with the new files. Simulated tests do not make the system reliable: the rehearsal and the first week do.
- **The agents are the clock, and the weakest part.** ChatGPT can start late, skip a step, or lose an app. The videos are there since the day before; queue, pictures and scheduling are not. If the four do not run, nothing is published.
- **08:00 is not promised.** 07:30 needs minutes for ten posts and three transfers, and the recovery comes after. What is safe: a slot is never published late, and what is missing is said.
- **The Recovery Agent can not repair everything**: a video refused by its checks, a refused post or an expired permission need a person.
- **The cover** saved by ChatGPT can not be seen by the cloud (`drive.file`), nor can it be changed once the post is scheduled.
- **The planner is only seen by the agents.** A post deleted by hand in Metricool stays `scheduled` here until its hour.
- **Metrics of the last night** arrive after the choice of the videos: the queue takes the newer choice, so what is lost is one render.
- **A new image installed during a run** ends it; the next merge or scheduled run goes on.
- **GitHub Actions down**: nothing starts, from any trigger. Files already in Drive are enough for the Publishing Agent.

# Social cloud: monitoring, costs, readiness

How the [cloud layer](SOCIAL_CLOUD.md) says that something is wrong, what it costs, what was tested and how, and the order in which the owner can switch it on.

> **State (2026-12-29).** Everything here is written and tested with simulated services, and **off**. No alert was created on Google Cloud, no notice was ever sent, no post was ever
> made. Production is still the one of today.

- [Monitoring](#monitoring) · [Alerts outside GitHub](#alerts-outside-github) · [Costs](#costs) · [Limits that can be set](#limits-that-can-be-set)
- [Tests](#tests) · [What is ready](#what-is-ready) · [Activation](#activation) · [Go back](#go-back) · [Checklist](#checklist) · [Risks](#risks)

## Monitoring

`cloud/monitor/`, on with the variable `SOCIAL_CLOUD_MONITOR` = `on`. It runs at the end of each run of the orchestrator, in the same job: no other machine, no other schedule, no agent.
It only reads, apart from its own notes in `handoff/<mode>/monitor/state.json`, and needs no new role on Google Cloud.

| Control | Finding | Repairs itself |
| --- | --- | --- |
| Slot without a video | `slot-missed` | no, the content goes to the next slot |
| Render failed, repeated, late | `render-failed` · `render-repeated` · `video-late` | no · yes · perhaps |
| Video refused by its checks | `video-not-valid` | no |
| Cover missing | `cover-missing` | the cover of the engine is used |
| Not scheduled, or not in time | `not-scheduled` | until 5 minutes before the hour |
| Refused, failed, removed from the planner | `publication-failed` | no |
| Receipts missing | `receipts-missing` | no |
| Metricool: passing error, token or plan | `metricool-error` · `metricool-refused` | yes · no |
| Drive: permission, refusal, full, nearly full | `drive-permission` · `drive-refused` · `drive-full` · `drive-nearly-full` | no, the files wait |
| Files not copied to Drive | `archive-late` · `archive-stuck` | yes · no |
| Cloud Run: execution failed, job gone | `execution-failed` · `job-missing` | yes · no |
| Workflows failed (deploy, render, receipts) | `workflow-failed` | no |
| Orchestrator broken or silent | `orchestrator-failed` · `orchestrator-idle` | no |
| Backlog, space | `backlog` · `bucket-large` · `bucket-grows` | no |
| The same video twice | `duplicate` | no |
| Loops and limits | `retry-loop` · `runs-limit` · `compute-limit` · `budget` | [below](#limits-that-can-be-set) |

With the [daily batch](SOCIAL_CLOUD_BATCH.md#monitoring) on, also `batch-late` (repairs itself), `batch-blocked` and `image-unverified`.

**Notices.** The run becomes red and GitHub writes to the owner, as for any failed workflow; the page of the run has cause, what to do and whether it repairs itself. No other service, no
address in the repository.

- Told once; again after a day if it is still there, then every three days. Something that comes and goes is not new for 6 hours.
- What repairs itself is told only if after 2 hours it still has not.
- Open for a day, or worse than before: it becomes critical, and is told at once.
- What is over and can't be repaired (a lost slot) is told once.
- A **summary of the day**, short, after 21:00 on the page of the run and in Drive (`Publishing/<date>-day.summary.report.json`). It makes no run red.

Without the variable everything stays as it was: a run is red each time something is wrong.

**What it can't see**

- Whether a ChatGPT automation is on, ran or failed: there is no way to ask. Only what it leaves is seen: covers handed in with `deliver`, receipts, the queue pull request. In shadow mode it does not judge today's production.
- The image post of 14:00, which leaves no receipt, and a cover saved in Drive by an agent (it is not visible to the archive).
- A run that stops before the orchestrator starts (GitHub, sign-in to Google): red every time, not once.
- Its own silence. If GitHub stops, `orchestrator-idle` is said only when it comes back: this is why there are the alerts below.

## Alerts outside GitHub

Two rules of Cloud Monitoring write an e-mail: **no video finished for 23 hours and a half** (the longest Google allows), and **more than one failed execution in an hour**. Only when videos are made every day: in
`dry-run` nothing runs and the first would always fire.

```bash
PROJECT=animapverse-media-engine-01 ALERT_EMAIL=you@example.com tools/social-engine/cloud/infra/setup-alerts.sh
```

It prints the commands; with `--apply` it runs them. Not run yet, so whether the metric behaves as documented is to be seen. Price: free now; Google begins to charge **not before 2027-09-01**, $0.35 a month for each, $0.70 in all.

## Costs

`npm run social:cloud -- report --month 2027-01 --lane production --store gs://…` prints the lines of the month, each marked `measured` or `assumed`.
Prices, sources and sizes: [Costs](SOCIAL_CLOUD.md#costs), `europe-west1`, read on 2026-12-28.

| Kind of number | Value | Where from |
| --- | --- | --- |
| **List price**, whole month | about **$1.30**, $0.04 a day | seconds measured on real runs × list price; requests, registry and deployments assumed |
| **Permanent free tier** taken off | about **$0.42**, $0.014 a day | true only if no other project of the billing account uses it |
| Promotional credits | not known here | Console › Billing › Reports › Credits. They hide the price and end |
| **Really billed** | **not known here** | the same page |
| Alerts, from 2027-09-01 | $0.70 more | only if they are created |
| Reads of the monitor | about $0.02 | assumed: 60 for each run |
| Metricool API | from €54 a month (€43 if paid yearly) | **not needed**: the connector does without it |
| ChatGPT | the plan of today | the use is shown only by ChatGPT: [how to measure it](SOCIAL_CLOUD_AGENTS.md#today-and-after) |

The system is cheap, not free: covered by credits is not the same as costing nothing.

## Limits that can be set

| | Default | When it is reached |
| --- | --- | --- |
| Attempts of one video | 5 (`SOCIAL_CLOUD_MAX_ATTEMPTS`), 3 with the same error | the slot fails, said |
| Executions of one slot | 2 | the slot fails, said |
| Runs a day | 20 (`SOCIAL_CLOUD_MAX_RUNS_PER_DAY`) | nothing new starts; said from 80% |
| vCPU-seconds a month | 60,000 (`SOCIAL_CLOUD_MONTHLY_VCPU_SECONDS`) | nothing new starts; said from 80% |
| Requests for one post | 3 | that network is given up, said |
| Budget of the month | $3 at list price (`SOCIAL_CLOUD_MONTHLY_BUDGET_USD`) | only a warning, from 80% of what the month will cost at this pace |
| Size of the bucket | 10 GiB (`SOCIAL_CLOUD_MAX_BUCKET_GIB`) | only a warning, from 80%, or if it grows by half in a week |

The four that stop something do it with a red run, never in silence. None of them touches quality, bitrate, resolution, hours or networks. A **budget alert of Google Cloud is not a ceiling**: it writes and
stops nothing, and the bill can go beyond it.

## Tests

**Simulated** (`npm run social:validate`; no network, no account). `tests/cloudE2e.test.ts` runs whole days, at the hours of the workflow, with the real code of orchestrator, archive, publisher, briefs, receipts and monitor.
Cloud Run, Drive, Metricool, ChatGPT and the video are fakes: it proves that the parts fit and recover, not that the services behave like that.

| Asked | Scenario |
| --- | --- |
| AM and PM cycle, image post | 1, 2, 3 |
| Change of day, change of hour | 4, 5 |
| Deployment during a cycle | 6 |
| Already published, planner with a part of the posts | 7, 8 |
| Answer of Metricool lost, 400, 429 | 9, 10, 11 |
| Crash during the upload, after scheduling | 12, 13 |
| Receipt not saved | 14 |
| Cover missing, video not valid | 15, 16 |
| Drive not available, full, credentials expired (Drive and Metricool) | 17, 18, 19 |
| Rollback, runs at the same time, back after an interruption | 20, 21, 22 |

They found four things, corrected: the publisher asked for a person every morning before the queue pull request had time to be merged; posts scheduled without receipts were reported as not scheduled; the agent, late, could not write
the missing receipts; briefs did not carry the time of their own run.

**Real**, seen by the owner: the worker, four approved videos, deployment, retry after a crash, copy to Drive, first runs of the orchestrator in `dry-run`.

**By hand, on the real cloud**: the workflow *Social cloud E2E test* runs one whole cycle at any hour, with publishing simulated ([SOCIAL_CLOUD_E2E](SOCIAL_CLOUD_E2E.md)). Its first real run is still to be made.

**Never tested for real**: Metricool (API and connector with the new manifest), the three prompts in ChatGPT, a picture saved in Drive by ChatGPT, the notices, the alerts, a shadow week, the production lane.

## What is ready

```
catalog/next.json (growth engine, the only selector)
   └─ orchestrator (GitHub Actions) ── Cloud Run: render, voice, subtitles, checks
         ├─ briefs ──► Drive ──► Image Agent, Image Post Agent ──► Drive (name agreed)
         ├─ publisher ──► manifest ──► Drive ──► Publishing Agent ──► Metricool
         │      └─ (off, needs a higher plan) Metricool API
         ├─ archive job ──► Drive: videos, covers, manifests, receipts, reports
         └─ monitor ──► red run, summary of the day        Cloud Monitoring ──► e-mail
receipts pull request ──► State Bot ──► history.json ──► back to the growth engine
```

| Part | Written | Tested, simulated | Seen for real |
| --- | --- | --- | --- |
| Worker, deployment, archive, orchestrator | yes | yes | yes, orchestrator only `dry-run` |
| Manifest, connector way | yes | yes | no |
| Metricool API | yes | yes, answers from the public documentation | **can't be**: needs a plan with the API and a token |
| Briefs, prompts, hand-off of pictures | yes | files yes, prompts only against the schemas | no |
| Monitor, limits, cost report | yes | yes | no |
| Alerts of Cloud Monitoring | yes | script with a false `gcloud` | no |

## Activation

Each step only after the one before has worked; each is undone by emptying its variable.

1. Merge the three pull requests **in order**: publishing, agents, monitoring. Nothing changes: every new switch is off. The deployment installs the new image by itself.
2. `SOCIAL_CLOUD_MONITOR` = `on`. In `dry-run` the page of the run shows its table.
3. Run `setup-automation.sh` again, which adds what the production lane needs ([command](SOCIAL_CLOUD_PUBLISHING.md#switch-on)).
4. `SOCIAL_CLOUD_ORCHESTRATE` = `shadow`, `SOCIAL_CLOUD_BRIEFS` = `on`, `SOCIAL_CLOUD_PUBLISH` = `dry-run`. **At least a week**: videos, briefs and manifests in `Test/`, today's production untouched. Then the alerts (`setup-alerts.sh`).
5. In the same week, by hand and on `Test/`: does the image agent manage to save in Drive? Write down calls and usage of ChatGPT, old and new.
6. Open the first manifests next to what the old agent published for the same video: same words, settings, hour?
7. The change, with the [checklist](#checklist) done: [publishing](SOCIAL_CLOUD_PUBLISHING.md#switch-on) from step 3 on, with the [agents](SOCIAL_CLOUD_AGENTS.md#switch-on).
8. After a good week in production, delete the old automations. Until then they are only paused.

`SUBTITLED_DISTRIBUTION_ENABLED` stays `false` in all of this: it is a decision of its own.

## Go back

| What is wrong | Do |
| --- | --- |
| Publishing | pause the new agents, `SOCIAL_CLOUD_PUBLISH` = `off`, look at the planner, switch the old ones on ([details](SOCIAL_CLOUD_PUBLISHING.md#stop-and-go-back)) |
| Pictures | pause the image agent: the engine's cover is used |
| A new image of the worker | workflow **Social cloud deploy**, `rollback` |
| Everything | `SOCIAL_CLOUD_ORCHESTRATE` empty. `Social render` and today's agents need nothing of the cloud |
| Too many notices | `SOCIAL_CLOUD_MONITOR` empty |

Receipts, history and files stay: nothing is deleted by going back.

## Checklist

- [ ] Seven days in shadow, 14 slots of 14 `ready`, none `missed`
- [ ] Every video of them watched, or at least one for each kind of content
- [ ] Copies in Drive complete, permission of Drive "In production" and not "Testing"
- [ ] Manifests compared with what was really published: words, settings, hour, networks
- [ ] A picture saved in Drive by ChatGPT, found under its name; or the decision to use the engine's covers
- [ ] The subjects and the 4:5 shape of the image post approved
- [ ] The apps Google Drive and Metricool of ChatGPT see those files; what the Metricool plan allows is known
- [ ] A notice arrived by e-mail at least once, and the summary of the day is clear
- [ ] Really billed amount read in the Console, without the credits
- [ ] Old automations written down (prompt, hour, apps), so that they can come back
- [ ] First slot chosen, at least a day ahead, old agents paused after the slot before it

## Risks

- **Two publishers on the same slot.** Three protections (first slot, history and receipts, planner), but through the connector the last look is the agent's. The old automation must be paused.
- **Metricool has no idempotency key**: a post without an answer is looked for in the planner before anything else, and by two different words it would not be recognised. A person who changes the text by hand makes it look new for the API way.
- **GitHub starts late or not at all.** Eleven chances for each morning and twelve for each evening; if all are lost, so is the slot, and nothing goes out late. It happened on 2026-12-30: no run between 05:37 and 08:51, `slot-missed`.
  The [daily batch](SOCIAL_CLOUD_BATCH.md#why-v2-was-late) is the answer.
- **Agents are not programs**: they can skip a step. Texts and hours are in the manifest, receipts are checked before they are accepted, but the posts of the connector are only seen through the receipts it writes.
- **Prices and plans change.** Those here were read on 2026-12-28 and 29.

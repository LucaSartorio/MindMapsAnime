# Social cloud agents

What ChatGPT still does once the [cloud layer](SOCIAL_CLOUD.md) publishes, and how little of it: three prompts that read one file each. The files are written by the
orchestrator; nothing here changes today's automations.

> **State (2026-12-29).** Written, tested with simulated answers, **not in use**. The automations of today were not opened, read or changed. No run of these prompts was ever
> made, so every number about ChatGPT below is an estimate.

> **Daily batch.** All the work of a day in one go, with four other prompts (`agents/v3/`): [SOCIAL_CLOUD_BATCH](SOCIAL_CLOUD_BATCH.md#agents). The ones here stay for V2 and for going back.

- [The three agents](#the-three-agents) · [Files they read](#files-they-read) · [How a picture gets back](#how-a-picture-gets-back) · [Today and after](#today-and-after)
- [Switch on](#switch-on) · [Go back](#go-back) · [Limits](#limits)

## The three agents

| Prompt | Runs (Rome) | Model and effort | Reads | Leaves |
| --- | --- | --- | --- | --- |
| [`image-agent.md`](../tools/social-engine/agents/image-agent.md) | 06:45 and 17:10 | the standard model with image generation, normal effort | one brief | one cover in Drive |
| [`image-post-agent.md`](../tools/social-engine/agents/image-post-agent.md) | 11:30 | the same | one brief | one picture in Drive, posts in Metricool |
| [`publishing-agent.md`](../tools/social-engine/agents/publishing-agent.md) | 08:05 and 19:05 | standard model, **low** effort: nothing to decide | one manifest | posts in Metricool, one pull request of receipts |

The hours leave the orchestrator, which GitHub can start late, about an hour. Names of models change: pick the plan's ordinary one, not the one that reasons longest. Five runs a day, plus the
Content Agent of today.

**What stays outside, and why**

| Still ChatGPT | Because |
| --- | --- |
| Pictures (two covers, one post) | no paid image service is wanted, and a template would lower the quality |
| Metricool | the API needs a more expensive plan ([what Metricool allows](SOCIAL_CLOUD_PUBLISHING.md#what-metricool-allows)). With it, both publishing runs disappear; the image post would need its picture handed in first |
| Queue pull request (Content Agent) and receipts pull request | the workflows can only read the repository, on purpose. The queue puts a video in `history.json`, without which no receipt is accepted |

## Files they read

Drive, `AniMapVerse Social/<YYYY-MM>/Publishing/` (in shadow mode under `Test/`). The highest revision is the valid one.

| File | Contract | When |
| --- | --- | --- |
| `<date>-morning.r1.brief.json`, `<date>-evening…` | `social-creative-brief/1` | as soon as the video is chosen |
| `<date>-image.r1.brief.json` | the same, with `publication` inside | first run of the morning |
| `<slot>.r1.publication.json` | [`social-publication/1`](SOCIAL_CLOUD_PUBLISHING.md#manifest) | video checked and in Drive |
| `<slot>.scheduled.report.json`, `.published.`, `.missed.`, … | `social-publication-report/1` | for people: how it went |

Schema of the brief: [`social-creative-brief.schema.json`](../tools/social-engine/publication/schemas/social-creative-brief.schema.json). The prompt of a cover is the one the engine has always written next to
each video (`creative/coverPrompt.ts`), without the line that names the answer of a quiz.

**The image post** is chosen by the selector of the growth engine, `selectNext`, with the same rules and knobs, over journeys and match-ups (a quiz needs its places one after the other).
Never a subject that already was a video or an image post, never the characters or the world of today's videos. Hook, call to action and captions come from the same banks. Five points of view
take turns, so that two pictures in a row do not look alike. It lives in the bucket and does not touch `next.json`: no new content type, no other frequency.

One thing to check at the first shadow week: the repository has no trace of what the agent of 14:00 makes today, so subjects and size (4:5, 1080×1350) are a proposal, not a copy of it.

## How a picture gets back

A picture made in ChatGPT is not visible from Google Cloud, and the permission of the archive (`drive.file`) shows only the files the archive made. So the link is **a name agreed in advance**:

1. The brief says name and folder. The manifest says the same name, `cover.status` = `expected`, and the engine's cover as `fallback`.
2. The image agent saves the file there with its own access to Drive. The publishing agent looks for that name once.
3. Not there: the cover of the engine, drawn for every video, already checked and in Drive. A slot is never lost for a cover.

**To be verified on the real account**: that ChatGPT may *save* a picture in Drive from a scheduled run. Nothing official was found that promises it: it depends on plan and app, and some
people report that it fails. If it can't, a person can hand the picture in, from Cloud Shell; it is checked (shape, size, type), archived, and used at once by the publisher:

```bash
npm run social:cloud -- deliver --store gs://animapverse-media-engine-01-social-media --mode production --slot 2027-01-15-morning --file cover.png
```

## Today and after

| | Today | After |
| --- | --- | --- |
| Video, voice, subtitles, checks | GitHub, worker and agents around them | Cloud Run |
| Which file, hash, captions, settings, order of the parts, doubles | worked out by the agent at each run | in the manifest |
| Cover prompt, subject and words of the image post | agent | brief |
| What a publishing run reads | `catalog.json` 0.94 MB, `history.json` 0.77 MB, artifact, summary, manifest, worker report | one file of about 10 KB |
| "Published" confirmations | almost never written | in the same run, from the same look at the planner |

Tool calls of one publishing run, counted on the steps of the [publishing contract](SOCIAL_PUBLISHING_CONTRACT.md) and of the new prompt:

| | Today | After |
| --- | --- | --- |
| Find what to publish (catalog, history, open pull requests, pending receipts) | 4–6 | 2 |
| Get and check the file (artifact, archive, summary, manifest, hash, voice version and its report) | 6–9 | 0 |
| Cover | 1–2 | 0–1 |
| Planner, before and after | 2–3 | 2 |
| Create posts | 4–5 | 4 |
| Receipts (branch, files, pull request, checks, merge) | 7–8 | 4–8 |
| **Total** | **24–33** | **12–17** |

About **half the calls**. What is read falls much more, from about 1.7 MB to about 10 KB, and with it reasoning: whether the total saving is in the hoped 60–80% **is not known**. It is measured like this:
for one week write down, for each run of today and for each run in shadow, calls and minutes shown by ChatGPT, and the usage of the plan before and after. Nothing in the code can read them.

## Switch on

Only by the owner, after [publishing](SOCIAL_CLOUD_PUBLISHING.md#switch-on) is ready. In shadow first: nothing is published, the pictures go in `Test/`.

1. Variable `SOCIAL_CLOUD_BRIEFS` = `on` (needs `SOCIAL_CLOUD_ARCHIVE` = `on`). Read the briefs of a few days in `Test/<month>/Publishing/`.
2. In ChatGPT, create the three agents **paused**, each with its prompt and only the apps it names.
3. Run the image agent by hand on a brief of `Test/` (tell it the folder): does the file arrive in Drive with the right name?
4. The day of the change: pause the old publishing, cover and image post agents after their last slot; then `SOCIAL_CLOUD_PUBLISH_FROM` and `SOCIAL_CLOUD_PUBLISH` = `connector`; then switch on the new ones.
   **Never old and new together on the same slot.** The Content Agent stays as it is.
5. Watch the first morning, image post and evening in Metricool.

## Go back

1. Pause the three new agents. 2. `SOCIAL_CLOUD_PUBLISH` = `off`. 3. Look at the planner: what is scheduled there goes out. 4. Switch the old agents on.
The old ones read `history.json`, which knows everything the new ones did through their receipts. `SOCIAL_CLOUD_BRIEFS` empty stops the briefs; pictures already made stay in Drive.

## Limits

- What an [end-to-end test](SOCIAL_CLOUD_E2E.md) makes is never for the agents: folder `Test/E2E`, names `E2E-TEST_…`, `publishable: false`. It checks the files the agents read, not the agents.
- Whether a ChatGPT automation is on, ran, or failed can't be asked by a program. It is seen from what it leaves: receipts for the videos; **nothing at all for the image post**, whose result is only in Metricool
  (with the daily batch it leaves [a note](SOCIAL_CLOUD_BATCH.md#notes-in-the-repository)).
- The receipts have no Threads and no image posts: the contract was not changed.
- A cover with other proportions than 9:16 is cropped by the agent; the publishing agent does not measure it again.
- An image post chosen today can become a video in the future: the plan of the videos does not know the image posts.

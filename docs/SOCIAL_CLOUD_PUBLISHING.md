# Social cloud publishing

From a finished video of the [cloud worker](SOCIAL_CLOUD.md) to posts that are really in the planner. It decides nothing editorial: which video, its words and
its order come from the growth engine; [the receipts](SOCIAL_PUBLISHING_CONTRACT.md) stay the only way the repository learns what was published.

> **State (2026-12-29).** Written and tested against simulated planners. **Off**: today's ChatGPT agents publish everything, exactly as before. Nothing here
> has ever spoken to the real Metricool.

- [What Metricool allows](#what-metricool-allows) · [Two ways to publish](#two-ways-to-publish) · [Manifest](#manifest) · [One post, whatever happens](#one-post-whatever-happens)
- [Whose slot is it](#whose-slot-is-it) · [Files](#files) · [Receipts](#receipts) · [Switch on](#switch-on) · [Stop and go back](#stop-and-go-back) · [Limits](#limits)

## What Metricool allows

Read on 2026-12-29 on Metricool's own pages ([sources](#sources)).

| Function | Documented | Here | To be verified with the real account |
| --- | --- | --- | --- |
| Connector (MCP) in ChatGPT: read the planner, create and change posts | yes, every plan | manifest for the agent | already used every day by today's agents |
| REST API, `app.metricool.com/api` | yes, **only plans Advanced and Custom** (Advanced: from €43 a month billed yearly, €54 monthly) | `publish/metricool.ts`, never built unless chosen | everything: which plan the account has, token, answers |
| Upload of a file from a private place | yes, `upload-transactions` of the API | yes | that the function is enabled for the account ("403 Feature not enabled") |
| Reels on Instagram, Facebook, TikTok, Threads; Shorts on YouTube | yes | yes, with the settings of today | — |
| Cover: Instagram, Facebook | yes, 1080×1920 | yes | — |
| Cover: YouTube Shorts | shown only if the channel is verified **and** YouTube enabled Shorts thumbnails | sent anyway | whether the channel has it |
| Cover: TikTok | uploaded image only for **Business** accounts; otherwise a frame of the video | sent anyway | type of the account |
| Image post: Instagram, Facebook, Threads | yes | yes | — |
| Image post: YouTube Community | **no**: Metricool schedules only videos and Shorts | left out, and said in the manifest | — |
| A key against duplicates in the request | no (`jobId` is an undescribed optional field) | done here, by looking at the planner | — |
| The minute a post went out | no | the receipt says so in its notes | — |

**Access through the connector is not access to the API.** The connector signs in as the person, inside ChatGPT; it gives no token to anybody else. Using that session
from Google Cloud, private addresses of the planner, or a browser driven by a program were excluded: they break without notice and against the terms.
**The connector stays the operating way**; the API costs a more expensive plan, which nobody asked for.

## Two ways to publish

| `SOCIAL_CLOUD_PUBLISH` | Who schedules | |
| --- | --- | --- |
| empty, `off` (default) | nobody new | nothing begins; what was handed over and not used is taken back |
| `dry-run` | nobody | in `shadow` it writes the manifest, marked as not for use; everywhere it says what it would do |
| `connector` | ChatGPT, from the manifest | recommended |
| `metricool-api` | the orchestrate workflow | needs a plan with the API, a token, and a way to the repository for its receipts ([Receipts](#receipts)) |

The two real ones exist only with `SOCIAL_CLOUD_ORCHESTRATE=production`: in any other mode the program turns them into `dry-run`.

```
result ─► hand-off ─► publisher ─┬─ connector ─► manifest ─► social-archive ─► Drive ─► ChatGPT ─► Metricool
(every run of the workflow)      │                                                        └─ receipts PR ─► history
                                 └─ metricool-api ─► look ─► create ─► look again ─► receipts in the bucket
```

The slots are those of [Orchestration](SOCIAL_CLOUD.md#orchestration): 09:00 and 20:00, Rome. The image post of 14:00 has the same
kind of manifest inside its brief, and one agent makes and publishes it: [Social cloud agents](SOCIAL_CLOUD_AGENTS.md).

## Manifest

`social-publication/1`, one per slot: `handoff/<mode>/manifests/<slot>.r<n>.json` in the bucket, and, through the archive, `<month>/Publishing/<slot>.r<n>.publication.json` in Drive.
Schema: [`social-publication.schema.json`](../tools/social-engine/publication/schemas/social-publication.schema.json), generated from the table that checks it (`npm run social:schema`).

It is never changed. If things change (some networks are done, the cover arrived, publishing was stopped) there is a new revision: **the highest is the valid one**.

| Field | |
| --- | --- |
| `publishable`, `blockedBy` | `false` = do nothing with it, and why |
| `slot`, `publishAt`, `publishAtRome`, `notAfter` | after `notAfter` (5 minutes before) nothing is scheduled without a person |
| `renderId`, `contentType`, `title`, `language` | |
| `media` | the version with voice: name, SHA-256, bytes, length, 1080×1920, checks, address in bucket and Drive |
| `cover` | `artistic`: there · `expected`: name and folder to look for · `engine`: use the one of the engine. `fallback`: that one |
| `posts[]` | networks, text, settings exactly as Metricool wants them, whether the cover goes with it, idempotency keys |
| `skipped[]` | networks left out, and why |
| `receipts[]` | file name and content of each receipt: only what Metricool answered is to be added |
| `confirm[]` | earlier posts whose publication nobody has written down: found with the same look at the planner |

**Fewer requests.** Networks share a post when text and settings allow it. The growth engine writes different words for Instagram, Facebook, YouTube and TikTok, so a video needs
four posts, not five: Threads goes with Instagram, whose caption fits its 500 characters. If one day it does not, the first of the other captions that fits is used; none = Threads
is left out and it is said. No caption is written or cut here.

## One post, whatever happens

- **Key**: slot + video + network, always the same. Metricool has no field for it, so the proof is the planner: same network, same hour, same words, or the known uuid.
- **Look before asking**: without an answer of the planner nothing is created. What is there is adopted.
- **Written before asking**: the request is recorded, then sent. After a crash or a lost answer the next run finds "asking", looks, and asks again only after 5 minutes without the post.
- **An accepted request is not a scheduled post**: only the planner counts. A draft, a post to be approved, one without its video: `review`, with an alarm, never `scheduled`.
- **One at a time**: a lock per slot (the same as the renders), and conditional writes.
- **Only what is missing** is asked for again; three requests per network at most.

| Answer | Means | Then |
| --- | --- | --- |
| 400, 404, 422 | refused as it is | final for that post; the others go on; alarm |
| 401 | token no longer valid | everything stops, no attempt used up, alarm; goes on by itself once fixed |
| 403 | no permission, or a plan without the API | the same |
| 429 | too many | pauses that grow, with a random part, at least `Retry-After`; then the next run |
| 5xx or no answer, while reading or uploading | temporary | 4 tries, then the next run |
| 5xx or no answer, **while creating** | it may exist | never repeated blindly: look, wait, look |

A video already out on a network, part N before part N − 1, a video not in `history.json` (its receipts would be refused), a version not approved: blocked. **Nothing is ever published late
by itself**: a slot that did not make it is `missed`, and a person decides.

## Whose slot is it

Two publishers must never take the same slot. No program can switch off an automation of ChatGPT, or see whether it is on, so there are more barriers:

1. **The owner pauses the old agent** before switching on the new one ([Switch on](#switch-on)). This is the one that cannot be checked by code.
2. `SOCIAL_CLOUD_PUBLISH_FROM` names the first slot of the new publisher. It is required; earlier slots are never touched.
3. Another video at that hour in `history.json`, in a receipt on its way, or (API) in the planner: the slot is left alone, with an alarm.
4. A slot is finished by the publisher that began it, whatever the variables say later.
5. The state machine of the receipts refuses a second post for the same video and platform, as today.

## Files

| Way | Decision |
| --- | --- |
| Official upload to Metricool (API) | **used by `metricool-api`.** From the private bucket straight to the storage of Metricool, in pieces with their SHA-256; addresses about to end are asked for again |
| File in Drive, taken by the connector | **used by `connector`.** Metricool documents "a file in Google Drive (linked to your Metricool account)"; the archive has already put it there and checked its hash. The Drive integration is in the paid plans, from Starter. Drive is an archive that is there anyway, not a stop added on purpose |
| Signed address of Cloud Storage | **not used.** Metricool writes that "private or temporary URLs are skipped", and it would need one more permission (`iam.serviceAccounts.signBlob`) |
| Public bucket or public Drive folder | excluded |

## Receipts

The format does not change and knows four platforms. **Threads** is followed apart: in the state of the slot (API: seen in the planner; connector: inferred from Instagram when they are the same post).

- `connector`: the agent opens the pull request it opens today, with the receipts already written in the manifest.
- `metricool-api`: receipts are written in the bucket, valid for the existing pipeline and made again if one is lost. **Nobody carries them into the repository yet**: the workflows have a read-only token
  on purpose, and only the State Bot writes the state. Until the owner decides how, `npm run social:cloud:orchestrate -- receipts` puts them in `publication/pending/` of a checkout, for a pull request.

Today "published" is almost never written down (about 20 confirmations against some 400 schedulings), and a public video is deleted from the bucket only when the receipts say it is published everywhere.
`confirm[]` fixes this without another run of an agent.

## Switch on

The whole order, with what must be true before: [activation](SOCIAL_CLOUD_READINESS.md#activation).

Decided by the owner, after the shadow week of [Switch on](SOCIAL_CLOUD.md#switch-on). Nothing here was done.

1. New roles and lane: run the setup again; it only adds what is missing. The new age rule for small records needs `REPLACE_LIFECYCLE=yes`.

   ```bash
   PROJECT=animapverse-media-engine-01 REPLACE_LIFECYCLE=yes tools/social-engine/cloud/infra/setup-automation.sh --apply
   ```

2. In shadow, `SOCIAL_CLOUD_PUBLISH` = `dry-run`: read some manifests in `AniMapVerse Social/Test/<month>/Publishing/`.
3. Choose the first slot, at least a day ahead: `SOCIAL_CLOUD_PUBLISH_FROM` = `2027-01-15-morning`.
4. `SOCIAL_CLOUD_ORCHESTRATE` = `production`, still with publishing off: videos are made in the production lane, today's agents go on.
5. After the last slot of the old publisher: **pause its automation in ChatGPT**, switch on the new ones ([agents](SOCIAL_CLOUD_AGENTS.md#switch-on)), then `SOCIAL_CLOUD_PUBLISH` = `connector`.
6. Watch the first slot in Metricool: cover on each network, original sound, no added music, vertical, hour.

For `metricool-api`, only if the plan already includes the API: secret `social-metricool` = `{"token": "…", "userId": "…", "blogId": "…"}` in Secret Manager, readable by `social-orchestrator` only:

```bash
gcloud secrets add-iam-policy-binding social-metricool --project=animapverse-media-engine-01 --member=serviceAccount:social-orchestrator@animapverse-media-engine-01.iam.gserviceaccount.com --role=roles/secretmanager.secretAccessor
```

## Stop and go back

- **Now**: pause the ChatGPT automation (connector), and set `SOCIAL_CLOUD_PUBLISH` = `off`. The next run takes back the manifests not used yet; nothing new is created.
- **What is already in Metricool goes out**: to stop it, delete it there. It is not put back.
- **Back to the previous publisher**: `off`, then switch its automation on. It reads the same history, so it sees what is done. If a slot was half done, wait until its receipts are applied.
- **On again**: slots that were taken back go on with a new revision, if there is still time. State, manifests and receipts stay in the bucket.

## Limits

- Tried without Metricool by the [end-to-end test](SOCIAL_CLOUD_E2E.md): same code, a planner in memory (`simulated.ts`), refused on a real bucket.
- Never tried against the real Metricool: names and values come from its documentation, `short`/`public` for YouTube also from its published MCP package.
- That Threads and Instagram can share a post with a cover that Threads does not show is an inference: check it at the first slot.
- With the connector, between receipts nothing is known: a post the agent created without a receipt is invisible here. The agent looks at the planner first for this reason.
- A post deleted by a person in Metricool is seen only by the API way.
- Runs of GitHub can be late by many minutes. The last ones before 09:00 are at 08:31 and 08:51.
- The daily queue pull request and the render on GitHub stay: they are what puts a video in `history.json`.

## Sources

[API and MCP plans](https://help.metricool.com/mcp-limits-and-plan-requirements-h72jg) · [connector or API](https://help.metricool.com/mcp-vs-api-access-what-is-the-difference-5y3ib) · [API reference](https://app.metricool.com/api/swagger.json) ·
[ChatGPT connector](https://help.metricool.com/how-to-connect-metricools-mcp-with-chatgpt-0lrl3) · [scheduling through it](https://help.metricool.com/more-scheduling-options-with-metricools-mcp-ylkdd) · [covers](https://help.metricool.com/how-to-add-a-cover-thumbnail-to-your-posts-jabtw) ·
[YouTube](https://help.metricool.com/schedule-and-publish-on-youtube-gof0k) · [limits per day](https://help.metricool.com/daily-posting-limits-on-social-media-sh58j) ·
[characters](https://help.metricool.com/character-limit-for-each-social-network-6e93w) · [prices](https://metricool.com/pricing/)

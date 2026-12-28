# Social narration contract

> Internal. What the social engine writes **next to** every video so that a voice, subtitles and an artistic cover
> can be added later: narration script, narrative timeline, cover prompt. The repository generates **text only**: no
> audio, no subtitles burned in, no image, no AI and no remote call. The rendered MP4 stays silent and immutable.

```
template data + scene timeline ──► story (templates/<t>/story.ts)
                                      ├─► narration/      script.json · script.txt
                                      ├─► narration/      timeline.json (scenes + subtitle model)
                                      └─► creative/       cover-prompt.txt
```

One story per video, built from the **same resolved data and the same timeline function** as the composition
(`planJourney`, `planGuess`, `planVersus`). Nothing re-reads a dataset, and the growth engine still decides everything
editorial: hook and CTA are copied, never rewritten; captions stay in `growth/metadata.ts`.

## Files

| In `output/` | In the CI artifact | Content |
| --- | --- | --- |
| `<stem>.script.json` | `scripts/` | the contract for a voice worker (below) |
| `<stem>.script.txt` | `scripts/` | the same lines ready to be read, one per line |
| `<stem>.timeline.json` | `timelines/` | every scene: window, canonical entities, line, subtitle model |
| `<stem>.cover-prompt.txt` | `creative/` | prompt for an artistic cover, used by a person |

`<stem>.manifest.json` (still `schemaVersion` 1) gains optional fields; manifests made before have none of them and
every reader accepts that: `versions` (`rendering`, `remotion`, `branding`, `narration`, `coverPrompt`), `narrative`
(`status`, `issues`, `scriptChecksum`, `estimatedSpeechSeconds`, `availableSeconds`…), `outputs` (`file` + `sha256` of
the four files and of the cover), `inputDigest`. `render-summary.json` items gain `script`, `scriptText`, `timeline`,
`coverPrompt`, `narrationStatus` (nullable). History and catalog formats did not change.

Same plan → same bytes: no dates, wording seeded by `renderId` + `NARRATION_ENGINE_VERSION`. A version bump never
rewrites past files.

## `script.json`

| Field | Meaning |
| --- | --- |
| `scriptVersion`, `narrationEngineVersion` | shape of the file · generator |
| `renderId`, `contentId`, `contentType`, `language` | what it belongs to |
| `checksum` | sha256 of words + timing limits (independent of the MP4) |
| `video` | `{ file, sha256 }` of the MP4 in the artifact; `null` when written with `--story-only` |
| `fps`, `totalFrames`, `availableSeconds`, `estimatedSpeechSeconds` | time available · prudent estimate |
| `referenceVoice` | `kokoro-onnx` · `am_fenrir` · speed 1: the approved voice the estimates are calibrated on |
| `sync` | `mode: per-segment`, `gapSeconds`, `revealFrame`, `rule` |
| `text` | the whole script on one line |
| `segments[]` | `id` (= scene), `order`, `type`, `text` (as written), `tts` (to synthesize), `window`, `speech`, `entities`, `provenance` |
| `silentScenes` | optional scenes left without words on purpose |

`segments[].window` is the **visual** span of the scene. `speech` holds limits (`notBeforeFrame`, `latestEndFrame`) and
estimates (`estimated…`, `pauseAfterSeconds`). None of them is a word timestamp.

### Rules for a voice worker

1. Check `video.sha256` against the MP4 and the manifest, and `checksum` if the script was stored elsewhere.
2. Synthesize **each segment's `tts` on its own**, at speed 1.
3. Place it at `max(notBeforeFrame / fps, previous end + gapSeconds)`; the rest is silence.
4. Real durations win over estimates. If a line would cross `revealFrame` or the end of the video: stop and report.
   Never speed up, cut or drop a line. `narration/sync.ts` (`syncToAudio`) is the reference implementation.
5. Deliver under the approved audio-derivative rules, unchanged: `docs/SOCIAL_PUBLISHING_CONTRACT.md` (video stream
   copied, AAC, SHA-256, duration within 0.25 s, report SUCCESS). The original MP4 is never touched.

> **Reading `script.txt` in one go is not synchronised**: the voice would run ahead of the pictures and, in a guess or a
> versus, say the answer before the reveal. It is for people and for drafts.

### When there is no script

`narrative.status: "unavailable"` + `issues` (`unsupported-language`, `does-not-fit`, `unpronounceable`,
`early-reveal`, `empty`, `internal-error`…). The video is rendered anyway, the two script files are absent, the timeline
says why. English is the only language today; another one = a bank in `narration/bank.ts` + a speech profile in
`narration/speech.ts`.

## What the script may say

- Only facts already in the resolved video. Lines come from the deterministic bank; the least used variant goes first.
- **Journey**: stops in story order. A part never names places or events of later parts; "last stop" is only for the end
  of the whole journey.
- **Guess**: the clues in order, at least 1.2 s of silence before the reveal, the name (also part of it) only from the
  reveal on. `subtitles.hiddenUntil` carries the same limit.
- **Versus**: the rule (distinct places; story arcs when level) and the computed numbers. No outcome before the reveal,
  no claim about strength, ties told as ties.
- A line that doesn't fit is replaced by a shorter one. A long hook may finish over the next scene, and a long CTA may
  start up to 1 s early; nothing crosses a reveal.

Estimates come from ~100 lines measured with the approved voice, rounded up. Kokoro may still mispronounce Japanese
names: listen before distributing.

## Subtitles (prepared, not produced)

`timeline.json › subtitles` splits every line into sentences and words. All `startMs`/`endMs` are `null` and `status` is
`awaiting-audio` until they are **measured on the final voice**. Planned path, local tools only:

1. timings: token timestamps from the TTS when it gives them, else forced alignment of the known text, else local Whisper;
2. offset each segment by its cue from `syncToAudio`; fill `timingSource` and `audioDurationSeconds`; `status: aligned`;
3. export SRT (plain) and ASS (word karaoke: white text, current word in V15 gold, dark box);
4. at most two lines, inside the safe area (`layout`), above the platforms' bottom UI, never over the stop card;
   respect `hiddenUntil`, also for upcoming karaoke words;
5. burning them in creates a **new video derivative** (FFmpeg or Remotion). Today's contract only approves an
   audio-only derivative: it needs the owner's explicit approval first.

## Covers: three different things

- **Technical cover** `<stem>.cover.png`: rendered by Remotion with every video. Unchanged, still the default.
- **Cover prompt** `<stem>.cover-prompt.txt`: text written here. The part below `=== COPY FROM THE NEXT LINE ON ===` is
  the prompt; the line above it is only a reference (a render id can contain the answer of a guess).
- **Artistic cover**: an image a person may create elsewhere from the prompt. Never generated, stored or required here.

## Running in a container (Cloud Run Jobs ready, nothing deployed)

`social:render:queue` is a batch job: non-interactive, one video at a time, state on disk.

| Variable | Effect |
| --- | --- |
| `SOCIAL_PIPELINE_ROOT` | root of queue, history, output and cache (mounted volume or synced folder) |
| `SOCIAL_RENDER_LIMIT` | videos per run |
| `SOCIAL_RENDER_CONCURRENCY` | browser tabs per video: the CPU and memory knob |
| `SOCIAL_BROWSER_EXECUTABLE` | Chromium to use |
| `SOCIAL_LOG_FORMAT=json` | one JSON line per event with `severity` and `message` |

Exit codes: `0` ok · `1` failed or rejected items · `2` usage error. A retry after a kill reuses an MP4 only when render
id, input digest and SHA-256 all match.

Image requirements, not built here:

- Node 22, `npm ci` **with** devDependencies (Remotion lives there), the repository's `src/` and `public/`.
- Debian/Ubuntu base (glibc). Alpine needs extra care: Remotion ships a separate musl compositor and Chrome Headless
  Shell has no musl build.
- Chrome Headless Shell with its system libraries (`libnss3`, `libatk1.0-0`, `libgbm1`, `libasound2`…), baked into the
  image: do not download it at start. FFmpeg comes with Remotion, fonts are bundled with the engine.
- CPU only. Indicative start: 4 vCPU, 8 GiB, concurrency 2, task timeout well above `videos × 5 min`. Cloud Run keeps
  written files in memory: frames, bundle and MP4 count against the limit.
- Remotion may log "differing memory amounts" when the cgroup limit is lower than the host memory: harmless, but set
  `SOCIAL_RENDER_CONCURRENCY` explicitly because its default comes from the CPU count.
- The filesystem is ephemeral: a wrapper must upload `output/` and persist state. **State keeps being written only by the
  existing GitHub workflows**: a second writer needs its own design and approval. Two jobs must not share a root (the lock
  is a local file).
- No credential is read by the engine. Storage access belongs to the wrapper, through a service account.

## Commands

```bash
npm run social:render -- --template guess-character --anime attackontitan --character mikasa-ackerman --story-only
npm run social:validate   # includes every catalog content × every hook and CTA of the banks
```

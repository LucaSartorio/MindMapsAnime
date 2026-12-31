# Social media engine: voice, synchronized audio, karaoke subtitles

> Internal. Turns a rendered video and the script written next to it into **two derivatives**: the same video with an
> English voice, and the same video with voice and burned-in subtitles. Everything runs locally: no AI service, no
> network during a run, no second script. The original MP4 is read, never written.

```
render artifact (video · manifest · script.json · timeline.json)
   │ media/source.ts      identity, versions, SHA-256, script checksum, frames, reveal
   ▼
voice        media/voice/      Kokoro, one file per line        → audio/segments/*.wav
audio        media/audio.ts    syncToAudio, level, AAC          → audio/voice.wav · voice.m4a · audio-cues.json
narrated     media/compose.ts  video stream COPIED + voice      → derivatives/video-narrated.mp4
subtitles    media/subtitles/  words, panels, position, style   → subtitles/*.srt · *.ass · word-timestamps · timeline.aligned
final        media/compose.ts  one encoding, from the original  → derivatives/video-final.mp4
validate     media/validate.ts FFprobe, hashes, picture, sound  → reports/media-manifest.json · validation-report.json
```

The words come only from the narration engine ([SOCIAL_NARRATION_CONTRACT.md](SOCIAL_NARRATION_CONTRACT.md)). What may
be published is decided by [SOCIAL_PUBLISHING_CONTRACT.md](SOCIAL_PUBLISHING_CONTRACT.md) §3, not here.

## Commands

```bash
npm run social:media -- setup                       # once: model (354 MB, SHA-256 checked) + Python packages (hash-pinned)
npm run social:media -- list                        # renders in output/ and whether they can be narrated
npm run social:media -- run --render-id "character-journey:naruto:itachi-uchiha@en"
npm run social:media -- run --all --source /path/to/unpacked-ci-artifact --out /path/to/results
npm run social:media -- run --all --dry-run         # checks the inputs, writes nothing
npm run social:media -- voice|audio|narrated|subtitles|final|validate --render-id <id>   # up to that stage
npm run social:media -- benchmark --render-id <id>  # cold + cached run: time, CPU, memory of every stage
npm run social:media -- clean --days 30             # delete cached lines older than 30 days
npm run social:media:test                           # end to end with FFmpeg and a test voice (`-- --voice`: Kokoro too)
```

There is no `--resume`: running the same command again **is** the resume. `--fresh` ignores what is already done.

| Exit code | Meaning | Try again? |
| --- | --- | --- |
| 0 | done, every check passed | |
| 1 | malfunction (missing model, FFmpeg error, time limit) | yes, after fixing it |
| 2 | wrong usage | no |
| 3 | input rejected: files that do not belong together, no valid narration | no |
| 4 | content blocked: the real voice does not fit the video or would cross the reveal | no |
| 5 | a check failed or the subtitles are blocked: do not distribute what failed | after looking at the report |

| Variable | Default |
| --- | --- |
| `SOCIAL_MEDIA_MODEL_DIR` | `tools/social-engine/.cache/media/models` |
| `SOCIAL_MEDIA_PYTHON` | `tools/social-engine/.cache/media/venv/bin/python`. `setup` never changes another interpreter: install `media/voice/requirements.txt` in it yourself |
| `SOCIAL_MEDIA_FFMPEG`, `SOCIAL_MEDIA_FFPROBE` | from `PATH` |
| `SOCIAL_MEDIA_THREADS` | 2 (synthesis and encoder; set it to the vCPUs) |
| `SOCIAL_MEDIA_TIMEOUT_SECONDS` | 900, for each external program |
| `SOCIAL_MEDIA_MAX` | no limit; videos per run with `--all` |
| `SOCIAL_PIPELINE_ROOT`, `SOCIAL_LOG_FORMAT=json` | as in the rest of the pipeline |

None of them is a secret and the engine needs none.

## Input: when a video is refused

A render is chosen by the **render id in its manifest**, never by a similar file name. Unreadable manifests are skipped
with a warning; previews are read only with `--source tools/social-engine/output/preview`. Refused, with every reason listed:
a file missing or different from its SHA-256 in the manifest; script, timeline or video of another render or language;
words that do not match the script checksum; unknown contract versions; `narrative.status` other than `valid` (its issues
are repeated); an MP4 whose codec, size, fps, frames or duration are not those of the manifest; an MP4 that already has
sound (nothing is mixed). Videos rendered before the narration engine have no script and are refused.

## Voice

| | |
| --- | --- |
| Engine | kokoro-onnx 0.7.0 (MIT), onnxruntime 1.32.0 (MIT), CPU only |
| Model | Kokoro-82M v1.0 (Apache-2.0), 325.5 MB + voices 28.2 MB, URL and SHA-256 in `media/config.ts` |
| Voice | `am_fenrir`, `en-us`, speed 1: the approved one. Another voice = `VOICE` + a new approval |
| Phonemes | espeak-ng through phonemizer (**GPL-3.0**, used as a separate program; nothing of it is distributed with a video) |
| Requirements | Linux x86-64 (tested), Python 3.12+ (numpy), about 170 MB of packages; every package pinned by hash |

**Same voice as the approved derivatives.** The model file is the export of the same weights that also returns how long
each phoneme lasts. Compared with the export used so far: with the same number of threads the audio is identical sample by
sample; with another number of threads the largest difference is 0.000002 of full scale. The newer export published by
kokoro-onnx also returns durations but gives a different sound at every run, so it was discarded.

One request per line (`segments[].tts`), one file per line. A line is refused if it is silent, or far faster or slower
than its estimate. The Python part (`media/voice/kokoro_worker.py`) only turns text into phonemes and phonemes into
sound; every decision is in TypeScript.

**Pronunciation.** espeak reads romaji as English ("Sasuke" → *sasook*, "Kazekage" → *kayzkidge*). About 330 names have
their own phonemes, built from their syllables, in `media/voice/pronunciation.ts`. They change the sound only: script,
subtitles and datasets keep their spelling. To add a name, append it to the list (an apostrophe before the stressed
syllable when it is not the last but one) and bump `PRONUNCIATION_VERSION`.

## Audio

- Position: `narration/sync.ts`, unchanged: `start = max(notBeforeFrame / fps, previous end + gap)`. No line is sped up,
  cut or dropped.
- Blocks the video (exit 4), with the numbers: a missing line, a line that crosses the reveal, one that ends after the
  video, one that ends more than 0.5 s after its scene's words should be over. Smaller delays are **warnings**, listed in
  the report and in the manifest.
- Level: one gain for the whole track to **−16 LUFS**, and a limiter that touches only the highest peaks, at most 5 dB
  (ceiling −1 dBTP). No compressor, no equalizer. Kokoro's own track measures about −15.5 LUFS with peaks up to
  +1.3 dBTP: written as it is, those peaks would clip.
- Delivered: AAC 192 kbit/s, 48 kHz, stereo, as long as the video. Both derivatives carry the same AAC stream.
- No music.

## Words in time

Kokoro decides how many 25 ms frames each phoneme gets and builds the sound from them; the worker returns those numbers.
They are therefore the real times of the audio, not an estimate, and cost nothing more. What the engine adds is which
phonemes belong to which word (`media/voice/align.ts`): it compares the line with the same words read one by one, because
espeak joins some of them ("of the" → `ʌvðə`), and pairs them with the written words ("vs" is shown, "versus" is said).
If a line cannot be split with certainty the reason is reported, the subtitled video is **not** produced and the narrated
one is.

Alternatives considered:

| | Words | Precision | Cost |
| --- | --- | --- | --- |
| **Durations of the model (used)** | those of the script | 25 ms; starts 13 ms (median) from the sound, measured on 43 lines | none |
| Whisper `small.en`, local | recognised again: 228 of 248 equal, the others are names and spellings | about 100 ms early (median) against the model's times and the sound | 480 MB of model, 4 s per video |
| Forced alignment | those of the script | 20 ms, but needs a second acoustic model | another model and its dependencies |

Whisper was used once, outside the repository, as an independent listener: it understood every ordinary word.

## Subtitles

- **Text** = `segments[].text`, checked word by word. Panels of one or two lines, 780 px at most, that break after
  punctuation when they can; two short sentences may share one.
- **Style** (`media/subtitles/style.ts`, one place): Inter 700 at 56 px (SIL OFL 1.1, the same package as the videos),
  white, the word being said in V15 gold `#e9c58f`, on a dark rounded panel at 80%. The highlight goes off in real pauses.
- **Reveal**: a line listed in `hiddenUntil` can't appear, not even as a coming word, before its frame; checked on the
  real times.
- **Files**: `.srt` and `.ass` with the same panels and times, `word-timestamps.json`, and `timeline.aligned.json`: a copy
  of the source timeline with `status: aligned`, `timingSource: tts` and the times in milliseconds.

### Position

Subtitles stay between y 150 and 1620 (`SAFE`), centred and narrow enough to leave the right side to the icons of Reels,
Shorts and TikTok. Inside that band there is no single free strip: cards, pins, counters and the comparison move. So each
template says what its scenes show, and where (`templates/<t>/areas.ts` → `areas` in `timeline.json`), from the same data,
timing and camera that draw them:

- `clear`: name and brand, card, active pin and its label, counter, comparison, countdown, answer, call to action;
- `avoid`: the other pins.

The panel takes the height closest to the usual one of its scene that covers nothing `clear` and as few pins as possible.
A line keeps one height; if that is impossible each panel finds its own. No image analysis: same input, same position. An
overlap that can't be avoided is a warning in the report. Timelines written before `areas` use the usual heights.
If you move something in a component, update its box in `narration/areas.ts`.

## Validation

`reports/validation-report.json`: `status` is `SUCCESS` only if every check of both videos passed.

| Both videos | Narrated only | Subtitled only |
| --- | --- | --- |
| MP4 with one H.264 and one AAC stream, faststart | video stream identical (SHA-256 of the packets) | same audio stream as the narrated video |
| size, fps, pixel format, number of frames | | every frame against the original, panels excluded (at least 32 dB PSNR) |
| duration within 0.25 s | | a frame of every panel: white text, gold word, dark panel |
| loudness −16 ± 1 LUFS, true peak ≤ −1 dBTP | | times, text, reveal, lines, SRT |
| voice within 10 ms of its place (cross-correlation) | | |
| original MP4 still has its SHA-256 | | |

`reports/media-manifest.json` adds: identity, script checksum, SHA-256 and size of every file, versions (model, voice,
packages, alignment, style, FFmpeg), loudness before and after, media facts, warnings, seconds of every stage.

The automatic checks do not judge how the voice sounds. Listen to a video before approving a new voice or model.

## Cache and resume

`reports/stages.json` keeps, for every stage, a hash of all it depends on and the SHA-256 of what it wrote. A stage is
repeated only if one of them changed: a new style repeats subtitles, final video and validation; a new encoding the final
video; one new line only that line (`.cache/media/segments/`, shared by all videos) and what follows. Each line is saved
as soon as it is said. If a stage fails, the files that came after it are deleted: an old video is never left in the place of
the new one. Files are written under a temporary name and renamed when complete; leftovers of a killed run are
removed at the next start. One run at a time per video (lock file).

The versions in `media/config.ts` are part of those hashes: **bump the one of the stage you change**.

## Contracts of the derivatives

| | `audio-only/1` · `video-narrated.mp4` | `subtitled/1` · `video-final.mp4` |
| --- | --- | --- |
| Video | the original packets | encoded once from the original: H.264 High, CRF 17, same size, fps and frames |
| Status | approved, unchanged | **approved, required for new Reel publications** |
| `distributionEnabled` | true when valid | true when valid |

The owner approved subtitled distribution on 2026-12-31; the flag in `media/config.ts` and §3 of the publishing contract agree. The orchestrator uses the validated `video-final.mp4` and its archived copy; it never silently falls back when subtitles are missing. Previously validated results can be reused after verification, without regenerating video or modifying historic reports. To roll back, change the flag and contract together. Render id, deduplication, receipts, captions, hook and CTA never change: a derivative is another file of the same content.

Nothing calls this engine today: no workflow, no automation, no render. Removing `media/`, `cli/media.ts` and the two npm
scripts removes it.

## Running in a container (ready, nothing deployed)

One command, no prompt, state on disk, exit codes above. Image, on top of the one of the renderer
([SOCIAL_NARRATION_CONTRACT.md](SOCIAL_NARRATION_CONTRACT.md)):

- Ubuntu 24.04: FFmpeg 6.1 with libass and libx264 (`apt-get install ffmpeg`) and Python 3.12. It is the only FFmpeg tested;
  another version changes the encoded bytes and must pass `social:media:test` first.
- Run `social:media -- setup` **while building the image**: about 0.5 GB of model and packages. Never at start.
- Set `SOCIAL_MEDIA_THREADS` to the vCPUs. Keep `.cache/media/segments` and the results on a volume to resume after a retry;
  without one, a retry starts from the original video.
- SIGTERM stops FFmpeg and the voice at once, releases the lock and keeps the finished stages (exit 143).
- The engine writes only its results folder and its cache: no queue, history or receipts. **It is not a second writer of the
  social state**, and uploading the results belongs to a wrapper: [the cloud worker](SOCIAL_CLOUD.md).

## Cost

### Measured

2026-12-28, Xeon 2.1 GHz, FFmpeg 6.1.1, one process group limited by cgroup in CPU and memory (swap off). Itachi journey,
27 s, 9 lines, empty cache.

| | 2 vCPU · 2 GiB | 2 vCPU · 4 GiB | 4 vCPU · 8 GiB |
| --- | --- | --- | --- |
| voice (model load 0.8 s included) | 8.9 s | 9.8 s | 6.9 s |
| audio | 2.4 s | 2.4 s | 2.5 s |
| narrated video | 0.1 s | 0.1 s | 0.1 s |
| subtitles | < 0.1 s | < 0.1 s | < 0.1 s |
| final video | 24.8 s | 27.7 s | 16.4 s |
| validation | 9.3 s | 10.3 s | 9.6 s |
| **whole command** | **46.9 s** | **51.9 s** | **36.9 s** |
| CPU time | 85 s | 94 s | 97 s |
| highest memory (kernel) | 662 MiB | 659 MiB | 711 MiB |
| same command again, nothing to do | 0.3 s | 0.3 s | 0.3 s |

The first two columns differ by the noise of a shared machine: memory does not limit this step. The heaviest of the six demo
videos (Goku part 2, 21 MB, a very detailed map) takes 64.1 s, 118 s of CPU and 680 MiB on 2 vCPU · 4 GiB.

Rendering the original video (Remotion, 2 tabs, 2 vCPU · 4 GiB): 191.5 s, 372 s of CPU, 2,457 MiB. **It does not fit in
2 GiB.** Files of a video: original 3-21 MB, narrated +0.5 MB, final +1-2 MB, everything else about 6 MB.

### Projection, not a measurement

Cloud Run Jobs list price, first-tier region, read on 2026-12-28: $0.000018 per vCPU-second and $0.000002 per
GiB-second, whole life of the instance, at least 1 minute ([pricing](https://cloud.google.com/run/pricing)). Per video:
measured time + 20 s to start (an assumption). A cloud vCPU can be slower than this one.

| Per month | Render + voice, 2 vCPU · 4 GiB (264 s) | vCPU-s | GiB-s | Voice only, 2 vCPU · 2 GiB (67 s) |
| --- | --- | --- | --- | --- |
| 60 videos (2 a day) | $0.70 | 31,680 | 63,360 | $0.16 |
| 62 videos | $0.72 | 32,736 | 65,472 | $0.17 |
| 62 + 10% repeated | $0.79 | 36,010 | 72,019 | $0.18 |
| 62 + 25% repeated | $0.90 | 40,920 | 81,840 | $0.21 |

The monthly free quota (240,000 vCPU-s and 450,000 GiB-s per billing account) covers Jobs too; it is **not** deducted here. Newer
measurements, made in the real container, and the whole bill: [SOCIAL_CLOUD.md](SOCIAL_CLOUD.md#costs). Billed apart:

| | Estimate |
| --- | --- |
| Storage of the results, about 40 MB a video, 2.5 GB a month kept | about $0.05 a month for every month kept |
| Image in Artifact Registry, 3-4 GB (0.5 GB free) | about $0.35 a month for every version kept |
| Cloud Scheduler | 3 jobs free, then $0.10 each a month |
| Download from Google's network, 2.5 GB a month | about $0.30 at $0.12 per GB (to be checked for the region) |
| Logs, taxes, exchange rate | not estimated |

**Cheapest configuration that works:** 2 vCPU · 4 GiB for render and voice in one job. 2 vCPU · 2 GiB is enough if the
video is still rendered on GitHub Actions. 4 vCPU · 8 GiB is faster but costs more per video. Nobody can guarantee zero.

## Limits

- English only, one voice. Pronunciation covers the listed names; others are read by espeak.
- The scripts are short and telegraphic by design (phase 1): the voice reads them as they are.
- Some maps have Italian labels drawn in the image ("Area Ovest", "il continente"). They belong to the map files, not here.
- Subtitles may cover the route, map texts and, when nothing else is free, an inactive pin.
- Moving a panel between lines is possible when a card or a pin takes its place.

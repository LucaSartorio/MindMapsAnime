/** Voice & subtitle engine, without FFmpeg or the voice model (those: `npm run social:media:test`). */
import assert from 'node:assert/strict';
import { mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { COLORS } from '../lib/theme';
import { levels, placeLines, readWav, writeWav } from '../media/audio';
import { mediaSettings, MODEL, PYTHON_PACKAGES, SUBTITLED_DISTRIBUTION_ENABLED, VOICE } from '../media/config';
import { fileSha256, produceFile, removeUnfinished } from '../media/files';
import { BlockedError, placeAudio, timedSegments } from '../media/pipeline';
import { findSource, listSources, loadSource, SourceError, type SourceFiles } from '../media/source';
import { buildAss, escapeAss } from '../media/subtitles/ass';
import { buildCues } from '../media/subtitles/cues';
import { subtitleFont } from '../media/subtitles/font';
import { placeCues } from '../media/subtitles/placement';
import { buildSrt, parseSrt } from '../media/subtitles/srt';
import { SUBTITLE_STYLE } from '../media/subtitles/style';
import { checkSubtitles } from '../media/validate';
import { AlignmentError, wordSpans, wordUnits } from '../media/voice/align';
import { applyPronunciation, pronounce, romajiPhonemes } from '../media/voice/pronunciation';
import { segmentKey, speak } from '../media/voice/speak';
import { availableWorldSlugs, loadWorld } from '../data/world';
import { narrate } from '../narration/engine';
import type { NarrationSegment } from '../narration/types';
import { pipelineDirs } from '../pipeline/dirs';
import { sha256 } from '../pipeline/storyOutputs';
import { TEMPLATE_LIST } from '../templates/registry';
import { section, test } from './harness';
import { cleanSandboxes, fakeVoice, MIKASA, rendered, sandbox } from './mediaFixtures';

const fakeRender = async (p: { renderId: string; resolved: { story: { totalFrames: number } } }, out: string) => {
  mkdirSync(path.dirname(out), { recursive: true });
  writeFileSync(out, `video ${p.renderId}`);
  return { width: 1080, height: 1920, fps: 30, durationInFrames: p.resolved.story.totalFrames };
};
const edit = (file: string, change: (doc: any) => void) => {
  const doc = JSON.parse(readFileSync(file, 'utf8'));
  change(doc);
  writeFileSync(file, JSON.stringify(doc));
};
/** Changes a script/timeline and signs it again in the manifest, so that only the wanted check can fail. */
const tamper = (files: SourceFiles, kind: 'script' | 'timeline', change: (doc: any) => void) => {
  edit(files[kind], change);
  edit(files.manifest, (m) => (m.outputs[kind].sha256 = fileSha256(files[kind])));
};
const rejected = (files: SourceFiles, code: string) =>
  assert.throws(() => loadSource(files), (err: unknown) => err instanceof SourceError && err.issues.some((i) => i.code === code) || assert.fail(`expected ${code}, got ${String(err)}`));

section('media: input');
const dirs = sandbox();
const files = await rendered(dirs, MIKASA, fakeRender);
const good = Object.fromEntries((['manifest', 'video', 'script', 'timeline'] as const).map((k) => [k, readFileSync(files[k])]));
const restore = () => (Object.keys(good) as (keyof typeof good & keyof SourceFiles)[]).forEach((k) => writeFileSync(files[k], good[k]));
const source = loadSource(files);

await test('a render is found by the id in its manifest, in output/ and in an unpacked CI artifact', () => {
  assert.equal(source.manifest.renderId, 'guess-character:attackontitan:mikasa-ackerman@en');
  assert.throws(() => findSource(dirs.output, 'guess-character:attackontitan:mikasa@en'), /source-not-found/);
  const artifact = path.join(sandbox().root, 'artifact');
  for (const [folder, kind] of [['manifests', 'manifest'], ['videos', 'video'], ['scripts', 'script'], ['timelines', 'timeline']] as const) {
    mkdirSync(path.join(artifact, folder), { recursive: true });
    writeFileSync(path.join(artifact, folder, path.basename(files[kind])), good[kind]);
  }
  assert.equal(listSources(artifact).length, 1);
  assert.equal(loadSource(findSource(artifact, source.manifest.renderId)).videoSha256, source.videoSha256);
});
await test('an unreadable manifest is skipped, a preview does not compete with the official render', () => {
  const { output } = sandbox();
  const put = (folder: string) => {
    mkdirSync(folder, { recursive: true });
    for (const kind of ['manifest', 'video', 'script', 'timeline'] as const) writeFileSync(path.join(folder, path.basename(files[kind])), good[kind]);
  };
  put(output);
  put(path.join(output, 'preview'));
  const warn = console.warn;
  const warnings: string[] = [];
  console.warn = (m: string) => void warnings.push(m);
  try {
    writeFileSync(path.join(output, 'broken.manifest.json'), '{"renderId": ');
    assert.equal(listSources(output).length, 1);
    assert.equal(path.dirname(findSource(output, source.manifest.renderId).video), output);
    assert.equal(listSources(path.join(output, 'preview')).length, 1);
  } finally {
    console.warn = warn;
  }
  assert.match(warnings[0], /broken\.manifest\.json skipped/);
});
await test('files that do not belong together are refused, with the reason', () => {
  const cases: [string, () => void][] = [
    ['video-sha256', () => writeFileSync(files.video, 'another video')],
    ['script-sha256', () => edit(files.script, (s) => (s.text += '!'))],
    ['timeline-sha256', () => edit(files.timeline, (t) => (t.revealFrame = 1))],
    ['script-checksum', () => tamper(files, 'script', (s) => (s.segments[1].tts = 'Something else.'))],
    ['script-video', () => tamper(files, 'script', (s) => (s.video.sha256 = 'x'))],
    ['render-id', () => tamper(files, 'script', (s) => (s.renderId = 'guess-character:attackontitan:eren@en'))],
    ['content-id', () => tamper(files, 'timeline', (t) => (t.contentId = 'x'))],
    ['language', () => tamper(files, 'script', (s) => (s.language = 'it'))],
    ['frames', () => tamper(files, 'timeline', (t) => (t.totalFrames += 1))],
    ['script-version', () => tamper(files, 'script', (s) => (s.scriptVersion = 2))],
    ['segments', () => tamper(files, 'script', (s) => (s.segments[1].id = '../../x'))],
    ['reveal', () => tamper(files, 'script', (s) => (s.sync.revealFrame += 30))],
    ['missing-file', () => rmSync(files.timeline)],
  ];
  for (const [code, spoil] of cases) {
    spoil();
    rejected(files, code);
    restore();
  }
  loadSource(files);
});
await test('no valid narration → no voice, with the reasons of the manifest; older renders have no script', () => {
  edit(files.manifest, (m) => (m.narrative = { ...m.narrative, status: 'unavailable', issues: [{ code: 'does-not-fit', sceneId: 'stop-02', message: '' }] }));
  assert.throws(() => loadSource(files), /narration-unavailable.*does-not-fit \(stop-02\)/);
  restore();
  edit(files.manifest, (m) => (delete m.narrative, delete m.outputs));
  rejected(files, 'no-narration');
  restore();
});

section('media: words and pronunciation');
await test('phonemes go to their words, also when espeak joins or changes them', () => {
  const show = (line: string, words: string[]) => wordSpans(line, words).map((s) => [...line].slice(s.start, s.end).join(''));
  assert.deepEqual(show('fˈɜːst ðə bˈɜːθ ʌvðə kɹˈɔs.', ['fˈɜːst', 'ðə', 'bˈɜːθ', 'ʌv', 'ðə', 'kɹˈɔs.']), ['fˈɜːst', 'ðə', 'bˈɜːθ', 'ʌv', 'ðə', 'kɹˈɔs']);
  assert.deepEqual(show('θˈɜːɾi tˈuː plˈeɪsᵻz.', ['θˈɜːɾi tˈuː', 'plˈeɪsᵻz.']), ['θˈɜːɾi tˈuː', 'plˈeɪsᵻz']);
  assert.throws(() => wordSpans('qqqqqqqq', ['fˈɜːst', 'stˈɑːp']), AlignmentError);
  assert.throws(() => wordSpans('ab', ['a', 'b', 'c']), AlignmentError);
});
await test('written words keep their spelling while the voice says something longer', () => {
  const pairs = (text: string, tts: string) => wordUnits(text, tts).map((u) => `${u.text}=${tts.split(' ').slice(u.spoken.start, u.spoken.end).join(' ')}`);
  assert.deepEqual(pairs('Naruto vs Sasuke.', 'Naruto versus Sasuke.'), ['Naruto=Naruto', 'vs=versus', 'Sasuke.=Sasuke.']);
  assert.deepEqual(pairs('Hunter x Hunter', 'Hunter Hunter'), ['Hunter x=Hunter', 'Hunter=Hunter']);
  assert.deepEqual(pairs('Hidan/Kakuzu attack', 'Hidan or Kakuzu attack'), ['Hidan/Kakuzu=Hidan or Kakuzu', 'attack=attack']);
  assert.deepEqual(pairs('Goku — begins', 'Goku, begins'), ['Goku —=Goku,', 'begins=begins']);
});
await test('Japanese names are read as Japanese, everything else is left alone', () => {
  assert.equal(pronounce('Sasuke'), 'sˈɑːskeɪ');
  assert.equal(pronounce("Naruto's"), `${pronounce('Naruto')}z`);
  assert.equal(pronounce('Hyūga,'), 'hjˈuːɡɑː');
  assert.equal(romajiPhonemes("'Ichigo"), 'ˈiːtʃiɡoʊ');
  for (const word of ['One', 'Tower', 'Marie', 'sasuke-kun', '10']) assert.equal(pronounce(word), null, word);
  const line = 'nˈɛkst sˈæsuːk.';
  const out = applyPronunciation(line, ['Next', 'Sasuke.'], [{ start: 0, end: 6 }, { start: 7, end: 14 }]);
  assert.equal(out.phonemes, 'nˈɛkst sˈɑːskeɪ.');
  assert.deepEqual(out.words.map((w) => [...out.phonemes].slice(w.start, w.end).join('')), ['nˈɛkst', 'sˈɑːskeɪ']);
  const initial = applyPronunciation('mˈʌŋki dˈiː. lˈʌfi', ['Monkey', 'D.', 'Luffy'], [{ start: 0, end: 6 }, { start: 7, end: 11 }, { start: 13, end: 18 }]);
  assert.equal(initial.phonemes, 'mˈʌŋki dˈiː lˈʌfi', 'an initial is not the end of a sentence');
});
await test('approved voice and pinned versions: config, requirements and contract agree', () => {
  assert.deepEqual([VOICE.engine, VOICE.name, VOICE.speed], ['kokoro-onnx', 'am_fenrir', 1]);
  const requirements = readFileSync(new URL('../media/voice/requirements.txt', import.meta.url), 'utf8');
  for (const [name, version] of Object.entries(PYTHON_PACKAGES)) assert.ok(requirements.includes(`${name}==${version} \\\n    --hash=sha256:`), name);
  for (const f of Object.values(MODEL.files)) assert.match(f.sha256, /^[0-9a-f]{64}$/);
});

section('media: voice cache');
await test('one file per line, linked to its scene; a cached line is not said again', async () => {
  const { root } = sandbox();
  const voice = fakeVoice();
  const run = (segments: NarrationSegment[], out: string, start = voice.start) => speak(segments, { cacheDir: path.join(root, 'cache'), outDir: path.join(root, out), start });
  const { segments } = await run(source.script.segments, 'a');
  assert.deepEqual(segments.map((s) => s.id), source.script.segments.map((s) => s.id));
  assert.deepEqual(readdirSync(path.join(root, 'a')).slice(0, 2), ['01-hook.wav', '02-clue-01.wav']);
  for (const s of segments) {
    assert.equal(fileSha256(s.file), s.sha256);
    assert.ok(s.words!.every((w, i) => w.end > w.start && (i === 0 || w.start >= s.words![i - 1].end) && w.end <= s.seconds));
  }
  assert.equal(voice.said.length, segments.length);
  const again = await run(source.script.segments, 'b');
  assert.equal(voice.starts(), 1, 'the model is not even started');
  assert.deepEqual(again.segments.map((s) => s.sha256), segments.map((s) => s.sha256));
  const changed = source.script.segments.map((s, i) => (i === 2 ? { ...s, text: 'Next clue: a new place.', tts: 'Next clue: a new place.' } : s));
  await run(changed, 'c');
  assert.deepEqual(voice.said.slice(segments.length), [changed[2].id], 'only the changed line');
  // A damaged cache entry is not trusted.
  writeFileSync(path.join(root, 'cache', `${segmentKey(changed[0].tts)}.wav`), 'broken');
  await run(changed, 'd');
  assert.equal(voice.said[voice.said.length - 1], changed[0].id);
});
await test('an interrupted synthesis goes on from the missing line and leaves no partial file', async () => {
  const { root } = sandbox();
  const options = { cacheDir: path.join(root, 'cache'), outDir: path.join(root, 'out') };
  const broken = fakeVoice({ failAt: 3 });
  await assert.rejects(() => speak(source.script.segments, { ...options, start: broken.start }), /voice stopped/);
  assert.deepEqual(readdirSync(options.cacheDir).filter((f) => /part|tmp/.test(f)), []);
  const second = fakeVoice();
  await speak(source.script.segments, { ...options, start: second.start });
  assert.equal(second.said.length, source.script.segments.length - 3);
});
await test('a cache emptied by another run does not matter to a run that has started', async () => {
  const { root } = sandbox();
  const cacheDir = path.join(root, 'cache');
  const said = fakeVoice();
  await speak(source.script.segments.slice(0, 4), { cacheDir, outDir: path.join(root, 'a'), start: said.start });
  const voice = fakeVoice();
  const { segments } = await speak(source.script.segments, {
    cacheDir,
    outDir: path.join(root, 'b'),
    start: voice.start,
    onLine: () => readdirSync(cacheDir).forEach((f) => rmSync(path.join(cacheDir, f), { force: true })),
  });
  assert.equal(segments.length, source.script.segments.length);
  assert.equal(voice.said.length, source.script.segments.length - 4);
});
await test('silence and absurd lengths are not a voice; words that cannot be told apart are declared', async () => {
  const { root } = sandbox();
  const at = (n: string) => ({ cacheDir: path.join(root, n), outDir: path.join(root, `${n}-out`) });
  await assert.rejects(() => speak(source.script.segments, { ...at('slow'), start: fakeVoice({ speed: 4 }).start }), /of audio for a line estimated/);
  const { segments } = await speak(source.script.segments, { ...at('scrambled'), start: fakeVoice({ scramble: true }).start });
  assert.ok(segments.every((s) => s.words === null && s.alignmentIssue));
  assert.throws(() => timedSegments(source.script, segments, segments.map((s, i) => ({ id: s.id, startSeconds: i, endSeconds: i + 1 }))), (e: unknown) => e instanceof BlockedError && e.code === 'alignment');
});

section('media: placement in time');
const estimates = (factor: number) => Object.fromEntries(source.script.segments.map((s) => [s.id, s.speech.estimatedSeconds * factor]));
await test('lines keep their scene, their order and the pause between them', () => {
  const { cues } = placeAudio(source, estimates(0.85));
  cues.forEach((c, i) => {
    const s = source.script.segments[i];
    assert.ok(c.startSeconds >= s.speech.notBeforeFrame / 30 - 0.001);
    if (i) assert.ok(c.startSeconds >= cues[i - 1].endSeconds + source.script.sync.gapSeconds - 0.002);
  });
});
await test('missing audio, audio over the reveal, past the end or too late stop the video, with the numbers', () => {
  const blocked = (durations: Record<string, number>, pattern: RegExp) => assert.throws(() => placeAudio(source, durations), (e: unknown) => e instanceof BlockedError && (assert.match(e.message, pattern), true));
  const base = estimates(0.85);
  const { think: _, ...without } = base;
  blocked(without, /think: no audio/);
  blocked({ ...base, think: 6 }, /think: runs into the reveal/);
  blocked({ ...base, cta: 9 }, /cta: ends after the video/);
  blocked({ ...base, 'clue-02': base['clue-02'] + 2.5 }, /clue-02: ends .*late/);
});
await test('WAV: written and read back, placed on the sample, never over the end', () => {
  const file = path.join(sandbox().root, 'a.wav');
  const tone = { samples: Float32Array.from([0.1, -0.5, 0.25]), sampleRate: 1000 };
  writeWav(file, tone);
  assert.deepEqual(readWav(file), tone);
  assert.equal(levels(tone.samples).peak, 0.5);
  const track = placeLines(new Map([['a', tone]]), [{ id: 'a', startSeconds: 0.005, endSeconds: 0.008 }], 0.01);
  assert.deepEqual([...track.samples].map((x) => Math.round(x * 100)), [0, 0, 0, 0, 0, 10, -50, 25, 0, 0]);
  assert.throws(() => placeLines(new Map([['a', tone]]), [{ id: 'a', startSeconds: 0.008, endSeconds: 0.011 }], 0.01), /after the video/);
  writeFileSync(file, readFileSync(file).subarray(0, 50));
  assert.throws(() => readWav(file), /truncated/);
});

section('media: subtitles');
const { segments: spoken } = await speak(source.script.segments, { cacheDir: path.join(dirs.root, 'c'), outDir: path.join(dirs.root, 'o'), start: fakeVoice({ speed: 1.1 }).start });
const cuesOf = () => {
  const { cues } = placeAudio(source, Object.fromEntries(spoken.map((s) => [s.id, s.seconds])));
  const timed = timedSegments(source.script, spoken, cues);
  const type = (id: string) => source.script.segments.find((s) => s.id === id)!.type;
  return { timed, ...placeCues(buildCues(timed, subtitleFont(), source.script.totalFrames / 30), type, source.timeline.areas, 30) };
};
await test('panels: at most two lines that fit, every word once, in time, nothing before the reveal', () => {
  const { placed } = cuesOf();
  const srt = buildSrt(placed);
  assert.deepEqual(checkSubtitles(placed, source, srt).filter((c) => !c.ok), []);
  for (const p of placed) assert.ok(p.width <= SUBTITLE_STYLE.maxTextWidth && p.y - p.height / 2 >= SUBTITLE_STYLE.band.top && p.y + p.height / 2 <= SUBTITLE_STYLE.band.bottom);
  const answer = placed.filter((p) => /mikasa|ackerman/i.test(p.lines.flat().map((w) => w.text).join(' ')));
  assert.ok(answer.length > 0 && answer.every((p) => p.start * 30 >= source.script.sync.revealFrame!));
  assert.equal(parseSrt(srt).length, placed.length);
});
await test('the checks catch overlaps, lost words, early answers and a different SRT', () => {
  const failed = (change: (cues: ReturnType<typeof cuesOf>['placed']) => void) => {
    const { placed } = cuesOf();
    const srt = buildSrt(placed);
    change(placed);
    return checkSubtitles(placed, source, srt).filter((c) => !c.ok).map((c) => c.id);
  };
  assert.ok(failed((c) => (c[1].start = c[0].end - 0.5)).includes('subtitle-times'));
  assert.ok(failed((c) => c[1].lines[0].pop()).includes('subtitle-text'));
  assert.ok(failed((c) => (c.find((x) => x.segmentId === 'reveal')!.start = 1)).includes('subtitle-reveal'));
  assert.ok(failed((c) => (c[0].start += 0.1)).includes('srt'));
});
await test('ASS: V15 colours, one gold word at a time, no gaps or overlaps, text cannot inject commands', () => {
  const { placed } = cuesOf();
  const ass = buildAss(placed, subtitleFont());
  const gold = `&H00${COLORS.brand.slice(5, 7)}${COLORS.brand.slice(3, 5)}${COLORS.brand.slice(1, 3)}`.toUpperCase();
  const lines = ass.split('\n').filter((l) => l.startsWith('Dialogue: 1'));
  assert.ok(lines.every((l) => l.split(gold).length <= 2));
  assert.equal(lines.filter((l) => l.includes(gold)).length, placed.flatMap((p) => p.lines.flat()).length);
  const spans = lines.map((l) => l.split(',').slice(1, 3));
  spans.forEach(([start, end], i) => assert.ok(end > start && (i === 0 || start >= spans[i - 1][1]), `${start} ${end}`));
  assert.equal(escapeAss('{\\pos(0,0)}a\nb'), '(⧵pos(0,0))a b');
});
await test('the font has every character of the subtitles, macrons included; unknown ones are an error', () => {
  const font = subtitleFont();
  assert.ok(font.width('Jinchūriki', 56) > font.width('Jinch', 56));
  assert.throws(() => font.width('写', 56), /U\+5199/);
});
await test('older timelines (no areas) get the usual height; same input, same position', () => {
  const { timed, placed } = cuesOf();
  assert.deepEqual(cuesOf().placed, placed);
  const old = placeCues(buildCues(timed, subtitleFont(), 22), () => 'cta', undefined, 30);
  assert.ok(old.placed.every((p) => p.y === old.placed[0].y) && old.covered.length === 0);
});

section('media: every content of the catalog');
await test('subtitles of every template never cover header, card, active pin, counter, comparison, answer or CTA', async () => {
  const worlds = await Promise.all(availableWorldSlugs().map(loadWorld));
  const covered: string[] = [];
  const missing = new Set<string>();
  let videos = 0;
  for (const template of TEMPLATE_LIST)
    for (const w of worlds)
      for (const [n, c] of template.scan(w, { worlds }).candidates.entries()) {
        if (n % 4) continue;
        const { story } = await template.resolve({ ...template.configFor(w.world.slug, c.subject, 'en', c.segment?.segment), ...(c.request ?? {}) } as never);
        const narration = narrate(story, c.subject);
        if (narration.status !== 'valid') continue;
        videos++;
        // Real words, with the times the script expects: evenly spread is enough to test the layout.
        const timed = narration.segments.map((s) => {
          const words = wordUnits(s.text, s.tts);
          const start = s.speech.estimatedStartFrame / story.fps;
          const each = (s.speech.estimatedSeconds * 0.85) / words.length;
          for (const char of s.text) if (!subtitleFont().has(char)) missing.add(char);
          return { id: s.id, sentences: [{ text: s.text, words: words.map((u, i) => ({ text: u.text, start: start + i * each, end: start + (i + 1) * each })) }] };
        });
        const type = (id: string) => narration.segments.find((s) => s.id === id)!.type;
        const result = placeCues(buildCues(timed, subtitleFont(), story.totalFrames / story.fps), type, story.areas, story.fps);
        for (const x of result.covered) if (x.share > 0.05) covered.push(`${template.cliName}:${c.subject} ${x.segmentId} over ${x.what} ${x.frames}f ${x.share}`);
      }
  assert.deepEqual([...missing], []);
  assert.deepEqual(covered, [], `${covered.length} of ${videos} videos`);
});

section('media: files and activation');
await test('a file appears only when complete; leftovers of a killed run are removed, results are kept', async () => {
  const { root } = sandbox();
  const file = path.join(root, 'x', 'a.wav');
  await assert.rejects(() => produceFile(file, async (tmp) => (writeFileSync(tmp, 'half'), Promise.reject(new Error('stop')))), /stop/);
  assert.deepEqual(readdirSync(path.dirname(file)), []);
  await produceFile(file, async (tmp) => writeFileSync(tmp, 'done'));
  writeFileSync(path.join(root, 'x', 'b.part-123.mp4'), 'half');
  assert.equal(removeUnfinished(root).length, 1);
  assert.deepEqual(readdirSync(path.dirname(file)), ['a.wav']);
});
await test('settings come from the environment and are checked', () => {
  const settings = mediaSettings('/c', { SOCIAL_MEDIA_THREADS: '3', SOCIAL_MEDIA_MODEL_DIR: '/m', SOCIAL_MEDIA_TIMEOUT_SECONDS: '5' });
  assert.deepEqual([settings.threads, settings.modelDir, settings.timeoutMs], [3, '/m', 5000]);
  const programs = mediaSettings('/c', { SOCIAL_MEDIA_FFMPEG: './bin/ffmpeg', SOCIAL_MEDIA_PYTHON: 'python3' });
  assert.deepEqual([programs.ffmpeg, programs.ffprobe, programs.python, programs.customPython], [path.resolve('bin/ffmpeg'), 'ffprobe', 'python3', true]);
  assert.equal(settings.customPython, false);
  assert.throws(() => mediaSettings('/c', { SOCIAL_MEDIA_THREADS: '-1' }), /SOCIAL_MEDIA_THREADS/);
});
await test('the subtitled video is not distributable until the owner activates its contract', () => assert.equal(SUBTITLED_DISTRIBUTION_ENABLED, false));
await test('nothing of the media engine is reachable from the renders, the site or the publication state', () => {
  const root = pipelineDirs().root;
  const users = ['pipeline', 'growth', 'publication', 'templates', 'components', 'render', 'narration', 'config', 'data', 'lib', 'analytics'].flatMap((folder) =>
    (readdirSync(path.join(root, folder), { recursive: true }) as string[]).filter((f) => /\.tsx?$/.test(f) && /from '[^']*\/media\//.test(readFileSync(path.join(root, folder, f), 'utf8'))).map((f) => `${folder}/${f}`),
  );
  assert.deepEqual(users, []);
  assert.ok(sha256('') !== '');
});
cleanSandboxes();

import type { StoryGuard } from '../../narration/types';
import { guardHit } from '../../narration/validate';
import { MEDIA_FILES } from '../../media/pipeline';
import type { ScriptFile, TimelineFile } from '../../media/source';
import { parseSrt } from '../../media/subtitles/srt';
import { VERTICAL_FORMAT } from '../../config/defaults';
import type { PlannedContent } from '../../pipeline/content';
import type { RenderManifest } from '../../pipeline/manifest';
import { BRANDING_VERSION } from '../../lib/theme';
import { mediaValidationPassed } from '../config';

/** One thing looked at. */
export type Check = { what: string; ok: boolean; detail: string };
type MediaCheck = { id: string; ok: boolean; detail: string };
type MediaReport = { renderId: string; status: string; sourceSha256: string; checks: { narrated: MediaCheck[]; subtitled: MediaCheck[] }; warnings: string[] };
type Issue = { id: string; level: 'error' | 'warning'; message: string };
type Cues = { renderId: string; scriptChecksum: string; durationSeconds: number; loudness: unknown; cues: { id: string; startSeconds: number; endSeconds: number; phonemes?: string }[]; issues: Issue[] };
export type Files = Record<string, { sha256: string; bytes: number }>;
/** Text of a file of the results. */
export type Reader = (rel: string) => Promise<string>;

const SOURCE = ['.mp4', '.manifest.json', '.script.json', '.script.txt', '.timeline.json', '.cover.png', '.cover-prompt.txt'];
/** Half a frame at 30 fps: times are written with three decimals. */
const SLACK = 0.017;
const words = (list: string[]) => (list.length ? list.join(', ') : 'nessuno');

/**
 * The worker has already refused a video that is not right. Here the finished files are read again from the store, by
 * another program, against the content that was asked for.
 */
export async function inspect({ files, read, plan, stem, commit, imageCommit }: { files: Files; read: Reader; plan: PlannedContent; stem: string; commit: string; imageCommit: string }) {
  const json = async <T>(rel: string) => JSON.parse(await read(rel)) as T;
  const missing = SOURCE.filter((ext) => !files[`source/${stem}${ext}`]?.bytes);
  if (missing.length) return { render: [{ what: 'file del render', ok: false, detail: `mancano ${missing.join(', ')}` }], voice: [], subtitles: [], script: '', prompt: '', report: null };
  const manifest = await json<RenderManifest>(`source/${stem}.manifest.json`);
  const script = await json<ScriptFile>(`source/${stem}.script.json`);
  const timeline = await json<TimelineFile>(`source/${stem}.timeline.json`);
  const scriptText = await read(`source/${stem}.script.txt`);
  const prompt = await read(`source/${stem}.cover-prompt.txt`);
  const guard = plan.resolved.story.guard;
  const seconds = manifest.durationSeconds;
  const scenes = new Map(timeline.scenes.map((s) => [s.id, s]));
  const outOfScene = script.segments.filter((s) => {
    const scene = scenes.get(s.id);
    return !scene || scene.window.startFrame !== s.window.start || scene.window.endFrame !== s.window.end;
  });

  const render: Check[] = [
    { what: 'file del render', ok: true, detail: `${SOURCE.length} file` },
    { what: 'commit', ok: imageCommit === commit, detail: `sorgente ${commit.slice(0, 12)}, immagine ${imageCommit.slice(0, 12)}` },
    { what: 'contenuto', ok: manifest.renderId === plan.renderId && script.renderId === plan.renderId && timeline.renderId === plan.renderId, detail: manifest.renderId },
    { what: 'formato', ok: manifest.resolution === `${VERTICAL_FORMAT.width}x${VERTICAL_FORMAT.height}` && manifest.fps === VERTICAL_FORMAT.fps && manifest.codec === 'h264', detail: `${manifest.resolution}, ${manifest.fps} fps, ${manifest.codec}, ${seconds} s` },
    { what: 'branding', ok: manifest.versions?.branding === BRANDING_VERSION, detail: `versione ${manifest.versions?.branding ?? 'assente'}` },
    { what: 'video originale', ok: manifest.sha256 === files[`source/${stem}.mp4`].sha256, detail: 'SHA-256 del manifest uguale al file' },
    { what: 'copione e scene', ok: script.segments.length > 0 && !outOfScene.length && script.checksum === timeline.narration.scriptChecksum, detail: outOfScene.length ? `fuori scena: ${words(outOfScene.map((s) => s.id))}` : `${script.segments.length} battute su ${timeline.scenes.length} scene` },
    { what: 'timeline', ok: timeline.totalFrames === manifest.frames && timeline.scenes.every((s, i) => s.window.endFrame > s.window.startFrame && (!i || s.window.startFrame >= timeline.scenes[i - 1].window.startFrame)), detail: `${timeline.totalFrames} fotogrammi` },
    { what: 'prompt della copertina', ok: prompt.trim().length > 200, detail: `${prompt.trim().length} caratteri` },
    { what: 'metadati di pubblicazione', ok: Boolean(manifest.social?.platformMetadata), detail: manifest.social?.platformMetadata ? `${manifest.social.platformMetadata.hashtags.length} hashtag` : 'assenti' },
  ];

  const report = await json<MediaReport>(`media/${MEDIA_FILES.report}`);
  const cues = await json<Cues>(`media/${MEDIA_FILES.cues}`);
  const at = new Map(cues.cues.map((c) => [c.id, c]));
  const unsaid = script.segments.filter((s) => !at.get(s.id));
  const early = script.segments.filter((s) => (at.get(s.id)?.startSeconds ?? Infinity) < s.speech.notBeforeFrame / script.fps - SLACK);
  const mixed = cues.cues.filter((c, i) => c.endSeconds <= c.startSeconds || c.endSeconds > seconds + SLACK || (i > 0 && c.startSeconds < cues.cues[i - 1].endSeconds - SLACK));
  const reveal = guard ? guard.untilFrame / script.fps : null;
  const spoiled = guard ? script.segments.filter((s) => (at.get(s.id)?.startSeconds ?? 0) < reveal! - SLACK && guardHit(`${s.text} ${s.tts}`, guard)) : [];
  const voice: Check[] = [
    ...mediaChecks(report.checks.narrated, 'video con voce'),
    ...report.checks.narrated.filter((c) => c.id === 'loudness' || c.id === 'true-peak').map((c) => ({ what: c.id, ok: c.ok, detail: c.detail })),
    { what: 'esito della validazione', ok: mediaValidationPassed(report.status) && report.renderId === plan.renderId, detail: report.status },
    { what: 'battute', ok: !unsaid.length && cues.cues.length === script.segments.length && cues.scriptChecksum === script.checksum, detail: unsaid.length ? `non dette: ${words(unsaid.map((s) => s.id))}` : `${cues.cues.length} su ${script.segments.length}` },
    syncCheck([...early.map((s) => s.id), ...mixed.map((c) => c.id)], cues.issues),
    { what: 'pronuncia', ok: cues.cues.every((c) => c.phonemes === undefined || c.phonemes.trim().length > 0), detail: 'fonemi presenti per ogni battuta (non è un ascolto)' },
    { what: 'nessuna anticipazione', ok: !spoiled.length, detail: guard ? (spoiled.length ? `${words(spoiled.map((s) => s.id))} prima di ${reveal} s` : `${guard.reason === 'answer' ? 'risposta' : 'esito'} mai detta prima di ${Math.round(reveal! * 10) / 10} s`) : 'questo formato non ha una risposta da proteggere' },
    { what: 'video originale intatto', ok: report.sourceSha256 === files[`source/${stem}.mp4`].sha256, detail: 'SHA-256 uguale prima e dopo' },
  ];

  const ass = await read(`media/${MEDIA_FILES.ass}`);
  const srt = await read(`media/${MEDIA_FILES.srt}`);
  const subtitles: Check[] = [
    ...mediaChecks(report.checks.subtitled, 'video con sottotitoli'),
    ...subtitleChecks(srt, ass, seconds, guard, script.fps),
    { what: 'video finale', ok: Boolean(files[`media/${MEDIA_FILES.final}`]?.bytes), detail: `${files[`media/${MEDIA_FILES.final}`]?.bytes ?? 0} byte` },
  ];
  return { render, voice, subtitles, script: scriptText, prompt, report };
}

/** Warnings of the voice are said and are no failure: a line may use the pause after its scene. */
export function syncCheck(outOfTime: string[], issues: Issue[]): Check {
  const errors = issues.filter((i) => i.level === 'error');
  const said = (list: Issue[]) => list.map((i) => `${i.id}: ${i.message}`).join('; ');
  const ok = !outOfTime.length && !errors.length;
  return { what: 'sincronizzazione con le scene', ok, detail: ok ? `nessuna battuta prima della sua scena, nessuna sovrapposizione${issues.length ? `; avvisi: ${said(issues)}` : ''}` : [...(outOfTime.length ? [`fuori tempo: ${words(outOfTime)}`] : []), said(errors)].filter(Boolean).join('; ') };
}

const mediaChecks = (list: MediaCheck[], what: string): Check[] => {
  const failed = list.filter((c) => !c.ok);
  return [{ what, ok: list.length > 0 && !failed.length, detail: failed.length ? failed.map((c) => `${c.id}: ${c.detail}`).join('; ') : list.length ? `${list.length} controlli superati: ${list.map((c) => c.id).join(', ')}` : 'nessun controllo eseguito' }];
};

export function subtitleChecks(srt: string, ass: string, seconds: number, guard: StoryGuard | null, fps: number): Check[] {
  const panels = parseSrt(srt);
  const bad = panels.filter((c, i) => !(c.end > c.start) || c.end > seconds + SLACK || !c.text.trim() || (i > 0 && c.start < panels[i - 1].end - SLACK));
  const spoiled = guard ? panels.filter((c) => c.start < guard.untilFrame / fps - SLACK && guardHit(c.text, guard)) : [];
  const lines = ass.match(/^Dialogue: 1,/gm)?.length ?? 0;
  return [
    { what: 'SRT', ok: panels.length > 0 && !bad.length, detail: bad.length ? `${bad.length} pannelli con tempi non validi` : `${panels.length} pannelli, tempi in ordine` },
    { what: 'ASS', ok: lines > 0 && ass.includes(`PlayResX: ${VERTICAL_FORMAT.width}`) && ass.includes(`PlayResY: ${VERTICAL_FORMAT.height}`), detail: `${lines} righe a ${VERTICAL_FORMAT.width}×${VERTICAL_FORMAT.height}` },
    { what: 'nessuna anticipazione nei sottotitoli', ok: !spoiled.length, detail: spoiled.length ? spoiled.map((c) => `${c.start} s`).join(', ') : guard ? 'risposta o esito mai scritti prima' : 'nulla da proteggere' },
  ];
}

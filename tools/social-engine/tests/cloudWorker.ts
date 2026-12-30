/** The worker on this machine, for the tests that make whole videos: real FFmpeg, a test tone as voice, a drawn picture in place of the browser. */
import assert from 'node:assert/strict';
import { mkdirSync } from 'node:fs';
import path from 'node:path';
import { drawFixture } from '../cloud/e2e/picture';
import { runJob, type JobOptions, type JobReport } from '../cloud/job';
import { checkRendered, type RenderVideo } from '../cloud/render';
import { stemOf, type JobRequest } from '../cloud/request';
import type { ObjectStore } from '../cloud/store';
import { mediaSettings } from '../media/config';
import { run } from '../media/process';
import { runBatch, type ItemRenderer } from '../pipeline/batch';
import { pipelineDirs } from '../pipeline/dirs';
import { readJsonFile, writeJsonAtomic } from '../pipeline/fs';
import { COMMIT } from './cloudFixtures';
import { fakeVoice, sandbox } from './mediaFixtures';

export const settings = { ...mediaSettings(pipelineDirs().cache), timeoutMs: 120_000 };
export const work = sandbox().root;
/** Switches and counters the tests look at. */
export const machine = { renders: 0, voice: fakeVoice() };
export const render: RenderVideo = async (request, dirs) => {
  machine.renders++;
  // Same files as the real renderer (cloud/render.ts), with a drawn picture.
  writeJsonAtomic(path.join(dirs.queue, `0001-${stemOf(request)}.json`), (request.source as { content: Record<string, unknown> }).content);
  const draw: ItemRenderer['render'] = async (p, out) => {
    const frames = p.resolved.story.totalFrames;
    mkdirSync(path.dirname(out), { recursive: true });
    await run(settings.ffmpeg, ['-v', 'error', '-nostdin', '-y', '-f', 'lavfi', '-i', 'testsrc2=s=1080x1920:r=30', '-frames:v', String(frames), '-c:v', 'libx264', '-preset', 'ultrafast', '-crf', '30', '-pix_fmt', 'yuv420p', out], settings);
    return { width: 1080, height: 1920, fps: 30, durationInFrames: frames };
  };
  const result = await runBatch({ dirs, createRenderer: async () => ({ render: draw, renderCover: async (_p, out) => drawFixture(out, 1080, 1920) }) });
  assert.equal(result.rendered.length, 1, JSON.stringify(result.failed));
  checkRendered(request, readJsonFile(path.join(dirs.output, `${stemOf(request)}.manifest.json`)) as Parameters<typeof checkRendered>[1]);
};
let execution = 0;
export const job = async (request: JobRequest, store: ObjectStore, extra: Partial<JobOptions> & { env?: NodeJS.ProcessEnv } = {}): Promise<{ report: JobReport; did: string[]; kept: string[]; lines: string[] }> => {
  const lines: string[] = [];
  const env = { SOCIAL_CLOUD_WORK: path.join(work, `machine-${++execution}`), SOCIAL_IMAGE_COMMIT: COMMIT, CLOUD_RUN_EXECUTION: `exec-${execution}`, ...extra.env };
  const report = await runJob(request, { store, render, startVoice: machine.voice.start, settings, pause: async () => undefined, write: (l) => lines.push(l), ...extra, env });
  return { report, lines, did: report.phases.filter((p) => !p.cached).map((p) => p.name), kept: report.phases.filter((p) => p.cached).map((p) => p.name) };
};

import { spawn } from 'node:child_process';
import { mkdirSync, readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { createInterface } from 'node:readline';
import { ProcessError, trackChild } from '../media/process';
import type { PipelineDirs } from '../pipeline/dirs';
import { readJsonFile, safeJoin, writeJsonAtomic } from '../pipeline/fs';
import type { RenderManifest } from '../pipeline/manifest';
import { ENGINE_DIR, REPO_ROOT } from '../render/paths';
import { LIMITS } from './config';
import { severityOf, type Log } from './log';
import { RequestError, stemOf, type JobRequest } from './request';

/**
 * The original video, made by the same command the GitHub workflow runs (`social:render:queue`) on a private folder that
 * holds this one content: no queue, history or catalog of the project is read or written. In a process of its own, so its
 * memory is free again before the voice starts.
 */
export type RenderVideo = (request: JobRequest, dirs: PipelineDirs, options: { tabs: number; log: Log }) => Promise<void>;

export const renderVideo: RenderVideo = async (request, dirs, { tabs, log }) => {
  if (request.source.type !== 'content') throw new RequestError('source', ['nothing to render']);
  mkdirSync(dirs.queue, { recursive: true });
  writeJsonAtomic(safeJoin(dirs.queue, `0001-${stemOf(request)}.json`), request.source.content);
  // Only what a render needs: nothing about the cloud goes in.
  const env = Object.fromEntries(Object.entries(process.env).filter(([k]) => /^(PATH|HOME|TMPDIR|LANG|LC_ALL|TZ|NODE_ENV)$|^SOCIAL_(?!CLOUD_)/.test(k)));
  const child = spawn(process.execPath, ['--import', 'tsx', path.join(ENGINE_DIR, 'cli', 'render-queue.ts'), '--id', request.renderId, '--no-catalog'], {
    cwd: REPO_ROOT,
    stdio: ['ignore', 'pipe', 'pipe'],
    env: { ...env, SOCIAL_PIPELINE_ROOT: dirs.root, SOCIAL_RENDER_CONCURRENCY: process.env.SOCIAL_RENDER_CONCURRENCY || String(tabs), SOCIAL_LOG_FORMAT: 'json', TSX_TSCONFIG_PATH: path.join(ENGINE_DIR, 'tsconfig.json') },
  });
  trackChild(child);
  for (const stream of [child.stdout, child.stderr])
    createInterface({ input: stream }).on('line', (line) => {
      let message = line;
      try {
        message = (JSON.parse(line) as { message: string }).message;
      } catch {
        /* a line of the browser or of a library */
      }
      log(severityOf(message), message, { phase: 'render' });
    });
  const code = await new Promise<string | number | null>((resolve, reject) => {
    const timer = setTimeout(() => child.kill('SIGKILL'), LIMITS.renderTimeoutMs);
    child.once('error', reject);
    child.once('close', (exit, signal) => {
      clearTimeout(timer);
      resolve(exit ?? signal);
    });
  });
  if (code !== 0) {
    const failed = readdirSync(dirs.failed, { withFileTypes: true }).find((f) => f.name.endsWith('.error.json'));
    const why = failed ? (JSON.parse(readFileSync(safeJoin(dirs.failed, failed.name), 'utf8')) as { kind: string; errors: string[] }) : null;
    if (why && why.kind !== 'render') throw new RequestError(why.kind, why.errors);
    throw new ProcessError(`the render did not finish (${code})${why ? `: ${why.errors.join('; ')}` : ''}`);
  }
  checkRendered(request, readJsonFile(safeJoin(dirs.output, `${stemOf(request)}.manifest.json`), 8 * 1024 * 1024) as RenderManifest);
};

/** What came out is what the request described. */
export function checkRendered(request: JobRequest, manifest: RenderManifest): void {
  const { source } = request;
  if (source.type !== 'content') return;
  const found = { inputDigest: manifest.inputDigest, scriptChecksum: manifest.narrative?.scriptChecksum, timelineSha256: manifest.outputs?.timeline?.sha256 };
  const wrong = (Object.keys(found) as (keyof typeof found)[]).filter((k) => found[k] !== source[k]);
  if (manifest.renderId !== request.renderId || wrong.length) throw new RequestError('other-video', [`the rendered video is not the requested one (${wrong.join(', ') || manifest.renderId})`]);
}

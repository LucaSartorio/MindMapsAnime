import { copyFileSync, existsSync, mkdirSync, readFileSync, rmSync } from 'node:fs';
import path from 'node:path';
import type { PipelineDirs } from './dirs';
import { relToRepo } from './dirs';
import { safeJoin, writeJsonAtomic } from './fs';
import type { RenderManifest } from './manifest';
import { RUN_SUMMARY_FILE, type RunSummary, type RunSummaryItem } from './runSummary';
import { STORY_KINDS, sha256 } from './storyOutputs';

/**
 * The folder uploaded by the render workflow — only what this run produced:
 *   videos/ manifests/ covers/ scripts/ timelines/ creative/ render-summary.json
 * Text files are copied only when they match the checksum in their manifest: a wrong file is
 * reported as missing rather than shipped with the wrong video.
 */
const ARTIFACT_DIRS = ['videos', 'manifests', 'covers', 'scripts', 'timelines', 'creative'];

export function assembleArtifact(dirs: PipelineDirs, summary: RunSummary, artifactDir: string): { missing: string[] } {
  rmSync(artifactDir, { recursive: true, force: true });
  for (const d of ARTIFACT_DIRS) mkdirSync(path.join(artifactDir, d), { recursive: true });
  const missing: string[] = [];
  const copy = (rel: string, expected?: string | null) => {
    const from = safeJoin(dirs.output, path.basename(rel));
    if (!existsSync(from) || (expected && sha256(readFileSync(from)) !== expected)) missing.push(relToRepo(dirs, from));
    else copyFileSync(from, safeJoin(artifactDir, rel));
  };
  for (const item of summary.rendered) {
    copy(item.video);
    copy(item.manifest);
    if (item.cover) copy(item.cover);
    const files: [string, RunSummaryItem[(typeof STORY_KINDS)[number]]][] = STORY_KINDS.map((k) => [k, item[k]]);
    const manifestFile = safeJoin(dirs.output, path.basename(item.manifest));
    if (!files.some(([, rel]) => rel) || !existsSync(manifestFile)) continue;
    const manifest = JSON.parse(readFileSync(manifestFile, 'utf8')) as RenderManifest;
    for (const [kind, rel] of files) if (rel) copy(rel, manifest.outputs?.[kind as (typeof STORY_KINDS)[number]]?.sha256);
  }
  writeJsonAtomic(path.join(artifactDir, RUN_SUMMARY_FILE), summary);
  return { missing };
}

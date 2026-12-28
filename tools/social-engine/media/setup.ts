import { spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, statSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { MODEL, type MediaSettings } from './config';
import { fileSha256, produceFile } from './files';
import { ProcessError, run } from './process';
import { startKokoro, type Synthesizer } from './voice/worker';

const REQUIREMENTS = path.join(path.dirname(fileURLToPath(import.meta.url)), 'voice', 'requirements.txt');
const files = (settings: MediaSettings) => Object.values(MODEL.files).map((f) => ({ ...f, file: path.join(settings.modelDir, f.name) }));

/** Model files are used only with the exact bytes of the config. */
export function checkModels(settings: MediaSettings): string[] {
  return files(settings).flatMap(({ file, name, bytes, sha256 }) => {
    if (!existsSync(file)) return [`${name} is missing`];
    return statSync(file).size === bytes && fileSha256(file) === sha256 ? [] : [`${name} is not the expected file`];
  });
}

export async function startCheckedKokoro(settings: MediaSettings): Promise<Synthesizer> {
  const problems = checkModels(settings);
  if (problems.length) throw new ProcessError(`voice model: ${problems.join(', ')} in ${settings.modelDir}. Run: npm run social:media -- setup`);
  return startKokoro(settings);
}

/**
 * One-time installation (developer machine, or the build of a container image): model files checked against their
 * SHA-256 and a private Python environment with hash-pinned packages. Nothing is ever downloaded during a run.
 */
export async function installMedia(settings: MediaSettings, log: (line: string) => void): Promise<void> {
  mkdirSync(settings.modelDir, { recursive: true });
  for (const { file, name, url, bytes, sha256 } of files(settings)) {
    if (existsSync(file) && statSync(file).size === bytes && fileSha256(file) === sha256) {
      log(`✔ ${name} already there`);
      continue;
    }
    log(`… downloading ${name} (${Math.round(bytes / 1e6)} MB)`);
    await produceFile(file, async (tmp) => {
      await run('curl', ['--fail', '--location', '--silent', '--show-error', '--proto', '=https', '--proto-redir', '=https', '--retry', '3', '--max-filesize', String(bytes), '--output', tmp, url], { timeoutMs: settings.timeoutMs });
      if (statSync(tmp).size !== bytes || fileSha256(tmp) !== sha256) throw new Error(`${name}: the download does not match its SHA-256`);
    });
    log(`✔ ${name}`);
  }
  if (settings.customPython) log(`… using ${settings.python} as it is (packages needed: ${REQUIREMENTS})`);
  else await installPython(settings, log);
  const voice = await startKokoro(settings);
  await voice.close();
  log('✔ voice worker ready');
}

/** The engine's own environment, `<cache>/venv`. */
async function installPython(settings: MediaSettings, log: (line: string) => void): Promise<void> {
  if (!existsSync(settings.python)) {
    const venv = path.dirname(path.dirname(settings.python));
    log(`… creating the Python environment in ${venv}`);
    await run('python3', ['-m', 'venv', venv], { timeoutMs: settings.timeoutMs });
  }
  log('… installing the pinned Python packages');
  await run(settings.python, ['-m', 'pip', 'install', '--quiet', '--disable-pip-version-check', '--no-deps', '--require-hashes', '--only-binary', ':all:', '-r', REQUIREMENTS], { timeoutMs: settings.timeoutMs });
}

/** Tools the engine needs, for `social:media -- setup --check`. */
export function missingTools(settings: MediaSettings): string[] {
  return [settings.ffmpeg, settings.ffprobe].filter((tool) => spawnSync(tool, ['-version'], { stdio: 'ignore' }).status !== 0);
}

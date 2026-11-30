import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdtempSync, realpathSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { isEntry } from './entry.mjs';

const REPO = realpathSync.native(fileURLToPath(new URL('../..', import.meta.url)));
const tmp = realpathSync.native(mkdtempSync(join(tmpdir(), 'entry-')));
process.on('exit', () => rmSync(tmp, { recursive: true, force: true }));

/** An alias of `target` (a junction on Windows: no privilege needed, like an 8.3 name or subst), or null. */
function alias(target, name) {
  try { symlinkSync(target, join(tmp, name), process.platform === 'win32' ? 'junction' : 'dir'); return join(tmp, name); } catch { return null; }
}
const repoLink = alias(REPO, 'repo-link');
const noLink = repoLink ? false : 'cannot create a directory link here';

test('import.meta.main is authoritative when the runtime provides it', () => {
  const url = pathToFileURL(join(tmp, 'x.mjs')).href;
  assert.equal(isEntry({ url, main: true }, undefined), true);
  assert.equal(isEntry({ url, main: false }, fileURLToPath(url)), false); // imported, even if argv[1] names it
});

test('fallback without import.meta.main: same file, through an alias, other file, no argv[1]', { skip: noLink }, () => {
  writeFileSync(join(tmp, 'x.mjs'), '');
  writeFileSync(join(tmp, 'y.mjs'), '');
  const self = { url: pathToFileURL(join(tmp, 'x.mjs')).href };
  const dirLink = alias(tmp, 'tmp-link');
  assert.equal(isEntry(self, join(tmp, 'x.mjs')), true);
  assert.equal(isEntry(self, join(dirLink, 'x.mjs')), true); // the case that failed open before
  assert.equal(isEntry(self, join(dirLink, 'y.mjs')), false);
  assert.equal(isEntry(self, join(tmp, 'missing.mjs')), false); // realpath error → not the entry
  assert.equal(isEntry(self, undefined), false);
});

test('fallback compares case-insensitively on Windows only', () => {
  const url = pathToFileURL(join(tmp, 'x.mjs')).href;
  const upper = fileURLToPath(url).toUpperCase();
  assert.equal(isEntry({ url }, upper, 'win32'), true);
  if (process.platform === 'linux') assert.equal(isEntry({ url }, upper, 'linux'), false);
});

// The fail-open reproduced on 2026-11-30: launched through an aliased project path, the guards exited 0 unchecked.
const viaLink = (rel, input, env = {}) =>
  spawnSync(process.execPath, [join(repoLink, rel)], { input, cwd: repoLink, env: { ...process.env, ...env } });

test('bash-policy.mjs through an aliased project path still blocks a push to main', { skip: noLink }, () => {
  const r = viaLink('.claude/hooks/bash-policy.mjs', JSON.stringify({ agent_type: 'frontend-specialist', tool_name: 'Bash', cwd: tmp, tool_input: { command: 'git push --force origin main' } }));
  assert.equal(r.status, 2, r.stderr.toString());
  assert.equal(viaLink('.claude/hooks/bash-policy.mjs', 'not json').status, 2); // fail closed
});

test('config-path-guard.mjs through an aliased project path still blocks a protected write', { skip: noLink }, () => {
  const write = (f) => JSON.stringify({ agent_type: 'configuration-manager', tool_name: 'Write', tool_input: { file_path: join(repoLink, f), content: 'x' } });
  const r = viaLink('.claude/hooks/config-path-guard.mjs', write('.claude/settings.json'), { CLAUDE_PROJECT_DIR: repoLink });
  assert.equal(r.status, 2, r.stderr.toString());
  assert.equal(viaLink('.claude/hooks/config-path-guard.mjs', write('.claude/hooks/x.mjs'), { CLAUDE_PROJECT_DIR: repoLink }).status, 2);
});

test('the other CLIs run through an aliased path too (posture, config-bench)', { skip: noLink }, () => {
  assert.match(viaLink('.claude/hooks/posture.mjs', '').stdout.toString(), /\[posture\]/);
  assert.notEqual(viaLink('.claude/skills/auto-config/scripts/config-bench.mjs', '').stdout.toString().trim(), '');
});

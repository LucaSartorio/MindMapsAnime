import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, realpathSync, rmSync, symlinkSync, unlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { isEntry, namedAsEntry } from './entry.mjs';

const REPO = realpathSync.native(fileURLToPath(new URL('../..', import.meta.url)));
const tmp = realpathSync.native(mkdtempSync(join(tmpdir(), 'entry-')));
const links = [];
// remove the links themselves first: the recursive removal must never walk into the repository
process.on('exit', () => { for (const l of links) try { unlinkSync(l); } catch { /* removed below */ } rmSync(tmp, { recursive: true, force: true }); });

/** An alias of `target` (a junction on Windows: no privilege needed, like an 8.3 name or subst), or null. */
function alias(target, name) {
  try { symlinkSync(target, join(tmp, name), process.platform === 'win32' ? 'junction' : 'dir'); links.push(join(tmp, name)); return join(tmp, name); } catch { return null; }
}
const repoLink = alias(REPO, 'repo-link');
const noLink = repoLink ? false : 'cannot create a directory link here';

test('directory links can be created on CI (the alias regression tests below must not skip silently there)', () => {
  assert.ok(repoLink || !process.env.CI, 'no directory link/junction on a CI runner');
});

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
  const bash = (command) => viaLink('.claude/hooks/bash-policy.mjs', JSON.stringify({ agent_type: 'frontend-specialist', tool_name: 'Bash', cwd: tmp, tool_input: { command } }));
  const r = bash('git push --force origin main');
  assert.equal(r.status, 2, r.stderr.toString());
  assert.match(r.stderr.toString(), /^\[guard-bash\]/); // blocked by the policy, not by an error
  assert.equal(bash('ls').status, 0); // and it does run: an allowed command passes
  assert.equal(viaLink('.claude/hooks/bash-policy.mjs', 'not json').status, 2); // fail closed
});

test('config-path-guard.mjs through an aliased project path still blocks a protected write', { skip: noLink }, () => {
  const write = (f, content) => JSON.stringify({ agent_type: 'configuration-manager', tool_name: 'Write', tool_input: { file_path: join(repoLink, f), content } });
  const guard = (f, content = 'x') => viaLink('.claude/hooks/config-path-guard.mjs', write(f, content), { CLAUDE_PROJECT_DIR: repoLink });
  for (const f of ['.claude/settings.json', '.claude/hooks/x.mjs']) {
    const r = guard(f);
    assert.equal(r.status, 2, r.stderr.toString());
    assert.match(r.stderr.toString(), /allowlist|protected/); // the policy reason, not "outside the project"
  }
  const ok = guard('.claude/agents/zz-alias-probe.md', '---\nname: zz-alias-probe\ndescription: d\ntools: Read\n---\n');
  assert.equal(ok.status, 0, ok.stderr.toString()); // an allowed write through the alias is allowed (decision only, nothing written)
});

test('the other CLIs run through an aliased path too (posture, config-bench)', { skip: noLink }, () => {
  assert.match(viaLink('.claude/hooks/posture.mjs', '').stdout.toString(), /\[posture\]/);
  assert.notEqual(viaLink('.claude/skills/auto-config/scripts/config-bench.mjs', '').stdout.toString().trim(), '');
});

test('a guard launched under its own name but not recognised as the entry blocks (exit 2), never exits 0', () => {
  const dir = join(tmp, 'impostor');
  mkdirSync(dir, { recursive: true });
  for (const hook of ['bash-policy.mjs', 'config-path-guard.mjs']) {
    // argv[1] is named like the hook, the real hook is only imported: isEntry is false, the name matches
    writeFileSync(join(dir, hook), `import ${JSON.stringify(new URL(`./${hook}`, import.meta.url).href)};\n`);
    const r = spawnSync(process.execPath, [join(dir, hook)], { input: JSON.stringify({ tool_name: 'Bash', cwd: tmp, tool_input: { command: 'ls' } }) });
    assert.equal(r.status, 2, hook);
    assert.match(r.stderr.toString(), /entry-point detection failed: blocked/);
  }
  assert.equal(namedAsEntry({ url: pathToFileURL(join(tmp, 'Bash-Policy.mjs')).href }, join(dir, 'bash-policy.mjs')), true);
  assert.equal(namedAsEntry({ url: pathToFileURL(join(tmp, 'bash-policy.mjs')).href }, join(dir, 'other.mjs')), false);
  assert.equal(namedAsEntry({ url: pathToFileURL(join(tmp, 'bash-policy.mjs')).href }, undefined), false);
});

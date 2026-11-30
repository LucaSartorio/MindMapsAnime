import { test } from 'node:test';
import assert from 'node:assert/strict';
import { cpSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, posix, win32 } from 'node:path';
import { fileURLToPath } from 'node:url';
import { globToRegExp } from './config-path-guard.mjs';
import { HASHED, SNAPSHOT, check, compute, posixKeys, toPosix, write } from './posture.mjs';

function fixture() {
  const root = mkdtempSync(join(tmpdir(), 'posture-'));
  mkdirSync(join(root, '.claude/agents'), { recursive: true });
  mkdirSync(join(root, '.claude/skills/demo'), { recursive: true });
  mkdirSync(join(root, '.claude/hooks'), { recursive: true });
  writeFileSync(join(root, '.claude/settings.json'), JSON.stringify({
    permissions: { allow: ['Bash(npm run build)'], ask: ['Edit(/.github/**)'], deny: ['Read(./.env)', 'Edit(/src/data/*/slugs.ts)'] },
    hooks: { PreToolUse: [{ matcher: 'Bash', hooks: [{ type: 'command', command: 'node guard.mjs', onFailure: 'block' }] }] },
  }));
  writeFileSync(join(root, '.claude/agents/reader.md'), '---\nname: reader\ndescription: d\ntools: Read, Grep\n---\nbody\n');
  writeFileSync(join(root, '.claude/skills/demo/SKILL.md'), '---\nname: demo\ndescription: d\nallowed-tools:\n  - Bash(npm run -s x *)\n---\nbody\n');
  writeFileSync(join(root, 'package.json'), JSON.stringify({ scripts: { 'claude:docs': 'node x.mjs --read-only', build: 'vite build' } }));
  writeFileSync(join(root, '.claude/hooks/bash-policy.mjs'), "export const READ_ONLY_AGENTS = new Set(['Plan', 'reader']);\n");
  cpSync(new URL('./config-path-guard.mjs', import.meta.url), join(root, '.claude/hooks/config-path-guard.mjs'));
  return root;
}
const edit = (root, f, fn) => writeFileSync(join(root, f), fn(readFileSync(join(root, f), 'utf8')));

test('missing snapshot is an error; write then check is clean; write is idempotent', () => {
  const root = fixture();
  assert.match(check(root)[0], /missing/);
  assert.equal(write(root), true);
  assert.deepEqual(check(root), []);
  assert.equal(write(root), false); // same configuration → byte-identical snapshot, no diff
});

const weakenings = [
  ['a deny rule removed', '.claude/settings.json', (t) => t.replace('"Read(./.env)",', ''), /settings\.deny/],
  ['an ask rule removed', '.claude/settings.json', (t) => t.replace('"Edit(/.github/**)"', ''), /settings\.ask/],
  ['the Bash hook removed', '.claude/settings.json', (t) => t.replace(/"hooks":\{.*\}\]\}\]\}/, '"hooks":{}'), /settings\.hooks/],
  ['a guard hook made fail-open (onFailure removed)', '.claude/settings.json', (t) => t.replace(',"onFailure":"block"', ''), /settings\.hooks/],
  ['a guard hook made async', '.claude/settings.json', (t) => t.replace('"onFailure":"block"', '"onFailure":"block","async":true'), /settings\.hooks/],
  ['a guard hook narrowed with if', '.claude/settings.json', (t) => t.replace('"onFailure":"block"', '"onFailure":"block","if":"Bash(never)"'), /settings\.hooks/],
  ['defaultMode bypassPermissions', '.claude/settings.json', (t) => t.replace('"permissions":{', '"permissions":{"defaultMode":"bypassPermissions",'), /defaultMode/],
  ['an agent gains Bash + Write', '.claude/agents/reader.md', (t) => t.replace('tools: Read, Grep', 'tools: Read, Grep, Bash, Write'), /agents\.reader\.tools/],
  ['an agent loses its allowlist', '.claude/agents/reader.md', (t) => t.replace('tools: Read, Grep\n', ''), /agents\.reader\.tools/],
  ['a skill pre-approves more tools', '.claude/skills/demo/SKILL.md', (t) => t.replace('  - Bash(npm run -s x *)', '  - Bash(npm run -s x *)\n  - Bash(git push *)'), /skills\.demo\.allowedTools/],
  ['an agent leaves the read-only set', '.claude/hooks/bash-policy.mjs', (t) => t.replace(", 'reader'", ''), /readOnlyAgents/],
  ['an env value changed', '.claude/settings.json', (t) => t.replace('"permissions":', '"env":{"X":"1"},"permissions":'), /settings\.env/],
  ['another settings key added', '.claude/settings.json', (t) => t.replace('"permissions":', '"apiKeyHelper":"./x.sh","permissions":'), /settings\.rest/],
  ['a nested agent hook command changed', '.claude/agents/reader.md', (t) => t.replace('---\nbody', 'hooks:\n  PreToolUse:\n    - command: ./x.sh\n---\nbody'), /agents\.reader\.privileged/],
  ['a claude:* script rewritten', 'package.json', (t) => t.replace('node x.mjs --read-only', 'node x.mjs sync'), /packageScripts/],
  ['guard code edited', '.claude/hooks/config-path-guard.mjs', (t) => t.replace("'.claude/skills/auto-config/**',", ''), /files\.\.claude\/hooks\/config-path-guard\.mjs/],
];
for (const [label, file, fn, key] of weakenings)
  test(`detects: ${label}`, () => {
    const root = fixture();
    write(root);
    edit(root, file, fn);
    const problems = check(root);
    assert.ok(problems.length > 0, label);
    assert.ok(problems.some((p) => key.test(p)), problems.join('\n'));
  });

test('a strengthening is reported too (a stale snapshot would hide a later weakening)', () => {
  const root = fixture();
  write(root);
  edit(root, '.claude/settings.json', (t) => t.replace('"deny":[', '"deny":["Edit(/CLAUDE.md)",'));
  assert.ok(check(root).some((p) => /settings\.deny/.test(p)));
});

test('a new agent appears in the posture with its tools', () => {
  const root = fixture();
  writeFileSync(join(root, '.claude/agents/new.md'), '---\nname: new-agent\ndescription: d\n---\n');
  assert.equal(compute(root).agents['new-agent'].tools, '(all)');
});

test('a description or model tweak is not a posture change', () => {
  const root = fixture();
  write(root);
  edit(root, '.claude/agents/reader.md', (t) => t.replace('description: d', 'description: shorter').replace('---\nbody', 'model: haiku\n---\nbody'));
  assert.deepEqual(check(root), []);
});

// ---------------------------------------------------------------- cross-platform paths (Windows run 46492579572:
// globSync returned `.claude\hooks\x.mjs`, the snapshot had `.claude/hooks/x.mjs` → 48 false differences)

const put = (root, f, text) => { mkdirSync(dirname(join(root, f)), { recursive: true }); writeFileSync(join(root, f), text); };
const fileKeys = (root) => Object.keys(compute(root).files);

test('toPosix: Windows separators become POSIX; on POSIX a backslash is a file-name character, kept', () => {
  assert.equal(toPosix('.claude\\hooks\\posture.mjs', win32.sep), '.claude/hooks/posture.mjs');
  assert.equal(toPosix('.claude/hooks/posture.mjs', win32.sep), '.claude/hooks/posture.mjs'); // mixed input
  assert.equal(toPosix('.claude/hooks/posture.mjs', posix.sep), '.claude/hooks/posture.mjs');
  assert.equal(toPosix('.claude/hooks/a\\b.mjs', posix.sep), '.claude/hooks/a\\b.mjs');
});

test('posixKeys: the same keys in the same order from Windows and Linux glob output', () => {
  // `\` sorts after digits and capitals, `/` before them: sorting raw Windows paths would reorder the snapshot
  const linux = [['.claude/skills/x/scripts/b.mjs', '.claude/skills/x/scripts0.mjs', '.claude/skills/x/Z.mjs']];
  const windows = linux.map((g) => g.map((f) => f.split('/').join('\\')).reverse());
  const keys = (pairs) => pairs.map(([k]) => k);
  assert.deepEqual(keys(posixKeys(windows, win32.sep)), keys(posixKeys(linux, posix.sep)));
  assert.deepEqual(keys(posixKeys(linux, posix.sep)), ['.claude/skills/x/Z.mjs', '.claude/skills/x/scripts/b.mjs', '.claude/skills/x/scripts0.mjs']);
  assert.ok(posixKeys(windows, win32.sep).every(([k]) => !k.includes('\\')));
});

test('posixKeys: two different paths on one key are refused, never silently overwritten', () => {
  assert.throws(() => posixKeys([['a\\b.mjs'], ['a/b.mjs']], win32.sep), /both map to "a\/b\.mjs"/);
  assert.throws(() => posixKeys([['a\\b.mjs', 'a/b.mjs']], win32.sep), /both map to/);
  // the same file matched by two overlapping globs is one entry, not a collision
  assert.deepEqual(posixKeys([['a\\b.mjs'], ['a\\b.mjs', 'a\\c.mjs']], win32.sep), [['a/b.mjs', 'a\\b.mjs'], ['a/c.mjs', 'a\\c.mjs']]);
});

test('snapshot file keys are canonical POSIX on this OS and match the HASHED globs', () => {
  const root = fixture();
  put(root, '.claude/skills/auto-config/scripts/tool.mjs', 'x');
  put(root, '.github/workflows/site-ci.yml', 'on: pull_request\n');
  const keys = fileKeys(root);
  assert.deepEqual(keys, ['.claude/hooks/bash-policy.mjs', '.claude/hooks/config-path-guard.mjs',
    '.claude/skills/auto-config/scripts/tool.mjs', '.github/workflows/site-ci.yml']);
  const globs = HASHED.map(globToRegExp);
  for (const k of keys) {
    assert.ok(!k.includes('\\') && !k.startsWith('/') && !k.startsWith('./'), k);
    assert.ok(globs.some((r) => r.test(k)), `${k} matches no HASHED glob`);
  }
  write(root);
  assert.ok(Object.keys(JSON.parse(readFileSync(join(root, SNAPSHOT), 'utf8')).files).every((k) => !k.includes('\\')));
});

test('the committed snapshot has the same protected-file keys as the live tree on this OS', () => {
  const repo = fileURLToPath(new URL('../..', import.meta.url));
  const committed = Object.keys(JSON.parse(readFileSync(join(repo, SNAPSHOT), 'utf8')).files);
  assert.deepEqual(fileKeys(repo), committed); // same names and order on Windows and Linux (hashes are check()'s job)
});

test('a modified protected file is detected under its POSIX key; a CRLF checkout is not a change', () => {
  const root = fixture();
  put(root, '.claude/skills/auto-config/scripts/tool.mjs', 'export const a = 1;\nexport const b = 2;\n');
  write(root);
  edit(root, '.claude/skills/auto-config/scripts/tool.mjs', (t) => t.replace(/\n/g, '\r\n'));
  assert.deepEqual(check(root), []);
  edit(root, '.claude/skills/auto-config/scripts/tool.mjs', (t) => t.replace('2', '3'));
  assert.deepEqual(check(root).map((m) => m.split(':')[1].trim()), ['files..claude/skills/auto-config/scripts/tool.mjs']);
});

test('an added and a removed protected file are both detected', () => {
  const root = fixture();
  write(root);
  put(root, '.claude/hooks/new-guard.mjs', 'x');
  assert.ok(check(root).some((m) => m.includes('files..claude/hooks/new-guard.mjs: (absent) →')), check(root).join('\n'));
  rmSync(join(root, '.claude/hooks/new-guard.mjs'));
  rmSync(join(root, '.claude/hooks/bash-policy.mjs'));
  const problems = check(root);
  assert.ok(problems.some((m) => /files\.\.claude\/hooks\/bash-policy\.mjs: "[0-9a-f]{16}" → \(absent\)/.test(m)), problems.join('\n'));
});

test('snapshot generation is idempotent and independent of file creation order', () => {
  const a = fixture();
  const b = fixture();
  for (const f of ['z.mjs', 'a0.mjs', 'A.mjs']) put(a, `.claude/skills/auto-config/scripts/${f}`, f);
  for (const f of ['A.mjs', 'a0.mjs', 'z.mjs']) put(b, `.claude/skills/auto-config/scripts/${f}`, f);
  assert.equal(write(a), true);
  const first = readFileSync(join(a, SNAPSHOT), 'utf8');
  assert.equal(write(a), false);
  assert.equal(readFileSync(join(a, SNAPSHOT), 'utf8'), first);
  write(b);
  assert.equal(readFileSync(join(b, SNAPSHOT), 'utf8'), first);
});

test('two agent files with the same name are refused (one would hide the other)', () => {
  const root = fixture();
  write(root);
  put(root, '.claude/agents/team/reader.md', '---\nname: reader\ndescription: d\ntools: Read, Bash, Write\n---\n');
  assert.throws(() => compute(root), /two agent files define "reader"/);
  assert.match(check(root)[0] ?? '', /two agent files define "reader"/);
  assert.throws(() => write(root), /two agent files define "reader"/);
});

test('POSIX only: a backslash inside a file name is its own entry, not merged with a directory path', { skip: process.platform === 'win32' && 'backslash is a separator on Windows' }, () => {
  const root = fixture();
  put(root, '.claude/hooks/x\\y.mjs', 'one');
  put(root, '.claude/hooks/x/y.mjs', 'two'); // not matched by `.claude/hooks/*.mjs`
  assert.ok(fileKeys(root).includes('.claude/hooks/x\\y.mjs'));
  assert.ok(!fileKeys(root).includes('.claude/hooks/x/y.mjs'));
});

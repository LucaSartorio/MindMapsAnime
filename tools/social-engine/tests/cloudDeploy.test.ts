/** Cloud layer, which image is installed: fingerprint, order, rollback, two deployments at once. No network. */
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { decide, installedIn, KEPT_TAGS, probe, release, rollback, status, withImage, type DeployContext, type Installed, type Release } from '../cloud/deploy';
import { contextFilter, fingerprintOf, IGNORE_FILE, importGraph, isAncestor } from '../cloud/fingerprint';
import { cloudFromEnv } from '../cloud/google';
import { FolderStore } from '../cloud/store';
import { REPO_ROOT } from '../render/paths';
import { fakeGoogle } from './cloudFixtures';
import { rejects, section, test } from './harness';

const temp = mkdtempSync(path.join(tmpdir(), 'social-deploy-'));
const ignore = readFileSync(path.join(REPO_ROOT, IGNORE_FILE), 'utf8');

section('cloud: does this commit need a new image');
await test('the files of the image are the ones Docker lets in', () => {
  const inside = contextFilter(ignore);
  for (const f of ['package-lock.json', 'tsconfig.app.json', 'src/data/worlds.ts', 'public/icon-512.png', 'tools/social-engine/media/pipeline.ts']) assert.ok(inside(f), f);
  for (const f of ['README.md', 'vite.config.ts', 'scripts/x.ts', '.github/workflows/a.yml', 'tools/other/x.ts', 'public/a.mp4', 'src/.env.local', 'tools/social-engine/history/history.json', 'tools/social-engine/catalog/next.json', 'tools/social-engine/content/queue/1.json', 'tools/social-engine/publication/applied/x.json', 'tools/social-engine/analytics/metrics.json', 'tools/social-engine/tests/run.ts']) assert.ok(!inside(f), f);
  assert.throws(() => contextFilter('*\n!src/[ab]'), /not supported/);
});
await test('imports are followed; what can not be found is an error, not a guess', () => {
  const files: Record<string, string> = {
    'e/main.ts': "import { a } from '@/data/a';\nimport './style.css';\nexport * from './sub';\nimport x from 'react';",
    'e/style.css': "@import './more.css';", 'e/more.css': '', 'e/sub/index.ts': "const z = await import('../late');", 'e/late.tsx': '',
    'src/data/a.ts': "import type { T } from '../types';\nimport j from './j.json';", 'src/types/index.ts': '', 'src/data/j.json': '{}', 'src/pages/Home.tsx': '',
  };
  const graph = (more: Record<string, string> = {}) => importGraph(['e/main.ts'], (f) => f in { ...files, ...more }, (f) => ({ ...files, ...more })[f]);
  assert.deepEqual([...graph()].sort(), Object.keys(files).filter((f) => f !== 'src/pages/Home.tsx').sort());
  assert.throws(() => graph({ 'e/late.tsx': "import './gone'" }), /imports "\.\/gone"/);
  assert.throws(() => graph({ 'e/late.tsx': 'import.meta.glob("./*")' }), /import\.meta\.glob/);
  for (const text of ['import(`./data/${x}`)', 'import(name)']) assert.throws(() => graph({ 'e/late.tsx': `const z = ${text};` }), /not written out/);
});

// A small repository with the same shape as the real one.
const repo = path.join(temp, 'repo');
const git = (...args: string[]) => {
  const r = spawnSync('git', ['-c', 'user.name=t', '-c', 'user.email=t@example.com', '-c', 'commit.gpgsign=false', ...args], { cwd: repo, encoding: 'utf8' });
  assert.equal(r.status, 0, r.stderr);
  return r.stdout.trim();
};
const put = (file: string, text: string) => {
  mkdirSync(path.dirname(path.join(repo, file)), { recursive: true });
  writeFileSync(path.join(repo, file), text);
};
const commit = (files: Record<string, string>) => {
  Object.entries(files).forEach(([f, t]) => put(f, t));
  git('add', '-A');
  git('commit', '-qm', 'x');
  return git('rev-parse', 'HEAD');
};
mkdirSync(repo);
git('init', '-q', '-b', 'main');
const first = commit({
  [IGNORE_FILE]: ignore, 'package.json': '{}', 'package-lock.json': '{}', 'public/map.svg': '<svg/>',
  'tools/social-engine/index.ts': "import { worlds } from '@/data/worlds';", 'src/data/worlds.ts': "export * from './naruto';", 'src/data/naruto.ts': 'export const worlds = 1;', 'src/pages/Home.tsx': 'home', 'tools/social-engine/cloud/infra/setup.sh': 'x',
});
const print = () => fingerprintOf(repo).fingerprint;
const start = print();
await test('nothing a video depends on: same fingerprint', () => {
  commit({ 'src/pages/Home.tsx': 'another home', 'docs/x.md': 'x', 'tools/social-engine/history/history.json': '{}', 'tools/social-engine/catalog/next.json': '{}', 'tools/social-engine/publication/pending/a.json': '{}', 'tools/social-engine/tests/a.ts': 'x', 'tools/social-engine/cloud/infra/setup.sh': 'y', '.github/workflows/x.yml': 'x' });
  assert.equal(print(), start);
});
await test('a character, a new world, an asset, a package, the engine, the container: another one', () => {
  let before = start;
  for (const [what, files] of Object.entries<Record<string, string>>({
    character: { 'src/data/naruto.ts': 'export const worlds = 2;' }, world: { 'src/data/bleach.ts': 'x', 'src/data/worlds.ts': "export * from './naruto';\nexport * from './bleach';" }, asset: { 'public/map.svg': '<svg></svg>' }, 'new asset': { 'public/new.svg': '<svg/>' },
    package: { 'package-lock.json': '{"a":1}' }, engine: { 'tools/social-engine/lib/a.ts': 'x' }, container: { [IGNORE_FILE]: `${ignore}\n# x` }, dockerfile: { 'tools/social-engine/cloud/Dockerfile': 'FROM x' },
  })) {
    commit(files);
    assert.notEqual(print(), before, what);
    before = print();
  }
});
await test('changes that are in no commit are refused; the order of commits is known', () => {
  put('src/data/naruto.ts', 'not committed');
  assert.throws(print, /not committed.*naruto/);
  git('checkout', '-q', '--', '.');
  const head = git('rev-parse', 'HEAD');
  assert.deepEqual([isAncestor(repo, first, head), isAncestor(repo, head, first)], [true, false]);
  assert.throws(() => isAncestor(repo, 'f'.repeat(40), head), /can't compare/);
});
await test('the real repository: site pages are out, all data and the engine are in', () => {
  const src = spawnSync('git', ['ls-files', '--cached', '--others', '--exclude-standard', 'src', 'tools/social-engine'], { cwd: REPO_ROOT, encoding: 'utf8' }).stdout.trim().split('\n');
  const inside = contextFilter(ignore);
  const reached = importGraph(src.filter((f) => f.startsWith('tools/') && /\.tsx?$/.test(f) && inside(f)), (f) => src.includes(f), (f) => readFileSync(path.join(REPO_ROOT, f), 'utf8'));
  assert.ok(![...reached].some((f) => f.startsWith('src/components/') || f.startsWith('src/pages/') || f.startsWith('src/i18n/')), 'a change of the site would build an image');
  assert.ok(reached.has('src/data/worlds.ts') && reached.has('src/data/naruto/characters.ts'));
});

await test('the workflow starts for every file a video depends on, and never for the daily state', () => {
  const text = readFileSync(path.join(REPO_ROOT, '.github/workflows/social-cloud-deploy.yml'), 'utf8');
  const patterns = [.../\n {4}paths:\n((?: {6}- .*\n)+)/.exec(text)![1].matchAll(/- '(.+)'/g)].map((m) => m[1]);
  const match = (p: string) => new RegExp(`^${p.split(/(\*\*\/|\*\*|\*)/).map((x) => (x === '**/' ? '(?:.*/)?' : x === '**' ? '.*' : x === '*' ? '[^/]*' : x.replace(/[.+^${}()|]/g, '\\$&'))).join('')}$`);
  const starts = (f: string) => patterns.reduce((on, p) => (match(p.replace(/^!/, '')).test(f) ? !p.startsWith('!') : on), false);
  const all = spawnSync('git', ['ls-files'], { cwd: REPO_ROOT, encoding: 'utf8', maxBuffer: 1 << 26 }).stdout.trim().split('\n');
  const inside = contextFilter(ignore);
  assert.deepEqual(all.filter((f) => inside(f) && !/\.md$/.test(f) && !starts(f)), []);
  assert.deepEqual(['history/history.json', 'catalog/next.json', 'content/queue/1.json', 'publication/applied/a.json', 'analytics/metrics.json'].filter((f) => starts(`tools/social-engine/${f}`)), []);
});

section('cloud: install, in order, one at a time');
const C = { old: '1'.repeat(40), now: '2'.repeat(40), next: '3'.repeat(40), side: '9'.repeat(40) };
const F = { a: 'a'.repeat(40), b: 'b'.repeat(40), c: 'c'.repeat(40) };
const order = [C.old, C.now, C.next];
const ancestor = (a: string, b: string) => order.includes(a) && order.includes(b) && order.indexOf(a) <= order.indexOf(b);
const world = () => {
  const g = fakeGoogle();
  const store = new FolderStore(mkdtempSync(path.join(temp, 's-')));
  const lines: string[] = [];
  const context: DeployContext = { google: g.google, store, log: (l) => lines.push(l), now: () => new Date('2026-12-28T10:00:00Z'), run: 'test' };
  const next = (n: number, c: string, f: string): Release => ({ image: g.image(n), commit: c, fingerprint: f });
  return { ...g, store, lines, context, next };
};
await test('decision: same content stays, older and foreign commits are refused, a rolled back one waits', () => {
  const installed: Installed = { image: 'x', commit: C.now, fingerprint: F.a, held: F.c, previous: null };
  const of = (c: string, f: string, force = false) => decide({ commit: c, fingerprint: f }, installed, ancestor, force).action;
  assert.deepEqual([of(C.next, F.a), of(C.next, F.b), of(C.old, F.b), of(C.side, F.b), of(C.next, F.c), of(C.next, F.c, true), of(C.next, F.a, true), of(C.old, F.b, true)], ['skip', 'deploy', 'refuse', 'refuse', 'skip', 'deploy', 'deploy', 'refuse']);
  assert.equal(decide({ commit: C.next, fingerprint: F.a }, { ...installed, commit: null, fingerprint: null }, ancestor).action, 'deploy');
});
await test('install: digest, commit and fingerprint in the job; machine, limits and identity as they were', async () => {
  const w = world();
  const before = structuredClone(w.addJob('social-media', 1, { labels: { mine: 'x', 'source-commit': C.old, 'image-fingerprint': F.a } }));
  w.addJob('social-archive', 1, { labels: { 'managed-by': 'social-engine-cloud' } });
  assert.equal((await release(w.context, w.next(2, C.now, F.b), ancestor)).action, 'deploy');
  const job = w.jobs.get('social-media')!;
  const expected = structuredClone(before.template);
  expected.template.containers[0].image = w.image(2);
  assert.deepEqual(job.template, expected);
  assert.equal(job.labels!.mine, 'x');
  assert.deepEqual(installedIn(job), { image: w.image(2), commit: C.now, fingerprint: F.b, held: null, previous: w.next(1, C.old, F.a) });
  assert.equal(w.jobs.get('social-archive')!.template.template.containers[0].image, w.image(2));
  assert.deepEqual([w.tags.get(KEPT_TAGS.current), w.tags.get(KEPT_TAGS.rollback)], [w.digest(2), w.digest(1)]);
  const [record] = await w.store.list('deployments/');
  assert.deepEqual((({ commit: c, digest, kind }) => [c, digest, kind])(JSON.parse((await w.store.read(record.name))!.text) as Record<string, string>), [C.now, w.digest(2), 'deploy']);
  // Again: nothing.
  const calls = w.calls.length;
  assert.equal((await release(w.context, w.next(3, C.next, F.b), ancestor)).action, 'skip');
  assert.ok(!w.calls.slice(calls).some((c) => c.startsWith('PATCH')));
});
await test('two at once: the change of the other is noticed, and the older one gives way', async () => {
  const w = world();
  w.addJob('social-media', 1, { labels: { 'source-commit': C.old, 'image-fingerprint': F.a } });
  let raced = false;
  w.control.before = (call) => {
    if (raced || !call.startsWith('PATCH jobs')) return undefined;
    raced = true;
    // The newer deployment lands between our reading and our writing.
    const job = w.jobs.get('social-media')!;
    w.jobs.set('social-media', { ...withImage(job, w.next(3, C.next, F.c), { previous: w.next(1, C.old, F.a), held: null }), version: 2, etag: '"2"' });
    return undefined;
  };
  const decision = await release(w.context, w.next(2, C.now, F.b), ancestor);
  assert.equal(decision.action, 'refuse');
  assert.equal(installedIn(w.jobs.get('social-media')!).commit, C.next);
});
await test('a lost answer to our own change is not a conflict', async () => {
  const w = world();
  w.addJob('social-media', 1, { labels: { 'source-commit': C.old, 'image-fingerprint': F.a } });
  let lost = 0;
  w.control.before = (call) => (call.startsWith('PATCH jobs') && !lost++ ? 'lost' : undefined);
  assert.equal((await release(w.context, w.next(2, C.now, F.b), ancestor)).action, 'deploy');
  assert.equal(installedIn(w.jobs.get('social-media')!).image, w.image(2));
});
await test('never by tag, never another registry, never a job of somebody else', async () => {
  const w = world();
  await rejects(() => release(w.context, w.next(2, C.now, F.b), ancestor), /no Cloud Run job social-media/, Error);
  w.addJob('social-media', 1);
  assert.throws(() => withImage(w.jobs.get('social-media')!, { ...w.next(2, C.now, F.b), image: 'europe-west1-docker.pkg.dev/proj/media-engine/worker:latest' }, { previous: null, held: null }), /by digest/);
  await rejects(() => release(w.context, { ...w.next(2, C.now, F.b), image: `docker.io/evil@${w.digest(2)}` }, ancestor), /not in the repository/, Error);
  w.jobs.get('social-media')!.template.template.containers[0].image = 'gcr.io/other/thing:1';
  await rejects(() => release(w.context, w.next(2, C.now, F.b), ancestor), /not touched/, Error);
  assert.ok(!w.calls.some((c) => c.startsWith('PATCH jobs')));
  assert.throws(() => cloudFromEnv({}), /PROJECT is needed/);
  assert.throws(() => cloudFromEnv({ PROJECT: 'x/../y' }), /not a valid name/);
});

section('cloud: back to the image before');
await test('rollback restores the digest, holds the bad content, and a new change passes again', async () => {
  const w = world();
  w.addJob('social-media', 1, { labels: { 'source-commit': C.old, 'image-fingerprint': F.a } });
  await release(w.context, w.next(2, C.now, F.b), ancestor);
  for (const [t, n] of [['x', 1], ['y', 2]] as const) w.tags.set(t, w.digest(n));
  assert.equal((await rollback(w.context)).commit, C.old);
  assert.deepEqual(installedIn(w.jobs.get('social-media')!), { image: w.image(1), commit: C.old, fingerprint: F.a, held: F.b, previous: w.next(2, C.now, F.b) });
  assert.equal((await release(w.context, w.next(2, C.now, F.b), ancestor)).action, 'skip', 'the automatic run does not put it back');
  assert.equal((await release(w.context, w.next(3, C.next, F.c), ancestor)).action, 'deploy');
  assert.equal(installedIn(w.jobs.get('social-media')!).held, null);
  assert.equal((await w.store.list('deployments/')).length, 3);
});
await test('rollback to a chosen digest reads commit and fingerprint from its tags; unknown ones are refused', async () => {
  const w = world();
  w.addJob('social-media', 3, { labels: { 'source-commit': C.next, 'image-fingerprint': F.c } });
  await rejects(() => rollback(w.context), /no earlier image is known/, Error);
  await rejects(() => rollback(w.context, 'latest'), /by digest/, Error);
  await rejects(() => rollback(w.context, w.digest(1)), /does not say its commit/, Error);
  w.tags.set(C.old, w.digest(1)).set(`fp-${F.a}`, w.digest(1));
  assert.equal((await rollback(w.context, w.digest(1))).commit, C.old);
});
await test('the image installed by hand before all this: its commit is read from its tags, and one can go back to it', async () => {
  const w = world();
  w.addJob('social-media', 1);
  w.tags.set(C.old, w.digest(1));
  assert.equal((await status(w.context)).commit, C.old);
  await release(w.context, w.next(2, C.now, F.b), ancestor);
  assert.equal((await rollback(w.context)).image, w.image(1));
});
await test('the check after an install is one dry run of that exact job; a failed one is an error', async () => {
  const w = world();
  w.addJob('social-media', 1);
  let polls = 0;
  w.control.before = (call) => {
    if (/executions/.test(call) && ++polls === 3) Object.assign([...w.executions.values()][0], { completionTime: 'x', succeededCount: 1 });
    return undefined;
  };
  await probe(w.context, 'job-1');
  assert.deepEqual([...w.executions.values()].map((e) => e.args), [['run', '--request', 'job-1']]);
  w.control.before = (call) => {
    if (/executions/.test(call)) Object.assign([...w.executions.values()][1], { completionTime: 'x', failedCount: 1 });
    return undefined;
  };
  await rejects(() => probe(w.context, 'job-2'), /failed/, Error);
});
rmSync(temp, { recursive: true, force: true });

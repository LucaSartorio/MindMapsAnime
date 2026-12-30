/**
 * The daily batch (V3): two videos and one image post made ahead of time and planned by 08:00. The growth engine, the queue
 * checks, the catalog, the orchestrator, the documents and the receipts are the real ones; GitHub, Cloud Run, Google Drive,
 * Metricool and the ChatGPT agents are SIMULATED: these tests say that the parts fit and recover, not that the real services
 * are punctual.
 */
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { cpSync, existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, renameSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { archiveItem, enqueue, runArchive } from '../cloud/archive';
import { batchErrors, Batches, batchSchema, noteErrors, NOTES_FOLDER, WAKE_CONTRACT, wrongNotes, type BatchState, type DailyBatch } from '../cloud/batch';
import { follow, FOLLOW } from '../cloud/follow';
import { Monitor } from '../cloud/monitor/monitor';
import { keyOf } from '../cloud/monitor/notices';
import { Orchestrator, OtherImageError, REPOSITORY, type RunMode, type SlotRecord, type TickReport } from '../cloud/orchestrate';
import { Briefs, briefSchema, type Brief } from '../cloud/publish/briefs';
import { manifestErrors, manifestSchema, type Manifest } from '../cloud/publish/manifest';
import { Publisher } from '../cloud/publish/publisher';
import { inBatch, isDay, romeInstant, slotsAt, type BatchDays } from '../cloud/schedule';
import { FolderStore } from '../cloud/store';
import { GROWTH_CONFIG } from '../growth/config';
import { buildFeed, feedItemFromSocial } from '../growth/feed';
import { batchMismatch, planMismatch, type NextPlan } from '../growth/plan';
import { hardRuleViolations } from '../growth/rules';
import { buildCatalog } from '../pipeline/catalog';
import { parseContentRequest, planContent, socialMetaFor } from '../pipeline/content';
import { pipelineDirs } from '../pipeline/dirs';
import { enqueueMany } from '../pipeline/enqueue';
import { loadHistory, PLATFORMS, platformState } from '../pipeline/history';
import { applyPendingReceipts, receiptScope } from '../pipeline/publication';
import { buildReceiptSchema } from '../pipeline/publicationSchema';
import { BATCH_SCHEMA_FILE } from '../pipeline/schemaFiles';
import { sha256 } from '../pipeline/storyOutputs';
import { REPO_ROOT } from '../render/paths';
import { COMMIT, fakeDrive, fakeGoogle } from './cloudFixtures';
import { section, test } from './harness';
import { MockPlanner, recordOf } from './publishFixtures';

const temp = mkdtempSync(path.join(tmpdir(), 'social-batch-'));
const DAY = '2027-01-15';
const NEXT = '2027-01-16';
const before = (date: string, n = 1) => new Date(Date.parse(`${date}T12:00:00Z`) - n * 86_400_000).toISOString().slice(0, 10);
const drives: { close: () => void }[] = [];
let count = 0;

/** The menu and the first plan are worked out once: every world starts from a copy. */
const seed = pipelineDirs(path.join(temp, 'seed'));
for (const d of [seed.catalog, seed.queue, seed.rendered, seed.history, seed.publicationPending, seed.publicationBatch]) mkdirSync(d, { recursive: true });
writeFileSync(seed.historyFile, JSON.stringify({ schemaVersion: 1, records: {} }));
async function regenerate(dirs: typeof seed, now: string): Promise<NextPlan> {
  const { catalog, plan } = await buildCatalog(dirs, loadHistory(dirs), now);
  writeFileSync(path.join(dirs.catalog, 'catalog.json'), JSON.stringify(catalog));
  writeFileSync(path.join(dirs.catalog, 'next.json'), JSON.stringify(plan));
  return plan;
}
await regenerate(seed, '2027-01-13T05:00:00Z');

async function world({ mode = 'production' as RunMode, batch = { from: DAY } as BatchDays | undefined, publishFrom = `${DAY}-morning` } = {}) {
  const dirs = pipelineDirs(path.join(temp, `w${++count}`));
  cpSync(seed.root, dirs.root, { recursive: true });
  const g = fakeGoogle();
  g.control.strict = true;
  const drive = await fakeDrive();
  drives.push(drive);
  g.addJob('social-media', 1, { labels: { 'source-commit': COMMIT } });
  g.addJob('social-archive', 1);
  const store = new FolderStore(path.join(dirs.root, 'store'));
  const planner = new MockPlanner();
  const log: string[] = [];
  const lane = mode === 'production' ? 'production' : 'shadow';
  const w = {
    dirs, store, planner, drive, log, ...g, batch, last: null as TickReport | null, told: [] as string[],
    /** Pictures the image agent saved in Drive: the cloud can not see them. */
    pictures: new Set<string>(),
    fail: null as null | ((r: SlotRecord) => { exitCode: number; error: string } | null),
    history: () => loadHistory(dirs),
    plan: () => JSON.parse(readFileSync(path.join(dirs.catalog, 'next.json'), 'utf8')) as NextPlan,
    read: async <T>(name: string): Promise<T | null> => {
      const found = await store.read(name);
      return found && (JSON.parse(found.text) as T);
    },
    record: async (slot: string) => (await w.read<SlotRecord>(`orchestration/${mode}/${slot}.json`))!,
    day: async (date: string) => (await w.read<BatchState>(`handoff/${mode}/batches/${date}.json`))!.batch,
    platforms: (id: string) => PLATFORMS.map((p) => platformState(w.history().records[id] ?? { platforms: [] }, p)),
    make: (now: () => Date, s = store) => new Orchestrator({
      mode, dirs, commit: COMMIT, store: s, google: g.google, log: (l) => log.push(l), now, archive: true, batch: w.batch,
      batches: w.batch && new Batches({ mode, dirs, store: s, log: (l) => log.push(l), archive: true }),
      briefs: new Briefs({ mode, dirs, store: s, log: () => undefined, publisher: 'connector', from: publishFrom, batch: w.batch }),
      publisher: new Publisher({ mode, publisher: mode === 'production' ? 'connector' : 'dry-run', from: publishFrom, dirs, store: s, log: (l) => log.push(l), now }),
    }),
    monitor: (date: string, time: string) => new Monitor({ mode, publisher: 'connector', archive: true, dirs, store, google: g.google, workflows: null, batch: w.batch, log: () => undefined, now: () => romeInstant(date, time) }).run(w.last).then((x) => (w.told.push(...x.due.map(keyOf)), x)),
    /** One run of the workflow, whoever started it: it stays while something is at work. */
    run: async (date: string, time: string, looks = 12): Promise<number> => {
      let at = romeInstant(date, time);
      for (let n = 1; ; n++) {
        w.last = await w.make(() => at).tick();
        await w.work(at);
        // The workflows of the repository take some minutes: the merge that started this run started them too.
        if (n >= 3 && w.last.busy.includes(REPOSITORY)) await w.state(at.toISOString());
        if (!w.last.busy.length || !w.batch || n >= looks) return n;
        at = new Date(at.getTime() + 60_000);
      }
    },
    work: async (at: Date): Promise<void> => {
      for (const e of g.executions.values()) {
        if (e.completionTime) continue;
        if (e.job === 'social-archive') await runArchive({ store, drive: drive.client(), owner: e.name, log: () => undefined, now: () => at, pause: async () => undefined });
        else {
          const requestId = e.args[e.args.indexOf('--request') + 1];
          const records = await Promise.all((await store.list(`orchestration/${mode}/`)).map((o) => w.read<SlotRecord>(o.name)));
          const r = records.find((x) => x!.requestId === requestId);
          const wrong = r && w.fail?.(r);
          await store.write(`${lane}/executions/${at.toISOString().slice(0, 10)}/${requestId}.${e.name}.0.json`, JSON.stringify({ requestId, status: wrong ? 'FAILED' : 'SUCCESS', cache: { hits: 0, misses: 1 }, runKey: r?.results, renderId: r?.renderId, profile: 'cpu2-mem4', attempt: 0, startedAt: at.toISOString(), total: { seconds: 200, peakMemoryMiB: 2000 } }));
          if (r && wrong) await store.write(`${r.results}/state.json`, JSON.stringify({ version: 1, files: {}, attempts: { [requestId]: 3 }, last: { requestId, imageCommit: COMMIT, ...wrong } }));
          else if (r) {
            const files: Record<string, { sha256: string; bytes: number }> = {};
            for (const rel of ['source/a.cover.png', 'media/derivatives/video-narrated.mp4', 'media/derivatives/video-final.mp4']) {
              const body = `${rel} of ${r.renderId}`;
              await store.write(`${r.results}/${rel}`, body);
              files[rel] = { sha256: sha256(body), bytes: Buffer.byteLength(body) };
            }
            const one = (name: string, distributionEnabled: boolean) => ({ file: `derivatives/${name}.mp4`, sha256: files[`media/derivatives/${name}.mp4`].sha256, status: 'SUCCESS', distributionEnabled });
            await store.write(`${r.results}/result.json`, JSON.stringify({ contract: 'cloud-result/1', status: 'SUCCESS', lane, renderId: r.renderId, requestId, imageCommit: COMMIT, files, derivatives: { narrated: one('video-narrated', true), subtitled: one('video-final', false) } }));
          }
        }
        Object.assign(e, { completionTime: at.toISOString() });
        Object.assign(g.jobs.get(e.job)!.latestCreatedExecution as object, { completionTime: at.toISOString() });
      }
    },

    // --- the agents, as their prompts say (agents/v3) ------------------------------------------
    /** 05:00. What is in the queue pull request, already merged. */
    content: (): string[] => {
      const { batch: b } = w.plan();
      const known = w.history().records;
      return b!.selections.filter((s) => !known[s.renderId]).map((s, i) => {
        writeFileSync(path.join(dirs.queue, `${String(Object.keys(known).length + i + 1).padStart(4, '0')}-x.json`), JSON.stringify(s.request));
        return s.renderId;
      });
    },
    /** The workflow "Social render" and the State Bot: from the queue to history.json, and a new plan. */
    socialRender: async (at: string): Promise<void> => {
      const h = w.history();
      for (const name of readdirSync(dirs.queue).filter((f) => f.endsWith('.json')).sort()) {
        const parsed = parseContentRequest(JSON.parse(readFileSync(path.join(dirs.queue, name), 'utf8')));
        assert.ok(parsed.ok);
        const plan = await planContent(dirs, parsed.request);
        h.records[plan.renderId] = { ...recordOf(plan.renderId), createdAt: new Date(Date.parse(at) - 60_000 + Number(name.slice(0, 4))).toISOString(), renderedAt: at, artifact: { name: 'videos', runId: '1', runAttempt: 1, url: 'https://github.example.com/a', expiresAt: new Date(Date.parse(at) + 14 * 86_400_000).toISOString() }, sourceFile: name, social: socialMetaFor(plan) } as never;
        renameSync(path.join(dirs.queue, name), path.join(dirs.rendered, name));
      }
      writeFileSync(dirs.historyFile, JSON.stringify(h));
      await regenerate(dirs, at);
    },
    /** "Social render" and "Social publication state" with what is on main. */
    state: async (at: string): Promise<void> => {
      if (readdirSync(dirs.queue).length) await w.socialRender(at);
      if (!readdirSync(dirs.publicationPending).length) return;
      assert.ok(applyPendingReceipts({ dirs, now: () => at }).plan.valid);
      await regenerate(dirs, at);
    },
    /** The newest file of the day in Drive, and what it points to. */
    drivePlan: (date: string): DailyBatch | null => {
      const all = [...drive.files.values()].filter((f) => f.body && new RegExp(`^${date}-batch\\.r\\d+\\.json$`).test(f.name)).map((f) => JSON.parse(f.body!.toString()) as DailyBatch);
      return all.sort((a, b) => b.revision - a.revision)[0] ?? null;
    },
    open: <T>(ref: { file: string; driveUrl: string | null } | null): T => {
      const file = [...drive.files.values()].find((f) => f.name === ref!.file);
      assert.ok(file?.body && ref!.driveUrl?.includes(file.id), `${ref!.file} is where the file of the day says`);
      return JSON.parse(file.body.toString()) as T;
    },
    /** 06:45. */
    images: (date: string, not: string[] = []): number => {
      let made = 0;
      for (const c of w.drivePlan(date)!.contents) {
        if (!c.picture || not.includes(c.slot) || w.pictures.has(c.picture.name)) continue;
        const brief = w.open<Brief>(c.brief);
        assert.equal(brief.deliver.name, c.picture.name);
        w.pictures.add(c.picture.name);
        made++;
      }
      return made;
    },
    /** 07:30, and the same part of the recovery at 08:00. `metricool`: what it answers to a request to create a post. */
    publishing: async (date: string, at: string, metricool: (slot: string, networks: readonly string[]) => 'ok' | 'temporary' | 'lost' = () => 'ok'): Promise<{ created: number; receipts: number }> => {
      const b = w.drivePlan(date);
      let created = 0;
      let receipts = 0;
      if (!b?.publishable) return { created, receipts };
      for (const c of b.contents) {
        if (c.status === 'scheduled' || c.status === 'published' || !c.publication?.publishable || at > new Date(c.notAfter).toISOString()) continue;
        const m = c.kind === 'image' ? w.open<Brief>(c.brief).publication! : w.open<Manifest>(c.publication);
        assert.deepEqual([manifestErrors(m), m.slot, m.publishAtRome], [[], c.slot, c.publishAtRome]);
        // Without its picture there is no image post; a video goes out with the cover of the engine.
        if (c.kind === 'image' && !w.pictures.has(c.picture!.name)) continue;
        const mine = (post: Manifest['posts'][number]) => planner.posts.find((p) => p.at === m.publishAt && p.text === post.text && p.networks.some((n) => post.networks.includes(n.network as never)));
        for (const post of m.posts) {
          if (mine(post)) continue;
          const answer = metricool(c.slot, post.networks);
          if (answer === 'temporary') continue;
          planner.add(post.networks, m.publishAt, post.text, { hasCover: c.kind === 'image' || w.pictures.has(c.picture!.name) });
          created++;
          // The post exists and the agent does not know it: no receipt from here.
          if (answer === 'lost') {
            for (const f of readdirSync(dirs.publicationPending)) rmSync(path.join(dirs.publicationPending, f));
            return { created, receipts: 0 };
          }
        }
        const seen = m.posts.flatMap((post) => post.networks.flatMap((network) => (mine(post) ? [{ network, post: mine(post)! }] : [])));
        if (c.kind === 'image') {
          if (!seen.length) continue;
          const body = { ...c.receipt!.body, recordedAt: at, networks: seen.map((s) => ({ network: s.network, status: 'scheduled', providerPostId: s.post.id })) };
          writeFileSync(path.join(REPO_ROOT, c.receipt!.file).replace(path.join(REPO_ROOT, 'tools/social-engine'), dirs.root), JSON.stringify(body));
          receipts++;
        } else
          for (const { network, file, body } of m.receipts) {
            const found = seen.find((s) => s.network === network);
            if (!found) continue;
            writeFileSync(path.join(dirs.publicationPending, path.basename(file)), JSON.stringify({ ...body, recordedAt: at, providerPostId: found.post.id, providerPostUuid: found.post.uuid }));
            receipts++;
          }
      }
      return { created, receipts };
    },
  };
  /** A whole day started only by what the agents merge: the schedule of GitHub does nothing. */
  const steps = {
    prepared: () => w.run(before(batch?.from ?? DAY), '07:45'),
    queued: async (date: string) => {
      w.content();
      return w.run(date, '05:05');
    },
    published: async (date: string, metricool?: Parameters<typeof w.publishing>[2]) => {
      const done = await w.publishing(date, at(date, '07:35'), metricool);
      await w.run(date, '07:45');
      return done;
    },
  };
  // The day before is over: its videos are out, and hold nobody up.
  if (mode === 'production' && batch?.from === DAY) for (const name of ['morning', 'evening']) await store.write(`orchestration/production/${before(DAY)}-${name}.json`, JSON.stringify({ slot: `${before(DAY)}-${name}`, status: 'published', renderId: `old-${name}`, history: [], executions: [] }));
  return Object.assign(w, steps);
}
const at = (date: string, time: string) => romeInstant(date, time).toISOString();
const M = `${DAY}-morning`;
const E = `${DAY}-evening`;
const I = `${DAY}-image`;
const renders = (w: { executions: Map<string, { job: string }> }) => [...w.executions.values()].filter((e) => e.job === 'social-media').length;
const statuses = (b: DailyBatch) => b.contents.map((c) => c.status);

section('daily batch: two videos chosen together');
await test('the second knows the first: same engine, same rules, over twelve days of batches', async () => {
  const dirs = pipelineDirs(path.join(temp, 'rules'));
  cpSync(seed.root, dirs.root, { recursive: true });
  const h = loadHistory(dirs);
  const seen = new Set<string>();
  const parts = new Map<string, number>();
  for (let day = 0; day < 12; day++) {
    const now = new Date(Date.parse('2027-01-14T04:00:00Z') + day * 86_400_000).toISOString();
    const { plan } = await buildCatalog(dirs, h, now, { ignoreQueue: true });
    const { selections, size, short, backlog } = plan.batch!;
    assert.deepEqual([size, short, backlog.length, selections.length], [2, null, 0, 2], now);
    // The first is the choice of always; the queue checks take both, in this order.
    assert.deepEqual([selections[0].renderId, selections[0].request], [plan.pick!.renderId, plan.request]);
    assert.ok((await enqueueMany(dirs, selections.map((s) => s.request), { dryRun: true, now: () => now })).every((r) => r.ok));
    for (const [i, s] of selections.entries()) {
      assert.ok(!seen.has(s.renderId), `${s.renderId} twice`);
      seen.add(s.renderId);
      assert.match(s.renderId, /@en$/);
      assert.ok(s.request.hook && s.request.cta && s.request.hookId && s.request.ctaType);
      const parsed = parseContentRequest(s.request);
      assert.ok(parsed.ok);
      const made = await planContent(dirs, parsed.request);
      const feed = buildFeed(h, now);
      assert.deepEqual(hardRuleViolations(feedItemFromSocial(s.renderId, s.contentId, socialMetaFor(made), now), feed, GROWTH_CONFIG), []);
      if (s.part !== null) {
        const series = s.contentId.split(':').slice(0, 3).join(':');
        assert.equal(s.part, (parts.get(series) ?? 0) + 1, `${series} in order`);
        parts.set(series, s.part);
      }
      h.records[s.renderId] = { ...recordOf(s.renderId, PLATFORMS.map((platform) => ({ platform, status: 'scheduled' as const, scheduledFor: now, scheduledAt: now }))), createdAt: `${now.slice(0, 17)}0${i}.000Z`, social: socialMetaFor(made) } as never;
    }
  }
  assert.ok(parts.size > 0 || seen.size === 24);
});
await test('a video made and never published takes a place; one still being made leaves no room for guesses', async () => {
  const w = await world();
  const [a, b] = w.plan().batch!.selections;
  w.content();
  const { plan: making } = await buildCatalog(w.dirs, w.history(), at(DAY, '05:05'));
  assert.deepEqual([making.batch!.selections, typeof making.batch!.short], [[], 'string']);
  rmSync(path.join(w.dirs.queue, '0002-x.json'));
  await w.socialRender(at(DAY, '05:20'));
  const plan = w.plan();
  assert.deepEqual([plan.status, plan.pick ?? null, plan.batch!.backlog, plan.batch!.selections.map((s) => s.renderId)], ['backlog', null, [a.renderId], [b.renderId]]);
});
await test('the queue checks: the two of the plan in their order, and nothing else', () => {
  const plan = JSON.parse(readFileSync(path.join(seed.catalog, 'next.json'), 'utf8')) as NextPlan;
  const [a, b] = plan.batch!.selections;
  assert.deepEqual([planMismatch(plan, a.renderId, a.request), batchMismatch(plan, 0, a.renderId, a.request), batchMismatch(plan, 1, b.renderId, b.request)], [null, null, null]);
  assert.match(batchMismatch(plan, 0, b.renderId, b.request)!, /selected/);
  assert.match(batchMismatch(plan, 1, b.renderId, { ...b.request, hook: 'Mine is better' })!, /hook/);
  assert.match(batchMismatch(plan, 2, b.renderId, b.request)!, /2 new video/);
  const run = (files: Record<string, unknown>[]) => {
    const root = path.join(temp, `check${++count}`);
    cpSync(seed.root, root, { recursive: true });
    files.forEach((f, i) => writeFileSync(path.join(root, 'content/queue', `000${i + 1}-x.json`), JSON.stringify(f)));
    return spawnSync('npx', ['tsx', '--tsconfig', 'tools/social-engine/tsconfig.json', 'tools/social-engine/cli/growth.ts', 'editorial-check', '--require-selection'], { cwd: REPO_ROOT, encoding: 'utf8', env: { ...process.env, SOCIAL_PIPELINE_ROOT: root } });
  };
  const third = { template: 'guessCharacter', anime: 'attackontitan', subject: 'mikasa-ackerman', locale: 'en' };
  for (const [files, ok] of [[[a.request, b.request], true], [[a.request], true], [[b.request, a.request], false], [[b.request], false], [[a.request, b.request, third], false]] as const) {
    const r = run(files as never);
    assert.equal(r.status === 0, ok, `${files.length} files: ${r.stdout}${r.stderr}`);
  }
});

section('daily batch: hours');
await test('production opens the day before and never moves the hours of publication, also when the clocks change', () => {
  const batch = { from: '2027-03-01' };
  for (const [day, morning, evening] of [['2027-03-28', '07:00', '18:00'], ['2027-03-29', '07:00', '18:00'], ['2027-10-31', '08:00', '19:00'], ['2027-11-01', '08:00', '19:00']]) {
    const eve = before(day);
    const ofDay = (time: string) => slotsAt(romeInstant(eve, time), 3, batch).filter((s) => s.date === day);
    assert.deepEqual([ofDay('06:59').length, ofDay('07:00').length], [0, 2]);
    assert.ok(ofDay('07:00').every((s) => s.from.getTime() === romeInstant(eve, '07:00').getTime()));
    assert.deepEqual(ofDay('07:00').map((s) => s.publish.toISOString()), [`${day}T${morning}:00.000Z`, `${day}T${evening}:00.000Z`]);
  }
  assert.deepEqual([inBatch('2027-02-28', batch), inBatch('2027-03-01', batch), inBatch('2027-03-01', undefined), inBatch('2027-03-02', { from: null, only: '2027-03-01' })], [false, true, false, false]);
  assert.deepEqual(['2027-02-29', '2027-1-15', '2027-01-15', ''].map(isDay), [false, false, true, false]);
  // Without the switch, and before its first day, everything is as it was.
  assert.deepEqual(slotsAt(romeInstant('2027-01-15', '19:00'), 3), slotsAt(romeInstant('2027-01-15', '19:00'), 3, { from: '2027-02-01' }));
});

section('daily batch: a normal day, without one scheduled run of GitHub');
await test('made the day before, queued at 05:00, drawn, planned: complete before 08:00, each thing once', async () => {
  const w = await world();
  await w.prepared();
  const [a, b] = w.plan().batch!.selections.map((s) => s.renderId);
  let day = await w.day(DAY);
  assert.deepEqual([day.contents.map((c) => c.renderId), statuses(day), renders(w)], [[a, null, b], ['preparing', 'ready', 'preparing'], 2]);
  assert.ok(day.contents[0].video!.driveUrl && day.contents[2].video!.driveUrl, 'both videos are in Drive the day before');
  assert.deepEqual([w.planner.posts.length, day.missing.filter((m) => m.who === 'cloud'), day.missing.filter((m) => m.step === 'queue').length], [0, [], 2]);
  const troubles = async (date: string, time: string) => (await w.monitor(date, time)).found.map((f) => `${f.code} ${f.subject}`).filter((f) => !f.includes(before(DAY))); // the day before is only a stand-in here
  assert.deepEqual(await troubles(before(DAY), '09:00'), [], 'a day made ahead is not a day in trouble');
  assert.deepEqual(w.content(), [a, b]);
  await w.run(DAY, '05:05');
  day = w.drivePlan(DAY)!;
  assert.deepEqual([day.status, day.outlook, statuses(day), batchErrors(day)], ['ready', 'on-time', ['ready', 'ready', 'ready'], []]);
  assert.equal(w.images(DAY), 3);
  assert.equal((await w.published(DAY)).receipts, 9);
  day = w.drivePlan(DAY)!;
  assert.deepEqual([day.status, day.publication, statuses(day), day.missing], ['complete', 'scheduled', ['scheduled', 'scheduled', 'scheduled'], []]);
  assert.deepEqual([...new Set(w.planner.posts.map((p) => p.at))], [at(DAY, '09:00'), at(DAY, '14:00'), at(DAY, '20:00')]);
  assert.ok(w.planner.posts.every((p) => p.hasCover));
  assert.deepEqual(await troubles(DAY, '08:30'), []);
  // The recovery agent has nothing to do, and the receipts have already started the day after.
  assert.equal((await w.publishing(DAY, at(DAY, '08:00'))).created, 0);
  const next = await w.day(NEXT);
  assert.equal(new Set([a, b, ...next.contents.flatMap((c) => c.renderId ?? [])]).size, 4);
  assert.equal(renders(w), 4);
  // The day after: what is published is confirmed, and only then the batch says it.
  await w.queued(NEXT);
  day = await w.day(DAY);
  assert.deepEqual([day.status, day.publication, day.missing.map((m) => m.step)], ['complete', 'unverified', ['confirm', 'confirm', 'confirm']]);
  w.planner.publish();
  const { confirm } = w.open<Manifest>(w.drivePlan(NEXT)!.contents[0].publication);
  assert.deepEqual([...new Set(confirm.map((c) => c.renderId))].sort(), [a, b].sort());
  confirm.forEach((c) => writeFileSync(path.join(w.dirs.publicationPending, path.basename(c.receipt.file)), JSON.stringify({ ...c.receipt.body, recordedAt: at(NEXT, '07:35'), publishedAt: c.scheduledFor })));
  assert.ok(applyPendingReceipts({ dirs: w.dirs, now: () => at(NEXT, '07:36') }).plan.valid);
  const [note] = w.drivePlan(NEXT)!.confirm;
  assert.equal(note.slot, I);
  writeFileSync(path.join(w.dirs.publicationBatch, path.basename(note.file)), JSON.stringify({ ...note.body, networks: (note.body.networks as object[]).map((n) => ({ ...n, status: 'published' })) }));
  await w.run(NEXT, '07:45');
  assert.deepEqual([(await w.day(DAY)).publication, (await w.day(DAY)).missing], ['confirmed', []]);
});
await test('a run too many changes nothing: no revision, no execution, no file', async () => {
  const w = await world();
  await w.prepared();
  await w.queued(DAY);
  const picture = async () => [(await store()).join('\n'), w.executions.size, w.drive.files.size];
  const store = async () => (await w.store.list('')).filter((o) => !/monitor|lock/.test(o.name)).map((o) => `${o.name} ${o.generation}`);
  const was = await picture();
  for (const time of ['05:40', '05:50', '06:10']) await w.run(DAY, time);
  assert.deepEqual(await picture(), was);
});

section('daily batch: late, interrupted, incomplete');
await test('GitHub was silent from the day before to 05:05: the merge of the queue alone brings the day to "ready"', async () => {
  const w = await world();
  w.content();
  const looks = await w.run(DAY, '05:05');
  assert.ok(looks <= FOLLOW.minutes, `${looks} looks`);
  assert.deepEqual([w.drivePlan(DAY)!.status, renders(w)], ['ready', 2]);
  // The same with a single look per run, as in V2: three runs are needed, none of them certain.
  const slow = await world();
  slow.content();
  await slow.socialRender(at(DAY, '05:20'));
  await slow.run(DAY, '05:21', 1);
  assert.notEqual((await slow.day(DAY)).status, 'ready');
});
await test('stopped at any moment, taken up again: one execution per video, one file of the day', async () => {
  for (const stop of [1, 2, 3, 4, 6, 9, 14, 20, 28]) {
    const w = await world();
    let writes = 0;
    const broken = new Proxy(w.store, { get: (t, k) => (k === 'write' ? async (...a: Parameters<typeof t.write>) => { if (++writes > stop) throw new Error('killed'); return t.write(...a); } : typeof t[k as keyof typeof t] === 'function' ? (t[k as keyof typeof t] as () => unknown).bind(t) : t[k as keyof typeof t]) });
    await w.make(() => romeInstant(before(DAY), '07:45'), broken).tick().catch(() => null);
    await w.work(romeInstant(before(DAY), '07:46'));
    // A lock left behind ends by itself (15 minutes).
    await w.run(before(DAY), '08:15');
    await w.queued(DAY);
    const day = await w.day(DAY);
    assert.deepEqual([day.status, renders(w)], ['ready', 2], `stopped after ${stop} writes`);
  }
});
await test('two runs at once: two videos, two executions, one revision', async () => {
  const w = await world();
  const now = () => romeInstant(before(DAY), '07:45');
  await Promise.all([w.make(now).tick(), w.make(now).tick(), w.make(now).tick()]);
  assert.equal(renders(w), 2);
  await w.work(now());
  await w.run(before(DAY), '07:50');
  assert.equal(renders(w), 2);
  const day = await w.day(DAY);
  assert.notEqual(day.contents[0].renderId, day.contents[2].renderId);
});
await test('a video never waits half an hour for the next round of the archive', async () => {
  for (const batch of [{ from: DAY }, undefined]) {
    const w = await world({ batch });
    const now = romeInstant(before(DAY), '15:00');
    w.jobs.get('social-archive')!.latestCreatedExecution = { name: 'x', createTime: new Date(now.getTime() - 5 * 60_000).toISOString(), completionTime: new Date(now.getTime() - 4 * 60_000).toISOString() };
    await enqueue(w.store, { ...archiveItem({ kind: 'video', area: 'production', subject: 'guess-character:naruto:naruto-uzumaki@en', date: DAY, source: 'x', sha256: '0'.repeat(64), bytes: 1 }), attempts: 0, createdAt: now.toISOString() } as Parameters<typeof enqueue>[1]);
    // Nothing else to do that would start it by itself.
    w.batch = batch && { from: '2099-01-01' };
    assert.match((await w.make(() => now).tick()).archive!, batch ? /1 to do: social-archive-/ : /an archive run is recent/);
  }
});
await test('one video fails: the rest of the day goes on, the block is said, and the recovery repeats nothing', async () => {
  const w = await world();
  w.fail = (r) => (r.slot === E ? { exitCode: 4, error: 'audio not in time' } : null);
  await w.prepared();
  await w.queued(DAY);
  let day = w.drivePlan(DAY)!;
  assert.deepEqual([day.outlook, statuses(day)], ['blocked', ['ready', 'ready', 'blocked']]);
  assert.match(day.contents[2].blocks[0], /exit 4: audio not in time/);
  w.images(DAY);
  await w.published(DAY);
  day = w.drivePlan(DAY)!;
  assert.deepEqual([day.status, day.outlook, statuses(day)], ['partial', 'blocked', ['scheduled', 'scheduled', 'blocked']]);
  assert.equal((await w.publishing(DAY, at(DAY, '08:00'))).created, 0);
  const { found } = await w.monitor(DAY, '08:25');
  assert.ok(found.some((f) => f.code === 'batch-blocked' && f.recovery === 'person') && found.some((f) => f.code === 'video-not-valid'));
});
await test('no cover from the image agent: said as a thing to look at, never a block; the picture of the day waits for its own', async () => {
  const w = await world();
  await w.prepared();
  await w.queued(DAY);
  w.images(DAY, [M, I]);
  const missing = w.drivePlan(DAY)!.missing.filter((m) => m.step === 'picture');
  assert.deepEqual([missing.map((m) => m.slot), missing.every((m) => !m.known && m.who === 'image-agent')], [[M, I, E], true]);
  const { created } = await w.published(DAY);
  assert.ok(created > 0);
  assert.deepEqual([w.planner.posts.filter((p) => !p.hasCover).every((p) => p.at === at(DAY, '09:00')), statuses(w.drivePlan(DAY)!)], [true, ['scheduled', 'ready', 'scheduled']]);
  // 08:00: the recovery draws what is not there and plans it, and nothing else.
  assert.equal(w.images(DAY, [M, E]), 1);
  await w.publishing(DAY, at(DAY, '08:05'));
  await w.run(DAY, '08:10');
  assert.equal(w.drivePlan(DAY)!.status, 'complete');
  assert.equal(new Set(w.planner.posts.map((p) => `${p.at} ${p.text} ${p.networks.map((n) => n.network)}`)).size, w.planner.posts.length);
});
await test('Metricool refuses for a while, or its answer is lost: the recovery makes only the posts that are not there', async () => {
  for (const trouble of ['temporary', 'lost'] as const) {
    const w = await world();
    await w.prepared();
    await w.queued(DAY);
    w.images(DAY);
    await w.published(DAY, (slot, networks) => (slot === E && networks.includes('youtube') ? trouble : 'ok'));
    const day = w.drivePlan(DAY)!;
    // A lost answer stops the agent before its pull request: the posts of the morning are there and nobody wrote it.
    assert.equal(statuses(day)[0], trouble === 'lost' ? 'ready' : 'scheduled');
    assert.notEqual(day.status, 'complete');
    const open = w.planner.posts.length;
    const again = await w.publishing(DAY, at(DAY, '08:00'));
    await w.run(DAY, '08:10');
    assert.deepEqual([w.planner.posts.length, w.drivePlan(DAY)!.status], [open + again.created, 'complete'], trouble);
    assert.equal(new Set(w.planner.posts.map((p) => `${p.at} ${p.networks.map((n) => n.network)}`)).size, w.planner.posts.length, `${trouble}: no post twice`);
  }
});
await test('receipts that are already there: the day is read as planned, nothing is handed over again', async () => {
  const w = await world();
  await w.prepared();
  await w.queued(DAY);
  w.images(DAY);
  // The planner was filled and the receipts merged while no run of the cloud came by.
  await w.publishing(DAY, at(DAY, '07:35'));
  await w.state(at(DAY, '07:40'));
  const manifests = (await w.store.list('handoff/production/manifests/')).length;
  await w.run(DAY, '07:59');
  assert.deepEqual([(await w.day(DAY)).status, (await w.store.list('handoff/production/manifests/')).filter((o) => o.name.includes(DAY)).length], ['complete', manifests]);
});
await test('the recovery hour: what is missing, whether it can be recovered, and who does it', async () => {
  const w = await world();
  await w.prepared();
  await w.queued(DAY);
  await w.run(DAY, '08:10');
  assert.deepEqual([(await w.day(DAY)).outlook, (await w.monitor(DAY, '08:19')).found.filter((f) => f.code.startsWith('batch')).length], ['on-time', 0]);
  await w.run(DAY, '08:25');
  const day = await w.day(DAY);
  assert.deepEqual([day.status, day.outlook, day.missing.every((m) => m.who.endsWith('-agent'))], ['ready', 'late', true]);
  const late = (await w.monitor(DAY, '08:25')).found.filter((f) => f.code === 'batch-late');
  assert.deepEqual([late.length, late[0].recovery], [1, 'automatic']);
  // Its hour is over and nobody wrote anything: never called published, and not called lost either.
  await w.run(DAY, '14:30');
  const over = await w.day(DAY);
  assert.deepEqual([over.publication, over.contents[0].status, over.contents[1].status], ['unverified', 'blocked', 'ready']);
  assert.match(over.contents[0].blocks[0], /no receipt says it is on .*look at the planner/);
  assert.ok((await w.monitor(DAY, '14:30')).found.some((f) => f.code === 'image-unverified'));
});

section('daily batch: one selection, also when plans change');
await test('the queue brought another video than the one prepared: the slot takes it, the first is out nowhere', async () => {
  const w = await world();
  await w.prepared();
  const [a, b] = w.plan().batch!.selections;
  // Since yesterday the metrics have changed the plan: another first video, the same engine.
  const { catalog } = await buildCatalog(w.dirs, w.history(), at(DAY, '04:50'));
  const other = catalog.templates.guessCharacter!.items.find((i) => ![a.contentId, b.contentId].includes(i.id))!;
  writeFileSync(path.join(w.dirs.queue, '0001-x.json'), JSON.stringify({ template: 'guessCharacter', anime: other.id.split(':')[1], subject: other.id.split(':')[2], locale: 'en' }));
  writeFileSync(path.join(w.dirs.queue, '0002-x.json'), JSON.stringify(b.request));
  await w.socialRender(at(DAY, '05:20'));
  await w.run(DAY, '05:21');
  const day = w.drivePlan(DAY)!;
  assert.deepEqual([day.status, day.contents[0].renderId, day.contents[2].renderId, renders(w)], ['ready', `${other.id}@en`, b.renderId, 3]);
  assert.deepEqual((await w.record(M)).replaced, [a.renderId]);
  const brief = w.open<Brief>(day.contents[0].brief);
  assert.deepEqual([brief.revision, brief.deliver.name.includes(other.id.split(':')[2])], [2, true]);
  assert.equal(w.open<Manifest>(day.contents[0].publication).renderId, `${other.id}@en`);
});
await test('last day of V2: its evening gets its own video first, the batch of tomorrow the ones after', async () => {
  const w = await world({ batch: { from: NEXT }, publishFrom: E });
  // The morning went out with V2; the evening has not chosen yet.
  await w.store.write(`orchestration/production/${M}.json`, JSON.stringify({ slot: M, status: 'published', renderId: 'old', history: [], executions: [] }));
  await w.run(DAY, '07:45');
  assert.equal((await w.store.list('orchestration/production/')).filter((o) => o.name.includes(NEXT)).length, 0);
  await w.run(DAY, '16:11');
  const evening = (await w.record(E)).renderId!;
  assert.equal(evening, w.plan().pick!.renderId);
  const later = await w.day(NEXT);
  assert.ok(!later.contents.some((c) => c.renderId === evening));
});
await test('back to V2 in the middle of a day: the videos already made are used, nothing is made again', async () => {
  const w = await world();
  await w.prepared();
  const files = (await w.store.list('')).length;
  w.batch = undefined;
  w.content();
  await w.socialRender(at(DAY, '05:20'));
  for (const time of ['05:37', '05:53', '06:11']) await w.run(DAY, time);
  assert.deepEqual([(await w.record(M)).status, renders(w)], ['ready', 2]);
  for (const time of ['16:11', '16:31']) await w.run(DAY, time);
  assert.deepEqual([(await w.record(E)).status, renders(w)], ['ready', 2]);
  assert.ok((await w.store.list('')).length >= files);
  const manifests = (await w.store.list('handoff/production/manifests/')).map((o) => o.name.split('/').at(-1));
  assert.deepEqual(manifests, [`${E}.r1.json`, `${M}.r1.json`]);
});

section('daily batch: rehearsal');
await test('test and production never meet: other records, other folder of Drive, nothing to publish, no choice taken away', async () => {
  const real = await world({ mode: 'shadow', batch: { from: null, only: DAY } });
  const looks = await real.run('2027-01-13', '15:00');
  assert.ok(looks < 12);
  const day = real.drivePlan(DAY)!;
  assert.deepEqual([day.mode, day.publishable, day.status, batchErrors(day)], ['shadow', false, 'ready', []]);
  assert.ok(day.contents[0].publication && !day.contents[0].publication.publishable && !day.contents[1].publication!.publishable);
  assert.deepEqual([await real.publishing(DAY, at(DAY, '07:35')), real.planner.posts.length], [{ created: 0, receipts: 0 }, 0]);
  const names = (await real.store.list('')).map((o) => o.name);
  assert.ok(names.every((n) => !/production/.test(n)), names.find((n) => /production/.test(n)));
  assert.ok(real.drive.stored().filter((f) => /\.\w+$/.test(f)).every((f) => f.includes('/Test/')));
  assert.deepEqual([real.history().records, readdirSync(real.dirs.queue), readdirSync(real.dirs.publicationPending), readdirSync(real.dirs.publicationBatch)], [{}, [], [], []]);
  // Again: everything is there already.
  await real.run('2027-01-13', '16:00');
  assert.equal(renders(real), 2);
});

section('daily batch: a run that stays');
await test('it looks again only while the cloud is at work, with the state of now, and ends when its time or its image is over', async () => {
  const go = async (busy: string[][], extra: Partial<Parameters<typeof follow>[0]> = {}) => {
    const calls: string[] = [];
    let clock = 0;
    const end = await follow({ look: async (n) => (calls.push(`look ${n}`), { busy: busy[Math.min(n, busy.length - 1)] }), refresh: () => void calls.push('refresh'), log: () => undefined, now: () => clock, pause: async (ms) => void (clock += ms), ...extra });
    return { end, calls };
  };
  assert.deepEqual(await go([[]]), { end: 'done', calls: ['refresh', 'look 0'] });
  assert.deepEqual(await go([['x'], ['archive'], []]), { end: 'done', calls: ['refresh', 'look 0', 'refresh', 'look 1', 'refresh', 'look 2'] });
  const long = await go([['x']]);
  assert.deepEqual([long.end, long.calls.filter((c) => c !== 'refresh').length], ['time', (FOLLOW.minutes * 60_000) / FOLLOW.pauseMs + 1]);
  // Of a workflow that has failed nobody waits so long, and the run of the next merge is not held up.
  const state = await go([[REPOSITORY]]);
  assert.deepEqual([state.end, state.calls.filter((c) => c !== 'refresh').length], ['time', (FOLLOW.repositoryMinutes * 60_000) / FOLLOW.pauseMs + 1]);
  assert.equal((await go([['x']], { look: async (n) => { if (n) throw new OtherImageError('new'); return { busy: ['x'] }; } })).end, 'other-image');
  await assert.rejects(go([['x']], { look: async () => { throw new OtherImageError('new'); } }), OtherImageError);
  assert.equal((await go([['x']], { look: async () => null })).end, 'broken');
});
await test('the state of main is read again, code stays the one of the image, and a checkout of a person is not touched', () => {
  const root = path.join(temp, 'refresh');
  const git = (cwd: string, ...a: string[]) => {
    const r = spawnSync('git', ['-c', 'user.name=t', '-c', 'user.email=t@example.com', '-c', 'commit.gpgsign=false', '-c', 'init.defaultBranch=main', ...a], { cwd, encoding: 'utf8' });
    assert.equal(r.status, 0, r.stderr);
    return r.stdout.trim();
  };
  const origin = path.join(root, 'origin');
  const engine = path.join(origin, 'tools/social-engine');
  for (const d of ['history', 'catalog', 'content/queue', 'publication', 'analytics', 'cloud']) {
    mkdirSync(path.join(engine, d), { recursive: true });
    writeFileSync(path.join(engine, d, 'a.txt'), 'one');
  }
  git(origin, 'init', '-q');
  git(origin, 'add', '-A');
  git(origin, 'commit', '-qm', 'one');
  const work = path.join(root, 'work');
  git(root, 'clone', '-q', origin, 'work');
  const script = () => spawnSync('bash', [path.join(REPO_ROOT, 'tools/social-engine/cloud/infra/refresh-state.sh')], { cwd: work, encoding: 'utf8' });
  assert.equal(script().status, 1, 'on a branch it does nothing');
  git(work, 'checkout', '-q', '--detach');
  const push = (what: () => void) => (what(), git(origin, 'add', '-A'), git(origin, 'commit', '-qm', 'more'));
  push(() => {
    writeFileSync(path.join(engine, 'history/a.txt'), 'two');
    writeFileSync(path.join(engine, 'cloud/a.txt'), 'new code');
    writeFileSync(path.join(engine, 'content/queue/b.json'), '{}');
  });
  assert.equal(script().status, 0);
  const seen = (f: string) => (existsSync(path.join(work, 'tools/social-engine', f)) ? readFileSync(path.join(work, 'tools/social-engine', f), 'utf8') : null);
  assert.deepEqual([seen('history/a.txt'), seen('cloud/a.txt'), seen('content/queue/b.json')], ['two', 'one', '{}']);
  push(() => rmSync(path.join(engine, 'content/queue/b.json')));
  assert.equal(script().status, 0);
  assert.equal(seen('content/queue/b.json'), null, 'rendered in the meantime: no longer in the queue');
});

section('daily batch: documents');
await test('the schema in the repository is the one of the code; wrong documents are refused', async () => {
  assert.deepEqual(JSON.parse(readFileSync(BATCH_SCHEMA_FILE, 'utf8')), JSON.parse(JSON.stringify(batchSchema())));
  const w = await world();
  await w.prepared();
  const day = await w.day(DAY);
  assert.deepEqual(batchErrors(day), []);
  const bad = (change: (d: DailyBatch) => void) => {
    const copy = structuredClone(day);
    change(copy);
    return batchErrors(copy).length > 0;
  };
  assert.ok(bad((d) => void (d.status = 'complete')) && bad((d) => void (d.contents[2].renderId = d.contents[0].renderId)) && bad((d) => void d.contents.reverse()) && bad((d) => void (d.id = 'x')) && bad((d) => void (d.mode = 'shadow')) && bad((d) => void ((d as unknown as { token: string }).token = 'x')));
  assert.doesNotMatch(JSON.stringify(day), /gs:\/\/|token|secret|authorization|production\/renders/i);
});
await test('notes of the agents: only what is expected, with a proof; the ones in the repository are valid', () => {
  const good = { contract: 'social-image-receipt/1', slot: I, recordedAt: '2027-01-15T07:40:00+01:00', recordedBy: 'chatgpt-work-publishing-agent', networks: [{ network: 'instagram', status: 'scheduled', providerPostId: '12' }] };
  const wake = { contract: WAKE_CONTRACT, batch: `${DAY}-batch`, recordedAt: '2027-01-15T08:01:00+01:00', recordedBy: 'chatgpt-work-recovery-agent', reason: 'no file of the day' };
  assert.deepEqual([noteErrors(`${I}.json`, good), noteErrors(`${DAY}-wake.json`, wake)], [[], []]);
  for (const [name, note] of [['x.json', good], [`${NEXT}-image.json`, good], [`${I}.json`, { ...good, token: 'x' }], [`${I}.json`, { ...good, networks: [] }], [`${I}.json`, { ...good, networks: [{ network: 'instagram', status: 'scheduled' }] }], [`${I}.json`, { ...good, networks: [{ ...good.networks[0], plannerUrl: 'http://x.example' }] }], [`${I}.json`, null], [`${DAY}-wake.json`, { ...wake, batch: `${NEXT}-batch` }], [`${DAY}-wake.json`, good]] as const) assert.notDeepEqual(noteErrors(name, note), [], name);
  assert.deepEqual(wrongNotes(pipelineDirs(path.join(REPO_ROOT, 'tools/social-engine'))), []);
  const dirs = pipelineDirs(path.join(temp, 'notes'));
  assert.deepEqual(wrongNotes(dirs), []);
  mkdirSync(dirs.publicationBatch, { recursive: true });
  for (const [f, body] of [['README.md', 'x'], [`${I}.json`, JSON.stringify(good)], [`${DAY}-wake.json`, '{']] as const) writeFileSync(path.join(dirs.publicationBatch, f), body);
  assert.deepEqual([wrongNotes(dirs).length, /wake\.json: invalid JSON/.test(wrongNotes(dirs)[0])], [1, true]);
  // Next to the receipts of the videos, in one pull request; never next to anything else.
  const inbox = 'tools/social-engine/publication/pending/';
  const scope = (...changes: [string, string][]) => receiptScope(changes.map(([status, file]) => ({ status, file })), [inbox], `${NOTES_FOLDER}/`);
  assert.deepEqual(scope(['A', `${inbox}r.json`], ['A', `${NOTES_FOLDER}/${I}.json`], ['M', `${NOTES_FOLDER}/${before(DAY)}-image.json`]), { receipts: 3, violations: [] });
  for (const other of [['D', `${NOTES_FOLDER}/${I}.json`], ['A', `${NOTES_FOLDER}/x.json`], ['M', `${NOTES_FOLDER}/README.md`], ['M', 'tools/social-engine/history/history.json'], ['M', `${inbox}r.json`]] as [string, string][]) assert.equal(scope(['A', `${NOTES_FOLDER}/${DAY}-wake.json`], other).violations.length, 1, other.join(' '));
});
await test('a note that is not valid proves nothing, and it is said', async () => {
  const w = await world();
  await w.prepared();
  writeFileSync(path.join(w.dirs.publicationBatch, `${I}.json`), '{"slot":"x"}');
  await w.run(DAY, '05:21');
  assert.equal((await w.day(DAY)).contents[1].status, 'ready');
  assert.ok(w.last!.alerts.some((a) => a.includes(`publication/batch/${I}.json`)));
});

section('daily batch: the prompts');
await test('four prompts: the batch by name, never the hour; fields and files that exist; what the owner has to add is marked', () => {
  const folder = path.join(REPO_ROOT, 'tools/social-engine/agents/v3');
  const prompts = Object.fromEntries(readdirSync(folder).map((f) => [f, readFileSync(path.join(folder, f), 'utf8')]));
  assert.deepEqual(Object.keys(prompts).sort(), ['content-agent.md', 'image-agent.md', 'publishing-agent.md', 'recovery-agent.md']);
  const next = JSON.stringify({ ...JSON.parse(readFileSync(path.join(seed.catalog, 'next.json'), 'utf8')), reason: '' });
  const known = JSON.stringify([batchSchema(), manifestSchema(), briefSchema(), buildReceiptSchema(), WAKE_CONTRACT]) + next;
  const free = ['main', 'true', 'false', 'null', 'blocks', 'en', 'failed', 'expected', 'artistic', 'engine', 'allowRerender', 'error', 'body', 'template', 'publicUrl', 'content-agent', 'image-agent', 'publishing-agent', 'cloud', 'repository'];
  for (const [name, text] of Object.entries(prompts)) {
    assert.match(text, /The batch of this run is `<date>-batch`, where `<date>` is today in Europe\/Rome/, name);
    assert.doesNotMatch(text, /12:00|noon|before midday|otherwise `<date>-evening`/i, name);
    assert.doesNotMatch(text, /@gmail|blogId|userId|https:\/\/drive\.google\.com\/\S*\/[\w-]{20,}/, name);
    assert.ok(text.length < 7000, `${name}: ${text.length}`);
    for (const [, field] of text.matchAll(/`([a-z][\w-]*(?:\[\])?(?:\.\w+(?:\[\])?)*)`/g)) {
      if (/\.json$/.test(field)) continue;
      for (const part of field.split(/\.|\[\]/).filter(Boolean)) assert.ok(free.includes(part) || known.includes(`"${part}"`), `${name}: \`${field}\` does not exist`);
    }
    for (const [, file] of text.matchAll(/`(tools\/social-engine\/[\w/.-]+)`/g)) assert.ok(existsSync(path.join(REPO_ROOT, file)), `${name}: ${file}`);
  }
  // The transfer from Drive to Metricool is not in the repository: nobody may take an invented one for it.
  for (const name of ['publishing-agent.md', 'recovery-agent.md']) assert.match(prompts[name], /OWNER: paste here[^]*must not be switched on/, name);
  assert.match(prompts['publishing-agent.md'], /planner of today \*\*once\*\*, before creating anything/);
  assert.match(prompts['recovery-agent.md'], /`status` is `complete`: \*\*stop now\*\*/);
  // The note as the prompt shows it is one the cloud accepts.
  const note = /```json\n([^]*?)```/.exec(prompts['recovery-agent.md'])![1].replaceAll('<date>', DAY).replace('<now, with offset>', `${DAY}T08:01:00+01:00`);
  assert.deepEqual(noteErrors(`${DAY}-wake.json`, JSON.parse(note)), []);
});

section('daily batch: what starts it');
await test('events of the repository start it, only with its variable; a run that does nothing never takes the place of one that waits', () => {
  const y = readFileSync(path.join(REPO_ROOT, '.github/workflows/social-cloud-orchestrate.yml'), 'utf8');
  assert.match(y, /push:\n {4}branches: \[main\]\n {4}paths:\n {6}- 'tools\/social-engine\/content\/queue\/\*\*'\n {6}- 'tools\/social-engine\/publication\/pending\/\*\*'\n {6}- 'tools\/social-engine\/publication\/batch\/\*\.json'/);
  const tick = /\n {2}tick:\n([^]*?)\n {2}e2e:/.exec(y)![1];
  assert.match(tick, /&& \(github\.event_name != 'push' \|\| vars\.SOCIAL_CLOUD_BATCH_FROM != ''\)\n/);
  assert.match(tick, /MODE: \$\{\{ inputs\.batch_day && vars\.SOCIAL_CLOUD_ORCHESTRATE != 'dry-run' && 'shadow' \|\| /);
  assert.ok(Number(/timeout-minutes: (\d+)/.exec(tick)![1]) >= FOLLOW.minutes + 10);
  assert.match(y, /inputs\.batch_day && 'social-cloud-rehearsal' \|\| github\.event_name == 'push' && !vars\.SOCIAL_CLOUD_BATCH_FROM && 'social-cloud-off' \|\| 'social-cloud-orchestrate'/);
  // An installed image of before must never meet an option it does not know: the batch travels as environment only.
  assert.match(tick, /run: npm run --silent social:cloud:orchestrate -- tick --mode "\$MODE" \$ARCHIVE\n/);
  for (const key of ['SOCIAL_CLOUD_BATCH_FROM', 'SOCIAL_CLOUD_BATCH_ONLY']) assert.match(tick, new RegExp(`${key}: \\$`));
});
for (const d of drives) d.close();
rmSync(temp, { recursive: true, force: true });

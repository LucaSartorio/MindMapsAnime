/**
 * The whole day with everything together: growth engine → orchestrator → worker → archive → publisher or agent → receipts →
 * history → monitor. Real code of the engine; Cloud Run, Drive, Metricool, ChatGPT and the video itself are SIMULATED here:
 * these tests say that the parts fit and recover, not that the real services behave like this.
 */
import assert from 'node:assert/strict';
import { cpSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { runArchive } from '../cloud/archive';
import { DriveError } from '../cloud/drive';
import { Monitor, type MonitorState, type Watch } from '../cloud/monitor/monitor';
import { keyOf } from '../cloud/monitor/notices';
import { Orchestrator, type SlotRecord, type TickReport } from '../cloud/orchestrate';
import { Briefs } from '../cloud/publish/briefs';
import type { Manifest } from '../cloud/publish/manifest';
import { ProviderError } from '../cloud/publish/provider';
import { exportReceipts, Publisher, type PublisherName, type PublishingState } from '../cloud/publish/publisher';
import { romeInstant } from '../cloud/schedule';
import { FolderStore } from '../cloud/store';
import { pipelineDirs } from '../pipeline/dirs';
import { loadHistory, PLATFORMS, platformState } from '../pipeline/history';
import { applyPendingReceipts } from '../pipeline/publication';
import { sha256 } from '../pipeline/storyOutputs';
import { COMMIT, fakeDrive, fakeGoogle } from './cloudFixtures';
import { section, test } from './harness';
import { MIKASA } from './mediaFixtures';
import { MockPlanner, recordOf, RENDER } from './publishFixtures';

const temp = mkdtempSync(path.join(tmpdir(), 'social-e2e-'));
const real = pipelineDirs();
const RUKIA = { template: 'guessCharacter', anime: 'bleach', subject: 'rukia-kuchiki', locale: 'en' };
const RUKIA_ID = 'guess-character:bleach:rukia-kuchiki@en';
/** The hours of the workflow. */
const AM = ['05:37', '05:53', '06:11', '06:31', '06:51', '07:11', '07:31', '07:51', '08:11', '08:31', '08:51', '09:41'];
const PM = ['16:11', '16:31', '16:51', '17:11', '17:31', '17:51', '18:11', '18:31', '18:51', '19:11', '19:31', '19:51', '21:41'];
const DAY = '2027-01-15';
const NEXT = '2027-01-16';
let count = 0;
const drives: { close: () => void }[] = [];

async function world({ publisher = 'metricool-api' as PublisherName, day = DAY } = {}) {
  const root = path.join(temp, `w${++count}`);
  const dirs = pipelineDirs(root);
  mkdirSync(path.dirname(dirs.catalog), { recursive: true });
  cpSync(real.catalog, dirs.catalog, { recursive: true });
  for (const d of [dirs.queue, dirs.rendered, dirs.history, dirs.publicationPending]) mkdirSync(d, { recursive: true });
  const g = fakeGoogle();
  const drive = await fakeDrive();
  drives.push(drive);
  g.addJob('social-media', 1, { labels: { 'source-commit': COMMIT } });
  g.addJob('social-archive', 1);
  const store = new FolderStore(path.join(root, 'store'));
  const planner = new MockPlanner();
  const log: string[] = [];
  const w = {
    dirs, store, planner, drive, log, ...g, publisher, commit: COMMIT, from: `${day}-morning`, last: null as TickReport | null, watch: null as Watch | null, told: [] as string[],
    /** Switches of the simulated outside. */
    worker: true, archiver: true, fail: null as null | ((r: SlotRecord) => { exitCode: number; error: string } | null), validation: 'SUCCESS', driveError: null as Error | null, contentAgent: true,
    select: (content: Record<string, unknown>) => writeFileSync(path.join(dirs.catalog, 'next.json'), JSON.stringify({ status: 'ready', request: content })),
    read: async <T>(name: string): Promise<T | null> => {
      const found = await store.read(name);
      return found && (JSON.parse(found.text) as T);
    },
    record: async (slot: string) => (await w.read<SlotRecord>(`orchestration/production/${slot}.json`))!,
    state: async (slot: string) => (await w.read<PublishingState>(`handoff/production/publishing/${slot}.json`))!,
    history: () => loadHistory(dirs),
    platforms: (id: string) => PLATFORMS.map((p) => platformState(w.history().records[id], p)),
    /** Queue pull request of the content agent, merged. */
    queued: (id: string) => {
      const h = w.history();
      h.records[id] ??= recordOf(id) as never;
      writeFileSync(dirs.historyFile, JSON.stringify(h));
    },
    /** Pull request with receipts, merged: the State Bot applies them. */
    bot: (at: string) => assert.ok(applyPendingReceipts({ dirs, now: () => at }).plan.valid),
    open: () => w.watch!.found.map(keyOf),
    /** One run of the workflow. */
    tick: async (date: string, time: string): Promise<TickReport> => {
      const now = () => romeInstant(date, time);
      const publisher = new Publisher({ mode: 'production', publisher: w.publisher, from: w.from, dirs, store, provider: planner, log: (l) => log.push(l), now, pause: async () => undefined, owner: `${date}-${time}-${log.length}` });
      const report = await new Orchestrator({ mode: 'production', dirs, commit: w.commit, store, google: g.google, log: (l) => log.push(l), now, archive: true, publisher, briefs: new Briefs({ mode: 'production', dirs, store, log: () => undefined, publisher: w.publisher, from: w.from }) }).tick();
      w.last = report;
      w.watch = await new Monitor({ mode: 'production', publisher: w.publisher, archive: true, dirs, store, google: g.google, workflows: null, log: (l) => log.push(l), now }).run(report);
      w.told.push(...w.watch.due.map(keyOf));
      return report;
    },
    /** What Cloud Run does between two ticks. */
    work: async (date: string, time: string): Promise<void> => {
      const at = romeInstant(date, time).toISOString();
      for (const e of g.executions.values()) {
        if (e.completionTime) continue;
        if (e.job === 'social-archive') {
          if (!w.archiver) continue;
          const client = drive.client();
          await runArchive({ store, drive: w.driveError ? { newId: async () => Promise.reject(w.driveError!), put: async () => Promise.reject(w.driveError!) } : client, owner: e.name, log: (l) => log.push(l), now: () => romeInstant(date, time), pause: async () => undefined });
        } else {
          if (!w.worker) continue;
          const requestId = e.args[e.args.indexOf('--request') + 1];
          const records = await Promise.all((await store.list('orchestration/production/')).map((o) => w.read<SlotRecord>(o.name)));
          const r = records.find((x) => x!.requestId === requestId)!;
          const wrong = w.fail?.(r) ?? null;
          if (wrong) {
            await store.write(`${r.results}/state.json`, JSON.stringify({ version: 1, files: {}, attempts: { [requestId]: 3 }, last: { requestId, imageCommit: w.commit, ...wrong } }));
            Object.assign(g.jobs.get('social-media')!.latestCreatedExecution as object, { completionStatus: 'EXECUTION_FAILED' });
          } else await w.finish(r);
          await store.write(`production/executions/${at.slice(0, 10)}/${requestId}.${e.name}.0.json`, JSON.stringify({ requestId, renderId: r.renderId, runKey: r.results, status: wrong ? 'FAILED' : 'SUCCESS', profile: 'cpu2-mem4', attempt: 0, startedAt: at, error: wrong?.error ?? null, cache: { hits: 0, misses: 1 }, total: { seconds: 220, peakMemoryMiB: 2100 }, billable: { seconds: 220, vcpuSeconds: 440, gibSeconds: 880 } }));
        }
        Object.assign(e, { completionTime: at });
        Object.assign(g.jobs.get(e.job)!.latestCreatedExecution as object, { completionTime: at });
      }
    },
    finish: async (r: SlotRecord): Promise<void> => {
      const files: Record<string, { sha256: string; bytes: number }> = {};
      for (const rel of ['source/a.cover.png', 'media/derivatives/video-narrated.mp4', 'media/derivatives/video-final.mp4']) {
        const body = `${rel} of ${r.renderId}`;
        await store.write(`${r.results}/${rel}`, body);
        files[rel] = { sha256: sha256(body), bytes: Buffer.byteLength(body) };
      }
      const one = (name: string, status: string, distributionEnabled: boolean) => ({ file: `derivatives/${name}.mp4`, sha256: files[`media/derivatives/${name}.mp4`].sha256, status, distributionEnabled });
      await store.write(`${r.results}/result.json`, JSON.stringify({ contract: 'cloud-result/1', status: 'SUCCESS', lane: 'production', renderId: r.renderId, requestId: r.requestId, imageCommit: w.commit, files, derivatives: { narrated: one('video-narrated', w.validation, true), subtitled: one('video-final', 'SUCCESS', false) } }));
    },
    /** Runs of the workflow with what happens in between; `before` changes the world just before one of them. */
    run: async (date: string, times: string[], before: Record<string, () => void | Promise<void>> = {}): Promise<void> => {
      for (const time of times) {
        await before[time]?.();
        const slot = `${date}-${time < '12:00' ? 'morning' : 'evening'}`;
        const record = await w.record(slot);
        if (w.contentAgent && record?.renderId && (time === '06:31' || time === '16:51')) w.queued(record.renderId);
        await w.tick(date, time);
        await w.work(date, time);
      }
    },
    inDrive: (folder: string) => drive.stored().filter((f) => f.includes(`/${folder}/`)).map((f) => f.split('/').at(-1)!),
    /** The publishing agent of ChatGPT, as its prompt says (agents/publishing-agent.md): Drive, planner, posts, receipts. */
    agent: (slot: string, at: string): string => {
      const last = [...drive.files.values()].filter((f) => f.body && new RegExp(`^${slot}\\.r\\d+\\.publication\\.json$`).test(f.name)).sort((a, b) => Number(/\.r(\d+)/.exec(a.name)![1]) - Number(/\.r(\d+)/.exec(b.name)![1])).at(-1);
      if (!last) return 'no manifest';
      const m = JSON.parse(last.body!.toString()) as Manifest;
      if (!m.publishable || at > new Date(m.notAfter).toISOString()) return `not publishable: ${m.blockedBy.join()}`;
      assert.ok([...drive.files.values()].some((f) => f.name === m.media.name && f.sha256Checksum === m.media.sha256), 'the video of the manifest is in Drive');
      for (const post of m.posts) if (!planner.posts.some((p) => p.text === post.text && p.networks.some((n) => post.networks.includes(n.network as never)))) planner.add(post.networks, m.publishAt, post.text);
      for (const { network, file, body } of m.receipts) {
        const post = planner.posts.find((p) => p.networks.some((n) => n.network === network && n.status === 'scheduled') && m.posts.some((x) => x.text === p.text));
        if (post) writeFileSync(path.join(dirs.publicationPending, path.basename(file)), JSON.stringify({ ...(body as object), recordedAt: at, providerPostId: post.id, providerPostUuid: post.uuid, plannerUrl: post.plannerUrl }));
      }
      return 'done';
    },
    receipts: async (at: string) => {
      const files = await exportReceipts(store, 'production', w.history(), dirs.publicationPending);
      w.bot(at);
      return files.length;
    },
  };
  writeFileSync(dirs.historyFile, JSON.stringify({ schemaVersion: 1, records: {} }));
  w.select({ ...MIKASA, locale: 'en' });
  return w;
}
const at = (date: string, time: string) => romeInstant(date, time).toISOString();
const M = `${DAY}-morning`;
const E = `${DAY}-evening`;
const created = (w: { planner: MockPlanner }) => w.planner.calls.filter((c) => c.startsWith('create')).length;
const SCHEDULED = PLATFORMS.map(() => 'scheduled');
const PUBLISHED = PLATFORMS.map(() => 'published');

section('whole day, simulated services: normal days');
await test('1. morning: chosen, made, archived, scheduled at 09:00, published, receipts applied, nothing to report', async () => {
  const w = await world();
  await w.run(DAY, AM, { '09:41': async () => (assert.equal(await w.receipts(at(DAY, '08:55')), 4), w.planner.publish()) });
  assert.deepEqual([(await w.state(M)).status, w.planner.posts.length], ['published', 4]);
  assert.ok(w.planner.posts.every((p) => p.at === `${DAY}T08:00:00.000Z`));
  assert.equal(await w.receipts(at(DAY, '09:50')), 4);
  assert.deepEqual(w.platforms(RENDER), PUBLISHED);
  w.select(RUKIA);
  await w.tick(DAY, '16:11');
  assert.equal((await w.record(M)).status, 'published');
  assert.deepEqual([w.inDrive('Reels').length, w.inDrive('Reels with subtitles (not distributed)').length, w.inDrive('Publishing').some((f) => f === `${M}.published.report.json`)], [1, 1, true]);
  // The cover of the agent did not come: one word about it, and nothing else in the whole morning.
  assert.deepEqual(w.told, [`cover-missing:${M}`]);
});
await test('2. evening: 20:00, through the agent with the connector', async () => {
  const w = await world({ publisher: 'connector' });
  await w.run(DAY, PM, { '19:11': () => (assert.equal(w.agent(E, at(DAY, '19:05')), 'done'), w.bot(at(DAY, '19:06'))), '21:41': () => w.planner.publish() });
  assert.deepEqual([w.planner.posts.length, w.planner.calls.length, w.platforms(RENDER), (await w.state(E)).status], [4, 0, SCHEDULED, 'scheduled']);
  assert.ok(w.planner.posts.every((p) => p.at === `${DAY}T19:00:00.000Z`));
  assert.deepEqual(w.told, []);
  // The day is summed up once, for people, in Drive.
  assert.ok(w.watch!.daily);
  await w.work(DAY, '22:00');
  await w.tick(DAY, '22:10');
  assert.equal(w.watch!.daily, null);
});
await test('3. image post: brief with its manifest in Drive before the agent starts, another subject than the video', async () => {
  const w = await world({ publisher: 'connector' });
  await w.run(DAY, AM);
  const file = [...w.drive.files.values()].find((f) => f.name === `${DAY}-image.r1.brief.json`)!;
  const brief = JSON.parse(file.body!.toString()) as { prompt: string; publication: Manifest };
  assert.deepEqual([brief.publication.publishable, brief.publication.publishAtRome, brief.publication.kind], [true, `${DAY}T14:00:00+01:00`, 'image']);
  assert.doesNotMatch(brief.publication.title, /mikasa/i);
});
await test('4. change of day: the evening goes on after midnight, the next morning has another video', async () => {
  const w = await world();
  await w.run(DAY, PM);
  await w.receipts(at(DAY, '21:50'));
  w.planner.publish();
  w.select(RUKIA);
  await w.run(NEXT, AM);
  assert.deepEqual([(await w.state(E)).status, (await w.record(`${NEXT}-morning`)).renderId, (await w.state(`${NEXT}-morning`)).status, w.planner.posts.length], ['published', RUKIA_ID, 'scheduled', 8]);
  assert.ok((await w.read<{ brief: unknown }>(`handoff/production/briefs/${NEXT}-image.json`))!.brief);
});
await test('5. change of hour: 09:00 and 20:00 of Rome on both Sundays', async () => {
  for (const [day, morning, evening] of [['2027-03-28', '07:00', '18:00'], ['2027-10-31', '08:00', '19:00']]) {
    const w = await world({ day });
    await w.run(day, AM);
    w.select(RUKIA);
    await w.run(day, PM);
    assert.deepEqual([...new Set(w.planner.posts.map((p) => p.at))], [`${day}T${morning}:00.000Z`, `${day}T${evening}:00.000Z`]);
  }
});

section('whole day, simulated services: things that go wrong');
await test('6. a deployment in the middle: same video, one more execution on the new image, published once', async () => {
  const w = await world();
  await w.run(DAY, ['05:37'], { '05:37': () => void (w.worker = false) });
  Object.assign([...w.executions.values()][0], { completionTime: 'x', failedCount: 1 });
  w.commit = 'b'.repeat(40);
  w.jobs.get('social-media')!.labels = { 'source-commit': w.commit };
  w.worker = true;
  await w.run(DAY, AM.slice(1));
  const r = await w.record(M);
  assert.deepEqual([r.renderId, r.sourceCommit, r.executions.length, w.planner.posts.length, (await w.state(M)).status], [RENDER, w.commit, 2, 4, 'scheduled']);
});
await test('7. already published in the past: never again', async () => {
  const w = await world();
  await w.run(DAY, AM);
  await w.receipts(at(DAY, '08:55'));
  w.planner.publish();
  await w.tick(DAY, '09:45');
  await w.receipts(at(DAY, '09:50'));
  // The same video comes back in a request written by mistake.
  await w.run(NEXT, AM);
  assert.deepEqual([w.planner.posts.length, created(w)], [4, 4]);
  assert.ok(w.told.includes(`slot-missed:${NEXT}-morning`));
});
await test('8. planner with a part of the posts: only the missing ones are created', async () => {
  const w = await world();
  await w.run(DAY, AM.slice(0, 5));
  const texts = JSON.parse((await w.store.read(`handoff/production/${M}.json`))!.text) as { platformMetadata: Record<string, string> };
  w.planner.add(['tiktok'], at(DAY, '09:00'), texts.platformMetadata.tiktokCaption);
  await w.run(DAY, AM.slice(5, 11));
  assert.deepEqual([w.planner.posts.length, created(w), (await w.state(M)).status], [4, 3, 'scheduled']);
});
await test('9. answer of Metricool lost: found in the planner, not asked twice', async () => {
  const w = await world();
  w.planner.onCreate = (n) => (n <= 2 ? 'lost' : undefined);
  await w.run(DAY, AM.slice(0, 11));
  assert.deepEqual([w.planner.posts.length, created(w), (await w.state(M)).status], [4, 4, 'scheduled']);
});
await test('10. refused for good (400): the others go out, one request, a person is told once', async () => {
  const w = await world();
  w.planner.onCreate = (_, x) => (x.post.key === 'youtube' ? new ProviderError('rejected', 'create: 400 title') : undefined);
  await w.run(DAY, AM.slice(0, 11));
  assert.deepEqual([w.planner.calls.filter((c) => c === 'create youtube').length, w.planner.posts.length, w.told.filter((t) => t.startsWith('publication-failed')).length], [1, 3, 1]);
});
await test('11. too many requests (429): asked again later, nobody is disturbed', async () => {
  const w = await world();
  w.planner.onCreate = (n) => (n <= 2 ? new ProviderError('temporary', 'create: 429', 1000) : undefined);
  await w.run(DAY, AM.slice(0, 11));
  assert.deepEqual([w.planner.posts.length, (await w.state(M)).status, w.told.filter((t) => !t.startsWith('cover-missing'))], [4, 'scheduled', []]);
});
await test('12. killed while the video is uploaded, 13. killed right after a post was created', async () => {
  const upload = await world();
  let n = 0;
  upload.planner.onUpload = () => (++n === 1 ? new Error('killed') : undefined);
  const after = await world();
  after.planner.onCreate = (i) => (i === 1 ? 'crash-after' : undefined);
  for (const w of [upload, after]) {
    await w.run(DAY, AM.slice(0, 11));
    assert.deepEqual([w.planner.posts.length, (await w.state(M)).status], [4, 'scheduled']);
  }
  assert.equal(created(after), 4);
});
await test('14. receipts lost: written again by the next run, and by the agent without publishing twice', async () => {
  const w = await world();
  await w.run(DAY, AM.slice(0, 10));
  for (const o of await w.store.list('handoff/production/receipts/')) await w.store.remove(o.name);
  await w.run(DAY, ['08:51']);
  assert.equal(await w.receipts(at(DAY, '08:55')), 4);
  assert.deepEqual(w.platforms(RENDER), SCHEDULED);
  const agent = await world({ publisher: 'connector' });
  await agent.run(DAY, AM.slice(0, 9));
  agent.agent(M, at(DAY, '08:05'));
  rmSync(agent.dirs.publicationPending, { recursive: true });
  mkdirSync(agent.dirs.publicationPending);
  await agent.run(DAY, ['12:11']);
  assert.ok(agent.told.includes(`receipts-missing:${M}`));
  agent.agent(M, at(DAY, '08:06'));
  agent.bot(at(DAY, '12:15'));
  assert.deepEqual([agent.planner.posts.length, agent.platforms(RENDER)], [4, SCHEDULED]);
});
await test('15. no artistic cover: the one of the engine, and it is said', async () => {
  const w = await world();
  await w.run(DAY, AM.slice(0, 11));
  assert.ok(w.planner.calls.some((c) => /upload .*engine-cover/.test(c)));
  assert.deepEqual(w.told, [`cover-missing:${M}`]);
});
await test('16. a video that is not valid: not published, a person is told, the next slot is not touched', async () => {
  const w = await world();
  w.fail = () => ({ exitCode: 5, error: 'SOURCE_FRAMES: frame 12 is 30 dB' });
  await w.run(DAY, AM);
  assert.deepEqual([(await w.record(M)).status, w.planner.calls.length, w.told], ['failed', 0, [`video-not-valid:${M}`]]);
  const other = await world();
  other.validation = 'FAILED';
  await other.run(DAY, AM);
  assert.equal(created(other), 0);
  assert.ok(other.told.includes(`video-not-valid:${M}`));
  w.fail = null;
  w.select(RUKIA);
  await w.run(DAY, PM);
  assert.equal((await w.state(E)).status, 'scheduled');
});
await test('17. Drive refuses, 18. Drive is full, 19. permission expired: files wait, the API goes on, the agent gets nothing; then all is made up', async () => {
  for (const [error, code] of [[new DriveError('upload: no space left in Google Drive'), 'drive-full'], [new DriveError('Google no longer accepts the permission given to Drive (invalid_grant): connect Drive again'), 'drive-permission'], [new DriveError('upload: refused by Google Drive (forbidden)'), 'drive-refused']] as const) {
    const w = await world();
    w.driveError = error;
    await w.run(DAY, AM.slice(0, 11));
    assert.deepEqual([(await w.state(M)).status, w.drive.stored().length, w.told.filter((t) => t === `${code}:drive`).length], ['scheduled', 0, 1]);
    w.driveError = null;
    await w.run(DAY, ['09:41', '16:11']);
    assert.ok(w.inDrive('Reels').length === 1 && !w.open().includes(`${code}:drive`));
  }
  const agent = await world({ publisher: 'connector' });
  agent.driveError = new DriveError('upload: no space left in Google Drive');
  await agent.run(DAY, AM.slice(0, 11));
  assert.equal(agent.agent(M, at(DAY, '08:05')), 'no manifest');
  assert.ok(agent.told.includes(`not-scheduled:${M}`), 'a lost slot is never silent');
  const token = await world();
  token.planner.onPlanner = () => new ProviderError('credentials', 'planner: 401, the token of Metricool is not accepted');
  await token.run(DAY, AM.slice(0, 8));
  assert.deepEqual(token.told, ['metricool-refused:metricool']);
  token.planner.onPlanner = () => undefined;
  await token.run(DAY, AM.slice(8, 11));
  assert.equal((await token.state(M)).status, 'scheduled');
});
await test('20. rollback: what was handed over is taken back, what is scheduled is followed, the old publisher finds the receipts', async () => {
  const w = await world({ publisher: 'connector' });
  await w.run(DAY, AM.slice(0, 7));
  w.publisher = 'off';
  await w.run(DAY, ['07:51']);
  assert.match(w.agent(M, at(DAY, '08:05')), /not publishable: taken back/);
  assert.equal(w.planner.posts.length, 0);
  const api = await world();
  await api.run(DAY, AM.slice(0, 10));
  api.publisher = 'off';
  await api.run(DAY, ['08:51']);
  api.planner.publish();
  await api.run(DAY, ['09:41']);
  assert.deepEqual([(await api.state(M)).status, created(api)], ['published', 4]);
  api.select(RUKIA);
  await api.run(DAY, PM);
  assert.deepEqual([(await api.record(E)).status, api.planner.posts.length], ['ready', 4], 'made, and left to the old publisher');
});
await test('21. two runs at once, at every step', async () => {
  const w = await world();
  for (const time of AM.slice(0, 11)) {
    const record = await w.record(M);
    if (time === '06:31') w.queued(record.renderId!);
    await Promise.all([w.tick(DAY, time), w.tick(DAY, time)]);
    await w.work(DAY, time);
  }
  assert.deepEqual([(await w.record(M)).executions.length, w.planner.posts.length, created(w)], [1, 4, 4]);
});
await test('22. two hours of silence, then everything is made up; a day of silence is said, and nothing goes out late', async () => {
  const w = await world();
  await w.run(DAY, ['05:37', '08:11', '08:31', '08:51'], { '08:11': () => w.queued(RENDER) });
  assert.deepEqual([(await w.state(M)).status, w.planner.posts.length], ['scheduled', 4]);
  w.select(RUKIA);
  await w.run(NEXT, ['09:41']);
  assert.ok([`orchestrator-idle:${DAY}`, `slot-missed:${E}`, `slot-missed:${NEXT}-morning`].every((k) => w.told.includes(k)), w.told.join());
  assert.equal(w.planner.posts.length, 4);
  assert.equal(((await w.read<MonitorState>('handoff/production/monitor/state.json'))!).lastTickAt, at(NEXT, '09:41'));
});
await test('the repository is changed only by receipts and by the queue', () => {
  const text = readFileSync(new URL('../cloud/monitor/monitor.ts', import.meta.url), 'utf8');
  assert.doesNotMatch(text, /writeFile|writeJsonAtomic|applyPending/);
});
for (const d of drives) d.close();
rmSync(temp, { recursive: true, force: true });

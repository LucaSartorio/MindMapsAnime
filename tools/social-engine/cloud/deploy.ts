import { ChangedError, imagePath, type GoogleCloud, type RunJob } from './google';
import type { ObjectStore } from './store';

/**
 * Which image the Cloud Run job uses. The job itself carries the answer, in labels written in the same call that changes
 * the image: commit of its code and data, fingerprint of what a video depends on, and what was installed before. So there
 * is no second register that could disagree, and a change made by somebody else is noticed (etag).
 */
export const LABEL = { commit: 'source-commit', fingerprint: 'image-fingerprint', held: 'held-fingerprint', manager: 'managed-by' } as const;
export const PREVIOUS = 'social-engine/previous';
/** Tags the cleanup rules never remove: what is installed and what a rollback goes back to (infra/cleanup-policy.json). */
export const KEPT_TAGS = { current: 'keep-current', rollback: 'keep-rollback' } as const;
export const DEPLOY_CONTRACT = 'cloud-deployment/1';

export type Release = { image: string; commit: string; fingerprint: string };
export type Installed = { image: string; commit: string | null; fingerprint: string | null; held: string | null; previous: Release | null };
export type Decision = { action: 'deploy' | 'skip' | 'refuse'; reason: string };

/** Full commit; a fingerprint has the same form. */
const COMMIT = /^[0-9a-f]{40}$/;
const DIGEST = /@(sha256:[0-9a-f]{64})$/;
export const digestOf = (image: string): string | null => DIGEST.exec(image)?.[1] ?? null;

export function installedIn(job: RunJob): Installed {
  const { labels = {}, annotations = {} } = job;
  const hash = (value: string | undefined) => (value && COMMIT.test(value) ? value : null);
  let previous: Release | null = null;
  try {
    const p = JSON.parse(annotations[PREVIOUS] ?? 'null') as Release | null;
    if (p && digestOf(p.image) && COMMIT.test(p.commit) && COMMIT.test(p.fingerprint)) previous = p;
  } catch {
    /* written by somebody else: no rollback from it */
  }
  return { image: job.template.template.containers[0].image, commit: hash(labels[LABEL.commit]), fingerprint: hash(labels[LABEL.fingerprint]), held: hash(labels[LABEL.held]), previous };
}

/** Is an image of `target` needed? `isAncestor(a, b)`: b was made after a and contains it. */
export function decide(target: Omit<Release, 'image'>, installed: Installed, isAncestor: (older: string, newer: string) => boolean, force = false): Decision {
  const short = (c: string) => c.slice(0, 12);
  if (installed.fingerprint === target.fingerprint && !force) return { action: 'skip', reason: `nothing a video depends on has changed since ${short(installed.commit ?? 'unknown')}, the installed image stays` };
  if (installed.commit && installed.commit !== target.commit) {
    if (isAncestor(target.commit, installed.commit)) return { action: 'refuse', reason: `the installed image (${short(installed.commit)}) is newer than ${short(target.commit)}: a late run must not go back` };
    if (!isAncestor(installed.commit, target.commit)) return { action: 'refuse', reason: `${short(target.commit)} does not contain ${short(installed.commit)}, the installed commit` };
  }
  if (installed.held === target.fingerprint && !force) return { action: 'skip', reason: `this content was rolled back by hand: a new change (or force) is needed to install it again` };
  return { action: 'deploy', reason: installed.fingerprint ? `the installed image (${short(installed.commit ?? 'unknown')}) does not hold this data or code` : 'the installed image does not say which commit it is' };
}

/** The same job with another image. Machine, limits, identity and variables stay as they are. */
export function withImage(job: RunJob, release: Release, { previous, held }: { previous: Release | null; held: string | null }): RunJob {
  if (!digestOf(release.image)) throw new Error('an image is installed by digest (…@sha256:…), never by tag');
  const next = structuredClone(job);
  next.template.template.containers[0].image = release.image;
  next.labels = { ...next.labels, [LABEL.commit]: release.commit, [LABEL.fingerprint]: release.fingerprint, [LABEL.manager]: 'social-engine-cloud' };
  if (held) next.labels[LABEL.held] = held;
  else delete next.labels[LABEL.held];
  next.annotations = { ...next.annotations };
  if (previous) next.annotations[PREVIOUS] = JSON.stringify(previous);
  else delete next.annotations[PREVIOUS];
  return next;
}

export type DeployContext = { google: GoogleCloud; store: ObjectStore | null; log: (line: string) => void; now?: () => Date; run?: string };

async function currentJob({ google }: DeployContext): Promise<RunJob> {
  const { job, project, region } = google.cloud;
  const found = await google.job(job);
  if (!found) throw new Error(`there is no Cloud Run job ${job} in ${project}, ${region}: run infra/setup.sh first`);
  if (!found.template.template.containers[0].image.startsWith(`${imagePath(google.cloud)}`)) throw new Error(`job ${job} uses ${found.template.template.containers[0].image}, not an image of this engine: not touched`);
  return found;
}
/** Fingerprint of an image installed before fingerprints existed: equal to no other. */
const UNKNOWN = '0'.repeat(40);
/** An image installed by setup.sh has no labels in the job, but its commit among its tags: enough to go back to it. */
async function readInstalled({ google }: DeployContext, job: RunJob): Promise<Installed> {
  const found = installedIn(job);
  const digest = digestOf(found.image);
  if (found.commit || !digest) return found;
  const commit = (await google.tagsOf(digest))?.find((t) => COMMIT.test(t)) ?? null;
  return { ...found, commit, fingerprint: commit && UNKNOWN };
}
export const status = async (context: DeployContext): Promise<Installed> => readInstalled(context, await currentJob(context));

/** Puts one release in the worker job, then in the archive job if there is one. */
async function install(context: DeployContext, job: RunJob, release: Release, extra: { previous: Release | null; held: string | null }, kind: 'deploy' | 'rollback'): Promise<void> {
  const { google, store, log } = context;
  const ready = await google.updateJob(withImage(job, release, extra));
  const now = installedIn(ready);
  if (now.image !== release.image || now.commit !== release.commit) throw new Error(`after the update job ${google.cloud.job} holds ${now.image} (${now.commit}): not what was installed`);
  log(`✔ job ${google.cloud.job}: ${release.image} (commit ${release.commit})`);
  // The archive follows. It never touches a video: a problem here is reported, not a reason to undo the worker.
  const problems: string[] = [];
  const archive = await google.job(google.cloud.archiveJob, { mayBeHidden: true });
  if (archive?.labels?.[LABEL.manager] === 'social-engine-cloud')
    await google.updateJob(withImage(archive, release, { previous: null, held: null })).then(() => log(`✔ job ${google.cloud.archiveJob}: same image`), (err: Error) => problems.push(`${google.cloud.archiveJob}: ${err.message}`));
  await google.setTag(KEPT_TAGS.current, digestOf(release.image)!);
  if (extra.previous) await google.setTag(KEPT_TAGS.rollback, digestOf(extra.previous.image)!);
  if (store) {
    const at = (context.now?.() ?? new Date()).toISOString();
    const record = { contract: DEPLOY_CONTRACT, kind, at, ...release, digest: digestOf(release.image), previous: extra.previous, run: context.run ?? null, problems };
    await store.write(`deployments/${at.replace(/[:.]/g, '-')}-${release.commit.slice(0, 12)}.json`, `${JSON.stringify(record, null, 2)}\n`);
  }
  problems.forEach((p) => log(`⚠ ${p}`));
}

/** Installs an image already pushed. Decides again: the job may have changed while the image was being built. */
export async function release(context: DeployContext, next: Release, isAncestor: (older: string, newer: string) => boolean, force = false): Promise<Decision> {
  if (!next.image.startsWith(`${imagePath(context.google.cloud)}@`)) throw new Error(`${next.image} is not in the repository of this engine`);
  for (let turn = 1; ; turn++) {
    const job = await currentJob(context);
    const installed = await readInstalled(context, job);
    const decision = decide(next, installed, isAncestor, force);
    if (decision.action !== 'deploy') return decision;
    const { image, commit, fingerprint, previous } = installed;
    // An image installed by hand has no commit to go back to: the one before it, if any, stays.
    const back = image === next.image ? previous : digestOf(image) && commit && fingerprint ? { image, commit, fingerprint } : previous;
    try {
      await install(context, job, next, { previous: back, held: null }, 'deploy');
      return decision;
    } catch (err) {
      if (!(err instanceof ChangedError) || turn >= 3) throw err;
      context.log(`⚠ ${err.message}: looking again`);
    }
  }
}

/** Back to the image before, or to another digest. What was installed is not installed again until something changes. */
export async function rollback(context: DeployContext, to?: string): Promise<Release> {
  const job = await currentJob(context);
  const installed = await readInstalled(context, job);
  let target = installed.previous;
  if (to) {
    if (!/^sha256:[0-9a-f]{64}$/.test(to)) throw new Error('the image to go back to is given by digest: sha256:…');
    const tags = await context.google.tagsOf(to);
    if (!tags) throw new Error(`there is no image ${to} any more`);
    const commit = tags.find((t) => COMMIT.test(t));
    const fingerprint = tags.map((t) => /^fp-([0-9a-f]{40})$/.exec(t)?.[1]).find(Boolean);
    if (!commit || !fingerprint) throw new Error(`image ${to} does not say its commit and fingerprint in its tags`);
    target = { image: `${imagePath(context.google.cloud)}@${to}`, commit, fingerprint };
  }
  if (!target) throw new Error('no earlier image is known: give one with --to sha256:…');
  if (target.image === installed.image) throw new Error('this image is already the installed one');
  if (!(await context.google.tagsOf(digestOf(target.image)!))) throw new Error(`${target.image} was removed from the registry`);
  const { image, commit, fingerprint } = installed;
  await install(context, job, target, { previous: digestOf(image) && commit && fingerprint ? { image, commit, fingerprint } : null, held: fingerprint }, 'rollback');
  return target;
}

/** One dry run on Cloud Run: the image starts, its identity reaches the bucket, its data are the ones of the request. */
export async function probe({ google, log }: DeployContext, requestId: string, every = 10_000, turns = 36): Promise<void> {
  const job = (await google.job(google.cloud.job))!;
  const name = await google.start(job, { args: ['run', '--request', requestId] });
  log(`… dry run ${name}`);
  for (let turn = 0; turn < turns; turn++) {
    await google.http.pause(every);
    const found = await google.execution(google.cloud.job, name);
    if (!found?.completionTime) continue;
    if ((found.succeededCount ?? 0) < 1) throw new Error(`the dry run ${name} failed: read its logs`);
    return log(`✔ dry run ${name}`);
  }
  throw new Error(`the dry run ${name} has not ended after ${Math.round((every * turns) / 60_000)} minutes`);
}

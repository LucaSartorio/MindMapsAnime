import type { GoogleCloud } from './google';
import type { GcsStore } from './gcs';

/**
 * Asked before anything else in the two workflows: who are we for Google, and may we do what comes next? So a missing
 * permission is found, with its name, before an image is built or installed half way. It changes nothing: Google is asked
 * which permissions this identity has, and an upload is opened and cancelled without sending a byte.
 * The steps before (token of GitHub, STS, impersonation) are told apart by `googleIdentity` (http.ts).
 */
export type Task = 'deploy' | 'orchestrate';
const JOB: Record<Task, string[]> = {
  deploy: ['run.jobs.get', 'run.jobs.update', 'run.jobs.runWithOverrides'],
  orchestrate: ['run.jobs.get', 'run.jobs.runWithOverrides'],
};
/** The orchestrator starts the archive as it is: it must not be able to change its arguments. */
const ARCHIVE: Record<Task, string[]> = { deploy: ['run.jobs.get', 'run.jobs.update'], orchestrate: ['run.jobs.get', 'run.jobs.run'] };
const FOLDERS: Record<Task, string[]> = {
  deploy: ['deployments', 'requests'],
  orchestrate: ['requests', 'orchestration', 'handoff', 'archive', 'shadow/renders', 'benchmark/renders', 'production/renders'],
};

/** Without these only the copies on Drive and the deletion of old videos stop: said, but no reason to lose a video. */
const APART = ['archive', 'shadow/renders', 'benchmark/renders', 'production/renders'];

/** What is missing, one line each; empty = everything needed is there. An identity that is not accepted is an error at once. */
export async function checkAccess(google: GoogleCloud, store: Pick<GcsStore, 'canWrite' | 'list'>, task: Task, log: (line: string) => void): Promise<string[]> {
  const { project, region, repository, job: worker, archiveJob } = google.cloud;
  const missing: string[] = [];
  await google.http.identify();
  log('✔ identity: accepted by Google');

  const need = async (what: string, resource: string, permissions: string[], apart = false) => {
    const { granted, why } = await google.granted(resource, permissions);
    // Google did not answer the question: the real call will tell. Only a certain "no" stops here.
    if (!granted) return log(`⚠ ${what}: can't be checked in advance (${why})`);
    const not = permissions.filter((p) => !granted.includes(p));
    if (!not.length) log(`✔ ${what}`);
    else if (apart) log(`⚠ ${what}: ${not.join(', ')} missing`);
    else missing.push(`${what}: ${not.join(', ')}`);
  };
  const jobUrl = (name: string) => `https://run.googleapis.com/v2/projects/${project}/locations/${region}/jobs/${name}`;
  const actAs = async (name: string, account: unknown, apart = false) => {
    if (task === 'deploy' && typeof account === 'string') await need(`act as ${account} (identity of job ${name})`, `https://iam.googleapis.com/v1/projects/${project}/serviceAccounts/${account}`, ['iam.serviceAccounts.actAs'], apart);
  };

  await need(`job ${worker}`, jobUrl(worker), JOB[task]);
  if (!missing.length) {
    const job = await google.job(worker);
    if (!job) missing.push(`job ${worker} is not in ${project}, ${region}: run infra/setup.sh`);
    await actAs(worker, job?.template.template.serviceAccount);
  }
  const archive = await google.job(archiveJob, { mayBeHidden: true });
  if (!archive) log(`· job ${archiveJob}: not there yet, or no role on it. Needed only to copy to Drive`);
  else {
    await need(`job ${archiveJob}`, jobUrl(archiveJob), ARCHIVE[task], true);
    await actAs(archiveJob, archive.template.template.serviceAccount, true);
  }
  if (task === 'deploy') await need(`push to the registry ${repository}`, `https://artifactregistry.googleapis.com/v1/projects/${project}/locations/${region}/repositories/${repository}`, ['artifactregistry.repositories.uploadArtifacts']);
  for (const folder of FOLDERS[task]) {
    const no = await store.canWrite(folder);
    if (no && APART.includes(folder)) log(`⚠ write in ${folder}/ of the bucket: ${no}`);
    else if (no) missing.push(`write in ${folder}/ of the bucket: ${no}`);
    else log(`✔ write in ${folder}/`);
  }
  if (task === 'orchestrate') await store.list('orchestration/').then(() => log('✔ read the bucket'), (err: Error) => missing.push(`read the bucket: ${err.message}`));
  return missing;
}

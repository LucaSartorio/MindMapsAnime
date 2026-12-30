import { ATTEMPTS, GoogleHttp, googleIdentity, type HttpOptions } from './http';
import { StoreError } from './store';

/** Names of the installation in Google Cloud. The project has no default on purpose. Same names as infra/settings.sh. */
export type Cloud = { project: string; region: string; repository: string; image: string; job: string; archiveJob: string };
export function cloudFromEnv(env: NodeJS.ProcessEnv = process.env): Cloud {
  const name = (key: string, fallback?: string): string => {
    const value = env[key] || fallback;
    if (!value) throw new Error(`${key} is needed`);
    if (!/^[a-z][a-z0-9-]{1,62}$/.test(value)) throw new Error(`${key}: "${value}" is not a valid name`);
    return value;
  };
  return {
    project: name('PROJECT'),
    region: name('REGION', 'europe-west1'),
    repository: name('REPOSITORY', 'media-engine'),
    image: name('IMAGE_NAME', 'social-media-worker'),
    job: name('JOB', 'social-media'),
    archiveJob: name('ARCHIVE_JOB', 'social-archive'),
  };
}
export const imagePath = (c: Cloud): string => `${c.region}-docker.pkg.dev/${c.project}/${c.repository}/${c.image}`;

export type RunJob = {
  name: string;
  etag: string;
  labels?: Record<string, string>;
  annotations?: Record<string, string>;
  reconciling?: boolean;
  terminalCondition?: { state?: string; message?: string };
  template: { template: { containers: { image: string; args?: string[] }[]; [key: string]: unknown }; [key: string]: unknown };
  [key: string]: unknown;
};
export type Execution = { name: string; startTime?: string; completionTime?: string; succeededCount?: number; failedCount?: number; runningCount?: number };
/** Somebody changed the job between our reading and our writing. */
export class ChangedError extends Error {}

export type GoogleOptions = Partial<Pick<HttpOptions, 'fetch' | 'pause' | 'log'>> & { authorize?: HttpOptions['authorize'] };
const last = (name: string): string => name.split('/').at(-1)!;

/** The few calls to Cloud Run and Artifact Registry this engine needs. */
export class GoogleCloud {
  readonly http: GoogleHttp;
  constructor(readonly cloud: Cloud, options: GoogleOptions = {}) {
    this.http = new GoogleHttp({ authorize: () => googleIdentity('https://www.googleapis.com/auth/cloud-platform'), ...options });
  }
  private jobUrl(job: string): string {
    return `https://run.googleapis.com/v2/projects/${this.cloud.project}/locations/${this.cloud.region}/jobs/${job}`;
  }

  /** `mayBeHidden`: a job that does not exist yet answers 403, not 404, to an identity with roles on single jobs only. */
  async job(name: string, { mayBeHidden = false } = {}): Promise<RunJob | null> {
    const { res } = await this.http.call(`read job ${name}`, this.jobUrl(name), {}, { accept: mayBeHidden ? [403, 404] : [404] });
    return res.status === 404 || res.status === 403 ? null : ((await res.json()) as RunJob);
  }

  /** Content of a secret, newest version. It is returned and never logged. */
  async secret(name: string): Promise<string> {
    const { res } = await this.http.call(`read secret ${name}`, `https://secretmanager.googleapis.com/v1/projects/${this.cloud.project}/secrets/${name}/versions/latest:access`);
    return Buffer.from(((await res.json()) as { payload: { data: string } }).payload.data, 'base64').toString('utf8');
  }

  /** Which of these permissions this identity has on a resource. Everybody may ask. `granted` null = no clear answer. */
  async granted(resource: string, permissions: string[]): Promise<{ granted: string[] | null; why: string }> {
    try {
      const { res } = await this.http.call('ask for permissions', `${resource}:testIamPermissions`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ permissions }) });
      return { granted: ((await res.json()) as { permissions?: string[] }).permissions ?? [], why: '' };
    } catch (err) {
      return { granted: null, why: (err as Error).message };
    }
  }

  /** Replaces the job if it still is the one that was read (`etag`), then waits until Cloud Run has taken it. */
  async updateJob(job: RunJob): Promise<RunJob> {
    const name = last(job.name);
    const image = job.template.template.containers[0].image;
    const { res, attempt } = await this.http.call(`update job ${name}`, this.jobUrl(name), { method: 'PATCH', headers: { 'content-type': 'application/json' }, body: JSON.stringify(job) }, { accept: [409, 412] });
    if (!res.ok) {
      // After a lost answer the refusal may be caused by our own first request.
      const now = attempt > 1 ? await this.job(name) : null;
      if (now?.template.template.containers[0].image !== image) throw new ChangedError(`job ${name} was changed by somebody else in the meantime`);
    }
    for (let turn = 0; turn < 30; turn++) {
      const now = await this.job(name);
      if (now && !now.reconciling) {
        if (now.terminalCondition?.state === 'CONDITION_FAILED') throw new Error(`job ${name} is not ready: ${now.terminalCondition.message}`);
        return now;
      }
      await this.http.pause(4000);
    }
    throw new StoreError(`job ${name} is not ready after two minutes`, true);
  }

  /**
   * Starts an execution, only of the version of the job that was read. Asked ONCE: after a lost answer nobody knows
   * whether it started, and asking again could start two. Without `override` the job runs as it is configured. `env` is
   * for this execution only, on top of the variables of the job, which stay as they are.
   */
  async start(job: RunJob, override?: { args: string[]; env?: Record<string, string> }): Promise<string> {
    const name = last(job.name);
    const container = override && { args: override.args, ...(override.env && { env: Object.entries(override.env).map(([key, value]) => ({ name: key, value })) }) };
    const { res } = await this.http.call(`start job ${name}`, `${this.jobUrl(name)}:run`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ etag: job.etag, ...(container && { overrides: { containerOverrides: [container] } }) }) }, { accept: [409, 412], attempts: 1 });
    if (!res.ok) throw new ChangedError(`job ${name} was changed in the meantime: nothing was started`);
    const { metadata } = (await res.json()) as { metadata?: { name?: string } };
    return last(metadata?.name ?? 'unknown');
  }

  async execution(job: string, name: string): Promise<Execution | null> {
    const { res } = await this.http.call(`read execution ${name}`, `${this.jobUrl(job)}/executions/${name}`, {}, { accept: [404] });
    return res.status === 404 ? null : ((await res.json()) as Execution);
  }

  // --- images ---------------------------------------------------------------------
  private repository(): string {
    const { project, region, repository } = this.cloud;
    return `projects/${project}/locations/${region}/repositories/${repository}`;
  }
  private package(): string {
    return `${this.repository()}/packages/${this.cloud.image}`;
  }

  /** Digest a tag points to. */
  async digestOf(tag: string): Promise<string | null> {
    const { res } = await this.http.call(`read tag ${tag}`, `https://artifactregistry.googleapis.com/v1/${this.package()}/tags/${tag}`, {}, { accept: [404] });
    return res.status === 404 ? null : last(((await res.json()) as { version: string }).version);
  }
  async tagsOf(digest: string): Promise<string[] | null> {
    const { res } = await this.http.call(`read image ${digest}`, `https://artifactregistry.googleapis.com/v1/${this.repository()}/dockerImages/${this.cloud.image}@${digest}`, {}, { accept: [404] });
    return res.status === 404 ? null : (((await res.json()) as { tags?: string[] }).tags ?? []);
  }
  async setTag(tag: string, digest: string): Promise<void> {
    const name = `${this.package()}/tags/${tag}`;
    const body = JSON.stringify({ name, version: `${this.package()}/versions/${digest}` });
    const headers = { 'content-type': 'application/json' };
    const { res } = await this.http.call(`move tag ${tag}`, `https://artifactregistry.googleapis.com/v1/${name}?updateMask=version`, { method: 'PATCH', headers, body }, { accept: [404] });
    if (res.status === 404) await this.http.call(`create tag ${tag}`, `https://artifactregistry.googleapis.com/v1/${this.package()}/tags?tagId=${tag}`, { method: 'POST', headers, body }, { accept: [409], attempts: ATTEMPTS });
  }
}

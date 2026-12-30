import type { E2eRequest } from './config';

/**
 * Google accepts one workflow only: `social-cloud-orchestrate.yml` on `main` (infra/setup-automation.sh). So the workflow
 * people start asks GitHub to run that one, with a test instead of a tick, and waits for it. This side has no identity at
 * Google and no permission but `actions: write` on this repository.
 */
export const RUNNER = 'social-cloud-orchestrate.yml';
export type LaunchOptions = { repository: string; token: string; log: (line: string) => void; fetch?: typeof fetch; api?: string; now?: () => number; pause?: (ms: number) => Promise<void>; findMs?: number; waitMs?: number };
export type Launched = { id: number; url: string; conclusion: string };
type Run = { id: number; html_url: string; display_title: string; status: string; conclusion: string | null; event: string };

/** Title of the run, written by `run-name` in the workflow: the only way to know which run is ours. */
export const titleOf = (run: string): string => `E2E test ${run}`;

export async function launch(request: E2eRequest, { repository, token, log, fetch: ask = fetch, api = 'https://api.github.com', now = Date.now, pause = (ms) => new Promise((r) => setTimeout(r, ms)), findMs = 3 * 60_000, waitMs = 125 * 60_000 }: LaunchOptions): Promise<Launched> {
  if (!/^[\w.-]+\/[\w.-]+$/.test(repository)) throw new Error('GITHUB_REPOSITORY is not a repository');
  const base = `${api}/repos/${repository}/actions`;
  const call = async (what: string, url: string, init: RequestInit = {}): Promise<Response> => {
    const res = await ask(url, { ...init, headers: { accept: 'application/vnd.github+json', authorization: `Bearer ${token}`, ...(init.body ? { 'content-type': 'application/json' } : {}) }, signal: AbortSignal.timeout(20_000) });
    if (!res.ok) throw Object.assign(new Error(`${what}: GitHub risponde ${res.status}`), { status: res.status });
    return res;
  };
  // Asked once: after a lost answer the run may exist, and it is looked for all the same.
  await call('avvio del test', `${base}/workflows/${RUNNER}/dispatches`, {
    method: 'POST',
    body: JSON.stringify({ ref: 'main', inputs: { e2e: request.run, e2e_scenario: request.scenario, e2e_content_type: request.contentType, e2e_render_id: request.renderId ?? '', e2e_archive: String(request.archive) } }),
  }).catch((err: Error & { status?: number }) => {
    if (err.status) throw err;
    log(`⚠ avvio del test: ${err.message}, cerco l’esecuzione`);
  });

  /** A look that fails is not the end: the test goes on without us. */
  const look = async <T>(what: string, url: string): Promise<T | null> => {
    try {
      return (await (await call(what, url)).json()) as T;
    } catch (err) {
      const { status = 500 } = err as { status?: number };
      if (status >= 400 && status < 500 && status !== 429 && status !== 403) throw err;
      log(`⚠ ${(err as Error).message}, riprovo`);
      return null;
    }
  };
  let found: Run | undefined;
  for (const from = now(); !found; ) {
    if (now() - from > findMs) throw new Error(`il test non risulta avviato: controlla le esecuzioni di ${RUNNER} prima di riprovare`);
    await pause(5000);
    const list = await look<{ workflow_runs: Run[] }>('ricerca del test', `${base}/workflows/${RUNNER}/runs?event=workflow_dispatch&branch=main&per_page=30`);
    found = list?.workflow_runs.find((r) => r.display_title === titleOf(request.run));
  }
  log(`test in corso: ${found.html_url}`);
  let status = '';
  for (const from = now(); found.status !== 'completed'; ) {
    if (now() - from > waitMs) throw new Error(`il test è ancora in corso: seguilo su ${found.html_url}`);
    await pause(20_000);
    const seen: Run | null = await look<Run>('stato del test', `${base}/runs/${found.id}`);
    if (seen) found = seen;
    if (found.status !== status) log(`stato: ${(status = found.status)}`);
  }
  return { id: found.id, url: found.html_url, conclusion: found.conclusion ?? 'unknown' };
}

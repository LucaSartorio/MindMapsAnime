/** Last finished run on `main` of the workflows this engine lives on. Read only: `actions: read` of the token of the run. */
export type WorkflowRun = { workflow: string; conclusion: string; at: string; url: string };
/** Not the orchestrator itself: the monitor runs inside it, and its own notices are failed runs. */
export const WATCHED = ['social-cloud-deploy.yml', 'social-render.yml', 'social-publication-state.yml'] as const;

export async function lastRuns({ repository, token, fetch: get = fetch, api = 'https://api.github.com' }: { repository: string; token: string; fetch?: typeof fetch; api?: string }): Promise<WorkflowRun[]> {
  if (!/^[\w.-]+\/[\w.-]+$/.test(repository)) throw new Error('GITHUB_REPOSITORY is not a repository');
  const runs = await Promise.all(WATCHED.map(async (workflow): Promise<WorkflowRun[]> => {
    const res = await get(`${api}/repos/${repository}/actions/workflows/${workflow}/runs?branch=main&status=completed&per_page=10`, { headers: { accept: 'application/vnd.github+json', authorization: `Bearer ${token}` }, signal: AbortSignal.timeout(20_000) });
    if (!res.ok) throw new Error(`${workflow}: GitHub answers ${res.status}`);
    const { workflow_runs: list } = (await res.json()) as { workflow_runs: { conclusion: string | null; updated_at: string; html_url: string }[] };
    // Skipped and cancelled runs say nothing: a newer one took their place.
    const last = list.find((r) => ['success', 'failure', 'timed_out', 'startup_failure'].includes(r.conclusion ?? ''));
    return last ? [{ workflow, conclusion: last.conclusion!, at: last.updated_at, url: last.html_url }] : [];
  }));
  return runs.flat();
}

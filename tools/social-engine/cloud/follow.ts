import { OtherImageError, REPOSITORY } from './orchestrate';

/**
 * A run that finds something at work in Google Cloud stays and looks again, instead of leaving the next step to a run GitHub
 * may start hours later. The same while the workflows of the repository are writing the state of what an agent has just
 * merged (`REPOSITORY`): their commits start nothing, on purpose. It ends as soon as only an agent or a person has something
 * to do, because waiting for them would hold up the run that their work starts.
 */
export const FOLLOW = { minutes: 30, pauseMs: 45_000, /** Longer than this the workflow has failed, or is not on. */ repositoryMinutes: 15 } as const;
export type FollowOptions = {
  /** One look at everything. Null = it broke, and it is already written down. */
  look: (n: number) => Promise<{ busy: string[] } | null>;
  /** The state of the repository of this moment, before every look. */
  refresh: () => void | Promise<void>;
  log: (line: string) => void;
  now?: () => number;
  pause?: (ms: number) => Promise<void>;
};
export async function follow({ look, refresh, log, now = Date.now, pause = (ms) => new Promise((r) => setTimeout(r, ms)) }: FollowOptions): Promise<'done' | 'broken' | 'time' | 'other-image'> {
  const start = now();
  for (let n = 0; ; n++) {
    if (n) await pause(FOLLOW.pauseMs);
    // Also before the first one: this run may have waited for another to end, and its checkout is of when it was asked for.
    await refresh();
    try {
      const seen = await look(n);
      if (!seen?.busy.length) return seen ? 'done' : 'broken';
      const limit = seen.busy.every((b) => b === REPOSITORY) ? FOLLOW.repositoryMinutes : FOLLOW.minutes;
      if (now() - start >= limit * 60_000) return 'time';
      log(`at work: ${seen.busy.join(', ')}. Looking again in ${FOLLOW.pauseMs / 1000} seconds`);
    } catch (err) {
      if (!n || !(err instanceof OtherImageError)) throw err;
      log('another image was installed in the meantime: the next run goes on from here');
      return 'other-image';
    }
  }
}

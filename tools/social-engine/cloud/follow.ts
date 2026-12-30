import { OtherImageError } from './orchestrate';

/**
 * A run that finds something at work in Google Cloud stays and looks again, instead of leaving the next step to a run GitHub
 * may start hours later. It ends as soon as only others have something to do (an agent, a person, a workflow), because
 * waiting for them would hold up the run that their work starts.
 */
export const FOLLOW = { minutes: 30, pauseMs: 45_000 } as const;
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
  const until = now() + FOLLOW.minutes * 60_000;
  for (let n = 0; ; n++) {
    if (n) await pause(FOLLOW.pauseMs);
    // Also before the first one: this run may have waited for another to end, and its checkout is of when it was asked for.
    await refresh();
    try {
      const seen = await look(n);
      if (!seen?.busy.length) return seen ? 'done' : 'broken';
      if (now() >= until) return 'time';
      log(`at work: ${seen.busy.join(', ')}. Looking again in ${FOLLOW.pauseMs / 1000} seconds`);
    } catch (err) {
      if (!n || !(err instanceof OtherImageError)) throw err;
      log('another image was installed in the meantime: the run it starts goes on from here');
      return 'other-image';
    }
  }
}

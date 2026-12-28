import { BlockedError, STAGES, type Stage } from '../media/pipeline';
import type { Lane } from './config';
import { TemporaryError } from './errors';

/**
 * Faults made on purpose, to see that Cloud Run really starts again and that the next attempt finds the saved work.
 * Off unless SOCIAL_CLOUD_FAULT is given to one execution, only in the test lanes, and never for a request of the
 * orchestrator, even if the variable were left in the job by mistake: there it is ignored, with a warning. It fails after a stage is saved and never touches a file, a setting or a check of the video.
 *
 *   SOCIAL_CLOUD_FAULT=error@render      temporary error after the render is saved, first attempt only
 *   SOCIAL_CLOUD_FAULT=crash@voice#2     killed without a word after the voice, first two attempts
 *   SOCIAL_CLOUD_FAULT=permanent@render  an error that must not be tried again
 */
const LANES_WITH_FAULTS: readonly Lane[] = ['shadow', 'benchmark'];
const KINDS = ['error', 'crash', 'permanent'] as const;
const POINTS = ['render', ...STAGES] as const;
export type Fault = { text: string; after: (point: string) => void };

export class FaultError extends TemporaryError {}

/** Requests written for a slot of the day (`orchestrate.ts`) start with this in `correlationId`. */
export const SLOT_REQUEST = 'slot-';

export function faultFor({ lane, correlationId }: { lane: string; correlationId: string }, attempt: number, env: NodeJS.ProcessEnv, kill: () => void = () => process.kill(process.pid, 'SIGKILL')): { fault: Fault | null; warning: string | null } {
  const text = env.SOCIAL_CLOUD_FAULT;
  if (!text) return { fault: null, warning: null };
  if (!(LANES_WITH_FAULTS as readonly string[]).includes(lane)) return { fault: null, warning: `SOCIAL_CLOUD_FAULT is ignored: faults do not exist in lane "${lane}"` };
  if (correlationId.startsWith(SLOT_REQUEST)) return { fault: null, warning: 'SOCIAL_CLOUD_FAULT is ignored: this is a video of the day, faults are only for requests sent by hand' };
  const [, kind, point, times] = /^(\w+)@(\w+)(?:#([1-9]))?$/.exec(text) ?? [];
  if (!KINDS.includes(kind as (typeof KINDS)[number]) || !POINTS.includes(point as Stage)) return { fault: null, warning: `SOCIAL_CLOUD_FAULT "${text}" is ignored: it must be ${KINDS.join('|')}@${POINTS.join('|')}[#attempts]` };
  if (attempt >= Number(times ?? 1)) return { fault: null, warning: null };
  return {
    warning: `test fault armed: ${text}`,
    fault: {
      text,
      after: (done) => {
        if (done !== point) return;
        if (kind === 'crash') return kill();
        if (kind === 'permanent') throw new BlockedError('test-fault', `test fault after ${point}`);
        throw new FaultError(`test fault after ${point}: the work so far is saved`);
      },
    },
  };
}

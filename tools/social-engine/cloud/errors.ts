import { ProcessError } from '../media/process';
import { SourceError } from '../media/source';
import { BlockedError } from '../media/pipeline';
import { StoreError } from './store';

/**
 * Which failures are worth another attempt. `temporary`: something around the work (storage, network, a busy render, a
 * full disk). `permanent`: the same request in the same image can only end the same way. `unknown`: tried again,
 * because a browser or a machine can stumble, but not for ever: after `LIMITS.sameError` equal ones it counts as permanent.
 */
export type ErrorClass = 'temporary' | 'unknown' | 'permanent';
export class TemporaryError extends Error {}

const SYSTEM = new Set(['ENOSPC', 'EMFILE', 'ENFILE', 'EAGAIN', 'ECONNRESET', 'ECONNREFUSED', 'ETIMEDOUT', 'EAI_AGAIN', 'ENOTFOUND', 'EPIPE']);

export function classify(err: unknown): ErrorClass {
  if (err instanceof SourceError || err instanceof BlockedError) return 'permanent';
  if (err instanceof TemporaryError) return 'temporary';
  // Refused by Google (a missing role): asking again at once does not help, a person may be fixing it.
  if (err instanceof StoreError) return err.temporary ? 'temporary' : 'unknown';
  if (err instanceof ProcessError) return 'unknown';
  return SYSTEM.has(String((err as NodeJS.ErrnoException)?.code)) ? 'temporary' : 'unknown';
}

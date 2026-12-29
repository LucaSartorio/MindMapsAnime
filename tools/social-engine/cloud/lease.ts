import { LIMITS } from './config';
import { TemporaryError } from './errors';
import { ABSENT, PreconditionError, type ObjectStore } from './store';

/**
 * One worker at a time per render, across machines: an object written only if nobody else has (conditional write of the
 * store), renewed while the work goes on. A dead owner is replaced when its time is over; another attempt of the same
 * execution replaces it at once, because Cloud Run starts it only after the previous one has ended.
 */
export class LeaseError extends TemporaryError {
  constructor(message: string, readonly holder: { expiresAt: number; generation: string } | null = null) {
    super(message);
  }
}
type Owner = { owner: string; attempt: number; expiresAt: string };
type Clock = { now: () => number; every: (ms: number, run: () => void) => () => void };
const CLOCK: Clock = {
  now: Date.now,
  every: (ms, run) => {
    const timer = setInterval(run, ms);
    timer.unref();
    return () => clearInterval(timer);
  },
};

export class Lease {
  private lost: Error | null = null;
  private stopTimer = () => {};
  private pending: Promise<void> = Promise.resolve();
  private constructor(private readonly store: ObjectStore, private readonly name: string, private readonly me: Pick<Owner, 'owner' | 'attempt'>, private generation: string, private expiresAt: number, private readonly clock: Clock) {}

  static async acquire(store: ObjectStore, name: string, me: Pick<Owner, 'owner' | 'attempt'>, clock: Clock = CLOCK): Promise<Lease> {
    const current = await store.read(name);
    let expected = ABSENT;
    if (current) {
      let held: Partial<Owner> = {};
      try {
        held = JSON.parse(current.text) as Owner;
      } catch {
        /* unreadable: nobody's */
      }
      const previousAttempt = held.owner === me.owner && (held.attempt ?? 0) < me.attempt;
      if (!previousAttempt && Date.parse(held.expiresAt ?? '') > clock.now()) throw new LeaseError(`${held.owner} is working on this render (until ${held.expiresAt} unless renewed)`, { expiresAt: Date.parse(held.expiresAt!), generation: current.generation });
      expected = current.generation;
    }
    try {
      const until = clock.now() + LIMITS.leaseMs;
      const lease = new Lease(store, name, me, await store.write(name, Lease.text(me, until), expected), until, clock);
      lease.stopTimer = clock.every(LIMITS.leaseRenewMs, () => void (lease.pending = lease.renew()));
      return lease;
    } catch (err) {
      if (err instanceof PreconditionError) throw new LeaseError('another worker has just started on this render');
      throw err;
    }
  }

  /**
   * Like `acquire`, but a lock without signs of life is waited for: a killed worker leaves one for up to 5 minutes, while
   * the attempts of Cloud Run would all be over in seconds. An owner that renews is alive: then the error comes at once.
   */
  static async acquireOrWait(store: ObjectStore, name: string, me: Pick<Owner, 'owner' | 'attempt'>, pause: (ms: number) => Promise<void>, log: (line: string) => void, clock: Clock = CLOCK): Promise<Lease> {
    const turns = Math.ceil(LIMITS.leaseMs / LIMITS.leaseRenewMs) + 1;
    let seen: string | null = null;
    for (let turn = 0; ; turn++) {
      try {
        return await Lease.acquire(store, name, me, clock);
      } catch (err) {
        if (!(err instanceof LeaseError) || !err.holder || turn >= turns || (seen && seen !== err.holder.generation)) throw err;
        if (!seen) log(`${err.message}: waiting to see whether it is alive`);
        seen = err.holder.generation;
        // A little more than the time between two renewals, or just until the lock expires.
        await pause(Math.min(LIMITS.leaseRenewMs + 10_000, Math.max(1000, err.holder.expiresAt - clock.now() + 1000)));
      }
    }
  }
  private static text(me: Pick<Owner, 'owner' | 'attempt'>, until: number): string {
    return JSON.stringify({ ...me, expiresAt: new Date(until).toISOString() });
  }

  private async renew(): Promise<void> {
    if (this.lost) return;
    const until = this.clock.now() + LIMITS.leaseMs;
    try {
      this.generation = await this.store.write(this.name, Lease.text(this.me, until), this.generation);
      this.expiresAt = until;
    } catch (err) {
      // Taken by another worker: this one must not write any more. A temporary failure is tried again at the next turn.
      if (err instanceof PreconditionError) this.lost = new LeaseError('the lock was taken by another worker');
    }
  }

  /** Call before writing anything shared. */
  assertHeld(): void {
    if (this.lost) throw this.lost;
    // Renewals that never arrive: after this time another worker may have taken the render.
    if (this.clock.now() >= this.expiresAt) throw new LeaseError('the lock expired: it could not be renewed in time');
  }

  async release(): Promise<void> {
    this.stopTimer();
    await this.pending;
    if (!this.lost) await this.store.remove(this.name, this.generation).catch(() => undefined);
  }
}

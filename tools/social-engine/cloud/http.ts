import { StoreError } from './store';

/**
 * Calls to Google's APIs (Cloud Storage, Cloud Run, Drive), the same way for all: who we are is the business of Google's
 * own library, a temporary failure is repeated with growing pauses, everything else is an error at once. Each request
 * has its own time limit, and one operation never makes more requests than `attempts`.
 */
export type Authorize = () => Promise<Record<string, string>>;
export type HttpOptions = {
  /** Headers that prove who we are; null = none (emulator). */
  authorize: (() => Promise<Authorize>) | null;
  fetch?: typeof fetch;
  pause?: (ms: number) => Promise<void>;
  log?: (line: string) => void;
};
export type CallOptions = { accept?: number[]; timeoutMs?: number; attempts?: number };

export const ATTEMPTS = 6;
/** Longest wait for the answer to a small request, and for one block of a file. */
export const TIMEOUT = { small: 60_000, block: 300_000, idle: 60_000 } as const;
export const temporary = (status: number): boolean => status === 408 || status === 429 || status >= 500;
export const backoff = (attempt: number): number => Math.min(30_000, 500 * 2 ** attempt) * (0.5 + Math.random() / 2);
export const reason = (err: unknown): string => {
  const cause = (err as Error).cause;
  return cause ? String((cause as Error).message || cause) : (err as Error).message;
};

/**
 * The steps between a job on GitHub and a service account of Google, recognised by the request that failed. `hint` = where
 * to look. A refusal of the LAST one, the name of the project, once passed for a refusal of the identity.
 */
const STEPS: { step: string; url: RegExp; hint: string }[] = [
  { step: 'GitHub token (OIDC)', url: /[?&]audience=/, hint: 'the job needs "permissions: id-token: write"' },
  { step: 'STS (Workload Identity Federation)', url: /\/v1\/token$/, hint: 'the provider does not accept this token: its state, audience, and condition on repository and branch' },
  { step: 'impersonation of the service account', url: /:generateAccessToken$/, hint: 'roles/iam.workloadIdentityUser on the service account, for the attribute.task of this workflow' },
  { step: 'name of the project (Cloud Resource Manager)', url: /\/v1\/projects\/\d+$/, hint: 'the identity was accepted; this question is only asked when PROJECT and GOOGLE_CLOUD_PROJECT are not set' },
];
/** Only the text of the answer, without what could be a credential. The error itself also holds the request, with its headers. */
const clean = (text: string) => text.replace(/\s+/g, ' ').replace(/(https?:\/\/[^\s?]+)\?\S*/g, '$1').replace(/\b(Bearer\s+\S+|ya29\.\S+|eyJ[\w-]+\.\S+)/g, '***').slice(0, 300);
export function identityError(err: unknown): StoreError {
  const { message = String(err), config, status, response } = err as { message?: string; config?: { url?: unknown }; status?: number; response?: { status?: number } };
  const found = STEPS.find(({ url }) => url.test(String(config?.url ?? '')));
  const code = response?.status ?? status;
  if (found) return new StoreError(`Google identity, step "${found.step}"${code ? `, ${code}` : ''}: ${clean(message)}. Look at: ${found.hint}`);
  return new StoreError(`no Google identity: run on Google Cloud, or after "gcloud auth application-default login" (${clean(message)})`);
}

/**
 * The identity of the machine or of the person logged in. No key file, no credential passes through this code.
 *
 * The project is given to the library when it is known. Otherwise, for an identity that comes from outside Google, the
 * library asks Cloud Resource Manager for its name before giving any token, and fails with "The caller does not have
 * permission" if the account has no role in the whole project. Ours have none, on purpose.
 */
export async function googleIdentity(scope: string, env: NodeJS.ProcessEnv = process.env): Promise<Authorize> {
  const { GoogleAuth } = await import('google-auth-library');
  const auth = new GoogleAuth({ scopes: [scope], projectId: env.GOOGLE_CLOUD_PROJECT || env.PROJECT || undefined });
  return async () => {
    try {
      return Object.fromEntries(await auth.getRequestHeaders());
    } catch (err) {
      throw identityError(err);
    }
  };
}

export class GoogleHttp {
  private identity: Authorize | null = null;
  private readonly fetch: typeof fetch;
  readonly pause: (ms: number) => Promise<void>;
  readonly log: (line: string) => void;

  constructor(private readonly options: HttpOptions) {
    this.fetch = options.fetch ?? fetch;
    this.pause = options.pause ?? ((ms) => new Promise((r) => setTimeout(r, ms)));
    this.log = options.log ?? (() => undefined);
  }

  private async authorization(fresh: boolean): Promise<Record<string, string>> {
    if (!this.options.authorize) return {};
    if (fresh || !this.identity) this.identity = await this.options.authorize();
    return this.identity();
  }

  /** Asks for the identity now, to know at once if it is refused. */
  async identify(): Promise<void> {
    await this.authorization(false);
  }

  /** One request without repetition, with the identity unless `anonymous` (addresses that carry their own permission). */
  async once(url: string, init: RequestInit & { headers?: Record<string, string> } = {}, { fresh = false, anonymous = false } = {}): Promise<Response> {
    const auth = anonymous ? {} : await this.authorization(fresh);
    return this.fetch(url, { ...init, headers: { ...init.headers, ...auth } });
  }

  /** One request, repeated while the failure is temporary. `accept` = statuses the caller handles. */
  async call(what: string, url: string, init: RequestInit & { headers?: Record<string, string> } = {}, { accept = [], timeoutMs = TIMEOUT.small, attempts = ATTEMPTS }: CallOptions = {}): Promise<{ res: Response; attempt: number }> {
    let why = '';
    let renewed = false;
    for (let attempt = 1; attempt <= attempts; attempt++) {
      try {
        const res = await this.once(url, { ...init, signal: AbortSignal.timeout(timeoutMs) }, { fresh: renewed });
        if (res.ok || accept.includes(res.status)) return { res, attempt };
        why = `${res.status} ${(await res.text()).replace(/\s+/g, ' ').slice(0, 200)}`;
        if (res.status === 401 && !renewed) {
          renewed = true;
          continue;
        }
        if (!temporary(res.status)) throw new StoreError(`${what}: ${why}`);
      } catch (err) {
        if (err instanceof StoreError) throw err;
        why = reason(err);
      }
      if (attempt < attempts) {
        this.log(`⚠ ${what}: ${why}; attempt ${attempt} of ${attempts}`);
        await this.pause(backoff(attempt));
      }
    }
    throw new StoreError(`${what}: no success after ${attempts} attempts (${why})`, true);
  }
}

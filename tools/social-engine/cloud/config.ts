/**
 * Choices of the cloud worker in one place (docs/SOCIAL_CLOUD.md). Nothing here touches the quality of a video:
 * resolution, encoding, voice and checks belong to the renderer and to `media/config.ts`.
 */
export const JOB_CONTRACT = 'cloud-job/1';
export const REPORT_CONTRACT = 'cloud-job-report/1';
export const RESULT_CONTRACT = 'cloud-result/1';

/** Media reports use SUCCESS; older handoffs used PASS. No other status proves validation. */
export const mediaValidationPassed = (status: unknown): boolean => status === 'SUCCESS' || status === 'PASS';

/** full = render + voice + subtitles + checks · render / media = the two halves · validate = checks again. */
export const MODES = ['full', 'render', 'media', 'validate'] as const;
export type JobMode = (typeof MODES)[number];

/**
 * Where results go. `shadow` and `benchmark` are for tests: nothing written there is published or publishable. Only the
 * orchestrator in mode "production", which the owner switches on (docs/SOCIAL_CLOUD_PUBLISHING.md), uses `production`.
 */
export const LANES = ['shadow', 'benchmark', 'production'] as const;
export type Lane = (typeof LANES)[number];

/** Notes and reports of the end-to-end tests (e2e/run.ts), apart from the slots of the orchestrator. */
export const E2E_FOLDER = 'orchestration/e2e/';
/** One empty note per execution started by a test: a failure made on purpose is not a trouble of production. */
export const testExecutionName = (execution: string): string => `${E2E_FOLDER}executions/${execution}.json`;

/** Allowed machine sizes. The request names one; the machine itself is set in the Cloud Run job. */
export const PROFILES = {
  'cpu2-mem2': { cpus: 2, memoryMiB: 2048, renders: false },
  'cpu2-mem4': { cpus: 2, memoryMiB: 4096, renders: true },
  'cpu4-mem8': { cpus: 4, memoryMiB: 8192, renders: true },
} as const;
export type Profile = keyof typeof PROFILES;
export const DEFAULT_PROFILE: Profile = 'cpu2-mem4';

export const LIMITS = {
  /** Largest request file. */
  requestBytes: 64 * 1024,
  /** Attempts of the same request in all, whatever the execution: the three of Cloud Run and two of a second one. */
  attempts: 5,
  /** The same unexplained error (or a death without a word) this many times in a row is not bad luck. */
  sameError: 3,
  /** Wait before attempt 2, 3, … after a failure that may pass: 10 s, 20 s, … at most a minute. Cloud Run itself does not wait. */
  retryPauseMs: 10_000,
  retryPauseMaxMs: 60_000,
  /** Runs started per lane and day (SOCIAL_CLOUD_MAX_RUNS_PER_DAY). Reaching it is an explicit error. */
  runsPerDay: 20,
  renderTimeoutMs: 25 * 60_000,
  /** Lock: how long it lasts without news from its owner, and how often the owner renews it. */
  leaseMs: 5 * 60_000,
  leaseRenewMs: 60_000,
} as const;

/** Same codes as the media engine. Only 1 and 143 are worth another attempt. */
export const EXIT = { ok: 0, error: 1, usage: 2, input: 3, blocked: 4, invalid: 5, interrupted: 143 } as const;
export type ExitCode = (typeof EXIT)[keyof typeof EXIT];
export const isPermanent = (code: number): boolean => code === EXIT.usage || code === EXIT.input || code === EXIT.blocked || code === EXIT.invalid;

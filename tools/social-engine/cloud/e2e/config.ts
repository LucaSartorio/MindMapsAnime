import { IMPLEMENTED_CONTENT_TYPES } from '../../growth/contentTypes';
import { parseRenderId } from '../../pipeline/ids';
import { TEST_RUN } from '../archive';
import { E2E_FOLDER } from '../config';

/**
 * End-to-end test of the whole social pipeline, started by hand (docs/SOCIAL_CLOUD_E2E.md). It uses the real selector, the
 * real worker, the real bucket and the real archive, in places of its own; publishing is simulated. Nothing it writes can
 * become a post, and nothing it does depends on the hour or on the daily automations.
 */
export const E2E_CONTRACT = 'social-e2e/1';

export type Scenario = {
  title: string;
  /** Fault given to that one execution (cloud/fault.ts). */
  fault?: string;
  /** Makes a video on Cloud Run. */
  video: boolean;
  /** Executions of the worker with the same request. */
  executions?: number;
  /** The worker is expected to give up. */
  blocked?: boolean;
};
export const SCENARIOS = {
  full: { title: 'Ciclo completo senza errori', video: true },
  retry: { title: 'Errore temporaneo dopo il render e nuovo tentativo automatico', fault: 'error@render', video: true },
  resume: { title: 'Interruzione dopo il render e ripresa dal checkpoint', fault: 'crash@render', video: true },
  'resume-voice': { title: 'Interruzione dopo la voce e ripresa dal checkpoint', fault: 'crash@voice', video: true },
  cache: { title: 'Stessa richiesta due volte: risultati riusati', video: true, executions: 2 },
  failure: { title: 'Errore permanente senza elaborazioni ripetute', fault: 'permanent@render', video: true, blocked: true },
  'archive-recovery': { title: 'Errore di archiviazione su Drive e recupero', video: false },
  publishing: { title: 'Solo preparazione e pubblicazione simulate: risposta persa, errori, duplicati', video: false },
} as const satisfies Record<string, Scenario>;
export type ScenarioName = keyof typeof SCENARIOS;
export const SCENARIO_NAMES = Object.keys(SCENARIOS) as ScenarioName[];
export const CONTENT_TYPES = ['auto', ...IMPLEMENTED_CONTENT_TYPES] as const;

export const E2E_LIMITS = {
  /** Share of the monthly allowance of the worker (ORCHESTRATOR_LIMITS) after which no test starts: the rest is for the videos of the day. */
  shareOfMonth: 0.75,
  /** One execution of the worker, retries included: the job itself allows 45 minutes per attempt. */
  workerMs: 50 * 60_000,
  archiveMs: 15 * 60_000,
  pollMs: 15_000,
  /** The videos of a test are deleted from the bucket after this many days, at the next test. */
  keepDays: 7,
} as const;

export type E2eRequest = { run: string; scenario: ScenarioName; contentType: string; renderId: string | null; archive: boolean };
/** Untrusted: it comes from a form. */
export function parseE2eRequest(raw: { run?: string; scenario?: string; contentType?: string; renderId?: string; archive?: boolean }): E2eRequest {
  const { run = '', scenario = 'full', contentType = 'auto', renderId = '', archive = true } = raw;
  const wrong: string[] = [];
  if (!TEST_RUN.test(run) || run.length > 60) wrong.push('run must be e2e-<name>, lowercase letters, digits and "-"');
  if (!SCENARIO_NAMES.includes(scenario as ScenarioName)) wrong.push(`scenario must be ${SCENARIO_NAMES.join(' | ')}`);
  if (!(CONTENT_TYPES as readonly string[]).includes(contentType)) wrong.push(`content type must be ${CONTENT_TYPES.join(' | ')}`);
  if (renderId) {
    try {
      if (parseRenderId(renderId).variant !== null) wrong.push('render id: variants are made by hand, never by the selector');
    } catch (err) {
      wrong.push((err as Error).message);
    }
  }
  if (scenario === 'archive-recovery' && !archive) wrong.push('archive-recovery needs archive_to_drive: without Drive it would try nothing');
  if (wrong.length) throw new Error(wrong.join('; '));
  return { run, scenario: scenario as ScenarioName, contentType, renderId: renderId || null, archive };
}

export const testFolder = (run: string): string => `${E2E_FOLDER}${run}/`;
export const noteName = (run: string): string => `${testFolder(run)}state.json`;
export const reportName = (run: string): string => `${testFolder(run)}report.json`;
/** What a test leaves behind, for whoever cleans up. */
export type TestNote = { contract: typeof E2E_CONTRACT; run: string; startedAt: string; scenario: ScenarioName; renderId: string; requestId: string; results: string };

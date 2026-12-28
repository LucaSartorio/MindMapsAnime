/**
 * Events of the worker: one JSON object per line with the fields Cloud Logging indexes (`severity`, `message`), or
 * readable text without SOCIAL_LOG_FORMAT=json. Only names, numbers and hashes go in: no token, no request body.
 */
export type Severity = 'INFO' | 'WARNING' | 'ERROR';
export type Fields = Record<string, string | number | boolean | null | undefined>;
export type Log = (severity: Severity, message: string, fields?: Fields) => void;

export function createLog(context: () => Fields, env: NodeJS.ProcessEnv = process.env, write: (line: string) => void = (l) => void process.stdout.write(`${l}\n`)): Log {
  const json = env.SOCIAL_LOG_FORMAT === 'json';
  return (severity, message, fields = {}) => {
    const text = message.trim();
    if (!text) return;
    if (json) return write(JSON.stringify({ severity, component: 'social-cloud', message: text, ...context(), ...fields }));
    const extra = Object.entries(fields).filter(([, v]) => v !== undefined && v !== null).map(([k, v]) => `${k}=${v}`).join(' ');
    write(`${severity === 'INFO' ? ' ' : severity === 'WARNING' ? '⚠' : '✖'} ${text}${extra ? `  (${extra})` : ''}`);
  };
}
/** Severity of a line written by the engine for people. */
export const severityOf = (line: string): Severity => (line.trim().startsWith('✖') ? 'ERROR' : line.trim().startsWith('⚠') ? 'WARNING' : 'INFO');

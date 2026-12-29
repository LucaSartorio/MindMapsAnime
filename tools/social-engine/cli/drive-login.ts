import { spawnSync } from 'node:child_process';
import { createInterface } from 'node:readline';
import { DRIVE_SCOPE } from '../cloud/drive';
import { parseArgs } from './args';
import { fail, stringFlag } from './common';

/**
 * Once, by the owner, in Cloud Shell: gives the archive permission to write in their Google Drive. The result goes from
 * memory straight to Secret Manager; nothing is written on disk or printed.
 */
const HELP = `
  npm run social:cloud:drive-login -- --secret social-drive-oauth [--project <id>]

It asks for client id and client secret of an OAuth client of type "Desktop app", prints an address to open, and asks for
the address the browser ends on (that page does not load: it is expected). Then it stores the permission in Secret Manager.
Before: docs/SOCIAL_CLOUD.md › Archive on Google Drive.
`;
/** Nobody listens here: a Desktop client may use any local port, and the person copies the address. */
const REDIRECT = 'http://127.0.0.1:53682';

function ask(question: string, hidden = false): Promise<string> {
  return new Promise((resolve) => {
    const rl = createInterface({ input: process.stdin, output: process.stderr, terminal: Boolean(process.stdin.isTTY) });
    rl.question(question, (answer) => {
      rl.close();
      if (hidden) process.stderr.write('\n');
      resolve(answer.trim());
    });
    // After the question is on the screen, what is typed stays invisible.
    if (hidden) (rl as unknown as { _writeToOutput: (s: string) => void })._writeToOutput = () => undefined;
  });
}

async function main(): Promise<void> {
  const { flags, errors } = parseArgs(process.argv.slice(2), { secret: 'string', project: 'string', help: 'boolean' });
  if (flags.help) return console.log(HELP);
  if (errors.length) fail(errors.join('\n  '), 2);
  const secret = stringFlag(flags, 'secret') ?? 'social-drive-oauth';
  const project = stringFlag(flags, 'project') ?? process.env.PROJECT;
  if (!/^[A-Za-z0-9_-]{1,255}$/.test(secret) || (project && !/^[a-z][a-z0-9-]{4,62}$/.test(project))) fail('--secret or --project is not a valid name', 2);
  const { CodeChallengeMethod, OAuth2Client } = await import('google-auth-library');
  const clientId = await ask('Client ID: ');
  if (!/^[\w-]+\.apps\.googleusercontent\.com$/.test(clientId)) fail('this is not an OAuth client ID (….apps.googleusercontent.com)', 2);
  const clientSecret = await ask('Client secret (not shown): ', true);
  if (!clientSecret) fail('the client secret is needed', 2);

  const client = new OAuth2Client({ clientId, clientSecret, redirectUri: REDIRECT });
  const { codeVerifier, codeChallenge } = await client.generateCodeVerifierAsync();
  const state = codeVerifier.slice(0, 24).split('').reverse().join('');
  const url = client.generateAuthUrl({ access_type: 'offline', prompt: 'consent', scope: DRIVE_SCOPE, state, code_challenge: codeChallenge, code_challenge_method: CodeChallengeMethod.S256 });
  console.error(`\n1. Open this address and accept, with the account whose Drive keeps the archive:\n\n${url}\n\n2. The browser ends on a page of 127.0.0.1 that does not load. Copy its whole address from the address bar.\n`);
  const answer = await ask('Address: ', true);
  let query: URLSearchParams;
  try {
    query = new URL(answer).searchParams;
  } catch {
    fail('this is not an address');
  }
  if (query.get('state') !== state) fail('this address belongs to another attempt: start again');
  const code = query.get('code');
  if (!code) fail(`Google gave no permission (${query.get('error') ?? 'no code'})`);
  let tokens: { refresh_token?: string | null; scope?: string };
  try {
    ({ tokens } = await client.getToken({ code, codeVerifier }));
  } catch (err) {
    fail(`Google refused the code: ${(err as Error).message}`);
  }
  if (!tokens.refresh_token) fail('Google gave no lasting permission: remove the app at myaccount.google.com/permissions, then start again');
  if (!(tokens.scope ?? '').split(' ').includes(DRIVE_SCOPE)) fail('the permission for Drive was not accepted: start again and leave its box checked');

  const value = JSON.stringify({ type: 'authorized_user', client_id: clientId, client_secret: clientSecret, refresh_token: tokens.refresh_token });
  const saved = spawnSync('gcloud', ['secrets', 'versions', 'add', secret, '--data-file=-', ...(project ? [`--project=${project}`] : [])], { input: value, stdio: ['pipe', 'ignore', 'inherit'] });
  if (saved.status !== 0) fail(`gcloud could not store the secret ${secret}: does it exist (infra/setup-automation.sh)?`);
  console.log(`✔ permission stored in the secret ${secret}. Nothing was written on this machine.`);
}

main().catch((err: unknown) => fail(err instanceof Error ? err.message : String(err)));

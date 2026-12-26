// Prefixes each stdin line with seconds since start (phase timings of `npm run smoke`). Usage: npm run smoke 2>&1 | node ts.mjs > smoke.log
import readline from 'node:readline';
const t0 = Date.now();
const rl = readline.createInterface({ input: process.stdin });
rl.on('line', (l) => process.stdout.write(`[${((Date.now() - t0) / 1000).toFixed(1)}] ${l}\n`));

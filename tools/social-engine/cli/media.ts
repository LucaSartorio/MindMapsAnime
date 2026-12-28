import { existsSync, readdirSync, rmSync, statSync } from 'node:fs';
import path from 'node:path';
import { MODEL, mediaSettings, SUBTITLED_DISTRIBUTION_ENABLED } from '../media/config';
import { benchmark, type BenchmarkOptions } from '../media/benchmark';
import { BlockedError, runMedia, STAGES, type MediaOptions, type Stage } from '../media/pipeline';
import { handleSignals } from '../media/process';
import { probeMedia } from '../media/probe';
import { checkModels, installMedia, missingTools } from '../media/setup';
import { checkVideo, findSource, listSources, loadSource, SourceError, type SourceFiles } from '../media/source';
import { pipelineDirs } from '../pipeline/dirs';
import { safeJoin } from '../pipeline/fs';
import { LockError } from '../pipeline/lock';
import { parseArgs, type FlagSpec } from './args';
import { envInteger, fail, setupLogs, stringFlag } from './common';

const HELP = `
Voice, synchronized audio and karaoke subtitles for a rendered video.

  npm run social:media -- <command> [options]

  setup            install the voice model and its Python packages (once; --check only looks)
  list             renders found in the source folder
  run              everything: voice → narrated video → subtitles → subtitled video → validation
  voice | audio | narrated | subtitles | final | validate
                   the same pipeline, up to that stage
  benchmark        a cold and a cached run, with time, CPU and memory of every stage
  clean            delete cached lines older than --days (default 30) and unfinished files

  --render-id <id>    the render to work on (required by run/benchmark, unless --all)
  --all               every render of the source folder with a valid narration
  --source <folder>   output/ (default), output/preview/ or an unpacked CI artifact (videos/ manifests/ scripts/ timelines/)
  --out <folder>      where the results go (default: output/media)
  --dry-run           check the inputs and say what would run, write nothing
  --fresh             ignore finished stages and cached lines
  --max <n>           with --all: at most n videos

Exit codes: 0 done and valid · 1 malfunction · 2 wrong usage · 3 input rejected · 4 content blocked
(the voice does not fit the video) · 5 produced but not valid
Docs: docs/SOCIAL_MEDIA_ENGINE.md
`;

const EXIT = { ok: 0, error: 1, usage: 2, input: 3, blocked: 4, invalid: 5 } as const;
const SPEC: FlagSpec = { 'render-id': 'string', all: 'boolean', source: 'string', out: 'string', 'dry-run': 'boolean', fresh: 'boolean', max: 'string', check: 'boolean', days: 'string', help: 'boolean' };

async function main(): Promise<number> {
  setupLogs('social-media');
  const [command = '', ...rest] = process.argv.slice(2);
  const { flags, errors } = parseArgs(command.startsWith('--') ? [command, ...rest] : rest, SPEC);
  if (flags.help || !command || command.startsWith('--')) {
    console.log(HELP);
    return flags.help ? EXIT.ok : EXIT.usage;
  }
  if (errors.length) fail(errors.join('\n  '), EXIT.usage);
  const dirs = pipelineDirs();
  const cacheDir = path.join(dirs.cache, 'media');
  const settings = mediaSettings(dirs.cache);

  if (command === 'setup') {
    const tools = missingTools(settings);
    if (tools.length) fail(`${tools.join(' and ')} not found: install FFmpeg with libass and libx264`);
    if (flags.check) {
      const problems = [...checkModels(settings), ...(settings.customPython || existsSync(settings.python) ? [] : [`no Python environment at ${settings.python}`])];
      if (problems.length) fail(problems.join('\n  '));
      console.log(`✔ ${MODEL.id} ready in ${settings.modelDir}`);
      return EXIT.ok;
    }
    await installMedia(settings, console.log);
    return EXIT.ok;
  }

  const sourceRoot = path.resolve(stringFlag(flags, 'source') ?? dirs.output);
  if (command === 'clean') {
    const days = Number(stringFlag(flags, 'days') ?? 30);
    if (!Number.isFinite(days) || days < 0) fail('--days must be a number', EXIT.usage);
    const segments = path.join(cacheDir, 'segments');
    const old = (existsSync(segments) ? readdirSync(segments) : []).filter((f) => /^[0-9a-f]{64}\.(json|wav)$|\.part-\d+\.wav$/.test(f) && Date.now() - statSync(path.join(segments, f)).mtimeMs > days * 86_400_000);
    if (!flags['dry-run']) for (const f of old) rmSync(safeJoin(segments, f), { force: true });
    console.log(`${flags['dry-run'] ? 'would delete' : 'deleted'} ${old.length} cached file(s) older than ${days} days`);
    return EXIT.ok;
  }
  if (!existsSync(sourceRoot)) fail(`source folder not found: ${sourceRoot}`, EXIT.usage);
  if (command === 'list') {
    for (const { renderId, files } of listSources(sourceRoot)) {
      let state = 'ready';
      try {
        loadSource(files);
      } catch (err) {
        state = err instanceof SourceError ? err.issues.map((i) => i.code).join(', ') : String(err);
      }
      console.log(`${renderId}  ${state}`);
    }
    return EXIT.ok;
  }

  const until = STAGES.find((s) => s === command);
  if (command !== 'run' && command !== 'benchmark' && !until) fail(`unknown command "${command}" (--help lists them)`, EXIT.usage);
  const renderId = stringFlag(flags, 'render-id');
  if (Boolean(renderId) === Boolean(flags.all)) fail('give --render-id <id> or --all', EXIT.usage);
  const max = Number(stringFlag(flags, 'max') ?? envInteger('SOCIAL_MEDIA_MAX') ?? Infinity);
  if (!(max >= 1)) fail('--max must be a positive number', EXIT.usage);
  const targets: SourceFiles[] = renderId ? [findSource(sourceRoot, renderId)] : listSources(sourceRoot).map((s) => s.files);
  const outRoot = path.resolve(stringFlag(flags, 'out') ?? path.join(dirs.output, 'media'));
  handleSignals(() => undefined);

  let worst: number = EXIT.ok;
  let done = 0;
  // One video at a time: the synthesis and the encoder already use all the threads they are given.
  for (const files of targets) {
    if (done >= max) break;
    console.log(`\n▶ ${files.stem}`);
    try {
      if (flags['dry-run']) {
        const source = loadSource(files);
        checkVideo(source, await probeMedia(files.video, settings));
        console.log(`  input valid: ${source.script.segments.length} lines, ${source.manifest.durationSeconds}s → ${path.join(outRoot, files.stem)}`);
        done++;
        continue;
      }
      const options: MediaOptions = { outRoot, cacheDir, settings, until: until as Stage | undefined, fresh: Boolean(flags.fresh), log: (line) => console.log(line) };
      if (command === 'benchmark') {
        await benchmark(files, options as BenchmarkOptions);
        done++;
        continue;
      }
      const result = await runMedia(files, options);
      done++;
      for (const w of result.warnings) console.log(`⚠ ${w}`);
      for (const c of [...result.checks.narrated, ...result.checks.subtitled].filter((x) => !x.ok)) console.log(`✖ ${c.id}: ${c.detail}`);
      console.log(result.status === 'PARTIAL' ? `  stopped after "${command}" → ${result.dir}` : `${result.status === 'SUCCESS' ? '✔' : '✖'} ${result.status} → ${result.dir}`);
      if (result.status === 'FAILED') worst = Math.max(worst, EXIT.invalid);
    } catch (err) {
      const code = err instanceof SourceError ? EXIT.input : err instanceof BlockedError ? EXIT.blocked : EXIT.error;
      console.error(`✖ ${err instanceof Error ? err.message : String(err)}`);
      worst = worst === EXIT.error ? worst : code === EXIT.error ? code : Math.max(worst, code);
    }
  }
  if (!targets.length) console.log('nothing to do');
  if (done && !SUBTITLED_DISTRIBUTION_ENABLED && worst === EXIT.ok && !flags['dry-run'] && command !== 'benchmark') console.log('\nThe subtitled video is for review only: its distribution contract is not active (docs/SOCIAL_PUBLISHING_CONTRACT.md).');
  return worst;
}

main().then(
  (code) => process.exit(code),
  (err: unknown) => {
    if (err instanceof SourceError) fail(err.message, EXIT.input);
    if (err instanceof LockError) fail(err.message, EXIT.error);
    fail(err instanceof Error ? err.message : String(err), EXIT.error);
  },
);

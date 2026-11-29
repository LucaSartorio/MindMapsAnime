#!/usr/bin/env node
/**
 * Read-only Bash policy for the READ-ONLY sub-agents (Plan, security-devops, lightweight-research, configuration-reviewer)
 * and the confined writer configuration-manager,
 * applied by the PreToolUse hook `bash-policy.mjs` when `agent_type` is one of them. Their `tools:` allowlist already removes Edit/Write/MCP writers;
 * this closes the remaining gap: Bash can write (`sed -i`, `>`, `git commit`, `npm install`…).
 *
 * Policy = allowlist: every simple command (pipes, `&&`, `$(…)`, `bash -c` included) must be a known read-only
 * program/subcommand, and no output redirection is allowed except to /dev/null or between streams (`2>&1`).
 * `git fetch` is allowed (it only updates remote-tracking refs/FETCH_HEAD, never the work tree or local branches).
 * Tests: node --test .claude/hooks/readonly-bash.test.mjs
 */
import { basename, resolve } from 'node:path';
import { lex, programIndex, stripHeredocs } from './guard-bash.mjs';

const PROGRAMS = new Set(['ls', 'cat', 'head', 'tail', 'wc', 'grep', 'egrep', 'fgrep', 'rg', 'sort', 'uniq', 'cut', 'tr',
  'jq', 'diff', 'cmp', 'stat', 'file', 'du', 'df', 'pwd', 'echo', 'printf', 'true', 'false', 'basename', 'dirname',
  'realpath', 'readlink', 'which', 'type', 'date', 'tree', 'column', 'nl', 'comm', 'xxd', 'od', 'hexdump', 'test', '[',
  'seq', 'expr', 'sha256sum', 'sha1sum', 'md5sum', 'cd', 'export', 'set', 'find', 'sed', 'awk', 'git', 'npm', 'npx', 'node']);
const GIT_READ = new Set(['log', 'show', 'diff', 'status', 'rev-parse', 'ls-files', 'ls-tree', 'blame', 'grep', 'cat-file',
  'merge-base', 'describe', 'shortlog', 'for-each-ref', 'show-ref', 'name-rev', 'rev-list', 'count-objects', 'check-ignore',
  'var', 'version', 'help', 'fetch', 'branch', 'remote', 'config', 'tag', 'stash', 'reflog', 'worktree', 'ls-remote']);
/** npm scripts that only read or validate (no state, no generated files). */
export const NPM_READ = new Set(['validate:data', 'validate:i18n', 'test:seo', 'test:ci-scope', 'i18n:status', 'i18n:audit',
  'data:coverage', 'coverage:chapters', 'claude:validate', 'claude:docs', 'claude:bench', 'social:validate', 'social:state:test', 'social:growth:test',
  'social:publication:test', 'social:editorial:check', 'social:editorial:check:selection', 'social:publication:list',
  'social:analytics:list', 'social:publication:validate', 'social:analytics:validate', 'social:validate:queue']);
const NODE_SCRIPTS = new Set(['scripts/validate-claude-config.mjs', 'scripts/ci-site-scope.mjs']);

/** Replace quoted text with spaces so `rg "=>"` is not mistaken for a redirection. */
function maskQuotes(s) {
  return s.replace(/'[^']*'|"(?:\\.|[^"\\])*"/g, (m) => ' '.repeat(m.length));
}

/** `--name[=v]` written in full or as the unambiguous prefix GNU getopt and git parse-options accept (`--outp`). */
const longOpt = (a, full) => { const n = a.split('=')[0]; return n.length > 2 && n.startsWith('--') && full.startsWith(n); };

function gitReason(args) {
  let i = 0;
  while (i < args.length && args[i].startsWith('-')) {
    // `-c key=value` / `--config-env` / `--exec-path` can point core.fsmonitor, diff.external, core.pager… at any
    // program, which then runs inside an otherwise read-only subcommand (verified with `status` and `diff`).
    if (args[i] === '-c' || /^--config-env(=|$)|^--exec-path=/.test(args[i])) return `git ${args[i]} can make git run arbitrary commands`;
    i += args[i] === '-C' ? 2 : 1;
  }
  const sub = args[i];
  const rest = args.slice(i + 1);
  const pos = rest.filter((a) => !a.startsWith('-'));
  if (!GIT_READ.has(sub)) return `git ${sub ?? ''} is not read-only`;
  const has = (...f) => rest.some((a) => f.some((x) => a === x || a.startsWith(x + '=')));
  if (sub === 'fetch' && rest.some((a) => a.includes(':'))) return 'git fetch into a local ref (refspec with ":") is not read-only';
  if (sub === 'branch' && pos.length && !has('--list', '-l', '--contains', '--merged', '--no-merged', '--points-at')) return 'git branch with a name creates/changes a branch';
  if (sub === 'branch' && has('-d', '-D', '-m', '-M', '-c', '-C', '--delete', '--move', '--copy', '--set-upstream-to', '-u', '--unset-upstream', '--edit-description')) return 'git branch modification is not read-only';
  if (sub === 'tag' && pos.length && !has('--list', '-l', '--contains', '--points-at')) return 'git tag with a name creates a tag';
  if (sub === 'tag' && has('-d', '--delete', '-a', '-s', '-f')) return 'git tag modification is not read-only';
  if (sub === 'config' && !has('--get', '--get-all', '--get-regexp', '--list', '-l', '--show-origin')) return 'git config without --get/--list writes configuration';
  if (sub === 'remote' && pos.length && !['show', 'get-url'].includes(pos[0])) return `git remote ${pos[0]} is not read-only`;
  if (sub === 'stash' && pos[0] !== 'list' && pos[0] !== 'show') return 'git stash (other than list/show) changes the work tree';
  if (sub === 'reflog' && pos.length && pos[0] !== 'show') return 'git reflog (other than show) is not read-only';
  if (sub === 'worktree' && pos[0] !== 'list') return 'git worktree (other than list) is not read-only';
  if ((sub === 'diff' || sub === 'log' || sub === 'show') && has('--output')) return `git ${sub} --output writes a file`;
  if (has('--ext-diff')) return 'git --ext-diff runs an external program';
  if (has('--exec') || rest.some((a) => longOpt(a, '--upload-pack') || longOpt(a, '--receive-pack')) || (sub === 'ls-remote' && rest.includes('-u'))) return `git ${sub} with a custom pack program runs arbitrary commands`;
  if (sub === 'grep' && rest.some((a) => /^-O/.test(a) || longOpt(a, '--open-files-in-pager'))) return 'git grep -O runs a pager program';
  return null;
}

/** Variables that may be assigned (prefix, bare, `export`): an ALLOWLIST. Many others make an allowed program run
 * another one — verified 2026-11-29: `BASH_ENV=f bash -c ls` sources f, `RIPGREP_CONFIG_PATH=f rg` reads `--pre=sh`
 * from f; also GIT_*, PAGER, NODE_OPTIONS, npm_config_*, PATH, LD_PRELOAD, ENV, AWKPATH… — so only locale, time zone
 * and colour/terminal variables pass. */
const SAFE_ENV_NAME = /^(LC_[A-Z]+|LANG|LANGUAGE|TZ|NO_COLOR|FORCE_COLOR|TERM|COLUMNS|LINES)$/;
/** Values without `/`: `LC_ALL=/dir` or `TZ=:/path` make libc read a caller-chosen file. */
const SAFE_ENV = /^(LC_[A-Z]+|LANG|LANGUAGE|TZ|NO_COLOR|FORCE_COLOR|TERM|COLUMNS|LINES)=[A-Za-z0-9_.@:+-]*$/;
const ASSIGN = /^[A-Za-z_]\w*=/;
/** npm options that change which shell/config/package runs the script. */
const NPM_EXEC_OPT = /^(--(script-shell|prefix|userconfig|globalconfig|workspaces?|node-options|cache|init-module|call|include-workspace-root)(=|$)|-w$|-C$|-c$)/;
/** `node --test` options that only select or format tests (anything else, e.g. --import, could run or write). */
const NODE_TEST_OPT = /^--(test-name-pattern|test-skip-pattern|test-reporter|test-concurrency|test-timeout)(=.+)?$|^--test-only$/;
/** The tsconfig files the repo tracks (root, scripts/, tools/social-engine/). */
const TSC_PROJECT = /^(\.\/)?((scripts|tools\/social-engine)\/)?tsconfig(\.[a-z]+)?\.json$|^\.$/;
/** tsc options that write a file at a caller-chosen path. */
const TSC_WRITE_OPT = /^--(tsBuildInfoFile|outFile|outDir|declarationDir|incremental|generateTrace|generateCpuProfile|out)(=|$)/i;
/** A .env file (secrets) named as an operand; only the template is readable. */
const ENV_FILE = /(^|[\s/'"=<:])\.env(?!\.example(?=$|[\s'"|;&)]))(\.[\w.-]*)?(?=$|[\s'"|;&)*])/;

/** Number of operands, skipping the values of the given options. */
function operands(args, valueOptions = []) {
  let n = 0;
  for (let k = 0; k < args.length; k++) {
    if (valueOptions.includes(args[k])) k++;
    else if (args[k] === '-' || !args[k].startsWith('-')) n++;
  }
  return n;
}

// sed: only addresses + print/delete/quit/hold-style commands and `s///` with flags g p i I m M N. Anything else
// (the `w`/`W` write and `e` execute commands, the `s///w`/`s///e` flags, `r`, blocks) is refused: fail closed.
const SED_ADDR = String.raw`(?:\d+(?:~\d+)?|\$|\/(?:\\.|[^\/\\\n])*\/[IM]?)`;
const SED_SUBST = String.raw`s([^\\\n\s])(?:\\.|(?!\1)[^\\\n])*\1(?:\\.|(?!\1)[^\\\n])*\1[gpiImM0-9]*`;
const SED_CMD = new RegExp(String.raw`\s*(?:${SED_ADDR}(?:\s*,\s*${SED_ADDR})?\s*!?\s*)?(?:[pPdDlnNxhHgGz=]|[qQ]\d*|${SED_SUBST})\s*(?:;|\n|$)`, 'y');
function sedScriptIsReadOnly(script) {
  for (let pos = 0; pos < script.trimEnd().length;) {
    SED_CMD.lastIndex = pos;
    const m = SED_CMD.exec(script);
    if (!m || !m[0].length) return false;
    pos += m[0].length;
  }
  return true;
}
// GNU sed options, parsed like getopt: short flags may be grouped (`-nE`), `-e`/`-l` take the rest of the word or
// the next word (`-e'1p'`, `-ne'1p'`, `-e '1p'`). Before this, `-eSCRIPT` was neither collected nor refused and the
// first operand (any file name, e.g. `p`) was checked as the script. Anything not listed here is refused.
const SED_FLAGS = new Set(['n', 'E', 'r', 's', 'u', 'z']);
const SED_LONG_FLAGS = new Set(['--quiet', '--silent', '--regexp-extended', '--separate', '--unbuffered', '--null-data',
  '--posix', '--debug', '--sandbox']);
function sedReason(args) {
  const SCRIPT = 'sed script with commands other than print/delete/substitute (w, e, r…) is not read-only';
  const scripts = [];
  let operand = null;
  for (let k = 0; k < args.length; k++) {
    const a = args[k];
    if (a === '--') { if (operand === null) operand = args[k + 1] ?? null; break; }
    if (a === '-' || !a.startsWith('-')) { if (operand === null) operand = a; continue; }
    if (a.startsWith('--')) {
      if (a === '--expression') { if (k + 1 >= args.length) return SCRIPT; scripts.push(args[++k]); }
      else if (a.startsWith('--expression=')) scripts.push(a.slice('--expression='.length));
      else if (a === '--line-length') k++;
      else if (!a.startsWith('--line-length=') && !SED_LONG_FLAGS.has(a)) return `sed option ${a.split('=')[0]} is not known to be read-only`;
      continue;
    }
    for (let j = 1; j < a.length; j++) {
      const c = a[j];
      if (SED_FLAGS.has(c)) continue;
      if (c === 'e' || c === 'l') {
        const value = j + 1 < a.length ? a.slice(j + 1) : args[++k];
        if (value === undefined) return SCRIPT;
        if (c === 'e') scripts.push(value);
        break;
      }
      if (c === 'f') return 'sed -f runs a script file';
      return `sed option -${c} is not known to be read-only`;
    }
  }
  if (!scripts.length) {
    if (operand === null) return SCRIPT;
    scripts.push(operand);
  }
  return scripts.every(sedScriptIsReadOnly) ? null : SCRIPT;
}

// awk: options are an allowlist (`-f`/`-E` program files, gawk `-i`/`-l` includes and `-o`/`-p`/`-d` output files are
// refused) and the program text may not pipe, redirect, call system()/getline or use gawk `@` directives. Verified
// 2026-11-29: `awk 'BEGIN{print "cmd" | "sh"}'` and `awk -f FILE` ran commands under the former regex.
// `>` anywhere after a print/printf is refused (superset of the former `print[^|]*>`): strings, `;`, `}` and newlines
// cannot hide a redirection (security-devops 2026-11-29: `print "a;b" > f`, `print "}" > f`, `print "a",⏎"b" > f`).
// Backslash-newline is a line continuation in awk (`system \⏎("id")` ran — configuration-reviewer 2026-11-29): it is
// removed before matching, and the word `system` is refused outright.
const AWK_PROGRAM_RE = /\bsystem\b|getline|fflush|@|(?<!\|)\|(?!\|)|\bprintf?\b[\s\S]*>/;
const AWK_PROGRAM = { test: (t) => AWK_PROGRAM_RE.test(String(t).replace(/\\\r?\n/g, '')) };
function awkReason(args) {
  for (let k = 0; k < args.length; k++) {
    const a = args[k];
    if (a === '--') { if (args[k + 1] !== undefined && AWK_PROGRAM.test(args[k + 1])) return 'awk script that writes or runs commands'; break; }
    if (a === '-v' || a === '-F') { k++; continue; }
    if (/^-[vF]./.test(a)) continue;
    if (a === '-e' || a === '--source') { if (AWK_PROGRAM.test(args[k + 1] ?? '')) return 'awk script that writes or runs commands'; k++; continue; }
    if (a.startsWith('-') && a !== '-') return `awk option ${a.split('=')[0]} is not known to be read-only`;
    if (AWK_PROGRAM.test(a)) return 'awk script that writes or runs commands';
  }
  return null;
}

function commandReason(t) {
  const i = programIndex(t);
  if (i > 0 && basename(t[0]) === 'sudo') return 'sudo is not allowed';
  const prog = basename(t[i] ?? '');
  const args = t.slice(i + 1);
  const assigned = [...t.slice(0, i), ...(prog === 'export' ? args : []), ...(ASSIGN.test(prog) ? [prog] : [])]
    .find((a) => ASSIGN.test(a) && !SAFE_ENV.test(a));
  if (assigned) return `setting ${assigned.split('=')[0]} can make an allowed program run another one`;
  if (!prog) return null;
  if (ASSIGN.test(prog)) return null;
  if (['bash', 'sh', 'zsh', 'dash'].includes(prog)) {
    // only `<shell> -c STRING`: other options load startup files (`--rcfile f -i`, `--init-file`, `-l`) or change them
    return args[0] === '-c' && args[1] ? reason(args[1]) : `${prog}: only \`${prog} -c "<command>"\` is allowed`;
  }
  // Builtins that set or export variables behind the SAFE_ENV check: `printf -v BASH_ENV …; export BASH_ENV`,
  // `set -a` (allexport) — security-devops 2026-11-29.
  if (prog === 'printf' && args.some((a) => /^-v/.test(a))) return 'printf -v assigns a variable';
  if (prog === 'export' && args.some((a) => a.startsWith('-') || !SAFE_ENV_NAME.test(a.split('=')[0]))) return `export ${args.find((a) => a.startsWith('-') || !SAFE_ENV_NAME.test(a.split('=')[0]))} is not an allowlisted variable`;
  if (prog === 'set' && !args.every((a) => /^[-+][euxv]*o?$|^(pipefail|errexit|nounset|xtrace)$/.test(a))) return 'set: only -e/-u/-x/-v and -o pipefail|errexit|nounset|xtrace are allowed';
  if (!PROGRAMS.has(prog)) return `${prog} is not in the read-only allowlist`;
  if (prog === 'find' && args.some((a) => /^-(delete|exec|execdir|ok|okdir|fprint0?|fprintf|fls)$/.test(a))) return 'find with -delete/-exec/-fprint is not read-only';
  if (prog === 'sed' && args.some((a) => a === '--in-place' || a.startsWith('--in-place=') || /^-[a-zA-Z]*i/.test(a))) return 'sed -i edits files';
  if (prog === 'sed') { const r = sedReason(args); if (r) return r; }
  if (prog === 'sort' && args.some((a) => longOpt(a, '--output') || /^-[a-zA-Z]*o/.test(a))) return 'sort -o writes a file';
  if (prog === 'sort' && args.some((a) => longOpt(a, '--compress-program'))) return 'sort --compress-program runs a program';
  if (prog === 'rg' && args.some((a) => a === '--pre' || a.startsWith('--pre='))) return 'rg --pre runs a program on every file';
  if (prog === 'tree' && args.some((a) => /^-[a-zA-Z]*o/.test(a))) return 'tree -o writes a file';
  if (prog === 'uniq' && operands(args, ['-f', '-s', '-w']) > 1) return 'uniq with an OUTPUT operand writes a file';
  if (prog === 'xxd' && operands(args, ['-c', '-g', '-l', '-o', '-s', '-n', '-cols', '-groupsize', '-len', '-seek', '-name']) > 1) return 'xxd with an outfile writes a file';
  if (prog === 'awk') { const r = awkReason(args); if (r) return r; }
  if (prog === 'date' && args.some((a) => /^-[a-zA-Z]*s/.test(a) || longOpt(a, '--set'))) return 'date -s sets the system clock';
  if (prog === 'file' && args.some((a) => /^-[a-zA-Z]*C/.test(a) || longOpt(a, '--compile'))) return 'file -C writes a compiled magic file';
  if (prog === 'git') return gitReason(args);
  if (prog === 'npm') {
    const own = args.includes('--') ? args.slice(0, args.indexOf('--')) : args;
    const bad = own.find((x) => NPM_EXEC_OPT.test(x));
    if (bad) return `npm ${bad} changes what runs the script`;
    const a = args.filter((x) => x !== '-s' && x !== '--silent');
    if (a[0] === 'run' || a[0] === 'run-script') return NPM_READ.has(a[1]) ? null : `npm run ${a[1]} is not a read-only script`;
    if (['ls', 'list', 'view', 'outdated', 'why', 'explain', '--version', '-v'].includes(a[0])) return null;
    if (a[0] === 'audit' && !a.includes('fix')) return null;
    return `npm ${a[0] ?? ''} is not read-only`;
  }
  if (prog === 'npx') {
    const a = args.filter((x) => x !== '--no-install' && x !== '--no');
    if (a.some((x) => TSC_WRITE_OPT.test(x))) return `npx ${a.find((x) => TSC_WRITE_OPT.test(x))} writes a file`;
    // project/config operands: only the repo's tracked tsconfigs (an arbitrary `.json` passed to `-b`/`-p` can set
    // outDir and emit anywhere — security-devops 2026-11-29)
    const projects = a.slice(1).filter((x) => !x.startsWith('-')).concat(a.filter((x) => /^--project=/.test(x)).map((x) => x.slice(10)));
    if (a[0] === 'tsc' && projects.some((x) => !TSC_PROJECT.test(x))) return `npx tsc: project ${projects.find((x) => !TSC_PROJECT.test(x))} is not one of the repo tsconfig files`;
    if (a[0] === 'tsc' && (a.includes('--noEmit') || a.includes('-b') || a.includes('--build'))) return null;
    return `npx ${a[0] ?? ''} is not read-only`;
  }
  if (prog === 'node') {
    if (args[0] === '--test') {
      for (let k = 1; k < args.length; k++) {
        const x = args[k];
        if (/^--test-(name|skip)-pattern$/.test(x)) { k++; continue; }
        if (x.startsWith('-') ? !NODE_TEST_OPT.test(x) || /^--test-reporter=(?!(spec|tap|dot|junit)$)/.test(x) : !/\.test\.(mjs|cjs|js|ts)$/.test(x)) return `node --test: "${x}" is not a test file or a test-selection option`;
      }
      return null;
    }
    if (args[0] && NODE_SCRIPTS.has(args[0].replace(/^\.\//, ''))) return null;
    if (['--version', '-v'].includes(args[0])) return null;
    return 'node: only `node --test …` and the repo validators are allowed';
  }
  return null;
}

/**
 * Shell expansions the lexer cannot see, so the policy would check text the shell never runs:
 *  - parameters (`$NAME`, `${…}`, `$1`, `$@`…): the lexer drops quotes and checks the literal `$P` while the shell
 *    runs its value (`P='w FILE'; sed -n "$P" f` writes);
 *  - unquoted brace expansion (`{a,b}`, `{1..3}`): the lexer splits at `{`, so `sort a {-o FILE,/bin/cat}` looked
 *    like `sort a` + `cat` while bash runs `sort a -o FILE /bin/cat`.
 *  - ANSI-C quoting `$'…'`: escapes can spell any option (`$'\x2do'` is `-o`).
 * Single-quoted text and `\x` are literal, braces are literal inside double quotes; `$(…)` is a command substitution,
 * checked as its own command (its unknown output is the program `$` for the lexer, never allowlisted).
 * Known false positive (fail closed): `$` inside single quotes nested in `"$(…)"`.
 */
function hasHiddenExpansion(text) {
  let dq = false;
  for (let k = 0; k < text.length; k++) {
    const c = text[k];
    if (c === '\\') { k++; continue; }
    if (c === "'" && !dq) { const end = text.indexOf("'", k + 1); if (end < 0) return true; k = end; continue; }
    if (c === '"') { dq = !dq; continue; }
    if (c === '$' && /[A-Za-z_0-9@*#?!${'-]/.test(text[k + 1] ?? '')) return true; // incl. ANSI-C $'…' (\x2d = -)
    if (c === '{' && !dq && text[k - 1] !== '$' && /\S/.test(text[k + 1] ?? ' ')) {
      const close = text.indexOf('}', k + 1);
      if (close > 0 && /,|\.\./.test(text.slice(k + 1, close))) return true;
    }
  }
  return false;
}

/** Returns a reason string if the command is not read-only, else null. */
export function reason(command) {
  if (typeof command !== 'string' || !command.trim()) return null;
  if (ENV_FILE.test(command)) return 'reading .env files is not allowed (secrets; only .env.example)';
  const text = stripHeredocs(command);
  if (hasHiddenExpansion(text)) return 'shell expansion ($VAR, {a,b}) hides the real arguments from the read-only check';
  if (/<<-?\s*['"]?[\w.-]+/.test(command) && />/.test(maskQuotes(command.split('\n')[0]).replace(/<</g, ''))) {
    return 'writing a heredoc to a file is not read-only';
  }
  // Harmless redirections (to /dev/null, between streams) are removed before checking for writes.
  const harmless = (s) => s.replace(/&>>?\s*\/dev\/null/g, '').replace(/\d*>>?\s*\/dev\/null/g, '').replace(/\d*>&\d/g, '');
  const masked = harmless(maskQuotes(text)).replace(/<\(/g, '(');
  if (/>/.test(masked)) return 'output redirection to a file is not read-only';
  const { commands, subs } = lex(harmless(text));
  for (const s of subs) { const r = reason(s); if (r) return r; }
  for (const t of commands) {
    const r = commandReason(t);
    if (r) return r;
  }
  return null;
}

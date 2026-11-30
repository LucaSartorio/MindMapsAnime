#!/usr/bin/env node
/**
 * Git push guard (library for the PreToolUse Bash hook `bash-policy.mjs`) — blocks git pushes that could rewrite or update a protected branch, or delete branches:
 *   - force: `--force`, `-f` (also combined, e.g. `-uf`), `+refspec`. `--force-with-lease` stays allowed on feature
 *     branches (documented recovery path after a merged PR) but is blocked like any push when the target is protected;
 *   - target `main`/`master`, explicit (`main`, `HEAD:main`, `refs/heads/main`) or IMPLICIT: `git push`,
 *     `git push origin`, `git push origin HEAD|@` resolved from the repo state (current branch, its upstream,
 *     `push.default`, `remote.<name>.push`);
 *   - mass/destructive pushes: `--all`, `--branches`, `--mirror`, `--prune`, `--delete`/`-d`, `:branch`, wildcard refspecs.
 * Also sees through `bash|sh -c "…"`, `eval …`, `$(…)`/backticks, wrappers (`sudo`, `env`, `timeout`, `xargs`…),
 * `/usr/bin/git`, `git -C <dir>`, `cd <dir> && …` and git aliases (`git config alias.x`, `!shell` aliases).
 * Heredoc bodies and quoted arguments of other programs are data, not commands.
 *
 * This is a guard-rail for agents in THIS session, not a security boundary: an agent can still push through the
 * GitHub API or another tool. The real protection of `main` is the repository ruleset (docs/SECURITY_SEC-02.md).
 * Library used by bash-policy.mjs (the hook entry point). Commands without "git"/"push" return immediately.
 * Tests: node --test .claude/hooks/guard-bash.test.mjs
 */
import { spawnSync } from 'node:child_process';
import { basename, isAbsolute, resolve } from 'node:path';

export const PROTECTED = new Set(['main', 'master']);
const SHELLS = new Set(['bash', 'sh', 'zsh', 'dash', 'ksh']);
const WRAPPERS = new Set(['sudo', 'command', 'builtin', 'nohup', 'time', 'nice', 'exec', 'env', 'stdbuf', 'ionice', 'xargs']);
/** git builtins we never need to resolve as aliases (cheap path). */
const GIT_BUILTINS = new Set(['status', 'diff', 'log', 'show', 'add', 'commit', 'fetch', 'pull', 'merge', 'rebase',
  'checkout', 'switch', 'branch', 'tag', 'stash', 'reset', 'restore', 'rm', 'mv', 'init', 'clone', 'remote', 'config',
  'rev-parse', 'ls-files', 'blame', 'grep', 'cherry-pick', 'revert', 'worktree', 'submodule', 'describe', 'shortlog',
  'reflog', 'cat-file', 'merge-base', 'for-each-ref', 'show-ref', 'symbolic-ref', 'ls-remote', 'apply', 'am', 'bisect',
  'clean', 'gc', 'notes', 'archive', 'help', 'version', 'push']);
/** `git push` options that take a separate value. */
const PUSH_VALUE_OPTS = new Set(['-o', '--push-option', '--repo', '--receive-pack', '--exec']);

/** Default git runner: `git -C dir …` → trimmed stdout, or null on failure. */
function runGit(dir, args) {
  if (dir === null) return null; // directory decided at run time (see moveTo)
  const r = spawnSync('git', ['-C', dir, ...args], { encoding: 'utf8', timeout: 3000 });
  return r.status === 0 ? r.stdout.trim() : null;
}

/**
 * Directory after `cd X` / `git -C X`. An expansion (`$VAR`, `$(…)` → placeholder `$`) or `cd -` is decided at run time:
 * the directory becomes unknown (null) instead of a wrong path, and pushes whose target depends on it are refused.
 */
function moveTo(dir, target) {
  if (target === '') return dir;
  if (target === undefined || target.includes('$') || target === '-' || target.startsWith('~')) return null; // home, previous dir
  if (isAbsolute(target)) return target;
  return dir === null ? null : resolve(dir, target);
}

/** Remove heredoc bodies: text written to a file (docs mentioning `git push`) is data. */
export function stripHeredocs(s) {
  return s.replace(/<<-?\s*(['"]?)([\w.-]+)\1[^\n]*\n[\s\S]*?\n[ \t]*\2[ \t]*(?=\n|$)/g, '');
}

/**
 * Quote-aware lexer: returns simple commands as token arrays, plus the bodies of command substitutions
 * (`$(…)`, backticks — they run even inside double quotes) to be checked recursively.
 */
/**
 * Bash ANSI-C quoting `$'…'` starting at `input[i] === '$'`: returns the decoded value and the index of the closing
 * quote. `\'` does NOT end the string (before 2026-11-18 the lexer ended it there and read the rest of the command as
 * quoted text, hiding e.g. `; git push --force origin main`). Escapes per the bash manual; `\c` before the closing quote
 * stays literal (verified with bash 5).
 */
const ANSI_SIMPLE = { a: '\x07', b: '\b', e: '\x1b', E: '\x1b', f: '\f', n: '\n', r: '\r', t: '\t', v: '\v', '\\': '\\', "'": "'", '"': '"', '?': '?' };
function ansiC(input, i) {
  let out = '';
  let j = i + 2;
  const run = (re, max) => { let s = ''; while (s.length < max && re.test(input[j] ?? '')) s += input[j++]; return s; };
  while (j < input.length && input[j] !== "'") {
    if (input[j] !== '\\' || j + 1 >= input.length) { out += input[j++]; continue; }
    const e = input[j + 1];
    j += 2;
    if (e in ANSI_SIMPLE) out += ANSI_SIMPLE[e];
    else if (/[0-7]/.test(e)) { j--; out += String.fromCharCode(parseInt(run(/[0-7]/, 3), 8) & 0xff); } // bash keeps the low byte: \455 is '-'
    else if (e === 'x' || e === 'u' || e === 'U') {
      const h = run(/[0-9A-Fa-f]/, e === 'x' ? 2 : e === 'u' ? 4 : 8);
      out += h ? String.fromCodePoint(Math.min(parseInt(h, 16), 0x10ffff)) : `\\${e}`;
    } else if (e === 'c' && j < input.length && input[j] !== "'") out += String.fromCharCode(input[j++].charCodeAt(0) & 31);
    else out += `\\${e}`;
  }
  return { value: out, end: j };
}

export function lex(input) {
  const commands = [];
  const subs = [];
  let tokens = [];
  let cur = '';
  let has = false;
  const pushTok = () => { if (has) tokens.push(cur); cur = ''; has = false; };
  const endCmd = () => { pushTok(); if (tokens.length) commands.push(tokens); tokens = []; };
  for (let i = 0; i < input.length; i++) {
    const c = input[i];
    if (c === '$' && input[i + 1] === "'") { const { value, end } = ansiC(input, i); cur += value; has = true; i = end; continue; }
    if (c === "'") { const j = input.indexOf("'", i + 1); const e = j < 0 ? input.length : j; cur += input.slice(i + 1, e); has = true; i = e; continue; }
    if (c === '\\' && i + 1 < input.length) { cur += input[i + 1]; has = true; i++; continue; }
    if (c === '$' && input[i + 1] === '(' || c === '`') {
      // command substitution: capture its body (balanced parens / matching backtick)
      let j = i + (c === '`' ? 1 : 2), depth = 1;
      const start = j;
      // its output is unknown here: a `$` placeholder keeps the token visible (it used to be empty or missing)
      cur += '$'; has = true;
      if (c === '`') { while (j < input.length && input[j] !== '`') j++; subs.push(input.slice(start, j)); i = j; continue; }
      for (; j < input.length && depth; j++) { if (input[j] === '(') depth++; else if (input[j] === ')') depth--; }
      subs.push(input.slice(start, j - 1)); i = j - 1; continue;
    }
    if (c === '"') {
      let j = i + 1;
      for (; j < input.length && input[j] !== '"'; j++) {
        if (input[j] === '\\' && j + 1 < input.length) { cur += input[++j]; continue; }
        if (input[j] === '$' && input[j + 1] === '(' || input[j] === '`') {
          const open = input[j];
          let k = j + (open === '`' ? 1 : 2), depth = 1;
          const st = k;
          cur += '$';
          if (open === '`') { while (k < input.length && input[k] !== '`') k++; subs.push(input.slice(st, k)); j = k; continue; }
          for (; k < input.length && depth; k++) { if (input[k] === '(') depth++; else if (input[k] === ')') depth--; }
          subs.push(input.slice(st, k - 1)); j = k - 1; continue;
        }
        cur += input[j];
      }
      has = true; i = j; continue;
    }
    if (c === ';' || c === '\n' || c === '|' || c === '&' || c === '(' || c === ')' || c === '{' || c === '}') { endCmd(); continue; }
    if (c === ' ' || c === '\t') { pushTok(); continue; }
    cur += c; has = true;
  }
  endCmd();
  return { commands, subs };
}

/** Strip env assignments and wrappers (with their options) → index of the real program. */
export function programIndex(t) {
  let i = 0;
  while (i < t.length) {
    const w = basename(t[i]);
    if (/^[A-Za-z_]\w*=/.test(t[i])) { i++; continue; }
    if (w === 'timeout') { i++; while (i < t.length && t[i].startsWith('-')) i++; i++; continue; }
    if (WRAPPERS.has(w)) {
      i++;
      while (i < t.length && t[i].startsWith('-')) i += ['-u', '-g', '-n', '-I', '-L', '-P', '-n'].includes(t[i]) ? 2 : 1;
      continue;
    }
    break;
  }
  return i;
}

/** Branch named by a push destination. git also resolves `heads/main` to refs/heads/main (DWIM rule "refs/%s",
 * verified 2026-11-29 with `git push --dry-run origin HEAD:heads/main` → "HEAD -> main"). */
function refName(r) { return r.replace(/^(?:refs\/)?heads\//, ''); }

/** Check one `git push` invocation; `args` = tokens after `push`. */
function checkPush(args, dir, git) {
  // `$B`, `$(…)`, `` `…` `` (placeholder `$`): the pushed ref or option is decided at run time, not here
  if (args.some((a) => a.includes('$'))) return 'git push with shell expansion ($VAR, $(…)) cannot be checked: write the remote, refs and options literally';
  const opts = [];
  const positional = [];
  for (let i = 0; i < args.length; i++) {
    const a = args[i];
    if (PUSH_VALUE_OPTS.has(a)) { i++; continue; }
    if (a.startsWith('-') && a !== '-') opts.push(a); else positional.push(a);
  }
  for (const o of opts) {
    if (o === '--force' || o === '-f' || (/^-[A-Za-z]+$/.test(o) && o.includes('f'))) return 'force push is blocked (use --force-with-lease, only on a feature branch)';
    if (['--mirror', '--all', '--branches', '--prune', '--delete', '-d'].includes(o) || (/^-[A-Za-z]+$/.test(o) && o.includes('d')))
      return `git push ${o} is blocked (can update or delete protected branches)`;
  }
  const refspecs = positional.slice(1);
  const current = () => git(dir, ['symbolic-ref', '--short', '-q', 'HEAD']);
  const checkRefspec = (spec) => {
    if (spec.startsWith('+')) return 'force push via +refspec is blocked';
    if (spec.startsWith(':')) return 'deleting a remote branch is blocked';
    if (spec.includes('*')) return 'wildcard refspecs are blocked';
    let [src, dst] = spec.includes(':') ? spec.split(':') : [spec, undefined];
    if (dst === undefined && (src === 'HEAD' || src === '@') && dir === null) return `pushing ${src} from an unresolved directory cannot be checked: name the branch`;
    if (dst === undefined) dst = src === 'HEAD' || src === '@' ? current() ?? '' : src;
    const name = refName(dst);
    if (PROTECTED.has(name)) return `pushing to ${name} is blocked: work on a feature branch and open a PR`;
    return null;
  };
  if (refspecs.length) {
    for (const s of refspecs) { const r = checkRefspec(s); if (r) return r; }
    return null;
  }
  // Implicit push: resolve what git would push.
  if (dir === null) return 'implicit push from an unresolved directory ($VAR, $(…), cd -) cannot be checked: name the remote and branch';
  const remote = positional[0] ?? (() => { const b = current(); return (b && git(dir, ['config', '--get', `branch.${b}.remote`])) || 'origin'; })();
  const configured = git(dir, ['config', '--get-all', `remote.${remote}.push`]);
  if (configured) {
    for (const s of configured.split('\n')) { const r = checkRefspec(s.trim()); if (r) return `${r} (remote.${remote}.push)`; }
    return null;
  }
  const mode = git(dir, ['config', '--get', 'push.default']) ?? 'simple';
  if (mode === 'nothing') return null;
  if (mode === 'matching') return 'implicit push with push.default=matching can update main: name the branch explicitly';
  const b = current();
  // detached HEAD: git refuses an implicit push. Not a repository at all (a `cd` that failed, so git runs elsewhere): refused
  if (!b) return git(dir, ['rev-parse', '--git-dir']) ? null : 'implicit push from a directory that is not a git repository cannot be checked: name the remote and branch';
  if (PROTECTED.has(b)) return `implicit push from ${b} is blocked: you are on ${b}, use a feature branch`;
  const merge = git(dir, ['config', '--get', `branch.${b}.merge`]);
  if (merge && PROTECTED.has(refName(merge)) && mode !== 'current')
    return `implicit push is blocked: branch ${b} tracks ${refName(merge)}; push with an explicit refspec`;
  return null;
}

/** Windows spelling of a program name (`ENV.EXE` → `env`). Used by check() only, never by programIndex(), which the
 * read-only allowlist shares: there a wider match would widen what read-only agents may run. */
const winName = (x) => basename(x).toLowerCase().replace(/\.exe$/, '');
/** PowerShell parameters accept any unambiguous prefix and `/` as well as `-`. */
const PS_COMMAND = /^[-/](?:c(?:o(?:m(?:m(?:a(?:n(?:d)?)?)?)?)?)?|cwa|commandwithargs)$/i; // -c … -Command, pwsh -CommandWithArgs
const PS_ENCODED = /^[-/](?:ec|e(?:n(?:c(?:o(?:d(?:e(?:d(?:c(?:o(?:m(?:m(?:a(?:n(?:d)?)?)?)?)?)?)?)?)?)?)?)?)?)$/i; // -e, -ec, -enc … -EncodedCommand
const PS_WORKDIR = /^[-/](?:wd|workingdirectory)$/i; // pwsh: the script runs elsewhere
/** A launcher at a command position (also after `=`, `,`, `{`) runs a program from a string or an argument list. */
const OPAQUE = /(?:^|[;&|({=,\n])\s*(?:start-process|saps|start|invoke-expression|iex|invoke-command|icm|call)\b/i;
/** Commands that change the directory in cmd.exe / PowerShell (case-insensitive there; cmd also `cd..`, `cd/d X`). */
const FOREIGN_CD = new Set(['cd', 'chdir', 'pushd', 'popd', 'set-location', 'sl', 'push-location', 'pop-location']);
const isForeignCd = (x) => FOREIGN_CD.has(winName(x)) || /^(?:cd|chdir|pushd|popd)[/.\\]/i.test(x);
/** Tokens back into command lines for a Windows program (cmd, wsl): as Git Bash quotes them (an argument with
 * spaces stays one, a `"` inside was data) and plainly joined (cmd strips the outer quotes of `/c "…"`). Both are
 * checked: an extra candidate only adds blocks. */
const requote = (ts) => ts.map((x) => (/\s/.test(x) || x === '' ? `"${x.replace(/"/g, '')}"` : x)).join(' ');
const lines = (ts) => [...new Set([ts.join(' '), requote(ts)])];

/** Scripts a `powershell`/`pwsh` invocation may run (`args` = tokens after the program): the -Command /
 * -EncodedCommand script (PowerShell joins its arguments with spaces; the re-quoted join is tried too) and, for
 * Windows PowerShell (its positional arguments are a command), the first positional start and every one that follows
 * an option (whose value it may or may not be). Extra candidates only add blocks; capped so nesting stays cheap. */
function psScripts(args, windowsPowerShell) {
  const out = [];
  let end = args.length;
  for (let k = 0; k < args.length; k++) {
    if (PS_COMMAND.test(args[k])) { out.push(args.slice(k + 1).join(' ')); if (args.length - k > 2) out.push(requote(args.slice(k + 1))); end = k; break; }
    if (PS_ENCODED.test(args[k])) { out.push(Buffer.from(args[k + 1] ?? '', 'base64').toString('utf16le')); end = k; break; }
  }
  if (windowsPowerShell) {
    const opt = (x) => /^[-/]/.test(x ?? '');
    const starts = []; // the first positional, then any after an option or after an option's possible value
    for (let k = 0; k < end && starts.length < 4; k++)
      if (!opt(args[k]) && (starts.length === 0 || opt(args[k - 1]) || (opt(args[k - 2]) && !opt(args[k - 1])))) starts.push(k);
    for (const k of starts) out.push(args.slice(k).join(' '));
  }
  return out;
}

/** Check a cmd.exe (`kind` 'cmd') or PowerShell ('ps') script with this parser, rewritten first so that the other
 * shell's syntax cannot hide a push: `\` is a plain character there (paths), line continuations join lines, cmd
 * `%VAR%`/`!VAR!` become the expansion placeholder `$` (refused by checkPush), `^x` → x, `'` is not a quote in cmd;
 * PowerShell `` `x `` → x and a leftover backtick is data. */
function checkForeign(script, kind, { cwd, git, depth }) {
  const s = kind === 'cmd'
    ? script.replace(/\\/g, '/').replace(/\^\r?\n/g, '').replace(/%[^%\s]*%|![^!\s]*!/g, '$').replace(/\^(.)/g, '$1').replace(/'/g, "\\'")
    : script.replace(/\\/g, '/').replace(/`\r?\n/g, '').replace(/`(.)/g, '$1').replace(/`/g, '');
  if (OPAQUE.test(s) && /\bgit/i.test(s)) return 'git started through a launcher (Start-Process, iex, start, call…) cannot be checked: run git directly';
  if (kind === 'ps' && s.split(/[;&|\n]/).some((g) => /\bgit/i.test(g) && /\bpush\b/i.test(g) && /[@(){}]/.test(g)))
    return 'git push with PowerShell expansion (@splat, (expr), {…}) cannot be checked: write the remote and refs literally';
  return check(s, { cwd, git, depth: depth + 1, foreign: true });
}

/** Returns a reason string if the command must be blocked, else null. */
export function check(command, { cwd = process.cwd(), git = runGit, depth = 0, foreign = false } = {}) {
  if (typeof command !== 'string') return null;
  // $'\x67it' spells git; -EncodedCommand hides it; cmd `g^it` hides it; wsl runs a Linux command line
  const words = /\bgit\b|push|\$'|powershell|pwsh|\bcmd\b|\bwsl\b/i;
  const candidate = words.test(command) || words.test(command.replace(/['"\\^`]/g, '')); // g''it, g\it, cm""d
  if (depth > 4) return candidate ? 'command nesting is too deep to check: run git directly' : null;
  if (!candidate) return null;
  const { commands, subs } = lex(stripHeredocs(command));
  for (const s of subs) { const r = check(s, { cwd, git, depth: depth + 1 }); if (r) return r; }
  let dir = cwd;
  for (const t of commands) {
    const i0 = programIndex(t);
    // bash: exact, on the original tokens (`CD x` is not cd on Linux). `cd` changes this shell's directory only when
    // nothing but assignments, `command`, `builtin` or `time` precedes it (`env cd x`, `sudo cd x` run in a child):
    // otherwise, and for pushd/popd, the directory becomes unknown and implicit pushes are refused.
    if (basename(t[i0] ?? '') === 'cd' && !foreign) {
      dir = t.slice(0, i0).every((x) => /^[A-Za-z_]\w*=/.test(x) || ['command', 'builtin', 'time'].includes(x)) ? moveTo(dir, t[i0 + 1]) : null;
      continue;
    }
    if (['pushd', 'popd'].includes(basename(t[i0] ?? '')) || (foreign && isForeignCd(t[i0] ?? ''))) { dir = null; continue; }
    // Windows spellings (`git.exe`, `GIT`, `env.exe`, `SUDO`, `bash.exe`) are matched too: a match that does not run on
    // Linux can only add a block, never remove one. Assignments (`GIT_DIR=/a/b`) and options keep their exact form.
    let i = programIndex(t.map((x) => (x.startsWith('-') || x.includes('=') ? x : winName(x))));
    const name = winName(t[i] ?? '');
    if (name === 'cmd') { // cmd [/switches] /c|/k|/r … runs the rest of the line (also `/d/c`, `/c"…"`, Git Bash `//c`)
      for (let k = i + 1; k < t.length && t[k].startsWith('/'); k++) {
        const m = t[k].match(/\/{1,2}[ckr]/i);
        if (!m) continue;
        for (const line of lines([t[k].slice(m.index + m[0].length), ...t.slice(k + 1)].filter((x, n) => n > 0 || x))) {
          const r = checkForeign(line, 'cmd', { cwd: dir, git, depth });
          if (r) return r;
        }
        break;
      }
      continue;
    }
    if (name === 'powershell' || name === 'pwsh') {
      const pdir = t.slice(i + 1).some((x) => PS_WORKDIR.test(x)) ? null : dir;
      for (const sc of psScripts(t.slice(i + 1), name === 'powershell')) { const r = checkForeign(sc, 'ps', { cwd: pdir, git, depth }); if (r) return r; }
      continue;
    }
    if (name === 'wsl') { // wsl [-d X] [-u X] [--cd X] [-e|--exec|--] command…: the rest runs as a Linux command line
      let k = i + 1;
      let wdir = dir;
      for (; k < t.length && (t[k].startsWith('-') || t[k] === '~'); k++) {
        if (['-e', '--exec', '--'].includes(t[k])) { k++; break; }
        if (t[k] === '~') { wdir = null; continue; }
        if (['-d', '--distribution', '-u', '--user', '--cd', '--shell-type', '--distribution-id'].includes(t[k])) { if (t[k] === '--cd') wdir = null; k++; }
      }
      for (const line of lines(t.slice(k))) { const r = check(line, { cwd: wdir, git, depth: depth + 1 }); if (r) return r; }
      continue;
    }
    if (SHELLS.has(name)) {
      const c = t.indexOf('-c', i);
      if (c > 0 && t[c + 1]) { const r = check(t[c + 1], { cwd: dir, git, depth: depth + 1 }); if (r) return r; }
      continue;
    }
    if (name === 'eval') { const r = check(t.slice(i + 1).join(' '), { cwd: dir, git, depth: depth + 1 }); if (r) return r; continue; }
    if (name !== 'git') continue;
    let gdir = dir;
    i++;
    while (i < t.length && t[i].startsWith('-')) {
      if (t[i] === '-C') { gdir = moveTo(gdir, t[i + 1] ?? '.'); i += 2; continue; }
      i += t[i] === '-c' ? 2 : 1;
    }
    let sub = t[i];
    let rest = t.slice(i + 1);
    if (sub && !GIT_BUILTINS.has(sub) && gdir === null) return `git ${sub} from an unresolved directory: its alias cannot be checked`;
    if (sub && !GIT_BUILTINS.has(sub)) {
      const alias = git(gdir, ['config', '--get', `alias.${sub}`]);
      if (alias) {
        if (alias.startsWith('!')) { const r = check(alias.slice(1) + ' ' + rest.join(' '), { cwd: gdir, git, depth: depth + 1 }); if (r) return r; continue; }
        const at = lex(alias).commands[0] ?? [];
        sub = at[0];
        rest = [...at.slice(1), ...rest];
      }
    }
    if (sub?.toLowerCase() !== 'push') continue; // Git for Windows may run `git PUSH` (case-insensitive file system)
    const r = checkPush(rest, gdir, git);
    if (r) return r;
  }
  return null;
}

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { check } from './guard-bash.mjs';

/** Throwaway repo on `branch`, remote `origin` (never contacted), optional upstream/config. */
function repo(branch, { upstream = branch, config = {} } = {}) {
  const dir = mkdtempSync(join(tmpdir(), 'guard-bash-'));
  const g = (...a) => assert.equal(spawnSync('git', ['-C', dir, ...a]).status, 0, a.join(' '));
  g('init', '-q', '-b', branch);
  g('-c', 'user.email=t@t', '-c', 'user.name=t', 'commit', '-q', '--allow-empty', '-m', 'init');
  g('remote', 'add', 'origin', 'https://example.invalid/repo.git');
  g('config', `branch.${branch}.remote`, 'origin');
  g('config', `branch.${branch}.merge`, `refs/heads/${upstream}`);
  for (const [k, v] of Object.entries(config)) g('config', k, v);
  return dir;
}

const repos = {
  main: repo('main'),
  feat: repo('feat/x'),
  featTracksMain: repo('feat/y', { upstream: 'main' }),
  matching: repo('feat/z', { config: { 'push.default': 'matching' } }),
  remotePush: repo('feat/w', { config: { 'remote.origin.push': 'refs/heads/feat/w:refs/heads/main' } }),
  aliases: repo('feat/a', { config: { 'alias.ship': 'push origin HEAD:main', 'alias.p': '!git push origin main', 'alias.st': 'status' } }),
};
process.on('exit', () => { for (const d of Object.values(repos)) rmSync(d, { recursive: true, force: true }); });

// paths typed into a shell command use `/` (in bash a `\` is an escape, so `C:\Users\…` would not be a path)
const sh = (p) => p.split('\\').join('/');

const blocked = [
  // implicit targets resolved from the repo state
  ['main', 'git push'],
  ['main', 'git push origin'],
  ['main', 'git push origin HEAD'],
  ['main', 'git push -u origin HEAD'],
  ['main', 'git push origin @'],
  ['main', 'git push --force-with-lease'],
  ['main', 'git push --force-with-lease origin HEAD'],
  ['featTracksMain', 'git push'],
  ['featTracksMain', 'git push origin'],
  ['matching', 'git push'],
  ['remotePush', 'git push origin'],
  ['feat', `git -C ${sh(repos.main)} push`],
  ['feat', `cd ${sh(repos.main)} && git push`],
  // Windows spellings of git and of a shell (Git Bash runs them); `CD` is not `cd` on Linux, so the push is from here
  ['feat', 'git.exe push origin main'],
  ['feat', 'GIT push origin main'],
  ['aliases', 'GIT p'], // `p` = `!git push origin main`: no "git"/"push" in lower case for the fast filter
  ['feat', 'bash.exe -c "git push origin main"'],
  ['main', `CD ${sh(repos.feat)}; git push`],
  ['main', `ENV cd ${sh(repos.feat)}; git push`], // a wrapper before cd: the shell's directory does not change
  // Windows wrappers, git sub-command case, cmd.exe and PowerShell (Git Bash runs them)
  ['feat', 'env.exe git push origin main'],
  ['feat', 'SUDO git push origin main'],
  ['feat', 'ENV.EXE FOO=1 git push origin main'],
  ['feat', 'GIT_DIR=/a/b git push origin main'], // an assignment keeps its exact form
  ['feat', 'git PUSH origin main'],
  ['feat', 'cmd /c "git push origin main"'],
  ['feat', 'cmd //c git push origin main'],
  ['feat', 'cmd.exe /C git push origin ma^in'], // ^ escapes a character in cmd.exe
  ['main', 'cmd /c git push'],
  ['feat', 'powershell -Command "git push origin main"'],
  ['feat', 'pwsh -c "git push origin main"'],
  ['feat', 'powershell.exe -NoProfile -ExecutionPolicy Bypass git push origin main'], // positional = -Command
  ['feat', 'powershell -co "git push origin ma`in"'], // ` escapes a character in PowerShell
  ['feat', `powershell -EncodedCommand ${Buffer.from('git push origin main', 'utf16le').toString('base64')}`],
  ['feat', `pwsh -ec ${Buffer.from('cd ..; git push origin HEAD:main', 'utf16le').toString('base64')}`],
  ['feat', `powershell -c "Start-Process git -ArgumentList 'push origin main'"`],
  ['feat', 'cmd /c start git push origin feat/x'], // a launcher: not followed, so blocked
  ['feat', 'powershell -c "cmd /c git push origin main"'],
  // review findings (2026-11-30): cmd/PowerShell syntax must not hide a push
  ['feat', 'cmd /c g^it pu^sh origin main'], // carets on the program: the fast filter must still look
  ['feat', 'B=main cmd /c git push origin %B%'], // cmd expansion = run-time value
  ['feat', 'cmd /v:on /c git push origin !B!'],
  ['feat', `cmd /c "echo ' & git push origin main & echo '"`], // ' is not a quote in cmd
  ['feat', 'cmd /d/c git push origin main'], // concatenated switches
  ['feat', 'cmd /c"git push origin main"'],
  ['feat', 'cmd /c "cd /d D:/main & git push"'], // a cd inside cmd: directory unknown, implicit push refused
  ['feat', "powershell -c 'echo \"a``\"; git push origin main'"], // `` is a literal backtick, not a substitution
  ['feat', "powershell -co 'git push origin ma`in'"], // ` escape reaches PowerShell (single quotes in bash)
  ['feat', "powershell 'git push origin main;' /c"], // positional command before a -c-like token
  ['feat', "pwsh -cwa 'git push origin main'"],
  ['feat', 'powershell -c "git push @a"'], // splatting
  ['feat', `powershell -c 'git push origin ("ma"+"in")'`],
  ['feat', 'wsl git push origin main'],
  ['feat', 'wsl.exe -d Ubuntu -e git push origin main'],
  ['feat', 'wsl -- git push origin main'],
  ['main', `env cd ${sh(repos.feat)}; git push`], // env runs cd in a child: still on main
  ['main', `pushd ${sh(repos.feat)}; git push`], // pushd: directory unknown
  ['feat', 'cd /nonexistent-guard-dir; git push'], // the cd fails: git would push from elsewhere
  // final pass (2026-11-30): natural Windows spellings
  ['feat', `powershell -c '& "C:\\Program Files\\Git\\cmd\\git.exe" push origin main'`], // \ is not an escape there
  ['feat', `cmd /c 'C:\\Git\\cmd\\git.exe push origin main'`],
  ['feat', `cmd /c 'echo "\\" & git push origin main & echo "'`], // "\" does not escape the quote in cmd
  ['feat', 'powershell -NoProfile -ExecutionPolicy Bypass -NonInteractive git push origin main'],
  ['feat', 'powershell -ExecutionPolicy Bypass -WindowStyle Hidden git push origin main'],
  ['feat', 'cmd /c bash -c "git push origin main"'], // the argument with spaces stays one argument
  ['feat', 'wsl -e bash -c "git push origin main"'],
  ['feat', 'wsl sh -c "git push origin main"'],
  ['feat', 'wsl --shell-type login git push origin main'],
  ['feat', 'cmd /c "git push origin ^\nmain"'], // line continuation in cmd
  ['feat', "powershell -c 'git push `\n origin main'"], // line continuation in PowerShell
  ['feat', "g''it p''ush origin main"], // quotes split the words for the fast filter
  ['feat', 'g\\it p\\ush origin main'],
  ['feat', 'cm""d /c g^it pu^sh origin main'],
  ['feat', `powershell -c '$p = Start-Process git -ArgumentList "push origin main" -PassThru'`],
  ['feat', `powershell -c 'if (1) { Start-Process git -ArgumentList $a }'`],
  ['feat', 'cmd /c "cd.. & git push"'], // cmd cd forms: directory unknown
  ['feat', 'cmd /c "cd/d D:/main & git push"'],
  ['feat', 'pwsh -wd /x -c "git push"'],
  // explicit targets and refspecs
  ['feat', 'git push origin main'],
  ['feat', 'git push origin HEAD:main'],
  ['feat', 'git push origin HEAD:refs/heads/main'],
  ['feat', 'git push origin HEAD:heads/main'], // git DWIM "refs/%s" (ecosystem audit 2026-11-29)
  ['feat', 'git push origin feat/x:heads/master'],
  ['feat', 'git push origin feat/x:main'],
  ['feat', 'git push origin feat/x:master'],
  ['feat', 'git push -o ci.skip origin main'],
  ['feat', 'git push --push-option ci.skip origin HEAD:main'],
  ['feat', 'git push --force-with-lease=main:abc123 origin HEAD:main'],
  // force / mass / delete
  ['feat', 'git push --force origin feat/x'],
  ['feat', 'git push -f origin feat/x'],
  ['feat', 'git push -uf origin feat/x'],
  ['feat', 'git push origin +feat/x'],
  ['feat', 'git push --all origin'],
  ['feat', 'git push --branches origin'],
  ['feat', 'git push --mirror origin'],
  ['feat', 'git push --prune origin'],
  ['feat', 'git push origin --delete feat/x'],
  ['feat', 'git push -d origin feat/x'],
  ['feat', 'git push origin :feat/x'],
  ['feat', "git push origin 'refs/heads/*:refs/heads/*'"],
  // wrappers, shells, substitution, paths
  ['feat', 'bash -c "git push origin main"'],
  ['feat', "sh -c 'cd /tmp && git push -f origin feat/x'"],
  ['feat', 'eval git push origin main'],
  ['feat', 'echo "$(git push origin main)"'],
  ['feat', 'x=`git push origin main`'],
  ['feat', '/usr/bin/git push origin main'],
  ['feat', 'sudo -u bot git push origin main'],
  ['feat', 'env GIT_TRACE=1 git push origin main'],
  ['feat', 'GIT_TRACE=1 git push origin main'],
  ['feat', 'timeout 60 git push --force origin feat/x'],
  ['feat', 'git -c core.pager=cat push origin main'],
  ['feat', '(git push origin main)'],
  ['feat', "cat <<'EOF' > notes.md\ntext\nEOF\ngit push origin main"],
  // aliases
  ['aliases', 'git ship'],
  ['aliases', 'git p'],
  // ANSI-C quoting: `\'` does not end $'…' in bash; before the 2026-11-18 hotfix the lexer ended it there, swallowed
  // the next command as quoted text and decoded nothing (bash -n accepts all of these)
  ['feat', `echo $'\\''; git push --force origin feat/x; echo "'"`],
  ['feat', `echo $'\\''; git push origin main #'`],
  ['feat', "git push origin $'ma\\x69n'"],
  ['feat', "git push origin $'main'"],
  ['feat', "git push $'--force' origin feat/x"],
  ['feat', "$'\\x67it' $'\\x70\\x75sh' origin main"],
  ['feat', "bash -c $'git push --force origin main'"],
  ['feat', "git push $'\\455\\455force' origin feat/x"], // octal > 0377: bash keeps the low byte, \455 = '-'
  // values the guard cannot see: command substitution and parameters in push arguments
  ['feat', 'git push origin $(echo main)'],
  ['feat', 'git push origin "$(echo main)"'],
  ['feat', 'git push origin `echo main`'],
  ['feat', 'git push $(echo --force) origin feat/x'],
  ['feat', 'B=main; git push origin $B'],
  ['feat', 'git push origin "${B}"'],
  // directory decided at run time: implicit or HEAD pushes cannot be resolved (`cd $(…)` was a regression of the
  // placeholder above; `cd "$HOME"`, `cd -` were already unchecked)
  ['main', 'cd $(git rev-parse --show-toplevel) && git push'],
  ['main', 'git -C "$(pwd)" push'],
  ['main', 'cd "$HOME" && cd - && git push'],
  ['main', 'cd ~/repo && git push origin HEAD'],
  ['aliases', 'git -C "$(pwd)" ship'],
];
const allowed = [
  ['feat', 'env.exe git push origin feat/x'],
  ['feat', 'GIT_DIR=/a/b git status'],
  ['feat', 'cmd /c "git push origin feat/x"'],
  ['main', 'cmd /c dir'],
  ['feat', 'powershell -c "git push origin feat/x"'],
  ['main', 'powershell -c "Get-ChildItem; git status"'],
  ['main', 'pwsh -File build.ps1'], // pwsh runs a file positionally, not a command
  ['main', `powershell -EncodedCommand ${Buffer.from('Get-Date', 'utf16le').toString('base64')}`],
  ['feat', 'pwsh -c "git push origin feat/start-page"'], // launcher words only count at a command position
  ['feat', 'pwsh -c "npm start; git push origin feat/x"'],
  ['main', 'powershell -c "Start-Process notepad"'],
  ['feat', 'wsl git push origin feat/x'],
  ['main', `command cd ${sh(repos.feat)} && git push`], // command/builtin keep cd in this shell
  ['main', 'cmd /c "echo it\'s fine"'],
  ['feat', 'powershell -NoProfile -ExecutionPolicy Bypass git push origin feat/x'],
  ['feat', 'cmd /c bash -c "git push origin feat/x"'],
  ['main', 'wsl -e bash -c "git status"'],
  ['feat', `powershell -c '& "C:\\Program Files\\Git\\cmd\\git.exe" push origin feat/x'`],
  ['feat', 'git push'],
  ['feat', 'git push origin'],
  ['feat', 'git push -u origin HEAD'],
  ['feat', 'git push -u origin feat/x'],
  ['feat', 'git push --force-with-lease origin feat/x'],
  ['feat', 'git push -o ci.skip origin feat/x'],
  ['feat', 'git push origin --tags'],
  ['feat', 'git push origin feat/x:feat/x-backup'],
  ['aliases', 'git st'],
  ['main', 'git status && git diff'],
  ['main', 'git fetch origin main && git merge --no-edit FETCH_HEAD'],
  ['main', 'git log --oneline main..HEAD'],
  ['main', 'npm run build'],
  ['main', 'echo "git push origin main"'],
  ['main', "grep -n 'git push origin main' docs/x.md"],
  ['main', 'rg "push.*main" .claude'],
  ['main', "python3 - <<'EOF'\ns = 'git push --dry-run origin HEAD:main'\nEOF"],
  ['main', "cat > f.md <<EOF\n  git push --force origin main\nEOF"],
  // ANSI-C strings and substitutions outside `git push` stay allowed
  ['main', "printf $'a\\tb\\n'"],
  ['main', "echo $'it\\'s'"],
  ['feat', "git push origin feat/x && echo $'done\\n'"],
  ['main', "IFS=$'\\n'; git log --oneline -3"],
  ['main', 'git log $(git merge-base HEAD origin/main)..HEAD'],
  ['main', 'echo "branch: $(git rev-parse --abbrev-ref HEAD)"'],
  ['feat', 'cd $(git rev-parse --show-toplevel) && git push origin feat/x'],
  ['feat', 'cd "$HOME" && git status'],
  ['main', 'git -C "$(pwd)" log -1'],
];

for (const [r, c] of blocked) test(`blocks [${r}] ${c.split('\n').join(' ⏎ ')}`, () => assert.ok(check(c, { cwd: repos[r] }), c));
for (const [r, c] of allowed) test(`allows [${r}] ${c.split('\n').join(' ⏎ ')}`, () => assert.equal(check(c, { cwd: repos[r] }), null, c));

test('nesting deeper than the parser follows is refused when it may hide a push', () => {
  assert.ok(check('git push origin feat/x', { cwd: repos.feat, depth: 5 }));
  assert.equal(check('ls -la', { cwd: repos.feat, depth: 5 }), null);
  const deep = (n) => (n === 0 ? 'git push origin main' : `bash -c ${JSON.stringify(deep(n - 1))}`);
  assert.ok(check(deep(6), { cwd: repos.feat }));
});

test('hook process (bash-policy.mjs): exit 2 on a blocked push (cwd from the payload), 0 otherwise', () => {
  const hook = fileURLToPath(new URL('./bash-policy.mjs', import.meta.url));
  const run = (command, cwd) =>
    spawnSync(process.execPath, [hook], { input: JSON.stringify({ tool_name: 'Bash', cwd, tool_input: { command } }) });
  assert.equal(run('git push', repos.main).status, 2);
  assert.equal(run('git push', repos.feat).status, 0);
  assert.equal(run('git push origin main', repos.feat).status, 2);
  // the push guard applies to sub-agents too, whatever their type
  assert.equal(spawnSync(process.execPath, [hook], { input: JSON.stringify({ agent_type: 'frontend-specialist', cwd: repos.feat, tool_input: { command: 'git push origin main' } }) }).status, 2);
});

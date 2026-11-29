import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { reason } from './readonly-bash.mjs';

const allowed = [
  'rg -n "export function resolveSeoPath" src',
  'rg "=>" src/lib/filters.ts | head -5',
  'grep -rn "a > b" docs',
  'ls -la .claude && wc -l CLAUDE.md',
  'git log --oneline -5',
  'git diff origin/main...FETCH_HEAD --stat',
  'git show HEAD:package.json | jq .scripts',
  'git fetch origin pull/319/head',
  'git fetch origin main',
  'git branch -a',
  'git branch --contains HEAD',
  'git config --get remote.origin.url',
  'git status 2>&1',
  'git log 2>/dev/null | head',
  'npm run -s data:coverage -- jujutsukaisen',
  'npm run test:ci-scope',
  'npm run claude:validate',
  'npm ls react',
  'npm audit --omit=dev',
  'npx tsc --noEmit -p tools/social-engine/tsconfig.json',
  'node --test .claude/hooks/guard-bash.test.mjs',
  'node scripts/validate-claude-config.mjs',
  'find src -name "*.ts" -newer package.json',
  "sed -n '1,40p' src/seo/metadata.ts",
  "awk '{print $1}' package.json",
  'cd src && ls',
  'echo "$(git rev-parse HEAD)"',
  'bash -c "git status"',
  // read-only forms of programs that also have write/exec options (2026-11-18)
  "sed -n '/start/,/end/p' f",
  "sed 's/^/  /' f",
  "sed -E 's#a/b#c#g' f",
  "sed 's/;/,/g' f",
  "sed -n -e '1,3p' -e '9q' f",
  "sed '/^#/d' f",
  'sort -k2 -t, a | uniq -c | sort -rn',
  'uniq -f 2 f',
  'xxd -l 64 f',
  'tree -L 2 src',
  'git -C tools log -1',
  'git fetch -u origin main',
  'git grep -n foo',
  'LC_ALL=C npm run validate:data', // was `FOO=1 …`: since 2026-11-29 only allowlisted variables (SAFE_ENV) may be set
  'export LANG=C',
  'rg --pre-glob "*.ts" foo src',
  // sed scripts in every option form, read-only only
  "sed -e 's/a/b/g' file",
  "sed -ne '1,3p' file",
  "sed -ne'1,3p' file",
  "sed -e's/a/b/g' file",
  "sed -nEe's/(a)/\\1/p' file",
  "sed --expression='1,3p' file",
  "sed --expression '1,3p' file",
  "sed -n -e '1p' -e '/x/p' -e '$p' file",
  "sed -n -l 80 'l' file",
  "sed -s -n '1p' a b",
  "sed -n -- '1,3p' file",
  "sed --quiet --regexp-extended 's/a+/b/p' file",
  // options next to the dangerous ones stay allowed
  'sort --numeric-sort --check a',
  'git grep --count --or -e a -e b',
  'git fetch --update-head-ok origin main',
  'tree -fL 2 src',
  // `$` that the shell does not expand
  "sed -n '$p' f",
  'rg -n "foo$" src',
  'grep -E "^a$|b$" f',
  'echo "cost: \\$5"',
  'git log --format="%H %s" -3',
  // braces the shell does not expand
  'find src -name "*.{ts,tsx}"',
  "rg -g '*.{ts,tsx}' foo src",
  '{ git log -1; }',
];
const blocked = [
  'echo hi > file.txt',
  'cat a >> b',
  'git log > log.txt',
  'tee out.txt < in',
  "sed -i 's/a/b/' src/x.ts",
  "sed -ni 's/a/b/p' x",
  'find . -name "*.tmp" -delete',
  'find . -exec rm {} \\;',
  'rm -rf dist',
  'mv a b',
  'touch x',
  'git commit -m x',
  'git add .',
  'git checkout -b x',
  'git push -u origin feat',
  'git reset --hard',
  'git stash',
  'git branch new-branch',
  'git branch -D old',
  'git tag v1',
  'git config user.name x',
  'git fetch origin pull/1/head:pr-1',
  'git diff --output=x.patch',
  'npm install lodash',
  'npm ci',
  'npm run build',
  'npm run seo:slugs',
  'npm run social:next',
  'npm audit fix',
  'npx prettier --write .',
  'node -e "require(\'fs\').writeFileSync(\'x\',\'y\')"',
  'python3 -c "open(\'x\',\'w\')"',
  'curl -X POST https://example.com',
  'bash -c "echo x > y"',
  'echo "$(touch x)"',
  "awk '{print > \"out\"}' f",
  'sudo ls',
  "cat > f.md <<'EOF'\nhello\nEOF",
  'ls && rm x',
  // indirect writes through allowed programs (2026-11-18)
  'sort -o out.txt src/a.ts',
  'sort -uo out a',
  'sort --output=x a',
  'uniq in.txt out.txt',
  "sed -n 'w out.txt' f",
  "sed -n -e '1w /tmp/x' f",
  "sed 's/a/b/w out' f",
  "sed '1r /etc/hosts' f",
  'sed -f script.sed f',
  'xxd a.bin b.hex',
  'tree -o out.txt',
  // command execution through allowed programs (git -c verified to run commands in `status` and `diff`)
  "sed '1e touch x' f",
  "git -c core.fsmonitor='touch /tmp/x' status",
  "git -c diff.external='touch /tmp/x' diff",
  'git --config-env=core.pager=X log',
  'git log -p --ext-diff',
  "git fetch --upload-pack='touch /tmp/x' /tmp/repo",
  "git ls-remote -u 'touch x' /tmp/r",
  'git grep -Oless foo',
  "GIT_EXTERNAL_DIFF='touch x' git diff",
  'env GIT_PAGER=x git log',
  'export GIT_EXTERNAL_DIFF=x; git diff',
  'GIT_EXTERNAL_DIFF=x; git diff',
  "PAGER='touch y' git log",
  'NODE_OPTIONS=--require=./x.js npm run validate:data',
  "rg --pre 'touch /tmp/x' foo src",
  'rg --pre=sh foo src',
  "sort -S 1 --compress-program='touch' a",
  'GIT_CONFIG_KEY_0=core.fsmonitor git status',
  'HOME=/tmp/h git status',
  'XDG_CONFIG_HOME=/tmp/h git log',
  'git --exec-path=/tmp/bin status',
  // sed: script attached to -e / -ne (2026-11-18 hotfix). Before it, the attached script was ignored and the input
  // file name was checked as the script, so a file named `p`, `1p` or `d` (it need not exist: GNU sed opens `w`
  // files while parsing) made these pass.
  "sed -e'w /tmp/x' p",
  "sed -ne'w /tmp/x' p",
  "sed -ne'1w /tmp/x' 1p",
  "sed -e's/a/b/w /tmp/x' p",
  "sed -ne'1e touch /tmp/x' d",
  "sed -nEe'w /tmp/x' p",
  "sed --expression='w /tmp/x' p",
  "sed --expression 'w /tmp/x' p",
  "sed -n -e '1p' -e 'w /tmp/x' p",
  "sed -n -e'1p' -e'w /tmp/x' p",
  "sed -nf script.sed p",
  'sed --file=script.sed p',
  'sed --file script.sed p',
  "sed --expr='w /tmp/x' p",
  "sed -n -x '1p' p",
  "sed -n --follow-symlinks '1p' p",
  'sed -n',
  "sed -n -e",
  "sed -n -- 'w /tmp/x' p",
  // unambiguous long-option abbreviations (GNU getopt, git parse-options) and grouped short options, each verified
  // to write or execute with the real program
  'sort --outp=/tmp/x a',
  'sort --compress-prog=touch a',
  "git fetch --upload-p='touch x' /tmp/r",
  "git ls-remote --upload='touch x' /tmp/r",
  'git grep --open-files=touch foo',
  'tree -fo out.txt src',
  // parameter expansion: the hook sees `$P`, the shell runs its value (verified: `P='w FILE'; sed -n "$P" f` writes)
  "P='w /tmp/x'; sed -n \"$P\" f",
  'sed -n $P f',
  'sort $O a',
  'sort "${O}" a',
  'x=foo; rg $x src',
  'git log -1 "$@"',
  // brace expansion: the lexer splits at `{`, bash expands (verified: `sort a {-o FILE,/bin/cat}` writes FILE)
  'sort a {-o/tmp/x,/bin/cat}',
  'sort a -{o/tmp/x,u}',
  'echo {1..3}',
  // command substitution as the program (the lexer produced an empty, never-checked program name) and ANSI-C quoting
  '$(echo rm) -rf dist',
  '"$(echo touch)" x',
  '$(echo sort) -o/tmp/x a',
  `echo $'\\''; rm -rf dist; echo "'"`,
  "sort a $'-o/tmp/x'",
];

allowed.push('node --test .claude/hooks/a.test.mjs scripts/b.test.mjs', 'node --test --test-name-pattern guard .claude/hooks/x.test.mjs',
  'node --test --test-reporter=dot x.test.mjs', 'cat .env.example', 'npm run claude:docs -- search --prefix words', 'npx tsc --noEmit -p tsconfig.json');
// security-devops review 2026-11-28: writes/exec through allowed programs, .env reads
blocked.push('node --test --import "data:text/javascript,1" x.test.mjs', 'node --test --require ./x.cjs x.test.mjs',
  'node --test --test-reporter-destination=/tmp/x x.test.mjs', 'node --test --test-reporter=./evil.mjs x.test.mjs', 'node --test evil.mjs',
  'npx tsc --noEmit --incremental --tsBuildInfoFile /tmp/x', 'npx tsc -b --outDir /tmp/x', 'cat .env', 'rg KEY .env.local', 'head -1 ./.env',
  'grep x .env.production', 'cat < .env', 'npm run claude:bench --script-shell=/tmp/x', 'npm --prefix /tmp run claude:bench',
  'npm_config_script_shell=/tmp/x npm run claude:bench', 'npm -w x run claude:bench');
// ecosystem audit 2026-11-29: command execution verified with scratch fixtures under the former policy
blocked.push(`awk 'BEGIN{print "touch x" | "sh"}'`, `awk 'BEGIN{printf "id" |& "sh"}'`, 'awk -f prog.md /dev/null',
  'awk --file=prog.md f', 'awk -E prog f', 'awk -i inc f', 'awk -o out.txt 1 f', `awk '@load "x"'`, `awk -e 'BEGIN{system("id")}'`,
  `awk -- 'BEGIN{print 1 > "out"}'`, 'BASH_ENV=p.md bash -c "ls"', 'ENV=p.md sh -c ls', 'RIPGREP_CONFIG_PATH=rg.md rg foo .',
  'export RIPGREP_CONFIG_PATH=x; rg foo', 'set -a; BASH_ENV=p.md; bash -c ls', 'PATH=.claude/skills/x ls', 'LD_PRELOAD=x.so ls',
  'AWKPATH=. awk 1 f', 'FOO=1 npm run validate:data', 'date -s 2020-01-01',
  // security-devops review of this change (2026-11-29)
  `awk 'BEGIN{print "a;b" > "/x/y"}'`, `awk 'BEGIN{print "}" > "f"}'`, `awk 'BEGIN{print "a",\n"b" > "f"}'`,
  'printf -v BASH_ENV %s p.md; export BASH_ENV; bash -c ls', 'printf -vBASH_ENV x', 'export BASH_ENV', 'set -a',
  'set -o allexport', 'bash --rcfile p.md -i -c ls', 'bash --init-file p.md -c ls', 'sh -l -c ls',
  // configuration-reviewer (2026-11-29): awk line continuation
  `awk 'BEGIN { r = system \\\n("id") }'`, `awk 'BEGIN { system\t\\\n("id") }'`, `awk 'BEGIN { sys\\\ntem("id") }'`,
  `awk 'BEGIN { f = "system"; print f }'`,
  'npx tsc -b .claude/skills/x/any.json', 'npx tsc --noEmit --project=x.json', 'LC_ALL=/x sort a', 'TZ=:/etc/x date', 'date --set=2020-01-01', 'file -C -m magic.md');
allowed.push(`awk '$3 > 100 || $1 == "x" {print $1}' f`, "awk -F: -v n=2 '{print $n}' /etc/passwd", "awk -F, '{print NF}' a.csv",
  'LC_ALL=C sort a', 'TZ=UTC date', 'date +%F', 'file package.json', 'set -euo pipefail', 'bash -c "git log -1"',
  'npx tsc -b tsconfig.app.json', 'npx tsc --noEmit -p scripts/tsconfig.json', `printf '%s\\n' a`);
for (const c of allowed) test(`allows: ${c}`, () => assert.equal(reason(c), null, c));
for (const c of blocked) test(`blocks: ${c.split('\n').join(' ⏎ ')}`, () => assert.ok(reason(c), c));

test('bash-policy.mjs applies the read-only policy only to read-only agents', () => {
  const hook = fileURLToPath(new URL('./bash-policy.mjs', import.meta.url));
  const run = (agent_type, command) =>
    spawnSync(process.execPath, [hook], { input: JSON.stringify({ agent_type, tool_input: { command } }) }).status;
  for (const a of ['Plan', 'security-devops', 'lightweight-research', 'configuration-reviewer', 'configuration-manager']) {
    assert.equal(run(a, 'touch /tmp/x'), 2, a);
    assert.equal(run(a, 'git log -1'), 0, a);
  }
  assert.equal(run('frontend-specialist', 'echo hi > /tmp/allowed-for-writers'), 0);
  assert.equal(run(undefined, 'npm run build'), 0); // main session: only the push guard
  // read-only report scripts of the auto-config system; their writing counterparts stay blocked
  for (const a of ['configuration-reviewer', 'configuration-manager']) {
    assert.equal(run(a, 'npm run claude:docs -- search hooks'), 0, a);
    assert.equal(run(a, 'npm run -s claude:bench'), 0, a);
    assert.equal(run(a, 'npm run claude:validate'), 0, a);
    for (const c of ['npm run claude:docs:sync', 'npm run claude:docs:lock', 'npm run claude:posture:update',
      'node .claude/skills/auto-config/scripts/docs-rag.mjs sync', 'node .claude/hooks/posture.mjs --write',
      'echo x > CLAUDE.md', "sed -i 's/a/b/' .claude/settings.json", 'git commit -am x']) assert.equal(run(a, c), 2, `${a}: ${c}`);
  }
  assert.equal(spawnSync(process.execPath, [hook], { input: 'not json' }).status, 2); // fail closed
});

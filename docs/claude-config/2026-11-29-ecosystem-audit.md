# Claude Code ecosystem audit — 2026-11-29

Run through `/auto-config` (audit → update → optimize) on base `f1b3d97` (`main`), Claude Code 2.1.332, Node 22.23,
Cloud container (Linux). Owner approvals for protected files were given in the session (hooks, `settings.json`,
reviewer + `auto-config` skill, maintenance workflow). Reports: `STATUS` per policy §8.

## A. Summary

- **Architecture**: kept. Skill-first orchestration in the main session + isolated specialists is the right fit for
  every workflow examined; no `skills:` preload, no `Skill` tool, no new agent or skill (§B).
- **Security**: audit 6 high (5 fixed; SEC-02 open, owner-only), 2 medium, 2 low; the independent reviews of this
  change found 5 more high in the read-only policy (one a regression of the first awk fix) + 4 low: all fixed except
  where marked open in §E. Every fix has regression cases that fail on the code before it (`claude:validate` 441
  tests). The Bash policy remains a guard-rail, not a sandbox. Windows: `.gitattributes` proposal.
- **Context**: −229 chars always-loaded (two over-long descriptions), estimate in chars, not tokens.

## B. Agent ↔ skill architecture

Docs: sub-agents.md#preload-skills-into-subagents (sha `ea4073e89b1c`), skills.md#pre-approve-tools-for-a-skill
(`1397959cc863`). Every repo agent has an explicit `tools:` without `Skill`, so agents cannot invoke skills; they
read `SKILL.md`/references when told. `skills:` would inject the full skill body at every delegation.

| Agent | Skill | Current flow | Decision | Reason |
|---|---|---|---|---|
| seo-growth-engineer | seo-opportunities | skill in main session, report; agent implements fixes | skill-first, KEEP | fork would give the report Edit/Write; preload ≈3k chars on every SEO delegation |
| map-engineer | optimize-map | skill diagnoses/classifies in main, agent implements | skill-first, KEEP | preload duplicates `maps.md` + agent body |
| qa-performance-engineer | optimize-performance | skill = baseline→change→measure loop; agent measures | skill-first, KEEP | agent is used standalone for QA too |
| anime-data-curator | enrich / add-anime-world / sync-translations | skills own priorities, manifest, batches; curator gets one batch | skill-first, KEEP | 3 skills (2.7k/6.8k/1.8k) share one agent; preloading orchestration it cannot act on is a net loss |
| 3d-world-engineer | create-3d-location | skill (7.3k) runs ledger/references/plan; agent builds iterations | skill-first, KEEP; description trimmed | references/rights need the orchestrator (agent has no web tool) |
| lightweight-research | analyze-data-coverage | `context: fork` + `agent:` (Haiku, `omitClaudeMd`) | KEEP (only fork) | cheap and read-only both fit |
| configuration-manager / -reviewer | auto-config | skill orchestrates manager → gate → reviewer → commit | KEEP; review scope fixed | independence kept: the manager cannot touch reviewer, skill, policy, hooks |
| frontend-specialist, social-engine-specialist, security-devops | — | rules carry the knowledge | KEEP | a skill would be a component without benefit (policy §3.5) |

No workflow converted to agent-first: each would need a preload (context cost on every delegation) or the `Skill`
tool (new privilege, route to side-effect skills) without a measured gain. `disable-model-invocation` rejected for
add/enrich/create-3d (natural-language triggers by design, owner gates already inside). AGENTS.md: no other
assistant is used in the repo; with CLAUDE.md present it would load only via `@AGENTS.md` — not created.

## C. Components

| Component | Verdict | Change |
|---|---|---|
| 9 agents (all but below) | KEEP | — |
| 3d-world-engineer | OPTIMIZE | description 308 → 223 chars (manager) |
| configuration-reviewer | PROPOSAL → applied | reviews the working tree vs base (status incl. untracked, `git diff <base> -M`, untracked files) instead of `<base>...HEAD`, which hid every uncommitted change at review time |
| 9 skills (all but below) | KEEP | — |
| create-3d-location | OPTIMIZE | description 356 → 212 chars + `evals/triggers.json` (7 should + 7 should-not queries; **not run**: routing not measured) (manager) |
| auto-config | PROPOSAL → applied | step 4 records `state-fingerprint`, step 5 re-checks it before committing (different → re-review) |
| CLAUDE.md, 11 rules | KEEP | no duplication beyond intentional safety reminders; globs validated |
| bash-policy.mjs | KEEP | — |
| readonly-bash.mjs | FIXED | env assignments, `export`, `set` by allowlist; `printf -v`; awk option allowlist, no pipe/`system`/`@`, `>` after print, `\`-newline joined; shells only `-c`; `npx tsc` projects = repo tsconfigs; `date -s`, `file -C` |
| config-path-guard.mjs | FIXED | refuses `package.json`/`tsconfig*.json`…; strict frontmatter shape, duplicate keys; quoted `"Agent"` grant |
| guard-bash.mjs | FIXED | `heads/main` destination |
| posture.mjs | FIXED | hook signature includes every handler field (`onFailure`, `args`, `if`, `async`, `timeout`…) |
| settings.json | FIXED | `"onFailure": "block"` on both PreToolUse hooks |
| claude-config-maintenance.yml | CHANGED | weekly schedule + Windows `claude:validate` job |

## D. Benchmark (static, `npm run -s claude:bench -- --base f1b3d97`)

| Metric | Before | After | Δ | Kind |
|---|---|---|---|---|
| startup chars (CLAUDE.md + listing) | 15500 | 15271 | −229 | measured chars |
| skill/agent listing chars | 4710 | 4481 | −229 | measured chars |
| agent prompt chars (all agents) | 25247 | 25676 | +429 | measured chars (reviewer, loaded only in `/auto-config`) |
| skill body chars (all skills) | 31452 | 31892 | +440 | measured chars (auto-config body, loaded only when invoked) |
| agents / skills / rules | 11 / 10 / 11 | same | 0 | measured |
| writers / read-only / confined / MCP tools | 8 / 4 / 1 / 4 | same | 0 | measured |
| allow / ask / deny rules, hooks | 22 / 9 / 16, 2 | same | 0 | measured |
| tokens | — | — | — | **not measured** (chars/4 is an estimate; no live `claude -p` run was authorised) |

## E. Security findings (all verified with scratch fixtures, never on production files)

| Sev | Component | Evidence | Fix |
|---|---|---|---|
| HIGH | readonly-bash (all read-only agents + manager) | `awk 'BEGIN{print "touch m" \| "sh"}'` and `awk -f FILE` created marker files | awk option allowlist; program refuses `\|` (not `\|\|`), `print … >`, `system(`, `getline`, `fflush`, `@` |
| HIGH | readonly-bash | `BASH_ENV=f bash -c ls` sourced f; `RIPGREP_CONFIG_PATH=f rg` ran `--pre=sh`; denylist missed `PATH`, `LD_PRELOAD`, `ENV`, `AWKPATH`, `set -a` + bare assignment | assignments allowed only for `LC_*`, `LANG(UAGE)`, `TZ`, `NO_COLOR`, `FORCE_COLOR`, `TERM`, `COLUMNS`, `LINES` (`FOO=1 npm run …` now refused: deliberate) |
| HIGH | config-path-guard + readonly-bash (manager) | manager could write `.claude/skills/x/package.json`; `cd .claude/skills/x && npm run claude:validate` ran its script; a written `tsconfig.json` + `npx tsc -b <it>` emits anywhere | manager may not write `package(-lock).json`, `npm-shrinkwrap.json`, `[jt]sconfig*.json`, `deno.json(c)`, `bunfig.toml` |
| HIGH | settings.json hooks | a syntax error or missing export in a guard module → node exit 1 → non-blocking (hooks.md#exit-code-output) | `"onFailure": "block"` (hooks.md#block-the-action-when-a-hook-fails, v2.1.295+; installed 2.1.332); posture now records it |
| HIGH | configuration-reviewer | `git diff <base>...HEAD` reviewed before the commit (SKILL step 4 → 5) shows nothing uncommitted or untracked | working-tree review + fingerprint binding review → commit |
| MEDIUM | guard-bash (every caller) | `git push --dry-run origin HEAD:heads/main` → `HEAD -> main` (DWIM `refs/%s`); the guard allowed it | destination normalised with `^(refs/)?heads/` |
| MEDIUM | config-path-guard | CRLF, BOM, `"tools": Agent`, block scalars passed with `Agent`+`bypassPermissions`; validator and posture did catch them later | frontmatter must be LF, no BOM, validator subset only |
| HIGH (open) | `main` (SEC-02) | GitHub branches API 2026-11-29: `main` `protected: false` (counts rulesets too) | owner applies `docs/SECURITY_SEC-02.md` phase A; phase B only after the State Bot bypass is in the ruleset |
| LOW | readonly-bash | `date -s` (root containers) sets the clock; `file -C` writes `.mgc` | refused |
| LOW (open) | npx in a checkout without `node_modules` | `npx tsc` non-interactive may fetch the registry package `tsc` | proposal: refuse `npx` when `node_modules/.bin/<tool>` is missing |
| HIGH | readonly-bash — review round 1 (security-devops) | the first awk fix `\bprint…[^;{}\n]*>` let `print "a;b" > f`, `print "}" > f`, `print "a",⏎"b" > f` write (regression vs `print[^|]*>`); `printf -v BASH_ENV …; export BASH_ENV; bash -c ls`; `set -a`; `bash --rcfile f -i -c ls`, `sh -l -c`; `npx tsc -b any.json` | `>` anywhere after print; `printf -v`, `export`, `set` allowlisted; only `<sh> -c STRING`; tsc projects = repo tsconfigs |
| HIGH | readonly-bash — review round 2 (configuration-reviewer) | `awk 'BEGIN{system \⏎("true")}'` executed under the live hook (awk line continuation) | `\`-newline removed before matching, `system` refused as a word |
| LOW | review rounds | `LC_ALL=/dir`, `TZ=:/path` read files; duplicate frontmatter keys; quoted `"Agent"` grant (caught later by the validator); posture ignored `if`/`async`/`timeout` on hooks | fixed |
| LOW (open) | auto-config step 4-5 | the reviewer cannot run `state-fingerprint` itself (read-only policy): the main session binds review → commit | by design; optional: add the script to `NODE_SCRIPTS` |
| INFO | nested subagents | sub-agents.md#let-subagents-spawn-their-own-subagents: on by default (3 layers); repo agents cannot (no `Agent`), built-in general-purpose can | not changed (owner chose not to set `CLAUDE_CODE_MAX_SUBAGENT_SPAWN_DEPTH`) |
| INFO | PreSkillShellCommand (v2.1.332) | PreToolUse does not see skill `!` commands; no repo skill uses them, the guard refuses new ones | none |

Checked and not a finding: git rejects abbreviated diff options (`--outp=`), `npm run claude:docs -- sync|lock`
is refused by `--read-only`, the bench reads untracked files, the validator fails closed on every non-subset YAML.
The Bash policy is an allowlist guard-rail, not a sandbox: the ruleset (SEC-02) and CODEOWNERS review remain the
boundary.

## F. Compatibility

| Surface | Status |
|---|---|
| Cloud, single repo | **tested**: hooks active (the live guard blocked a fixture `git push … main`), all checks run here |
| Local CLI (Linux/macOS) | documented, same commands; not separately tested |
| Windows | **not verified**; weekly CI job added. Known issue: no `eol=lf` → with `core.autocrlf=true` agent files are CRLF and `claude:validate` fails; the job checks out with `autocrlf=false` until the owner decides on `.gitattributes` |
| GitHub Actions | workflow YAML parsed; first scheduled run after merge |
| Projects threads | hooks/settings ignored there (documented); CI, posture and CODEOWNERS remain |

## G. Official sources (retrieved 2026-11-29, `npm run claude:docs`)

| Page | sha256 | Sections used | Decision |
|---|---|---|---|
| hooks.md | `2d47606a5192` | exit-code-output, block-the-action-when-a-hook-fails, failed-hooks-on-windows-without-git-bash, command-hook-fields, preskillshellcommand | `onFailure: block`; no exec-form switch (no version note, shell form works) |
| sub-agents.md | `ea4073e89b1c` | preload-skills-into-subagents, let-subagents-spawn-their-own-subagents, resume, api-errors | no preload, no `Skill` tool |
| skills.md | `1397959cc863` | pre-approve-tools, restrict-claude-s-skill-access, frontmatter-reference | `allowed-tools` kept as is |
| permissions.md | `78c17f32b6e4` | special-characters-and-negation, settings-precedence | informative |
| model-config.md | `86383ba8a46d` | model-aliases | `sonnet`/`opus`/`haiku` unchanged |

Drift: 6 pages / 22 sections changed since `docs-lock.json`, all classified (1 actionable). The lock was **not**
re-recorded: owner step `npm run claude:docs:lock`.

## H. Owner steps

1. Apply SEC-02 phase A (`docs/SECURITY_SEC-02.md` §3, §4-bis) — the only boundary that holds for everyone.
2. Decide `.gitattributes`: `/.claude/** text eol=lf` + `/CLAUDE.md text eol=lf` (then drop the `autocrlf` step).
3. `npm run claude:docs:lock` after reading this report.
4. Optional, not done: move the traffic-drop playbook out of `seo-growth-engineer.md` (−1.7k chars per SEO delegation).

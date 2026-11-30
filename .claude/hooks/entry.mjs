/**
 * Entry-point detection for the hook and config scripts (`if (isEntry(import.meta)) { …CLI… }`).
 *
 * `fileURLToPath(import.meta.url) === resolve(process.argv[1])` is wrong when the script is launched through an alias
 * of its path (a symlinked project dir, a Windows 8.3 short name such as `RUNNER~1`, subst/junction, drive-letter
 * case): Node resolves the main module to its real path, argv[1] keeps the alias, the comparison is false and the CLI
 * body never runs. For a PreToolUse guard that is exit 0 with nothing checked: fail open (verified 2026-11-30).
 * `import.meta.main` (Node ≥ 22.18 / 24.2) is authoritative when present; otherwise both sides are compared as real
 * paths (case-insensitively on Windows). Tests: node --test .claude/hooks/entry.test.mjs
 */
import { realpathSync } from 'node:fs';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

/** `meta` is the caller's `import.meta`; `argv1` and `platform` are parameters for tests only. */
export function isEntry(meta, argv1 = process.argv[1], platform = process.platform) {
  if (typeof meta.main === 'boolean') return meta.main;
  if (!argv1) return false;
  const same = (a, b) => (platform === 'win32' ? a.toLowerCase() === b.toLowerCase() : a === b);
  const self = fileURLToPath(meta.url);
  if (same(self, resolve(argv1))) return true;
  try { return same(realpathSync.native(self), realpathSync.native(resolve(argv1))); } catch { return false; }
}

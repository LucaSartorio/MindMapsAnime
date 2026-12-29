#!/usr/bin/env bash
# Puts this checkout on the commit of the installed image, with the social state of today on top: requests are then written
# with exactly the code and data that will carry them out, and see what has been published up to now.
#   at-installed.sh <commit>       (a clean checkout of main with its history; used by the workflow "Social cloud orchestrate")
# Everything is in a function: this very file may change while it runs.
main() {
  set -euo pipefail
  local commit="${1:-}" tip lock
  [[ "$commit" =~ ^[0-9a-f]{40}$ ]] || { echo '✖ a full commit is needed' >&2; exit 2; }
  cd "$(git rev-parse --show-toplevel)"
  [ -z "$(git status --porcelain --untracked-files=no)" ] || { echo '✖ this checkout has changes: not touched' >&2; exit 1; }
  tip="$(git rev-parse HEAD)"
  git merge-base --is-ancestor "$commit" "$tip" || { echo "✖ $commit is not part of this branch" >&2; exit 1; }
  lock="$(git rev-parse HEAD:package-lock.json)"
  git checkout --quiet --detach "$commit"
  git restore --source="$tip" --worktree -- tools/social-engine/{history,catalog,content,publication,analytics}
  [ "$lock" = "$(git rev-parse HEAD:package-lock.json)" ] || npm ci --no-audit --no-fund --ignore-scripts
  echo "✔ code and data of $commit, social state of $tip"
}
main "$@"
exit

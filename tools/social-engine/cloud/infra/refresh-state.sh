#!/usr/bin/env bash
# During a long run of "Social cloud orchestrate": the social state that is on main NOW, on top of the code of the installed
# image (at-installed.sh has put it there). Only the folders of the state, never code. Used between two ticks of one run.
#   refresh-state.sh
set -euo pipefail
cd "$(git rev-parse --show-toplevel)"
if git symbolic-ref --quiet HEAD >/dev/null; then echo "✖ this checkout is on a branch, not on the installed commit: not touched" >&2; exit 1; fi
state=(tools/social-engine/{history,catalog,content,publication,analytics})
git fetch --quiet --no-tags origin main
# Files that came after the installed commit are unknown to it: without this one that has left main would stay.
git clean -fdq -- "${state[@]}"
git restore --source=FETCH_HEAD --worktree -- "${state[@]}"
echo "✔ social state of $(git rev-parse FETCH_HEAD)"

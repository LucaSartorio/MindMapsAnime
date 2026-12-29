# Shared by setup.sh and setup-automation.sh: print every command, run it only with --apply, leave alone what exists.
APPLY=false
[ "${1:-}" = '--apply' ] && APPLY=true

run() {
  printf '%q ' "$@"
  echo
  if $APPLY; then "$@"; fi
}
# make <what> <command that succeeds if it exists> -- <command that creates it>; then CREATED says which of the two it was
make() {
  local what="$1" check=()
  shift
  while [ "$1" != '--' ]; do check+=("$1"); shift; done
  shift
  echo "# $what"
  CREATED=true
  if $APPLY && "${check[@]}" >/dev/null 2>&1; then
    CREATED=false
    echo '  exists already: not touched'
  else run "$@"; fi
}

# Our cleanup rules next to the ones that are there: the registry may hold the images of others, whose rules stay theirs.
clean_registry() {
  local current ours merged dry=()
  ours="$(jq -c . cleanup-policy.json)"
  current="$(gcloud artifacts repositories describe "$REPOSITORY" --location="$REGION" --format=json 2>/dev/null || echo '{}')"
  # The two names dropped are the rules an earlier setup.sh wrote for the whole registry.
  # The API answers with a map, the command wants a list with "name" and { "type": … }.
  merged="$(jq -c --argjson ours "$ours" '[(.cleanupPolicies // {}) | to_entries[] | .value + {name: .key, action: {type: .value.action}} | del(.id)]
    | map(select(.name as $n | ($ours | all(.name != $n)) and $n != "keep-the-last-three" and $n != "delete-after-thirty-days")) | . + $ours' <<<"$current")"
  if [ "$(jq '(.cleanupPolicies // {} | keys) - ($ours | map(.name)) | length' --argjson ours "$ours" <<<"$current")" != 0 ] && [ "$(jq '.cleanupPolicyDryRun // false' <<<"$current")" = true ]; then
    echo '⚠ this registry has rules of others in trial mode: ours are added, but nothing is deleted until its owner ends the trial (--no-dry-run)' >&2
  else dry=(--no-dry-run); fi
  FILE="$(mktemp)"
  printf '%s\n' "$merged" >"$FILE"
  run gcloud artifacts repositories set-cleanup-policies "$REPOSITORY" --location="$REGION" --policy="$FILE" "${dry[@]}"
}

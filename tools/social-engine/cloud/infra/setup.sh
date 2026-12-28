#!/usr/bin/env bash
# Creates what the cloud worker needs, once, by a person. WITHOUT --apply it only prints the commands.
#   PROJECT=my-project tools/social-engine/cloud/infra/setup.sh            # what would be done
#   PROJECT=my-project tools/social-engine/cloud/infra/setup.sh --apply    # do it: needs the owner's approval
# Run infra/audit.sh first. What already exists is left as it is, its own deletion rules included; this script deletes nothing.
# Costs and free quotas: docs/SOCIAL_CLOUD.md › Costs. No scheduler and no trigger: nothing starts by itself.
set -euo pipefail
cd "$(dirname "$0")"
source ./settings.sh
APPLY=false
[ "${1:-}" = '--apply' ] && APPLY=true
ROOT="$(git rev-parse --show-toplevel)"
COMMIT="$(git rev-parse HEAD)"
IMAGE="$REGION-docker.pkg.dev/$PROJECT/$REPOSITORY/$IMAGE_NAME"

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

if [ -n "$(git status --porcelain -- "$ROOT/src" "$ROOT/public" "$ROOT/tools/social-engine" "$ROOT/package-lock.json")" ]; then
  echo '✖ uncommitted changes: the image must come from a commit' >&2
  $APPLY && exit 1
fi

echo '# 1. APIs (no cost by themselves)'
run gcloud services enable run.googleapis.com artifactregistry.googleapis.com storage.googleapis.com

make '2. Private registry for the image' gcloud artifacts repositories describe "$REPOSITORY" --location="$REGION" -- \
  gcloud artifacts repositories create "$REPOSITORY" --location="$REGION" --repository-format=docker --description='Social engine worker'
if $CREATED; then
  echo '# Old images are removed, the last three always stay'
  run gcloud artifacts repositories set-cleanup-policies "$REPOSITORY" --location="$REGION" --policy=cleanup-policy.json --no-dry-run
else
  echo '⚠ this registry was here before: its cleanup rules stay as they are (cleanup-policy.json was not applied)' >&2
fi

RULES=()
if [ -n "${RETENTION_DAYS:-}" ]; then
  [[ "$RETENTION_DAYS" =~ ^[0-9]+$ ]] || { echo '✖ RETENTION_DAYS must be a number' >&2; exit 2; }
  echo "# Test results are deleted after $RETENTION_DAYS days (owner's choice: without RETENTION_DAYS nothing is deleted)"
  FILE="$(mktemp)"
  printf '{"rule":[{"action":{"type":"Delete"},"condition":{"age":%s,"matchesPrefix":["shadow/","benchmark/","requests/"]}}]}\n' "$RETENTION_DAYS" >"$FILE"
  RULES=("--lifecycle-file=$FILE")
fi
make '3. Private bucket (public access impossible)' gcloud storage buckets describe "gs://$BUCKET" -- \
  gcloud storage buckets create "gs://$BUCKET" --location="$REGION" --default-storage-class=STANDARD --uniform-bucket-level-access --public-access-prevention "${RULES[@]}"
$CREATED || echo '⚠ this bucket was here before: its deletion rules stay as they are (RETENTION_DAYS was not applied)' >&2

make '4. Identity of the worker: no key, no role in the project, only the objects of this bucket' gcloud iam service-accounts describe "$WORKER" -- \
  gcloud iam service-accounts create "$WORKER_NAME" --display-name='Social media worker'
run gcloud storage buckets add-iam-policy-binding "gs://$BUCKET" --member="serviceAccount:$WORKER" --role=roles/storage.objectUser

echo '# 5. Image of this commit (Docker with BuildKit; about 1 GB to upload)'
run gcloud auth configure-docker "$REGION-docker.pkg.dev" --quiet
run docker build --platform linux/amd64 --build-arg "SOURCE_COMMIT=$COMMIT" -f "$ROOT/tools/social-engine/cloud/Dockerfile" -t "$IMAGE:$COMMIT" "$ROOT"
run docker push "$IMAGE:$COMMIT"
REFERENCE="$IMAGE:$COMMIT"
$APPLY && REFERENCE="$(docker inspect --format '{{index .RepoDigests 0}}' "$IMAGE:$COMMIT")"

echo '# 6. The job. It does nothing until someone executes it with a request'
if $APPLY && OWNER="$(gcloud run jobs describe "$JOB" --region="$REGION" --format='value(metadata.labels.managed-by)' 2>/dev/null)" && [ "$OWNER" != 'social-engine-cloud' ]; then
  echo "✖ a job named $JOB exists and was not made by this script: not touched. Choose another name with JOB=…" >&2
  exit 1
fi
run gcloud run jobs deploy "$JOB" --region="$REGION" --image="$REFERENCE" --service-account="$WORKER" \
  --cpu="${CPU:-2}" --memory="${MEMORY:-4Gi}" --tasks=1 --parallelism=1 --max-retries=2 --task-timeout=45m --args=run --labels=managed-by=social-engine-cloud \
  --set-env-vars="SOCIAL_CLOUD_STORE=gs://$BUCKET,SOCIAL_RENDER_CONCURRENCY=${CPU:-2},SOCIAL_MEDIA_THREADS=${CPU:-2},SOCIAL_LOG_FORMAT=json"

$APPLY || echo $'\n(nothing was done: add --apply)'

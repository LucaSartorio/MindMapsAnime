#!/usr/bin/env bash
# Builds the image of this commit, makes a real video with it on this machine, then pushes it. Used by the workflow
# "Social cloud deploy". The heavy layers (system, packages, voice) come from CACHE_DIR, which GitHub keeps for free. Never from the
# registry: leaving Google costs about $0.12 per GB, making them again costs minutes. CACHE_COMPLETE=true: nothing new to keep.
# Needs FINGERPRINT, and what settings.sh needs. The digest goes to GITHUB_OUTPUT.
set -euo pipefail
cd "$(dirname "$0")"
source ./settings.sh
: "${FINGERPRINT:?}"
cd "$(git rev-parse --show-toplevel)"
COMMIT="$(git rev-parse HEAD)"
IMAGE="$REGION-docker.pkg.dev/$PROJECT/$REPOSITORY/$IMAGE_NAME"
CACHE_DIR="${CACHE_DIR:-$(mktemp -d)}"
FROM=()
if [ -f "$CACHE_DIR/index.json" ]; then FROM=(--cache-from "type=local,src=$CACHE_DIR"); fi
SAVE=()
if [ "${CACHE_COMPLETE:-}" != true ]; then SAVE=(--cache-to "type=local,dest=$CACHE_DIR.new,mode=max,ignore-error=true"); fi
OPTIONS=(--builder social --platform linux/amd64 --provenance=false --sbom=false -f tools/social-engine/cloud/Dockerfile --build-arg "SOURCE_COMMIT=$COMMIT"
  "${FROM[@]}" --progress plain)

npm run --silent social:cloud:deploy -- docker-login
docker buildx inspect social >/dev/null 2>&1 || docker buildx create --name social --driver docker-container --driver-opt "image=$BUILDKIT" >/dev/null
docker buildx build "${OPTIONS[@]}" --load -t "$IMAGE:$COMMIT" .
tools/social-engine/cloud/smoke.sh "$IMAGE:$COMMIT"
METADATA="$(mktemp)"
docker buildx build "${OPTIONS[@]}" "${SAVE[@]}" \
  --metadata-file "$METADATA" --push -t "$IMAGE:$COMMIT" -t "$IMAGE:fp-$FINGERPRINT" .
if [ -f "$CACHE_DIR.new/index.json" ]; then rm -rf "$CACHE_DIR" && mv "$CACHE_DIR.new" "$CACHE_DIR"; fi
DIGEST="$(jq -r '."containerimage.digest"' "$METADATA")"
[[ "$DIGEST" =~ ^sha256:[0-9a-f]{64}$ ]] || { echo '✖ the pushed image has no digest' >&2; exit 1; }
echo "✔ $IMAGE@$DIGEST"
if [ -n "${GITHUB_OUTPUT:-}" ]; then echo "digest=$DIGEST" >>"$GITHUB_OUTPUT"; fi

#!/usr/bin/env bash
# Builds the image of this commit, makes a real video with it on this machine, then pushes it. Used by the workflow
# "Social cloud deploy". Layers that did not change come from the registry: a change of data costs seconds and a few MB.
# Needs FINGERPRINT, and what settings.sh needs. The digest goes to GITHUB_OUTPUT.
set -euo pipefail
cd "$(dirname "$0")"
source ./settings.sh
: "${FINGERPRINT:?}"
cd "$(git rev-parse --show-toplevel)"
COMMIT="$(git rev-parse HEAD)"
IMAGE="$REGION-docker.pkg.dev/$PROJECT/$REPOSITORY/$IMAGE_NAME"
CACHE="$IMAGE-cache:main"
# The first deployment has no cache, and one that can't be saved is only a slower build next time.
OPTIONS=(--builder social --platform linux/amd64 --provenance=false --sbom=false -f tools/social-engine/cloud/Dockerfile --build-arg "SOURCE_COMMIT=$COMMIT"
  --cache-from "type=registry,ref=$CACHE" --progress plain)

npm run --silent social:cloud:deploy -- docker-login
docker buildx inspect social >/dev/null 2>&1 || docker buildx create --name social --driver docker-container --driver-opt "image=$BUILDKIT" >/dev/null
docker buildx build "${OPTIONS[@]}" --load -t "$IMAGE:$COMMIT" .
tools/social-engine/cloud/smoke.sh "$IMAGE:$COMMIT"
METADATA="$(mktemp)"
docker buildx build "${OPTIONS[@]}" --cache-to "type=registry,ref=$CACHE,mode=max,image-manifest=true,oci-mediatypes=true,ignore-error=true" \
  --metadata-file "$METADATA" --push -t "$IMAGE:$COMMIT" -t "$IMAGE:fp-$FINGERPRINT" .
DIGEST="$(jq -r '."containerimage.digest"' "$METADATA")"
[[ "$DIGEST" =~ ^sha256:[0-9a-f]{64}$ ]] || { echo '✖ the pushed image has no digest' >&2; exit 1; }
echo "✔ $IMAGE@$DIGEST"
if [ -n "${GITHUB_OUTPUT:-}" ]; then echo "digest=$DIGEST" >>"$GITHUB_OUTPUT"; fi

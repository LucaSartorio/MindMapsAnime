#!/usr/bin/env bash
# The real container on this machine, as Cloud Run runs it: same CPU and memory limits, files in memory, no root, no
# network. Real render, real voice, real checks. No cloud resource is used. About 5 minutes on a 4-core machine.
#   tools/social-engine/cloud/smoke.sh [image] [content.json]     (default image: social-media-worker, built if missing)
# Environment: CPUS (2), MEMORY (4g), PROFILE (cpu2-mem4). Results stay in tools/social-engine/output/cloud-smoke/.
set -euo pipefail
ROOT="$(git -C "$(dirname "$0")" rev-parse --show-toplevel)"
cd "$ROOT"
IMAGE="${1:-social-media-worker}"
CPUS="${CPUS:-2}" MEMORY="${MEMORY:-4g}" PROFILE="${PROFILE:-cpu2-mem4}"
OUT="$ROOT/tools/social-engine/output/cloud-smoke"
STORE="$OUT/store"
mkdir -p "$STORE"
CONTENT="${2:-$OUT/content.json}"
[ -n "${2:-}" ] || echo '{"template":"guessCharacter","anime":"attackontitan","subject":"mikasa-ackerman","variant":"smoke"}' >"$CONTENT"
# The worker is not root: it must be able to write in the folder that stands for the bucket.
chmod -R a+rwX "$STORE"
umask 000

docker image inspect "$IMAGE" >/dev/null 2>&1 ||
  docker build --build-arg "SOURCE_COMMIT=$(git rev-parse HEAD)" -f tools/social-engine/cloud/Dockerfile -t "$IMAGE" .

cloud() { npm run -s social:cloud -- "$@"; }
worker() {
  local name="$1" request="$2"
  docker run --rm --name "$name" --cpus "$CPUS" --memory "$MEMORY" --memory-swap "$MEMORY" --read-only --tmpfs /work:exec,mode=1777 --tmpfs /tmp:exec,mode=1777 \
    --cap-drop ALL --security-opt no-new-privileges --network none -e SOCIAL_LOG_FORMAT=text -v "$STORE:/store" "$IMAGE" run --store /store --request "$request"
}
expect() { [ "$2" = "$3" ] && echo "✔ $1 (exit $2)" || { echo "✖ $1: exit $2, expected $3" >&2; exit 1; }; }
submit() { cloud submit --store "$STORE" --content "$CONTENT" --lane benchmark --profile "$PROFILE" --correlation "$1" "${@:2}"; }

RUN="smoke-$(date +%s)"
code=0; worker "$RUN-dry" "$(submit "$RUN-dry" --dry-run)" || code=$?
expect 'dry run' "$code" 0

# Stopped while the voice is being made: the video already rendered must not be rendered again.
REQUEST="$(submit "$RUN")"
(until docker logs "$RUN-a" 2>&1 | grep -q 'voice started\|save render finished'; do sleep 0.2; done; docker stop --time 10 "$RUN-a" >/dev/null) &
code=0; worker "$RUN-a" "$REQUEST" || code=$?
expect 'stopped like Cloud Run does' "$code" 143
code=0; worker "$RUN-b" "$REQUEST" | tee "$OUT/resume.log" || code=$?
expect 'same request again' "$code" 0
grep -q 'render: already done' "$OUT/resume.log" || { echo '✖ the video was rendered twice' >&2; exit 1; }
cloud fetch --store "$STORE" --request "$REQUEST" --out "$OUT/$RUN"
echo "✔ container verified: $OUT/$RUN"

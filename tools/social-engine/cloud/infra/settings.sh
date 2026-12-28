# Names shared by the two scripts. Every one can be replaced from the environment; PROJECT has no default on purpose.
: "${PROJECT:?set PROJECT to the Google Cloud project id}"
REGION="${REGION:-us-central1}"          # Tier 1 prices, free Cloud Storage and free egress quotas (docs/SOCIAL_CLOUD.md)
REPOSITORY="${REPOSITORY:-social-engine}"
IMAGE_NAME="${IMAGE_NAME:-media-worker}"
BUCKET="${BUCKET:-$PROJECT-social-media}"
JOB="${JOB:-social-media}"
WORKER_NAME="${WORKER_NAME:-social-media-worker}"
WORKER="$WORKER_NAME@$PROJECT.iam.gserviceaccount.com"
export CLOUDSDK_CORE_PROJECT="$PROJECT" CLOUDSDK_CORE_DISABLE_PROMPTS=1

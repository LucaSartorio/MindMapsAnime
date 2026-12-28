# Names shared by the scripts of this folder and by the workflows. Every one can be replaced from the environment; PROJECT has
# no default on purpose. Same defaults as cloud/google.ts (a test compares them).
: "${PROJECT:?set PROJECT to the Google Cloud project id}"
REGION="${REGION:-europe-west1}"
REPOSITORY="${REPOSITORY:-media-engine}" # shared with the previous infrastructure: only our own images are ever cleaned up
IMAGE_NAME="${IMAGE_NAME:-social-media-worker}"
BUCKET="${BUCKET:-$PROJECT-social-media}"
JOB="${JOB:-social-media}"
WORKER_NAME="${WORKER_NAME:-social-media-worker}"
WORKER="$WORKER_NAME@$PROJECT.iam.gserviceaccount.com"
# Automation (setup-automation.sh)
ARCHIVE_JOB="${ARCHIVE_JOB:-social-archive}"
DEPLOYER="social-deployer@$PROJECT.iam.gserviceaccount.com"
ORCHESTRATOR="social-orchestrator@$PROJECT.iam.gserviceaccount.com"
ARCHIVER="social-archiver@$PROJECT.iam.gserviceaccount.com"
DRIVE_SECRET="${DRIVE_SECRET:-social-drive-oauth}"
GITHUB_REPOSITORY_NAME="${GITHUB_REPOSITORY_NAME:-LucaSartorio/MindMapsAnime}"
GITHUB_REPOSITORY_ID="${GITHUB_REPOSITORY_ID:-1244257144}" # a name can be given to another repository, a number can not
POOL="${POOL:-github}"
PROVIDER_ID="${PROVIDER_ID:-mindmapsanime}"
# BuildKit of the deployments, v0.31.0
BUILDKIT="${BUILDKIT:-moby/buildkit@sha256:a095b3d11ce1a9a05b6064ef515dfca0291ec5bcf2ea8178da8f6461924294e1}"
export CLOUDSDK_CORE_PROJECT="$PROJECT" CLOUDSDK_CORE_DISABLE_PROMPTS=1

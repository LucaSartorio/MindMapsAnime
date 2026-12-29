#!/usr/bin/env bash
# What the automation needs on top of setup.sh: access for GitHub without keys, one identity per task, cleanup rules, the
# job that copies to Google Drive. Once, by a person. WITHOUT --apply it only prints the commands.
#   PROJECT=my-project tools/social-engine/cloud/infra/setup-automation.sh            # what would be done
#   PROJECT=my-project tools/social-engine/cloud/infra/setup-automation.sh --apply    # do it: needs the owner's approval
# Again = completes what was missing. It touches only the names in settings.sh: no other job, scheduler, bucket or image.
# It creates no scheduler, gives no role in the whole project and no key. Roles and reasons: docs/SOCIAL_CLOUD.md › Identities.
set -euo pipefail
cd "$(dirname "$0")"
source ./settings.sh
source ./common.sh
NUMBER="$(gcloud projects describe "$PROJECT" --format='value(projectNumber)' 2>/dev/null || true)"
if $APPLY && ! [[ "$NUMBER" =~ ^[0-9]+$ ]]; then echo "✖ project $PROJECT can not be read" >&2; exit 1; fi
NUMBER="${NUMBER:-PROJECT_NUMBER}"
if $APPLY && [ "$(gcloud run jobs describe "$JOB" --region="$REGION" --format='value(metadata.labels.managed-by)' 2>/dev/null)" != 'social-engine-cloud' ]; then
  echo "✖ the job $JOB is not there or has no label managed-by=social-engine-cloud (setup.sh writes it): nothing was changed" >&2
  exit 1
fi

echo '# 1. APIs (no cost by themselves)'
run gcloud services enable iam.googleapis.com iamcredentials.googleapis.com sts.googleapis.com secretmanager.googleapis.com

echo '# 2. One identity per task, none with a key'
for name in deployer:'installs the worker image' orchestrator:'starts the daily videos' archiver:'copies finished files to Drive'; do
  make "social-${name%%:*}: ${name#*:}" gcloud iam service-accounts describe "social-${name%%:*}@$PROJECT.iam.gserviceaccount.com" -- \
    gcloud iam service-accounts create "social-${name%%:*}" --display-name="Social engine: ${name#*:}"
done

make '3. GitHub is recognised by its signed tokens: this repository, branch main, and which workflow is asking' \
  gcloud iam workload-identity-pools describe "$POOL" --location=global -- \
  gcloud iam workload-identity-pools create "$POOL" --location=global --display-name='GitHub Actions'
flow() { echo "assertion.workflow_ref == '$GITHUB_REPOSITORY_NAME/.github/workflows/$1@refs/heads/main'"; }
make 'provider' gcloud iam workload-identity-pools providers describe "$PROVIDER_ID" --location=global --workload-identity-pool="$POOL" -- \
  gcloud iam workload-identity-pools providers create-oidc "$PROVIDER_ID" --location=global --workload-identity-pool="$POOL" \
  --issuer-uri='https://token.actions.githubusercontent.com' \
  --attribute-mapping="google.subject=assertion.sub,attribute.task=$(flow social-cloud-deploy.yml) ? 'deploy' : ($(flow social-cloud-orchestrate.yml) ? 'orchestrate' : 'none')" \
  --attribute-condition="assertion.repository_id == '$GITHUB_REPOSITORY_ID' && assertion.repository == '$GITHUB_REPOSITORY_NAME' && assertion.ref == 'refs/heads/main'"
TASKS="principalSet://iam.googleapis.com/projects/$NUMBER/locations/global/workloadIdentityPools/$POOL/attribute.task"
run gcloud iam service-accounts add-iam-policy-binding "$DEPLOYER" --member="$TASKS/deploy" --role=roles/iam.workloadIdentityUser
run gcloud iam service-accounts add-iam-policy-binding "$ORCHESTRATOR" --member="$TASKS/orchestrate" --role=roles/iam.workloadIdentityUser

# on_folders <account> <role> <title> <folder>…: a role on some folders of the bucket only
on_folders() {
  local account="$1" role="$2" title="$3" rule=''
  shift 3
  for folder in "$@"; do rule+="${rule:+ || }resource.name.startsWith('projects/_/buckets/$BUCKET/objects/$folder/')"; done
  run gcloud storage buckets add-iam-policy-binding "gs://$BUCKET" --member="serviceAccount:$account" --role="$role" --condition="title=$title,expression=$rule"
}
on_job() { run gcloud run jobs add-iam-policy-binding "$1" --region="$REGION" --member="serviceAccount:$2" --role="$3"; }

echo '# 4. Deployer: pushes images, changes our jobs, writes its own records and the request of its dry run'
run gcloud artifacts repositories add-iam-policy-binding "$REPOSITORY" --location="$REGION" --member="serviceAccount:$DEPLOYER" --role=roles/artifactregistry.writer
on_job "$JOB" "$DEPLOYER" roles/run.developer
run gcloud iam service-accounts add-iam-policy-binding "$WORKER" --member="serviceAccount:$DEPLOYER" --role=roles/iam.serviceAccountUser
on_folders "$DEPLOYER" roles/storage.objectUser social-deployer-folders deployments requests

echo '# 5. Orchestrator: starts our jobs, reads results, writes requests and its own records'
on_job "$JOB" "$ORCHESTRATOR" roles/run.jobsExecutorWithOverrides
on_job "$JOB" "$ORCHESTRATOR" roles/run.viewer
run gcloud storage buckets add-iam-policy-binding "gs://$BUCKET" --member="serviceAccount:$ORCHESTRATOR" --role=roles/storage.objectViewer --condition=None
on_folders "$ORCHESTRATOR" roles/storage.objectUser social-orchestrator-folders requests orchestration handoff archive
# To delete the videos that are safe in Drive (cloud/cleanup.ts).
on_folders "$ORCHESTRATOR" roles/storage.objectUser social-orchestrator-cleanup shadow/renders benchmark/renders production/renders

echo '# 6. Archiver: reads results, writes only its own records, reads one secret'
run gcloud storage buckets add-iam-policy-binding "gs://$BUCKET" --member="serviceAccount:$ARCHIVER" --role=roles/storage.objectViewer --condition=None
on_folders "$ARCHIVER" roles/storage.objectUser social-archiver-folders archive
make 'secret for the permission on Google Drive (empty: cli/drive-login.ts fills it)' gcloud secrets describe "$DRIVE_SECRET" -- \
  gcloud secrets create "$DRIVE_SECRET" --replication-policy=automatic
run gcloud secrets add-iam-policy-binding "$DRIVE_SECRET" --member="serviceAccount:$ARCHIVER" --role=roles/secretmanager.secretAccessor

echo '# 7. Deletion by age: small records after a year. Videos never: only cloud/cleanup.ts deletes them, once they are in Drive'
RULES="$(jq -cS . lifecycle.json)"
THERE="$(gcloud storage buckets describe "gs://$BUCKET" --format=json 2>/dev/null | jq -cS '.lifecycle_config // empty' || true)"
# What an earlier setup.sh wrote with RETENTION_DAYS: one rule, by age, on videos and requests. Ours, and replaced: it deletes too much.
FORMER='(.rule | length) == 1 and .rule[0].action.type == "Delete" and (.rule[0].condition | keys) == ["age", "matchesPrefix"] and (.rule[0].condition.matchesPrefix | sort) == ["benchmark/", "requests/", "shadow/"]'
# Could a rule delete, by age, a video or a file that waits for the archive?
DANGER='any(.rule[]?; .action.type == "Delete" and .condition.isLive != false and .condition.numNewerVersions == null and .condition.daysSinceNoncurrentTime == null
  and ((.condition.matchesPrefix // [""]) | any(. as $p | ["shadow/renders/", "benchmark/renders/", "production/renders/", "archive/files/", "archive/pending/", "archive/done/", "deployments/"] | any(startswith($p) or (. as $q | $p | startswith($q))))))'
UNSAFE=false
if [ "$THERE" = "$RULES" ]; then echo '  already so'
elif [ -z "$THERE" ] || [ "${REPLACE_LIFECYCLE:-}" = yes ] || jq -e "$FORMER" >/dev/null <<<"$THERE"; then
  run gcloud storage buckets update "gs://$BUCKET" --lifecycle-file=lifecycle.json
else
  echo "⚠ the bucket has other rules, not touched: $THERE" >&2
  echo "  to put lifecycle.json in their place, run this again with REPLACE_LIFECYCLE=yes" >&2
  if jq -e "$DANGER" >/dev/null <<<"$THERE"; then UNSAFE=true; fi
fi

echo '# 8. Old images of the worker are deleted; the installed one, the one of the rollback and the last five always stay'
clean_registry

echo '# 9. Job that copies to Google Drive'
IMAGE="$(gcloud run jobs describe "$JOB" --region="$REGION" --format='value(spec.template.spec.template.spec.containers[0].image)' 2>/dev/null || true)"
DEPLOYED="$(gcloud run jobs describe "$JOB" --region="$REGION" --format='value(metadata.labels.image-fingerprint)' 2>/dev/null || true)"
CONNECTED="$(gcloud secrets versions list "$DRIVE_SECRET" --filter='state=ENABLED' --limit=1 --format='value(name)' 2>/dev/null || true)"
if $APPLY && ! [[ "$DEPLOYED" =~ ^[0-9a-f]{40}$ ]]; then echo '  later: first the workflow "Social cloud deploy" must install an image that knows the archive. Then run this again' >&2
elif $APPLY && [ -z "$CONNECTED" ]; then echo '  later: first connect Google Drive (npm run social:cloud:drive-login). Then run this again' >&2
else
  make "$ARCHIVE_JOB" gcloud run jobs describe "$ARCHIVE_JOB" --region="$REGION" -- \
    gcloud run jobs create "$ARCHIVE_JOB" --region="$REGION" --image="${IMAGE:-IMAGE_OF_$JOB}" --service-account="$ARCHIVER" --labels=managed-by=social-engine-cloud \
    --cpu=1 --memory=1Gi --tasks=1 --parallelism=1 --max-retries=1 --task-timeout=30m --args=archive \
    --set-secrets="/secrets/drive/credentials.json=$DRIVE_SECRET:latest" \
    --set-env-vars="SOCIAL_CLOUD_STORE=gs://$BUCKET,SOCIAL_DRIVE_CREDENTIALS=/secrets/drive/credentials.json,SOCIAL_LOG_FORMAT=json"
  on_job "$ARCHIVE_JOB" "$DEPLOYER" roles/run.developer
  run gcloud iam service-accounts add-iam-policy-binding "$ARCHIVER" --member="serviceAccount:$DEPLOYER" --role=roles/iam.serviceAccountUser
  # Without overrides: who can change the variables of this job could make it give away the permission on Drive.
  on_job "$ARCHIVE_JOB" "$ORCHESTRATOR" roles/run.jobsExecutor
  on_job "$ARCHIVE_JOB" "$ORCHESTRATOR" roles/run.viewer
fi

cat <<TEXT

# GitHub › Settings › Secrets and variables › Actions › Variables (names, not secrets):
#   GCP_PROJECT             $PROJECT
#   GCP_WORKLOAD_PROVIDER   projects/$NUMBER/locations/global/workloadIdentityPools/$POOL/providers/$PROVIDER_ID
#   SOCIAL_CLOUD_DEPLOY     on
TEXT
$APPLY || echo $'\n(nothing was done: add --apply)'
if $UNSAFE; then
  echo "✖ the rules of the bucket can delete videos that are not in Drive yet: do not switch on the orchestrator before they are changed" >&2
  exit 1
fi

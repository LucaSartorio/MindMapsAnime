#!/usr/bin/env bash
# Read-only inventory of a Google Cloud project: what exists already, before anything is created.
#   PROJECT=my-project tools/social-engine/cloud/infra/audit.sh [output-file]
# Only `list` and `describe` commands: it changes nothing, enables no API and never reads the value of a secret.
# The output names accounts and resources: keep it private, do not commit it.
set -uo pipefail
OUT="${1:-/dev/stdout}"
[[ "$OUT" = /* ]] || OUT="$PWD/$OUT" # where the command was given, not next to this script
cd "$(dirname "$0")"
source ./settings.sh

show() {
  local title="$1"
  shift
  printf '\n## %s\n$ gcloud %s\n' "$title" "$*"
  # An API that is off or a missing permission is an answer too, never a reason to stop or to enable it.
  gcloud "$@" 2>&1 | head -n 200
}

{
  echo "# Google Cloud inventory of $PROJECT, $(date -u +%FT%TZ)"
  show 'Project' projects describe "$PROJECT" --format='yaml(projectId,projectNumber,lifecycleState,createTime)'
  show 'Billing account linked (the free tier is shared by all its projects)' billing projects describe "$PROJECT"
  show 'APIs enabled' services list --enabled --format='value(config.name)'
  show 'Cloud Run jobs' run jobs list --format='table(metadata.name,region,metadata.creationTimestamp,status.latestCreatedExecution.name)'
  show 'Cloud Run services' run services list --format='table(metadata.name,region,status.url,metadata.creationTimestamp)'
  show 'Settings of the Cloud Run jobs (no variable values)' run jobs list --format='yaml(metadata.name,spec.template.spec.taskCount,spec.template.spec.template.spec.maxRetries,spec.template.spec.template.spec.timeoutSeconds,spec.template.spec.template.spec.serviceAccountName,spec.template.spec.template.spec.containers[].image,spec.template.spec.template.spec.containers[].resources,spec.template.spec.template.spec.containers[].env[].name)'
  show 'Container images' artifacts repositories list --format='table(name,format,sizeBytes,createTime,cleanupPolicies)'
  show 'Buckets' storage buckets list --format='table(name,location,storageClass,uniform_bucket_level_access,public_access_prevention,lifecycle_config)'
  show 'Service accounts' iam service-accounts list --format='table(email,displayName,disabled)'
  show 'Roles given in the project' projects get-iam-policy "$PROJECT" --flatten='bindings[].members' --format='table(bindings.role,bindings.members)'
  for account in $(gcloud iam service-accounts list --format='value(email)' 2>/dev/null); do
    show "Keys created by a person for $account (better none)" iam service-accounts keys list --iam-account="$account" --managed-by=user
  done
  show 'Workload Identity Federation (access without keys)' iam workload-identity-pools list --location=global
  show 'Names of the secrets (never the values)' secrets list --format='table(name,createTime)'
  show 'Scheduled jobs' scheduler jobs list --location="$REGION" --format='table(name,schedule,state)'
  show 'Cloud Build triggers' builds triggers list --format='table(name,createTime,disabled)'
  show 'Log storage' logging buckets list
} >"$OUT"

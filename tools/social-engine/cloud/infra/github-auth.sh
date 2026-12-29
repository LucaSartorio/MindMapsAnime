#!/usr/bin/env bash
# In a GitHub Actions job: lets the programs that follow act as one service account, without any key (Workload Identity
# Federation). Writes the instructions Google's libraries read, never a Google credential: each token is asked when needed
# and lasts minutes. Needs `permissions: id-token: write`, and PROVIDER and SERVICE_ACCOUNT in the environment.
set -euo pipefail
: "${PROVIDER:?}" "${SERVICE_ACCOUNT:?}" "${ACTIONS_ID_TOKEN_REQUEST_URL:?this job has no id-token permission}" "${ACTIONS_ID_TOKEN_REQUEST_TOKEN:?}" "${RUNNER_TEMP:?}" "${GITHUB_ENV:?}"
[[ "$PROVIDER" =~ ^projects/[0-9]+/locations/global/workloadIdentityPools/[a-z0-9-]+/providers/[a-z0-9-]+$ ]] || { echo '✖ GCP_WORKLOAD_PROVIDER must be projects/<number>/locations/global/workloadIdentityPools/<pool>/providers/<provider>' >&2; exit 1; }
[[ "$SERVICE_ACCOUNT" =~ ^[a-z0-9-]+@[a-z0-9-]+\.iam\.gserviceaccount\.com$ ]] || { echo '✖ not a service account' >&2; exit 1; }
FILE="$RUNNER_TEMP/google-identity.json"
umask 077
jq -n --arg audience "//iam.googleapis.com/$PROVIDER" \
  --arg url "$ACTIONS_ID_TOKEN_REQUEST_URL&audience=https%3A%2F%2Fiam.googleapis.com%2F${PROVIDER//\//%2F}" \
  --arg token "Bearer $ACTIONS_ID_TOKEN_REQUEST_TOKEN" --arg account "$SERVICE_ACCOUNT" '{
    type: "external_account", audience: $audience, subject_token_type: "urn:ietf:params:oauth:token-type:jwt",
    token_url: "https://sts.googleapis.com/v1/token",
    service_account_impersonation_url: "https://iamcredentials.googleapis.com/v1/projects/-/serviceAccounts/\($account):generateAccessToken",
    credential_source: { url: $url, headers: { Authorization: $token }, format: { type: "json", subject_token_field_name: "value" } }
  }' >"$FILE"
echo "GOOGLE_APPLICATION_CREDENTIALS=$FILE" >>"$GITHUB_ENV"
echo "✔ acting as $SERVICE_ACCOUNT"

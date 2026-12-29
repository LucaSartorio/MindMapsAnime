#!/usr/bin/env bash
# The watcher outside GitHub: Cloud Monitoring writes an e-mail when no video was finished for a day, or executions fail one
# after the other. Once, by a person, after the videos run every day (in a dry run nothing runs, and it would only cry).
# WITHOUT --apply it only prints the commands.
#   PROJECT=my-project ALERT_EMAIL=me@example.com tools/social-engine/cloud/infra/setup-alerts.sh [--apply]
# Again = nothing twice. The address stays in Google Cloud, never in the repository.
# Price: alerting is free until Google begins to charge it (not before 2027-09-01): then $0.35 a month for each of the two.
set -euo pipefail
cd "$(dirname "$0")"
source ./settings.sh
source ./common.sh
: "${ALERT_EMAIL:?set ALERT_EMAIL to the address to write to}"
[[ "$ALERT_EMAIL" =~ ^[^[:space:]@,=]+@[^[:space:]@,=]+$ ]] || { echo '✖ ALERT_EMAIL is not an address' >&2; exit 1; }
NAME='Social engine: owner'

echo '# 1. API (no cost by itself)'
run gcloud services enable monitoring.googleapis.com

echo '# 2. Where to write'
find_channel() { gcloud beta monitoring channels list --filter="displayName=\"$NAME\"" --limit=1 --format='value(name)' 2>/dev/null; }
CHANNEL="$(find_channel || true)"
if [ -n "$CHANNEL" ]; then echo '  exists already: not touched'
else
  run gcloud beta monitoring channels create --display-name="$NAME" --type=email --channel-labels="email_address=$ALERT_EMAIL"
  if $APPLY; then
    CHANNEL="$(find_channel)"
    [ -n "$CHANNEL" ] || { echo '✖ the channel is not there yet: run this again in a minute' >&2; exit 1; }
  fi
fi

echo '# 3. When'
for file in alert-idle.json alert-failed.json; do
  title="$(jq -r .displayName "$file")"
  echo "# $title"
  if [ -n "$(gcloud monitoring policies list --filter="displayName=\"$title\"" --format='value(name)' 2>/dev/null)" ]; then
    echo '  exists already: not touched'
    continue
  fi
  POLICY="$(mktemp)"
  sed -e "s/@JOB@/$JOB/g" -e "s/@ARCHIVE_JOB@/$ARCHIVE_JOB/g" "$file" >"$POLICY"
  run gcloud monitoring policies create --policy-from-file="$POLICY" --notification-channels="${CHANNEL:-CHANNEL}"
done
echo '# Remove: gcloud monitoring policies delete <name>, gcloud beta monitoring channels delete <name>'

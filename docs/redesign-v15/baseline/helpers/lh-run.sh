#!/bin/bash
# Lighthouse median-of-3 (3 pages × mobile/desktop). Usage: lh-run.sh <outDir> <base>, e.g. base http://localhost:4174
# (br-proxy in front of preview:static). Lighthouse runs through `npx -y lighthouse@12.8.2` (the M1 version), not a
# repository dependency. Exit code 1 if any run failed.
set -u
FAILED=0
OUT=$1; BASE=$2; mkdir -p "$OUT"
# Run from the repository root. Chromium: CHROME_PATH, else PW_CHROME, else as scripts/chromium-launch.mjs.
export CHROME_PATH="${CHROME_PATH:-${PW_CHROME:-$(node -e "import('./scripts/chromium-launch.mjs').then((m)=>process.stdout.write(m.findInstalledChromium()??require('playwright').chromium.executablePath()))")}}"
for page in en en/one-piece en/one-piece/map; do
  for ff in mobile desktop; do
    for run in 1 2 3; do
      name=$(echo "$page" | tr '/' '_')-$ff-$run
      if [ $ff = desktop ]; then preset="--preset=desktop"; else preset="--form-factor=mobile"; fi
      npx -y lighthouse@12.8.2 "$BASE/$page" $preset --only-categories=performance,accessibility,best-practices,seo \
        --chrome-flags="--headless=new --no-sandbox" --output=json --output-path="$OUT/$name.json" --quiet || { echo "FAIL $name"; FAILED=$((FAILED + 1)); }
    done
  done
done
echo "LH_DONE failed=$FAILED"
[ "$FAILED" -eq 0 ]

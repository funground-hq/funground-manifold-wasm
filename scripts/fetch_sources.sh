#!/usr/bin/env bash
# Download the pinned sources to $DOWNLOADS (default downloads/) and check them against sources.sha256.
#   scripts/fetch_sources.sh
#   FETCH_DIST=1 scripts/fetch_sources.sh   # also the Pyodide release, for the Node smoke test (about 340 MB)
set -euo pipefail
cd "$(dirname "$0")/.."
source scripts/versions.env
DL="${DOWNLOADS:-downloads}"
mkdir -p "$DL"
urls=("$MANIFOLD3D_URL" "$XBUILDENV_URL")
[ "${FETCH_DIST:-0}" = 1 ] && urls+=("$PYODIDE_DIST_URL")
for url in "${urls[@]}"; do
  name="$(basename "$url")"
  if [ -s "$DL/$name" ]; then echo "have  $name"; continue; fi
  echo "fetch $name"
  curl -fSL --retry 3 -o "$DL/$name.part" "$url"
  mv "$DL/$name.part" "$DL/$name"
done
(cd "$DL" && sha256sum --check --ignore-missing "$OLDPWD/sources.sha256")

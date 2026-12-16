#!/usr/bin/env bash
# Build the manifold3d wheel for Pyodide into dist/: unpack the sdist, apply patches/manifold3d/*.patch, pyodide build.
set -euo pipefail
cd "$(dirname "$0")/.."
source scripts/env.sh
activate_toolchain
export SOURCE_DATE_EPOCH     # from versions.env: fixed file times in the wheel
src="build/manifold3d-$MANIFOLD3D_VERSION"
rm -rf "$src" && mkdir -p build dist
tar -xzf "$DOWNLOADS/manifold3d-$MANIFOLD3D_VERSION.tar.gz" -C build
for p in patches/manifold3d/*.patch; do
  echo "patch $p"
  patch -d "$src" -p1 --forward < "$p"
done
(cd "$src" && pyodide build --outdir "$REPO_ROOT/dist" .)
ls -l dist/manifold3d-*.whl
sha256sum dist/manifold3d-*.whl

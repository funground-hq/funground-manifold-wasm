# funground-manifold-wasm

The Pyodide (WebAssembly) build of manifold3d for funground's `solid` library: epic E-60 (printable solids), story
S-449; decision D-220 and ADR-009 in the maintainer's records. funground-web's runtime takes the wheel from this
repository's releases, as it takes Cairo's from funground-cairo-wasm. The toolchain is funground-cairo-wasm's, so both
build for the same Pyodide; change `scripts/versions.env` in both together.

## Build and test (Linux x86-64)

```sh
scripts/fetch_sources.sh                 # FETCH_DIST=1 also fetches the Pyodide release for the smoke test
scripts/setup_toolchain.sh               # emsdk, Python 3.14 venv with pyodide-build, xbuildenv
scripts/build_wheel.sh                   # dist/manifold3d-<version>-cp314-cp314-pyemscripten_<abi>_wasm32.whl
node test/node/smoke.mjs <pyodide-dir> dist/manifold3d-*.whl     # must print SMOKE OK
```

## Local rules

- The process is the funground-sdlc skill (canonical copy in funground-hq/funground). Work on a branch; merge to
  `main` by pull request.
- Upstream source is never edited in place: every change is a patch in `patches/manifold3d/`, applied by
  `scripts/build_wheel.sh`, with its reason in the README's patch table.
- The smoke test's numbers come from the native manifold3d wheel of the same version. A changed number means changed
  behaviour: find out why; never edit the number to make the test pass.
- A new manifold3d version, Pyodide version or build tool is a change to what funground's users install: bring it to
  the maintainer (D-220).

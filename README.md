# funground-manifold-wasm
A WebAssembly (Pyodide) build of manifold3d for funground's `solid` library

Epic E-60 (printable solids), story S-449; spike 41 (S-447), decision D-220, ADR-009 (in the maintainer's records). Builds **manifold3d 4.0.0** as a wheel
for **Pyodide 314.0.8** (CPython 3.14.2, Emscripten 5.0.3, wheel tag `pyemscripten_2026_0_wasm32`), so that a sketch
that says `from funground import solid` runs in Play as it does on a computer. The toolchain and the layout are
[funground-cairo-wasm](https://github.com/funground-hq/funground-cairo-wasm)'s. cairo-wasm stays on 314.0.7; the two builds share the ABI, 2026_0, so their wheels load in the same Pyodide.

## Prerequisites
Linux x86-64 with bash, git, curl, cmake, ninja, patch, node 22 or newer (smoke test) and either `uv` or Python 3.14.
Network: PyPI, GitHub, storage.googleapis.com (emsdk). About 2 GB of disk; the build itself takes about 35 s on 4 cores.
Every version and URL is in `scripts/versions.env`.

## Steps (from the repository root, in this order)
| # | Command | What it does and why |
|---|---|---|
| 1 | `scripts/fetch_sources.sh` | Downloads the manifold3d sdist and Pyodide's xbuildenv to `downloads/` and checks them against `sources.sha256`. `FETCH_DIST=1` also fetches the Pyodide release (about 340 MB) for step 4. |
| 2 | `scripts/setup_toolchain.sh` | Installs (idempotent) emsdk and Emscripten 5.0.3, a Python 3.14 venv with `pyodide-build==0.39.1`, and the xbuildenv. The same script as funground-cairo-wasm's. Reuse existing installs with `EMSDK_DIR`, `VENV_DIR`, `PYODIDE_XBUILDENV_PATH`. |
| 3 | `scripts/build_wheel.sh` | Unpacks the sdist into `build/`, applies `patches/manifold3d/*.patch`, runs `pyodide build`, and prints the wheel's size and sha256. |
| 4 | `node test/node/smoke.mjs PYODIDE_DIR dist/manifold3d-*.whl` | Loads Pyodide from the unpacked release, installs the wheel beside Pyodide's numpy, and makes every manifold3d call funground's `solid/_engine.py` makes. The numbers must equal the native wheel's; it prints `SMOKE OK`. |

## Jargon
- **Pyodide**: CPython compiled to WebAssembly, so Python runs in a web page (Play) or in Node.
- **Side module**: a wasm shared library (the `.so` in the wheel) that Pyodide's main module loads at run time; the
  main module supplies Python, libc and libc++.
- **xbuildenv**: Pyodide's cross-build environment (headers and settings) that `pyodide build` compiles against.
- **TBB**: Intel's threading library, which manifold uses for parallel work on a computer. Pyodide has no threads.
- **Stubs (`.pyi`)**: type hints for editors. nanobind makes them by importing the module, which the build machine
  cannot do with a wasm module.

## The patch (`patches/manifold3d/0001-pyodide-side-module.patch`)
| Change | Why |
|---|---|
| `pyproject.toml`: `MANIFOLD_PAR=OFF`, no built-in TBB, `MANIFOLD_PYODIDE=ON`, `MANIFOLD_JSBIND=OFF`; nanobind 3.1.0 and scikit-build-core 1.2.0 pinned | No threads in Pyodide; build the Python binding, not the JavaScript one; the same build tools every time. |
| `CMakeLists.txt`: a `MANIFOLD_PYODIDE` option | Upstream treats every Emscripten build as the JavaScript binding: it switches the Python binding off and adds memory-growth link flags meant for a main module. |
| `bindings/CMakeLists.txt` | Builds `bindings/python` under Emscripten when `MANIFOLD_PYODIDE` is on. |
| `bindings/python/manifold3d.cpp` line 967: two `static_cast<size_t>` | wasm32's `size_t` is 32-bit, and clang refuses the narrowing from a 64-bit size in an initializer list. No change on 64-bit systems. |
| `cmake/manifoldDeps.cmake`: no stubs under Emscripten | nanobind's stub generator imports the module on the build machine, which cannot load a wasm side module. |

## Verified (15 Dec 2026, Linux cloud sandbox)
- The wheel: 406,627 bytes, built in about 35 s. Byte for byte reproducible on one machine: the files inside three
  earlier builds were identical and only the zip's stored times differed, so `SOURCE_DATE_EPOCH` in
  `scripts/versions.env` fixes them; two builds a minute apart then gave one sha256,
  `f2daf44dce119e47b39b0cd847add995d496f2cf4871333757c2f3134b97ccf3`.
- `test/node/smoke.mjs` on Node 24.19 with the Pyodide 314.0.7 release: `SMOKE OK`. A tag (plate, hole, raised star):
  status no error, genus 1, volume 5513.95 mm³, bounding box 60 × 30 × 5; a revolved vase 45166.3 mm³; an intersection;
  3,496 triangles after refining. All equal to the native wheel. Load 2.6 s; the calls 46 to 61 ms (6 ms natively).

## Verified (16 Dec 2026): Pyodide 314.0.8

Checked against Pyodide 314.0.8, which Play will move to (the maintainer's decision Q6, 16 Dec; FS-S-005). Its cross-build environment pins the same Emscripten (5.0.3), CPython
(3.14.2) and ABI (`2026_0`) as 314.0.7, so `scripts/versions.env` changes only `PYODIDE_VERSION`. The wheel built
against it is **byte-identical to 0.1.0's**: sha256 `f2daf44dce119e47b39b0cd847add995d496f2cf4871333757c2f3134b97ccf3`.
`test/node/smoke.mjs` on Node 22.23 with the Pyodide 314.0.8 release: `SMOKE OK`, the same numbers as above; load
2.3 s, the calls 48 ms. The one released wheel serves both 314.0.7 and 314.0.8. pyodide-build stays at 0.39.1.

**Not verified:** a GitHub Actions run of `build.yml`; a real browser (only Node); funground's `solid` library itself in
Pyodide (that needs funground-web's runtime to carry this wheel).

## Releasing (by hand only)

A release is made by the `release` workflow, which nothing starts on its own (the maintainer's rule, 16 Dec):

1. Write `releases/<version>.md`: a first line `# <title>`, then the notes. Merge it to `main`.
2. Take the wheel's sha256 from the `build` run on that `main` commit (its log prints it).
3. Actions > **release** > **Run workflow** on `main`, with the version (`0.1.0`) and that sha256.

The workflow builds the wheel again and **stops without publishing if its sha256 differs**. Because the build is
byte-reproducible, the released wheel is exactly the one CI tested. It runs the smoke test, then creates tag
`v<version>` and a release with the wheel, `SHA256SUMS`, manifold3d's licence (Apache-2.0) and nanobind's
(BSD-3-Clause; nanobind is compiled into the wheel). It refuses a version that is already released.

## Licences
manifold (Apache-2.0, this repository's `LICENSE`; the patch is a change to it under the same licence), nanobind
(BSD-3-Clause, statically linked into the wheel). The scripts in `scripts/env.sh` and `scripts/setup_toolchain.sh` come
from funground-cairo-wasm, by the same maintainer.

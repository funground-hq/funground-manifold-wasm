// Load Pyodide in Node, install the manifold3d wheel from disk, and run every manifold3d call that
// funground/solid/_engine.py makes; the numbers must equal the native wheel's.
// Usage: node test/node/smoke.mjs PYODIDE_DIR WHEEL   (PYODIDE_DIR: the unpacked Pyodide release, with pyodide.mjs)
import { readFileSync } from "node:fs";
import { basename, join, resolve } from "node:path";
import { pathToFileURL } from "node:url";
const [dist, wheel] = process.argv.slice(2);
const { loadPyodide } = await import(pathToFileURL(join(resolve(dist), "pyodide.mjs")).href);
const t0 = performance.now();
const py = await loadPyodide({ indexURL: dist });
await py.loadPackage(["numpy", "micropip"]);
py.FS.writeFile("/tmp/" + basename(wheel), readFileSync(wheel));
await py.runPythonAsync(`import micropip; await micropip.install("emfs:/tmp/${basename(wheel)}")`);
const t1 = performance.now();
const out = py.runPython(`
import time, math, manifold3d as mf
M = mf.Manifold
t = time.perf_counter()
plate = mf.CrossSection([[(0,0),(60,0),(60,30),(0,30)]]).extrude(3, 0, 0, (1, 1))
hole = M.cylinder(10, 4, 4, 64, False).translate((8, 15, -1))
star = mf.CrossSection([[(30+10*math.cos(math.pi/2+i*math.pi/5)*(1 if i%2==0 else .45), 15+10*math.sin(math.pi/2+i*math.pi/5)*(1 if i%2==0 else .45)) for i in range(10)]]).extrude(2).translate((0,0,3))
tag = M.batch_boolean([M.batch_boolean([plate, hole], mf.OpType.Subtract), star], mf.OpType.Add)
vase = mf.CrossSection([[(0,0),(20,0),(12,40),(16,60),(0,60)]]).revolve(64, 360)
ball = M.sphere(8, 64).scale((1, 1, 0.5)).rotate((0, 0, 45))
both = M.batch_boolean([vase, ball], mf.OpType.Intersect)
fine = tag.refine_to_length(3).to_mesh()
ms = (time.perf_counter() - t) * 1000
pts = fine.vert_properties.tolist(); tris = fine.tri_verts.tolist()
print(f"manifold3d {mf.version() if callable(getattr(mf,'version',None)) else '?'}")
print(f"tag: status={tag.status()} ok={tag.status()==mf.Error.NoError} genus={tag.genus()} volume={tag.volume():.2f} bbox={[round(v,2) for v in tag.bounding_box()]}")
print(f"vase volume={vase.volume():.1f}  intersect empty={both.is_empty()}  refined triangles={len(tris)} points={len(pts)}")
print(f"all calls: {ms:.0f} ms")
# The native manifold3d 4.0.0 wheel gives exactly these numbers for the same calls (spike 41, 15 Dec 2026).
assert tag.status() == mf.Error.NoError and tag.genus() == 1, "the tag is not one valid solid with one hole"
assert abs(tag.volume() - 5513.95) < 0.01, tag.volume()
assert [round(v, 2) for v in tag.bounding_box()] == [0.0, 0.0, 0.0, 60.0, 30.0, 5.0]
assert abs(vase.volume() - 45166.3) < 0.1 and not both.is_empty() and len(tris) == 3496
print("SMOKE OK")
`);
console.log(`Pyodide + numpy + wheel loaded in ${((t1 - t0) / 1000).toFixed(1)} s`);

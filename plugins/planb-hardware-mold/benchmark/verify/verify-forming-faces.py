"""
用偏心压筋、切角、圆孔和长槽验证单体定向、实面拉深、拒绝侧冲与二维投影
"""
import json
import subprocess
import sys
from pathlib import Path
from tempfile import TemporaryDirectory

import cadquery as cq
import ezdxf

ROOT = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(ROOT / "host" / "python"))
import hmold_assembly as base
import hmold_forming_faces as faces
from hmold_motion import inspect_motion
from hmold_forming_assembly import build_components


def make_shell():
    outline = [(-40, -30), (40, -30), (40, 16), (26, 30), (-40, 30)]
    shell = cq.Workplane("XY").polyline(outline).close().extrude(12).edges("|Z").fillet(8).faces(">Z").shell(-1)

    def pad(width, height, z):
        block = cq.Workplane("XY", origin=(5.1234, 0, z)).box(width, height, 3, centered=(True, True, False))
        return block.edges("|Z").fillet(height/2-0.25)

    raised = shell.union(pad(24, 10, 1)).cut(pad(22, 8, 0))
    round_hole = cq.Workplane("XY").center(-22.1234, 11.9876).circle(2.3678).extrude(3)
    slot = cq.Workplane("XY").center(17.7891, -18.1234).slot2D(12.3456, 4.5678).extrude(3)
    return raised.cut(round_hole).cut(slot).val().Solids()[0]


def run_host(folder):
    script = """
import { apply } from './host/index.js'
const tools = {}
const dispose = await apply({
  dir: process.cwd(), permission: 'workspace-write', logger: { info() {}, warn() {}, error() {} },
  tools: { register(entry) { tools[entry.definition.name] = entry; return () => {} } },
}, { pythonPath: process.argv[2], outputSubdir: 'hardware-mold', defaultMaterial: 'SECC', timeoutSeconds: 400 })
const result = await tools.hardware_scheme_generate.run({
  path: 'product.step', name: 'formed', material: 'SECC', quantity: 20000, productType: 'deep-draw',
  detail: 'machining', build2d: true, build3d: true,
}, { workspacePath: process.argv[1], permission: 'workspace-write' })
await dispose()
if (!result.ok) throw new Error(result.error)
"""
    subprocess.run(["node", "--input-type=module", "-e", script, str(folder), sys.executable], cwd=ROOT, check=True)


def check_faces(folder, source):
    root = folder / "hardware-mold" / "formed"
    report = json.loads((root / "report.json").read_text())
    work = root / "3d"
    model = json.loads((work / "assembly-report.json").read_text())
    tool = model["workingFaces"]
    assert report["design"]["part"]["openingCount"] == 2
    assert report["analysis"]["product"]["thicknessSource"] == "3d-floor"
    assert model["stepVerification"]["valid"]
    assert not model["interference"]["unexpected"] and not model["interference"]["needsReview"]
    assert tool["sourceFaces"] == len(source.Faces()) and len(tool["piercings"]) == 2
    assert len(tool["releaseChecks"]) == 6 and all(item["maxOverlapMm3"] < 1e-5 for item in tool["releaseChecks"])
    assert model["motion"]["guideMotion"]["throughPlateCheck"]
    assert model["motion"]["guideMotion"]["topEngagementMm"] >= model["motion"]["guideMotion"]["minimumEngagementMm"]
    assert abs(tool["measuredBottomMm"] - 1) < 1e-5 and abs(tool["measuredSideMm"] - 1.1) < 1e-5
    assembly = cq.importers.importStep(str(work / "模具装配.step")).val()
    assert len(assembly.Solids()) == model["partsCount"]
    product = cq.importers.importStep(str(work / "成形制品参考.step")).val()
    z = product.BoundingBox().zmin
    assert product.cut(source.translate((0, 0, z))).Volume() < 1e-5
    assert abs(product.Volume() - source.Volume()) < 1e-5
    punch, ejector, die = [cq.importers.importStep(str(work / "parts" / (key + ".step"))).val()
                            for key in ("punch-draw", "ejector", "die-insert")]
    for body in (punch, ejector, die):
        assert abs(body.intersect(product).Volume()) < 1e-5
        assert any(abs(body.Volume()-solid.Volume()) < 1e-4 and body.cut(solid).Volume() < 1e-5
                   for solid in assembly.Solids())
    assert abs(punch.distance(ejector)-1) < 1e-5 and abs(punch.distance(die)-1.1) < 1e-5
    assert not punch.isInside((5, 0, z+2)) and ejector.isInside((5, 0, z+2))
    assert punch.isInside((-25, 0, z+2)) and not ejector.isInside((-25, 0, z+2))
    assert not punch.isInside((36, 26, z+6))
    assert not punch.isInside((-22.1234, 11.9876, z+0.5))

    def drawing(index):
        document = ezdxf.readfile(next((root / "drawings").glob("0" + str(index) + "*.dxf")))
        assert not document.audit().errors
        return document.modelspace()

    process, parts, details = drawing(2), drawing(3), drawing(4)
    assert any(abs(item.dxf.radius - 4.7356) < 1e-5 for item in process.query("CIRCLE"))
    assert sum(abs(item.dxf.radius - 4.5678) < 1e-5 for item in process.query("ARC")) == 2
    assert {"24", "10", "80", "60", "12"} <= {item.dxf.text for item in process.query("DIMENSION")}
    for radius in (4.75, 3.75):
        assert sum(abs(item.dxf.radius-radius) < 1e-5 for item in parts.query("ARC")) == 4
    assert {"79.8", "77.8", "H19", "H117"} <= {item.dxf.text for item in parts.query("DIMENSION")}
    labels = {item.dxf.text for item in details.query("TEXT MTEXT")}
    assert {"-22.1234", "11.9876", "Φ4.7356", "17.7891", "-18.1234", "12.3456×4.5678"} <= labels
    for stroke in (60, 100, 140):
        variant = dict(report["design"])
        variant["press"] = dict(report["design"].get("press") or {})
        variant["press"]["strokeMm"] = stroke
        parts_variant, plan_variant, _ = build_components(
            base, cq, report["analysis"], source, [], variant)
        motion_variant = inspect_motion(plan_variant, variant, parts_variant, [])
        assert motion_variant["status"] == "pass"
        assert motion_variant["guideMotion"]["topEngagementMm"] >= motion_variant["guideMotion"]["minimumEngagementMm"]
        assert plan_variant["guideMotion"]["workingStrokeMm"] == stroke
    variant = dict(report["design"])
    variant["press"] = dict(report["design"].get("press") or {})
    variant["press"]["strokeMm"] = 220
    try:
        build_components(base, cq, report["analysis"], source, [], variant)
    except base.AssemblyError as error:
        assert "长导柱" in str(error) or "辅助导向" in str(error)
    else:
        raise AssertionError("超长行程未拦截")
    print("60/100/140 mm 行程导向啮合通过，220 mm 超长行程拦截通过")
    print(f"成形件 {tool['sourceFaces']} 面，凸模和顶件块 {tool['punchFaces']} / {tool['ejectorFaces']} 面，"
          f"{model['partsCount']} 件装配回读通过，校核 {model['interference']['checkedPairs']} 对及六处轴向位移。")


def check_rejection(shell):
    side = cq.Solid.makeCylinder(2, 5, cq.Vector(38, 0, 6), cq.Vector(1, 0, 0))
    try:
        build_components(base, cq, {}, shell.cut(side), [])
    except faces.FormingError as error:
        assert "侧" in str(error)
    else:
        raise AssertionError("侧冲未拦截")
    print("侧壁开孔拦截通过。")


if __name__ == "__main__":
    with TemporaryDirectory() as directory:
        folder = Path(directory)
        shape = make_shell()
        check_rejection(shape)
        moved = shape.rotate((0, 0, 0), (0, 1, 0), 90).translate((8, -111, 94))
        cq.exporters.export(moved, str(folder / "product.step"))
        run_host(folder)
        check_faces(folder, shape)

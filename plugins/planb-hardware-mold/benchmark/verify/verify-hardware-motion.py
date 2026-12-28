"""
单工位复合冲裁、行程不足、导向偏心与圆角拉深工位的可复现几何回归
"""
import json
import subprocess
import sys
from pathlib import Path
from tempfile import TemporaryDirectory

import cadquery as cq

ROOT = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(ROOT / "host" / "python"))
import hmold_assembly as base
from hmold_motion import inspect_motion


def scheme(product):
    script = """
import { buildScheme } from './host/scheme.js'
const product = JSON.parse(process.argv[1])
const options = { material: 'SECC', thicknessMm: 1, quantity: 20000, dieType: 'compound' }
console.log(JSON.stringify(buildScheme({ analysis: { product }, options }).design))
"""
    raw = subprocess.check_output(["node", "--input-type=module", "-e", script, json.dumps(product)], cwd=ROOT)
    return json.loads(raw)


def check_compound():
    product = {"thicknessMm": 1, "blankLengthMm": 800, "blankWidthMm": 600,
               "outline": [[-400, -300], [400, -300], [400, 300], [-400, 300]],
               "holes": [{"id": "H1", "xMm": 25, "yMm": 30, "diameterMm": 8}]}
    design = scheme(product)
    analysis = {"product": product}
    warnings = []
    plan = base.build_machining_plan(design, analysis, {}, warnings)
    assert len(plan["plates"]) == 7 and plan["layout"]["heightMm"] == design["dieBase"]["closingHeightMm"]
    assert plan["layout"]["widthMm"] >= 800 and plan["layout"]["lengthMm"] >= 600
    assert len(plan["guides"]["posts"]) == 4
    components, _ = base.build_machining_components(cq, plan, design, analysis, warnings)
    shapes = {p["id"]: p["shape"] for p in components}
    assert abs(shapes["guide-bushing-1"].BoundingBox().zmax - plan["layout"]["heightMm"]) < 0.001
    report = inspect_motion(plan, design, components, warnings)
    assert report["releaseMm"] == 2.7 and len(report["measurements"]) == 4
    assert report["pressureCenter"]["eccentricityMm"] > 0
    shoe = shapes["plate-upper-shoe"]
    for index, bolt in enumerate(plan["fasteners"]["stripperBolts"], 1):
        part = shapes[bolt["id"]]
        assert part.distance(shoe) > 0.1
        assert part.distance(shoe.translate((0, 0, report["releaseMm"]))) < 0.001
        assert part.intersect(shoe.translate((0, 0, report["releaseMm"]))).Volume() < 0.001
        assert part.distance(shapes[f"spring-{index}"]) > 0.1
    design["machineLimits"] = {"strokeMm": 1, "maxHeightMm": 220}
    plan["guides"]["posts"][0]["xMm"] += 0.5
    bad = inspect_motion(plan, design, components, [])
    status = {row["id"]: row["status"] for row in bad["checks"]}
    assert status["travel"] == status["height"] == status["guidance"] == "fail"
    assert status["capacity"] == "warn"
    print("大模闭高、导套沉孔、卸料限位、偏载、短行程和导向错位复核通过")


def check_forming(folder):
    product = {"processType": "deep-draw", "thicknessMm": 1, "surfaceAreaMm2": 7700,
               "shell": {"nominalThicknessMm": 1, "drawDepthMm": 10},
               "bboxMm": {"x": 50, "y": 40, "z": 11},
               "blankEstimate": {"widthMm": 63, "lengthMm": 73, "areaMm2": 4600}}
    design = scheme(product)
    source = folder / "shell.step"
    shell = cq.Workplane("XY").box(50, 40, 11).edges("|Z").fillet(7).faces(">Z").shell(-1)
    cq.exporters.export(shell.val().Solids()[0].translate((53, -19, 3)), str(source))
    result = base.run_assembly({"detail": "machining", "analysis": {"product": product},
                                "design": design, "outDir": str(folder), "productStepPath": str(source)})
    report = result["report"]
    plan = json.loads((folder / "forming-plan.json").read_text())
    tool = plan["drawTool"]
    assert not result["degraded"] and report["stepVerification"]["valid"]
    assert report["interference"]["checkedPairs"] >= 100
    assert not report["interference"]["unexpected"] and not report["interference"]["needsReview"]
    assert abs(report["motion"]["closedHeightMm"] - design["dieBase"]["closingHeightMm"]) < 0.001
    assert report["motion"]["releaseMm"] == 12.5 and len(report["motion"]["measurements"]) == 4
    assert tool["dieRadiusMm"] == 4 and tool["punchRadiusMm"] == 3
    assert (tool["dieMouthWidthMm"], tool["dieMouthLengthMm"]) == (58, 48)
    marks = report["marking"]["marks"]
    assert len(marks) == 1 and marks[0]["id"] == "plate-upper-shoe"
    manifest = json.loads((folder / "parts-manifest.json").read_text())
    assert [part["marking"] for part in manifest["parts"] if part.get("marking")] == marks

    def part(key):
        return cq.importers.importStep(str(folder / "parts" / (key + ".step"))).val()

    die, punch = part("die-insert"), part("punch-draw")
    assert abs(punch.BoundingBox().xlen - 47.8) < 0.001
    assert abs(die.distance(punch) - 1.1) < 0.001
    assert abs(part("ejector").distance(punch) - 1.0) < 0.001
    assert abs(die.distance(part("ejector")) - 0.1) < 0.001
    print("拉深工位回读通过，%d 件，检查 %d 对，单边间隙 1.1 mm，顶件底隙 1 mm" %
          (report["partsCount"], report["interference"]["checkedPairs"]))


if __name__ == "__main__":
    with TemporaryDirectory() as folder:
        check_forming(Path(folder))
    check_compound()

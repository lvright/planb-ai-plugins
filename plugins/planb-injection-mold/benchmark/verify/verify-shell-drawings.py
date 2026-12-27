"""
合成等壁厚开口壳并核对加工级镶件实体与二维尺寸
"""
import json
import math
from pathlib import Path
import sys

import cadquery as cq
import ezdxf


WIDTH, LENGTH, HEIGHT, WALL, RADIUS = 130, 46, 16, 1.5, 5


def fixture(workspace):
    def block(width, length, depth, radius):
        return (cq.Workplane("XY").box(width, length, depth, centered=(True, True, False))
                .edges("|Z").fillet(radius))

    shell = block(WIDTH, LENGTH, HEIGHT, RADIUS).cut(
        block(WIDTH - 2 * WALL, LENGTH - 2 * WALL, HEIGHT - WALL, RADIUS - WALL))
    cq.exporters.export(shell.rotate((0, 0, 0), (0, 1, 0), 90), str(workspace / "shell.step"))
    print("已生成单腔直壁壳样件，开口朝 −X，壁厚 1.5 mm")


def close(actual, expected):
    assert math.isclose(actual, expected, abs_tol=1e-5), (actual, expected)


def verify_dxf(file, bounds, spans, depth, base, gate):
    document = ezdxf.readfile(file)
    assert document.units == 4 and not document.audit().errors
    space = document.modelspace()
    dimensions = list(space.query("DIMENSION"))

    # 由定义点和实际比例回算标注，不接受手填显示文本。
    def check_dimension(value, label=""):
        for dim in dimensions:
            if dim.dxf.text != label + "<>":
                continue
            factor = dim.override().get("dimlfac", 1)
            if abs(dim.get_measurement() * factor - value) < 1e-5:
                return factor
        raise AssertionError((file, label, value))

    factor = check_dimension(bounds.xlen)
    check_dimension(bounds.ylen)
    check_dimension(bounds.zlen)
    check_dimension(depth, "凸高" if base else "深")
    if base:
        check_dimension(base, "基体")
    labels = [entity.dxf.text for entity in space.query("TEXT")]
    assert any(f"包络 {spans[0]:.4f}×{spans[1]:.4f}" in label for label in labels)
    gates = [entity for entity in space if entity.dxf.layer == "GATE"]
    if base:
        assert not gates
    else:
        assert len(gates) == 1 and gates[0].dxftype() == "CIRCLE"
        close(2 * gates[0].dxf.radius * factor, gate["widthMm"])
    return len(dimensions)


def verify(folder):
    def part(name):
        shape = cq.importers.importStep(str(folder / "3d" / "parts" / (name + ".step"))).val()
        assert len(shape.Solids()) == 1 and shape.isValid(), name
        return shape

    report = json.loads((folder / "report.json").read_text(encoding="utf-8"))
    assert report["detail"] == report["manufacturing"]["drawingDetail"] == "machining"
    design = report["design"]
    assert design["parting"]["rim"] and design["cavity"]["count"] == 1
    assert report["analysis"]["product"]["wallThicknessMm"]["mean"] == WALL
    plan = json.loads((folder / "3d" / "machining-plan.json").read_text(encoding="utf-8"))
    assert plan["rimParting"] and plan["cavityVerification"]["status"] == "verified"
    assert plan["gating"]["type"] == "direct" and not plan["gating"]["runnerSegments"]
    gate, = plan["gating"]["gates"]
    scale = design["cavity"]["scaleFactor"]
    close(scale, 1.005)
    outer = HEIGHT * scale
    boss = (HEIGHT - WALL) * scale
    close(design["parting"]["bossHeightMm"], boss)
    close(gate["zMm"], outer)
    close(plan["gating"]["sprueBore"]["bottomZmm"], outer)
    product = part("product-C1")
    close(product.BoundingBox().zmax, outer)
    sprue = part("sprue-bushing")
    close(sprue.BoundingBox().zmin, outer)
    assert sprue.distance(product) < 1e-5
    assert any(edge.geomType() == "CIRCLE" and abs(edge.Center().z - outer) < 1e-5
               and abs(2 * edge.radius() - gate["widthMm"]) < 1e-5 for edge in sprue.Edges())
    count = 0
    for kind in ("cavity", "core"):
        core = kind == "core"
        key = "insert-" + kind
        shape = part(key)
        bounds = shape.BoundingBox()
        insert = next(item for item in design["inserts"] if item["id"] == kind)
        base = next(item["size"]["zMm"] for item in plan["inserts"] if item["id"] == kind)
        close(insert["baseThicknessMm"], base)
        close(insert["projectionMm"], boss if core else 0)
        close(bounds.zmin, -base if core else 0)
        close(bounds.zmax, boss if core else base)
        for axis, measured in zip("xyz", (bounds.xlen, bounds.ylen, bounds.zlen)):
            close(insert["blankSize"][axis + "Mm"], measured)
        assert shape.intersect(product).Volume() < 1e-5
        if core:
            # 中心顶针也会穿透型芯，取其外的钢料，排除误在型芯上切出直浇口。
            assert shape.Solids()[0].isInside((0, gate["widthMm"] * 0.4, -0.1))
        else:
            assert shape.intersect(sprue).Volume() < 1e-5
        offset = WALL * 2 if core else 0
        spans = ((LENGTH - offset) * scale, (WIDTH - offset) * scale)
        check = next(row for row in plan["cavityVerification"]["checks"] if row["partId"] == key)
        close(check["spanXMm"], spans[0])
        close(check["spanYMm"], spans[1])
        close(check["depthMm"], boss if core else outer)
        close(check["residualMm3"], 0)
        file = next((folder / "drawings").glob(("03" if core else "02") + "-*.dxf"))
        count += verify_dxf(file, bounds, spans, check["depthMm"], base if core else None, gate)
    print(f"型芯基体 {base:g} mm、凸高 {boss:.4f} mm、总高 {base + boss:.4f} mm，"
          f"直浇口只在型腔侧，两个镶件的 STEP、裁切包络与 DXF 均通过，共 {count} 个尺寸")


if __name__ == "__main__":
    root = Path(sys.argv[2])
    if sys.argv[1] == "fixture":
        fixture(root)
    else:
        verify(root / "mold" / "shell")

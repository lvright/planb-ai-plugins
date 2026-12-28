"""
构造含筋、偏心柱孔和异形台阶的开口壳体，独立回读三张精密结构图
"""
import json
import math
from pathlib import Path
import sys
import tempfile

import cadquery as cq
import ezdxf

sys.path.insert(0, str(Path(__file__).resolve().parents[2] / "host" / "python"))
import mold_drawings_l3 as drawing
from mold_precision_drawings import axial_features, clip_arc, clip_segment, precision_builders


def fixture(root):
    folder = root / "parts"
    folder.mkdir()

    def block(w, h, z0, z1, radius=0):
        solid = cq.Workplane("XY").box(w, h, z1 - z0, centered=(True, True, False)).translate((0, 0, z0))
        return solid.edges("|Z").fillet(radius) if radius else solid

    outer = block(37, 93, 0, 11, 5)
    inside = block(33, 89, -1, 9, 3)
    product = outer.cut(inside)
    product = product.union(block(23, 1.3, 3, 9).translate((0, 5, 0)))
    axes = [(-8.25, -32.5), (6.125, 23.75)]
    for x, y in axes:
        product = product.union(cq.Workplane("XY").center(x, y).circle(3.5).extrude(9))
        product = product.cut(cq.Workplane("XY").center(x, y).circle(1.25).extrude(12))
    core = block(65, 120, -22, 0).union(inside).cut(product)
    cavity = block(65, 120, 0, 26).cut(outer).cut(block(15, 35, 0, 12, 1.5))
    parts = []
    for key, shape in (("product-C1", product), ("insert-core", core), ("insert-cavity", cavity)):
        assert shape.val().isValid() and len(shape.solids().vals()) == 1
        cq.exporters.export(shape, str(folder / f"{key}.step"))
        parts.append(dict(id=key, file=f"parts/{key}.step", category=key.split("-")[0]))
    (root / "parts-manifest.json").write_text(json.dumps(dict(parts=parts)), encoding="utf-8")
    (root / "machining-plan.json").write_text('{"layout": {}}', encoding="utf-8")
    request = dict(design={"product": {"name": "验证样件", "materialName": "ABS"}},
                   partsDir=str(folder), machiningPlanPath=str(root / "machining-plan.json"),
                   outDir=str(root / "drawings"), precisionSheets=True)
    return request, axes


def check_geometry():
    assert clip_segment((-2, 0), (1, 0), (-1, -1, 3, 1)) == ((-1, 0), (1, 0))
    assert clip_segment((-2, 0), (-2, 1), (-1, -1, 3, 1)) is None
    arc, = clip_arc((0, 0, 2, 275, 450), (1, -3, 3, 3))
    assert math.isclose(arc[3], 300) and math.isclose(arc[4], 420)
    assert not list(clip_arc((0, 0, 2, 0, 360), (-1, -1, 1, 1)))


def check_drawings(root):
    request, axes = fixture(root)
    ctx = drawing.DrawingsContext(request)
    assert ctx.sheet_total == 8
    assert drawing.DrawingsContext({**request, "precisionSheets": False}).sheet_total == 5
    product = ctx.load_solid(ctx.find_product_part()["path"])
    count, features, levels = axial_features(product)
    # 外廓圆角、内缘圆角都不应计作整圆柱面。
    assert count > 20 and len(features) == 4 and {0, 9, 11} <= set(levels)
    for x, y in axes:
        assert (x, y, 1.25, 0, 11, True) in features
        assert (x, y, 3.5, 0, 9, False) in features
    total = 0
    builders = precision_builders(ctx, drawing)
    assert [name for name, _ in builders] == ["06-制品精密结构图", "07-型芯精密结构图", "08-型腔精密结构图"]
    for name, builder in builders:
        sheet = builder()
        assert sheet.sheet_index == int(name[:2]) and sheet.sheet_total == 8
        entry, detail, _ = drawing.write_sheet_outputs(ctx, sheet, ["dxf", "svg", "pdf", "png"])
        assert detail["hatchSegments"] > 0 and detail["auditErrors"] == 0
        assert detail["pdf"]["ok"] and detail["png"]["ok"] and detail["svgNoScript"]
        assert not detail["layout"]["warnings"] and entry["detailViewCount"] == 2
        assert entry["verifiedDimensions"] == entry["dimCount"] >= 4
        assert entry["maxDimensionErrorMm"] < 1e-6
        total += entry["dimCount"]
        document = ezdxf.readfile(entry["dxf"])
        assert not document.audit().errors and document.units == 4
        space = document.modelspace()
        values = [entity.get_measurement() * entity.override().get("dimlfac", 1)
                  for entity in space.query("DIMENSION")]
        expected = (37, 93) if name.startswith("06") else (65, 120)
        for span in expected:
            assert any(math.isclose(value, span, abs_tol=1e-6) for value in values)
        svg = Path(entry["svg"]).read_text(encoding="utf-8")
        assert "iUniva模具设计" not in svg and "工作面轴测" in svg and "断面" in svg
        if name.startswith("08"):
            assert entry["holeTableRows"] == 0 and "距最低面" in svg
            continue
        is_product = name.startswith("06")
        assert entry["holeTableRows"] >= 4
        # 工作面朝向不同，型芯和制品的屏幕横坐标互反，孔表坐标仍按装配基准。
        scale = 1 / next(iter(space.query("DIMENSION"))).override().get("dimlfac", 1)
        for x, y in axes:
            x_screen = 165 + (-x if is_product else x) * scale
            y_screen = 340 + y * scale
            assert f"{x:.3f}" in svg and f"{y:.3f}" in svg
            assert any(math.isclose(entity.dxf.radius, 1.25 * scale, abs_tol=1e-6)
                       and math.dist(tuple(entity.dxf.center)[:2], (x_screen, y_screen)) < 1e-5
                       for entity in space.query("CIRCLE ARC"))
    del ctx.manifest["insert-core"]
    try:
        builders[1][1]()
    except drawing.DrawingsError:
        pass
    else:
        raise AssertionError("缺失逐件实体时不得使用合成毛坯")
    print(f"三张精密结构图均通过，已核算 {total} 个原生尺寸，工作面镜向、断面、柱孔坐标和缺件拒绝均符合预期")


if __name__ == "__main__":
    check_geometry()
    with tempfile.TemporaryDirectory() as workspace:
        check_drawings(Path(workspace))

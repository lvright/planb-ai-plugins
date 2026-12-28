"""
通过合成 STEP 独立核对直壁壳的开口方向、壁厚、口沿投影与导出的实体
"""
import math
from pathlib import Path
import sys
from tempfile import TemporaryDirectory

import cadquery as cq

sys.path.insert(0, str(Path(__file__).resolve().parents[2] / "host" / "python"))
from mold_analyze import AnalysisError, run_analysis
from mold_shell import shoulder_tools, split_profiled_steel
from mold_machining import build_support_pillars, nest_ejector_plates, PlanError
from mold_motion import verify_fixed_core_release


def rounded_block(width, length, height, radius):
    return (cq.Workplane("XY").box(width, length, height, centered=(True, True, False))
            .edges("|Z").fillet(radius).val())


def analyze(folder, key, shape, orientation="auto"):
    source = folder / (key + ".step")
    cq.exporters.export(shape, str(source))
    original = source.read_bytes()
    result = run_analysis({"path": str(source), "workDir": str(folder / key),
                           "options": {"orientation": orientation, "profiledParting": True}})
    assert source.read_bytes() == original, key
    analysis = result["analysis"]
    exported = cq.importers.importStep(analysis["productStepPath"]).val()
    assert len(exported.Solids()) == 1 and exported.isValid(), key
    assert math.isclose(exported.Volume(), shape.Volume(), rel_tol=1e-7), key
    return analysis["product"], exported


def check_shoulders():
    dims = {"steelHeightMm": 6, "wallEstimateMm": 1.3, "projectedAreaMm2": 4300}

    def shoulder(radius, x, z):
        outer = cq.Solid.makeCylinder(radius, 1, (x, 0, z - 1))
        return outer.cut(cq.Solid.makeCylinder(radius / 2, 3, (x, 0, z - 2)))

    # 下层沉肩应完整落在上层开口内，偏心超限时不得贯通两层。
    upper = shoulder(7, 4, 3.5)
    for offset, expected in [(0.1, 3), (1.5, 1)]:
        lower = shoulder(3, 4 + offset, -1)
        tools = shoulder_tools(cq, cq.Compound.makeCompound([upper, lower]), dims)
        assert len(tools) == expected, offset
        assert (min(tool.BoundingBox().zmin for tool in tools) < -1) == (expected == 3)
    print("阶梯沉肩投影及偏心越界拒绝通过")


def check_ejector():
    spacer = {"id": "spacer", "role": "spacer", "zBottomMm": 40, "zTopMm": 110,
              "widthMm": 260, "lengthMm": 300, "windowMm": {"xMm": 150, "yMm": 170}}
    moving = [{"id": str(z), "role": "ejector", "zBottomMm": z, "zTopMm": z + 20} for z in (0, 20)]
    support = {"id": "support", "role": "support", "zBottomMm": 110, "zTopMm": 140, "thicknessMm": 30}
    base = {"id": "base", "role": "clamp", "zBottomMm": -25, "zTopMm": 0, "thicknessMm": 25}
    layout = {"plates": [base, *moving, spacer, support], "widthMm": 260, "lengthMm": 300}
    columns = build_support_pillars({}, layout, [])
    assert columns and all(p["lengthMm"] == 110 + 2 * p["seatDepthMm"] for p in columns)
    nest_ejector_plates(layout, spacer, [], [], columns, [])
    assert spacer["zBottomMm"] == 0 and spacer["thicknessMm"] == 110
    for plate in moving:
        assert plate["nestedIn"] == spacer["id"]
        assert plate["widthMm"] + 4 == spacer["windowMm"]["xMm"]
        assert plate["lengthMm"] + 4 == spacer["windowMm"]["yMm"]
    spacer["windowMm"]["xMm"] = 250
    try:
        nest_ejector_plates(layout, spacer, [], [], columns, [])
        raise AssertionError("方铁壁厚不足应停止生成")
    except PlanError:
        pass
    print("支撑柱双座深、推板组内嵌、侧隙及壁厚不足拦截通过")


def check_side_pull():
    rod = cq.Solid.makeCylinder(2, 18, (-9, 0, 0), (1, 0, 0))
    solid = cq.Workplane("XY").box(12, 16, 12).val().cut(rod)
    pin = {"openingMm": 15, "driveStrokeMm": 4, "angleDeg": 15, "diaMm": 12,
           "shoulderOpeningMm": 14, "sliderBoreDiaMm": 12.26}
    for x, expected in [(0, "block"), (40, "sampled")]:
        motion = {"samples": [{"openingMm": 0.5}, {"openingMm": 15}], "status": "clear"}
        slider = {"id": "S", "motion": motion, "anglePin": pin,
                  "insert": {"axisVerified": True, "side": "cavity", "axis": [1, 0, 0]}}
        pieces = [{"id": "product-C1", "shape": solid}, {"id": "slider-1-insert", "shape": rod.translate((x, 0, 0))}]
        verify_fixed_core_release({"sliders": [slider]}, pieces, [])
        result = motion["releaseCheck"]
        assert result["status"] == expected, result
        if x == 0:
            sample = result["samples"][0]
            assert motion["status"] == "block" and sample["strokeMm"] == 0 and sample["overlapMm3"] > 0
        else:
            assert motion["status"] == "clear"
    print("定模侧芯在斜导柱空行程内的初段干涉与分离对照通过")


def check():
    check_shoulders()
    check_ejector()
    check_side_pull()
    width, length, height, radius, wall = 86, 32, 14, 4.5, 1.5
    depth = height - wall
    outside = rounded_block(width, length, height, radius)
    inside = rounded_block(width - 2 * wall, length - 2 * wall, depth, radius - wall)
    shell = outside.cut(inside)
    area = width * length - (4 - math.pi) * radius ** 2
    orientations = {
        "-Z": ((1, 0, 0), 0), "+Z": ((1, 0, 0), 180),
        "-X": ((0, 1, 0), 90), "+X": ((0, 1, 0), -90),
        "-Y": ((1, 0, 0), -90), "+Y": ((1, 0, 0), 90),
    }
    with TemporaryDirectory() as work:
        folder = Path(work)
        # 宽度小于射线长度上限，错误的外向采样会把内腔跨度也计入壁厚。
        for opening, (axis, angle) in orientations.items():
            posed = shell.rotate((0, 0, 0), axis, angle)
            product, exported = analyze(folder, "shell" + opening, posed)
            record = product["openShell"]
            assert record and record["sourceOpening"] == opening and record["opening"] == "-Z", opening
            assert record["depthMm"] == depth
            assert product["bboxMm"] == {"x": width, "y": length, "z": height}
            assert math.isclose(record["projectedAreaMm2"], area, abs_tol=1e-6)
            assert product["projectedAreaMm2"] == round(area, 1)
            assert product["wallThicknessMm"] == {"min": wall, "mean": wall, "method": "ray-sample"}
            assert not product["undercuts"] and not product["holes"]
            assert exported.cut(shell).Volume() < 1e-5, opening
            kept, original = analyze(folder, "keep" + opening, posed, "keep")
            assert kept["openShell"] is None and original.cut(posed).Volume() < 1e-5, opening
        print(f"六向开口定向及保留原朝向均通过，壁厚 {wall} mm，圆角投影 {area:.6f} mm²")

        # 穿孔壳不能沿用直壁挤出，须按原实体切除并复核孔芯。
        floor_hole = cq.Solid.makeCylinder(2, height + 2, (0, 0, -1))
        side_hole = cq.Solid.makeCylinder(2, length, (0, 0, depth / 2), (0, 1, 0))
        negatives = {
            "solid": outside,
            "plate-hole": outside.cut(floor_hole),
            "bottom-hole": shell.cut(floor_hole),
            "side-hole": shell.cut(side_hole),
        }
        for key, shape in negatives.items():
            product, exported = analyze(folder, key, shape)
            assert exported.cut(shape).Volume() < 1e-5, key
            if key in ("bottom-hole", "side-hole"):
                assert product["openShell"]["method"] == "profiled"
            else:
                assert product["openShell"] is None, key
            if key == "side-hole":
                assert any(item["kind"] == "side-hole" for item in product["undercuts"])
            if key == "plate-hole":
                assert any(item["through"] for item in product["holes"])
            if key == "solid":
                assert product["wallThicknessMm"]["min"] == height
        print("实心件和通孔板未误认壳体，穿孔壳保留真实孔壁，侧孔倒扣已识别")

        rib = cq.Workplane("XY").box(1, 26, 8).translate((10, 0, 9)).val()
        post = cq.Solid.makeCylinder(4, 10, (-17, 0, 3))
        bore = cq.Solid.makeCylinder(1.5, height, (-17, 0, 2))
        detailed = shell.fuse(rib, post).cut(bore, floor_hole).clean()
        posed = detailed.rotate((0, 0, 0), (0, 1, 0), 90).translate((10, 20, 30))
        product, shape = analyze(folder, "ribbed", posed)
        assert product["openShell"]["method"] == "profiled"
        assert product["openShell"]["sourceOpening"] == "-X"
        try:
            run_analysis({"path": str(folder / "ribbed.step"), "workDir": str(folder / "legacy"),
                          "options": {"orientation": "auto"}})
            raise AssertionError("旧版宿主无法读取分型方向，应停止生成")
        except AnalysisError as error:
            assert "重新打开" in str(error)
        assert not (folder / "legacy" / "product.step").exists()
        assert len(product["holes"]) == 2 and not product["undercuts"]
        assert product["geometry"]["sourceFaceCount"] == len(detailed.Faces())
        assert product["geometry"]["sourceEdgeCount"] == len(detailed.Edges())
        shape = shape.translate((30, -20, -10))
        assert shape.cut(detailed).Volume() < 1e-5
        blanks = {side: (side, cq.Workplane("XY").box(130, 80, 30).translate((0, 0, z)).val())
                  for side, z in (("core", -15), ("cavity", 15))}
        report = {"checks": []}
        split_profiled_steel(cq, blanks, [shape], report)
        assert len(report["checks"]) == 2 and all(row["residualMm3"] < 1e-5 for row in report["checks"])
        core, cavity = blanks["core"][1], blanks["cavity"][1]
        assert all(len(s.Solids()) == 1 and s.isValid() for s in (core, cavity))
        assert not core.isInside((10, 0, 8)) and core.isInside((9, 0, 8))
        assert core.isInside((-17, 0, 8)) and not core.isInside((-14, 0, 8))
        assert core.intersect(cavity).Volume() < 1e-5
        print("异向筋柱壳的筋槽、孔芯、内外型面及分型体积通过")


if __name__ == "__main__":
    check()

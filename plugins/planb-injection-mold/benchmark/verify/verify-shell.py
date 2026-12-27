"""
通过合成 STEP 独立核对直壁壳的开口方向、壁厚、口沿投影与导出的实体
"""
import math
from pathlib import Path
import sys
from tempfile import TemporaryDirectory

import cadquery as cq

sys.path.insert(0, str(Path(__file__).resolve().parents[2] / "host" / "python"))
from mold_analyze import run_analysis
from mold_shell import split_profiled_steel


def rounded_block(width, length, height, radius):
    return (cq.Workplane("XY").box(width, length, height, centered=(True, True, False))
            .edges("|Z").fillet(radius).val())


def analyze(folder, key, shape, orientation="auto"):
    source = folder / (key + ".step")
    cq.exporters.export(shape, str(source))
    original = source.read_bytes()
    result = run_analysis({"path": str(source), "workDir": str(folder / key),
                           "options": {"orientation": orientation}})
    assert source.read_bytes() == original, key
    analysis = result["analysis"]
    exported = cq.importers.importStep(analysis["productStepPath"]).val()
    assert len(exported.Solids()) == 1 and exported.isValid(), key
    assert math.isclose(exported.Volume(), shape.Volume(), rel_tol=1e-7), key
    return analysis["product"], exported


def check():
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

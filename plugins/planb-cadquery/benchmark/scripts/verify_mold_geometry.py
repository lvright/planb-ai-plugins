"""
独立核对模具方案的导向副、刃口、实体和原生标注
"""

import json
import math
import re
import sys
import tempfile
from contextlib import redirect_stdout, redirect_stderr
from io import StringIO
from collections import Counter
from pathlib import Path
from unittest.mock import patch

import cadquery as cq
import ezdxf
from OCP.BRepAdaptor import BRepAdaptor_Surface

sys.path.insert(0, str(Path(__file__).resolve().parents[2] / "host" / "drawing"))
from engineering_fits import limits, linear_deviation
from solid_check import extrude_plate, reduce_preview


def check_plate_input(hardware):
    import dxf_clean
    from drawing_units import UNIT_TO_MM

    plugins = Path(__file__).resolve().parents[3]
    source = "planb-hardware-mold" if hardware else "planb-injection-mold"
    sys.path.insert(0, str(plugins / source / "host" / "python"))
    if hardware:
        from hmold_analyze import AnalysisError, analyze_drawing as analyze
    else:
        from mold_analyze import AnalysisError, analyze_drawing_product as analyze

    assert set(UNIT_TO_MM) == set(range(1, 25))
    with tempfile.TemporaryDirectory() as tmp:
        step = Path(tmp) / "product.step"
        for units, mm in [(1, 25.4), (5, 10), (6, 1000), (8, 25.4e-6), (9, 0.0254), (0, 1), (4, 1)]:
            doc = ezdxf.new("R2010", units=units)
            model = doc.modelspace()

            def xy(x, y):
                return ((x - 27.73) / mm, (y + 12.281) / mm)

            model.add_lwpolyline([xy(0, 0), xy(160, 0), xy(160, 100), xy(0, 100)], close=True)
            holes = [(123.4, 76.3, 8), (43.5, 62.5, 6)]
            if units == 4:
                holes.extend((20 + x * 1.8, 10 + y * 1.8, 1.1) for x in range(9) for y in range(9))
            for x, y, diameter in holes:
                model.add_circle(xy(x, y), diameter / (2 * mm))
            model.add_lwpolyline([xy(116, 12), xy(136, 12), xy(136, 28), xy(116, 28)], close=True)
            path = Path(tmp) / "plate.dxf"
            doc.saveas(path)
            with redirect_stdout(StringIO()), redirect_stderr(StringIO()):
                result = analyze(str(path), "dxf", tmp, {"thicknessMm": 2})
            drawing = result["analysis"]["drawing"]
            assert drawing["calibration"]["unitToMm"] == mm, drawing["calibration"]
            if not units:
                assert "$INSUNITS" in str(result["analysis"]["source"]["warnings"])
            assert drawing["stepVerification"]["openings"] == len(holes) + 1
            shape = cq.importers.importStep(str(step)).val()
            centers = sorted((round(f.Center().x, 3), round(f.Center().y, 3))
                             for f in shape.Faces() if f.geomType() == "CYLINDER")
            assert centers == sorted((round(x - 80, 3), round(y - 50, 3)) for x, y, diameter in holes)
            volume = 2 * (160 * 100 - 20 * 16 - sum(math.pi * d * d / 4 for x, y, d in holes))
            assert abs(shape.Volume() - volume) < 0.001
            assert not shape.isInside((46, -30, 0)) and shape.isInside((46, 30, 0))
            clean = ezdxf.new("R2010", units=units)
            clean.modelspace().add_line((0, 0), (10 / mm, 0))
            clean.modelspace().add_line((10.008 / mm, 0), (20 / mm, 0))
            assert dxf_clean.clean_doc(clean, 0.01)["snapped"]["maxMovedMm"] == 0.004

        before = step.read_bytes()
        rectangle = [(0, 0), (100, 0), (100, 50), (0, 50)]
        for defect in ("crossing", "gap", "mixed"):
            doc = ezdxf.new("R2010", units=4)
            model = doc.modelspace()
            if defect == "crossing":
                model.add_lwpolyline([(0, 0, 0), (80, 0, 0), (80, 30, -1), (0, 30, 0)],
                                     format="xyb", close=True)
            else:
                model.add_lwpolyline(rectangle, close=defect != "gap")
            if defect == "mixed":
                for ratio in (1, 2):
                    model.add_linear_dim(base=(0, 10 * ratio), p1=(0, 0), p2=(100, 50),
                                         override={"dimlfac": ratio}).render()
            doc.saveas(path)
            try:
                with redirect_stdout(StringIO()), redirect_stderr(StringIO()):
                    analyze(str(path), "dxf", tmp, {"thicknessMm": 2})
            except AnalysisError as exc:
                assert ("比例" if defect == "mixed" else "闭合") in str(exc), exc
                assert step.read_bytes() == before
            else:
                raise AssertionError("未拦截错误图纸 " + defect)
        opening = {"diameterMm": 10, "xMm": 10, "yMm": 10}
        for profile, cuts in [(rectangle, [dict(opening, xMm=99)]),
                              (rectangle, [opening, dict(opening, xMm=12)]),
                              ([(0, 0), (20, 10), (0, 10), (20, 0)], [])]:
            try:
                extrude_plate(str(step), profile, cuts, 2)
            except ValueError:
                assert step.read_bytes() == before
            else:
                raise AssertionError("无效轮廓被误当成可加工板件")


def check_preview_mesh():
    from vtkmodules.vtkFiltersSources import vtkSphereSource
    source = vtkSphereSource()
    source.SetPhiResolution(112)
    source.SetThetaResolution(144)
    source.Update()
    mesh = source.GetOutput()
    # 模拟 STL 三角形独立顶点，焊接后每条边应仍有两个邻面。
    points = [mesh.GetPoint(mesh.GetCell(i).GetPointId(j))
              for i in range(mesh.GetNumberOfCells()) for j in range(3)]
    vertices, indices = reduce_preview(points, list(range(len(points))), 5000, [])
    edges = Counter(tuple(sorted((indices[i + k], indices[i + (k + 1) % 3])))
                    for i in range(0, len(indices), 3) for k in range(3))
    assert 0 < len(indices) <= 15000 and set(edges.values()) == {2}
    assert len(vertices) - len(edges) + len(indices) // 3 == 2


def check_ranges():
    for upper, low, high in ((6, 4, 24), (10, 5, 29), (18, 6, 35), (30, 7, 41),
                             (50, 9, 50), (65, 10, 59), (80, 10, 59), (100, 12, 69), (120, 12, 69)):
        assert limits(upper, "H7/g6")["diametralClearanceUm"] == [low, high]
        assert limits(upper, "H7/h6")["diametralClearanceUm"][0] == 0
        assert limits(upper, "H7/r6")["type"] == "interference"
        assert limits(upper, "H7/m6")["type"] == "transition"
    assert limits(65.001, "H7/r6")["shaftMm"] == [65.044, 65.063]
    assert limits(3, "H7/g6") is None and limits(120.01, "H7/h6") is None
    assert limits(12, "H6/k5") is None and limits(math.nan, "H7/g6") is None
    assert linear_deviation(0.49, "m") is None and linear_deviation(0.5, "f") == 0.05
    assert linear_deviation(6, "m") == 0.1 and linear_deviation(6.001, "m") == 0.2
    assert linear_deviation(400, "m") == 0.5 and linear_deviation(400.1, "m") == 0.8
    assert linear_deviation(4000, "f") is None and linear_deviation(4000, "m") == 2


def check_drawings(folder):
    values = {}
    for path in folder.glob("*.dxf"):
        model = ezdxf.readfile(path).modelspace()
        measures = []
        for dim in model.query("DIMENSION"):
            assert "<>" in dim.dxf.text, (path, dim.dxf.text)
            measured = abs(dim.get_measurement() * dim.override().get("dimlfac", 1))
            labels = [entity.plain_text() for entity in dim.virtual_entities()
                      if entity.dxftype() in ("TEXT", "MTEXT")]
            assert len(labels) == 1, (path, labels)
            numbers = [float(n) for n in re.findall(r"\d+(?:\.\d+)?", labels[0])]
            assert any(abs(measured - n) < 0.050001 for n in numbers), (path, labels, measured)
            measures.append(round(measured, 3))
        assert len(measures) >= 4, path
        values[path.stem] = measures
    return values


def check_double_row():
    from hmold_drawings import DrawingsContext, build_sheet_strip, build_dxf

    strip = {"mode": "double-row", "rowCount": 2, "rowSpacingMm": 182, "rotationDeg": 90,
             "widthMm": 380, "pitchMm": 97, "edgeMm": 9, "bridgeMm": 2, "stageCount": 3}
    product = {"outline": [[-90, -47.5], [90, -47.5], [90, 47.5], [-90, 47.5]],
               "openings": [{"shape": "circle", "diameterMm": 8, "xMm": -60, "yMm": -17.5}]}
    part = {"blankLengthMm": 180, "blankWidthMm": 95, "thicknessMm": 1.5}
    with tempfile.TemporaryDirectory() as tmp:
        ctx = DrawingsContext({"outDir": tmp, "design": {"part": part, "strip": strip},
                               "analysis": {"product": product}})
        sheet = build_sheet_strip(ctx, 2)
        doc, failed = build_dxf(sheet)
        assert not failed
        target = Path(tmp) / "strip.dxf"
        doc.saveas(target)
        model = ezdxf.readfile(target).modelspace()
        circles = [c for c in model.query("CIRCLE") if c.dxf.layer == "PUNCH"]
        assert len(circles) == 6, len(circles)
        frames = [p for p in model.query("LWPOLYLINE") if p.dxf.layer == "STRIP"]
        assert len(frames) == 1 and frames[0].closed
        bounds = list(frames[0].vertices_in_wcs())
        x0, y0 = min(p.x for p in bounds), min(p.y for p in bounds)
        scale = circles[0].dxf.radius / 4
        actual = sorted((round((c.dxf.center.x - x0) / scale, 2),
                         round((c.dxf.center.y - y0) / scale, 2)) for c in circles)
        expected = [(97 * i + 66, y - 60) for i in range(3) for y in [99, 281]]
        assert actual == expected, (actual, expected)
        dims = check_drawings(Path(tmp))["strip"]
        assert sorted(dims) == [9, 95, 97, 180, 380], dims


def check_overlap():
    import mold_assembly

    block = cq.Workplane("XY").box(10, 10, 10).val()
    parts = [{"id": "a", "shape": block}, {"id": "b", "shape": block.translate((8, 0, 0))}]
    for kind in ("clear", "contact"):
        pairs = [("a", "b", kind)]
        actual = mold_assembly.check_interference(cq, parts, pairs, [])
        assert actual["summary"]["status"] == "deviation", actual
        assert [p["overlapMm3"] for p in actual["unexpected"]] == [200], actual
        # 求交失败只允许进入复核，不能算作零重叠或预期接触。
        with patch.object(mold_assembly, "BRepAlgoAPI_Common", side_effect=RuntimeError("求交失败")):
            unresolved = mold_assembly.check_interference(cq, parts, pairs, [])
        assert unresolved["summary"]["status"] == "review", unresolved
        assert [p["reason"] for p in unresolved["needsReview"]] == ["volume-unavailable"], unresolved
        assert not any(unresolved[k] for k in ("unexpected", "clearPairs", "expectedContacts", "intendedPairs"))


def axial_cylinders(shape):
    for face in shape.Faces():
        if face.geomType() != "CYLINDER":
            continue
        cylinder = BRepAdaptor_Surface(face.wrapped).Cylinder()
        axis = cylinder.Axis()
        origin = axis.Location()
        if abs(axis.Direction().Z()) > 0.999999 and math.hypot(origin.X(), origin.Y()) < 1e-5:
            box = face.BoundingBox()
            yield tuple(round(v, 4) for v in (2 * cylinder.Radius(), box.zmin, box.zmax))


def check_sprue(folder, plan, part, model, tables):
    hot = plan["hotRunner"]["enabled"]
    ring = plan["locatingRing"]
    plate = max(plan["layout"]["plates"], key=lambda p: p["zTopMm"])
    top = plate["zTopMm"]
    stop = top - ring["seatDepthMm"]
    assert (ring["outerDiaMm"], ring["innerDiaMm"], ring["thicknessMm"], ring["seatDepthMm"]) == (100, 40, 12, 5)
    ring_body = part("locating-ring")
    assert {(100, stop, top), (40, top, top + 12)} <= set(axial_cylinders(ring_body))
    assert abs(ring_body.BoundingBox().zlen - 17) < 0.001
    # 加工深度从面板顶面累计，逐段实测的圆柱面只占相邻台阶之间的一段。
    seats = [("定位圈安装止口", ring["seatDiaMm"], ring["seatDepthMm"])]
    if hot:
        assert not plan["sprueBushing"] and plan["gating"]["sprueBore"] is None
        bushing, = plan["hotRunner"]["sprueBushings"]
        sleeve = part("hot-runner-sprue-bushing-" + bushing["id"])
        low, high = bushing["zBottomMm"], bushing["zTopMm"]
        inlet = outlet = bushing["boreDiaMm"]
        assert inlet == 24 and (inlet, low, high) in set(axial_cylinders(sleeve))
        seats.append(("热浇口套过孔", bushing["mountDiaMm"], bushing["mountDepthMm"]))
        title = "局部剖视 II（热浇口套 / 定位圈）"
        note = "热浇口套直孔 Φ24"
    else:
        bushing = plan["sprueBushing"]
        sleeve = part("sprue-bushing")
        low, high = round(top - bushing["lengthMm"], 4), top
        inlet, outlet = bushing["smallDiaMm"], bushing["bigDiaMm"]
        assert (inlet, outlet) == (16, 22)
        bore = plan["gating"]["sprueBore"]
        assert (2 * bore["topRadiusMm"], 2 * bore["bottomRadiusMm"]) == (inlet, outlet)
        assert (bore["bottomZmm"], bore["topZmm"]) == (low, high)
        seats.extend([("浇口套法兰沉孔", bushing["flangeSeatDiaMm"], bushing["flangeThicknessMm"]),
                      ("浇口套安装孔", bushing["mountDiaMm"], plate["thicknessMm"])])
        title = "局部剖视 II（浇口套 / 定位圈）"
        note = "浇口套内锥，喷嘴侧 Φ16，分型面侧 Φ22"
    # 两端必须属于同一内壁，以免相对的盲孔或阶梯孔被误判为贯通。
    surfaces = []
    for face in sleeve.Faces():
        if face.geomType() == ("CYLINDER" if hot else "CONE"):
            surfaces.append({(round(edge.Center().z, 4), round(edge.radius() * 2, 4)) for edge in face.Edges()
                             if edge.geomType() == "CIRCLE" and math.hypot(edge.Center().x, edge.Center().y) < 1e-5})
    assert {(high, inlet), (low, outlet)} in surfaces, surfaces
    assert abs(sleeve.BoundingBox().zlen - (high - low)) < 0.001
    assert bushing["outerDiaMm"] in {d for d, _, _ in axial_cylinders(sleeve)}
    assert round(bushing["mountDiaMm"] - bushing["outerDiaMm"], 4) == 0.16
    holes = set(axial_cylinders(part("plate-" + plate["id"])))
    rows = tables["plates"][plate["id"]]
    recorded = [(r["purpose"], r["diaMm"], r["depthMm"]) for r in rows
                if "浇口套" in r["purpose"] or "定位圈" in r["purpose"]]
    assert sorted(recorded) == sorted(seats), (recorded, seats)
    previous = top
    for purpose, dia, depth in seats:
        assert (dia, round(top - depth, 4), previous) in holes, (purpose, holes)
        previous = round(top - depth, 4)
    svg = (folder / "drawings" / "01-模具总装图.svg").read_text()
    dxf = "\n".join(e.plain_text() for e in model.query("TEXT MTEXT"))
    for text in (svg, dxf):
        assert title in text and note in text and "定位圈外露 12 mm，止口深 5 mm" in text, title
        assert "同轴 Φ0.05" not in text and "浇口套 A 型 Φ16" not in text
        if hot:
            assert "浇口套法兰沉孔" not in text and "浇口套内锥" not in text
        for purpose, dia, depth in seats:
            label = f"{purpose} Φ{dia:g} 深 {depth:g}"
            assert label in text, label
    # 只检局部剖视 II 内的原生标注，避免总装同名尺寸掩盖漏标。
    dims = [d for d in model.query("DIMENSION") if 404 < d.dxf.defpoint.x < 648 and 62 < d.dxf.defpoint.y < 150]
    def measurement(dimension):
        return round(abs(dimension.get_measurement() * dimension.override().get("dimlfac", 1)), 4)

    measurements = Counter((d.dxf.text, measurement(d)) for d in dims)
    expected = Counter(("Φ<>", v) for v in [40, 100, outlet, bushing["outerDiaMm"]])
    expected.update([("<>", 17), ("<>", round(high - low, 4))])
    assert expected <= measurements, (expected, measurements)
    outer = next(d for d in dims if d.dxf.text == "Φ<>" and measurement(d) == ring["outerDiaMm"])
    axis = (outer.dxf.defpoint2.x + outer.dxf.defpoint3.x) / 2
    gap = inlet / (2 * outer.override().get("dimlfac", 1))
    hatches = [e for e in model.query('LINE[layer=="HATCH"]')
               if 404 < e.dxf.start.x < 648 and 62 < e.dxf.start.y < 150]
    assert hatches and all(min(e.dxf.start.x, e.dxf.end.x) >= axis + gap - 0.001 or
                           max(e.dxf.start.x, e.dxf.end.x) <= axis - gap + 0.001 for e in hatches)


def check_parts(folder):
    def part(name):
        result = cq.importers.importStep(str(folder / "3d" / "parts" / (name + ".step"))).val()
        assert result.isValid() and len(result.Solids()) == 1, name
        return result

    def cylinders(body):
        return {round(BRepAdaptor_Surface(face.wrapped).Cylinder().Radius() * 2, 6)
                for face in body.Faces() if face.geomType() == "CYLINDER"}

    plan = json.loads((folder / "3d" / "machining-plan.json").read_text())
    report = json.loads((folder / "3d" / "assembly-report.json").read_text())
    step = report["stepVerification"]
    assert step["valid"] and step["solids"] == report["solidCount"] == report["partsCount"]
    assert not step["multiSolidComponents"] and step["maxBoundsDeltaMm"] <= 0.01
    assert step["maxVolumeDeltaRatio"] <= 1e-4
    hardware = "cuttingEdges" in plan
    mass = report["massEstimate"]
    parts = json.loads((folder / "3d" / "parts-manifest.json").read_text())["parts"]
    excluded = [p for p in parts if p["category"] == ("strip" if hardware else "product")]
    assert excluded and [p["id"] for p in excluded] == mass["excludedPartIds"]
    net_volume = step["volumeMm3"] - sum(p["volumeMm3"] for p in excluded)
    assert abs(net_volume * 7.85e-6 - mass["estimatedKg"]) < 0.002, mass
    drawing = ezdxf.readfile(next((folder / "drawings").glob("01-*.dxf")))
    labels = [e.dxf.text for e in drawing.modelspace().query("TEXT")]
    assert "估算 %.1f kg" % mass["estimatedKg"] in labels
    assert "见明细表" in labels
    check_plate_input(hardware)
    data = plan["guideFits"][0]
    assert not data["needsReview"]
    pin = part("guide-post-1" if hardware else "guide-pin-1")
    sleeve = part("guide-bushing-1")
    assert round(sum(data["running"]["shaftMm"]) / 2, 6) in cylinders(pin), cylinders(pin)
    assert round(sum(data["running"]["holeMm"]) / 2, 6) in cylinders(sleeve), cylinders(sleeve)
    fixed = data["pinSeat"]["basicMm"]
    outer = data["seat"]["basicMm"]
    assert fixed in cylinders(pin) and outer in cylinders(sleeve)
    assert fixed in cylinders(part("plate-lower-shoe" if hardware else "plate-core-plate"))
    assert outer in cylinders(part("plate-upper-shoe" if hardware else "plate-cavity-plate"))
    values = check_drawings(folder / "drawings")
    if hardware:
        check_double_row()
        edges = plan["cuttingEdges"]
        gap = edges["clearancePerSideMm"]
        assert edges["layout"] == "opposed-compound" and gap > 0
        punch = part("punch-blank")
        die = plan["dieInsert"]["openings"][0]["points"]
        span = max(p[0] for p in die) - min(p[0] for p in die)
        assert abs(punch.BoundingBox().xlen - (span - 2 * gap)) < 0.001
        assert round(8 + 2 * gap, 6) in cylinders(punch)
        plate = part("plate-punch-retainer").BoundingBox()
        measurements = values["03-凸模固定板与凹模板"]
        for length in (plate.xlen, plate.ylen, punch.BoundingBox().xlen):
            assert round(length, 3) in measurements, (length, measurements)
    else:
        bushing = plan["guideBushings"][0]
        assert bushing["standard"] == "GB/T 4169.3-2006", bushing["standard"]
        assert plan["guidePins"][0]["standard"] == "GB/T 4169.4-2006"
        assert plan["returnPins"][0]["standard"] == "GB/T 4169.13-2006"
        assert abs(bushing["lengthMm"] - sleeve.BoundingBox().zlen) < 0.001
        assert abs(bushing["bodyLengthMm"] + bushing["headThicknessMm"] - bushing["lengthMm"]) < 0.001
        assert bushing["bodyLengthMm"] in values["01-模具总装图"]
        seat = next(f for f in sleeve.Faces() if f.geomType() == "CYLINDER" and
                    abs(BRepAdaptor_Surface(f.wrapped).Cylinder().Radius() * 2 - outer) < 1e-5)
        assert abs(bushing["pressFitLengthMm"] - seat.BoundingBox().zlen) < 0.001
        details = json.loads((folder / "report.json").read_text())["manufacturing"]["drawings"]
        tables = details["coordinateTables"]
        check_overlap()
        check_sprue(folder, plan, part, drawing.modelspace(), tables)
        assert len(tables["ejector"]) == sum(len(plan[key]) for key in ("returnPins", "ejectorPins", "koHoles", "springs"))
        assert len(tables["cooling"]) == sum(len(c["bores"]) for c in plan["cooling"]["circuits"])
        if plan["hotRunner"].get("enabled") is False:
            assert not details["mechanism"]["views"]["hotRunner"]
            assert "热流道剖视" not in (folder / "drawings" / "01-模具总装图.svg").read_text()
        verification = report["cavityVerification"]
        assert verification["status"] == "verified" and len(verification["checks"]) == 2
        for entry in verification["checks"]:
            assert entry["residualMm3"] < 1e-4 and entry["removedMm3"] > 0
            name = "02-型腔镶件图" if entry["partId"] == "insert-cavity" else "03-型芯镶件图"
            solid = part(entry["partId"]).BoundingBox()
            for length in (solid.xlen, solid.ylen, entry["depthMm"]):
                assert round(length, 3) in values[name], (length, values[name])
    return f"{step['solids']} 个有效实体，{sum(map(len, values.values()))} 个可重算尺寸，7 份单位样件与 83 孔实测"


if __name__ == "__main__":
    check_ranges()
    check_preview_mesh()
    print(check_parts(Path(sys.argv[1])))

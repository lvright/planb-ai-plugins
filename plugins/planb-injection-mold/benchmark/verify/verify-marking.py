"""
从刻字后实体与独立回读的零件核对刻深、避让和朝向
"""
import sys
from pathlib import Path
from tempfile import TemporaryDirectory

import cadquery as cq

sys.path.insert(0, str(Path(__file__).resolve().parents[2] / "host" / "python"))
from mold_marking import mark_components, projection_record


def block(key, size, origin=(0, 0, 0)):
    return {"id": key, "shape": cq.Solid.makeBox(*size, cq.Vector(*origin))}


def check():
    plate = block("plate-cavity-plate", (220, 80, 20))
    hole = cq.Solid.makeCylinder(8, 90, cq.Vector(110, -5, 10), cq.Vector(0, 1, 0))
    plate["shape"] = plate["shape"].cut(hole)
    product = block("product", (220, 80, 20), (0, 0, 30))
    thin = block("plate-thin", (90, 80, 5), (0, 0, 55))
    blank = block("plate-core-plate", (100, 80, 20), (0, 0, 70))
    cover = block("cover", (100, 10, 20), (0, -10, 70))
    vendor = dict(block("plate-vendor", (100, 80, 20), (0, 0, 100)), standard=True)
    small = block("plate-small", (40, 20, 10), (0, 0, 130))
    trapped = block("plate-pocket", (42, 42, 10), (0, 0, 150))
    trapped["shape"] = trapped["shape"].cut(cq.Solid.makeBox(40, 40, 12, cq.Vector(1, 1, 149)))
    insert = block("die-insert", (100, 80, 20), (0, 0, 180))
    parts = [blank, product, thin, cover, vendor, small, trapped, insert, plate]
    sources = [part["shape"] for part in parts]
    warnings = []
    review = mark_components(cq, parts, warnings)
    assert not warnings and review["marks"] == [plate["marking"]], review
    assert all(part["shape"] is source and "marking" not in part for part, source in zip(parts[:-1], sources))
    cut = plate["shape"]
    assert mark_components(cq, parts, warnings) == review and plate["shape"] is cut
    mark = plate["marking"]
    assert mark["text"] == "iUniva模具设计" and mark["face"] == "-Y" and mark["heightMm"] == 4
    assert abs(mark["centerMm"][0] - 110) >= mark["widthMm"] / 2 + 8 + 2.5
    with TemporaryDirectory() as folder:
        path = Path(folder) / "parts"
        path.mkdir()
        record = projection_record(cq, plate, path, "test.step", [])
        cq.exporters.export(plate["shape"], str(path / "test.step"))
        after = cq.importers.importStep(str(path / "test.step")).val()
        before = cq.importers.importStep(str(path.parent / record["projectionFile"])).val()
        assert after.isValid() and len(after.Solids()) == 1
        recess = before.cut(after)
        assert len(recess.Solids()) == 21
        assert abs(recess.Volume() - mark["removedMm3"]) < 0.001
        assert abs(recess.BoundingBox().ylen - 0.15) < 0.0001
        assert abs(recess.BoundingBox().xmin - mark["centerMm"][0] + mark["widthMm"] / 2) < 0.0001
    unsafe = [thin, vendor, trapped, insert, product]
    rejected = mark_components(cq, unsafe, warnings)
    assert warnings and not rejected["marks"] and len(rejected["skipped"]) == 3
    assert all("marking" not in part for part in unsafe)
    # 首选模板不足厚时换板，正面受遮挡时避让到背面。
    thin["id"] = "plate-cavityPlate"
    fallback = mark_components(cq, [blank, thin, cover, small], [])
    assert fallback["marks"] == [blank["marking"]] and blank["marking"]["face"] == "+Y"
    assert fallback["skipped"][0]["id"] == thin["id"] and "marking" not in small
    # 重建后有更优先的模板也不能重复刻字。
    preferred = block("plate-cavityPlate", (80, 60, 20))
    assert mark_components(cq, [preferred, blank], [])["marks"] == fallback["marks"]
    assert "marking" not in preferred
    assert mark_components(cq, [small, preferred], [])["marks"] == [preferred["marking"]]
    try:
        mark_components(cq, [plate, blank], [])
    except ValueError as error:
        assert "多处刻字" in str(error)
    else:
        raise AssertionError("已含多处刻字的模板不能继续装配")
    print("整套模具单处刻字、换板避让、重复调用及无安全位置检查通过，STEP 回读 21 个轮廓区域，刻深 0.15 mm")


if __name__ == "__main__":
    check()

"""
从刻字后实体与独立回读的零件核对刻深、避让和朝向
"""
import sys
from pathlib import Path
from tempfile import TemporaryDirectory

import cadquery as cq

sys.path.insert(0, str(Path(__file__).resolve().parents[2] / "host" / "python"))
from hmold_marking import mark_components, projection_record


def block(key, size, origin=(0, 0, 0)):
    return {"id": key, "shape": cq.Solid.makeBox(*size, cq.Vector(*origin))}


def check():
    plate = block("plate-test", (220, 80, 20))
    hole = cq.Solid.makeCylinder(8, 90, cq.Vector(110, -5, 10), cq.Vector(0, 1, 0))
    plate["shape"] = plate["shape"].cut(hole)
    product = block("product", (220, 80, 20), (0, 0, 30))
    thin = block("plate-thin", (90, 80, 5), (0, 0, 55))
    blank = block("plate-back", (100, 80, 20), (0, 0, 70))
    cover = block("cover", (100, 10, 20), (0, -10, 70))
    vendor = dict(block("plate-vendor", (100, 80, 20), (0, 0, 100)), standard=True)
    small = block("plate-small", (40, 20, 10), (0, 0, 130))
    trapped = block("plate-pocket", (42, 42, 10), (0, 0, 150))
    trapped["shape"] = trapped["shape"].cut(cq.Solid.makeBox(40, 40, 12, cq.Vector(1, 1, 149)))
    parts = [plate, product, thin, blank, cover, vendor, small, trapped]
    review = mark_components(cq, parts, [])
    assert len(review["marks"]) == 3 and len(review["skipped"]) == 3, review
    assert "marking" not in product and "marking" not in vendor and "marking" not in trapped
    assert blank["marking"]["face"] == "+Y" and small["marking"]["heightMm"] == 4
    mark = plate["marking"]
    assert mark["text"] == "iUniva模具设计" and mark["face"] == "-Y"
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
    print("刻字通过，三处刻字、三处避让，独立回读核对 21 个轮廓区域及 0.15 mm 刻深")


if __name__ == "__main__":
    check()

"""
用有偏心开窗和通孔的制品核对镶件、水平出射方向、浇口避空和错误放行
"""
from pathlib import Path
import sys
from tempfile import TemporaryDirectory
import cadquery as cq

sys.path.insert(0, str(Path(__file__).resolve().parents[2] / "host" / "python"))
from mold_contact import inspect_faces, verify_transfer
from mold_seats import gate_seat, FlatSeats
from mold_shell import split_profiled_steel


def block(x, y, z, start):
    return cq.Solid.makeBox(x, y, z, start)


with TemporaryDirectory() as directory:
    path = Path(directory)
    base = block(50, 80, 12, (-25, -40, 0)).cut(block(46, 76, 10, (-23, -38, 0)))
    window = block(16, 14, 6, (-8, -7, 8))
    product = base.cut(window)
    seat = gate_seat(cq, product, {"partingPositionMm": 0})
    assert seat and seat["radiusMm"] > 3 and seat["zMm"] == 12
    assert abs(seat["xMm"]) > 8 or abs(seat["yMm"]) > 7
    sampler = FlatSeats(cq, product, -1)
    assert not sampler.match(0, 0, 1) and not sampler.match(8.5, 0, 2)
    assert sampler.match(15, 15, 2)[0] == 10
    blanks = {role: (role, block(90, 120, 24, (-45, -60, depth)))
              for role, depth in (("core", -24), ("cavity", 0))}
    split_profiled_steel(cq, blanks, [product], {"checks": []})
    for role, shape in blanks.values():
        cq.exporters.export(shape, str(path / ("insert-" + role + ".step")))
    p = str(path / "product-C1.step")
    cq.exporters.export(product, p)
    rows = [{"id": "product-C1", "shape": product}]
    audit = verify_transfer(cq, directory, rows, p, 1, True, [])
    first = audit["cavities"][0]
    assert first["sampled"] == len(product.Faces()) and not audit["review"], first
    assert first["core"] + first["cavity"] + first["seam"] == first["faces"]
    cq.exporters.export(base, str(path / "plain.step"))
    try:
        verify_transfer(cq, directory, rows, path / "plain.step", 1, True, [])
        raise AssertionError("缺窗产品不应通过回读")
    except ValueError as error:
        assert "收缩" in str(error)
    # 顶出方向上方故意增加一块钢，检查首次受阻行程是否正确。
    plate = block(12, 8, 2, (-6, -4, 0))
    obstruction = block(12, 8, 1, (-6, -4, 3))
    collision = inspect_faces(plate, [("core", obstruction, 1)])
    assert collision["trapped"] > 0
    assert any(abs(issue.get("coreTravelMm", 0) - 1.02) < 1e-5 for issue in collision["issues"])
    print("成型面逐件回读、开窗避让、顶针端面、异版拒绝与受阻行程通过")

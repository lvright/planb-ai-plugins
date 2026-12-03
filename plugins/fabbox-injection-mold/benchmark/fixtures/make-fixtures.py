"""
生成 fabbox-injection-mold 验收夹具：带孔与凸台的 STEP 零件、带孔槽的 DXF 板件，
以及工艺可行性闸门用的 12 齿小齿轮 / 双实体装配体 / 微型件 STEP
"""

import json
import os
import sys


def build_step(output_path):
    import cadquery as cq

    plate = cq.Workplane("XY").box(120, 80, 6, centered=(True, True, False))
    holes = [(-45, -28), (45, -28), (45, 28), (-45, 28)]
    plate = (
        plate.faces(">Z")
        .workplane()
        .pushPoints(holes)
        .hole(8)
    )
    boss = cq.Workplane("XY").circle(20).extrude(12).translate((0, 0, 6))
    part = plate.union(boss)
    cq.exporters.export(part, output_path)
    box = part.val().BoundingBox()
    return {
        "bbox": [box.xlen, box.ylen, box.zlen],
        "volume": part.val().Volume(),
        "holes": len(holes),
    }


def build_dxf(output_path):
    import ezdxf

    doc = ezdxf.new("R2010")
    doc.header["$INSUNITS"] = 4
    msp = doc.modelspace()
    layer = doc.layers.add("OUTLINE")
    msp.add_lwpolyline(
        [(0, 0), (160, 0), (160, 100), (0, 100)],
        close=True,
        dxfattribs={"layer": "OUTLINE"},
    )
    for x, y in [(20, 20), (140, 20), (140, 80), (20, 80)]:
        msp.add_circle((x, y), radius=3, dxfattribs={"layer": "OUTLINE"})
    msp.add_line((10, 55), (55, 55), dxfattribs={"layer": "OUTLINE"})
    msp.add_line((105, 55), (150, 55), dxfattribs={"layer": "OUTLINE"})
    doc.layers.add("TEXT")
    msp.add_text("材料 ABS", dxfattribs={"layer": "TEXT", "height": 2.5}).set_placement((10, 108))
    doc.saveas(output_path)
    return {"size": os.path.getsize(output_path)}


def build_gear_step(output_path):
    """
    12 齿 Ø10×3 小齿轮：轮体、12 个径向轮齿与中心 Ø2 通孔
    """
    import cadquery as cq

    body = cq.Workplane("XY").circle(4).extrude(3)
    teeth = None
    for index in range(12):
        tooth = (
            cq.Workplane("XY")
            .box(1.5, 1.0, 3, centered=(True, True, False))
            .translate((4.25, 0, 0))
            .rotate((0, 0, 0), (0, 0, 1), index * 30)
        )
        teeth = tooth if teeth is None else teeth.union(tooth)
    blank = body.union(teeth).intersect(cq.Workplane("XY").circle(5).extrude(3))
    part = blank.cut(cq.Workplane("XY").circle(1).extrude(3))
    cq.exporters.export(part, output_path)
    box = part.val().BoundingBox()
    return {
        "bbox": [box.xlen, box.ylen, box.zlen],
        "volume": part.val().Volume(),
        "teeth": 12,
        "boreMm": 2.0,
    }


def build_assembly_step(output_path):
    """
    两个分离立方体组成的装配体 STEP，用于多实体拒绝判定
    """
    import cadquery as cq

    left = cq.Workplane("XY").box(20, 20, 10, centered=(True, True, False)).val()
    right = (
        cq.Workplane("XY")
        .box(20, 20, 10, centered=(True, True, False))
        .translate((30, 0, 0))
        .val()
    )
    compound = cq.Compound.makeCompound([left, right])
    cq.exporters.export(compound, output_path)
    box = compound.BoundingBox()
    return {
        "bbox": [box.xlen, box.ylen, box.zlen],
        "volume": left.Volume() + right.Volume(),
        "solidCount": 2,
    }


def build_micro_step(output_path):
    """
    2×2×0.5 微型立方体 STEP，用于微注塑拒绝判定
    """
    import cadquery as cq

    part = cq.Workplane("XY").box(2, 2, 0.5, centered=(True, True, False))
    cq.exporters.export(part, output_path)
    box = part.val().BoundingBox()
    return {
        "bbox": [box.xlen, box.ylen, box.zlen],
        "volume": part.val().Volume(),
    }


def main():
    output_dir = os.path.abspath(sys.argv[1] if len(sys.argv) > 1 else ".")
    os.makedirs(output_dir, exist_ok=True)
    result = {"ok": True, "dir": output_dir}
    try:
        step_path = os.path.join(output_dir, "product-plate.step")
        dxf_path = os.path.join(output_dir, "product-plate.dxf")
        gear_path = os.path.join(output_dir, "tiny-gear.step")
        assembly_path = os.path.join(output_dir, "assembly-pair.step")
        micro_path = os.path.join(output_dir, "micro-part.step")
        result["step"] = {"path": step_path, **build_step(step_path)}
        result["dxf"] = {"path": dxf_path, **build_dxf(dxf_path)}
        result["gear"] = {"path": gear_path, **build_gear_step(gear_path)}
        result["assembly"] = {"path": assembly_path, **build_assembly_step(assembly_path)}
        result["micro"] = {"path": micro_path, **build_micro_step(micro_path)}
    except Exception as error:
        result = {"ok": False, "error": str(error), "trace": __import__("traceback").format_exc(limit=3)}
    print("FABBOX_MOLD_FIXTURES " + json.dumps(result, ensure_ascii=False))
    sys.exit(0 if result.get("ok") else 1)


if __name__ == "__main__":
    main()

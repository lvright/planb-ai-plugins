"""
生成五金模具验收夹具：SECC/SUS304 平板件 DXF、无板厚与细孔距 DXF、厚板/塑料 DXF，
以及厚块、双实体装配体与微型件 STEP，供工艺闸门与示意级验收复用
"""

import json
import math
import os
import sys


def add_text(msp, text, position, height=2.5):
    msp.add_text(text, dxfattribs={"layer": "TEXT", "height": height}).set_placement(position)


def new_dxf():
    import ezdxf

    doc = ezdxf.new("R2010")
    doc.header["$INSUNITS"] = 4
    doc.layers.add("OUTLINE")
    doc.layers.add("TEXT")
    doc.layers.add("BEND")
    return doc


def add_outline(msp, width, height):
    msp.add_lwpolyline(
        [(0, 0), (width, 0), (width, height), (0, height)],
        close=True,
        dxfattribs={"layer": "OUTLINE"},
    )


def add_holes(msp, holes):
    for x, y, radius in holes:
        msp.add_circle((x, y), radius=radius, dxfattribs={"layer": "OUTLINE"})


def build_sec_plate_dxf(output_path):
    """
    SECC 1.5 mm 平板件：180×95 外轮廓、4×Φ8 孔、材料/板厚文字与 1 处折弯线注记
    """
    doc = new_dxf()
    msp = doc.modelspace()
    add_outline(msp, 180, 95)
    add_holes(msp, [(30, 30, 4), (150, 30, 4), (30, 65, 4), (150, 65, 4)])
    msp.add_line((0, 47.5), (180, 47.5), dxfattribs={"layer": "BEND"})
    add_text(msp, "材料 SECC", (8, 100))
    add_text(msp, "板厚 1.5", (8, 106))
    add_text(msp, "折弯 90° R1.5", (8, 112))
    doc.saveas(output_path)
    return {"widthMm": 180, "heightMm": 95, "thicknessMm": 1.5, "material": "SECC", "holes": 4, "bends": 1, "size": os.path.getsize(output_path)}


def build_sus_plate_dxf(output_path):
    """
    SUS304 1.5 mm 平板件：几何与 SECC 板相同，材料为不锈钢（应为 conditional）
    """
    doc = new_dxf()
    msp = doc.modelspace()
    add_outline(msp, 180, 95)
    add_holes(msp, [(30, 30, 4), (150, 30, 4), (30, 65, 4), (150, 65, 4)])
    add_text(msp, "材料 SUS304", (8, 100))
    add_text(msp, "板厚 1.5", (8, 106))
    doc.saveas(output_path)
    return {"widthMm": 180, "heightMm": 95, "thicknessMm": 1.5, "material": "SUS304", "holes": 4, "size": os.path.getsize(output_path)}


def build_no_thickness_dxf(output_path):
    """
    只标材料不标板厚的 DXF：板厚按材料默认值假设（应为 conditional）
    """
    doc = new_dxf()
    msp = doc.modelspace()
    add_outline(msp, 120, 80)
    add_holes(msp, [(30, 40, 3), (90, 40, 3)])
    add_text(msp, "材料 SECC", (8, 85))
    doc.saveas(output_path)
    return {"widthMm": 120, "heightMm": 80, "material": "SECC", "holes": 2, "size": os.path.getsize(output_path)}


def build_fine_hole_dxf(output_path):
    """
    细孔距 DXF：孔边距约 1.07 倍板厚（1.0–1.2t 区间，应为 conditional）
    """
    doc = new_dxf()
    msp = doc.modelspace()
    add_outline(msp, 120, 80)
    add_holes(msp, [(3.6, 40, 2), (116.4, 40, 2)])
    add_text(msp, "材料 SECC", (8, 85))
    add_text(msp, "板厚 1.5", (8, 91))
    doc.saveas(output_path)
    return {"widthMm": 120, "heightMm": 80, "thicknessMm": 1.5, "material": "SECC", "holes": 2, "holeEdgeMm": 1.6, "size": os.path.getsize(output_path)}


def build_thick_plate_dxf(output_path):
    """
    6.5 mm 厚板 DXF：超过常规冷冲压上限（应为 not-recommended）
    """
    doc = new_dxf()
    msp = doc.modelspace()
    add_outline(msp, 120, 80)
    add_text(msp, "材料 Q235", (8, 85))
    add_text(msp, "板厚 6.5", (8, 91))
    doc.saveas(output_path)
    return {"widthMm": 120, "heightMm": 80, "thicknessMm": 6.5, "material": "Q235", "size": os.path.getsize(output_path)}


def build_plastic_dxf(output_path):
    """
    塑料件 DXF：非金属材料不适合冷冲压（应为 not-recommended）
    """
    doc = new_dxf()
    msp = doc.modelspace()
    add_outline(msp, 120, 80)
    add_text(msp, "材料 ABS", (8, 85))
    add_text(msp, "板厚 2", (8, 91))
    doc.saveas(output_path)
    return {"widthMm": 120, "heightMm": 80, "thicknessMm": 2, "material": "ABS", "size": os.path.getsize(output_path)}


def build_thick_block_step(output_path):
    """
    120×80×6.5 厚块 STEP，用于厚板/块料拒绝判定
    """
    import cadquery as cq

    part = cq.Workplane("XY").box(120, 80, 6.5, centered=(True, True, False))
    cq.exporters.export(part, output_path)
    box = part.val().BoundingBox()
    return {"bbox": [box.xlen, box.ylen, box.zlen], "volume": part.val().Volume()}


def build_assembly_step(output_path):
    """
    两个分离立方体组成的装配体 STEP，用于多实体拒绝判定
    """
    import cadquery as cq

    left = cq.Workplane("XY").box(20, 20, 10, centered=(True, True, False)).val()
    right = cq.Workplane("XY").box(20, 20, 10, centered=(True, True, False)).translate((30, 0, 0)).val()
    compound = cq.Compound.makeCompound([left, right])
    cq.exporters.export(compound, output_path)
    box = compound.BoundingBox()
    return {"bbox": [box.xlen, box.ylen, box.zlen], "volume": left.Volume() + right.Volume(), "solidCount": 2}


def build_micro_step(output_path):
    """
    4×4×0.8 微型件 STEP，用于微型件拒绝判定
    """
    import cadquery as cq

    part = cq.Workplane("XY").box(4, 4, 0.8, centered=(True, True, False))
    cq.exporters.export(part, output_path)
    box = part.val().BoundingBox()
    return {"bbox": [box.xlen, box.ylen, box.zlen], "volume": part.val().Volume()}


def build_thin_plate_step(output_path):
    """
    180×95×1.5 带 4 孔薄板 STEP，用于三维薄板输入对照用例
    """
    import cadquery as cq

    plate = cq.Workplane("XY").box(180, 95, 1.5, centered=(True, True, False))
    part = (
        plate.faces(">Z")
        .workplane()
        .pushPoints([(-60, -32), (60, -32), (-60, 32), (60, 32)])
        .hole(8)
    )
    cq.exporters.export(part, output_path)
    box = part.val().BoundingBox()
    return {"bbox": [box.xlen, box.ylen, box.zlen], "volume": part.val().Volume(), "holes": 4}


def slot_points(cx, cy, width, height, samples=10):
    """
    生成长槽（obround）闭合轮廓点：两端半圆 + 直边，按闭合多段线绘制
    """
    radius = height / 2.0
    straight = max(0.1, width - height)
    left = cx - straight / 2.0
    right = cx + straight / 2.0
    points = []
    for index in range(samples + 1):
        angle = -math.pi / 2 + math.pi * index / samples
        points.append((right + radius * math.cos(angle), cy + radius * math.sin(angle)))
    for index in range(samples + 1):
        angle = math.pi / 2 + math.pi * index / samples
        points.append((left + radius * math.cos(angle), cy + radius * math.sin(angle)))
    return points


def build_multi_opening_dxf(output_path):
    """
    多开口平板 DXF：180×95 外形、4×Φ8 圆孔、2 个矩形开口、2 个长槽开口、板厚 1.5，
    用于验证开口识别（8 个开口：4 圆 + 2 矩形 + 2 长槽）与异形冲头/图纸显示
    """
    doc = new_dxf()
    msp = doc.modelspace()
    add_outline(msp, 180, 95)
    add_holes(msp, [(30, 25, 4), (150, 25, 4), (30, 70, 4), (150, 70, 4)])
    for cx, cy, width, height in [(60, 47.5, 20, 12), (120, 47.5, 20, 12)]:
        msp.add_lwpolyline(
            [
                (cx - width / 2.0, cy - height / 2.0),
                (cx + width / 2.0, cy - height / 2.0),
                (cx + width / 2.0, cy + height / 2.0),
                (cx - width / 2.0, cy + height / 2.0),
            ],
            close=True,
            dxfattribs={"layer": "OUTLINE"},
        )
    for cx, cy, width, height in [(75, 18, 24, 8), (105, 77, 24, 8)]:
        msp.add_lwpolyline(
            slot_points(cx, cy, width, height),
            close=True,
            dxfattribs={"layer": "OUTLINE"},
        )
    add_text(msp, "材料 SECC", (8, 100))
    add_text(msp, "板厚 1.5", (8, 106))
    doc.saveas(output_path)
    return {
        "widthMm": 180,
        "heightMm": 95,
        "thicknessMm": 1.5,
        "material": "SECC",
        "holes": 4,
        "openings": 8,
        "shapes": {"circle": 4, "rect": 2, "slot": 2},
        "size": os.path.getsize(output_path),
    }


def main():
    output_dir = os.path.abspath(sys.argv[1] if len(sys.argv) > 1 else ".")
    os.makedirs(output_dir, exist_ok=True)
    result = {"ok": True, "dir": output_dir}
    builders = [
        ("secPlate", "sec-plate.dxf", build_sec_plate_dxf),
        ("susPlate", "sus-plate.dxf", build_sus_plate_dxf),
        ("noThickness", "no-thickness.dxf", build_no_thickness_dxf),
        ("fineHole", "fine-hole.dxf", build_fine_hole_dxf),
        ("thickPlate", "thick-plate.dxf", build_thick_plate_dxf),
        ("plasticPlate", "plastic-plate.dxf", build_plastic_dxf),
        ("multiOpening", "multi-opening.dxf", build_multi_opening_dxf),
        ("thinPlateStep", "thin-plate.step", build_thin_plate_step),
        ("thickBlock", "thick-block.step", build_thick_block_step),
        ("assembly", "assembly-pair.step", build_assembly_step),
        ("micro", "micro-part.step", build_micro_step),
    ]
    try:
        for key, filename, builder in builders:
            file_path = os.path.join(output_dir, filename)
            result[key] = {"path": file_path, "file": filename, **builder(file_path)}
    except Exception as error:
        result = {"ok": False, "error": str(error), "trace": __import__("traceback").format_exc(limit=4)}
    print("FABBOX_HARDWARE_MOLD_FIXTURES " + json.dumps(result, ensure_ascii=False))
    sys.exit(0 if result.get("ok") else 1)


if __name__ == "__main__":
    main()

"""
将排版后的线性尺寸写入可重算的原生标注，纸面和实体统一使用毫米
"""

import math
import re


def dimension_template(label, value):
    # 保留直径、深度等说明，重生成时让 CAD 重新测量数值。
    for match in re.finditer(r"\d+(?:\.\d+)?", label):
        if abs(float(match[0]) - value) <= 0.050001:
            return label[:match.start()] + "<>" + label[match.end():]
    raise ValueError(f"尺寸文字与模型值不符，{label} / {value:g} mm")


def write_sheet_dimensions(sheet, modelspace, style):
    from ezdxf.enums import TextEntityAlignment

    used = set()
    for spec, record in zip(sheet.dimensions, sheet.dim_text_records, strict=True):
        paper = math.dist(spec["p1"], spec["p2"])
        actual = abs(float(spec["value"]))
        if not math.isfinite(actual) or actual <= 0 or paper <= 1e-8:
            raise ValueError(f"线性尺寸无有效跨度，{spec['text']}")
        item = sheet.entities[record["text_index"]]
        attrs = {"layer": spec["layer"]}
        # 每个局部视图可有自己的比例，不能从图签或上一个视图继承。
        dim = modelspace.add_linear_dim(
            base=spec["base"], p1=spec["p1"], p2=spec["p2"], angle=spec["angle"],
            text=dimension_template(item["text"], actual), dimstyle=style, dxfattribs=attrs,
            override={"dimlfac": actual / paper, "dimdec": 3, "dimtxt": item["size"]},
        )
        dim.render()
        block = dim.dimension.get_geometry_block()
        block.delete_all_entities()
        for index in record["line_indices"]:
            line = sheet.entities[index]
            block.add_line((line["x1"], line["y1"]), (line["x2"], line["y2"]), dxfattribs=attrs)
            used.add(index)
        text = block.add_text(item["text"], height=item["size"], dxfattribs={
            **attrs, "style": "CN" if "CN" in modelspace.doc.styles else "Standard",
            "rotation": item["rotate"],
        })
        point = (item["x"], item["y"])
        text.set_placement(point, align=TextEntityAlignment.MIDDLE_CENTER)
        dim.dimension.dxf.text_midpoint = point
        used.add(record["text_index"])
    return used


def verify_sheet_dimensions(modelspace, expected):
    entities = list(modelspace.query("DIMENSION"))
    if len(entities) != len(expected):
        raise ValueError(f"标注回读数量 {len(entities)}，应有 {len(expected)}")
    max_error = 0.0
    for entity, spec in zip(entities, expected):
        scale = entity.override().get("dimlfac", 1.0)
        measured = abs(entity.get_measurement() * scale)
        error = abs(measured - abs(float(spec["value"])))
        max_error = max(max_error, error)
        labels = [child.plain_text() for child in entity.virtual_entities()
                  if child.dxftype() in ("TEXT", "MTEXT")]
        if not math.isfinite(error) or error > 1e-5 or labels != [spec["text"]] or "<>" not in entity.dxf.text:
            raise ValueError(f"尺寸回读不一致，{spec['text']} / {measured:g} mm / {labels}")
    return {"verifiedDimensions": len(entities), "maxDimensionErrorMm": round(max_error, 9)}

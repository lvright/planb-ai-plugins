"""
工程投影中的解析圆弧与刻字基体
"""

import math
import os


def circular_edge(adaptor):
    circle = adaptor.Circle()
    origin = circle.Location()
    center = (origin.X(), origin.Y())
    first, last = adaptor.FirstParameter(), adaptor.LastParameter()
    sweep = last - first
    if abs(sweep - math.tau) < 1e-10:
        return {"type": "circle", "center": center, "radius": circle.Radius()}
    if not 0.0 < sweep < math.tau:
        return None
    # 投影边的参数零点未必沿 X 方向，负法向则须交换首尾，使图纸圆弧逆时针。
    point = adaptor.Value(first if circle.Axis().Direction().Z() > 0 else last)
    start = math.degrees(math.atan2(point.Y() - center[1], point.X() - center[0])) % 360
    return {"type": "arc", "arc": (*center, circle.Radius(), start, start + math.degrees(sweep))}


def arc_extrema(arc):
    cx, cy, radius, start, end = arc
    angles = [start, end, *range(math.ceil(start / 90) * 90, math.ceil(end), 90)]
    for angle in angles:
        yield cx + radius * math.cos(math.radians(angle)), cy + radius * math.sin(math.radians(angle))


def svg_arc(entity, height):
    # 纸面 Y 轴向上，SVG 向下，逆时针圆弧的 sweep 标志取 0。
    radius = entity["r"]
    start, end = entity["startDeg"], entity["endDeg"]
    cx, cy = entity["cx"], height - entity["cy"]

    def point(angle):
        angle = math.radians(angle)
        return f"{cx + radius * math.cos(angle):.6f} {cy - radius * math.sin(angle):.6f}"

    return f"M {point(start)} A {radius:.6f} {radius:.6f} 0 {int(end - start > 180)} 0 {point(end)}"


def projection_sources(parts_dir, items, marking):
    """
    只对清单与计划一致且保留了刻字成品的零件使用未刻字投影基体
    """
    if not parts_dir or not isinstance(marking, dict):
        return {}
    marked = {mark.get("id"): mark for mark in marking.get("marks", []) if isinstance(mark, dict)}
    sources = {}
    root = os.path.dirname(os.path.realpath(parts_dir))
    for item in items:
        if not isinstance(item, dict):
            continue
        part_id = item.get("id")
        if not isinstance(part_id, str) or not marked.get(part_id) or marked[part_id] != item.get("marking"):
            continue
        file = part_id + ".step"
        if os.path.basename(file) != file or "\\" in file or "\x00" in file:
            continue
        if item.get("projectionFile") != "projection/" + file or item.get("file") != "parts/" + file:
            continue
        original = os.path.join(parts_dir, file)
        projection = os.path.join(root, "projection", file)
        if os.path.isfile(original) and os.path.isfile(projection) and os.path.realpath(projection) == projection:
            sources[original] = projection
    return sources


def draw_marking_table(sheet, marking, x, top, limit=16):
    if not isinstance(marking, dict):
        return
    marks = marking.get("marks") or []
    rows = []
    for mark in marks:
        if not isinstance(mark, dict) or mark.get("face") not in ("-X", "+X", "-Y", "+Y"):
            continue
        center = mark.get("centerMm")
        if not isinstance(center, list) or len(center) != 3:
            continue
        values = [*center, mark.get("widthMm"), mark.get("heightMm"), mark.get("depthMm")]
        if not all(isinstance(v, (int, float)) and math.isfinite(v) for v in values):
            continue
        rows.append([str(mark.get("name") or mark["id"]), mark["face"],
                     *(f"{v:.3f}".rstrip("0").rstrip(".") for v in values)])
    if not rows:
        return
    columns = [{"title": title, "width": size, "align": "middle"} for title, size in
               (("零件", 34), ("外侧", 11), ("中心 X", 19), ("中心 Y", 19), ("中心 Z", 19),
                ("宽", 14), ("高", 14), ("深", 14))]
    heading = "侧面刻字「iUniva模具设计」  装配坐标 / mm  字形见零件实体"
    if len(rows) > limit:
        heading += f"（列出 {limit}/{len(rows)} 处）"
    sheet.draw_table(x, top, columns, rows[:limit], row_height=5.4, header_height=6.0,
                     heading=heading, font_size=2.2)


def draw_motion_table(sheet, motion, x, top, forming=False):
    if not isinstance(motion, dict) or not motion.get("stages"):
        return
    columns = [{"title": title, "width": 38, "align": "middle"} for title in
               ("开模阶段", "上模抬升", "压边圈抬升" if forming else "卸料板抬升", "导向最小重合")]
    rows = [[stage["label"], *(f"{v:g}" if isinstance(v, (int, float)) else "待核" for v in
             (stage.get("upperLiftMm"), stage.get("stripperLiftMm"), stage.get("guideEngagementMm")))]
            for stage in motion["stages"] if isinstance(stage, dict) and stage.get("label")]
    status = {"pass": "抽检通过", "fail": "未通过，禁止试模", "warn": "待复核"}.get(motion.get("status"), "待复核")
    sheet.draw_table(x, top, columns, rows, row_height=5.4, header_height=6.0,
                     heading="轴向运动关键位置 / mm    " + status, font_size=2.2)

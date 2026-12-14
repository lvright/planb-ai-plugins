"""
标注求解：引线标签候选/评分、视图标题避让、BOM 气泡放置、尺寸文字避让

所有候选按固定顺序枚举、按（可读性代价，序号）取最小值，保证相同输入得到相同结果
求解只依赖 Occupancy 与字体度量，不依赖具体渲染器
"""

import math

from .containers import Rect
from .metrics import clamp_size, default_metrics, finite

DIRECTIONS = [
    ("right", 1.0, 0.0),
    ("left", -1.0, 0.0),
    ("up", 0.0, 1.0),
    ("down", 0.0, -1.0),
    ("right-up", 1.0, 1.0),
    ("right-down", 1.0, -1.0),
    ("left-up", -1.0, 1.0),
    ("left-down", -1.0, -1.0),
]
DISTANCES = [8.0, 10.0, 12.0, 14.0, 18.0, 22.0, 27.0, 33.0, 40.0, 48.0, 58.0, 70.0, 84.0]
AVOID_LAYERS = ("DIM", "BOM", "TITLE", "FRAME", "ZONE")
TEXT_FLOOR_MM = 1.8


def text_bbox(x, baseline, text, size, anchor="start", rotate=0.0, metrics=None):
    """
    文字包围盒（旋转 90 度时宽高互换），与 TextBox 的包围盒口径一致
    """
    metrics = metrics or default_metrics()
    size = clamp_size(size)
    metric = metrics.measure(text, size, False)
    width = metric["width"]
    if anchor == "middle":
        left = finite(x) - width / 2.0
    elif anchor == "end":
        left = finite(x) - width
    else:
        left = finite(x)
    bottom = finite(baseline) - metric["descent"]
    top = finite(baseline) + metric["ascent"]
    if abs(finite(rotate)) > 0.001:
        center_x = finite(x)
        center_y = finite(baseline)
        half = max(abs(left - center_x), abs(left + width - center_x))
        vertical = max(abs(bottom - center_y), abs(top - center_y))
        return (center_x - vertical, center_y - half, center_x + vertical, center_y + half)
    return (left, bottom, left + width, top)


def label_candidate(anchor, text, size, direction, distance, metrics, gap=1.2):
    """
    给定方向与距离，返回标签位置（基线、anchor）与引线折线
    """
    metrics = metrics or default_metrics()
    metric = metrics.measure(text, clamp_size(size), False)
    ascent = metric["ascent"]
    descent = metric["descent"]
    width = metric["width"]
    dx, dy = direction[1], direction[2]
    norm = math.hypot(dx, dy) or 1.0
    ux, uy = dx / norm, dy / norm
    if abs(uy) < 0.2:
        # 水平引出：文字框在左右，基线按垂直居中
        baseline = anchor[1] - (ascent - descent) / 2.0
        if ux > 0:
            text_x = anchor[0] + distance
            anchor_mode = "start"
            attach_x = text_x - gap
        else:
            text_x = anchor[0] - distance
            anchor_mode = "end"
            attach_x = text_x + gap
        elbow = (anchor[0] + ux * distance * 0.55, anchor[1])
        attach = (attach_x, baseline - descent + (ascent + descent) / 2.0)
        points = [(anchor[0], anchor[1]), elbow, attach]
    else:
        # 垂直引出：文字框在上方/下方，水平居中
        anchor_mode = "middle"
        if uy > 0:
            baseline = anchor[1] + distance + descent
            attach_y = baseline - ascent - gap
        else:
            baseline = anchor[1] - distance - ascent
            attach_y = baseline + ascent + gap
        text_x = anchor[0]
        elbow = (anchor[0], anchor[1] + uy * distance * 0.55)
        attach = (anchor[0], attach_y)
        points = [(anchor[0], anchor[1]), elbow, attach]
    if abs(ux) > 0.2 and abs(uy) > 0.2:
        # 斜向候选：先斜线到肩膀，再水平肩线接文字
        baseline = anchor[1] + uy * distance * 0.45 - (ascent - descent) / 2.0
        if ux > 0:
            text_x = anchor[0] + distance
            anchor_mode = "start"
            attach_x = text_x - gap
        else:
            text_x = anchor[0] - distance
            anchor_mode = "end"
            attach_x = text_x + gap
        elbow = (anchor[0] + ux * distance * 0.55, anchor[1] + uy * distance * 0.55)
        attach = (attach_x, elbow[1])
        points = [(anchor[0], anchor[1]), elbow, attach]
    box = text_bbox(text_x, baseline, text, size, anchor_mode)
    return {"text_x": text_x, "baseline": baseline, "anchor": anchor_mode,
            "box": box, "points": points}


def place_leader_label(anchor, text, size, occupancy, metrics=None, style=None,
                       view_boxes=None, allow_crossing_anchor_view=True,
                       preferred=("right", "up", "left", "down"), ignore_segments=None):
    """
    为引线标签选位置：8 方向 × 6 距离，硬约束过滤后按引线长度与冲突评分
    """
    metrics = metrics or default_metrics()
    view_boxes = view_boxes or []
    order = [name for name in preferred] + [name[0] for name in DIRECTIONS]
    seen = set()
    best = None
    for name in order:
        if name in seen:
            continue
        seen.add(name)
        direction = next((item for item in DIRECTIONS if item[0] == name), None)
        if direction is None:
            continue
        for distance in DISTANCES:
            candidate = label_candidate(anchor, text, size, direction, distance, metrics)
            box = candidate["box"]
            candidate["score"] = distance
            problems = 0
            if not occupancy.inside_frame(box, 0.8):
                problems += 2
            if occupancy.text_conflicts(box):
                problems += 3
            if occupancy.rect_conflicts(box):
                problems += 3
            if occupancy.segment_conflicts(box, layers=AVOID_LAYERS, tolerance=0.05,
                                           ignore=ignore_segments):
                problems += 3
            for view in view_boxes:
                if intersects(box, view_rect(view)):
                    problems += 2
            for index in range(len(candidate["points"]) - 1):
                first = candidate["points"][index]
                second = candidate["points"][index + 1]
                segment = (first[0], first[1], second[0], second[1])
                if occupancy.segment_conflicts(segment_box(segment), layers=AVOID_LAYERS,
                                               tolerance=0.1, ignore=ignore_segments):
                    problems += 2
                for view in view_boxes:
                    rect = view_rect(view)
                    if not segment_hits_box(segment, (rect[0], rect[1], rect[2], rect[3]), inset=0.5):
                        continue
                    if index == 0 and allow_crossing_anchor_view and rect_contains(rect, anchor):
                        continue
                    problems += 2
            candidate["problems"] = problems
            candidate["score"] = distance + problems * 100.0 + len(candidate["points"]) * 0.5
            if problems == 0 and (best is None or candidate["score"] < best["score"]):
                best = candidate
    return best


def place_free_label(x, baseline, text, size, anchor, occupancy, metrics=None,
                     max_shift=30.0, step=3.0, dim_layers=AVOID_LAYERS):
    """
    自由文字标签：在原始位置附近网格搜索，避开文字/保留区/尺寸线
    """
    metrics = metrics or default_metrics()
    offsets = [(0.0, 0.0)]
    for ring in range(1, int(max_shift / step) + 1):
        delta = ring * step
        offsets.extend([
            (0.0, delta), (0.0, -delta), (delta, 0.0), (-delta, 0.0),
            (delta, delta), (-delta, delta), (delta, -delta), (-delta, -delta),
        ])
    for dx, dy in offsets:
        box = text_bbox(x + dx, baseline + dy, text, size, anchor, metrics=metrics)
        if not occupancy.inside_frame(box, 0.8):
            continue
        if occupancy.text_conflicts(box):
            continue
        if occupancy.rect_conflicts(box):
            continue
        if dim_layers and occupancy.segment_conflicts(box, layers=dim_layers, tolerance=0.05):
            continue
        return {"x": x + dx, "baseline": baseline + dy, "box": box,
                "moved": abs(dx) + abs(dy)}
    return None


def place_view_label(base_x, base_y, lines, occupancy, metrics=None, view_boxes=None,
                     max_shift=18.0, step=2.0):
    """
    视图标题：在原始位置附近平移，避开尺寸线/其他文字/保留区
    """
    if not lines:
        return None
    metrics = metrics or default_metrics()
    view_boxes = view_boxes or []
    offsets = [(0.0, 0.0)]
    for ring in range(1, int(max_shift / step) + 1):
        delta = ring * step
        offsets.extend([
            (0.0, delta), (0.0, -delta), (delta, 0.0), (-delta, 0.0),
            (delta, delta), (-delta, delta), (delta, -delta), (-delta, -delta),
        ])
    for dx, dy in offsets:
        boxes = []
        ok = True
        for text, size, line_dy in lines:
            box = text_bbox(base_x + dx, base_y + dy + line_dy, text, size, "middle", metrics=metrics)
            boxes.append(box)
            if not occupancy.inside_frame(box, 0.8):
                ok = False
                break
            if occupancy.text_conflicts(box):
                ok = False
                break
            if occupancy.rect_conflicts(box):
                ok = False
                break
            if occupancy.segment_conflicts(box, layers=("DIM",), tolerance=0.08):
                ok = False
                break
            for view in view_boxes:
                if intersects(box, view_rect(view)):
                    ok = False
                    break
            if not ok:
                break
        if ok:
            return {"dx": dx, "dy": dy, "boxes": boxes}
    return None


def place_balloon(anchor, radius, label_size, occupancy, metrics=None, view_boxes=None):
    """
    BOM 气泡：围绕锚点 8 方向、多半径寻找圆与引线都不压字/压视图的位置
    """
    metrics = metrics or default_metrics()
    view_boxes = view_boxes or []
    best = None
    for direction in DIRECTIONS:
        ux, uy = direction[1], direction[2]
        norm = math.hypot(ux, uy) or 1.0
        ux, uy = ux / norm, uy / norm
        for distance in (10.0, 12.0, 15.0, 18.0, 22.0, 26.0, 32.0, 38.0, 46.0, 56.0, 68.0):
            center = (anchor[0] + ux * distance, anchor[1] + uy * distance)
            circle_box = (center[0] - radius, center[1] - radius, center[0] + radius, center[1] + radius)
            problems = 0
            if not occupancy.inside_frame(circle_box, 0.8):
                problems += 2
            if occupancy.text_conflicts(circle_box):
                problems += 3
            if occupancy.rect_conflicts(circle_box):
                problems += 3
            if occupancy.segment_conflicts(circle_box, layers=AVOID_LAYERS, tolerance=0.0):
                problems += 3
            for view in view_boxes:
                if intersects(circle_box, view_rect(view)):
                    problems += 2
            attach = (center[0] - ux * radius, center[1] - uy * radius)
            elbow = (anchor[0] + ux * distance * 0.55, anchor[1] + uy * distance * 0.55)
            points = [(anchor[0], anchor[1]), elbow, attach]
            for index in range(len(points) - 1):
                first = points[index]
                second = points[index + 1]
                segment = (first[0], first[1], second[0], second[1])
                if occupancy.text_conflicts(segment_box(segment)):
                    problems += 2
                for view in view_boxes:
                    rect = view_rect(view)
                    if segment_hits_box(segment, rect, inset=0.5) and not rect_contains(rect, anchor):
                        problems += 2
            candidate = {"cx": center[0], "cy": center[1], "points": points,
                         "score": distance + problems * 100.0}
            if problems == 0 and (best is None or candidate["score"] < best["score"]):
                best = candidate
    return best


def place_balloon_group(anchors, radius, label_size, occupancy, metrics=None, view_boxes=None,
                        min_spacing=3.0, offsets=(18.0, 24.0, 32.0, 42.0, 54.0, 68.0)):
    """
    BOM 气泡成组放置：同一侧车道 + 共享主干，序号与 anchors 顺序一一对应

    返回 {side, lane, circles:[{anchor,cx,cy}], leaders:[[points]], trunk:[(x1,y1,x2,y2)]}；
    全侧试完仍放不下时返回 None，由调用方退回固定位置并告警
    """
    if not anchors:
        return None
    metrics = metrics or default_metrics()
    view_boxes = view_boxes or []
    points = [(float(point[0]), float(point[1])) for point in anchors]
    min_y = min(point[1] for point in points)
    max_y = max(point[1] for point in points)
    min_x = min(point[0] for point in points)
    max_x = max(point[0] for point in points)
    self_size = radius * 2.0 + min_spacing
    sides = ("right", "left", "top", "bottom")
    for side in sides:
        for offset in offsets:
            if side == "right":
                lane = max_x + offset + radius
                ordered = sorted(range(len(points)), key=lambda index: (-points[index][1], points[index][0]))
                centers = []
                top = max_y
                for position in ordered:
                    center_y = top - position * self_size
                    centers.append((lane, center_y))
            elif side == "left":
                lane = min_x - offset - radius
                ordered = sorted(range(len(points)), key=lambda index: (-points[index][1], points[index][0]))
                centers = []
                top = max_y
                for position in ordered:
                    center_y = top - position * self_size
                    centers.append((lane, center_y))
            elif side == "top":
                lane = max_y + offset + radius
                ordered = sorted(range(len(points)), key=lambda index: (points[index][0], points[index][1]))
                centers = []
                left = min_x
                for position in ordered:
                    center_x = left + position * self_size
                    centers.append((center_x, lane))
            else:
                lane = min_y - offset - radius
                ordered = sorted(range(len(points)), key=lambda index: (points[index][0], points[index][1]))
                centers = []
                left = min_x
                for position in ordered:
                    center_x = left + position * self_size
                    centers.append((center_x, lane))
            circles = [None] * len(points)
            for position, index in enumerate(ordered):
                circles[index] = centers[position]
            leaders = []
            trunk_points = []
            valid = True
            for index, center in enumerate(circles):
                anchor = points[index]
                cx, cy = center
                circle_box = (cx - radius, cy - radius, cx + radius, cy + radius)
                if not occupancy.inside_frame(circle_box, 1.0):
                    valid = False
                    break
                if occupancy.text_conflicts(circle_box) or occupancy.rect_conflicts(circle_box):
                    valid = False
                    break
                if occupancy.segment_conflicts(circle_box, layers=AVOID_LAYERS, tolerance=0.0):
                    valid = False
                    break
                for view in view_boxes:
                    if intersects(circle_box, view_rect(view)):
                        valid = False
                        break
                if not valid:
                    break
                if side in ("right", "left"):
                    trunk_x = cx - radius - 2.0 if side == "right" else cx + radius + 2.0
                    path = [anchor, (trunk_x, anchor[1]), (trunk_x, cy),
                            (cx - radius, cy) if side == "right" else (cx + radius, cy)]
                    trunk_points.append((trunk_x, anchor[1], cx, cy))
                else:
                    trunk_y = cy - radius - 2.0 if side == "top" else cy + radius + 2.0
                    path = [anchor, (anchor[0], trunk_y), (cx, trunk_y),
                            (cx, cy - radius) if side == "top" else (cx, cy + radius)]
                    trunk_points.append((anchor[0], trunk_y, cx, cy))
                for position in range(len(path) - 1):
                    first, second = path[position], path[position + 1]
                    segment = (first[0], first[1], second[0], second[1])
                    if occupancy.text_conflicts(segment_box(segment)):
                        valid = False
                        break
                    for view in view_boxes:
                        rect = view_rect(view)
                        if segment_hits_box(segment, rect, inset=0.5) and not rect_contains(rect, anchor):
                            valid = False
                            break
                    if not valid:
                        break
                if not valid:
                    break
                leaders.append({"anchor": anchor, "cx": cx, "cy": cy, "points": path})
            if not valid:
                continue
            trunk = []
            if side in ("right", "left"):
                ys = sorted({point[1] for point in points} | {center[1] for center in circles})
                trunk_x = circles[0][0] - radius - 2.0 if side == "right" else circles[0][0] + radius + 2.0
                trunk.append((trunk_x, min(ys), trunk_x, max(ys)))
            else:
                xs = sorted({point[0] for point in points} | {center[0] for center in circles})
                trunk_y = circles[0][1] - radius - 2.0 if side == "top" else circles[0][1] + radius + 2.0
                trunk.append((min(xs), trunk_y, max(xs), trunk_y))
            return {"side": side, "lane": lane, "circles": [
                {"anchor": points[index], "cx": circles[index][0], "cy": circles[index][1]}
                for index in range(len(points))], "leaders": leaders, "trunk": trunk}
    return None


def place_dimension_text(x, baseline, text, size, rotate, occupancy, metrics=None, max_shift=26.0,
                         ignore_segments=None):
    """
    尺寸文字避让：只沿/垂直尺寸线方向平移，返回新的 (x, baseline)
    """
    metrics = metrics or default_metrics()
    offsets = [(0.0, 0.0)]
    step = 2.5
    limit = max(36.0, float(max_shift))
    count = int(limit / step)
    for ix in range(-count, count + 1):
        for iy in range(-count, count + 1):
            dx = ix * step
            dy = iy * step
            if abs(dx) > limit or abs(dy) > limit:
                continue
            offsets.append((dx, dy))
    offsets.sort(key=lambda item: (abs(item[0]) + abs(item[1]), abs(item[0]), abs(item[1])))
    for dx, dy in offsets:
        box = text_bbox(x + dx, baseline + dy, text, size, "middle", rotate=rotate, metrics=metrics)
        if not occupancy.inside_frame(box, 0.8):
            continue
        if occupancy.text_conflicts(box):
            continue
        if occupancy.rect_conflicts(box):
            continue
        if occupancy.segment_conflicts(box, layers=AVOID_LAYERS, tolerance=0.05,
                                       ignore=ignore_segments):
            continue
        return {"x": x + dx, "baseline": baseline + dy, "moved": abs(dx) + abs(dy)}
    return None


def view_rect(view):
    if isinstance(view, Rect):
        return (view.left, view.bottom, view.right, view.top)
    return (view[0], view[1], view[2], view[3])


def intersects(first, second):
    return not (first[2] <= second[0] or first[0] >= second[2]
                or first[3] <= second[1] or first[1] >= second[3])


def segment_box(segment):
    return (min(segment[0], segment[2]), min(segment[1], segment[3]),
            max(segment[0], segment[2]), max(segment[1], segment[3]))


def segment_hits_box(segment, box, inset=0.0):
    x1, y1, x2, y2 = segment
    xmin = box[0] + inset
    ymin = box[1] + inset
    xmax = box[2] - inset
    ymax = box[3] - inset
    if xmax <= xmin or ymax <= ymin:
        return False
    dx = x2 - x1
    dy = y2 - y1
    t0 = 0.0
    t1 = 1.0
    for p, q in ((-dx, x1 - xmin), (dx, xmax - x1), (-dy, y1 - ymin), (dy, ymax - y1)):
        if abs(p) < 1e-12:
            if q < 0:
                return False
            continue
        ratio = q / p
        if p < 0:
            if ratio > t1:
                return False
            if ratio > t0:
                t0 = ratio
        else:
            if ratio < t0:
                return False
            if ratio < t1:
                t1 = ratio
    return t0 <= t1 and (t1 - t0) > 0.01


def rect_contains(rect, point):
    return rect[0] <= point[0] <= rect[2] and rect[1] <= point[1] <= rect[3]

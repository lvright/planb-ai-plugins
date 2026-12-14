"""
占用索引：文本盒、保留区矩形与线段的空间查询

用固定网格做粗筛，供标注/引线/尺寸求解做碰撞检测；坐标 y 向上、单位毫米
"""

from .containers import Rect

DEFAULT_CELL_MM = 20.0


class Occupancy:
    """
    网格索引：文本盒、矩形保留区与线段分别建桶，按包围盒批量查询
    """

    def __init__(self, frame, cell=DEFAULT_CELL_MM):
        self.frame = frame
        self.cell = max(4.0, float(cell))
        self.texts = []
        self.rects = []
        self.segments = []
        self.text_grid = {}
        self.rect_grid = {}
        self.segment_grid = {}

    def cell_index(self, value):
        return int(value // self.cell)

    def cells_of_box(self, box):
        x0, y0 = self.cell_index(box[0]), self.cell_index(box[1])
        x1, y1 = self.cell_index(box[2]), self.cell_index(box[3])
        for ix in range(x0, x1 + 1):
            for iy in range(y0, y1 + 1):
                yield (ix, iy)

    def add_text(self, box, label=""):
        order = len(self.texts)
        self.texts.append({"box": tuple(box), "label": str(label), "order": order})
        for cell in self.cells_of_box(box):
            self.text_grid.setdefault(cell, []).append(order)

    def add_rect(self, rect, kind="", label=""):
        box = (rect.left, rect.bottom, rect.right, rect.top)
        order = len(self.rects)
        self.rects.append({"box": box, "kind": str(kind), "label": str(label), "order": order, "rect": rect})
        for cell in self.cells_of_box(box):
            self.rect_grid.setdefault(cell, []).append(order)

    def add_segment(self, segment, layer=""):
        order = len(self.segments)
        x1, y1, x2, y2 = [float(value) for value in segment]
        record = {"segment": (x1, y1, x2, y2), "layer": str(layer), "order": order}
        self.segments.append(record)
        box = (min(x1, x2), min(y1, y2), max(x1, x2), max(y1, y2))
        for cell in self.cells_of_box(box):
            self.segment_grid.setdefault(cell, []).append(order)
        return order

    def query_texts(self, box):
        seen = set()
        for cell in self.cells_of_box(box):
            for order in self.text_grid.get(cell, []):
                if order in seen:
                    continue
                seen.add(order)
                yield self.texts[order]

    def query_rects(self, box):
        seen = set()
        for cell in self.cells_of_box(box):
            for order in self.rect_grid.get(cell, []):
                if order in seen:
                    continue
                seen.add(order)
                yield self.rects[order]

    def query_segments(self, box, layers=None):
        allowed = set(layers) if layers else None
        seen = set()
        for cell in self.cells_of_box(box):
            for order in self.segment_grid.get(cell, []):
                if order in seen:
                    continue
                seen.add(order)
                record = self.segments[order]
                if allowed is not None and record["layer"] not in allowed:
                    continue
                yield record

    def text_conflicts(self, box, tolerance=0.05):
        hits = []
        expanded = (box[0] - tolerance, box[1] - tolerance, box[2] + tolerance, box[3] + tolerance)
        for item in self.query_texts(expanded):
            if box_overlap(item["box"], expanded):
                hits.append(item)
        return hits

    def rect_conflicts(self, box, tolerance=0.05):
        hits = []
        expanded = (box[0] - tolerance, box[1] - tolerance, box[2] + tolerance, box[3] + tolerance)
        for item in self.query_rects(expanded):
            if box_overlap(item["box"], expanded):
                hits.append(item)
        return hits

    def segment_conflicts(self, box, layers=None, tolerance=0.15, ignore=None):
        ignored = set(ignore or [])
        hits = []
        expanded = (box[0] - tolerance, box[1] - tolerance, box[2] + tolerance, box[3] + tolerance)
        for item in self.query_segments(expanded, layers=layers):
            if item["order"] in ignored:
                continue
            if segment_hits_box(item["segment"], expanded):
                hits.append(item)
        return hits

    def path_conflicts(self, points, layers=None, box_tolerance=0.0):
        hits = []
        for index in range(len(points) - 1):
            box = segment_box(points[index], points[index + 1])
            hits.extend(self.segment_conflicts(box, layers=layers, tolerance=box_tolerance))
            hits.extend(self.text_conflicts(box, tolerance=box_tolerance))
            hits.extend(self.rect_conflicts(box, tolerance=box_tolerance))
        return hits

    def inside_frame(self, box, margin=0.6):
        return (box[0] >= self.frame.left + margin and box[2] <= self.frame.right - margin
                and box[1] >= self.frame.bottom + margin and box[3] <= self.frame.top - margin)


def box_overlap(first, second):
    return not (first[2] <= second[0] or first[0] >= second[2]
                or first[3] <= second[1] or first[1] >= second[3])


def segment_box(first, second):
    return (min(first[0], second[0]), min(first[1], second[1]),
            max(first[0], second[0]), max(first[1], second[1]))


def segment_hits_box(segment, box, inset=0.0):
    """
    Liang-Barsky 线段与矩形相交
    """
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


def frame_of(sheet):
    frame = sheet.frame
    return Rect(frame["left"], frame["bottom"], frame["right"], frame["top"])

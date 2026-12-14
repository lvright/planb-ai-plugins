"""
图纸区域：图框、内容区与保留区登记

标题栏、表格、注释框、视图都登记为保留区；容器之间出现重叠时给出可读告警
"""

from .containers import Rect

DEFAULT_MARGINS = {"left": 25.0, "right": 10.0, "top": 10.0, "bottom": 10.0}


class SheetLayout:
    """
    图幅布局：外框、内框、内容区与标题栏基准位置
    """

    def __init__(self, width_mm, height_mm, margins=None):
        margins = dict(DEFAULT_MARGINS if margins is None else margins)
        self.width_mm = float(width_mm)
        self.height_mm = float(height_mm)
        self.margins = margins
        self.frame = Rect(margins["left"], margins["bottom"],
                          self.width_mm - margins["right"], self.height_mm - margins["top"])
        self.content = self.frame.inset(4.0, 4.0)

    def title_block_rect(self, width=180.0, height=56.0):
        return Rect(self.frame.right - width, self.frame.bottom,
                    self.frame.right, self.frame.bottom + height)

    def available(self, reserved_rects, padding=2.0):
        """
        从内容区扣掉保留区，返回最大的可用水平区间（P1 只做单块区的近似）
        """
        left = self.content.left
        right = self.content.right
        for rect in reserved_rects or []:
            if rect.right + padding <= self.content.center_x:
                left = max(left, rect.right + padding)
            elif rect.left - padding >= self.content.center_x:
                right = min(right, rect.left - padding)
        if right <= left:
            return None
        return Rect(left, self.content.bottom, right, self.content.top)


class ReservedAreas:
    """
    保留区登记表：图框本身不参与重叠检查，其余区域两两检查
    """

    def __init__(self, frame):
        self.frame = frame if isinstance(frame, Rect) else Rect(frame["left"], frame["bottom"],
                                                                frame["right"], frame["top"])
        self.items = []

    def add(self, kind, rect, label=""):
        """
        登记一个保留区，返回登记条目
        """
        value = rect if isinstance(rect, Rect) else Rect(rect[0], rect[1], rect[2], rect[3])
        item = {"kind": str(kind), "label": str(label or kind), "rect": value}
        self.items.append(item)
        return item

    def overlaps(self, tolerance=0.01):
        pairs = []
        for index, first in enumerate(self.items):
            for second in self.items[index + 1:]:
                if first["kind"] == "frame" or second["kind"] == "frame":
                    continue
                if first["kind"] == second["kind"] == "titleBlock":
                    continue
                area = first["rect"].intersection_area(second["rect"])
                if area > tolerance:
                    pairs.append({
                        "a": first["label"],
                        "b": second["label"],
                        "area": round(area, 3),
                        "kindA": first["kind"],
                        "kindB": second["kind"],
                    })
        return pairs

    def warnings(self):
        pairs = self.overlaps()
        messages = []
        for pair in pairs:
            messages.append("保留区重叠：%s 与 %s 重叠 %.2f mm²（%s / %s）"
                            % (pair["a"], pair["b"], pair["area"], pair["kindA"], pair["kindB"]))
        return messages

    def occupied_by(self, rect, tolerance=0.0):
        return [item for item in self.items
                if item["kind"] != "frame" and item["rect"].intersects(rect, tolerance)]

    def summary(self):
        kinds = {}
        for item in self.items:
            kinds[item["kind"]] = kinds.get(item["kind"], 0) + 1
        return kinds

"""
基础容器：矩形、纵/横栈与网格

容器只做测量与摆放，不画图；y 向上，Rect 用 left/bottom/right/top 表示
"""


class Rect:
    """
    图纸矩形区域，单位毫米
    """

    def __init__(self, left, bottom, right, top):
        self.left = min(left, right)
        self.right = max(left, right)
        self.bottom = min(bottom, top)
        self.top = max(bottom, top)

    @classmethod
    def from_xy(cls, x, y, width, height):
        return cls(x, y, x + width, y + height)

    @classmethod
    def from_top(cls, x, y_top, width, height):
        return cls(x, y_top - height, x + width, y_top)

    @property
    def width(self):
        return self.right - self.left

    @property
    def height(self):
        return self.top - self.bottom

    @property
    def center_x(self):
        return (self.left + self.right) / 2.0

    @property
    def center_y(self):
        return (self.bottom + self.top) / 2.0

    def inset(self, dx, dy=None):
        if dy is None:
            dy = dx
        return Rect(self.left + dx, self.bottom + dy, self.right - dx, self.top - dy)

    def contains_point(self, x, y, tolerance=0.0):
        return (self.left - tolerance <= x <= self.right + tolerance
                and self.bottom - tolerance <= y <= self.top + tolerance)

    def contains(self, other, tolerance=0.0):
        return (other.left >= self.left - tolerance and other.right <= self.right + tolerance
                and other.bottom >= self.bottom - tolerance and other.top <= self.top + tolerance)

    def intersects(self, other, tolerance=0.0):
        return not (other.right <= self.left + tolerance or other.left >= self.right - tolerance
                    or other.top <= self.bottom + tolerance or other.bottom >= self.top - tolerance)

    def intersection_area(self, other):
        width = min(self.right, other.right) - max(self.left, other.left)
        height = min(self.top, other.top) - max(self.bottom, other.bottom)
        if width <= 0 or height <= 0:
            return 0.0
        return width * height

    def as_dict(self):
        return {"left": round(self.left, 2), "bottom": round(self.bottom, 2),
                "right": round(self.right, 2), "top": round(self.top, 2),
                "width": round(self.width, 2), "height": round(self.height, 2)}


class VStack:
    """
    纵向栈：从上往下依次摆放，gap 为间距
    """

    def __init__(self, x, y_top, width, gap=1.0):
        self.x = x
        self.y_top = y_top
        self.width = width
        self.gap = gap

    def measure(self, heights):
        items = [float(value) for value in heights]
        if not items:
            return 0.0
        return sum(items) + self.gap * (len(items) - 1)

    def places(self, heights):
        places = []
        cursor = self.y_top
        for height in heights:
            value = max(0.0, float(height))
            places.append(Rect.from_top(self.x, cursor, self.width, value))
            cursor -= value + self.gap
        return places


class HStack:
    """
    横向栈：从左往右依次摆放，gap 为间距
    """

    def __init__(self, x_left, y, height, gap=1.0):
        self.x_left = x_left
        self.y = y
        self.height = height
        self.gap = gap

    def measure(self, widths):
        items = [float(value) for value in widths]
        if not items:
            return 0.0
        return sum(items) + self.gap * (len(items) - 1)

    def places(self, widths):
        places = []
        cursor = self.x_left
        for width in widths:
            value = max(0.0, float(width))
            places.append(Rect.from_xy(cursor, self.y, value, self.height))
            cursor += value + self.gap
        return places


class Grid:
    """
    网格：列宽与行高给定，原点在左上角，行从上往下
    """

    def __init__(self, x, y_top, column_widths):
        self.x = x
        self.y_top = y_top
        self.column_widths = [max(0.0, float(width)) for width in column_widths]
        self.width = sum(self.column_widths)

    def column_left(self, index):
        return self.x + sum(self.column_widths[:index])

    def column_rect(self, index, y_top, height):
        return Rect.from_top(self.column_left(index), y_top, self.column_widths[index], height)

    def cell(self, column_index, row_index, row_heights):
        row_top = self.y_top - sum(row_heights[:row_index])
        return self.column_rect(column_index, row_top, row_heights[row_index])

    def column_edges(self):
        edges = [self.x]
        cursor = self.x
        for width in self.column_widths:
            cursor += width
            edges.append(cursor)
        return edges

"""
在真实平面内寻找浇口和顶针的完整圆形落脚区，沿轴向核对遮挡
"""
import math

from OCP.BRepClass import BRepClass_FaceClassifier
from OCP.IntCurvesFace import IntCurvesFace_ShapeIntersector
from OCP.TopAbs import TopAbs_IN
from OCP.gp import gp_Pnt, gp_Lin, gp_Dir


class FlatSeats:
    def __init__(self, cq, shape, sign):
        self.cq = cq
        self.ray = IntCurvesFace_ShapeIntersector()
        self.ray.Load(shape.wrapped, 1e-6)
        self.sign = sign
        box = shape.BoundingBox()
        self.start = box.zmax + 1 if sign > 0 else box.zmin - 1
        self.travel = box.zlen + 2
        self.flats = []
        for face in shape.Faces():
            if face.geomType() != "PLANE" or face.normalAt().z * sign < 0.99999999:
                continue
            bb = face.BoundingBox()
            self.flats.append((bb, face, face.Center().z, cq.Compound.makeCompound(face.Wires())))

    def height(self, x, y):
        self.ray.Perform(gp_Lin(gp_Pnt(x, y, self.start), gp_Dir(0, 0, -self.sign)), 0, self.travel)
        if not self.ray.IsDone() or not self.ray.NbPnt():
            return None
        return self.start - self.sign * min(self.ray.WParameter(i + 1) for i in range(self.ray.NbPnt()))

    def match(self, x, y, radius):
        for box, face, z, edges in self.flats:
            if x - radius < box.xmin or x + radius > box.xmax or y - radius < box.ymin or y + radius > box.ymax:
                continue
            if BRepClass_FaceClassifier(face.wrapped, gp_Pnt(x, y, z), 1e-6).State() != TopAbs_IN:
                continue
            clearance = edges.distance(self.cq.Vertex.makeVertex(x, y, z))
            if clearance < radius + 0.12:
                continue
            for j in range(13):
                a = math.pi * j / 6
                r = radius if j else 0
                h = self.height(x + math.cos(a) * r, y + math.sin(a) * r)
                if h is None or abs(h - z) > 1e-5:
                    break
            else:
                return round(z, 6), round(clearance, 5)
        return None


def search_grid(max_radius, step):
    n = min(75, math.ceil(max_radius / step))
    points = [(i * step, j * step) for i in range(-n, n + 1) for j in range(-n, n + 1)
              if (i * i + j * j) * step * step <= max_radius * max_radius]
    return sorted(points, key=lambda p: p[0] ** 2 + p[1] ** 2)


def gate_seat(cq, oriented, shell):
    box = oriented.BoundingBox()
    shape = oriented.translate((-box.center.x, -box.center.y, -box.zmin - shell["partingPositionMm"]))
    if box.xlen > box.ylen:
        shape = shape.rotate((0, 0, 0), (0, 0, 1), 90)
    seats = FlatSeats(cq, shape, 1)
    limit = max(box.xlen, box.ylen) * 0.4
    for radius in (3.3, 2.8, 1.6):
        for x, y in search_grid(limit, max(1, limit / 45)):
            match = seats.match(x, y, radius)
            if match and match[0] > 0:
                return {"xMm": round(x, 5), "yMm": round(y, 5), "zMm": match[0], "radiusMm": match[1]}
    return None


def seat_pins(cq, shape, plan, design):
    seats = FlatSeats(cq, shape, -1)
    fixed = []
    for group, size in (("returnPins", "diaMm"), ("guidePins", "diaMm"), ("screws", "headDiaMm"),
                        ("supportPillars", "seatDiaMm"), ("koHoles", "diaMm")):
        for item in plan.get(group, []):
            fixed.append((item["xMm"], item["yMm"], item.get(size, 25) / 2 + 1.5))
    positions = {}
    for pin in plan["ejectorPins"]:
        head = pin["headDiaMm"] / 2
        for dx, dy in search_grid(30, 1):
            x, y = round(pin["xMm"] + dx, 2), round(pin["yMm"] + dy, 2)
            if any(math.hypot(x - a, y - b) < head + r for a, b, r in fixed):
                continue
            match = seats.match(x, y, pin["diaMm"] / 2 + 0.1)
            if match:
                positions[pin["id"]] = (x, y, match[0])
                fixed.append((x, y, head + 2))
                break
        else:
            raise ValueError("找不到完整平面承托顶针 " + pin["id"] + "，请改用小径顶针、扁顶或推板。")
    for pin in design["ejection"]["pins"]:
        pin["xMm"], pin["yMm"], pin["surfaceZmm"] = positions[pin["id"]]
    return positions

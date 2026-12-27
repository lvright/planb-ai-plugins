"""
从交付用逐件实体复核制品各面的内外点和轴向脱离路径。只检验抽样位置，不作脱模保证
"""
import math
from pathlib import Path

from OCP.BRepClass import BRepClass_FaceClassifier
from OCP.BRepClass3d import BRepClass3d_SolidClassifier
from OCP.IntCurvesFace import IntCurvesFace_ShapeIntersector
from OCP.TopAbs import TopAbs_IN, TopAbs_ON, TopAbs_OUT
from OCP.gp import gp_Dir, gp_Lin, gp_Pnt, gp_Pnt2d


def state(classifier, point):
    classifier.Perform(gp_Pnt(*point), 1e-6)
    return classifier.State()


def face_point(face, product, offset):
    """
    参数中心可能在孔中。只在修剪域内部、法线两侧确实分属制品内外时采样
    """
    u0, u1, v0, v1 = face.uvBounds()
    for n in (1, 3, 7, 15):
        for a in range(n):
            u = u0 + (a + 0.5) * (u1 - u0) / n
            for b in range(n):
                v = v0 + (b + 0.5) * (v1 - v0) / n
                if BRepClass_FaceClassifier(face.wrapped, gp_Pnt2d(u, v), 1e-7).State() != TopAbs_IN:
                    continue
                point = face.positionAt(u, v)
                normal = face.normalAt(point)
                outside = (point + normal * offset).toTuple()
                inside = (point - normal * offset).toTuple()
                if state(product, inside) == TopAbs_IN and state(product, outside) == TopAbs_OUT:
                    return point, inside, outside
    return None


def withdrawal(ray, classifier, point, sign, travel):
    """
    固定模仁，沿相对运动方向穿过制品内点。两交点之间取中点验钢，排除只擦过切线的命中
    """
    direction = gp_Dir(0, 0, sign)
    ray.Perform(gp_Lin(gp_Pnt(*point), direction), 0.0, travel)
    if not ray.IsDone():
        raise ValueError("开模射线求交失败")
    cuts = sorted([0.0, travel] + [ray.WParameter(i + 1) for i in range(ray.NbPnt())])
    for start, end in zip(cuts, cuts[1:]):
        if end - start > 1e-5:
            mid = point[0], point[1], point[2] + sign * (start + end) / 2
            if state(classifier, mid) == TopAbs_IN:
                return round(start, 5)
    return None


def read_solid(cq, path):
    solids = cq.importers.importStep(str(path)).solids().vals()
    if len(solids) != 1 or not solids[0].isValid():
        raise ValueError("产品或镶件逐件回读需要一个有效实体，请复核孤立钢料及破面。")
    return solids[0]


def clear_directions(ray, outside, center, limit):
    """
    只筛选与制品不相交的出射方向。实际侧抽还必须校核整块钢料、导向、锁紧和相邻机构
    """
    choices = [(1, 0, "+X"), (-1, 0, "−X"), (0, 1, "+Y"), (0, -1, "−Y")]
    ranked = sorted(choices, key=lambda row: row[0] * (outside[0] - center.x) + row[1] * (outside[1] - center.y),
                    reverse=True)
    result = []
    for dx, dy, label in ranked:
        ray.Perform(gp_Lin(gp_Pnt(*outside), gp_Dir(dx, dy, 0)), 0, limit)
        if ray.IsDone() and not ray.NbPnt():
            result.append(label)
    return result


def inspect_faces(product, tools, offset=0.02, slides=()):
    classifier = BRepClass3d_SolidClassifier(product.wrapped)
    box = product.BoundingBox()
    travel = box.zlen + 1.0
    ray_product = IntCurvesFace_ShapeIntersector()
    ray_product.Load(product.wrapped, 1e-6)
    slide_steel = [BRepClass3d_SolidClassifier(s.wrapped) for s in slides]
    checks = []
    for name, solid, sign in tools:
        ray = IntCurvesFace_ShapeIntersector()
        ray.Load(solid.wrapped, 1e-6)
        checks.append((name, BRepClass3d_SolidClassifier(solid.wrapped), ray, sign))
    counts = dict.fromkeys(["sampled", "unresolved", "unbacked", "intrusion", "trapped", "core", "cavity", "seam", "slide"], 0)
    issues = []
    for index, face in enumerate(product.Faces(), start=1):
        entry = {"face": index}
        try:
            result = face_point(face, classifier, offset)
            if result is None:
                raise ValueError("未定位到有效内外点")
            point, inside, outside = result
            entry["pointMm"] = [round(x, 4) for x in point.toTuple()]
            hits = []
            intrusion = False
            boundaries = 0
            for name, steel, ray, sign in checks:
                condition = state(steel, outside)
                if condition == TopAbs_ON:
                    boundaries += 1
                if condition == TopAbs_IN:
                    hits.append(name)
                if state(steel, inside) == TopAbs_IN:
                    intrusion = True
                else:
                    first = withdrawal(ray, steel, inside, sign, travel)
                    if first is not None:
                        entry[name + "TravelMm"] = first
            counts["sampled"] += 1
            for name in hits:
                counts[name] += 1
            if not hits and boundaries == 2:
                counts["seam"] += 1
            elif not hits and any(state(slide, outside) == TopAbs_IN for slide in slide_steel):
                counts["slide"] += 1
            elif not hits:
                entry["unbacked"] = True
                counts["unbacked"] += 1
            if intrusion:
                entry["intrusion"] = True
                counts["intrusion"] += 1
            if "coreTravelMm" in entry or "cavityTravelMm" in entry:
                counts["trapped"] += 1
                entry["directions"] = clear_directions(ray_product, outside, box.center, max(box.xlen, box.ylen) + 1)
            if len(entry) == 2:
                continue
        except Exception:
            entry["unresolved"] = True
            counts["unresolved"] += 1
        issues.append(entry)
    return {**counts, "offsetMm": offset, "travelMm": round(travel, 4), "issues": issues}


def verify_transfer(cq, parts_dir, products, reference, scale, preserve, part_files):
    folder = Path(parts_dir)
    tools = [(role, read_solid(cq, folder / ("insert-" + role + ".step")), sign)
             for role, sign in (("cavity", -1), ("core", 1))]
    slides = [read_solid(cq, item["file"]) for item in part_files
              if item["id"].startswith("slider-") and item["id"].endswith("-insert")]
    nominal = read_solid(cq, reference)
    faces, edges = len(nominal.Faces()), len(nominal.Edges())
    summary = {"referenceFaces": faces, "referenceEdges": edges, "scale": scale, "cavities": [],
               "preserve": preserve, "steelFaces": {name: len(shape.Faces()) for name, shape, sign in tools}}
    if not products:
        raise ValueError("缺少制品逐件实体，无法复核成型面")
    for product in products:
        shape = read_solid(cq, folder / (product["id"] + ".step"))
        original = product["shape"]
        if not math.isclose(shape.Volume(), original.Volume(), rel_tol=1e-5):
            raise ValueError("回读制品体积与模内制品不符，请复核模型导出")
        expected = nominal.Volume() * scale ** 3
        if preserve and (len(shape.Faces()) < faces or len(shape.Edges()) < edges
                         or not math.isclose(shape.Volume(), expected, rel_tol=1e-5)):
            raise ValueError("回读制品与原始产品的面、边或收缩后体积不符，已停止生成")
        audit = inspect_faces(shape, tools, slides=slides)
        if not audit["sampled"] or not audit["cavity"] or not audit["core"]:
            raise ValueError("无法同时验证型腔、型芯与制品的接触，请复核分型及镶件位置")
        summary["cavities"].append({**audit, "id": product["id"], "faces": len(shape.Faces()),
                                     "edges": len(shape.Edges()), "volumeMm3": round(shape.Volume(), 5),
                                     "expectedVolumeMm3": round(expected, 5)})
    summary["review"] = any(item[k] for item in summary["cavities"]
                            for k in ("trapped", "unbacked", "intrusion", "unresolved"))
    return summary

"""
模具 3D 装配生成

detail=machining 时按加工计划建加工级装配：模板是毛坯减去开框/孔系/沉头/水路/流道/浇口
后的真实实体，标准件按计划位姿建实体，XCAF 命名着色装配 STEP 与逐件 STEP 同步导出，
并做最小距离/重叠检查、真实 HLR 等轴测投影与受三角预算约束的预览网格
detail=schematic 时沿用 L1 示意路径：产品按分型面切半后切镶件，布尔失败逐级降级
任何导入或布尔失败都写 warnings，不抛未捕获异常

协议
    python3 mold_assembly.py --input request.json --output result.json
    request: { name, detail, design, productStepPath, productMeshPath, outDir, formats, preview }
    result: { ok, files, warnings, degraded, partCount, report, error }
    退出码 0 成功 / 1 可读错误 / 2 依赖缺失
"""
import json
import math
import os
import re
import sys
import time
import traceback

import vendor_step
from mold_shell import profiled_rim, shell_tools, split_profiled_steel
from mold_marking import mark_components, projection_record

try:
    from mold_machining import (build_plan, cavity_instances, plate_feature_counts,
                                HOLE_CLEARANCE_MM, THREAD_HOLE_CLEARANCE_MM,
                                FITTING_THREAD_DIA_MM, FITTING_BORE_DEPTH_MM)
except ImportError:
    sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
    from mold_machining import (build_plan, cavity_instances, plate_feature_counts,
                                HOLE_CLEARANCE_MM, THREAD_HOLE_CLEARANCE_MM,
                                FITTING_THREAD_DIA_MM, FITTING_BORE_DEPTH_MM)
from OCP.BRepAlgoAPI import BRepAlgoAPI_Common
from OCP.BRepBndLib import BRepBndLib
from OCP.BRepExtrema import BRepExtrema_DistShapeShape
from OCP.BRepGProp import BRepGProp
from OCP.BRepBuilderAPI import (BRepBuilderAPI_MakeEdge, BRepBuilderAPI_MakeFace,
                                BRepBuilderAPI_MakePolygon, BRepBuilderAPI_MakeWire,
                                BRepBuilderAPI_Transform)
from OCP.BRepOffsetAPI import BRepOffsetAPI_MakePipeShell
from OCP.BRepPrimAPI import BRepPrimAPI_MakeRevol
from OCP.Bnd import Bnd_Box
from OCP.GProp import GProp_GProps
from OCP.TDataStd import TDataStd_Name
from OCP.TCollection import TCollection_ExtendedString
from OCP.TDocStd import TDocStd_Document
from OCP.Quantity import Quantity_Color, Quantity_TOC_RGB
from OCP.STEPCAFControl import STEPCAFControl_Writer
from OCP.STEPControl import STEPControl_StepModelType
from OCP.Interface import Interface_Static
from OCP.XCAFDoc import XCAFDoc_DocumentTool, XCAFDoc_ColorType
from OCP.HLRBRep import HLRBRep_Algo, HLRBRep_HLRToShape
from OCP.HLRAlgo import HLRAlgo_Projector
from OCP.gp import gp_Ax2, gp_Pnt, gp_Dir, gp_Trsf, gp_Ax1, gp_Circ
from OCP.BRepAdaptor import BRepAdaptor_Curve
from OCP.GCPnts import GCPnts_QuasiUniformDeflection
from OCP.TopAbs import TopAbs_EDGE, TopAbs_FACE
from OCP.TopExp import TopExp_Explorer
from OCP.TopoDS import TopoDS

ASSEMBLY_MESH_SCHEMA = "planb-mold/assembly-meshes/v1"
PART_COLORS = {
    "plate": "#7f8c9b",
    "insert": "#5a7d8c",
    "product": "#d9a441",
    "pin": "#b9c2cc",
    "screw": "#8f9aa6",
    "cooling": "#3f9ed8",
    "slider": "#b06a3b",
    "sprue": "#a9b4bf",
}
PLATE_NAMES = {
    "topClamp": "面板",
    "cavityPlate": "A 板（型腔板）",
    "corePlate": "B 板（型芯板）",
    "supportPlate": "支承板",
    "spacer": "方铁",
    "ejectorRetainer": "顶针固定板",
    "ejectorPlate": "顶针板",
    "bottomClamp": "底板",
}
PLATE_ORDER = ["bottomClamp", "ejectorPlate", "ejectorRetainer", "spacer", "supportPlate", "corePlate", "cavityPlate", "topClamp"]
PLATE_DEFAULT_THICKNESS = {
    "topClamp": 25,
    "cavityPlate": 50,
    "corePlate": 50,
    "supportPlate": 60,
    "spacer": 70,
    "ejectorRetainer": 20,
    "ejectorPlate": 25,
    "bottomClamp": 25,
}
MAX_PRODUCT_CUT_INSTANCES = 4
MAX_PART_TRIANGLES = 30000
MAX_TOTAL_TRIANGLES = 160000
EXIT_OK = 0
EXIT_ERROR = 1
EXIT_DEPENDENCY = 2
PAIR_KIND_RULES = {
    "contact": {"label": "配合面接触", "maxGapMm": 0.12, "maxOverlapMm3": 0.01},
    "guided": {"label": "导向/滑动配合", "maxGapMm": 0.30, "maxOverlapMm3": 0.01},
    "fastener": {"label": "螺纹/螺钉连接", "maxGapMm": 1.00, "maxOverlapMm3": 0.01},
    "cooling": {"label": "水路/堵头", "maxGapMm": 0.50, "maxOverlapMm3": 0.01},
    "slide": {"label": "滑块副", "maxGapMm": 0.80, "maxOverlapMm3": 0.01},
    "product": {"label": "产品与型腔型芯", "maxGapMm": 0.12, "maxOverlapMm3": 0.01},
    "clear": {"label": "应有间隙", "maxGapMm": None, "maxOverlapMm3": 0.01},
}
PAIR_KIND_ALIASES = {"expected": "contact", "fit": "contact"}
INTERFERENCE_CRITERION = ("按 pair 设计意图分类判定：contact/product ≤0.12 mm、guided ≤0.30 mm、"
                          "fastener ≤1.00 mm、cooling ≤0.50 mm、slide ≤0.80 mm；clear 类不限间隙，"
                          "实体重叠体积 >0.01 mm3 判为干涉；无法自动判定的 pair 记 needs-review")
STANDARD_REFERENCE_NOTE = "公称尺寸规则，参考标准号与供应商目录，需复核"


class DependencyError(RuntimeError):
    """
    CADQuery/OCP 缺失
    """


class AssemblyError(RuntimeError):
    """
    可读的装配生成错误
    """


def read_json(path):
    with open(path, "r", encoding="utf-8") as handle:
        return json.load(handle)


def write_json(path, payload):
    ensure_directory(os.path.dirname(os.path.abspath(path)))
    with open(path, "w", encoding="utf-8") as handle:
        json.dump(payload, handle, ensure_ascii=False)


def ensure_directory(path):
    if path:
        os.makedirs(path, exist_ok=True)
    return path


def notify(message):
    try:
        print("[mold-assembly] " + str(message), file=sys.stderr)
    except Exception:
        pass


def finite_number(value, fallback=0.0):
    try:
        number = float(value)
    except (TypeError, ValueError):
        return fallback
    if not math.isfinite(number):
        return fallback
    return number


def round_number(value, digits=3):
    return round(finite_number(value), digits)


def clamp_number(value, low, high, fallback=0.0):
    return max(low, min(high, finite_number(value, fallback)))


def import_cadquery():
    try:
        import cadquery as cq
    except ImportError as exc:
        raise DependencyError(
            "需要安装 cadquery/OCP 才能生成模具 3D 装配：python3 -m pip install cadquery（" + str(exc) + "）")
    return cq


def design_product_size(design):
    product = design.get("product") or {}
    return (
        max(10.0, finite_number(product.get("lengthMm"), 100.0)),
        max(10.0, finite_number(product.get("widthMm"), 80.0)),
        max(1.0, finite_number(product.get("heightMm"), 3.0)),
    )


def plate_thickness(design, plate_id):
    mold_base = design.get("moldBase") or {}
    plates = mold_base.get("plates") if isinstance(mold_base.get("plates"), list) else []
    for plate in plates:
        if isinstance(plate, dict) and plate.get("id") == plate_id and finite_number(plate.get("thicknessMm"), 0) > 0:
            return finite_number(plate.get("thicknessMm"))
    plate_stack = mold_base.get("plateStack") or {}
    value = finite_number(plate_stack.get(plate_id + "Mm"), 0)
    if value <= 0:
        value = PLATE_DEFAULT_THICKNESS.get(plate_id, 30.0)
    return value


def build_layout(design):
    mold_base = design.get("moldBase") or {}
    product_length, product_width, product_height = design_product_size(design)
    width = max(80.0, finite_number(mold_base.get("wMm"), product_length + 120.0))
    length = max(80.0, finite_number(mold_base.get("lMm"), product_width + 120.0))
    stack = []
    cursor = 0.0
    for plate_id in PLATE_ORDER:
        thickness = plate_thickness(design, plate_id)
        stack.append({
            "id": plate_id,
            "name": PLATE_NAMES.get(plate_id, plate_id),
            "thickness": thickness,
            "z0": cursor,
            "z1": cursor + thickness,
            "center": cursor + thickness / 2.0,
        })
        cursor += thickness
    core_plate = next((item for item in stack if item["id"] == "corePlate"), None)
    cavity_plate = next((item for item in stack if item["id"] == "cavityPlate"), None)
    parting_z = core_plate["z1"] if core_plate else cursor / 2.0
    return {
        "width": width,
        "length": length,
        "height": cursor,
        "plates": stack,
        "partingZ": parting_z,
        "cavityPlateZ": cavity_plate["z0"] if cavity_plate else parting_z,
        "corePlateZ": core_plate["z0"] if core_plate else parting_z,
        "cavityPlateThickness": cavity_plate["thickness"] if cavity_plate else 50.0,
        "corePlateThickness": core_plate["thickness"] if core_plate else 50.0,
    }


def make_box(cq, cx, cy, cz, sx, sy, sz):
    return cq.Solid.makeBox(max(0.2, sx), max(0.2, sy), max(0.2, sz),
                            cq.Vector(cx - sx / 2.0, cy - sy / 2.0, cz - sz / 2.0))


def make_cylinder(cq, cx, cy, z0, radius, height, axis="z"):
    radius = max(0.2, radius)
    height = max(0.2, height)
    if axis == "x":
        return cq.Solid.makeCylinder(radius, height, cq.Vector(cx, cy, z0), cq.Vector(1, 0, 0))
    if axis == "y":
        return cq.Solid.makeCylinder(radius, height, cq.Vector(cx, cy, z0), cq.Vector(0, 1, 0))
    return cq.Solid.makeCylinder(radius, height, cq.Vector(cx, cy, z0), cq.Vector(0, 0, 1))


def make_cone(cq, cx, cy, z0, bottom_radius, top_radius, height):
    return cq.Solid.makeCone(max(0.2, bottom_radius), max(0.2, top_radius), max(0.2, height),
                             cq.Vector(cx, cy, z0), cq.Vector(0, 0, 1))


def insert_box_size(design, insert, layout):
    size = insert.get("size") or {}
    width = max(20.0, finite_number(size.get("xMm"), layout["width"] * 0.52))
    length = max(20.0, finite_number(size.get("yMm"), layout["length"] * 0.52))
    height = max(20.0, finite_number(size.get("zMm"), 40.0))
    if insert.get("kind") == "core":
        height = min(height, max(20.0, layout["corePlateThickness"] * 0.95))
    else:
        height = min(height, max(20.0, layout["cavityPlateThickness"] * 0.95))
    return width, length, height


def load_product_shape(cq, product_step_path, scale_factor):
    """
    导入产品 STEP 并按收缩率放大；返回 (shape, 是否成功, 警告列表)
    """
    if not product_step_path or not os.path.isfile(product_step_path):
        return None, False, ["没有产品实体模型，镶件按盒形凹腔降级"]
    try:
        shape = cq.importers.importStep(product_step_path).val()
    except Exception as exc:
        return None, False, ["产品模型导入失败，镶件按盒形凹腔降级"]
    try:
        if abs(scale_factor - 1.0) > 1e-6:
            shape = shape.scale(scale_factor)
    except Exception as exc:
        return None, False, ["产品按收缩率放大失败，使用 1:1 产品实体：" + str(exc)[:160]]
    return shape, True, []


def center_product(shape, partial_z, cq):
    box = shape.BoundingBox()
    center_x = (box.xmin + box.xmax) / 2.0
    center_y = (box.ymin + box.ymax) / 2.0
    center_z = (box.zmin + box.zmax) / 2.0
    return shape.translate(cq.Vector(-center_x, -center_y, partial_z - center_z))


def split_product(cq, shape, plane_z, gap=0.0001):
    """
    按分型面把产品切成上下两半，返回 (上半, 下半)
    """
    span = 20000.0
    upper_box = cq.Solid.makeBox(span, span, span, cq.Vector(-span / 2.0, -span / 2.0, plane_z + gap))
    lower_box = cq.Solid.makeBox(span, span, span, cq.Vector(-span / 2.0, -span / 2.0, plane_z - gap - span))
    upper = shape.intersect(upper_box)
    lower = shape.intersect(lower_box)
    return upper, lower


def cut_insert(cq, insert_shape, product_shape, plane_z, side, warnings, label):
    """
    镶件凹腔：分型切半 → 整件切除 → 包围盒盒形凹腔，逐级降级
    """
    attempts = []
    try:
        upper, lower = split_product(cq, product_shape, plane_z)
        half = upper if side == "cavity" else lower
        attempts.append(("split", half))
    except Exception as exc:
        warnings.append(label + "按分型面切半失败：" + str(exc)[:160])
    attempts.append(("full", product_shape))
    try:
        box = product_shape.BoundingBox()
        pad = 0.2
        bbox_shape = make_box(cq, (box.xmin + box.xmax) / 2.0, (box.ymin + box.ymax) / 2.0,
                              (box.zmin + box.zmax) / 2.0,
                              box.xlen + pad, box.ylen + pad, box.zlen + pad)
        attempts.append(("bbox", bbox_shape))
    except Exception:
        pass
    for mode, tool in attempts:
        try:
            result = insert_shape.cut(tool)
            if result is not None and not result.isNull():
                if mode != "split":
                    warnings.append(label + "未按分型面切半，改用整件/包围盒凹腔近似")
                return result
        except Exception as exc:
            warnings.append(label + "实体切除失败，已保留平板示意镶件")
        warnings.append(label + "实体切除全部失败，保留平板示意镶件")
    return None


def tessellate_part(shape, max_triangles=MAX_PART_TRIANGLES):
    tolerance = 0.5
    angular = 0.5
    vertices = []
    triangles = []
    for _attempt in range(6):
        vertices, triangles = shape.tessellate(tolerance, angular)
        if len(triangles) <= max_triangles:
            break
        tolerance *= 1.8
        angular = min(1.2, angular * 1.4)
    mesh_vertices = [[round_number(vertex.x, 3), round_number(vertex.y, 3), round_number(vertex.z, 3)]
                     for vertex in vertices]
    mesh_indices = []
    for triangle in triangles:
        mesh_indices.extend([int(triangle[0]), int(triangle[1]), int(triangle[2])])
    return mesh_vertices, mesh_indices


def mesh_from_json(mesh_path):
    """
    读取产品预览网格（明文顶点/索引）并转成零件网格
    """
    if not mesh_path or not os.path.isfile(mesh_path):
        return None
    try:
        payload = read_json(mesh_path)
    except Exception:
        return None
    flat = payload.get("vertices")
    indices = payload.get("indices")
    if not isinstance(flat, list) or not isinstance(indices, list) or len(flat) < 9:
        return None
    vertices = []
    for index in range(0, len(flat) - 2, 3):
        vertices.append([round_number(flat[index], 3), round_number(flat[index + 1], 3), round_number(flat[index + 2], 3)])
    mesh_indices = [int(item) for item in indices if isinstance(item, (int, float)) and 0 <= int(item) < len(vertices)]
    if len(mesh_indices) < 3:
        return None
    return {"vertices": vertices, "indices": mesh_indices}



def infer_part_role(part_id, name, category):
    """
    由零件 id/中文名/类别推断 UI 角色，供 3D 视图按角色配色、分组与型腔视图使用
    """
    part_id = str(part_id or "")
    name = str(name or "")
    category = str(category or "")
    prefix_map = (
        ("plate-bottom-clamp", "bottom-clamp"),
        ("plate-ejector-retainer", "ejector-retainer"),
        ("plate-ejector-plate", "ejector-plate"),
        ("plate-spacer", "spacer"),
        ("plate-support-plate", "support-plate"),
        ("plate-core-plate", "core-plate"),
        ("plate-cavity-plate", "cavity-plate"),
        ("plate-top-clamp", "top-clamp"),
        ("insert-cavity", "cavity-insert"),
        ("insert-core", "core-insert"),
        ("guide-pin", "guide-pin"),
        ("guide-bushing", "guide-bushing"),
        ("return-pin", "return-pin"),
        ("ejector-pin", "ejector-pin"),
        ("spring-", "spring"),
        ("support-pillar", "support-pillar"),
        ("dowel-pin", "dowel-pin"),
        ("locating-ring", "locating-ring"),
        ("sprue-bushing", "sprue-bushing"),
        ("water-fitting", "water-fitting"),
        ("water-plug", "water-plug"),
        ("eye-bolt", "eye-bolt"),
        ("screw-", "screw"),
        ("slider", "slider"),
        ("lifter", "lifter"),
        ("baffle", "baffle"),
        ("hot-nozzle", "hot-nozzle"),
        ("product", "product"),
    )
    for prefix, role in prefix_map:
        if part_id.startswith(prefix):
            return role
    name_map = (
        ("动模座板", "bottom-clamp"), ("底板", "bottom-clamp"),
        ("定模座板", "top-clamp"), ("面板", "top-clamp"),
        ("顶针固定板", "ejector-retainer"), ("顶针推板", "ejector-plate"),
        ("方铁", "spacer"), ("支承板", "support-plate"),
        ("动模板", "core-plate"), ("定模板", "cavity-plate"),
        ("型腔镶件", "cavity-insert"), ("型芯镶件", "core-insert"),
        ("导柱", "guide-pin"), ("导套", "guide-bushing"),
        ("回针", "return-pin"), ("复位杆", "return-pin"),
        ("顶针", "ejector-pin"), ("弹簧", "spring"),
        ("支撑柱", "support-pillar"), ("圆柱销", "dowel-pin"),
        ("定位圈", "locating-ring"), ("浇口套", "sprue-bushing"),
        ("水嘴", "water-fitting"), ("堵头", "water-plug"),
        ("吊环", "eye-bolt"), ("螺钉", "screw"), ("螺栓", "screw"),
        ("滑块", "slider"), ("斜顶", "lifter"), ("隔水片", "baffle"),
        ("热喷嘴", "hot-nozzle"), ("产品", "product"),
    )
    for keyword, role in name_map:
        if keyword in name:
            return role
    return category


def tidy_explode(explode, category, role):
    """
    收紧分解位移：标准件不随分解飞出模架太远，保证开合模动画里零件仍成组、不错位
    """
    raw = explode if isinstance(explode, dict) else {}
    x = finite_number(raw.get("xMm"), 0.0)
    y = finite_number(raw.get("yMm"), 0.0)
    z = finite_number(raw.get("zMm"), 0.0)
    role = str(role or "")
    category = str(category or "")
    if role in ("guide-pin", "guide-bushing", "sprue-bushing", "locating-ring"):
        z = min(abs(z), 40.0) * (1.0 if z >= 0 else -1.0)
    elif role in ("return-pin", "ejector-pin", "spring", "support-pillar"):
        z = -min(abs(z), 42.0)
    elif role in ("screw", "dowel-pin", "eye-bolt"):
        z = max(-48.0, min(48.0, z))
    elif category == "cooling":
        z = max(-18.0, min(18.0, z))
    elif category == "product":
        x = y = z = 0.0
    return {"xMm": round_number(x, 2), "yMm": round_number(y, 2), "zMm": round_number(z, 2)}

def part_record(part_id, name, category, color, explode=None):
    role = infer_part_role(part_id, name, category)
    return {
        "id": part_id,
        "name": name,
        "category": category,
        "role": role,
        "color": color,
        "visible": True,
        "opacity": 1 if category not in ("cooling",) else 0.85,
        "explode": tidy_explode(explode, category, role),
        "mesh": None,
        "shape": None,
    }


def build_plate_parts(cq, design, layout, warnings):
    parts = []
    for plate in layout["plates"]:
        shape = make_box(cq, 0.0, 0.0, plate["center"], layout["width"], layout["length"], plate["thickness"])
        record = part_record("plate-" + plate["id"], plate["name"], "plate", PART_COLORS["plate"], {
            "xMm": 0,
            "yMm": 0,
            "zMm": round_number((plate["center"] - layout["partingZ"]) * 0.45, 2),
        })
        record["shape"] = shape
        parts.append(record)
    return parts


def build_insert_parts(cq, design, layout, warnings):
    parts = []
    inserts = design.get("inserts") if isinstance(design.get("inserts"), list) else []
    for index, insert in enumerate(inserts):
        if not isinstance(insert, dict):
            continue
        if insert.get("kind") == "slider":
            continue
        width, length, height = insert_box_size(design, insert, layout)
        side = "core" if insert.get("kind") == "core" or insert.get("id") == "core" else "cavity"
        center_z = layout["partingZ"] - height / 2.0 if side == "core" else layout["partingZ"] + height / 2.0
        # 示意镶件的挂台与主体必须连接，不将相互重叠的板层写成多个零件。
        shape = make_box(cq, 0.0, 0.0, center_z, width, length, height)
        collar = min(4.0, height * 0.16)
        collar_z = layout["partingZ"] + (1 if side == "cavity" else -1) * collar / 2
        flange = make_box(cq, 0.0, 0.0, collar_z, width + collar * 1.6, length + collar * 1.6, collar)
        shape = shape.fuse(flange).clean()
        record = part_record(
            "insert-" + str(insert.get("id") or ("insert-" + str(index + 1))),
            str(insert.get("name") or ("型芯镶件" if side == "core" else "型腔镶件")),
            "insert",
            PART_COLORS["insert"],
            {"xMm": 0, "yMm": 0, "zMm": round_number(60 if side == "cavity" else -60, 2)},
        )
        record["shape"] = shape
        record["side"] = side
        parts.append(record)
    return parts


def build_slider_parts(cq, design, layout):
    parts = []
    sliders = design.get("sliders") if isinstance(design.get("sliders"), list) else []
    for index, slider in enumerate(sliders[:6]):
        if not isinstance(slider, dict):
            continue
        size = slider.get("size") or {}
        sx = max(10.0, finite_number(size.get("xMm"), 30.0))
        sy = max(10.0, finite_number(size.get("yMm"), 30.0))
        sz = max(10.0, finite_number(size.get("zMm"), 30.0))
        direction = str(slider.get("direction") or "+X")
        cx = 0.0
        cy = 0.0
        if "X" in direction:
            cx = (-1.0 if direction.startswith("-") else 1.0) * (layout["width"] / 2.0 + sx / 2.0)
        else:
            cy = (-1.0 if direction.startswith("-") else 1.0) * (layout["length"] / 2.0 + sy / 2.0)
        shape = make_box(cq, cx, cy, layout["partingZ"], sx, sy, sz)
        record = part_record(
            "slider-" + str(slider.get("id") or str(index + 1)),
            "滑块 " + str(slider.get("id") or str(index + 1)),
            "slider",
            PART_COLORS["slider"],
            {"xMm": round_number(cx * 0.6, 2), "yMm": round_number(cy * 0.6, 2), "zMm": 0},
        )
        record["shape"] = shape
        parts.append(record)
    return parts


def build_pin_parts(cq, design, layout, warnings):
    parts = []
    ejection = design.get("ejection") or {}
    pins = ejection.get("pins") if isinstance(ejection.get("pins"), list) else []
    usable = [pin for pin in pins if isinstance(pin, dict)
              and (abs(finite_number(pin.get("xMm"))) > 1e-6 or abs(finite_number(pin.get("yMm"))) > 1e-6)]
    if not usable:
        warnings.append("设计方案缺少顶针坐标，三维装配省略顶针零件")
        return parts
    for index, pin in enumerate(usable[:24]):
        diameter = max(1.5, finite_number(pin.get("diaMm"), 4.0))
        length = clamp_number(pin.get("lengthMm"), 10.0, layout["height"], layout["partingZ"])
        z0 = max(1.0, layout["partingZ"] - length - 2.0)
        shape = make_cylinder(cq, finite_number(pin.get("xMm")), finite_number(pin.get("yMm")), z0, diameter / 2.0, length)
        record = part_record(
            "pin-" + str(pin.get("id") or str(index + 1)),
            "顶针 " + str(pin.get("spec") or ("Φ" + str(round_number(diameter, 1)))),
            "pin",
            PART_COLORS["pin"],
            {"xMm": 0, "yMm": 0, "zMm": round_number(-layout["height"] * 0.25, 2)},
        )
        record["shape"] = shape
        parts.append(record)
    return parts


def build_cooling_parts(cq, design, layout, warnings):
    parts = []
    cooling = design.get("cooling") or {}
    diameter = max(4.0, finite_number(cooling.get("diameterMm"), 10.0))
    circuits = cooling.get("circuits") if isinstance(cooling.get("circuits"), list) else []
    if not circuits:
        warnings.append("设计方案缺少冷却水路，三维装配省略水路零件")
        return parts
    for circuit_index, circuit in enumerate(circuits[:6]):
        if not isinstance(circuit, dict):
            continue
        loops = int(clamp_number(circuit.get("loops"), 1, 4, 1))
        side = "core" if circuit.get("side") == "core" else "cavity"
        # 水路落在对应模板中部：型腔侧在 A 板，型芯侧在 B 板
        if side == "core":
            base_z = layout["partingZ"] - layout["corePlateThickness"] * 0.5
        else:
            base_z = layout["partingZ"] + layout["cavityPlateThickness"] * 0.5
        for loop_index in range(loops):
            cy = -layout["length"] * 0.28 + (loop_index - (loops - 1) / 2.0) * max(20.0, layout["length"] * 0.16)
            start_x = -layout["width"] * 0.39
            pipe_length = layout["width"] * 0.78
            shape = make_cylinder(cq, start_x, cy, base_z, diameter / 2.0, pipe_length, axis="x")
            record = part_record(
                "cooling-" + str(circuit.get("id") or str(circuit_index + 1)) + "-" + str(loop_index),
                "水路 · " + ("型芯侧" if side == "core" else "型腔侧"),
                "cooling",
                PART_COLORS["cooling"],
            )
            record["shape"] = shape
            parts.append(record)
    if parts:
        warnings.append("冷却水路按设计参数示意建模，未在模板内做钻孔切除")
    return parts


def build_sprue_part(cq, design, layout, warnings):
    gating = design.get("gating") or {}
    gate = gating.get("gate") if isinstance(gating.get("gate"), dict) else {}
    top_z = layout["height"] - 2.0
    bottom_z = layout["partingZ"]
    height = max(8.0, top_z - bottom_z)
    bottom_radius = max(1.2, finite_number(gate.get("depthMm"), 4.0) / 2.0)
    parts = []
    # 主流道：锥形 sprue，从顶面到分型面。
    sprue = make_cone(cq, 0.0, 0.0, bottom_z, bottom_radius, 5.0, height)
    record = part_record("sprue-1", "浇口套 / 主流道", "sprue", PART_COLORS["sprue"])
    record["shape"] = sprue
    parts.append(record)
    # 分流道 + 浇口：沿分型面从主流道末端铺到各腔位，
    # 半圆柱截面（视觉近似梯形流道）；多腔时呈 H 形布局。
    instances = cavity_instances(design)
    runner_radius = max(1.0, bottom_radius * 0.6)
    pieces = []
    try:
        if len(instances) <= 1:
            # 单腔：主流道正下方直连浇口段。
            pieces.append(make_cylinder(cq, 0.0, 0.0, bottom_z - runner_radius, runner_radius, runner_radius * 2.0, axis="y"))
        else:
            # 多腔：主分流道沿 Y，再向各腔位分横向支路。
            ys = sorted(set(round_number(item["cyMm"], 2) for item in instances))
            main_y0 = min(ys) if ys else -layout["length"] * 0.2
            main_y1 = max(ys) if ys else layout["length"] * 0.2
            span_y = max(2.0, main_y1 - main_y0)
            pieces.append(make_cylinder(cq, 0.0, main_y0, bottom_z - runner_radius,
                                        runner_radius, span_y, axis="y"))
            for instance in instances:
                cy = instance["cyMm"]
                cx = instance["cxMm"]
                # 支路从主流道（x=0）铺到腔位中心；浇口再从腔位边缘往腔内延伸一小段。
                branch_end = cx if abs(cx) > 1.0 else max(6.0, layout["width"] * 0.18)
                direction = 1.0 if branch_end >= 0 else -1.0
                branch_len = abs(branch_end)
                pieces.append(make_cylinder(cq, direction * branch_len / 2.0, cy, bottom_z - runner_radius,
                                            runner_radius * 0.8, branch_len, axis="x"))
                pieces.append(make_cylinder(cq, cx - direction * runner_radius * 2.0, cy, bottom_z - runner_radius * 0.7,
                                            runner_radius * 0.45, max(2.0, runner_radius * 3.0), axis="x"))
        if pieces:
            runner_shape = cq.Compound.makeCompound(pieces)
            runner_record = part_record("runner-1", "分流道 + 浇口", "sprue", "#c9a06c", {
                "xMm": 0, "yMm": 0, "zMm": round_number(layout["height"] * 0.12, 2),
            })
            runner_record["shape"] = runner_shape
            parts.append(runner_record)
    except Exception as exc:
        warnings.append("分流道建模失败，仅保留主流道：" + str(exc)[:120])
    return parts


def build_screw_parts(cq, design, layout, warnings):
    parts = []
    height = max(20.0, layout["height"] * 0.9)
    for index in range(4):
        angle = (index / 4.0) * math.pi * 2.0 + math.pi / 4.0
        cx = math.cos(angle) * layout["width"] * 0.38
        cy = math.sin(angle) * layout["length"] * 0.38
        shape = make_cylinder(cq, cx, cy, layout["height"] - height, 5.0, height)
        record = part_record("screw-" + str(index + 1), "内六角螺钉", "screw", PART_COLORS["screw"], {
            "xMm": 0,
            "yMm": 0,
            "zMm": round_number(layout["height"] * 0.35, 2),
        })
        record["shape"] = shape
        parts.append(record)
    return parts


def cavity_instances(design):
    cavity = design.get("cavity") or {}
    instances = cavity.get("instances") if isinstance(cavity.get("instances"), list) else []
    usable = []
    for instance in instances:
        if not isinstance(instance, dict):
            continue
        usable.append({
            "label": str(instance.get("label") or instance.get("index") or (len(usable) + 1)),
            "cxMm": finite_number(instance.get("cxMm")),
            "cyMm": finite_number(instance.get("cyMm")),
            "rotationDeg": finite_number(instance.get("rotationDeg")),
        })
    if not usable:
        usable.append({"label": "1", "cxMm": 0.0, "cyMm": 0.0, "rotationDeg": 0.0})
    return usable[:8]


def place_product_at(cq, shape, instance, parting_z):
    placed = center_product(shape, parting_z, cq)
    angle = (90.0 if shape.BoundingBox().xlen > shape.BoundingBox().ylen else 0.0) + instance["rotationDeg"]
    placed = rotate_solid(cq, placed, angle)
    if abs(instance["cxMm"]) > 1e-6 or abs(instance["cyMm"]) > 1e-6:
        placed = placed.translate(cq.Vector(instance["cxMm"], instance["cyMm"], 0.0))
    return placed


def build_product_parts(cq, design, layout, product_shape, product_mesh_path, warnings):
    """
    产品零件：优先用产品实体（含收缩率），没有实体时用预览网格
    """
    parts = []
    instances = cavity_instances(design)
    if product_shape is not None:
        for index, instance in enumerate(instances):
            placed = place_product_at(cq, product_shape, instance, layout["partingZ"])
            record = part_record("product-" + instance["label"], "产品 · 腔位 " + instance["label"],
                                 "product", PART_COLORS["product"])
            record["shape"] = placed
            record["instance"] = instance
            parts.append(record)
        return parts
    mesh = mesh_from_json(product_mesh_path)
    if mesh:
        warnings.append("产品没有实体模型，三维装配的产品零件使用预览网格（按包围盒居中到分型面）")
        vertices = mesh["vertices"]
        if vertices:
            xs = [item[0] for item in vertices]
            ys = [item[1] for item in vertices]
            zs = [item[2] for item in vertices]
            offset_x = (min(xs) + max(xs)) / 2.0
            offset_y = (min(ys) + max(ys)) / 2.0
            offset_z = (min(zs) + max(zs)) / 2.0 - layout["partingZ"]
            centered = [[round_number(item[0] - offset_x, 3), round_number(item[1] - offset_y, 3),
                         round_number(item[2] - offset_z, 3)] for item in vertices]
            mesh = {"vertices": centered, "indices": mesh["indices"]}
        for index, instance in enumerate(instances):
            placed_vertices = [[round_number(item[0] + instance["cxMm"], 3),
                                round_number(item[1] + instance["cyMm"], 3), item[2]] for item in mesh["vertices"]]
            record = part_record("product-" + instance["label"], "产品 · 腔位 " + instance["label"],
                                 "product", PART_COLORS["product"])
            record["mesh"] = {"vertices": placed_vertices, "indices": mesh["indices"]}
            parts.append(record)
        return parts
    warnings.append("产品既无实体模型也无可用网格，三维装配省略产品零件")
    return parts


def cut_inserts_with_product(cq, design, layout, insert_parts, product_shape, warnings):
    if product_shape is None:
        return
    instances = cavity_instances(design)
    cut_instances = instances[:MAX_PRODUCT_CUT_INSTANCES]
    if len(instances) > MAX_PRODUCT_CUT_INSTANCES:
        warnings.append("腔位 " + str(len(instances)) + " 个，三维镶件凹腔只对前 "
                        + str(MAX_PRODUCT_CUT_INSTANCES) + " 个腔位做布尔，其余腔位以产品实体表示")
    for insert in insert_parts:
        side = insert.get("side", "cavity")
        current = insert.get("shape")
        if current is None:
            continue
        for instance in cut_instances:
            placed = place_product_at(cq, product_shape, instance, layout["partingZ"])
            if abs(instance["cxMm"]) <= 1e-6 and abs(instance["cyMm"]) <= 1e-6 and instance is not cut_instances[0]:
                continue
            result = cut_insert(cq, current, placed, layout["partingZ"], side, warnings, insert["name"])
            if result is None:
                break
            current = result
        insert["shape"] = current


def build_assembly(cq, design, layout, product_shape, product_mesh_path, warnings):
    parts = []
    insert_parts = build_insert_parts(cq, design, layout, warnings)
    cut_inserts_with_product(cq, design, layout, insert_parts, product_shape, warnings)
    parts.extend(insert_parts)
    parts.extend(build_product_parts(cq, design, layout, product_shape, product_mesh_path, warnings))
    parts.extend(build_plate_parts(cq, design, layout, warnings))
    parts.extend(build_pin_parts(cq, design, layout, warnings))
    parts.extend(build_slider_parts(cq, design, layout))
    parts.extend(build_cooling_parts(cq, design, layout, warnings))
    parts.extend(build_sprue_part(cq, design, layout, warnings))
    parts.extend(build_screw_parts(cq, design, layout, warnings))
    return parts


def collect_shapes(parts):
    shapes = []
    for part in parts:
        shape = part.get("shape")
        if shape is not None:
            try:
                if shape.isNull():
                    continue
            except Exception:
                pass
            shapes.append(shape)
    return shapes


def export_step(cq, shapes, path):
    compound = cq.Compound.makeCompound(shapes) if len(shapes) > 1 else shapes[0]
    cq.exporters.export(compound, path)
    if not os.path.isfile(path) or os.path.getsize(path) < 500:
        raise AssemblyError("三维装配导出文件为空")
    return path


def export_stl(cq, shapes, path):
    compound = cq.Compound.makeCompound(shapes) if len(shapes) > 1 else shapes[0]
    if not compound.exportStl(path, tolerance=0.04, angularTolerance=0.28, relative=False):
        raise AssemblyError("轻量模型导出失败")
    if not os.path.isfile(path) or os.path.getsize(path) < 200:
        raise AssemblyError("轻量模型导出文件为空")
    return path


def build_part_meshes(parts, warnings):
    records = []
    total_triangles = 0
    for part in parts:
        shape = part.get("projectionShape", part.get("shape"))
        mesh = part.get("mesh")
        if shape is not None:
            try:
                vertices, indices = tessellate_part(shape)
                mesh = {"vertices": vertices, "indices": indices}
            except Exception as exc:
                warnings.append("零件 " + part["name"] + " 网格导出失败")
                mesh = None
        if not mesh or not mesh.get("vertices"):
            continue
        triangle_count = len(mesh["indices"]) // 3
        if total_triangles + triangle_count > MAX_TOTAL_TRIANGLES:
            warnings.append("零件网格总量超过 " + str(MAX_TOTAL_TRIANGLES) + " 个三角形，后续零件不再写入网格")
            break
        total_triangles += triangle_count
        records.append({
            "id": part["id"],
            "name": part["name"],
            "category": part["category"],
            "color": part["color"],
            "visible": bool(part.get("visible", True)),
            "opacity": round_number(part.get("opacity", 1), 2),
            "explode": part.get("explode") or {"xMm": 0, "yMm": 0, "zMm": 0},
            "mesh": {
                "vertices": mesh["vertices"],
                "indices": mesh["indices"],
            },
        })
    return records


def convex_hull_2d(points):
    dataset = sorted(set((round_number(point[0], 3), round_number(point[1], 3)) for point in points))
    if len(dataset) < 3:
        return dataset

    def cross(origin, first, second):
        return ((first[0] - origin[0]) * (second[1] - origin[1])
                - (first[1] - origin[1]) * (second[0] - origin[0]))

    lower = []
    for point in dataset:
        while len(lower) >= 2 and cross(lower[-2], lower[-1], point) <= 1e-9:
            lower.pop()
        lower.append(point)
    upper = []
    for point in reversed(dataset):
        while len(upper) >= 2 and cross(upper[-2], upper[-1], point) <= 1e-9:
            upper.pop()
        upper.append(point)
    return lower[:-1] + upper[:-1]


def isometric_project(vertex):
    x, y, z = vertex
    screen_x = (x - y) / math.sqrt(2.0)
    screen_y = (x + y - 2.0 * z) / math.sqrt(6.0)
    return screen_x, screen_y


def escape_xml(value):
    text = str(value or "")
    return text.replace("&", "&amp;").replace("<", "&lt;").replace(">", "&gt;").replace('"', "&quot;")


def build_isometric_svg(name, layout, part_records):
    polygons = []
    all_points = []
    for record in part_records:
        vertices = record.get("mesh", {}).get("vertices") or []
        projected = [isometric_project(vertex) for vertex in vertices]
        hull = convex_hull_2d(projected)
        if len(hull) < 3:
            continue
        depth = sum((vertex[0] + vertex[1] + vertex[2]) for vertex in vertices) / max(1, len(vertices))
        polygons.append({"record": record, "hull": hull, "depth": depth})
        all_points.extend(hull)
    if not polygons:
        raise AssemblyError("没有可投影的零件网格，无法生成等轴测图")
    polygons.sort(key=lambda item: item["depth"])
    min_x = min(point[0] for point in all_points)
    max_x = max(point[0] for point in all_points)
    min_y = min(point[1] for point in all_points)
    max_y = max(point[1] for point in all_points)
    padding = 28.0
    header = 46.0
    footer = 30.0
    width = max(320.0, (max_x - min_x) + padding * 2.0)
    height = max(260.0, (max_y - min_y) + padding * 2.0 + header + footer)
    offset_x = padding - min_x
    offset_y = padding + header - min_y
    inner = []
    for item in polygons:
        points = " ".join(
            str(round_number(point[0] + offset_x, 2)) + "," + str(round_number(point[1] + offset_y, 2))
            for point in item["hull"])
        record = item["record"]
        label = escape_xml(record["name"])
        inner.append(
            '<polygon points="' + points + '" fill="' + record["color"] + '" fill-opacity="'
            + str(round_number(record.get("opacity", 1), 2)) + '" stroke="#33415a" stroke-width="0.6"'
            + ' data-part="' + escape_xml(record["id"]) + '"><title>' + label + '</title></polygon>')
    text_lines = [
        '<text x="' + str(round_number(padding, 2)) + '" y="24" font-size="14" font-weight="600" fill="#0b1526">'
        + escape_xml(name) + ' · 模具 3D 装配等轴测</text>',
        '<text x="' + str(round_number(padding, 2)) + '" y="42" font-size="11" fill="#5b6b80">模架 '
        + str(round_number(layout["width"], 1)) + ' × ' + str(round_number(layout["length"], 1)) + ' × '
        + str(round_number(layout["height"], 1)) + ' mm · 零件 ' + str(len(part_records)) + ' 件 · 分型面 Z='
        + str(round_number(layout["partingZ"], 1)) + ' mm</text>',
    ]
    footer_text = (
        '<text x="' + str(round_number(padding, 2)) + '" y="' + str(round_number(height - 10, 2))
        + '" font-size="10" fill="#7a8798">等轴测示意：零件按设计尺寸与颜色投影，不替代正式装配图</text>')
    svg = (
        '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ' + str(round_number(width, 2)) + ' '
        + str(round_number(height, 2)) + '" width="' + str(round_number(width, 2)) + '" height="'
        + str(round_number(height, 2)) + '" font-family="Noto Sans SC, PingFang SC, Microsoft YaHei, sans-serif">'
        + '<rect x="0" y="0" width="' + str(round_number(width, 2)) + '" height="' + str(round_number(height, 2))
        + '" fill="#f8fafc"/>' + "".join(text_lines) + "".join(inner) + footer_text + '</svg>')
    return svg


MACHINING_PART_COLORS = {
    "plate": "#7f8c9b",
    "hot-runner": "#c9a227",
    "insert": "#5a7d8c",
    "product": "#d9a441",
    "pin": "#b9c2cc",
    "screw": "#8f9aa6",
    "cooling": "#3f9ed8",
    "slider": "#b06a3b",
    "sprue": "#a9b4bf",
}
MACHINING_CATEGORY_LABELS = {
    "plate": "模板",
    "insert": "镶件",
    "product": "产品",
    "pin": "销类件",
    "screw": "紧固件",
    "cooling": "水路件",
    "slider": "滑块",
    "sprue": "浇注件",
}
PREVIEW_MESH_SCHEMA = "planb-mold/preview-meshes/v1"
PARTS_MANIFEST_SCHEMA = "planb-mold/parts/v1"
ASSEMBLY_REPORT_SCHEMA = "planb-mold/assembly-report/v1"
DEFAULT_PREVIEW_MAX_PARTS = 60
DEFAULT_PREVIEW_MAX_TRIANGLES = 60000
MIN_PREVIEW_TRIANGLES = 10000
HLR_BUDGET_MS = 90000
INTERFERENCE_VOLUME_BUDGET_S = 30.0
INSTANCE_SAMPLE_LIMIT = 6
PREVIEW_CATEGORY_PRIORITY = {
    "plate": 0,
    "insert": 1,
    "product": 2,
    "slider": 3,
    "pin": 4,
    "sprue": 5,
    "screw": 6,
    "cooling": 7,
}


def part_count_of(plan):
    return int(finite_number((plan.get("stats") or {}).get("parts"), 0))


def solid_box_xyz(cq, x1, y1, z1, x2, y2, z2):
    left = min(x1, x2)
    right = max(x1, x2)
    bottom = min(y1, y2)
    top = max(y1, y2)
    low = min(z1, z2)
    high = max(z1, z2)
    return cq.Solid.makeBox(max(0.01, right - left), max(0.01, top - bottom), max(0.01, high - low),
                            cq.Vector(left, bottom, low))


def solid_cylinder_between(cq, point_a, point_b, radius):
    dx = finite_number(point_b[0]) - finite_number(point_a[0])
    dy = finite_number(point_b[1]) - finite_number(point_a[1])
    dz = finite_number(point_b[2]) - finite_number(point_a[2])
    length = math.sqrt(dx * dx + dy * dy + dz * dz)
    if length <= 1e-6:
        return cq.Solid.makeCylinder(max(0.01, radius), 0.01, cq.Vector(point_a[0], point_a[1], point_a[2]),
                                     cq.Vector(0, 0, 1))
    direction = cq.Vector(dx / length, dy / length, dz / length)
    return cq.Solid.makeCylinder(max(0.01, radius), length, cq.Vector(point_a[0], point_a[1], point_a[2]), direction)


def solid_cone_between(cq, point_a, point_b, radius_a, radius_b):
    dx = finite_number(point_b[0]) - finite_number(point_a[0])
    dy = finite_number(point_b[1]) - finite_number(point_a[1])
    dz = finite_number(point_b[2]) - finite_number(point_a[2])
    length = math.sqrt(dx * dx + dy * dy + dz * dz)
    if length <= 1e-6:
        return None
    direction = cq.Vector(dx / length, dy / length, dz / length)
    return cq.Solid.makeCone(max(0.01, radius_a), max(0.01, radius_b), length,
                             cq.Vector(point_a[0], point_a[1], point_a[2]), direction)


def solid_hex_prism(cq, cx, cy, z_bottom, across_radius, height):
    workplane = cq.Workplane("XY").polygon(6, across_radius * 2.0).extrude(max(0.01, height))
    shape = workplane.val()
    return shape.translate(cq.Vector(cx, cy, z_bottom))


def transform_shape(cq, shape, angle_deg=0.0, axis_dir=(0.0, 0.0, 1.0), axis_point=(0.0, 0.0, 0.0),
                    translate=(0.0, 0.0, 0.0)):
    """
    标准件先在局部坐标建模，再绕指定轴旋转并平移到计划位姿
    """
    if shape is None:
        return None
    result = shape
    try:
        if abs(angle_deg) > 1e-9:
            transform = gp_Trsf()
            transform.SetRotation(gp_Ax1(
                gp_Pnt(finite_number(axis_point[0], 0.0), finite_number(axis_point[1], 0.0),
                       finite_number(axis_point[2], 0.0)),
                gp_Dir(finite_number(axis_dir[0], 0.0), finite_number(axis_dir[1], 0.0),
                       finite_number(axis_dir[2], 1.0))), math.radians(angle_deg))
            result = cq.Shape.cast(BRepBuilderAPI_Transform(result.wrapped, transform, True).Shape())
    except Exception:
        result = shape
    try:
        if any(abs(finite_number(value, 0.0)) > 1e-9 for value in translate):
            result = result.translate(cq.Vector(finite_number(translate[0], 0.0),
                                                finite_number(translate[1], 0.0),
                                                finite_number(translate[2], 0.0)))
    except Exception:
        pass
    return result


def revolve_profile(cq, points, warnings=None, label=""):
    """
    XZ 平面闭合轮廓绕 Z 轴旋转成回转体；标准件的头/颈/法兰/内孔一次成形，避免多次布尔
    """
    if not points or len(points) < 3:
        return None
    try:
        polygon = BRepBuilderAPI_MakePolygon()
        for radius, height in points:
            polygon.Add(gp_Pnt(max(0.0, finite_number(radius, 0.0)), 0.0, finite_number(height, 0.0)))
        polygon.Close()
        face = BRepBuilderAPI_MakeFace(polygon.Wire()).Face()
        operation = BRepPrimAPI_MakeRevol(face, gp_Ax1(gp_Pnt(0.0, 0.0, 0.0), gp_Dir(0.0, 0.0, 1.0)),
                                          2.0 * math.pi)
        operation.Build()
        shape = cq.Shape.cast(operation.Shape())
        if shape is None or shape.isNull():
            raise AssemblyError("回转体为空")
        return shape
    except Exception as exc:
        if warnings is not None:
            warnings.append(label + "回转特征生成失败：" + str(exc)[:140])
        return None


def chamfered_shaft_profile(radius, z0, z1, bottom_chamfer=0.0, top_chamfer=0.0):
    """
    带端部倒角的圆柱回转轮廓（销钉/支撑柱/顶针杆）
    """
    radius = max(0.2, finite_number(radius, 1.0))
    low = finite_number(z0, 0.0)
    high = max(low + 0.2, finite_number(z1, low + 1.0))
    span = high - low
    chamfer_bottom = max(0.0, min(finite_number(bottom_chamfer, 0.0), span * 0.4, radius * 0.8))
    chamfer_top = max(0.0, min(finite_number(top_chamfer, 0.0), span * 0.4, radius * 0.8))
    points = [(0.0, low)]
    if chamfer_bottom > 0.01:
        points.append((radius - chamfer_bottom, low))
        points.append((radius, low + chamfer_bottom))
    else:
        points.append((radius, low))
    if chamfer_top > 0.01:
        points.append((radius, high - chamfer_top))
        points.append((radius - chamfer_top, high))
    else:
        points.append((radius, high))
    points.append((0.0, high))
    return points


def headed_pin_profile(head_radius, head_thickness, shaft_radius, shaft_length,
                       neck_radius=0.0, neck_length=0.0, chamfer=0.5):
    """
    带头销/顶针轮廓：局部 z=0 为头部底面，头部在上，杆向上延伸

    颈部是头下让位槽，标准导柱有；回针/顶针通常没有，neck_length=0 时跳过
    """
    head_radius = max(0.5, finite_number(head_radius, 1.0))
    head_thickness = max(1.0, finite_number(head_thickness, 5.0))
    shaft_radius = max(0.3, min(finite_number(shaft_radius, head_radius * 0.6), head_radius))
    shaft_length = max(1.0, finite_number(shaft_length, head_thickness + 10.0))
    head_chamfer = max(0.0, min(finite_number(chamfer, 0.5), head_radius * 0.3, head_thickness * 0.35))
    tip = head_thickness + shaft_length
    tip_chamfer = max(0.0, min(finite_number(chamfer, 0.5) * 1.5, shaft_radius * 0.6, shaft_length * 0.2))
    points = [(0.0, 0.0)]
    if head_chamfer > 0.01:
        points.append((head_radius - head_chamfer, 0.0))
        points.append((head_radius, head_chamfer))
    else:
        points.append((head_radius, 0.0))
    neck_r = finite_number(neck_radius, 0.0)
    neck_len = max(0.0, finite_number(neck_length, 0.0))
    if neck_len > 0.4 and 0.0 < neck_r < head_radius:
        points.append((head_radius, head_thickness - 0.2))
        points.append((head_radius - 0.2, head_thickness))
        points.append((neck_r, head_thickness))
        points.append((neck_r, head_thickness + neck_len - 0.2))
        points.append((shaft_radius, head_thickness + neck_len + 0.2))
    else:
        if shaft_radius < head_radius - 0.01:
            points.append((head_radius, head_thickness - 0.2))
            points.append((head_radius - 0.2, head_thickness))
            points.append((shaft_radius, head_thickness))
        else:
            points.append((shaft_radius, head_thickness))
    if tip_chamfer > 0.01:
        points.append((shaft_radius, tip - tip_chamfer))
        points.append((shaft_radius - tip_chamfer, tip))
    else:
        points.append((shaft_radius, tip))
    points.append((0.0, tip))
    return points


def pin_with_head_solid(cq, x, y, z_bottom, head_radius, head_thickness, shaft_radius, shaft_length,
                        neck_radius=0.0, neck_length=0.0, chamfer=0.5, warnings=None, label="",
                        seat_radius=None, seat_length=0.0):
    points = headed_pin_profile(head_radius, head_thickness, shaft_radius, shaft_length,
                                neck_radius=neck_radius, neck_length=neck_length, chamfer=chamfer)
    if seat_radius and abs(seat_radius - shaft_radius) > 1e-6:
        split = head_thickness + seat_length
        start = next((i for i, (radius, z) in enumerate(points)
                      if z >= head_thickness and abs(radius - shaft_radius) < 1e-7), None)
        if start is None or not points[start][1] < split < points[start + 1][1]:
            raise AssemblyError(label + "固定段与滑动段分界超出有效轴长")
        points[start:start + 1] = [(seat_radius, points[start][1]), (seat_radius, split), (shaft_radius, split)]
    shape = revolve_profile(cq, points, warnings, label)
    if shape is None:
        return None
    return shape.translate(cq.Vector(finite_number(x, 0.0), finite_number(y, 0.0), finite_number(z_bottom, 0.0)))


def helix_spring_solid(cq, x, y, z_bottom, outer_dia, wire_dia, installed_length, coils,
                       warnings=None, label="", seated=False):
    """
    真实螺旋弹簧：圆截面沿螺旋线扫掠（至少三圈），端部按安装高度居中

    用 BRepOffsetAPI_MakePipeShell 的 Frenet 模式，避免 cadquery sweep 对开螺旋线的畸变
    """
    outer_dia = max(4.0, finite_number(outer_dia, 25.0))
    wire_dia = max(0.8, min(finite_number(wire_dia, 4.0), outer_dia * 0.5))
    installed_length = max(wire_dia * 4.0, finite_number(installed_length, 60.0))
    coil_count = int(clamp_number(finite_number(coils, 8), 3, 12))
    major_radius = max(wire_dia * 0.9, (outer_dia - wire_dia) / 2.0)
    helix_length = max(wire_dia * 5.0, installed_length - 2.0 * wire_dia)
    if seated:
        # 线圈端部的轴向投影取决于升角，按两座面之间的净高反算中心线跨度。
        helix_length = installed_length - wire_dia
        for _ in range(4):
            tangent = helix_length / (coil_count * 2 * math.pi * major_radius)
            helix_length = installed_length - wire_dia / math.sqrt(1 + tangent * tangent)
        if helix_length / coil_count <= wire_dia:
            raise AssemblyError("弹簧安装长度不足，线圈将发生干涉，请重新选型")
    pitch = helix_length / coil_count
    try:
        helix = cq.Wire.makeHelix(pitch, helix_length, major_radius)
        tangent = cq.Vector(0.0, 2.0 * math.pi * major_radius, pitch).normalized()
        section = gp_Circ(gp_Ax2(gp_Pnt(major_radius, 0.0, 0.0), gp_Dir(tangent.x, tangent.y, tangent.z)),
                          wire_dia / 2.0)
        section_wire = BRepBuilderAPI_MakeWire(BRepBuilderAPI_MakeEdge(section).Edge()).Wire()
        pipe = BRepOffsetAPI_MakePipeShell(helix.wrapped)
        pipe.SetMode(True)
        pipe.Add(section_wire, False, False)
        pipe.Build()
        pipe.MakeSolid()
        shape = cq.Shape.cast(pipe.Shape())
        if shape is None or shape.isNull():
            raise AssemblyError("弹簧扫掠结果为空")
        bbox = shape.BoundingBox()
        span = bbox.zmax - bbox.zmin
        if seated:
            # 复杂壳的复位弹簧必须以真实线圈端面落在两块座面上，不能用包围盒居中造成两端悬空
            offset = finite_number(z_bottom, 0.0) - bbox.zmin
            seated_top = offset + bbox.zmax
            expected_top = finite_number(z_bottom, 0.0) + installed_length
            if abs(seated_top - expected_top) > 0.01:
                raise AssemblyError("复位弹簧实体端面未贴合座面，请重新选型")
        else:
            offset = finite_number(z_bottom, 0.0) + (installed_length - span) / 2.0 - bbox.zmin
        return shape.translate(cq.Vector(finite_number(x, 0.0), finite_number(y, 0.0), offset))
    except Exception as exc:
        if warnings is not None:
            warnings.append(label + "螺旋弹簧扫掠失败：" + str(exc)[:140])
        return None


def threaded_screw_profile(head_radius, head_thickness, thread_radius, total_length,
                           thread_length, pitch, tip_chamfer=0.6):
    """
    内六角螺钉轮廓：局部 z=0 头顶面，头部向下，杆到 -total_length；螺纹段用锯齿环简化
    """
    head_radius = max(1.0, finite_number(head_radius, 8.0))
    head_thickness = max(1.0, finite_number(head_thickness, 5.0))
    thread_radius = max(0.5, min(finite_number(thread_radius, head_radius * 0.65), head_radius))
    total_length = max(head_thickness + 2.0, finite_number(total_length, head_thickness + 20.0))
    pitch = max(0.5, finite_number(pitch, 1.5))
    ridge = max(0.1, min(0.45, pitch * 0.22))
    tip_chamfer = max(0.1, min(finite_number(tip_chamfer, 0.6), thread_radius * 0.6))
    head_chamfer = max(0.2, min(1.2, head_radius * 0.07, head_thickness * 0.3))
    shaft_bottom = -total_length
    thread_top = min(-head_thickness - 1.0, shaft_bottom + max(finite_number(thread_length, 15.0), pitch * 2.5))
    thread_top = max(thread_top, shaft_bottom + tip_chamfer + pitch)
    points = [(0.0, 0.0), (head_radius - head_chamfer, 0.0), (head_radius, -head_chamfer),
              (head_radius, -head_thickness + 0.2), (head_radius - 0.2, -head_thickness),
              (thread_radius, -head_thickness),
              (thread_radius, thread_top)]
    steps = min(5, max(3, int(round(abs(thread_top - shaft_bottom - tip_chamfer) / pitch))))
    for index in range(steps):
        z0 = thread_top - index * (thread_top - shaft_bottom - tip_chamfer) / steps
        z1 = thread_top - (index + 1) * (thread_top - shaft_bottom - tip_chamfer) / steps
        points.append((thread_radius, z0))
        points.append((thread_radius - ridge, (z0 + z1) / 2.0))
        points.append((thread_radius, z1))
    points.append((thread_radius - tip_chamfer, shaft_bottom))
    points.append((0.0, shaft_bottom))
    return points


def threaded_fitting_profile(thread_radius, thread_depth, body_radius, total_length, pitch):
    """
    水嘴轮廓：局部 z=0 为模板侧面，螺纹段伸入模板（-depth..0），本体在模架外侧（0..总长）
    """
    thread_radius = max(1.0, finite_number(thread_radius, 6.5))
    thread_depth = max(2.0, finite_number(thread_depth, 12.0))
    body_radius = max(2.0, finite_number(body_radius, thread_radius + 3.0))
    total_length = max(4.0, finite_number(total_length, 16.0))
    pitch = max(0.6, finite_number(pitch, 1.8))
    ridge = max(0.1, min(0.4, pitch * 0.2))
    steps = min(4, max(3, int(round(thread_depth / pitch))))
    points = [(0.0, -thread_depth), (thread_radius - 0.5, -thread_depth),
              (thread_radius, -thread_depth + 0.5)]
    for index in range(steps):
        z0 = -thread_depth + 0.5 + index * (thread_depth - 0.5) / steps
        z1 = -thread_depth + 0.5 + (index + 1) * (thread_depth - 0.5) / steps
        points.append((thread_radius, z0))
        points.append((thread_radius - ridge, (z0 + z1) / 2.0))
        points.append((thread_radius, z1))
    points.append((thread_radius, 0.0))
    points.append((body_radius, 0.3))
    points.append((body_radius, total_length - 1.6))
    points.append((body_radius - 1.2, total_length))
    points.append((0.0, total_length))
    return points


def threaded_plug_profile(thread_radius, length, pitch, socket_depth):
    """
    内六角堵头轮廓：局部 z=0 为外端面，锥管螺纹向内；六角孔由装配侧切除
    """
    thread_radius = max(1.0, finite_number(thread_radius, 6.5))
    length = max(4.0, finite_number(length, 10.0))
    pitch = max(0.6, finite_number(pitch, 1.4))
    ridge = max(0.08, min(0.3, pitch * 0.2))
    steps = min(4, max(3, int(round(length / pitch))))
    points = [(0.0, 0.0), (thread_radius - 0.4, 0.0), (thread_radius, -0.4)]
    for index in range(steps):
        z0 = -0.4 - index * (length - 0.8) / steps
        z1 = -0.4 - (index + 1) * (length - 0.8) / steps
        points.append((thread_radius, z0))
        points.append((thread_radius - ridge, (z0 + z1) / 2.0))
        points.append((thread_radius, z1))
    points.append((thread_radius - 0.4, -length))
    points.append((0.0, -length))
    return points


def rotate_solid(cq, shape, angle_deg, origin=(0.0, 0.0, 0.0)):
    if abs(angle_deg) <= 1e-6 or shape is None:
        return shape
    try:
        transform = gp_Trsf()
        transform.SetRotation(gp_Ax1(gp_Pnt(origin[0], origin[1], origin[2]), gp_Dir(0, 0, 1)),
                              math.radians(angle_deg))
        rotated = BRepBuilderAPI_Transform(shape.wrapped, transform, True).Shape()
        return cq.Shape.cast(rotated)
    except Exception:
        return shape


def valid_body(shape):
    return (shape is not None and not shape.isNull() and bool(shape.Solids())
            and shape_volume(shape) > 1e-8 and shape.isValid())


def cut_solids(base, tools, warnings, label):
    usable = [tool for tool in tools if tool is not None]
    if not usable:
        return base
    try:
        result = base.cut(*usable)
        if valid_body(result):
            return result
        warnings.append(label + " 合并切除后实体无效，改为逐个切除")
    except Exception as exc:
        warnings.append(label + " 合并切除失败，改为逐个切除")
    current = base
    for index, tool in enumerate(usable):
        try:
            attempted = current.cut(tool)
            if valid_body(attempted):
                current = attempted
            else:
                warnings.append(label + " 第 " + str(index + 1) + " 个特征切除无效，需复核")
        except Exception as exc:
            warnings.append(label + " 第 " + str(index + 1) + " 个特征切除失败：" + str(exc)[:120])
    return current


def fuse_solids(cq, shapes, warnings, label):
    usable = [shape for shape in shapes if shape is not None]
    if not usable:
        return None
    if len(usable) == 1:
        return usable[0]
    try:
        result = usable[0].fuse(*usable[1:])
        if result is not None and not result.isNull():
            return result
    except Exception as exc:
        warnings.append(label + " 合并实体失败，改为逐个融合：" + str(exc)[:140])
    current = usable[0]
    for shape in usable[1:]:
        try:
            fused = current.fuse(shape)
            if fused is not None and not fused.isNull():
                current = fused
        except Exception as exc:
            warnings.append(label + " 融合失败：" + str(exc)[:120])
    return current


def shape_volume(shape):
    try:
        props = GProp_GProps()
        BRepGProp.VolumeProperties_s(shape.wrapped, props)
        return abs(finite_number(props.Mass(), 0.0))
    except Exception:
        return 0.0


def shape_bbox(shape):
    try:
        box = Bnd_Box()
        BRepBndLib.Add_s(shape.wrapped, box)
        xmin, ymin, zmin, xmax, ymax, zmax = box.Get()
        return {
            "xMin": xmin, "yMin": ymin, "zMin": zmin,
            "xMax": xmax, "yMax": ymax, "zMax": zmax,
            "xMm": xmax - xmin, "yMm": ymax - ymin, "zMm": zmax - zmin,
        }
    except Exception:
        return {"xMin": 0.0, "yMin": 0.0, "zMin": 0.0, "xMax": 0.0, "yMax": 0.0, "zMax": 0.0,
                "xMm": 0.0, "yMm": 0.0, "zMm": 0.0}


def component_part(part_id, name, category, color, shape, standard=False, explode=None, opacity=1.0):
    role = infer_part_role(part_id, name, category)
    return {
        "id": part_id,
        "name": name,
        "category": category,
        "role": role,
        "color": color,
        "shape": shape,
        "standard": bool(standard),
        "visible": True,
        "opacity": round_number(opacity, 2),
        "explode": tidy_explode(explode, category, role),
    }



STANDARD_GEOMETRY_KEYS = {
    "guidePins": ("diaMm", "shaftLengthMm", "headDiaMm", "headThicknessMm", "neckDiaMm", "neckLengthMm", "chamferMm"),
    "guideBushings": ("boreDiaMm", "outerDiaMm", "lengthMm", "headDiaMm", "headThicknessMm", "chamferMm", "pressFitLengthMm"),
    "returnPins": ("diaMm", "lengthMm", "headDiaMm", "headThicknessMm"),
    "ejectorPins": ("diaMm", "lengthMm", "headDiaMm", "headThicknessMm", "tipChamferMm"),
    "screws": ("threadDiaMm", "lengthMm", "headDiaMm", "headDepthMm", "threadDepthMm", "threadLengthMm", "pitchMm"),
    "springs": ("outerDiaMm", "wireDiaMm", "freeLengthMm", "compressedLengthMm", "installedLengthMm", "solidLengthMm", "rateNPerMm", "coils", "compressionRatio"),
    "dowelPins": ("diaMm", "lengthMm", "chamferMm", "supportEmbedMm", "coreEmbedMm"),
    "supportPillars": ("diaMm", "lengthMm", "seatDiaMm", "seatDepthMm"),
    "waterFittings": ("threadDiaMm", "bodyDiaMm", "lengthMm", "hexMm"),
    "eyeBolts": ("threadMm", "threadDepthMm", "ringOuterDiaMm", "ringThicknessMm", "shankLengthMm"),
}


def standard_item_spec(key, item):
    """
    由加工计划公称尺寸生成装配件 spec 文本，字段缺失时返回空串而不是猜测
    """
    def num(name):
        value = item.get(name)
        try:
            return round(float(value), 1)
        except (TypeError, ValueError):
            return None

    if key == "guidePins":
        dia, shaft, head = num("diaMm"), num("shaftLengthMm"), num("headDiaMm")
        return ("Φ" + str(dia) + "×" + str(shaft) + " 头 Φ" + str(head)) if dia and shaft else ""
    if key == "guideBushings":
        outer, length, head = num("outerDiaMm"), num("lengthMm"), num("headDiaMm")
        return ("Φ" + str(outer) + "×" + str(length) + " 法兰 Φ" + str(head)) if outer and length else ""
    if key in ("returnPins", "ejectorPins", "dowelPins", "supportPillars"):
        dia = num("diaMm")
        length = item.get("lengthMm") if key == "ejectorPins" else num("lengthMm")
        return ("Φ" + str(dia) + "×" + str(length)) if dia and length else ""
    if key == "screws":
        return str(item.get("spec") or "")
    if key == "springs":
        outer, free = num("outerDiaMm"), num("freeLengthMm")
        return ("Φ" + str(outer) + "×" + str(free)) if outer and free else ""
    if key == "waterFittings":
        return str(item.get("spec") or "")
    if key == "eyeBolts":
        thread = num("threadMm")
        return ("M" + str(int(thread))) if thread else ""
    return ""


def mechanism_meta(plan, design):
    """
    机构装配按类型分别编号，原设计编号按倒扣排序，按加工计划索引关联两者
    """
    rows = {row["geometry"]["componentType"]: row for row in design.get("standardParts") or []
            if isinstance(row, dict) and (row.get("geometry") or {}).get("componentType")}
    result = {}

    def register(key, code, kind, item, spec="", fit=""):
        if not item:
            return
        row = rows.get(kind, {})
        geometry = {name: item[name] for name in ("xMm", "yMm", "zMm", "thicknessMm", "lengthMm", "totalLengthMm",
                    "diaMm", "threadDiaMm", "angleDeg", "headDiaMm", "headThicknessMm", "sliderBoreDiaMm")
                    if name in item and (name not in ("xMm", "yMm", "zMm") or not spec)}
        if not spec:
            x, y = sorted((item["xMm"], item["yMm"]), reverse=True)
            dims = (x, item["zMm"], y) if "thicknessMm" in item else (x, y, item["zMm"])
            spec = "×".join(f"{value:g}" for value in dims) + " mm"
        result[key] = {
            "code": code, "spec": spec, "fit": fit, "geometry": geometry,
            "standardCode": item.get("standard") or row.get("standard", ""),
            "material": row.get("material", ""), "hardness": row.get("hardnessHRC", ""),
            "category": "机构件", "dataQuality": "reference",
            "source": item.get("source") or row.get("source") or STANDARD_REFERENCE_NOTE,
        }

    for index, slider in enumerate(plan.get("sliders") or [], 1):
        key, code = f"slider-{index}", slider["id"]
        register(key, code, "slider", slider["bodySize"])
        pin = slider["anglePin"]
        register(key + "-angle-pin", code + "-angle-pin", "angle-pin", pin,
                 f"Φ{pin['diaMm']:g}，杆长 {pin['lengthMm']} mm，总长 {pin['totalLengthMm']} mm，{pin['angleDeg']:g}°",
                 f"配滑块斜孔 Φ{pin['sliderBoreDiaMm']} mm")
        for number, wear in enumerate(slider["wearPlates"], 1):
            register(f"{key}-wear-{number}", f"{code}-wear-{number}", "wear-plate", wear)
        register(key + "-seat", code + "-seat", "slide-seat", slider.get("seat"))
        register(key + "-stop", code + "-stop", "stop-block", slider.get("stopBlock"))
        core = slider.get("insert") or {}
        if core.get("modeled", True) and core.get("diaMm"):
            diameter = " / ".join(f"Φ{s['diaMm']:g}" for s in core.get("segments", [])) or f"Φ{core['diaMm']}"
            register(key + "-insert", core["insertId"], "side-core", core,
                     f"{diameter}×{core['lengthMm']} mm")
        for number, screw in enumerate(slider.get("screws") or [], 1):
            register(f"{key}-screw-{number}", screw["id"], "slider-screw", screw,
                     f"M{screw['threadDiaMm']:g}×15 mm")
    for index, lifter in enumerate(plan.get("lifters") or [], 1):
        key, code = f"lifter-{index}", lifter["id"]
        pin = lifter["lifterPin"]
        register(key + "-rod", code + "-rod", "lifter-rod", pin,
                 f"Φ{pin['diaMm']:g}，沿轴总长 {pin['lengthMm']} mm")
        register(key + "-wear", code + "-wear", "lifter-wear-plate", lifter.get("wearPlate"))
    return result


def component_standard_meta(plan, design, component_id):
    """
    从加工计划与 BOM 反查装配件标准件元数据；只回填已有公称尺寸，不编造材料/硬度
    """
    rows = []
    for key in STANDARD_GEOMETRY_KEYS:
        for item in plan.get(key) or []:
            if not isinstance(item, dict):
                continue
            rows.append((key, str(item.get("id") or ""), item))
    for key, label in (("locatingRing", "定位圈"), ("sprueBushing", "浇口套")):
        item = plan.get(key)
        if isinstance(item, dict):
            rows.append((key, key, item))
    for circuit in (plan.get("cooling") or {}).get("circuits", []):
        for hole in circuit.get("plugHoles", []):
            rows.append(("waterPlugs", str(circuit.get("id")) + "-plug", hole))
    hot_runner = plan.get("hotRunner") if isinstance(plan.get("hotRunner"), dict) else {}
    for manifold in hot_runner.get("manifolds", []) if isinstance(hot_runner, dict) else []:
        rows.append(("hotRunner", str(manifold.get("id") or ""), manifold))
        for nozzle in manifold.get("nozzles", []):
            rows.append(("hotRunner", str(nozzle.get("id") or ""), nozzle))
    for bushing in hot_runner.get("sprueBushings", []) if isinstance(hot_runner, dict) else []:
        rows.append(("hotRunner", str(bushing.get("id") or ""), bushing))
    for item in plan.get("sliders") or []:
        rows.append(("sliders", str(item.get("id") or ""), item))
    for item in plan.get("lifters") or []:
        rows.append(("lifters", str(item.get("id") or ""), item))
    component = str(component_id or "")
    match = None
    for key, item_id, item in rows:
        token = sanitize_part_id(item_id)
        if token and token.lower() in component.lower():
            match = (key, item)
            break
    prefix_map = {
        "guide-pin-": "guidePins", "guide-bushing-": "guideBushings", "return-pin-": "returnPins",
        "ejector-pin-": "ejectorPins", "screw-": "screws", "spring-": "springs",
        "dowel-pin-": "dowelPins", "support-pillar-": "supportPillars",
        "water-fitting-": "waterFittings", "eye-bolt-": "eyeBolts",
    }
    if match is None:
        for prefix, key in prefix_map.items():
            if component.startswith(prefix):
                try:
                    index = int(component[len(prefix):]) - 1
                except ValueError:
                    index = -1
                items = plan.get(key) or []
                if 0 <= index < len(items) and isinstance(items[index], dict):
                    match = (key, items[index])
                break
    if match is None and component == "locating-ring":
        match = ("locatingRing", plan.get("locatingRing") or {})
    if match is None and component == "sprue-bushing":
        match = ("sprueBushing", plan.get("sprueBushing") or {})
    if match is None:
        return None
    key, item = match
    geometry = {}
    for name in STANDARD_GEOMETRY_KEYS.get(key, ()):
        if item.get(name) is not None:
            geometry[name] = item.get(name)
    name_text = str(item.get("name") or "")
    bom_row = None
    for row in design.get("standardParts") or []:
        if not isinstance(row, dict):
            continue
        row_name = str(row.get("name") or "")
        row_spec = str(row.get("spec") or "")
        if row_name == name_text or (name_text and name_text in row_name) or (row_spec and row_spec == standard_item_spec(key, item)):
            bom_row = row
            break
    if bom_row is None:
        keyword = {"guidePins": "导柱", "guideBushings": "导套", "returnPins": "回针", "ejectorPins": "顶针",
                   "screws": "螺钉", "springs": "弹簧", "dowelPins": "销", "supportPillars": "支撑柱",
                   "waterFittings": "水嘴", "waterPlugs": "堵头", "eyeBolts": "吊环", "locatingRing": "定位圈",
                   "sprueBushing": "浇口套"}.get(key, "")
        if keyword:
            for row in design.get("standardParts") or []:
                if isinstance(row, dict) and keyword in str(row.get("name") or ""):
                    bom_row = row
                    break
    fit = str(item.get("fit") or item.get("pressFit") or item.get("tolerance") or (bom_row or {}).get("fit") or "")
    return {
        "code": str(item.get("id") or key),
        "spec": standard_item_spec(key, item) or str((bom_row or {}).get("spec") or ""),
        "standardCode": str(item.get("standard") or (bom_row or {}).get("standard") or ""),
        "material": str((bom_row or {}).get("material") or ""),
        "hardness": str((bom_row or {}).get("hardnessHRC") or ""),
        "fit": fit,
        "dataQuality": str(item.get("dataQuality") or (bom_row or {}).get("dataQuality") or "reference"),
        "geometry": geometry,
        "source": str(item.get("source") or (bom_row or {}).get("source") or ""),
        "category": str((bom_row or {}).get("category") or ""),
    }


def enrich_standard_components(components, plan, design):
    """
    给 standard=True 的装配件回填 code/spec/标准号/材料/硬度/配合/数据质量/几何参数
    """
    enriched = 0
    mechanisms = mechanism_meta(plan, design)
    for component in components:
        if not component.get("standard"):
            continue
        meta = mechanisms.get(component["id"]) or component_standard_meta(plan, design, component["id"])
        if not meta:
            continue
        component["code"] = meta["code"]
        component["spec"] = meta["spec"]
        component["standardCode"] = meta["standardCode"]
        component["material"] = meta["material"]
        component["hardness"] = meta["hardness"]
        component["fit"] = meta["fit"]
        component["dataQuality"] = meta["dataQuality"]
        component["geometry"] = meta["geometry"]
        component["source"] = meta["source"]
        component["standardCategory"] = meta["category"]
        enriched += 1
    return enriched


def plate_component_explode(plate, layout):
    return {
        "xMm": 0.0,
        "yMm": 0.0,
        "zMm": round_number(((plate["zBottomMm"] + plate["zTopMm"]) / 2.0 - layout["partingZ"]) * 0.45, 2),
    }


def layout_plate_by_role(layout, role, contains=None):
    for plate in layout["plates"]:
        if plate["role"] != role:
            continue
        if contains is not None and contains not in plate["id"]:
            continue
        return plate
    return None


def layout_plate_by_id(layout, plate_id):
    for plate in layout["plates"]:
        if plate["id"] == plate_id:
            return plate
    return None


def top_clamp_plate(layout):
    target = None
    for plate in layout["plates"]:
        if plate["role"] != "clamp":
            continue
        if target is None or plate["zTopMm"] > target["zTopMm"]:
            target = plate
    return target


def bottom_clamp_plate(layout):
    target = None
    for plate in layout["plates"]:
        if plate["role"] != "clamp":
            continue
        if target is None or plate["zBottomMm"] < target["zBottomMm"]:
            target = plate
    return target


def collect_plate_cuts(cq, plan, layout, integral_product_cuts, warnings):
    plates = {plate["id"]: plate for plate in layout["plates"]}
    tools = {plate_id: [] for plate_id in plates}
    half_width = layout["widthMm"] / 2.0
    support = layout_plate_by_role(layout, "support")
    core_plate = layout_plate_by_role(layout, "core")
    top_clamp = top_clamp_plate(layout)

    def add(plate_id, tool):
        if plate_id in tools and tool is not None:
            tools[plate_id].append(tool)

    for insert in plan.get("inserts", []):
        pocket = insert["pocket"]
        plate = plates.get(pocket["plateId"])
        if plate is None:
            continue
        flange = pocket["flange"]
        body = pocket["body"]
        if insert["kind"] == "cavity":
            opening = plate["zBottomMm"]
            add(plate["id"], solid_box_xyz(cq, -flange["xMm"] / 2.0, -flange["yMm"] / 2.0, opening - 0.5,
                                           flange["xMm"] / 2.0, flange["yMm"] / 2.0, opening + flange["zMm"]))
            add(plate["id"], solid_box_xyz(cq, -body["xMm"] / 2.0, -body["yMm"] / 2.0, opening + flange["zMm"],
                                           body["xMm"] / 2.0, body["yMm"] / 2.0,
                                           opening + flange["zMm"] + body["zMm"]))
        else:
            opening = plate["zTopMm"]
            add(plate["id"], solid_box_xyz(cq, -flange["xMm"] / 2.0, -flange["yMm"] / 2.0,
                                           opening - flange["zMm"], flange["xMm"] / 2.0, flange["yMm"] / 2.0,
                                           opening + 0.5))
            add(plate["id"], solid_box_xyz(cq, -body["xMm"] / 2.0, -body["yMm"] / 2.0,
                                           opening - flange["zMm"] - body["zMm"], body["xMm"] / 2.0,
                                           body["yMm"] / 2.0, opening - flange["zMm"]))
    for pin in plan.get("guidePins", []):
        for fit in pin.get("plates", []):
            plate = plates.get(fit["plateId"])
            if plate is None:
                continue
            if fit["fit"] == "bushing":
                continue
            if fit["fit"] == "press":
                radius = finite_number(pin["diaMm"]) / 2.0
            else:
                radius = (finite_number(pin["diaMm"]) + HOLE_CLEARANCE_MM) / 2.0
            add(plate["id"], solid_cylinder_between(cq, (pin["xMm"], pin["yMm"], plate["zBottomMm"] - 1.0),
                                                    (pin["xMm"], pin["yMm"], plate["zTopMm"] + 1.0), radius))
        if support is not None and core_plate is not None:
            head_top = core_plate["zBottomMm"]
            head_bottom = head_top - finite_number(pin.get("headThicknessMm"), 10.0)
            add(support["id"], solid_cylinder_between(cq, (pin["xMm"], pin["yMm"], head_bottom - 1.0),
                                                      (pin["xMm"], pin["yMm"], head_top + 0.5),
                                                      (finite_number(pin["headDiaMm"]) + HOLE_CLEARANCE_MM) / 2.0))
    for bushing in plan.get("guideBushings", []):
        plate = plates.get(bushing["plateId"])
        if plate is None:
            continue
        body_length = max(1.0, plate["thicknessMm"] - finite_number(bushing["headThicknessMm"], 8.0))
        add(plate["id"], solid_cylinder_between(cq, (bushing["xMm"], bushing["yMm"], plate["zBottomMm"] - 1.0),
                                                (bushing["xMm"], bushing["yMm"],
                                                 plate["zBottomMm"] + body_length),
                                                finite_number(bushing["outerDiaMm"]) / 2.0))
        add(plate["id"], solid_cylinder_between(cq, (bushing["xMm"], bushing["yMm"],
                                                     plate["zBottomMm"] + body_length),
                                                (bushing["xMm"], bushing["yMm"], plate["zTopMm"] + 1.0),
                                                (finite_number(bushing["headDiaMm"]) + HOLE_CLEARANCE_MM) / 2.0))
    # 方铁采用整体开窗，顶出板上方须给弹簧和斜顶杆留出运动空间。
    for spacer in layout["plates"]:
        if spacer.get("role") == "spacer" and spacer.get("windowMm"):
            window = spacer["windowMm"]
            front = spacer.get("frontOpeningMm", 0)
            start = -window["yMm"] / 2 - (front + 1 if front else 0)
            add(spacer["id"], solid_box_xyz(cq, -window["xMm"] / 2, start,
                                            spacer["zBottomMm"] - 1, window["xMm"] / 2,
                                            window["yMm"] / 2, spacer["zTopMm"] + 1))
    for pin in plan.get("returnPins", []):
        for plate_id in pin.get("plateIds", []):
            plate = plates.get(plate_id)
            if plate is None:
                continue
            add(plate_id, solid_cylinder_between(cq, (pin["xMm"], pin["yMm"], plate["zBottomMm"] - 1.0),
                                                 (pin["xMm"], pin["yMm"], plate["zTopMm"] + 1.0),
                                                 (finite_number(pin["diaMm"]) + HOLE_CLEARANCE_MM) / 2.0))
        head_plate = plates.get(pin.get("headPlateId") or "")
        if head_plate is not None:
            head_thickness = finite_number(pin.get("headThicknessMm"), 6.0)
            add(head_plate["id"], solid_cylinder_between(
                cq, (pin["xMm"], pin["yMm"], head_plate["zBottomMm"] - 0.5),
                (pin["xMm"], pin["yMm"], head_plate["zBottomMm"] + head_thickness),
                (finite_number(pin.get("headDiaMm"), 18.0) + HOLE_CLEARANCE_MM) / 2.0))
    for pin in plan.get("ejectorPins", []):
        head_thickness = finite_number(pin.get("headThicknessMm"), 4.0)
        head_plate = None
        for fit in pin.get("plateIds", []):
            if fit.get("fit") == "head-pocket":
                head_plate = plates.get(fit["plateId"])
        if head_plate is None:
            continue
        head_bottom = head_plate["zBottomMm"]
        pin_top = head_bottom + finite_number(pin["lengthMm"], 0.0)
        if integral_product_cuts and plan.get("rimParting") and pin_top > 0:
            core = layout_plate_by_role(layout, "core")
            add(core["id"], solid_cylinder_between(cq, (pin["xMm"], pin["yMm"], -0.5),
                                                   (pin["xMm"], pin["yMm"], pin_top + 0.5),
                                                   (finite_number(pin["diaMm"]) + HOLE_CLEARANCE_MM) / 2.0))
        for fit in pin.get("plateIds", []):
            plate = plates.get(fit["plateId"])
            if plate is None:
                continue
            if fit.get("fit") == "head-pocket":
                add(plate["id"], solid_cylinder_between(cq, (pin["xMm"], pin["yMm"], head_bottom - 1.0),
                                                        (pin["xMm"], pin["yMm"], head_bottom + head_thickness),
                                                        (finite_number(pin["headDiaMm"]) + HOLE_CLEARANCE_MM) / 2.0))
                add(plate["id"], solid_cylinder_between(cq, (pin["xMm"], pin["yMm"], head_bottom + head_thickness),
                                                        (pin["xMm"], pin["yMm"], min(plate["zTopMm"], pin_top)),
                                                        (finite_number(pin["diaMm"]) + HOLE_CLEARANCE_MM) / 2.0))
            else:
                add(plate["id"], solid_cylinder_between(cq, (pin["xMm"], pin["yMm"], plate["zBottomMm"] - 1.0),
                                                        (pin["xMm"], pin["yMm"], min(plate["zTopMm"], pin_top)),
                                                        (finite_number(pin["diaMm"]) + HOLE_CLEARANCE_MM) / 2.0))
    for hole in plan.get("koHoles", []):
        plate = plates.get(hole["plateId"])
        if plate is None:
            continue
        add(plate["id"], solid_cylinder_between(cq, (hole["xMm"], hole["yMm"], plate["zBottomMm"] - 1.0),
                                                (hole["xMm"], hole["yMm"], plate["zTopMm"] + 1.0),
                                                finite_number(hole["diaMm"]) / 2.0))
    for screw in plan.get("screws", []):
        from_plate = plates.get(screw["fromPlateId"])
        to_plate = plates.get(screw["toPlateId"])
        if from_plate is None or to_plate is None:
            continue
        downward = (to_plate["zBottomMm"] + to_plate["zTopMm"]) < (from_plate["zBottomMm"] + from_plate["zTopMm"])
        head_depth = finite_number(screw["headDepthMm"], 10.0)
        thread_depth = max(3.0, finite_number(screw["lengthMm"], 0.0) - from_plate["thicknessMm"])
        thread_radius = (finite_number(screw["threadDiaMm"]) + THREAD_HOLE_CLEARANCE_MM) / 2.0
        clearance_radius = (finite_number(screw["threadDiaMm"]) + HOLE_CLEARANCE_MM) / 2.0
        head_radius = (finite_number(screw["headDiaMm"]) + HOLE_CLEARANCE_MM) / 2.0
        if downward:
            face = from_plate["zTopMm"]
            add(from_plate["id"], solid_cylinder_between(cq, (screw["xMm"], screw["yMm"], face + 0.5),
                                                         (screw["xMm"], screw["yMm"], face - head_depth),
                                                         head_radius))
            add(from_plate["id"], solid_cylinder_between(cq, (screw["xMm"], screw["yMm"], face - head_depth),
                                                         (screw["xMm"], screw["yMm"], from_plate["zBottomMm"] - 0.5),
                                                         clearance_radius))
            add(to_plate["id"], solid_cylinder_between(cq, (screw["xMm"], screw["yMm"], to_plate["zTopMm"] + 0.5),
                                                       (screw["xMm"], screw["yMm"], to_plate["zTopMm"] - thread_depth),
                                                       thread_radius))
        else:
            face = from_plate["zBottomMm"]
            add(from_plate["id"], solid_cylinder_between(cq, (screw["xMm"], screw["yMm"], face - 0.5),
                                                         (screw["xMm"], screw["yMm"], face + head_depth),
                                                         head_radius))
            add(from_plate["id"], solid_cylinder_between(cq, (screw["xMm"], screw["yMm"], face + head_depth),
                                                         (screw["xMm"], screw["yMm"], from_plate["zTopMm"] + 0.5),
                                                         clearance_radius))
            add(to_plate["id"], solid_cylinder_between(cq, (screw["xMm"], screw["yMm"], to_plate["zBottomMm"] - 0.5),
                                                       (screw["xMm"], screw["yMm"], to_plate["zBottomMm"] + thread_depth),
                                                       thread_radius))
    for circuit in (plan.get("cooling") or {}).get("circuits", []):
        plate_ids = circuit.get("plateIds") or []
        radius = finite_number(circuit.get("diaMm"), 8.0) / 2.0
        for bore in circuit.get("bores", []):
            add(plate_ids[0] if plate_ids else "", solid_cylinder_between(
                cq,
                (bore["x1Mm"], bore["y1Mm"], bore["z1Mm"]),
                (bore["x2Mm"], bore["y2Mm"], bore["z2Mm"]),
                radius))
        ends = list(circuit.get("plugHoles", []))
        if circuit.get("inlet"):
            ends.append(circuit["inlet"])
        if circuit.get("outlet"):
            ends.append(circuit["outlet"])
        for end in ends:
            add(end["plateId"], cooling_end_counterbore(cq, layout, end))
    sprue = plan.get("sprue") or {}
    sprue_bushing = plan.get("sprueBushing") or {}
    top_z = finite_number(sprue.get("topZmm"), 0.0)
    bushing_radius = finite_number(sprue_bushing.get("mountDiaMm"),
                                   finite_number(sprue_bushing.get("outerDiaMm"), 24.0) + HOLE_CLEARANCE_MM) / 2.0
    sprue_small_radius = finite_number(sprue.get("smallRadiusMm"), 2.0)
    sprue_big_radius = max(sprue_small_radius + 0.5, finite_number(sprue.get("bigRadiusMm"), 4.0))

    def sprue_radius_at(z_value):
        """
        主流道锥孔按分型面到面板顶面线性插值，避免逐板重建锥度产生台阶
        """
        ratio = clamp_number((finite_number(z_value, 0.0) - 0.0) / max(0.01, top_z), 0.0, 1.0)
        return sprue_big_radius - (sprue_big_radius - sprue_small_radius) * ratio

    product_upper = finite_number((plan.get("product") or {}).get("upperHeightMm"), 0.0)
    sprue_start_z = max(-0.01, product_upper - 0.2)
    hot_runner_mode = bool((plan.get("hotRunner") or {}).get("enabled"))
    if not hot_runner_mode:
        for plate in layout["plates"]:
            if plate["zBottomMm"] >= -0.01 and plate["zTopMm"] <= top_z + 0.01:
                cut_low = max(plate["zBottomMm"], sprue_start_z)
                if cut_low >= plate["zTopMm"] - 0.01:
                    continue
                add(plate["id"], solid_cylinder_between(cq, (0.0, 0.0, cut_low - 0.5),
                                                        (0.0, 0.0, plate["zTopMm"] + 0.5), bushing_radius))
                cone = solid_cone_between(cq, (0.0, 0.0, cut_low - 0.5),
                                          (0.0, 0.0, plate["zTopMm"] + 0.5),
                                          sprue_radius_at(cut_low), sprue_radius_at(plate["zTopMm"]))
                add(plate["id"], cone)
        flange_thickness = finite_number(sprue_bushing.get("flangeThicknessMm"), 10.0)
        flange_radius = finite_number(sprue_bushing.get("flangeSeatDiaMm"),
                                      finite_number(sprue_bushing.get("flangeDiaMm"), 45.0) + HOLE_CLEARANCE_MM) / 2.0
        if top_clamp is not None:
            add(top_clamp["id"], solid_cylinder_between(cq, (0.0, 0.0, top_z - flange_thickness),
                                                        (0.0, 0.0, top_z + 0.5), flange_radius))
    else:
        # 热流道方案没有冷流道主流道，只保留定位圈沉台，避免把 A 板/镶件中心切出 24 mm 空腔
        warnings.append("热流道方案：不切冷流道主流道孔，仅保留定位圈沉台与热喷嘴孔")
    ring = plan.get("locatingRing") or {}
    seat_depth = finite_number(sprue.get("seatDepthMm"), 5.0)
    ring_radius = finite_number(ring.get("seatDiaMm"),
                                finite_number(ring.get("outerDiaMm"), 100.0) + HOLE_CLEARANCE_MM) / 2.0
    if top_clamp is not None and ring:
        add(top_clamp["id"], solid_cylinder_between(cq, (0.0, 0.0, top_z - seat_depth),
                                                    (0.0, 0.0, top_z + 0.5), ring_radius))
    for bolt in plan.get("eyeBolts", []):
        plate = plates.get(bolt["plateId"])
        if plate is None:
            continue
        depth = clamp_number(finite_number(bolt.get("threadMm"), 16.0) * 1.25, 15.0, 30.0)
        add(plate["id"], solid_cylinder_between(cq, (bolt["xMm"], bolt["yMm"], plate["zTopMm"] + 0.5),
                                                (bolt["xMm"], bolt["yMm"], plate["zTopMm"] - depth),
                                                (finite_number(bolt.get("threadMm"), 16.0) + HOLE_CLEARANCE_MM) / 2.0))
    for pillar in plan.get("supportPillars", []):
        pillar_radius = (finite_number(pillar.get("diaMm"), 25.0) + HOLE_CLEARANCE_MM) / 2.0
        seat_radius = (finite_number(pillar.get("seatDiaMm"), 31.0) + HOLE_CLEARANCE_MM) / 2.0
        seat_depth = finite_number(pillar.get("seatDepthMm"), 5.0)
        for plate_id in pillar.get("throughPlateIds", []):
            plate = plates.get(plate_id)
            if plate is None:
                continue
            add(plate_id, solid_cylinder_between(cq, (pillar["xMm"], pillar["yMm"], plate["zBottomMm"] - 1.0),
                                                 (pillar["xMm"], pillar["yMm"], plate["zTopMm"] + 1.0),
                                                 pillar_radius))
        for plate_id in pillar.get("seatPlateIds", []):
            plate = plates.get(plate_id)
            if plate is None:
                continue
            if plate["role"] == "clamp":
                low = plate["zTopMm"] - seat_depth
                high = plate["zTopMm"] + 0.5
            else:
                low = plate["zBottomMm"] - 0.5
                high = plate["zBottomMm"] + seat_depth
            add(plate_id, solid_cylinder_between(cq, (pillar["xMm"], pillar["yMm"], low),
                                                 (pillar["xMm"], pillar["yMm"], high), seat_radius))
    for circuit in (plan.get("cooling") or {}).get("circuits", []):
        for hole in circuit.get("baffles", []) + circuit.get("bubblers", []):
            plate = plates.get(hole.get("plateId")) if hole.get("plateId") else None
            if plate is None:
                continue
            radius = finite_number(hole.get("diaMm"), 8.0) / 2.0 + 0.02
            add(plate["id"], solid_cylinder_between(
                cq, (hole["xMm"], hole["yMm"], plate["zBottomMm"] - 0.5),
                (hole["xMm"], hole["yMm"], plate["zTopMm"] + 0.5), radius))
    for pin in plan.get("dowelPins", []):
        radius = finite_number(pin.get("diaMm"), 8.0) / 2.0
        clearance_plate = plates.get(pin.get("clearancePlateId") or "")
        press_plate = plates.get(pin.get("pressPlateId") or "")
        if clearance_plate is not None:
            add(clearance_plate["id"], solid_cylinder_between(
                cq, (pin["xMm"], pin["yMm"], finite_number(pin.get("zBottomMm"), clearance_plate["zBottomMm"]) - 0.5),
                (pin["xMm"], pin["yMm"], clearance_plate["zTopMm"] + 0.5),
                (finite_number(pin.get("diaMm"), 8.0) + HOLE_CLEARANCE_MM) / 2.0))
        if press_plate is not None:
            add(press_plate["id"], solid_cylinder_between(
                cq, (pin["xMm"], pin["yMm"], press_plate["zBottomMm"] - 0.5),
                (pin["xMm"], pin["yMm"], finite_number(pin.get("zTopMm"), press_plate["zTopMm"]) + 0.5),
                radius + 0.005))


    for slider in plan.get("sliders", []):
        slot = slider.get("slot") or {}
        plate = plates.get(slot.get("plateId")) if slot else None
        if plate is None:
            continue
        center = slider.get("center") or {}
        body_size = slider.get("bodySize") or {}
        body_x = finite_number(body_size.get("xMm"), 40.0)
        body_y = finite_number(body_size.get("yMm"), 40.0)
        body_z = finite_number(body_size.get("zMm"), 30.0)
        center_x = finite_number(center.get("xMm"), 0.0)
        center_y = finite_number(center.get("yMm"), 0.0)
        center_z = finite_number(center.get("zMm"), 0.0)
        wear_thickness = 0.0
        for wear in slider.get("wearPlates", []):
            wear_thickness = max(wear_thickness, finite_number(wear.get("thicknessMm"), 6.0))
        seat_z = finite_number((slider.get("seat") or {}).get("zMm"), 12.0)
        stop = slider.get("stopBlock") or {}
        direction = str(slider.get("direction") or "+Y")
        if "Y" in direction:
            x_min = center_x - body_x / 2.0 - wear_thickness - 0.1
            x_max = center_x + body_x / 2.0 + wear_thickness + 0.1
            y_min = center_y - body_y / 2.0 - 0.1
            y_max = center_y + body_y / 2.0 + 0.1
            stop_center = stop.get("center") or {}
            if stop:
                stop_half = finite_number(stop.get("yMm"), 30.0) / 2.0
                stop_y = finite_number(stop_center.get("yMm"), center_y)
                y_min = min(y_min, stop_y - stop_half - 0.1)
                y_max = max(y_max, stop_y + stop_half + 0.1)
        else:
            x_min = center_x - body_x / 2.0 - 0.1
            x_max = center_x + body_x / 2.0 + 0.1
            y_min = center_y - body_y / 2.0 - wear_thickness - 0.1
            y_max = center_y + body_y / 2.0 + wear_thickness + 0.1
            stop_center = stop.get("center") or {}
            if stop:
                stop_half = finite_number(stop.get("xMm"), 30.0) / 2.0
                stop_x = finite_number(stop_center.get("xMm"), center_x)
                x_min = min(x_min, stop_x - stop_half - 0.1)
                x_max = max(x_max, stop_x + stop_half + 0.1)
        if plate.get("role") == "cavity":
            slot_low = plate["zBottomMm"] - 0.5
            slot_high = center_z + body_z / 2.0 + seat_z + 0.1
        else:
            slot_low = center_z - body_z / 2 - seat_z - 0.1
            slot_high = plate["zTopMm"] + 0.5
        add(plate["id"], solid_box_xyz(cq, x_min, y_min, slot_low, x_max, y_max, slot_high))
        side_core = slider.get("insert") or {}
        if side_core.get("startMm") and side_core.get("endMm"):
            start = tuple(side_core["startMm"][k] for k in ("xMm", "yMm", "zMm"))
            end = tuple(side_core["endMm"][k] for k in ("xMm", "yMm", "zMm"))
            if side_core.get("segments"):
                add(plate["id"], side_core_shape(cq, side_core, 0.02))
                if integral_product_cuts:
                    opposite = layout_plate_by_role(layout, "core" if side_core["side"] == "cavity" else "cavity")
                    add(opposite["id"], side_core_shape(cq, side_core, 0.02))
            else:
                add(plate["id"], solid_cylinder_between(cq, start, end, side_core["diaMm"] / 2 + 0.02))
        angle_pin = slider.get("anglePin") or {}
        line = angle_pin_line(angle_pin, direction)
        hole_plate_ids = angle_pin.get("holePlateIds") if isinstance(angle_pin.get("holePlateIds"), list) else []
        for hole_plate_id in hole_plate_ids:
            hole_plate = plates.get(hole_plate_id)
            if hole_plate is None:
                continue
            extension = line["templateHoleDiaMm"] * abs(line["slope"]) / 2 + 1
            start = line["pointAt"](hole_plate["zBottomMm"] - extension)
            end = line["pointAt"](hole_plate["zTopMm"] + extension)
            add(hole_plate["id"], solid_cylinder_between(cq, start, end, line["templateHoleDiaMm"] / 2.0))
            if hole_plate_id == angle_pin.get("plateId"):
                # 沉头沿导柱轴线退到安装面以内，预留装拆余量。
                add(hole_plate_id, solid_cylinder_between(
                    cq, line["pointAt"](angle_pin["pinSeatZmm"]),
                    line["pointAt"](angle_pin["headTopZmm"] + angle_pin["openingSign"] * line["headDiaMm"]),
                    (line["headDiaMm"] + HOLE_CLEARANCE_MM) / 2))
    for lifter in plan.get("lifters", []):
        guide_slot = lifter.get("guideSlot") or {}
        body = lifter.get("body") or {}
        head_center = body.get("center") or {}
        bottom_center = body.get("bottomCenter") or {}
        support = guide_slot.get("support") or {}
        plate_ids = guide_slot.get("plateIds") if isinstance(guide_slot.get("plateIds"), list) else [guide_slot.get("plateId")]
        for plate_id in plate_ids:
            slot_plate = plates.get(plate_id)
            if slot_plate is None:
                continue
            slot = support if plate_id == support.get("plateId") else guide_slot
            slot_body = slot.get("body") or {}
            slot_x = finite_number(slot_body.get("xMm"), 30.0)
            slot_y = finite_number(slot_body.get("yMm"), 30.0)
            center = slot.get("center") or {}
            center_x, center_y = [finite_number(center.get(k), (finite_number(head_center.get(k))
                                  + finite_number(bottom_center.get(k))) / 2) for k in ("xMm", "yMm")]
            add(slot_plate["id"], solid_box_xyz(cq, center_x - slot_x / 2.0, center_y - slot_y / 2.0,
                                                slot_plate["zBottomMm"] - 0.5,
                                                center_x + slot_x / 2.0, center_y + slot_y / 2.0,
                                                slot_plate["zTopMm"] + 0.5))
    hot_runner = plan.get("hotRunner") if isinstance(plan.get("hotRunner"), dict) else {}
    for manifold in hot_runner.get("manifolds", []) if isinstance(hot_runner, dict) else []:
        pocket_plate = plates.get(manifold.get("pocketPlateId"))
        if pocket_plate is None:
            continue
        size = manifold.get("size") or {}
        center = manifold.get("center") or {}
        # 分流板沉台单边 0.05 mm 配合间隙，与加工计划的沉台口径一致
        clearance = 0.05
        add(pocket_plate["id"], solid_box_xyz(
            cq,
            center["xMm"] - size["xMm"] / 2.0 - clearance, center["yMm"] - size["yMm"] / 2.0 - clearance,
            pocket_plate["zBottomMm"] - 0.5,
            center["xMm"] + size["xMm"] / 2.0 + clearance, center["yMm"] + size["yMm"] / 2.0 + clearance,
            manifold.get("zTopMm", pocket_plate["zTopMm"]) + clearance))
        for nozzle in manifold.get("nozzles", []):
            cavity_plate_local = layout_plate_by_role(layout, "cavity")
            if cavity_plate_local is not None:
                add(cavity_plate_local["id"], solid_cylinder_between(
                    cq, (nozzle["xMm"], nozzle["yMm"], cavity_plate_local["zBottomMm"] - 0.5),
                    (nozzle["xMm"], nozzle["yMm"], cavity_plate_local["zTopMm"] + 0.5),
                    finite_number(nozzle.get("plateBoreDiaMm"), 12.0) / 2.0))
    for bushing in hot_runner.get("sprueBushings", []) if isinstance(hot_runner, dict) else []:
        top_plate = top_clamp_plate(layout)
        if top_plate is None:
            continue
        add(top_plate["id"], solid_cylinder_between(
            cq, (0.0, 0.0, top_plate["zBottomMm"] - 0.5), (0.0, 0.0, bushing["zTopMm"] + 0.5),
            finite_number(bushing.get("mountDiaMm"), bushing["outerDiaMm"] + HOLE_CLEARANCE_MM) / 2.0))
    for thermocouple in hot_runner.get("thermocouples", []) if isinstance(hot_runner, dict) else []:
        plate = plates.get(thermocouple.get("plateId")) if thermocouple.get("plateId") else None
        if plate is None:
            continue
        radius = finite_number(thermocouple.get("mountDiaMm"), thermocouple["diaMm"] + 0.4) / 2.0
        add(plate["id"], solid_cylinder_between(
            cq, (thermocouple["xMm"], thermocouple["yMm"], finite_number(thermocouple.get("zBottomMm"), plate["zBottomMm"]) - 0.5),
            (thermocouple["xMm"], thermocouple["yMm"], finite_number(thermocouple.get("zTopMm"), plate["zTopMm"]) + 0.5),
            radius))
    connector_box = hot_runner.get("connectorBox") if isinstance(hot_runner, dict) else None
    if isinstance(connector_box, dict):
        plate = plates.get(connector_box.get("plateId")) if connector_box.get("plateId") else None
        if plate is not None:
            for hole in connector_box.get("mountHoles", []):
                add(plate["id"], solid_cylinder_between(
                    cq, (hole["xMm"], hole["yMm"], plate["zTopMm"] + 0.5),
                    (hole["xMm"], hole["yMm"], plate["zTopMm"] - finite_number(hole.get("depthMm"), 12.0)),
                    finite_number(hole.get("tapDrillDiaMm"), 5.0) / 2.0))
    if integral_product_cuts:
        cavity_plate = layout_plate_by_role(layout, "cavity")
        core_plate = layout_plate_by_role(layout, "core")
        if cavity_plate is not None:
            for shape in integral_product_cuts.get("upper", []):
                add(cavity_plate["id"], shape)
        if core_plate is not None:
            for shape in integral_product_cuts.get("lower", []):
                add(core_plate["id"], shape)
    return tools


def cooling_end_counterbore(cq, layout, end):
    """
    水路进出口/堵头螺纹孔：直径与深度取加工计划里的接头螺纹，缺字段回退标准值
    """
    half_width = layout["widthMm"] / 2.0
    thread_diameter = finite_number(end.get("threadDiaMm"), FITTING_THREAD_DIA_MM)
    bore_depth = finite_number(end.get("boreDepthMm"), FITTING_BORE_DEPTH_MM)
    radius = (thread_diameter + HOLE_CLEARANCE_MM) / 2.0
    face = str(end.get("face") or "-X")
    z = finite_number(end.get("zMm"), 0.0)
    y = finite_number(end.get("yMm"), 0.0)
    if face == "+X":
        return solid_cylinder_between(cq, (half_width + 0.5, y, z), (half_width - bore_depth, y, z), radius)
    return solid_cylinder_between(cq, (-half_width - 0.5, y, z), (-half_width + bore_depth, y, z), radius)


def angle_pin_line(angle_pin, direction):
    """
    斜导柱轴线（含延伸）：返回按 z 取点函数与模板孔上下端，
    让面板/A 板导柱孔、滑块体斜孔与导柱实体共用同一条轴线，避免各画各的
    """
    angle_pin = angle_pin if isinstance(angle_pin, dict) else {}
    z_top = finite_number(angle_pin.get("zTopMm"), 0.0)
    z_bottom = finite_number(angle_pin.get("zBottomMm"), z_top - 1.0)
    horizontal = "Y" if "Y" in str(direction or "+Y") else "X"
    if horizontal == "Y":
        lateral_top = finite_number(angle_pin.get("entryY"), 0.0)
        lateral_bottom = finite_number(angle_pin.get("exitY"), lateral_top)
        fixed = finite_number(angle_pin.get("entryX"), 0.0)
    else:
        lateral_top = finite_number(angle_pin.get("entryX"), 0.0)
        lateral_bottom = finite_number(angle_pin.get("exitX"), lateral_top)
        fixed = finite_number(angle_pin.get("entryY"), 0.0)
    slope = 0.0
    if abs(z_top - z_bottom) > 1e-6:
        slope = (lateral_top - lateral_bottom) / (z_top - z_bottom)

    def point_at(z_value):
        lateral = lateral_top + slope * (finite_number(z_value) - z_top)
        if horizontal == "Y":
            return (fixed, lateral, finite_number(z_value))
        return (lateral, fixed, finite_number(z_value))

    return {
        "zTopMm": z_top,
        "zBottomMm": z_bottom,
        "horizontal": horizontal,
        "slope": slope,
        "pointAt": point_at,
        "templateHoleDiaMm": finite_number(angle_pin.get("templateHoleDiaMm"), 20.0),
        "sliderBoreDiaMm": finite_number(angle_pin.get("sliderBoreDiaMm"), 18.0),
        "headDiaMm": finite_number(angle_pin.get("headDiaMm"), 24.0),
        "headThicknessMm": finite_number(angle_pin.get("headThicknessMm"), 8.0),
        "pinBottomZmm": finite_number(angle_pin.get("pinBottomZmm"), z_bottom - 10.0),
        "totalLengthMm": finite_number(angle_pin.get("totalLengthMm"), finite_number(angle_pin.get("lengthMm"), 80.0)),
    }


def slider_angle_pin_geometry(cq, slider, layout):
    direction = str(slider.get("direction") or "+X")
    angle = finite_number((slider.get("anglePin") or {}).get("angleDeg"), 15.0)
    pin_dia = finite_number((slider.get("anglePin") or {}).get("diaMm"), 16.0)
    length = finite_number((slider.get("anglePin") or {}).get("lengthMm"), 60.0)
    center = slider.get("center") or {}
    top_clamp = top_clamp_plate(layout)
    top_z = finite_number(top_clamp["zTopMm"], 0.0) if top_clamp else layout["heightMm"] / 2.0
    body_top = finite_number(center.get("zMm"), 0.0) + finite_number((slider.get("bodySize") or {}).get("zMm"), 30.0) / 2.0
    horizontal = math.tan(math.radians(angle)) * max(1.0, top_z - body_top)
    sign = -1.0 if direction.startswith("-") else 1.0
    if "Y" in direction:
        start = (finite_number(center.get("xMm"), 0.0) + length, finite_number(center.get("yMm"), 0.0), top_z + 5.0)
        end = (finite_number(center.get("xMm"), 0.0) + length, finite_number(center.get("yMm"), 0.0) - sign * horizontal,
               body_top - 0.5)
    else:
        start = (finite_number(center.get("xMm"), 0.0) - sign * horizontal, finite_number(center.get("yMm"), 0.0), top_z + 5.0)
        end = (finite_number(center.get("xMm"), 0.0), finite_number(center.get("yMm"), 0.0), body_top - 0.5)
    axis_top = (finite_number(center.get("xMm"), 0.0) - sign * horizontal, finite_number(center.get("yMm"), 0.0), top_z + 5.0)
    pin = solid_cylinder_between(cq, axis_top, end, pin_dia / 2.0)
    return pin, axis_top, end


def cut_molding_face(blank, tools, halves, plan, part_id, label, warnings, bosses=None):
    if bosses:
        # 直壁壳的内腔钢料必须与动模连成一体，不能留在定模内形成倒扣。
        checks = plan["cavityVerification"]["checks"]
        for index, (boss, product) in enumerate(bosses):
            candidate = blank.fuse(boss).clean()
            added = shape_volume(candidate) - shape_volume(blank)
            if (not valid_body(candidate) or len(candidate.Solids()) != 1
                    or not math.isclose(added, boss.Volume(), rel_tol=1e-6)):
                raise AssemblyError(label + " 型芯与底座未连成完整实体")
            blank = candidate
            bounds = boss.BoundingBox()
            checks.append({"partId": part_id, "cavity": index + 1, "targetMm3": round(boss.Volume(), 6),
                           "spanXMm": round(bounds.xlen, 6), "spanYMm": round(bounds.ylen, 6),
                           "depthMm": round(bounds.zlen, 6), "addedMm3": round(added, 6)})
        result = cut_solids(blank, tools, warnings, label)
        for record, (_, product) in zip(checks[-len(bosses):], bosses):
            residual = shape_volume(result.intersect(product))
            record["residualMm3"] = round(residual, 8)
            if residual > 1e-4 or len(result.Solids()) != 1:
                raise AssemblyError(label + " 型芯分离或与制品干涉")
        return result
    if not halves:
        return cut_solids(blank, tools, warnings, label)
    checks = plan["cavityVerification"]["checks"]
    current = blank
    for index, half in enumerate(halves):
        volume = shape_volume(half)
        before = shape_volume(current)
        candidate = current.cut(half)
        if not valid_body(candidate):
            raise AssemblyError(label + " 切除产品后实体无效，请核对分型面及镶件厚度")
        removed = before - shape_volume(candidate)
        tolerance = max(1e-4, volume * 1e-5)
        if removed <= 1e-8 or abs(volume - removed) > tolerance:
            raise AssemblyError("%s 腔位 %d 未完整切入，目标 %.4f mm³，实切 %.4f mm³。请检查排位、分型面和钢料余量"
                                % (label, index + 1, volume, removed))
        current = candidate
        bounds = half.BoundingBox()
        checks.append({"partId": part_id, "cavity": index + 1, "targetMm3": round(volume, 6),
                       "spanXMm": round(bounds.xlen, 6), "spanYMm": round(bounds.ylen, 6),
                       "depthMm": round(bounds.zlen, 6),
                       "removedMm3": round(removed, 6)})
    shape = cut_solids(current, [tool for tool in tools if all(tool is not h for h in halves)], warnings, label)
    for record, half in zip(checks[-len(halves):], halves):
        residual = shape_volume(shape.intersect(half))
        record["residualMm3"] = round(residual, 8)
        if residual > max(1e-4, record["targetMm3"] * 1e-6):
            raise AssemblyError(label + " 切除后仍与产品相交 %.6f mm³" % residual)
    return shape


def build_plate_components(cq, plan, layout, integral_product_cuts, warnings, timings):
    started = time.time()
    tools = collect_plate_cuts(cq, plan, layout, integral_product_cuts, warnings)
    components = []
    blanks = {}
    for plate in layout["plates"]:
        base = solid_box_xyz(cq, -plate["widthMm"] / 2.0, -plate["lengthMm"] / 2.0, plate["zBottomMm"],
                             plate["widthMm"] / 2.0, plate["lengthMm"] / 2.0, plate["zTopMm"])
        key = plate["role"] if plate.get("role") in ("cavity", "core") else plate["id"]
        blanks[key] = ("plate-" + plate["id"], base)
    split_profiled_steel(cq, blanks, (integral_product_cuts or {}).get("profiles"), plan["cavityVerification"])
    for plate in layout["plates"]:
        side = {"cavity": "upper", "core": "lower"}.get(plate.get("role"))
        base = blanks[plate["role"] if side else plate["id"]][1]
        halves = (integral_product_cuts or {}).get(side, [])
        shape = cut_molding_face(base, tools.get(plate["id"], []), halves, plan, "plate-" + plate["id"],
                                 plate["name"], warnings,
                                 (integral_product_cuts or {}).get("bosses") if side == "lower" else None)
        components.append(component_part(
            "plate-" + plate["id"],
            plate["name"],
            "plate",
            MACHINING_PART_COLORS["plate"],
            shape,
            explode=plate_component_explode(plate, layout),
        ))
    timings["booleansMs"] += (time.time() - started) * 1000.0
    return components


def lifter_prism(cq, lifter, depth, allowance=0.0):
    """
    按杆轴平移矩形刃口。斜顶实体、型芯导滑孔和运动扫掠使用同一斜率
    """
    body = lifter["body"]
    center = body["center"]
    z = body["headTopZmm"]
    wire = cq.Workplane("XY", origin=(center["xMm"], center["yMm"], z)).rect(
        body["xMm"] + allowance * 2, body["yMm"] + allowance * 2).val()
    offset = depth * math.tan(math.radians(lifter["angleDeg"]))
    axis = lifter["axis"]
    return cq.Solid.extrudeLinear(wire, [], cq.Vector(offset * axis[0], offset * axis[1], depth))


def verify_lifter_sweep(cq, plan, components, warnings):
    """
    斜顶完全顶出前，头部扫掠不得切入型芯残余实体。只检查刚体让位，成型功能需另验
    """
    cores = [item["shape"] for item in components if item["id"] in ("insert-core", "plate-core-plate")]
    for lifter in plan.get("lifters", []):
        motion = lifter["motion"]
        motion["lateralTravelMm"] = round(lifter["strokeMm"] * math.tan(math.radians(lifter["angleDeg"])), 4)
        try:
            tool = lifter_prism(cq, lifter, lifter["strokeMm"])
            volume = sum(abs(tool.intersect(core).Volume()) for core in cores)
            motion["sweepOverlapMm3"] = round(volume, 5)
            motion["sweepVerified"] = bool(cores and volume < 0.01 and plan["cavityVerification"]["status"] == "verified")
        except Exception:
            motion["sweepVerified"] = False
        if not motion["sweepVerified"]:
            motion["status"] = "block"
            warnings.append(lifter["id"] + " 斜顶头与型芯全程让位未通过，请复核头部工作面和导滑孔，禁止按当前方案开模")
        else:
            warnings.append(lifter["id"] + " 斜顶头通过型芯让位检查，须另行核对实际倒扣位置、工作面与脱扣量")


def collect_insert_cuts(cq, plan, layout, product_halves, warnings):
    tools = {}
    for insert in plan.get("inserts", []):
        insert_tools = []
        side = insert["kind"]
        halves = product_halves.get("upper" if side == "cavity" else "lower", [])
        insert_tools.extend(halves)
        if side == "core":
            insert_bottom_z = -finite_number(insert["size"]["zMm"], 40.0)
            product = plan.get("product") if isinstance(plan.get("product"), dict) else {}
            product_lower = finite_number(product.get("partingPositionMm"), 0.0)
            # 滑块镶件（侧型芯）：在型芯镶件上真实切除侧向孔，镶件与孔单边 0.02 mm 配合
            for slider in plan.get("sliders", []):
                insert_geo = slider.get("insert") if isinstance(slider.get("insert"), dict) else {}
                start = insert_geo.get("startMm") if isinstance(insert_geo.get("startMm"), dict) else None
                end = insert_geo.get("endMm") if isinstance(insert_geo.get("endMm"), dict) else None
                if not start or not end:
                    continue
                if insert_geo.get("segments"):
                    insert_tools.append(side_core_shape(cq, insert_geo, 0.02))
                    continue
                radius = finite_number(insert_geo.get("diaMm"), 8.0) / 2.0 + 0.02
                start_point = (finite_number(start.get("xMm")), finite_number(start.get("yMm")),
                               finite_number(start.get("zMm")))
                end_point = (finite_number(end.get("xMm")), finite_number(end.get("yMm")),
                             finite_number(end.get("zMm")))
                end_point = tuple(t - 0.1 * a for t, a in zip(end_point, slider["axis"]))
                insert_tools.append(solid_cylinder_between(cq, start_point, end_point, radius))
            for lifter in plan.get("lifters", []):
                depth = insert_bottom_z - lifter["body"]["headTopZmm"] - 1
                if depth < 0:
                    insert_tools.append(lifter_prism(cq, lifter, depth, lifter["guideSlot"]["clearanceMm"]))
            # 隔水片/喷泉管：在型芯镶件上打孔，深度到设计 zTop
            for circuit in (plan.get("cooling") or {}).get("circuits", []):
                for hole in circuit.get("baffles", []) + circuit.get("bubblers", []):
                    radius = finite_number(hole.get("diaMm"), 8.0) / 2.0 + 0.02
                    insert_tools.append(solid_cylinder_between(
                        cq, (hole["xMm"], hole["yMm"], insert_bottom_z - 1.0),
                        (hole["xMm"], hole["yMm"], finite_number(hole.get("zTopMm"), insert_bottom_z + 10.0) + 0.5),
                        radius))
        for circuit in (plan.get("cooling") or {}).get("circuits", []):
            if circuit.get("side") != side:
                continue
            radius = finite_number(circuit.get("diaMm"), 8.0) / 2.0
            for bore in circuit.get("bores", []):
                insert_tools.append(solid_cylinder_between(
                    cq, (bore["x1Mm"], bore["y1Mm"], bore["z1Mm"]),
                    (bore["x2Mm"], bore["y2Mm"], bore["z2Mm"]), radius))
        if side == "core":
            for pin in plan.get("ejectorPins", []):
                head_plate = None
                for fit in pin.get("plateIds", []):
                    if fit.get("fit") == "head-pocket":
                        head_plate = layout_plate_by_id(layout, fit["plateId"])
                if head_plate is None:
                    continue
                pin_top = head_plate["zBottomMm"] + finite_number(pin["lengthMm"], 0.0)
                insert_tools.append(solid_cylinder_between(
                    cq, (pin["xMm"], pin["yMm"], -insert["size"]["zMm"] - 1.0),
                    (pin["xMm"], pin["yMm"], pin_top), (finite_number(pin["diaMm"]) + HOLE_CLEARANCE_MM) / 2.0))
            for pin in plan.get("returnPins", []):
                insert_tools.append(solid_cylinder_between(
                    cq, (pin["xMm"], pin["yMm"], -insert["size"]["zMm"] - 1.0),
                    (pin["xMm"], pin["yMm"], 0.5), (finite_number(pin["diaMm"]) + HOLE_CLEARANCE_MM) / 2.0))
            gating = plan.get("gating") or {}
            radius = finite_number(gating.get("runnerRadiusMm"), 4.0)
            for segment in gating.get("runnerSegments", []):
                start = (segment["x1Mm"], segment["y1Mm"], segment["z1Mm"])
                end = (segment["x2Mm"], segment["y2Mm"], segment["z2Mm"])
                dx = end[0] - start[0]
                dy = end[1] - start[1]
                dz = end[2] - start[2]
                length = math.sqrt(dx * dx + dy * dy + dz * dz)
                if length > 1e-6:
                    start = (start[0] - dx / length * 1.0, start[1] - dy / length * 1.0, start[2])
                    end = (end[0] + dx / length * 1.0, end[1] + dy / length * 1.0, end[2])
                insert_tools.append(solid_cylinder_between(cq, start, end, radius))
            for gate in gating.get("gates", []):
                if gate.get("type") == "direct":
                    continue
                direction = gate.get("direction") or [0.0, 1.0]
                gate_x = finite_number(gate["xMm"])
                gate_y = finite_number(gate["yMm"])
                width = finite_number(gate.get("widthMm"), 5.0)
                depth = finite_number(gate.get("depthMm"), 2.0)
                land = finite_number(gate.get("landMm"), 1.5)
                inner = gate_y + finite_number(direction[1], -1.0) * land
                outer = gate_y - finite_number(direction[1], -1.0) * 0.2
                insert_tools.append(solid_box_xyz(
                    cq, gate_x - width / 2.0, min(inner, outer), -depth,
                    gate_x + width / 2.0, max(inner, outer), 0.5))
        if side == "cavity":
            for slider in plan.get("sliders", []):
                insert_geo = slider.get("insert") if isinstance(slider.get("insert"), dict) else {}
                if not insert_geo.get("segments") and str(insert_geo.get("side") or "core") != "cavity":
                    continue
                start = insert_geo.get("startMm") if isinstance(insert_geo.get("startMm"), dict) else None
                end = insert_geo.get("endMm") if isinstance(insert_geo.get("endMm"), dict) else None
                if not start or not end:
                    continue
                if insert_geo.get("segments"):
                    insert_tools.append(side_core_shape(cq, insert_geo, 0.02))
                    continue
                radius = finite_number(insert_geo.get("diaMm"), 8.0) / 2.0 + 0.02
                insert_tools.append(solid_cylinder_between(
                    cq, (finite_number(start.get("xMm")), finite_number(start.get("yMm")), finite_number(start.get("zMm"))),
                    (finite_number(end.get("xMm")), finite_number(end.get("yMm")), finite_number(end.get("zMm"))),
                    radius))
        hot_runner_for_insert = plan.get("hotRunner") if isinstance(plan.get("hotRunner"), dict) else {}
        for manifold in hot_runner_for_insert.get("manifolds", []) if isinstance(hot_runner_for_insert, dict) else []:
            for nozzle in manifold.get("nozzles", []):
                if side != "cavity":
                    continue
                gate_depth = min(8.0, max(3.0, finite_number(insert["size"]["zMm"], 20.0) * 0.4))
                insert_tools.append(solid_cylinder_between(
                    cq, (nozzle["xMm"], nozzle["yMm"], finite_number(insert["size"]["zMm"], 20.0) - gate_depth),
                    (nozzle["xMm"], nozzle["yMm"], finite_number(insert["size"]["zMm"], 20.0) + 0.5),
                    finite_number(nozzle.get("insertBoreDiaMm"), 12.0) / 2.0))
        insert_bottom = -insert["size"]["zMm"] if side == "core" else 0.0
        insert_top = 0.0 if side == "core" else insert["size"]["zMm"]
        if side == "cavity":
            for bushing in plan.get("guideBushings", []):
                insert_tools.append(solid_cylinder_between(
                    cq, (bushing["xMm"], bushing["yMm"], insert_bottom - 0.5),
                    (bushing["xMm"], bushing["yMm"], insert_top + 0.5),
                    finite_number(bushing["outerDiaMm"]) / 2.0 + HOLE_CLEARANCE_MM / 2.0))
        else:
            for pin in plan.get("guidePins", []):
                insert_tools.append(solid_cylinder_between(
                    cq, (pin["xMm"], pin["yMm"], insert_bottom - 0.5),
                    (pin["xMm"], pin["yMm"], insert_top + 0.5),
                    finite_number(pin["diaMm"]) / 2.0))
        for screw in plan.get("screws", []):
            radius = max(finite_number(screw.get("headDiaMm"), 16.0),
                         finite_number(screw.get("threadDiaMm"), 10.0)) / 2.0 + HOLE_CLEARANCE_MM / 2.0
            half_x = finite_number(insert["flange"]["xMm"]) / 2.0 + radius
            half_y = finite_number(insert["flange"]["yMm"]) / 2.0 + radius
            if abs(screw["xMm"]) < half_x and abs(screw["yMm"]) < half_y:
                insert_tools.append(solid_cylinder_between(
                    cq, (screw["xMm"], screw["yMm"], insert_bottom - 0.5),
                    (screw["xMm"], screw["yMm"], insert_top + 0.5), radius))
        hot_runner_insert = bool((plan.get("hotRunner") or {}).get("enabled"))
        if side == "cavity" and not hot_runner_insert:
            sprue = plan.get("sprue") or {}
            sprue_bushing = plan.get("sprueBushing") or {}
            # 浇口套/主流道孔只切到产品顶面以上，避免把产品型面切穿导致产品与镶件脱离接触
            sprue_top_z = finite_number(sprue.get("topZmm"), 0.0)
            product_upper = finite_number((plan.get("product") or {}).get("upperHeightMm"), 0.0)
            sprue_cut_low = max(insert_bottom, product_upper - 0.2)
            extension = plan.get("gating", {}).get("extension")
            if extension:
                # 浇口套端面停在型腔背部，余段按相同锥度延伸至实际进胶面。
                start, end = extension["bottomZmm"], extension["topZmm"]
                if not 0 < start < end < insert_top:
                    raise AssemblyError("浇口套座深与定模镶件厚度不匹配")
                insert_tools.append(solid_cylinder_between(
                    cq, (0, 0, end), (0, 0, insert_top + 0.5), sprue_bushing["mountDiaMm"] / 2))
                slope = (extension["bottomRadiusMm"] - extension["topRadiusMm"]) / (end - start)
                insert_tools.append(solid_cone_between(
                    cq, (0, 0, start - 0.01), (0, 0, end + 0.01),
                    extension["bottomRadiusMm"] + slope * 0.01, extension["topRadiusMm"] - slope * 0.01))
            elif sprue_cut_low < insert_top - 0.01:
                insert_tools.append(solid_cylinder_between(
                    cq, (0.0, 0.0, sprue_cut_low - 0.5), (0.0, 0.0, insert_top + 0.5),
                    finite_number(sprue_bushing.get("outerDiaMm"), 24.0) / 2.0 + HOLE_CLEARANCE_MM / 2.0))
                sprue_small = finite_number(sprue.get("smallRadiusMm"), 2.0)
                sprue_big = max(sprue_small + 0.5, finite_number(sprue.get("bigRadiusMm"), 4.0))
                low_radius = sprue_big - (sprue_big - sprue_small) * clamp_number(
                    sprue_cut_low / max(0.01, sprue_top_z), 0.0, 1.0)
                top_radius = sprue_big - (sprue_big - sprue_small) * clamp_number(
                    insert_top / max(0.01, sprue_top_z), 0.0, 1.0)
                cone = solid_cone_between(cq, (0.0, 0.0, sprue_cut_low - 0.5), (0.0, 0.0, insert_top + 1.0),
                                          low_radius, top_radius)
                if cone is not None:
                    insert_tools.append(cone)
        tools[insert["id"]] = insert_tools
    return tools


def build_insert_components(cq, plan, layout, product_halves, warnings, timings):
    started = time.time()
    tools = collect_insert_cuts(cq, plan, layout, product_halves, warnings)
    components = []
    blanks = {}
    for insert in plan.get("inserts", []):
        size = insert["size"]
        flange = insert["flange"]
        body = insert["body"]
        if insert["kind"] == "cavity":
            flange_shape = solid_box_xyz(cq, -flange["xMm"] / 2.0, -flange["yMm"] / 2.0, 0.0,
                                         flange["xMm"] / 2.0, flange["yMm"] / 2.0, flange["zMm"])
            body_shape = solid_box_xyz(cq, -body["xMm"] / 2.0, -body["yMm"] / 2.0, flange["zMm"],
                                       body["xMm"] / 2.0, body["yMm"] / 2.0, size["zMm"])
        else:
            flange_shape = solid_box_xyz(cq, -flange["xMm"] / 2.0, -flange["yMm"] / 2.0, -flange["zMm"],
                                         flange["xMm"] / 2.0, flange["yMm"] / 2.0, 0.0)
            body_shape = solid_box_xyz(cq, -body["xMm"] / 2.0, -body["yMm"] / 2.0, -size["zMm"],
                                       body["xMm"] / 2.0, body["yMm"] / 2.0, -flange["zMm"])
        blank = fuse_solids(cq, [flange_shape, body_shape], warnings, insert["name"] + "毛坯")
        blanks[insert["kind"]] = ("insert-" + insert["id"], blank)
    split_profiled_steel(cq, blanks, product_halves.get("profiles"), plan["cavityVerification"])
    for insert in plan.get("inserts", []):
        blank = blanks[insert["kind"]][1]
        halves = product_halves.get("upper" if insert["kind"] == "cavity" else "lower", [])
        shape = cut_molding_face(blank, tools.get(insert["id"], []), halves, plan, "insert-" + insert["id"],
                                 insert["name"], warnings,
                                 product_halves.get("bosses") if insert["kind"] == "core" else None)
        components.append(component_part(
            "insert-" + insert["id"],
            insert["name"],
            "insert",
            MACHINING_PART_COLORS["insert"],
            shape,
            explode={"xMm": 0.0, "yMm": 0.0, "zMm": 60.0 if insert["kind"] == "cavity" else -60.0},
        ))
    timings["booleansMs"] += (time.time() - started) * 1000.0
    return components


def load_product_base_solid(cq, product_step_path, scale_factor, warnings):
    if not product_step_path or not os.path.isfile(product_step_path):
        warnings.append("没有产品实体模型，加工级装配省略产品与型腔切除")
        return None
    try:
        source = cq.importers.importStep(product_step_path)
        solids = source.solids().vals()
        if len(solids) != 1 or not valid_body(solids[0]):
            raise ValueError("产品模型需要一个有效实体，当前包含 %d 个" % len(solids))
        shape = solids[0]
    except Exception as exc:
        warnings.append("产品模型导入失败，加工级装配省略产品与型腔切除")
        return None
    try:
        if abs(scale_factor - 1.0) > 1e-6:
            shape = shape.scale(scale_factor)
    except Exception as exc:
        raise AssemblyError("产品收缩率补偿失败：" + str(exc)[:160]) from exc
    return shape


def place_product_solids(cq, base_shape, design, warnings):
    product = design.get("product") if isinstance(design.get("product"), dict) else {}
    parting = design.get("parting") if isinstance(design.get("parting"), dict) else {}
    parting_position = finite_number(product.get("partingPositionMm"), finite_number(parting.get("planeMm"), 0.0))
    if parting_position <= 0 and not parting.get("rim"):
        parting_position = finite_number(product.get("heightMm"), 20.0) / 2.0
    box = base_shape.BoundingBox()
    offset = cq.Vector(-(box.xmin + box.xmax) / 2.0, -(box.ymin + box.ymax) / 2.0,
                       -parting_position - box.zmin)
    if parting.get("profiled"):
        profile = profiled_rim(cq, base_shape)
        if not profile or abs(profile[0].Center().z - box.zmin - parting_position) > 1e-4:
            raise AssemblyError("实际制品的分型环带与分析不一致，请核对原始实体")
        offset = cq.Vector(offset.x, offset.y, -profile[0].Center().z)
    centered = base_shape.translate(offset)
    # 排位按「产品长边沿模架 Y」布置，模型长边在 X 时旋转 90° 对齐排位坐标
    base_rotation = 90.0 if box.xlen > box.ylen else 0.0
    placed = []
    for instance in cavity_instances(design):
        shape = rotate_solid(cq, centered, base_rotation + finite_number(instance.get("rotationDeg")),
                             (0.0, 0.0, 0.0))
        if abs(finite_number(instance.get("cxMm"))) > 1e-9 or abs(finite_number(instance.get("cyMm"))) > 1e-9:
            shape = shape.translate(cq.Vector(finite_number(instance.get("cxMm")), finite_number(instance.get("cyMm")), 0.0))
        placed.append({"instance": instance, "shape": shape})
    return placed


def split_product_half(cq, shape, plane_z, upper):
    span = max(20000.0, abs(shape.BoundingBox().zlen) * 4.0 + 2000.0)
    if upper:
        tool = solid_box_xyz(cq, -span / 2.0, -span / 2.0, plane_z, span / 2.0, span / 2.0, plane_z + span)
    else:
        tool = solid_box_xyz(cq, -span / 2.0, -span / 2.0, plane_z - span, span / 2.0, span / 2.0, plane_z)
    try:
        half = shape.intersect(tool)
        if valid_body(half):
            return half
    except Exception:
        return None
    return None


def build_product_components(cq, placed_products, warnings, rim=False, profiled=False):
    components = []
    halves = {"upper": [], "lower": []}
    for item in placed_products:
        shape = item["shape"]
        label = item["instance"]["label"]
        components.append(component_part(
            "product-" + str(label),
            "产品 · 腔位 " + str(label),
            "product",
            MACHINING_PART_COLORS["product"],
            shape,
        ))
        if profiled:
            halves.setdefault("profiles", []).append(shape)
            continue
        if rim:
            tools = shell_tools(cq, shape)
            if not tools:
                raise AssemblyError("口沿分型无法验证内外轮廓，请重新分析原始产品")
            halves["upper"].append(tools[0])
            halves.setdefault("bosses", []).append((tools[1], shape))
            continue
        upper = split_product_half(cq, shape, 0.0, True)
        lower = split_product_half(cq, shape, 0.0, False)
        if upper is None or lower is None or not math.isclose(shape_volume(upper) + shape_volume(lower),
                                                              shape_volume(shape), rel_tol=1e-5, abs_tol=1e-4):
            raise AssemblyError("腔位 " + str(label) + " 上下分型实体未闭合或体积不守恒，请复核分型面")
        halves["upper"].append(upper)
        halves["lower"].append(lower)
    return components, halves


def resolve_ejector_pin_tops(cq, plan, placed_products, warnings):
    """
    按顶针位置的型芯侧型面修正顶针长度

    加工计划里的顶针长度按“产品最低点”统一给，产品底面有起伏时顶针会顶不到产品；
    这里逐针沿 Z 向切薄柱求该位置产品下表面，让顶针顶面贴到型面并记录修正量
    """
    pins = plan.get("ejectorPins") or []
    stats = {"adjusted": 0, "unreachable": 0, "samples": [], "method": "none"}
    if not pins:
        return stats
    if not placed_products:
        warnings.append("没有产品实体，顶针长度按分型面基准，未做型面贴合修正")
        return stats
    plates = {plate["id"]: plate for plate in plan.get("layout", {}).get("plates", [])}
    shapes = [item["shape"] for item in placed_products]
    compound = None
    try:
        compound = cq.Compound.makeCompound(shapes) if len(shapes) > 1 else shapes[0]
    except Exception:
        compound = shapes[0]
    low = None
    high = None
    for shape in shapes:
        box = shape_bbox(shape)
        low = box["zMin"] if low is None else min(low, box["zMin"])
        high = box["zMax"] if high is None else max(high, box["zMax"])
    if low is None or high is None:
        return stats
    stats["method"] = "product-surface"
    for pin in pins:
        head_plate = None
        for fit in pin.get("plateIds", []):
            if fit.get("fit") == "head-pocket":
                head_plate = plates.get(fit["plateId"])
        if head_plate is None:
            continue
        x_mm = finite_number(pin.get("xMm"))
        y_mm = finite_number(pin.get("yMm"))
        radius = max(0.15, finite_number(pin.get("diaMm"), 4.0) * 0.25)
        surface = pin.get("seatZmm")
        if surface is None:
            surface = find_product_surface_z(cq, compound, x_mm, y_mm, low - 1.0, high + 1.0, radius)
        if surface is None:
            stats["unreachable"] += 1
            pin["topSource"] = "no-product-material"
            warnings.append("顶针 " + str(pin.get("id")) + " 位置没有产品实体，顶针顶不到产品，需调整顶针位置")
            continue
        if surface > 0.2 and not plan.get("rimParting"):
            stats["unreachable"] += 1
            pin["topSource"] = "cavity-side"
            pin["surfaceZmm"] = round_number(surface, 3)
            warnings.append("顶针 " + str(pin.get("id")) + " 位置的产品型面在分型面以上（Z="
                            + str(round_number(surface, 2)) + " mm），顶针无法从型芯侧顶出，需调整顶针位置")
            continue
        pin_top = surface
        length = pin_top - head_plate["zBottomMm"]
        if length <= finite_number(pin.get("headThicknessMm"), 4.0) + 10.0:
            stats["unreachable"] += 1
            pin["topSource"] = "too-short"
            warnings.append("顶针 " + str(pin.get("id")) + " 按型面修正后长度不足，已保留原长度")
            continue
        previous = finite_number(pin.get("lengthMm"), 0.0)
        pin["lengthMm"] = round_number(length, 6)
        pin["topZmm"] = round_number(pin_top, 6)
        pin["surfaceZmm"] = round_number(surface, 3)
        pin["topSource"] = "product-surface"
        if abs(previous - length) > 0.05:
            stats["adjusted"] += 1
            stats["samples"].append({
                "id": str(pin.get("id")),
                "fromLengthMm": round_number(previous, 2),
                "toLengthMm": pin["lengthMm"],
                "surfaceZmm": pin["surfaceZmm"],
            })
    if stats["adjusted"]:
        warnings.append("顶针顶面按产品型面修正 " + str(stats["adjusted"]) + " 支（原长度按产品最低点统一取值，会顶不到产品）")
    return stats


def find_product_surface_z(cq, compound, x_mm, y_mm, z_bottom, z_top, radius):
    """
    沿 Z 向在 (x,y) 处切薄柱，返回该位置产品最低型面的 Z；逐级放大探测半径
    """
    for factor in (1.0, 3.0, 6.0):
        probe_radius = max(0.15, radius * factor)
        try:
            tool = solid_cylinder_between(cq, (x_mm, y_mm, z_bottom), (x_mm, y_mm, z_top), probe_radius)
        except Exception:
            continue
        if tool is None:
            continue
        try:
            intersection = compound.intersect(tool)
        except Exception:
            continue
        if intersection is None:
            continue
        try:
            if intersection.isNull():
                continue
        except Exception:
            pass
        box = shape_bbox(intersection)
        if box["zMm"] <= 1e-6:
            continue
        return box["zMin"]
    return None


def apply_draft_compensation(cq, shape, angle_deg, warnings, label="", neutral_z=0.0, pull_sign=1.0):
    """
    对分型面切半后的产品侧壁加拔模（neutral plane=分型面，拔模方向 ±Z）

    返回 (shape, info)；DraftAngle 失败、结果为空或体积变化异常时回退原实体并写 warnings，
    不允许把装配生成打断
    """
    info = {
        "applied": False,
        "angleDeg": round_number(angle_deg, 2),
        "facesAdded": 0,
        "facesFailed": 0,
        "volumeDeltaPct": 0.0,
        "reason": "",
    }
    if shape is None:
        info["reason"] = "empty-shape"
        return shape, info
    if angle_deg is None or abs(angle_deg) < 1e-6:
        info["reason"] = "disabled"
        return shape, info
    try:
        from OCP.BRepOffsetAPI import BRepOffsetAPI_DraftAngle
        from OCP.BRepLProp import BRepLProp_SLProps
        from OCP.BRepAdaptor import BRepAdaptor_Surface
        from OCP.BRepTools import BRepTools
        from OCP.gp import gp_Pln, gp_Pnt, gp_Dir
        from OCP.GeomAbs import GeomAbs_Plane
        from OCP.TopAbs import TopAbs_FACE as TOPABS_FACE
        from OCP.TopExp import TopExp_Explorer as TOPEXP_EXPLORER
        from OCP.TopoDS import TopoDS as TOPODS
    except Exception as exc:
        info["reason"] = "ocp-import-failed:" + str(exc)[:120]
        warnings.append(label + "拔模补偿跳过（实体拔模功能不可用）")
        return shape, info
    base_volume = shape_volume(shape)
    if base_volume <= 0:
        info["reason"] = "zero-volume"
        return shape, info
    neutral_plane = gp_Pln(gp_Pnt(0.0, 0.0, neutral_z), gp_Dir(0.0, 0.0, 1.0))
    pull_direction = gp_Dir(0.0, 0.0, 1.0 if pull_sign >= 0 else -1.0)
    candidates = []
    try:
        explorer = TOPEXP_EXPLORER(shape.wrapped, TopAbs_FACE)
        while explorer.More():
            face = TOPODS.Face_s(explorer.Current())
            explorer.Next()
            try:
                u1, u2, v1, v2 = BRepTools.UVBounds_s(face)
                if u2 - u1 <= 1e-9 or v2 - v1 <= 1e-9:
                    continue
                surface = BRepAdaptor_Surface(face, True)
                props = BRepLProp_SLProps(surface, (u1 + u2) / 2.0, (v1 + v2) / 2.0, 1, 1e-6)
                if not props.IsNormalDefined():
                    continue
                normal = props.Normal()
            except Exception:
                continue
            # 只对平面侧壁拔模：圆柱/圆锥/环面在中性面处为切线接触，DraftAngle 会直接崩内核
            if abs(normal.Z()) > 0.3:
                continue
            if surface.GetType() != GeomAbs_Plane:
                continue
            box = face_bbox_z(face)
            if box is None:
                continue
            if box[0] > neutral_z + 1e-6 or box[1] < neutral_z - 1e-6:
                continue
            candidates.append(face)
            if len(candidates) >= 60:
                break
    except Exception as exc:
        info["reason"] = "face-scan-failed:" + str(exc)[:120]
        warnings.append(label + "拔模补偿跳过（侧壁面识别失败）：" + str(exc)[:160])
        return shape, info
    if not candidates:
        info["reason"] = "no-side-face"
        return shape, info
    best = None
    for sign in (1.0, -1.0):
        try:
            builder = BRepOffsetAPI_DraftAngle(shape.wrapped)
            added = 0
            failed = 0
            for face in candidates:
                try:
                    builder.Add(face, pull_direction, math.radians(angle_deg) * sign, neutral_plane, False)
                    added += 1
                except Exception:
                    failed += 1
                    continue
            if added == 0:
                continue
            builder.Build()
            if not builder.IsDone():
                continue
            drafted = cq.Shape.cast(builder.Shape())
        except Exception:
            continue
        if drafted is None:
            continue
        try:
            if drafted.isNull():
                continue
        except Exception:
            pass
        volume = shape_volume(drafted)
        if volume <= 0:
            continue
        delta_pct = (volume - base_volume) / base_volume * 100.0
        if abs(delta_pct) > 5.0:
            continue
        candidate = {"shape": drafted, "volume": volume, "volumeDeltaPct": delta_pct,
                     "facesAdded": added, "facesFailed": failed, "sign": sign}
        if best is None or candidate["volume"] < best["volume"]:
            best = candidate
    if best is None:
        info["reason"] = "draft-failed"
        warnings.append(label + "拔模补偿失败：未生成有效实体，已回退未拔模几何")
        return shape, info
    info["applied"] = True
    info["facesAdded"] = best["facesAdded"]
    info["facesFailed"] = best["facesFailed"]
    info["volumeDeltaPct"] = round_number(best["volumeDeltaPct"], 4)
    info["reason"] = "applied"
    return best["shape"], info


def face_bbox_z(face):
    """
    返回面的 Z 范围 (zmin, zmax)；取不到时返回 None
    """
    try:
        box = Bnd_Box()
        BRepBndLib.Add_s(face, box)
        bounds = box.Get()
        return (bounds[2], bounds[5])
    except Exception:
        return None


def apply_product_draft_compensation(cq, placed_products, design, warnings, timings):
    """
    产品按分型面切上/下半后分别加拔模，再合回产品实体

    返回 (补偿后的 placed_products, 统计)；任一半失败只回退该半并记 warnings
    """
    product = design.get("product") if isinstance(design.get("product"), dict) else {}
    compensation = design.get("compensation") if isinstance(design.get("compensation"), dict) else {}
    draft_cfg = compensation.get("draft") if isinstance(compensation.get("draft"), dict) else {}
    enabled = draft_cfg.get("enabled") is not False
    angle = clamp_number(finite_number(draft_cfg.get("angleDeg"), finite_number(product.get("draftMinDeg"), 1.0)),
                         0.0, 5.0)
    info = {
        "enabled": enabled,
        "mode": "brep-draft-angle",
        "angleDeg": round_number(angle, 2),
        "neutralPlane": "分型面 Z=0",
        "pullDirection": ["+Z（型腔侧）", "-Z（型芯侧）"],
        "appliedHalves": 0,
        "failedHalves": 0,
        "facesAdded": 0,
        "facesFailed": 0,
        "volumeDeltaPct": 0.0,
        "elapsedMs": 0.0,
        "note": "",
        "samples": [],
    }
    if not placed_products:
        info["note"] = "没有产品实体，未做拔模补偿"
        return placed_products, info
    if (design.get("parting") or {}).get("rim"):
        info.update(enabled=False, mode="rim", note="按分型环带保留原始型面。确认内外壁拔模与顶出条件前禁止开模。")
        warnings.append(info["note"])
        return placed_products, info
    if not enabled:
        info["note"] = "设计未启用拔模补偿"
        return placed_products, info
    if angle <= 0.0:
        info["note"] = "拔模角为 0，未做拔模补偿"
        return placed_products, info
    started = time.time()
    compensated = []
    for item in placed_products:
        shape = item["shape"]
        label = str(item.get("instance", {}).get("label") or "C1")
        upper = split_product_half(cq, shape, 0.0, True)
        lower = split_product_half(cq, shape, 0.0, False)
        if upper is None or lower is None:
            info["failedHalves"] += 2
            warnings.append("产品腔位 " + label + " 按分型面切半失败，拔模补偿回退未拔模几何")
            compensated.append(item)
            continue
        base_volume = shape_volume(shape)
        drafted_upper, upper_info = apply_draft_compensation(cq, upper, angle, warnings,
                                                             "型腔侧（上半 · 腔位 " + label + "）", pull_sign=1.0)
        drafted_lower, lower_info = apply_draft_compensation(cq, lower, angle, warnings,
                                                             "型芯侧（下半 · 腔位 " + label + "）", pull_sign=-1.0)
        for half_info in (upper_info, lower_info):
            if half_info.get("applied"):
                info["appliedHalves"] += 1
                info["facesAdded"] += int(half_info.get("facesAdded") or 0)
                info["facesFailed"] += int(half_info.get("facesFailed") or 0)
            else:
                info["failedHalves"] += 1
        new_upper = drafted_upper if upper_info.get("applied") else upper
        new_lower = drafted_lower if lower_info.get("applied") else lower
        combined = None
        if upper_info.get("applied") or lower_info.get("applied"):
            combined = fuse_solids(cq, [new_upper, new_lower], warnings, "产品拔模后合回（腔位 " + label + "）")
        if combined is None or not valid_body(combined) or len(combined.Solids()) != 1:
            # 未拔模或合并失败时保留原产品，不让分型面把同一产品拆成两件。
            if combined is not None:
                warnings.append("产品腔位 " + label + " 拔模后未形成单一有效实体，恢复原产品")
                applied = sum(bool(entry.get("applied")) for entry in (upper_info, lower_info))
                info["appliedHalves"] -= applied
                info["failedHalves"] += applied
            combined = shape
        volume = shape_volume(combined)
        if base_volume > 0:
            info["samples"].append({
                "label": label,
                "volumeDeltaPct": round_number((volume - base_volume) / base_volume * 100.0, 3),
            })
        compensated.append({"instance": item.get("instance"), "shape": combined})
    if info["appliedHalves"] > 0:
        base_total = sum(shape_volume(item["shape"]) for item in placed_products)
        new_total = sum(shape_volume(item["shape"]) for item in compensated)
        if base_total > 0:
            info["volumeDeltaPct"] = round_number((new_total - base_total) / base_total * 100.0, 3)
        info["note"] = ("型腔/型芯侧壁已按 " + str(info["angleDeg"]) + "° 加拔模（中性面=分型面，"
                        "方向 ±Z）；拔模后产品体积变化 " + str(info["volumeDeltaPct"]) + "%")
    elif info["failedHalves"] > 0:
        if info.get("failedHalves") >= len(placed_products) * 2:
            info["note"] = ("拔模补偿未执行：产品在分型面上没有可加拔模的平面侧壁（"
                            + str(len(placed_products)) + " 个腔位），已回退未拔模几何")
            warnings.append(info["note"])
        else:
            info["note"] = "拔模补偿部分失败，失败侧已回退未拔模几何"
    info["elapsedMs"] = round_number((time.time() - started) * 1000.0, 0)
    timings["booleansMs"] += info["elapsedMs"]
    return compensated, info





def build_compensation_payload(design, plan, scale_factor, ejector_stats, draft_info):
    """
    汇总收缩与拔模补偿记录，供 machining-plan.json / assembly-report.json 使用
    """
    product = design.get("product") if isinstance(design.get("product"), dict) else {}
    design_comp = design.get("compensation") if isinstance(design.get("compensation"), dict) else {}
    shrinkage_pct = finite_number(product.get("shrinkagePct"), finite_number(design_comp.get("shrinkagePct"), 0.0))
    if abs(shrinkage_pct) < 1e-9 and scale_factor > 0:
        shrinkage_pct = (scale_factor - 1.0) * 100.0
    return {
        "mode": "uniform",
        "shrinkagePct": round_number(shrinkage_pct, 3),
        "scaleFactor": round_number(scale_factor, 6),
        "materialId": str(product.get("materialId") or ""),
        "note": ("型腔/型芯按 1 + 材料收缩率整体放大（uniform）；齿轮、异形件与玻纤取向件还需"
                 "非均匀收缩专项补偿，不能只靠整体放大"),
        "draft": draft_info if isinstance(draft_info, dict) else {},
        "ejectorPinTops": ejector_stats if isinstance(ejector_stats, dict) else {},
        "product": {
            "lengthMm": round_number(product.get("lengthMm"), 2),
            "widthMm": round_number(product.get("widthMm"), 2),
            "heightMm": round_number(product.get("heightMm"), 2),
            "draftMinDeg": round_number(product.get("draftMinDeg"), 2),
            "draftMeanDeg": round_number(product.get("draftMeanDeg"), 2),
        },
    }


def build_standard_components(cq, plan, layout, warnings, timings):
    """
    导柱/导套/回针/顶针/螺钉：按加工计划的头、颈、法兰、内孔、螺纹段建真实回转体

    全部优先用回转轮廓一次成形，减少布尔失败面；螺纹段用锯齿环简化（不自称真实螺纹）
    """
    started = time.time()
    components = []
    plates = {plate["id"]: plate for plate in layout["plates"]}
    core_plate = layout_plate_by_role(layout, "core")
    for index, pin in enumerate(plan.get("guidePins", [])):
        head_top = core_plate["zBottomMm"] if core_plate else 0.0
        shaft_dia = finite_number(pin.get("modelShaftDiaMm"), pin["diaMm"])
        fixed_length = core_plate["thicknessMm"] if core_plate else 0.0
        head_thickness = finite_number(pin.get("headThicknessMm"), 10.0)
        head_bottom = head_top - head_thickness
        shape = pin_with_head_solid(
            cq, pin["xMm"], pin["yMm"], head_bottom,
            finite_number(pin.get("headDiaMm"), 30.0) / 2.0, head_thickness,
            shaft_dia / 2.0, finite_number(pin.get("shaftLengthMm"), 95.0),
            neck_radius=finite_number(pin.get("neckDiaMm"), 0.0) / 2.0,
            neck_length=finite_number(pin.get("neckLengthMm"), 0.0),
            seat_radius=pin["diaMm"] / 2 if fixed_length else None, seat_length=fixed_length,
            chamfer=finite_number(pin.get("chamferMm"), 1.0),
            warnings=warnings, label="导柱 " + str(index + 1))
        if shape is None:
            head = solid_cylinder_between(cq, (pin["xMm"], pin["yMm"], head_bottom), (pin["xMm"], pin["yMm"], head_top),
                                          finite_number(pin.get("headDiaMm"), 30.0) / 2.0)
            fixed = solid_cylinder_between(cq, (pin["xMm"], pin["yMm"], head_top),
                                           (pin["xMm"], pin["yMm"], head_top + fixed_length),
                                           pin["diaMm"] / 2) if fixed_length else None
            shaft = solid_cylinder_between(cq, (pin["xMm"], pin["yMm"], head_top + fixed_length),
                                           (pin["xMm"], pin["yMm"], head_top + finite_number(pin.get("shaftLengthMm"), 95.0)),
                                           shaft_dia / 2.0)
            shape = fuse_solids(cq, [head, fixed, shaft] if fixed else [head, shaft], warnings, "导柱 " + str(index + 1))
        components.append(component_part(
            "guide-pin-" + str(index + 1),
            "导柱 " + str(pin["id"]) + " Φ" + str(round_number(pin["diaMm"], 1)) + "×"
            + str(round_number(finite_number(pin.get("shaftLengthMm"), 0) + head_thickness, 0)),
            "pin", MACHINING_PART_COLORS["pin"], shape, standard=True,
            explode={"xMm": 0.0, "yMm": 0.0, "zMm": round_number(layout["heightMm"] * 0.35, 2)},
        ))
    for index, bushing in enumerate(plan.get("guideBushings", [])):
        plate = plates.get(bushing["plateId"])
        if plate is None:
            continue
        head_thickness = min(finite_number(bushing.get("headThicknessMm"), 8.0), plate["thicknessMm"] * 0.5)
        body_length = max(1.0, plate["thicknessMm"] - head_thickness)
        outer_radius = finite_number(bushing.get("outerDiaMm"), 28.0) / 2.0
        head_radius = max(outer_radius + 0.5, finite_number(bushing.get("headDiaMm"), 36.0) / 2.0)
        bore_radius = max(0.5, finite_number(bushing.get("modelBoreDiaMm"), bushing["boreDiaMm"]) / 2.0)
        chamfer = max(0.2, min(finite_number(bushing.get("chamferMm"), 1.0), outer_radius - bore_radius - 0.5))
        z0 = plate["zBottomMm"]
        z1 = z0 + body_length
        z2 = plate["zTopMm"]
        profile = [
            (bore_radius, z0),
            (outer_radius - chamfer, z0),
            (outer_radius, z0 + chamfer),
            (outer_radius, z1),
            (head_radius, z1),
            (head_radius, z2 - chamfer),
            (head_radius - chamfer, z2),
            (bore_radius + chamfer, z2),
            (bore_radius, z2 - chamfer),
        ]
        shape = revolve_profile(cq, profile, warnings, "导套 " + str(index + 1))
        if shape is None:
            body = solid_cylinder_between(cq, (bushing["xMm"], bushing["yMm"], z0), (bushing["xMm"], bushing["yMm"], z1),
                                          outer_radius)
            head = solid_cylinder_between(cq, (bushing["xMm"], bushing["yMm"], z1), (bushing["xMm"], bushing["yMm"], z2),
                                          head_radius)
            blank = fuse_solids(cq, [body, head], warnings, "导套 " + str(index + 1))
            bore = solid_cylinder_between(cq, (bushing["xMm"], bushing["yMm"], z0 - 1.0),
                                          (bushing["xMm"], bushing["yMm"], z2 + 1.0), bore_radius)
            shape = cut_solids(blank, [bore], warnings, "导套 " + str(index + 1))
        else:
            shape = shape.translate(cq.Vector(bushing["xMm"], bushing["yMm"], 0.0))
        components.append(component_part(
            "guide-bushing-" + str(index + 1),
            "导套 " + str(bushing["id"]) + " Φ" + str(round_number(bushing.get("outerDiaMm"), 1))
            + " 法兰 Φ" + str(round_number(bushing.get("headDiaMm"), 1)),
            "pin", MACHINING_PART_COLORS["pin"], shape, standard=True,
            explode={"xMm": 0.0, "yMm": 0.0, "zMm": round_number(layout["heightMm"] * 0.3, 2)},
        ))
    for index, pin in enumerate(plan.get("returnPins", [])):
        bottom = None
        for plate_id in pin.get("plateIds", []):
            plate = plates.get(plate_id)
            if plate is not None:
                bottom = plate["zBottomMm"] if bottom is None else min(bottom, plate["zBottomMm"])
        if bottom is None:
            continue
        head_thickness = finite_number(pin.get("headThicknessMm"), 6.0)
        shaft_length = max(1.0, finite_number(pin.get("lengthMm"), 190.0) - head_thickness)
        shape = pin_with_head_solid(
            cq, pin["xMm"], pin["yMm"], bottom,
            finite_number(pin.get("headDiaMm"), 18.0) / 2.0, head_thickness,
            finite_number(pin.get("diaMm"), 14.0) / 2.0, shaft_length,
            chamfer=0.8, warnings=warnings, label="回针 " + str(pin["id"]))
        if shape is None:
            shape = solid_cylinder_between(cq, (pin["xMm"], pin["yMm"], bottom), (pin["xMm"], pin["yMm"], 0.0),
                                           finite_number(pin["diaMm"], 14.0) / 2.0)
        components.append(component_part(
            "return-pin-" + str(index + 1),
            "回针 " + str(pin["id"]) + " Φ" + str(round_number(pin["diaMm"], 1))
            + " 带头 Φ" + str(round_number(pin.get("headDiaMm"), 1)),
            "pin", MACHINING_PART_COLORS["pin"], shape, standard=True,
            explode={"xMm": 0.0, "yMm": 0.0, "zMm": round_number(-layout["heightMm"] * 0.3, 2)},
        ))
    for index, pin in enumerate(plan.get("ejectorPins", [])):
        head_plate = None
        for fit in pin.get("plateIds", []):
            if fit.get("fit") == "head-pocket":
                head_plate = plates.get(fit["plateId"])
        if head_plate is None:
            continue
        head_thickness = finite_number(pin.get("headThicknessMm"), 4.0)
        total_length = finite_number(pin["lengthMm"], 0.0)
        shape = pin_with_head_solid(
            cq, pin["xMm"], pin["yMm"], head_plate["zBottomMm"],
            finite_number(pin.get("headDiaMm"), 6.0) / 2.0, head_thickness,
            finite_number(pin["diaMm"], 4.0) / 2.0, max(1.0, total_length - head_thickness),
            # 顶面按产品型面修正后不再倒角，保证顶针顶面与产品接触面在容差内
            chamfer=0.0,
            warnings=warnings, label="顶针 " + str(pin["id"]))
        if shape is None:
            continue
        components.append(component_part(
            "ejector-pin-" + sanitize_part_id(str(pin["id"])),
            "顶针 " + str(pin["id"]) + " Φ" + str(round_number(pin["diaMm"], 1))
            + " 带头 Φ" + str(round_number(pin.get("headDiaMm"), 1)),
            "pin", MACHINING_PART_COLORS["pin"], shape, standard=True,
            explode={"xMm": 0.0, "yMm": 0.0, "zMm": round_number(-layout["heightMm"] * 0.4, 2)},
        ))
    for index, screw in enumerate(plan.get("screws", [])):
        from_plate = plates.get(screw["fromPlateId"])
        to_plate = plates.get(screw["toPlateId"])
        if from_plate is None or to_plate is None:
            continue
        downward = (to_plate["zBottomMm"] + to_plate["zTopMm"]) < (from_plate["zBottomMm"] + from_plate["zTopMm"])
        head_depth = finite_number(screw["headDepthMm"], 10.0)
        total_length = finite_number(screw["lengthMm"], 40.0)
        thread_radius = finite_number(screw["threadDiaMm"], 10.0) / 2.0
        head_radius = finite_number(screw["headDiaMm"], 16.0) / 2.0
        pitch = finite_number(screw.get("pitchMm"), max(0.8, thread_radius * 0.3))
        profile = threaded_screw_profile(head_radius, head_depth, thread_radius, total_length,
                                         finite_number(screw.get("threadLengthMm"), thread_radius * 3.0),
                                         pitch, tip_chamfer=max(0.3, thread_radius * 0.18))
        blank = revolve_profile(cq, profile, warnings, "螺钉 " + str(screw["id"]))
        if blank is not None:
            socket_radius = thread_radius * 0.9
            socket_depth = min(head_depth * 0.65, head_depth - 0.6)
            socket = solid_hex_prism(cq, 0.0, 0.0, -socket_depth - 0.5, socket_radius, socket_depth + 0.6)
            shape = cut_solids(blank, [socket], warnings, "螺钉 " + str(screw["id"]))
            if downward:
                shape = shape.translate(cq.Vector(screw["xMm"], screw["yMm"], from_plate["zTopMm"]))
            else:
                shape = transform_shape(cq, shape, angle_deg=180.0, axis_dir=(1.0, 0.0, 0.0),
                                        translate=(screw["xMm"], screw["yMm"], from_plate["zBottomMm"]))
        else:
            if downward:
                face = from_plate["zTopMm"]
                head = solid_cylinder_between(cq, (screw["xMm"], screw["yMm"], face - head_depth),
                                              (screw["xMm"], screw["yMm"], face), head_radius)
                shaft = solid_cylinder_between(cq, (screw["xMm"], screw["yMm"], face - total_length),
                                               (screw["xMm"], screw["yMm"], face - head_depth), thread_radius)
            else:
                face = from_plate["zBottomMm"]
                head = solid_cylinder_between(cq, (screw["xMm"], screw["yMm"], face),
                                              (screw["xMm"], screw["yMm"], face + head_depth), head_radius)
                shaft = solid_cylinder_between(cq, (screw["xMm"], screw["yMm"], face + head_depth),
                                               (screw["xMm"], screw["yMm"], face + total_length), thread_radius)
            shape = fuse_solids(cq, [head, shaft], warnings, "螺钉 " + str(screw["id"]))
        components.append(component_part(
            "screw-" + sanitize_part_id(str(screw["id"])),
            "内六角螺钉 " + str(screw["id"]) + " " + str(screw.get("spec") or ("M" + str(round_number(screw["threadDiaMm"], 0)))),
            "screw", MACHINING_PART_COLORS["screw"], shape, standard=True,
            explode={"xMm": 0.0, "yMm": 0.0, "zMm": round_number(layout["heightMm"] * 0.25, 2)},
        ))
    return components, time.time() - started


def sanitize_part_id(value):
    text = re.sub(r"[^0-9A-Za-z._-]+", "-", str(value or "")).strip("-")
    return text or "part"


def build_mechanism_components(cq, plan, layout, warnings):
    """
    滑块/斜顶机构实体：滑块体（切斜导柱孔与螺钉孔）、镶件、斜导柱（头+杆）、2 耐磨板、
    滑座、限位块、固定螺钉；斜顶杆/头、耐磨板。全部按加工计划公称尺寸建模，失败写 warning 不抛出
    """
    components = []
    for index, slider in enumerate(plan.get("sliders", [])):
        center = slider.get("center") or {}
        size = slider.get("bodySize") or {}
        direction = str(slider.get("direction") or "+Y")
        center_x = finite_number(center.get("xMm"))
        center_y = finite_number(center.get("yMm"))
        center_z = finite_number(center.get("zMm"))
        body_x = finite_number(size.get("xMm"), 40.0)
        body_y = finite_number(size.get("yMm"), 40.0)
        body_z = finite_number(size.get("zMm"), 30.0)
        body = solid_box_xyz(cq, center_x - body_x / 2.0, center_y - body_y / 2.0, center_z - body_z / 2.0,
                             center_x + body_x / 2.0, center_y + body_y / 2.0, center_z + body_z / 2.0)
        angle_pin = slider.get("anglePin") if isinstance(slider.get("anglePin"), dict) else {}
        line = angle_pin_line(angle_pin, direction)
        body_top = center_z + body_z / 2.0
        bore_radius = line["sliderBoreDiaMm"] / 2.0
        bore_start = line["pointAt"](body_top + bore_radius * abs(line["slope"]) + 1.0)
        bore_end = line["pointAt"](center_z - body_z / 2 - bore_radius * abs(line["slope"]) - 1.0)
        body = cut_solids(body, [solid_cylinder_between(cq, bore_start, bore_end, bore_radius)],
                          warnings, "滑块 " + str(slider.get("id")))
        # 固定螺钉孔：沉头 + 杆孔，螺钉实体装进去后不产生非预期重叠
        screw_tools = []
        for screw in slider.get("screws", []):
            sx = finite_number(screw.get("xMm"))
            sy = finite_number(screw.get("yMm"))
            sz = finite_number(screw.get("zMm"), body_top)
            screw_tools.append(solid_cylinder_between(cq, (sx, sy, body_top + 0.5), (sx, sy, sz - 20.0), 4.2))
            screw_tools.append(solid_cylinder_between(cq, (sx, sy, body_top + 0.5), (sx, sy, sz - 5.0), 6.8))
        if screw_tools:
            body = cut_solids(body, screw_tools, warnings, "滑块螺钉孔 " + str(slider.get("id")))
        components.append(component_part(
            "slider-" + str(index + 1),
            "滑块体 " + str(slider.get("id")),
            "slider", MACHINING_PART_COLORS["slider"], body, standard=True,
            explode={"xMm": slider["axis"][0] * 60, "yMm": slider["axis"][1] * 60, "zMm": 0.0},
        ))
        radius = angle_pin["diaMm"] / 2
        lead = angle_pin["leadMm"]
        pin_top = line["pointAt"](angle_pin["pinSeatZmm"])
        pin_bottom = line["pointAt"](angle_pin["pinTipZmm"])
        shoulder = line["pointAt"](angle_pin["pinTipZmm"] + angle_pin["openingSign"] * lead
                                   * math.cos(math.radians(angle_pin["angleDeg"])))
        shaft = solid_cylinder_between(cq, pin_top, shoulder, radius)
        tip = solid_cone_between(cq, shoulder, pin_bottom, radius, radius - lead)
        head = solid_cylinder_between(cq, line["pointAt"](angle_pin["headTopZmm"]),
                                      pin_top, line["headDiaMm"] / 2.0)
        pin_shape = fuse_solids(cq, [shaft, head, tip], warnings, "斜导柱 " + str(slider.get("id")))
        if pin_shape is None:
            pin_shape = shaft
        components.append(component_part(
            "slider-" + str(index + 1) + "-angle-pin",
            "斜导柱 " + str(slider.get("id")) + " Φ" + str(round_number(finite_number(angle_pin.get("diaMm"), 16.0), 1))
            + " " + str(round_number(finite_number(angle_pin.get("angleDeg"), 15.0), 1)) + "°",
            "slider", MACHINING_PART_COLORS["slider"], pin_shape, standard=True,
            explode={"xMm": 0.0, "yMm": 0.0, "zMm": round_number(layout["heightMm"] * 0.2, 2)},
        ))
        for wear_index, wear in enumerate(slider.get("wearPlates", [])):
            wear_center = wear.get("center") or {}
            wx = finite_number(wear_center.get("xMm"), center_x)
            wy = finite_number(wear_center.get("yMm"), center_y)
            wz = finite_number(wear_center.get("zMm"), center_z)
            wear_shape = solid_box_xyz(cq, wx - finite_number(wear.get("xMm"), 30.0) / 2.0,
                                       wy - finite_number(wear.get("yMm"), 6.0) / 2.0,
                                       wz - finite_number(wear.get("zMm"), 20.0) / 2.0,
                                       wx + finite_number(wear.get("xMm"), 30.0) / 2.0,
                                       wy + finite_number(wear.get("yMm"), 6.0) / 2.0,
                                       wz + finite_number(wear.get("zMm"), 20.0) / 2.0)
            components.append(component_part(
                "slider-" + str(index + 1) + "-wear-" + str(wear_index + 1),
                "滑块耐磨板 " + str(slider.get("id")) + " #" + str(wear_index + 1),
                "slider", MACHINING_PART_COLORS["slider"], wear_shape, standard=True,
            ))
        seat = slider.get("seat") if isinstance(slider.get("seat"), dict) else None
        if seat:
            seat_center = seat.get("center") or {}
            sx = finite_number(seat_center.get("xMm"), center_x)
            sy = finite_number(seat_center.get("yMm"), center_y)
            sz = finite_number(seat_center.get("zMm"), center_z - body_z / 2.0)
            seat_shape = solid_box_xyz(cq, sx - finite_number(seat.get("xMm"), 20.0) / 2.0,
                                       sy - finite_number(seat.get("yMm"), 30.0) / 2.0,
                                       sz - finite_number(seat.get("zMm"), 10.0) / 2,
                                       sx + finite_number(seat.get("xMm"), 20.0) / 2.0,
                                       sy + finite_number(seat.get("yMm"), 30.0) / 2.0,
                                       sz + finite_number(seat.get("zMm"), 10.0) / 2)
            components.append(component_part(
                "slider-" + str(index + 1) + "-seat",
                "滑块滑座 " + str(slider.get("id")),
                "slider", MACHINING_PART_COLORS["slider"], seat_shape, standard=True,
            ))
        stop = slider.get("stopBlock") if isinstance(slider.get("stopBlock"), dict) else None
        if stop:
            stop_center = stop.get("center") or {}
            sx = finite_number(stop_center.get("xMm"), center_x)
            sy = finite_number(stop_center.get("yMm"), center_y)
            sz = finite_number(stop_center.get("zMm"), center_z)
            stop_shape = solid_box_xyz(cq, sx - finite_number(stop.get("xMm"), 30.0) / 2.0,
                                       sy - finite_number(stop.get("yMm"), 24.0) / 2.0,
                                       sz - finite_number(stop.get("zMm"), 12.0) / 2.0,
                                       sx + finite_number(stop.get("xMm"), 30.0) / 2.0,
                                       sy + finite_number(stop.get("yMm"), 24.0) / 2.0,
                                       sz + finite_number(stop.get("zMm"), 12.0) / 2.0)
            components.append(component_part(
                "slider-" + str(index + 1) + "-stop",
                "滑块限位块 " + str(slider.get("id")),
                "slider", MACHINING_PART_COLORS["slider"], stop_shape, standard=True,
            ))
        insert_geo = slider.get("insert") if isinstance(slider.get("insert"), dict) else None
        if insert_geo and insert_geo.get("modeled", True):
            start = insert_geo.get("startMm") or {}
            end = insert_geo.get("endMm") or {}
            start_point = (finite_number(start.get("xMm")), finite_number(start.get("yMm")),
                           finite_number(start.get("zMm")))
            end_point = (finite_number(end.get("xMm")), finite_number(end.get("yMm")),
                         finite_number(end.get("zMm")))
            if insert_geo.get("segments"):
                insert_shape = side_core_shape(cq, insert_geo)
            else:
                insert_shape = solid_cylinder_between(cq, start_point, end_point,
                                                      finite_number(insert_geo.get("diaMm"), 8.0) / 2.0)
            components.append(component_part(
                "slider-" + str(index + 1) + "-insert",
                "滑块镶件 " + str(slider.get("id")) + " Φ" + str(round_number(finite_number(insert_geo.get("diaMm"), 8.0), 1)),
                "slider", MACHINING_PART_COLORS["slider"], insert_shape, standard=True,
            ))
        for screw_index, screw in enumerate(slider.get("screws", [])):
            sx = finite_number(screw.get("xMm"))
            sy = finite_number(screw.get("yMm"))
            sz = finite_number(screw.get("zMm"), body_top)
            shaft = solid_cylinder_between(cq, (sx, sy, sz - 5.0), (sx, sy, sz - 20.0), 4.0)
            head = solid_cylinder_between(cq, (sx, sy, sz), (sx, sy, sz - 5.0), 6.5)
            head = cut_solids(head, [solid_hex_prism(cq, sx, sy, sz - 3.5, 6 / math.sqrt(3), 4.0)],
                              warnings, "滑块螺钉内六角")
            screw_shape = fuse_solids(cq, [shaft, head], warnings, "滑块螺钉 " + str(screw.get("id")))
            components.append(component_part(
                "slider-" + str(index + 1) + "-screw-" + str(screw_index + 1),
                "滑块螺钉 " + str(slider.get("id")) + " #" + str(screw_index + 1),
                "screw", MACHINING_PART_COLORS["screw"], screw_shape if screw_shape is not None else shaft,
                standard=True,
            ))
    for index, lifter in enumerate(plan.get("lifters", [])):
        body = lifter.get("body") or {}
        head_center = body.get("center") or {}
        bottom_center = body.get("bottomCenter") or {}
        pin = lifter.get("lifterPin") or {}
        head_x = finite_number(body.get("xMm"), 30.0)
        head_y = finite_number(body.get("yMm"), 30.0)
        head_z = finite_number(body.get("zMm"), 12.0)
        rod_radius = finite_number(pin.get("diaMm"), 10.0) / 2.0
        rod_bottom = (finite_number(bottom_center.get("xMm")), finite_number(bottom_center.get("yMm")),
                      finite_number(bottom_center.get("zMm")))
        rod_top = (finite_number(head_center.get("xMm")), finite_number(head_center.get("yMm")),
                   finite_number(head_center.get("zMm")))
        offset = head_z / 2 * math.tan(math.radians(lifter["angleDeg"]))
        rod_top = (rod_top[0] - lifter["axis"][0] * offset, rod_top[1] - lifter["axis"][1] * offset, rod_top[2])
        rod = solid_cylinder_between(cq, rod_bottom, rod_top, rod_radius)
        if rod is not None:
            # 杆底磨平以贴合顶针板上表面。
            lower = solid_box_xyz(cq, rod_bottom[0] - 2 * rod_radius, rod_bottom[1] - 2 * rod_radius,
                                  rod_bottom[2] - 2 * rod_radius, rod_bottom[0] + 2 * rod_radius,
                                  rod_bottom[1] + 2 * rod_radius, rod_bottom[2])
            rod = cut_solids(rod, [lower], warnings, "斜顶杆底面")
        head = lifter_prism(cq, lifter, -head_z)
        rod_head = fuse_solids(cq, [rod, head], warnings, "斜顶杆与头部")
        components.append(component_part(
            "lifter-" + str(index + 1) + "-rod",
            "斜顶杆/头 " + str(lifter.get("id")) + " " + str(round_number(finite_number(lifter.get("angleDeg"), 5.0), 1)) + "°",
            "slider", MACHINING_PART_COLORS["slider"], rod_head, standard=True,
            explode={"xMm": -30.0 if "X" in str(lifter.get("direction")) else 0.0,
                     "yMm": -30.0 if "Y" in str(lifter.get("direction")) else 0.0,
                     "zMm": round_number(-layout["heightMm"] * 0.25, 2)},
        ))
        wear = lifter.get("wearPlate") if isinstance(lifter.get("wearPlate"), dict) else None
        if wear:
            wear_center = wear.get("center") or {}
            wx = finite_number(wear_center.get("xMm"), rod_top[0])
            wy = finite_number(wear_center.get("yMm"), rod_top[1])
            wz = finite_number(wear_center.get("zMm"), rod_top[2])
            wear_shape = solid_box_xyz(cq, wx - finite_number(wear.get("xMm"), 30.0) / 2.0,
                                       wy - finite_number(wear.get("yMm"), 6.0) / 2.0,
                                       wz - finite_number(wear.get("zMm"), 20.0) / 2.0,
                                       wx + finite_number(wear.get("xMm"), 30.0) / 2.0,
                                       wy + finite_number(wear.get("yMm"), 6.0) / 2.0,
                                       wz + finite_number(wear.get("zMm"), 20.0) / 2.0)
            components.append(component_part(
                "lifter-" + str(index + 1) + "-wear",
                "斜顶耐磨板 " + str(lifter.get("id")),
                "slider", MACHINING_PART_COLORS["slider"], wear_shape, standard=True,
            ))
    return components


def build_hot_runner_accessory_components(cq, plan, warnings):
    """
    热流道附件实体：热电偶（铠装杆 + 六角头）、接线盒（带安装孔与电缆孔）
    """
    components = []
    hot = plan.get("hotRunner") if isinstance(plan.get("hotRunner"), dict) else {}
    if not hot.get("enabled"):
        return components
    for index, thermocouple in enumerate(hot.get("thermocouples", [])):
        shaft_top = finite_number(thermocouple.get("zTopMm"), 0.0)
        shaft_bottom = finite_number(thermocouple.get("zBottomMm"), shaft_top - 20.0)
        tx = finite_number(thermocouple.get("xMm"))
        ty = finite_number(thermocouple.get("yMm"))
        radius = finite_number(thermocouple.get("diaMm"), 6.0) / 2.0
        shaft = solid_cylinder_between(cq, (tx, ty, shaft_top), (tx, ty, shaft_bottom), radius)
        head = solid_hex_prism(cq, tx, ty, shaft_top, finite_number(thermocouple.get("headDiaMm"), 10.0) / 2, 6.0)
        shape = fuse_solids(cq, [shaft, head], warnings, "热电偶")
        components.append(component_part(
            "hot-runner-thermocouple-" + str(index + 1),
            "热电偶 " + str(thermocouple.get("id")),
            "hot-runner", MACHINING_PART_COLORS["hot-runner"], shape, standard=True,
            explode={"xMm": 0.0, "yMm": 0.0, "zMm": round_number(180.0, 2)},
        ))
    connector_box = hot.get("connectorBox") if isinstance(hot.get("connectorBox"), dict) else None
    if connector_box:
        box_x = finite_number(connector_box.get("xMm"))
        box_y = finite_number(connector_box.get("yMm"))
        width = finite_number(connector_box.get("widthMm"), 120.0)
        length = finite_number(connector_box.get("lengthMm"), 80.0)
        height = finite_number(connector_box.get("heightMm"), 40.0)
        bottom = finite_number(connector_box.get("zBottomMm"), connector_box.get("zMm", 0.0) - height / 2.0)
        shape = solid_box_xyz(cq, box_x - width / 2.0, box_y - length / 2.0, bottom,
                              box_x + width / 2.0, box_y + length / 2.0, bottom + height)
        tools = []
        for hole in connector_box.get("mountHoles", []):
            tools.append(solid_cylinder_between(
                cq, (hole["xMm"], hole["yMm"], bottom + height + 0.5),
                (hole["xMm"], hole["yMm"], bottom - 0.5),
                finite_number(hole.get("diaMm"), 6.6) / 2.0))
        # 电缆入口：朝 A 板方向开两个过线孔
        for cable_index in range(2):
            tools.append(solid_cylinder_between(
                cq, (box_x - width / 2.0 + 24.0 + cable_index * 28.0, box_y - length / 2.0 - 0.5, bottom + height / 2.0),
                (box_x - width / 2.0 + 24.0 + cable_index * 28.0, box_y - length / 2.0 + 12.0, bottom + height / 2.0),
                5.0))
        shape = cut_solids(shape, tools, warnings, "热流道接线盒")
        components.append(component_part(
            "hot-runner-connector-box",
            "热流道接线盒 " + str(connector_box.get("pins", 12)) + " 位",
            "hot-runner", MACHINING_PART_COLORS["hot-runner"], shape, standard=True,
            explode={"xMm": 0.0, "yMm": round_number(60.0, 2), "zMm": round_number(40.0, 2)},
        ))
    return components


def build_cooling_accessory_components(cq, plan, warnings):
    """
    冷却附件实体：隔水片（插板）、喷泉管（外管 + 内管）、集水块（带接口孔的块体）
    """
    components = []
    cooling = plan.get("cooling") if isinstance(plan.get("cooling"), dict) else {}
    for circuit in cooling.get("circuits", []):
        for index, hole in enumerate(circuit.get("baffles", [])):
            top = finite_number(hole.get("zTopMm"), 0.0)
            bottom = finite_number(hole.get("zBottomMm"), top - 50.0)
            dia = finite_number(hole.get("diaMm"), 8.0)
            thickness = 3.0
            shape = solid_box_xyz(cq, hole["xMm"] - dia / 2.0 + 0.4, hole["yMm"] - thickness / 2.0, bottom,
                                  hole["xMm"] + dia / 2.0 - 0.4, hole["yMm"] + thickness / 2.0, top)
            components.append(component_part(
                "cooling-baffle-" + str(index + 1) + "-" + sanitize_part_id(str(circuit.get("id"))),
                "隔水片 " + str(hole.get("id")),
                "cooling", MACHINING_PART_COLORS["cooling"], shape, standard=True, opacity=0.9,
            ))
        for index, hole in enumerate(circuit.get("bubblers", [])):
            top = finite_number(hole.get("zTopMm"), 0.0)
            bottom = finite_number(hole.get("zBottomMm"), top - 50.0)
            dia = finite_number(hole.get("diaMm"), 8.0)
            outer = solid_cylinder_between(cq, (hole["xMm"], hole["yMm"], bottom), (hole["xMm"], hole["yMm"], top),
                                           max(1.0, dia / 2.0 - 0.3))
            inner = solid_cylinder_between(cq, (hole["xMm"], hole["yMm"], bottom), (hole["xMm"], hole["yMm"], top - 2.0),
                                           max(0.8, dia * 0.3))
            shape = cut_solids(outer, [inner], warnings, "喷泉管通道")
            components.append(component_part(
                "cooling-bubbler-" + str(index + 1) + "-" + sanitize_part_id(str(circuit.get("id"))),
                "喷泉管 " + str(hole.get("id")),
                "cooling", MACHINING_PART_COLORS["cooling"], shape, standard=True, opacity=0.9,
            ))
    junction = cooling.get("junctionBlock") if isinstance(cooling.get("junctionBlock"), dict) else None
    if junction:
        x = finite_number(junction.get("xMm"))
        y = finite_number(junction.get("yMm"))
        z = finite_number(junction.get("zMm"))
        width = finite_number(junction.get("widthMm"), 140.0)
        length = finite_number(junction.get("lengthMm"), 45.0)
        height = finite_number(junction.get("heightMm"), 30.0)
        shape = solid_box_xyz(cq, x - width / 2.0, y - length / 2.0, z - height / 2.0,
                              x + width / 2.0, y + length / 2.0, z + height / 2.0)
        tools = []
        for port in junction.get("ports", []):
            px = finite_number(port.get("xMm"))
            pz = finite_number(port.get("zMm"), z)
            tools.append(solid_cylinder_between(cq, (px, y + length / 2.0 + 0.5, pz),
                                                (px, y + length / 2.0 - 18.0, pz), 6.5))
        shape = cut_solids(shape, tools, warnings, "集水块")
        components.append(component_part(
            "cooling-junction-block",
            "集水块 " + str(len(junction.get("ports", []))) + " 路接口",
            "cooling", MACHINING_PART_COLORS["cooling"], shape, standard=True, opacity=0.95,
            explode={"xMm": 0.0, "yMm": round_number(-80.0, 2), "zMm": 0.0},
        ))
    return components


def build_remaining_standard_components(cq, plan, layout, design, warnings):
    """
    弹簧/定位圈/浇口套/吊环/水嘴/堵头/支撑柱/销钉的真实几何

    几何尺寸来自加工计划（计划已合并设计数据），缺失字段回退现场推导；失败写 warning 不抛出
    """
    components = []
    support = layout_plate_by_role(layout, "support")
    ejector_top = layout_plate_by_role(layout, "ejector", contains="ejector-plate")
    if ejector_top is None:
        ejector_top = layout_plate_by_role(layout, "ejector")
    top_clamp = top_clamp_plate(layout)
    bottom_clamp = bottom_clamp_plate(layout)
    for index, spring in enumerate(plan.get("springs", [])):
        if support is None or ejector_top is None:
            break
        gap = support["zBottomMm"] - ejector_top["zTopMm"]
        if gap <= 2.0:
            gap = 20.0
        outer = finite_number(spring.get("outerDiaMm"), 25.0)
        wire = finite_number(spring.get("wireDiaMm"), 4.0)
        coils = int(clamp_number(finite_number(spring.get("coils"), 8), 3, 12))
        target_length = finite_number(spring.get("compressedLengthMm"), gap)
        installed = max(wire * 4.5, min(gap, target_length if target_length > 0 else gap))
        z_bottom = ejector_top["zTopMm"] + max(0.0, (gap - installed) / 2.0)
        shape = helix_spring_solid(cq, spring["xMm"], spring["yMm"], z_bottom, outer, wire,
                                   installed, coils, warnings, "弹簧 " + str(spring["id"]),
                                   seated=plan.get("profiled", False))
        if shape is None:
            if plan.get("profiled"):
                raise AssemblyError("无法形成复位弹簧，请检查座间距、圈数和线径")
            continue
        if plan.get("profiled"):
            box = shape.BoundingBox()
            if max(abs(box.zmin - ejector_top["zTopMm"]), abs(box.zmax - support["zBottomMm"])) > 0.01:
                raise AssemblyError("复位弹簧未贴合两座面，请复核安装高度")
        components.append(component_part(
            "spring-" + str(index + 1),
            "复位弹簧 " + str(spring["id"]) + " Φ" + str(round_number(outer, 1)) + "×"
            + str(round_number(finite_number(spring.get("freeLengthMm"), 0), 0)),
            "pin", MACHINING_PART_COLORS["pin"], shape, standard=True,
            explode={"xMm": 0.0, "yMm": 0.0, "zMm": round_number(-layout["heightMm"] * 0.3, 2)},
        ))
    ring = plan.get("locatingRing")
    if ring and top_clamp:
        top_z = top_clamp["zTopMm"]
        thickness = finite_number(ring.get("thicknessMm"), finite_number(ring.get("heightMm"), 10.0))
        outer_radius = finite_number(ring.get("outerDiaMm"), 100.0) / 2.0
        inner_radius = max(4.0, finite_number(ring.get("innerDiaMm"), 40.0) / 2.0)
        seat_depth = finite_number(ring.get("seatDepthMm"), 5.0)
        sprue_bushing = plan.get("sprueBushing") or {}
        sprue_flange_radius = finite_number(sprue_bushing.get("flangeDiaMm"), 0.0) / 2.0
        boss_inner = max(inner_radius + 2.0, sprue_flange_radius + 0.4)
        boss_inner = min(boss_inner, outer_radius - 3.0)
        chamfer = max(0.5, min(2.0, outer_radius * 0.03))
        z0 = top_z - seat_depth
        z1 = top_z
        z2 = top_z + thickness
        profile = [
            (inner_radius, z2),
            (outer_radius - chamfer, z2),
            (outer_radius, z2 - chamfer),
            (outer_radius, z1),
            (outer_radius, z0),
            (boss_inner, z0),
            (boss_inner, z1),
            (inner_radius, z1),
        ]
        shape = revolve_profile(cq, profile, warnings, "定位圈")
        if shape is None:
            blank = solid_cylinder_between(cq, (0.0, 0.0, z0), (0.0, 0.0, z2), outer_radius)
            hole = solid_cylinder_between(cq, (0.0, 0.0, z0 - 1.0), (0.0, 0.0, z2 + 1.0), inner_radius)
            shape = cut_solids(blank, [hole], warnings, "定位圈")
        else:
            shape = shape.translate(cq.Vector(0.0, 0.0, 0.0))
        components.append(component_part(
            "locating-ring",
            "定位圈 Φ" + str(round_number(ring.get("outerDiaMm"), 0)) + "×"
            + str(round_number(thickness, 1)),
            "sprue", MACHINING_PART_COLORS["sprue"], shape, standard=True,
            explode={"xMm": 0.0, "yMm": 0.0, "zMm": round_number(layout["heightMm"] * 0.45, 2)},
        ))
    sprue = plan.get("sprue") or {}
    sprue_bushing = plan.get("sprueBushing") or {}
    if sprue_bushing:
        top_z = finite_number(sprue.get("topZmm"), 0.0)
        product_upper = finite_number((plan.get("product") or {}).get("upperHeightMm"), 0.0)
        bottom_z = top_z - max(10.0, finite_number(sprue_bushing.get("lengthMm"), top_z))
        if (plan.get("gating") or {}).get("type") != "direct":
            bottom_z = max(bottom_z, product_upper + 0.05)
        length = max(10.0, top_z - bottom_z)
        flange_thickness = min(finite_number(sprue_bushing.get("flangeThicknessMm"), 10.0), length * 0.6)
        body_radius = finite_number(sprue_bushing.get("outerDiaMm"), 24.0) / 2.0
        flange_radius = max(body_radius + 1.0, finite_number(sprue_bushing.get("flangeDiaMm"), 45.0) / 2.0)
        big_radius = finite_number(sprue.get("bigRadiusMm"), 4.0)
        small_radius = finite_number(sprue.get("smallRadiusMm"), 2.0)
        chamfer = max(0.5, min(2.0, flange_radius * 0.03))
        profile = [
            (big_radius, bottom_z),
            (body_radius - 0.8, bottom_z),
            (body_radius, bottom_z + 0.8),
            (body_radius, top_z - flange_thickness),
            (flange_radius - chamfer, top_z - flange_thickness),
            (flange_radius, top_z - flange_thickness + chamfer),
            (flange_radius, top_z - chamfer),
            (flange_radius - chamfer, top_z),
            (small_radius, top_z),
        ]
        shape = revolve_profile(cq, profile, warnings, "浇口套")
        if shape is None:
            body = solid_cylinder_between(cq, (0.0, 0.0, bottom_z), (0.0, 0.0, top_z - flange_thickness), body_radius)
            flange = solid_cylinder_between(cq, (0.0, 0.0, top_z - flange_thickness), (0.0, 0.0, top_z), flange_radius)
            blank = fuse_solids(cq, [body, flange], warnings, "浇口套")
            slope = (big_radius - small_radius) / length
            cone = solid_cone_between(cq, (0.0, 0.0, bottom_z - 0.5), (0.0, 0.0, top_z + 0.5),
                                      big_radius + slope / 2, small_radius - slope / 2)
            shape = cut_solids(blank, [cone], warnings, "浇口套")
        components.append(component_part(
            "sprue-bushing",
            str(sprue_bushing.get("type") or "A 型") + "浇口套 Φ" + str(round_number(sprue_bushing.get("outerDiaMm"), 0))
            + " 法兰 Φ" + str(round_number(sprue_bushing.get("flangeDiaMm"), 0)),
            "sprue", MACHINING_PART_COLORS["sprue"], shape, standard=True,
            explode={"xMm": 0.0, "yMm": 0.0, "zMm": round_number(layout["heightMm"] * 0.5, 2)},
        ))
    for index, bolt in enumerate(plan.get("eyeBolts", [])):
        plate = layout_plate_by_id(layout, bolt["plateId"])
        if plate is None:
            continue
        thread = finite_number(bolt.get("threadMm"), 16.0)
        thread_depth = clamp_number(thread * 1.25, 15.0, 30.0)
        ring_outer = finite_number(bolt.get("ringOuterDiaMm"), thread * 2.0)
        ring_wire = finite_number(bolt.get("ringThicknessMm"), thread * 0.3)
        shank_length = finite_number(bolt.get("shankLengthMm"), 10.0) + thread_depth
        stem_top = plate["zTopMm"] + max(4.0, shank_length - thread_depth)
        profile = threaded_fitting_profile(thread / 2.0, thread_depth, thread / 2.0, stem_top - plate["zTopMm"],
                                           max(1.2, thread * 0.16))
        stem = revolve_profile(cq, profile, warnings, "吊环 " + str(bolt["id"]))
        if stem is not None:
            stem = stem.translate(cq.Vector(bolt["xMm"], bolt["yMm"], plate["zTopMm"]))
        major = max(3.0, (ring_outer - ring_wire) / 2.0)
        try:
            ring_shape = cq.Solid.makeTorus(major, max(1.0, ring_wire / 2.0),
                                            cq.Vector(bolt["xMm"], bolt["yMm"], stem_top + major),
                                            cq.Vector(0, 1, 0))
        except Exception as exc:
            warnings.append("吊环 " + str(bolt["id"]) + " 环部生成失败：" + str(exc)[:120])
            ring_shape = None
        parts = [shape for shape in (stem, ring_shape) if shape is not None]
        shape = fuse_solids(cq, parts, warnings, "吊环 " + str(bolt["id"]))
        if len(parts) != 2 or not valid_body(shape) or len(shape.Solids()) != 1:
            raise AssemblyError("吊环杆与环部未形成单一实体 " + str(bolt["id"]))
        components.append(component_part(
            "eye-bolt-" + str(index + 1),
            "吊环螺钉 " + str(bolt["id"]) + " M" + str(round_number(thread, 0)),
            "screw", MACHINING_PART_COLORS["screw"], shape, standard=True,
            explode={"xMm": 0.0, "yMm": 0.0, "zMm": round_number(layout["heightMm"] * 0.4, 2)},
        ))
    half_width = layout["widthMm"] / 2.0
    fitting_lookup = {}
    for circuit in (plan.get("cooling") or {}).get("circuits", []):
        for key in ("inlet", "outlet"):
            end = circuit.get(key)
            if isinstance(end, dict):
                fitting_lookup[(circuit.get("id"), round_number(end.get("xMm"), 2), round_number(end.get("yMm"), 2))] = end
    for fitting in plan.get("waterFittings", []):
        end = fitting_lookup.get((fitting.get("circuitId"), round_number(fitting.get("xMm"), 2),
                                 round_number(fitting.get("yMm"), 2)))
        if end is None:
            continue
        face = str(end.get("face") or "-X")
        slope = 1.0 if face == "+X" else -1.0
        thread_radius = finite_number(fitting.get("threadDiaMm"), 13.16) / 2.0
        body_radius = finite_number(fitting.get("bodyDiaMm"), 16.0) / 2.0
        total_length = max(12.0, finite_number(fitting.get("lengthMm"), 24.0))
        thread_depth = max(6.0, finite_number(end.get("boreDepthMm"), 12.0))
        hex_across = finite_number(fitting.get("hexMm"), 17.0)
        profile = threaded_fitting_profile(thread_radius, thread_depth, body_radius,
                                          total_length, max(1.0, thread_radius * 0.28))
        blank = revolve_profile(cq, profile, warnings, "水嘴 " + str(fitting["id"]))
        if blank is not None:
            hex_radius = hex_across / math.sqrt(3)
            hex_height = max(5.0, min(10.0, total_length * 0.4))
            nut = solid_hex_prism(cq, 0.0, 0.0, 0.4, hex_radius, hex_height)
            blank = blank.fuse(nut)
            circuit_dia = next((item["diaMm"] for item in plan["cooling"]["circuits"]
                                if item["id"] == fitting["circuitId"]), 0)
            bore = min(circuit_dia / 2, body_radius - 1.5, thread_radius - 1.0)
            if bore <= 0:
                raise AssemblyError("水嘴流道或最小壁厚无效 " + str(fitting["id"]))
            tool = solid_cylinder_between(cq, (0, 0, -thread_depth - 1), (0, 0, total_length + 1), bore)
            shape = blank.cut(tool)
            if (not valid_body(shape) or len(shape.Solids()) != 1 or
                    abs(shape_volume(blank) - shape_volume(shape) -
                        math.pi * bore ** 2 * (total_length + thread_depth)) > 1e-3):
                raise AssemblyError("水嘴通孔切除校核失败 " + str(fitting["id"]))
            fitting["modelBoreDiaMm"] = round_number(bore * 2, 4)
            shape = transform_shape(cq, shape, angle_deg=90.0 * slope, axis_dir=(0.0, 1.0, 0.0),
                                    translate=(slope * half_width, end.get("yMm", 0.0), end.get("zMm", 0.0)))
        else:
            raise AssemblyError("无法构造水嘴回转轮廓 " + str(fitting["id"]))
        components.append(component_part(
            "water-fitting-" + sanitize_part_id(str(fitting["id"])),
            "水嘴 " + str(fitting["id"]) + " " + str(fitting.get("spec") or "") + " Φ"
            + str(round_number(thread_radius * 2.0, 1)),
            "cooling", MACHINING_PART_COLORS["cooling"], shape, standard=True,
            explode={"xMm": round_number(slope * 30.0, 2), "yMm": 0.0, "zMm": 0.0}, opacity=0.9,
        ))
    for circuit in (plan.get("cooling") or {}).get("circuits", []):
        for index, hole in enumerate(circuit.get("plugHoles", [])):
            face = str(hole.get("face") or "-X")
            slope = 1.0 if face == "+X" else -1.0
            thread_radius = finite_number(hole.get("threadDiaMm"), 13.16) / 2.0
            total_length = max(5.0, finite_number((plan.get("water") or {}).get("plugLengthMm"), 10.0))
            profile = threaded_plug_profile(thread_radius, total_length,
                                            max(0.8, thread_radius * 0.2), total_length * 0.55)
            blank = revolve_profile(cq, profile, warnings, "堵头 " + str(circuit.get("id")))
            if blank is not None:
                socket_radius = thread_radius * 0.9
                socket = solid_hex_prism(cq, 0.0, 0.0, -total_length * 0.6 - 0.5, socket_radius,
                                         total_length * 0.6 + 0.6)
                shape = cut_solids(blank, [socket], warnings, "堵头 " + str(circuit.get("id")))
                shape = transform_shape(cq, shape, angle_deg=90.0 * slope, axis_dir=(0.0, 1.0, 0.0),
                                        translate=(slope * half_width, hole.get("yMm", 0.0), hole.get("zMm", 0.0)))
            else:
                shape = solid_cylinder_between(cq, (slope * half_width, hole.get("yMm", 0.0), hole.get("zMm", 0.0)),
                                               (slope * (half_width - total_length), hole.get("yMm", 0.0),
                                                hole.get("zMm", 0.0)), thread_radius)
            components.append(component_part(
                "water-plug-" + sanitize_part_id(str(circuit.get("id"))) + "-" + str(index + 1).zfill(2),
                "水路堵头 " + str(circuit.get("id")) + " #" + str(index + 1) + " Φ"
                + str(round_number(thread_radius * 2.0, 1)),
                "cooling", MACHINING_PART_COLORS["cooling"], shape, standard=True,
                explode={"xMm": round_number(slope * 20.0, 2), "yMm": 0.0, "zMm": 0.0}, opacity=0.9,
            ))
    for index, pillar in enumerate(plan.get("supportPillars", [])):
        plate = layout_plate_by_id(layout, (pillar.get("seatPlateIds") or [""])[0])
        if plate is None or bottom_clamp is None:
            continue
        seat_depth = finite_number(pillar.get("seatDepthMm"), 5.0)
        length = finite_number(pillar.get("lengthMm"), 100.0)
        radius = finite_number(pillar.get("diaMm"), 25.0) / 2.0
        profile = chamfered_shaft_profile(radius, 0.0, length, 0.8, 0.8)
        shape = revolve_profile(cq, profile, warnings, "支撑柱 " + str(pillar.get("id")))
        if shape is None:
            continue
        z_bottom = bottom_clamp["zTopMm"] - seat_depth
        if support is None or abs(z_bottom + length - support["zBottomMm"] - seat_depth) > 0.01:
            raise AssemblyError("支撑柱无法贴合两端沉台，请核对成品长度和座深")
        shape = shape.translate(cq.Vector(pillar["xMm"], pillar["yMm"], z_bottom))
        components.append(component_part(
            "support-pillar-" + str(index + 1),
            "支撑柱 " + str(pillar.get("id")) + " Φ" + str(round_number(pillar.get("diaMm"), 1))
            + "×" + str(round_number(length, 0)),
            "pin", MACHINING_PART_COLORS["pin"], shape, standard=True,
            explode={"xMm": 0.0, "yMm": 0.0, "zMm": round_number(-layout["heightMm"] * 0.15, 2)},
        ))
    for index, pin in enumerate(plan.get("dowelPins", [])):
        z_bottom = finite_number(pin.get("zBottomMm"), 0.0)
        z_top = finite_number(pin.get("zTopMm"), z_bottom + finite_number(pin.get("lengthMm"), 40.0))
        radius = finite_number(pin.get("diaMm"), 8.0) / 2.0
        chamfer = finite_number(pin.get("chamferMm"), 0.5)
        profile = chamfered_shaft_profile(radius, z_bottom, z_top, chamfer, chamfer)
        shape = revolve_profile(cq, profile, warnings, "销钉 " + str(pin.get("id")))
        if shape is None:
            continue
        shape = shape.translate(cq.Vector(pin["xMm"], pin["yMm"], 0.0))
        components.append(component_part(
            "dowel-pin-" + str(index + 1),
            "圆柱销 " + str(pin.get("id")) + " Φ" + str(round_number(pin.get("diaMm"), 1))
            + "×" + str(round_number(finite_number(pin.get("lengthMm")), 0)),
            "pin", MACHINING_PART_COLORS["pin"], shape, standard=True,
            explode={"xMm": 0.0, "yMm": 0.0, "zMm": round_number(layout["heightMm"] * 0.1, 2)},
        ))
    components.extend(build_mechanism_components(cq, plan, layout, warnings))
    hot_runner_accessories = build_hot_runner_accessory_components(cq, plan, warnings)
    components.extend(hot_runner_accessories)
    components.extend(build_cooling_accessory_components(cq, plan, warnings))
    hot_runner = plan.get("hotRunner") if isinstance(plan.get("hotRunner"), dict) else {}
    for manifold in hot_runner.get("manifolds", []) if isinstance(hot_runner, dict) else []:
        size = manifold.get("size") or {}
        center = manifold.get("center") or {}
        blank = solid_box_xyz(cq,
                              finite_number(center.get("xMm"), 0.0) - finite_number(size.get("xMm"), 200.0) / 2.0,
                              finite_number(center.get("yMm"), 0.0) - finite_number(size.get("yMm"), 200.0) / 2.0,
                              manifold["zBottomMm"],
                              finite_number(center.get("xMm"), 0.0) + finite_number(size.get("xMm"), 200.0) / 2.0,
                              finite_number(center.get("yMm"), 0.0) + finite_number(size.get("yMm"), 200.0) / 2.0,
                              manifold["zTopMm"])
        # 热流道分流板孔系：热浇口套/主浇口孔只开在上部，喷嘴座孔开在底面，
        # 中间保留阀针孔；避免把 24 mm 主浇口孔开穿导致喷嘴与分流板脱开或分流板被挖空
        manifold_bottom = finite_number(manifold.get("zBottomMm"), 0.0)
        manifold_top = finite_number(manifold.get("zTopMm"), manifold_bottom + 20.0)
        manifold_thickness = max(4.0, manifold_top - manifold_bottom)
        bore_radius = finite_number(manifold.get("sprueBoreDiaMm"), 24.0) / 2.0
        bore_depth = clamp_number(manifold_thickness * 0.4, 6.0, 14.0)
        manifold_cuts = []
        if bore_radius > 0.2:
            manifold_cuts.append(solid_cylinder_between(
                cq, (0.0, 0.0, manifold_top - bore_depth), (0.0, 0.0, manifold_top + 1.0), bore_radius))
        for valve_pin in manifold.get("valvePins", []):
            manifold_cuts.append(solid_cylinder_between(
                cq, (valve_pin["xMm"], valve_pin["yMm"], manifold.get("zBottomMm", 0.0) - 1.0),
                (valve_pin["xMm"], valve_pin["yMm"], manifold.get("zTopMm", 0.0) + 1.0),
                (finite_number(valve_pin.get("diaMm"), 3.0) + HOLE_CLEARANCE_MM) / 2.0))
        for nozzle in manifold.get("nozzles", []):
            # 热喷嘴座孔：在分流板底面开喷嘴让位孔，喷嘴顶面与孔壁单边 0.06 mm，属于导向定位配合
            seat_radius = finite_number(nozzle.get("diaMm"), 12.0) / 2.0 + 0.06
            manifold_cuts.append(solid_cylinder_between(
                cq, (nozzle["xMm"], nozzle["yMm"], finite_number(manifold.get("zBottomMm"), 0.0) - 0.5),
                (nozzle["xMm"], nozzle["yMm"], finite_number(manifold.get("zBottomMm"), 0.0) + 8.0),
                seat_radius))
        for thermocouple in hot_runner.get("thermocouples", []):
            if finite_number(thermocouple.get("xMm")) is None:
                continue
            tc_x = finite_number(thermocouple.get("xMm"), 0.0)
            tc_y = finite_number(thermocouple.get("yMm"), 0.0)
            half_x = finite_number(size.get("xMm"), 200.0) / 2.0
            half_y = finite_number(size.get("yMm"), 200.0) / 2.0
            if abs(tc_x) >= half_x + 0.01 or abs(tc_y) >= half_y + 0.01:
                continue
            manifold_cuts.append(solid_cylinder_between(
                cq, (tc_x, tc_y, manifold_top + 0.5),
                (tc_x, tc_y, thermocouple["zBottomMm"] - 0.5),
                finite_number(thermocouple.get("mountDiaMm"), thermocouple["diaMm"] + 0.4) / 2.0))
        manifold_shape = cut_solids(blank, manifold_cuts, warnings, "热流道分流板")
        components.append(component_part(
            "hot-runner-manifold-" + sanitize_part_id(str(manifold.get("id"))),
            "热流道分流板 " + str(manifold.get("id")),
            "hot-runner", MACHINING_PART_COLORS["hot-runner"], manifold_shape, standard=False,
            explode={"xMm": 0.0, "yMm": 0.0, "zMm": round_number(layout["heightMm"] * 0.15, 2)},
        ))
        for nozzle in manifold.get("nozzles", []):
            body = solid_cylinder_between(cq, (nozzle["xMm"], nozzle["yMm"], nozzle["zBottomMm"]),
                                          (nozzle["xMm"], nozzle["yMm"], nozzle["zTopMm"]),
                                          finite_number(nozzle.get("diaMm"), 12.0) / 2.0)
            pin_bore = solid_cylinder_between(cq, (nozzle["xMm"], nozzle["yMm"], nozzle["zBottomMm"] - 1.0),
                                              (nozzle["xMm"], nozzle["yMm"], nozzle["zTopMm"] + 1.0),
                                              finite_number(nozzle.get("boreDiaMm"), 3.16) / 2.0)
            nozzle_shape = cut_solids(body, [pin_bore], warnings, "热喷嘴 " + str(nozzle.get("id")))
            components.append(component_part(
                "hot-runner-manifold-" + sanitize_part_id(str(manifold.get("id"))) + "-nozzle-"
                + sanitize_part_id(str(nozzle.get("id"))),
                "热喷嘴 " + str(nozzle.get("id")),
                "hot-runner", MACHINING_PART_COLORS["hot-runner"], nozzle_shape, standard=True,
                explode={"xMm": 0.0, "yMm": 0.0, "zMm": round_number(layout["heightMm"] * 0.1, 2)},
            ))
        for valve_pin in manifold.get("valvePins", []):
            pin_shape = solid_cylinder_between(cq, (valve_pin["xMm"], valve_pin["yMm"], valve_pin["zBottomMm"]),
                                               (valve_pin["xMm"], valve_pin["yMm"], valve_pin["zTopMm"]),
                                               finite_number(valve_pin.get("diaMm"), 3.0) / 2.0)
            components.append(component_part(
                "hot-runner-manifold-" + sanitize_part_id(str(manifold.get("id"))) + "-valve-pin-"
                + sanitize_part_id(str(valve_pin.get("id"))),
                "阀针 " + str(valve_pin.get("id")),
                "hot-runner", MACHINING_PART_COLORS["hot-runner"], pin_shape, standard=True,
            ))
    for bushing in hot_runner.get("sprueBushings", []) if isinstance(hot_runner, dict) else []:
        outer_radius = finite_number(bushing.get("outerDiaMm"), 60.0) / 2.0
        bore_radius = finite_number(bushing.get("boreDiaMm"), 24.0) / 2.0
        blank = solid_cylinder_between(cq, (0.0, 0.0, bushing.get("zBottomMm", 0.0)),
                                       (0.0, 0.0, bushing.get("zTopMm", 0.0)), outer_radius)
        bore = solid_cylinder_between(cq, (0.0, 0.0, bushing.get("zBottomMm", 0.0) - 1.0),
                                      (0.0, 0.0, bushing.get("zTopMm", 0.0) + 1.0), bore_radius)
        bushing_shape = cut_solids(blank, [bore], warnings, "热浇口套")
        components.append(component_part(
            "hot-runner-sprue-bushing-" + sanitize_part_id(str(bushing.get("id"))),
            "热浇口套 " + str(bushing.get("id")),
            "hot-runner", MACHINING_PART_COLORS["hot-runner"], bushing_shape, standard=True,
            explode={"xMm": 0.0, "yMm": 0.0, "zMm": round_number(layout["heightMm"] * 0.2, 2)},
        ))
    del design
    return components


def tessellate_shape(shape, tolerance, angular=0.5):
    try:
        from solid_check import preview_mesh
    except ImportError as exc:
        raise ImportError("缺少网格校验模块，请同步安装匹配版本的 planb-cadquery。") from exc

    return preview_mesh(shape, tolerance, angular)


def standard_meta_fields(component):
    """
    装配 part 记录的标准件元数据：只回填已从加工计划/BOM 反查到的字段，缺失不补假值
    """
    if not component.get("standard"):
        return {}
    keys = ("code", "spec", "standardCode", "material", "hardness", "fit", "dataQuality",
            "geometry", "source", "standardCategory")
    fields = {}
    for key in keys:
        value = component.get(key)
        if value in (None, "", {}):
            continue
        fields[key] = value
    return fields


def build_preview_records(components, max_parts, max_triangles, warnings):
    priority = sorted(components, key=lambda item: PREVIEW_CATEGORY_PRIORITY.get(item["category"], 9))
    selected = priority[:max(1, max_parts)]
    if len(selected) < len(components):
        warnings.append("预览零件数 " + str(len(components)) + " 超过上限 " + str(max_parts)
                    + "，已按板块/镶件/产品/销类优先保留 " + str(len(selected)) + " 件（逐件模型与明细仍完整）")
    tolerance = 0.15
    angular = 0.5
    best = None
    for attempt in range(3):
        records = []
        total = 0
        for component in selected:
            try:
                vertices, indices = tessellate_shape(component.get("projectionShape", component["shape"]), tolerance, angular)
            except Exception as exc:
                warnings.append("零件 " + component["name"] + " 网格导出失败")
                continue
            triangle_count = len(indices) // 3
            if triangle_count <= 0:
                continue
            total += triangle_count
            category = component["category"]
            role = component.get("role") or infer_part_role(component.get("id"), component.get("name"), category)
            records.append({
                "id": component["id"],
                "name": component["name"],
                "category": category,
                "role": role,
                "color": component["color"],
                "visible": bool(component.get("visible", True)),
                "opacity": round_number(component.get("opacity", 1.0), 2),
                "explode": tidy_explode(component.get("explode"), category, role),
                "mesh": {"vertices": vertices, "indices": indices},
                **standard_meta_fields(component),
            })
        if best is None or total <= max_triangles or total < best["triangles"]:
            best = {"records": records, "triangles": total, "tolerance": tolerance}
        if MIN_PREVIEW_TRIANGLES <= total <= max_triangles:
            break
        if total > max_triangles:
            tolerance *= 2.0
            angular *= 1.35
        elif attempt == 0:
            tolerance *= 0.5
            angular *= 0.65
        else:
            break
    records = best["records"]
    total = best["triangles"]
    if total > max_triangles:
        # 保留优先零件的完整网格，逐面抽样会把封闭曲面变成破面。
        removed = []
        while records and total > max_triangles:
            part = records.pop()
            removed.append(part["id"])
            total -= len(part["mesh"]["indices"]) // 3
            warnings.append("预览三角预算不足，未显示 " + str(len(removed)) + " 件，详见完整三维装配模型。"
                        + "、".join(removed[:12]))
    if total < MIN_PREVIEW_TRIANGLES:
        warnings.append("预览三角总量仅 " + str(total) + " 个，低于建议的 " + str(MIN_PREVIEW_TRIANGLES)
                        + " 个，细化到容差 " + str(round_number(best["tolerance"] if best else tolerance, 2)))
    return records, total


def export_parts_and_manifest(cq, components, parts_dir, warnings, compensation=None):
    ensure_directory(parts_dir)
    compensation = compensation if isinstance(compensation, dict) else {}
    draft = compensation.get("draft") if isinstance(compensation.get("draft"), dict) else {}
    product_compensation = {
        "mode": compensation.get("mode", "uniform"),
        "shrinkagePct": compensation.get("shrinkagePct"),
        "scaleFactor": compensation.get("scaleFactor"),
        "draftAngleDeg": draft.get("angleDeg"),
        "draftApplied": bool(draft.get("applied")),
        "draftFaces": draft.get("facesAdded"),
    }
    manifest_parts = []
    file_entries = []
    for component in components:
        file_name = sanitize_part_id(component["id"]) + ".step"
        file_path = os.path.join(parts_dir, file_name)
        written = False
        try:
            cq.exporters.export(component["shape"], file_path)
            written = os.path.isfile(file_path) and os.path.getsize(file_path) > 100
        except Exception as exc:
                    warnings.append("零件 " + component["name"] + " 逐件模型导出失败")
        if not written:
                    warnings.append("零件 " + component["name"] + " 的逐件模型为空，已跳过文件登记")
        bbox = shape_bbox(component["shape"])
        volume = shape_volume(component["shape"])
        # 重读装配时零件顺序可能改变，用精确六界区分同名件及核实装配位置。
        bounds = component["shape"].BoundingBox()
        manifest_parts.append({
            "id": component["id"],
            "name": component["name"],
            "category": component["category"],
            "color": component["color"],
            "file": ("parts/" + file_name) if written else None,
            "boundsMm": [round_number(value, 4) for value in (bounds.xmin, bounds.ymin, bounds.zmin,
                                                                bounds.xmax, bounds.ymax, bounds.zmax)],
            "bbox": {
                "xMm": round_number(bbox["xMm"], 2),
                "yMm": round_number(bbox["yMm"], 2),
                "zMm": round_number(bbox["zMm"], 2),
            },
            "volumeMm3": round_number(volume, 2),
            "standard": bool(component.get("standard")),
            **projection_record(cq, component, parts_dir, file_name, warnings),
            **standard_meta_fields(component),
            **({"compensation": product_compensation}
               if str(component.get("category")) == "product" else {}),
        })
        if written:
            file_entries.append({"id": component["id"], "name": component["name"], "file": os.path.abspath(file_path)})
    return {"schema": PARTS_MANIFEST_SCHEMA, "compensation": compensation, "parts": manifest_parts}, file_entries


def write_xcaf_assembly_step(cq, components, name, path, warnings):
    if not components:
        raise AssemblyError("没有零件可写入命名装配模型")
    doc = TDocStd_Document(TCollection_ExtendedString("MDTV-XCAF"))
    shape_tool = XCAFDoc_DocumentTool.ShapeTool_s(doc.Main())
    color_tool = XCAFDoc_DocumentTool.ColorTool_s(doc.Main())
    root = shape_tool.NewShape()
    TDataStd_Name.Set_s(root, TCollection_ExtendedString("iuniva 模具 " + str(name)))
    colors = {}
    for component in components:
        try:
            label = shape_tool.AddShape(component["shape"].wrapped, False)
            TDataStd_Name.Set_s(label, TCollection_ExtendedString(component["name"]))
            color_hex = str(component.get("color") or "#7f8c9b").lstrip("#")
            if color_hex not in colors:
                colors[color_hex] = Quantity_Color(int(color_hex[0:2], 16) / 255.0, int(color_hex[2:4], 16) / 255.0,
                                                    int(color_hex[4:6], 16) / 255.0, Quantity_TOC_RGB)
            color_tool.SetColor(label, colors[color_hex], XCAFDoc_ColorType.XCAFDoc_ColorGen)
            shape_tool.AddComponent(root, label, cq.Location(cq.Vector(0, 0, 0)).wrapped)
        except Exception as exc:
                warnings.append("零件 " + component["name"] + " 写入命名装配失败")
    try:
        shape_tool.UpdateAssemblies()
    except Exception as exc:
            warnings.append("命名装配更新失败")
    writer = STEPCAFControl_Writer()
    writer.SetColorMode(True)
    writer.SetNameMode(True)
    try:
        Interface_Static.SetCVal_s("write.step.unit", "MM")
    except Exception:
        pass
    if writer.Transfer(doc, STEPControl_StepModelType.STEPControl_AsIs) is not True:
            raise AssemblyError("命名装配导出失败")
    status = writer.Write(path)
    if not os.path.isfile(path) or os.path.getsize(path) < 500:
            raise AssemblyError("命名装配导出为空（状态 " + str(status) + "）")
    restore_step_utf8(path, [component["name"] for component in components], warnings)
    return path


def restore_step_utf8(path, component_names, warnings):
    try:
        with open(path, "rb") as handle:
            raw = handle.read()
        text = raw.decode("utf-8")
        recovered = text.encode("latin-1").decode("utf-8")
        with open(path, "w", encoding="utf-8") as handle:
            handle.write(recovered)
        return True
    except (UnicodeDecodeError, UnicodeEncodeError) as exc:
                    warnings.append("三维模型中的中文零件名还原失败，已改用注释补充零件名")
    except Exception as exc:
                    warnings.append("三维模型中的中文零件名还原异常")
    try:
        with open(path, "r", encoding="utf-8", errors="replace") as handle:
            text = handle.read()
        names = [str(name or "").strip() for name in component_names if str(name or "").strip()]
        legend = "/* 组件名称（UTF-8 注释）：" + "；".join(names[:120]) + " */\n"
        if "DATA;" in text:
            text = text.replace("DATA;", "DATA;\n" + legend, 1)
            with open(path, "w", encoding="utf-8") as handle:
                handle.write(text)
            return True
    except Exception as exc:
                    warnings.append("三维模型中的中文零件名注释补充失败")
    return False


def collect_projected_edges(shape, deflection=0.35):
    polylines = []
    try:
        explorer = TopExp_Explorer(shape, TopAbs_EDGE)
        while explorer.More():
            edge = TopoDS.Edge_s(explorer.Current())
            try:
                curve = BRepAdaptor_Curve(edge)
                discretizer = GCPnts_QuasiUniformDeflection(curve, deflection)
                if discretizer.IsDone() and discretizer.NbPoints() >= 2:
                    points = []
                    for index in range(1, discretizer.NbPoints() + 1):
                        point = discretizer.Value(index)
                        points.append((point.X(), point.Y()))
                    polylines.append(points)
            except Exception:
                pass
            explorer.Next()
    except Exception:
        return polylines
    return polylines


def write_polylines_svg(polylines, name, layout, part_count, path):
    points = [point for polyline in polylines for point in polyline]
    if not points:
                raise AssemblyError("真实投影没有可用线段")
    min_x = min(point[0] for point in points)
    max_x = max(point[0] for point in points)
    min_y = min(point[1] for point in points)
    max_y = max(point[1] for point in points)
    padding = 34.0
    header = 52.0
    footer = 28.0
    width = max(360.0, (max_x - min_x) + padding * 2.0)
    height = max(280.0, (max_y - min_y) + padding * 2.0 + header + footer)
    offset_x = padding - min_x
    offset_y = padding + header - min_y
    body = []
    for polyline in polylines:
        if len(polyline) < 2:
            continue
        commands = []
        for index, point in enumerate(polyline):
            command = "M" if index == 0 else "L"
            commands.append(command + " " + str(round_number(point[0] + offset_x, 2)) + " "
                            + str(round_number(point[1] + offset_y, 2)))
        body.append('<path d="' + " ".join(commands) + '" fill="none" stroke="#33415a" stroke-width="0.55"'
                    + ' stroke-linecap="round"/>')
    title = escape_xml(name) + " · 模具三维装配等轴测图（真实投影可见线）"
    subtitle = ("模架 " + str(round_number(layout["widthMm"], 1)) + " × " + str(round_number(layout["lengthMm"], 1))
                + " × " + str(round_number(layout["heightMm"], 1)) + " mm · 零件 " + str(part_count)
                + " 件 · 分型面 Z=0 · 后处理：真实隐藏线消除")
    svg = ('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ' + str(round_number(width, 2)) + " "
           + str(round_number(height, 2)) + '" width="' + str(round_number(width, 2)) + '" height="'
           + str(round_number(height, 2)) + '" font-family="Noto Sans SC, PingFang SC, Microsoft YaHei, sans-serif">'
           + '<rect x="0" y="0" width="' + str(round_number(width, 2)) + '" height="'
           + str(round_number(height, 2)) + '" fill="#f8fafc"/>'
           + '<text x="' + str(round_number(padding, 2)) + '" y="26" font-size="15" font-weight="600" fill="#0b1526">'
           + title + '</text>'
           + '<text x="' + str(round_number(padding, 2)) + '" y="45" font-size="11" fill="#5b6b80">'
           + escape_xml(subtitle) + '</text>'
           + "".join(body)
           + '<text x="' + str(round_number(padding, 2)) + '" y="' + str(round_number(height - 10, 2))
                + '" font-size="10" fill="#7a8798">等轴测真实投影：可见棱线投影，加工级装配示意，不替代正式装配图</text>'
           + '</svg>')
    with open(path, "w", encoding="utf-8") as handle:
        handle.write(svg)
    return path


def build_hlr_isometric_svg(cq, components, name, layout, path, warnings, timings):
    started = time.time()
    wrote = False
    try:
        # 水嘴/堵头螺纹特征面数多，HLR 投影收益低但耗时高，等轴测图里省略
        hlr_components = [component for component in components
                          if component.get("shape") is not None
                          and str(component.get("category")) != "cooling"]
        shapes = [component.get("projectionShape", component["shape"]) for component in hlr_components]
        if not shapes:
            raise AssemblyError("没有实体可用于真实投影")
        compound = cq.Compound.makeCompound(shapes) if len(shapes) > 1 else shapes[0]
        algorithm = HLRBRep_Algo()
        algorithm.Add(compound.wrapped)
        projector = HLRAlgo_Projector(gp_Ax2(gp_Pnt(0.0, 0.0, 0.0), gp_Dir(1.0, -1.0, 1.0)))
        algorithm.Projector(projector)
        algorithm.Update()
        algorithm.Hide()
        extractor = HLRBRep_HLRToShape(algorithm)
        polylines = []
        for candidate in (extractor.VCompound(), extractor.OutLineVCompound()):
            if candidate is None:
                continue
            try:
                if candidate.IsNull():
                    continue
            except Exception:
                pass
            polylines.extend(collect_projected_edges(candidate, 0.35))
        if not polylines:
                raise AssemblyError("真实投影没有生成可见线")
        write_polylines_svg(polylines, name, layout, len(components), path)
        wrote = True
    except Exception as exc:
            warnings.append("等轴测投影失败，退回凸包示意投影")
    finally:
        timings["hlrMs"] += (time.time() - started) * 1000.0
    if wrote:
        return os.path.abspath(path)
    try:
        records = []
        for component in components:
            vertices, indices = tessellate_shape(component["shape"], 1.6, 0.9)
            records.append({
                "id": component["id"],
                "name": component["name"],
                "category": component["category"],
                "color": component["color"],
                "opacity": component.get("opacity", 1.0),
                "mesh": {"vertices": vertices, "indices": indices},
            })
        old_layout = {
            "width": layout["widthMm"],
            "length": layout["lengthMm"],
            "height": layout["heightMm"],
            "partingZ": layout["partingZ"],
        }
        svg = build_isometric_svg(name, old_layout, records)
        with open(path, "w", encoding="utf-8") as handle:
            handle.write(svg)
        return os.path.abspath(path)
    except Exception as exc:
        warnings.append("等轴测图降级投影也失败")
        return None


def pair_min_distance(shape_a, shape_b):
    try:
        distance = BRepExtrema_DistShapeShape(shape_a.wrapped, shape_b.wrapped)
        distance.Perform()
        if not distance.IsDone():
            return None
        return finite_number(distance.Value(), 0.0)
    except Exception:
        return None


def pair_common_volume(shape_a, shape_b):
    try:
        operation = BRepAlgoAPI_Common(shape_a.wrapped, shape_b.wrapped)
        if not operation.IsDone():
            return None
        common = operation.Shape()
        if common is None or common.IsNull():
            return None
        # 求交直接返回内核形状，不能再次取 wrapped，也不能将计算异常计为零重叠。
        props = GProp_GProps()
        BRepGProp.VolumeProperties_s(common, props, True)
        volume = abs(props.Mass())
        return volume if math.isfinite(volume) else None
    except Exception:
        return None


def bbox_gap(bbox_a, bbox_b):
    dx = max(finite_number(bbox_a["xMin"]) - finite_number(bbox_b["xMax"]),
             finite_number(bbox_b["xMin"]) - finite_number(bbox_a["xMax"]), 0.0)
    dy = max(finite_number(bbox_a["yMin"]) - finite_number(bbox_b["yMax"]),
             finite_number(bbox_b["yMin"]) - finite_number(bbox_a["yMax"]), 0.0)
    dz = max(finite_number(bbox_a["zMin"]) - finite_number(bbox_b["zMax"]),
             finite_number(bbox_b["zMin"]) - finite_number(bbox_a["zMax"]), 0.0)
    return math.sqrt(dx * dx + dy * dy + dz * dz)


def bbox_overlap_volume(bbox_a, bbox_b):
    """
    两包围盒重叠体积：只在面/线接触时体积为 0，用于跳过昂贵的布尔公共体积探测
    """
    def span(low_a, high_a, low_b, high_b):
        return max(0.0, min(finite_number(high_a), finite_number(high_b))
                   - max(finite_number(low_a), finite_number(low_b)))
    return (span(bbox_a["xMin"], bbox_a["xMax"], bbox_b["xMin"], bbox_b["xMax"])
            * span(bbox_a["yMin"], bbox_a["yMax"], bbox_b["yMin"], bbox_b["yMax"])
            * span(bbox_a["zMin"], bbox_a["zMax"], bbox_b["zMin"], bbox_b["zMax"]))


def prepare_face_boxes(shape):
    faces = []
    try:
        explorer = TopExp_Explorer(shape.wrapped, TopAbs_FACE)
        while explorer.More():
            face = TopoDS.Face_s(explorer.Current())
            box = Bnd_Box()
            BRepBndLib.Add_s(face, box)
            try:
                bounds = box.Get()
            except Exception:
                bounds = None
            faces.append((face, bounds))
            explorer.Next()
    except Exception:
        return []
    return faces


def subset_face_compound(cq, faces, target_bbox, target_face_count, margin=1.5):
    if not faces or target_bbox is None:
        return None
    xmin = target_bbox["xMin"] - margin
    xmax = target_bbox["xMax"] + margin
    ymin = target_bbox["yMin"] - margin
    ymax = target_bbox["yMax"] + margin
    zmin = target_bbox["zMin"] - margin
    zmax = target_bbox["zMax"] + margin
    selected = []
    for face, bounds in faces:
        if bounds is None:
            selected.append(face)
            continue
        if bounds[3] < xmin or bounds[0] > xmax:
            continue
        if bounds[4] < ymin or bounds[1] > ymax:
            continue
        if bounds[5] < zmin or bounds[2] > zmax:
            continue
        selected.append(face)
    if not selected or len(selected) >= target_face_count:
        return None
    return cq.Compound.makeCompound([cq.Shape.cast(face) for face in selected])


def check_interference(cq, components, pairs, warnings):
    shapes = {component["id"]: component for component in components}
    bboxes = {component["id"]: shape_bbox(component["shape"]) for component in components}
    face_cache = {component["id"]: prepare_face_boxes(component["shape"]) for component in components}
    face_counts = {component["id"]: len(face_cache[component["id"]]) for component in components}
    started = time.time()
    expected_contacts = []
    intended_pairs = []
    clear_pairs = []
    unexpected = []
    needs_review = []
    seen = set()
    by_kind = {}
    checked = 0
    limited = 0
    probed = 0

    def limited_distance(part_a, part_b):
        shapes_a = part_a["shape"]
        shapes_b = part_b["shape"]
        subset_b = subset_face_compound(cq, face_cache[part_b["id"]], bboxes[part_a["id"]], face_counts[part_b["id"]])
        subset_a = subset_face_compound(cq, face_cache[part_a["id"]], bboxes[part_b["id"]], face_counts[part_a["id"]])
        best = None
        if subset_b is not None:
            best = pair_min_distance(shapes_a, subset_b)
        elif subset_a is None:
            return pair_min_distance(shapes_a, shapes_b), False
        if subset_a is not None:
            candidate = pair_min_distance(subset_a, shapes_b)
            if best is None or (candidate is not None and candidate < best):
                best = candidate
        return best, True

    for pair in pairs:
        a_id, b_id, raw_kind = pair[0], pair[1], pair[2]
        part_a = shapes.get(a_id)
        part_b = shapes.get(b_id)
        if part_a is None or part_b is None:
            needs_review.append({"a": a_id, "b": b_id, "kind": raw_kind, "reason": "missing-part",
                                 "reasonText": "配对清单缺少对应实体，需重新生成并检查"})
            continue
        kind = PAIR_KIND_ALIASES.get(raw_kind, raw_kind)
        rule = PAIR_KIND_RULES.get(kind)
        a_name = str(part_a.get("name") or a_id)
        b_name = str(part_b.get("name") or b_id)
        if rule is None:
            needs_review.append({
                "a": a_id, "b": b_id, "aName": a_name, "bName": b_name, "kind": str(raw_kind),
                "reason": "unknown-kind", "reasonText": "pair 设计意图类别未登记，需人工确认",
            })
            warnings.append("干涉检查有一对类别未登记，已记 needs-review：" + a_name + " / " + b_name)
            continue
        checked += 1
        kind_stats = by_kind.setdefault(kind, {"label": rule["label"], "checked": 0, "expected": 0, "unexpected": 0})
        kind_stats["checked"] += 1
        tolerance = {"maxGapMm": rule["maxGapMm"], "maxOverlapMm3": rule["maxOverlapMm3"]}
        if kind == "clear":
            gap = bbox_gap(bboxes[a_id], bboxes[b_id])
            if gap > 0.05:
                clear_pairs.append({"a": a_id, "b": b_id, "aName": a_name, "bName": b_name,
                                    "kind": kind, "minDistMm": round_number(gap, 3), "method": "bbox"})
                kind_stats["expected"] += 1
                continue
        distance, used_subset = limited_distance(part_a, part_b)
        if used_subset:
            limited += 1
        if distance is None:
            needs_review.append({
                "a": a_id, "b": b_id, "aName": a_name, "bName": b_name, "kind": kind,
                "reason": "distance-unavailable", "reasonText": "最小距离计算失败，需人工确认",
                "tolerance": tolerance,
            })
            warnings.append("干涉检查无法判定一对（距离计算失败）：" + a_name + " / " + b_name)
            continue
        method = "subset" if used_subset else "exact"
        volume = 0.0
        # 完全包容时即使两表面有间距，实体仍可能相交。
        if bbox_overlap_volume(bboxes[a_id], bboxes[b_id]) > rule["maxOverlapMm3"]:
            volume = pair_common_volume(part_a["shape"], part_b["shape"])
            probed += 1
            if volume is None:
                needs_review.append({
                    "a": a_id, "b": b_id, "aName": a_name, "bName": b_name, "kind": kind,
                    "reason": "volume-unavailable", "reasonText": "实体求交失败，重叠体积待复核",
                    "minDistMm": round_number(distance, 3), "tolerance": tolerance, "method": method,
                })
                continue
            if volume > rule["maxOverlapMm3"]:
                distance = 0.0
        if kind == "clear":
            if distance > 1e-3:
                clear_pairs.append({"a": a_id, "b": b_id, "aName": a_name, "bName": b_name,
                                    "kind": kind, "minDistMm": round_number(distance, 3), "method": method})
                kind_stats["expected"] += 1
                continue
            if volume > rule["maxOverlapMm3"]:
                entry = {
                    "a": a_id, "b": b_id, "aName": a_name, "bName": b_name,
                    "kind": kind, "kindLabel": rule["label"],
                    "reason": "overlap-beyond-tolerance",
                    "reasonText": "设计应为间隙的两零件实体重叠",
                    "minDistMm": round_number(distance, 3), "overlapMm3": round_number(volume, 3),
                    "tolerance": tolerance, "method": method,
                }
                key = (a_id, b_id, "overlap")
                if key not in seen:
                    seen.add(key)
                    unexpected.append(entry)
                    kind_stats["unexpected"] += 1
                    warnings.append("应有间隙的两零件实体重叠：" + a_name + " / " + b_name
                                    + " 重叠体积 " + str(round_number(volume, 2)) + " mm3，需调整设计")
            else:
                needs_review.append({
                    "a": a_id, "b": b_id, "aName": a_name, "bName": b_name, "kind": kind,
                    "reason": "clear-pair-touching", "reasonText": "设计应为间隙的两零件接触但无重叠，需人工确认",
                    "minDistMm": round_number(distance, 3), "tolerance": tolerance, "method": method,
                })
            continue
        if distance <= 1e-6:
            if volume > rule["maxOverlapMm3"]:
                entry = {
                    "a": a_id, "b": b_id, "aName": a_name, "bName": b_name,
                    "kind": kind, "kindLabel": rule["label"],
                    "reason": "overlap-beyond-tolerance",
                    "reasonText": "实体重叠体积超过该类别容差",
                    "minDistMm": round_number(distance, 3), "overlapMm3": round_number(volume, 3),
                    "tolerance": tolerance, "method": method,
                }
                key = (a_id, b_id, "overlap")
                if key not in seen:
                    seen.add(key)
                    unexpected.append(entry)
                    kind_stats["unexpected"] += 1
                    warnings.append("检测到非预期重叠（" + rule["label"] + "）：" + a_name + " / " + b_name
                                    + " 重叠体积 " + str(round_number(volume, 2)) + " mm3")
                continue
        max_gap = rule["maxGapMm"]
        if max_gap is None or distance <= max_gap + 1e-9:
            if kind in ("contact", "product"):
                expected_contacts.append({"a": a_id, "b": b_id, "minDistMm": round_number(distance, 3),
                                          "kind": kind})
            else:
                intended_pairs.append({"a": a_id, "b": b_id, "aName": a_name, "bName": b_name,
                                       "kind": kind, "kindLabel": rule["label"],
                                       "minDistMm": round_number(distance, 3), "tolerance": tolerance})
            kind_stats["expected"] += 1
        else:
            entry = {
                "a": a_id, "b": b_id, "aName": a_name, "bName": b_name,
                "kind": kind, "kindLabel": rule["label"],
                "reason": "gap-beyond-tolerance",
                "reasonText": "最小距离超出该类别允许间隙（" + ("不限" if max_gap is None else str(max_gap) + " mm") + "）",
                "minDistMm": round_number(distance, 3), "overlapMm3": 0.0,
                "tolerance": tolerance, "method": method,
            }
            key = (a_id, b_id, "gap")
            if key not in seen:
                seen.add(key)
                unexpected.append(entry)
                kind_stats["unexpected"] += 1
                warnings.append("配合间隙超出类别容差（" + rule["label"] + "）：" + a_name + " / " + b_name
                                + " 最小距离 " + str(round_number(distance, 2)) + " mm，允许 "
                                + (str(max_gap) + " mm" if max_gap is not None else "不限"))
    # 设计配对表只描述预期配合。对其余零件补查重叠，防止附件穿入未登记的邻件。
    registered = {frozenset((a, b)) for a, b, kind in pairs}
    ids = sorted(shapes)
    additional = 0
    for index, a in enumerate(ids):
        for b in ids[index + 1:]:
            if frozenset((a, b)) in registered or bbox_overlap_volume(bboxes[a], bboxes[b]) <= 0.01:
                continue
            volume = pair_common_volume(shapes[a]["shape"], shapes[b]["shape"])
            additional += 1
            if volume is None:
                needs_review.append({"a": a, "b": b, "kind": "overlap", "reason": "volume-unavailable",
                                     "reasonText": "补查实体求交失败，重叠体积待复核"})
            elif volume > 0.01:
                unexpected.append({"a": a, "b": b, "kind": "overlap", "overlapMm3": round_number(volume, 3),
                                   "reason": "overlap-beyond-tolerance", "reasonText": "相邻零件实体重叠"})
                warnings.append("实体干涉 %s / %s，重叠 %.3f mm³" % (a, b, volume))
    checked += additional
    elapsed = (time.time() - started) * 1000.0
    if unexpected:
        status = "deviation"
    elif needs_review:
        status = "review"
    else:
        status = "ok"
    summary_text = ("检查 " + str(checked) + " 对：配合接触 " + str(len(expected_contacts))
                    + " / 配合间隙 " + str(len(intended_pairs)) + " / 应有间隙 " + str(len(clear_pairs))
                    + " / 非预期 " + str(len(unexpected)) + " / 待确认 " + str(len(needs_review))
                    + "；判据：" + INTERFERENCE_CRITERION)
    summary = {
        "checkedPairs": checked,
        "expectedContacts": len(expected_contacts),
        "intendedPairs": len(intended_pairs),
        "clearPairs": len(clear_pairs),
        "unexpected": len(unexpected),
        "needsReview": len(needs_review),
        "status": status,
        "criterion": INTERFERENCE_CRITERION,
        "text": summary_text,
        "byKind": by_kind,
        "elapsedMs": round_number(elapsed, 0),
        "limitedDistancePairs": limited,
        "overlapProbedPairs": probed + additional,
        "additionalOverlapPairs": additional,
        "assemblyPairs": len(ids) * (len(ids) - 1) // 2,
    }
    if needs_review:
        warnings.append(str(len(needs_review)) + " 对干涉检查无法自动判定，已写入 needsReview，需人工确认")
    return {
        "checkedPairs": checked,
        "expectedContacts": expected_contacts,
        "intendedPairs": intended_pairs,
        "clearPairs": clear_pairs,
        "unexpected": unexpected,
        "needsReview": needs_review,
        "summary": summary,
    }


def build_interference_pairs(plan, layout, design):
    pairs = []
    seen = set()
    sample_limit = INSTANCE_SAMPLE_LIMIT

    def add(a_id, b_id, kind="expected"):
        if not a_id or not b_id or a_id == b_id:
            return
        key = (a_id, b_id, kind)
        if key in seen:
            return
        seen.add(key)
        pairs.append(key)

    plate_ids = [plate["id"] for plate in layout["plates"]]
    cavity_plate = layout_plate_by_role(layout, "cavity")
    core_plate = layout_plate_by_role(layout, "core")
    top_clamp = top_clamp_plate(layout)
    ejector_plate = layout_plate_by_role(layout, "ejector", contains="ejector-plate")
    support = layout_plate_by_role(layout, "support")
    inserts = plan.get("inserts", [])
    core_insert = next((insert for insert in inserts if insert["kind"] == "core"), None)
    cavity_insert = next((insert for insert in inserts if insert["kind"] == "cavity"), None)

    def insert_reaches(insert, x_mm, y_mm, margin=0.0):
        """
        销/套是否落在镶件外形内；只有真实穿过镶件的配合才按导向配合判
        """
        if not isinstance(insert, dict):
            return False
        flange = insert.get("flange") or {}
        half_x = finite_number(flange.get("xMm"), 0.0) / 2.0 + margin
        half_y = finite_number(flange.get("yMm"), 0.0) / 2.0 + margin
        return abs(x_mm) <= half_x and abs(y_mm) <= half_y

    for index in range(len(plate_ids) - 1):
        if layout["plates"][index].get("nestedIn") == plate_ids[index + 1]:
            add("plate-" + plate_ids[index], "plate-" + plate_ids[index + 1], "clear")
            add("plate-" + plate_ids[0], "plate-" + plate_ids[index + 1])
        else:
            add("plate-" + plate_ids[index], "plate-" + plate_ids[index + 1])
    if len(plate_ids) > 2:
        add("plate-" + plate_ids[0], "plate-" + plate_ids[-1], "clear")
        add("plate-" + plate_ids[1], "plate-" + plate_ids[-1], "clear")
    for insert in inserts:
        add("insert-" + insert["id"], "plate-" + insert["pocket"]["plateId"])
    if len(inserts) >= 2:
        add("insert-" + inserts[0]["id"], "insert-" + inserts[1]["id"])
        add("insert-" + inserts[0]["id"], "plate-" + inserts[1]["pocket"]["plateId"])
        add("insert-" + inserts[1]["id"], "plate-" + inserts[0]["pocket"]["plateId"])
    labels = [item["label"] for item in cavity_instances(design)]
    product = design.get("product") if isinstance(design.get("product"), dict) else {}
    half_width = finite_number(product.get("widthMm"), 80.0) / 2.0
    half_length = finite_number(product.get("lengthMm"), 120.0) / 2.0
    product_footprints = []
    for instance in cavity_instances(design):
        product_footprints.append({
            "label": instance["label"],
            "xMin": instance["cxMm"] - half_width - 0.5,
            "xMax": instance["cxMm"] + half_width + 0.5,
            "yMin": instance["cyMm"] - half_length - 0.5,
            "yMax": instance["cyMm"] + half_length + 0.5,
        })
    product_plate_ids = [plate["id"] for plate in (cavity_plate, core_plate, top_clamp) if plate is not None]
    for label in labels:
        for insert in inserts:
            add("product-" + label, "insert-" + insert["id"])
        for plate_id in product_plate_ids:
            add("product-" + label, "plate-" + plate_id, "clear")
    for first in range(len(labels)):
        for second in range(first + 1, len(labels)):
            add("product-" + labels[first], "product-" + labels[second], "clear")
    for index, pin in enumerate(plan.get("guidePins", [])):
        part_id = "guide-pin-" + str(index + 1)
        # 导柱在镶件上的孔只在镶件外形覆盖导柱位置时才存在，否则是“应有间隙”
        if cavity_insert is not None:
            add(part_id, "insert-" + cavity_insert["id"], "clear")
        if core_insert is not None:
            # 导柱孔若只切到镶件边角，装出来是真实过盈配合，按导向配合判
            pin_reach = finite_number(pin.get("diaMm"), 20.0) / 2.0 + 1.0
            kind = "guided" if insert_reaches(core_insert, finite_number(pin.get("xMm")),
                                              finite_number(pin.get("yMm")), pin_reach) else "clear"
            add(part_id, "insert-" + core_insert["id"], kind)
        for fit in pin.get("plates", []):
            if fit.get("fit") == "bushing":
                add(part_id, "guide-bushing-" + str(index + 1), "guided")
            elif fit.get("fit") == "press":
                add(part_id, "plate-" + fit["plateId"], "contact")
            else:
                add(part_id, "plate-" + fit["plateId"], "guided")
        if cavity_plate is not None:
            add(part_id, "plate-" + cavity_plate["id"], "clear")
        add(part_id, "plate-" + plate_ids[0], "clear")
    for index, bushing in enumerate(plan.get("guideBushings", [])):
        part_id = "guide-bushing-" + str(index + 1)
        add(part_id, "plate-" + bushing["plateId"], "contact")
        if cavity_insert is not None:
            bushing_reach = finite_number(bushing.get("outerDiaMm"), 28.0) / 2.0 + 1.0
            kind = "guided" if insert_reaches(cavity_insert, finite_number(bushing.get("xMm")),
                                              finite_number(bushing.get("yMm")), bushing_reach) else "clear"
            add(part_id, "insert-" + cavity_insert["id"], kind)
    for index, pin in enumerate(plan.get("returnPins", [])):
        part_id = "return-pin-" + str(index + 1)
        if pin.get("windowPlateId"):
            add(part_id, "plate-" + pin["windowPlateId"], "clear")
        plate_refs = pin.get("plateIds", [])
        for plate_id in plate_refs[:2] + plate_refs[-2:]:
            add(part_id, "plate-" + plate_id, "guided")
        # 回针端面落在定模板或镶件的分型面上；动模侧只有穿过实际外形才属于导向配合。
        def reaches_seat(outline):
            dx = max(0, abs(pin["xMm"]) - outline["xMm"] / 2)
            dy = max(0, abs(pin["yMm"]) - outline["yMm"] / 2)
            return math.hypot(dx, dy) <= pin["diaMm"] / 2

        if cavity_insert is not None and reaches_seat(cavity_insert["body"]):
            add(part_id, "insert-" + cavity_insert["id"], "guided")
        elif cavity_plate is not None:
            add(part_id, "plate-" + cavity_plate["id"], "guided")
        if core_insert is not None:
            kind = "guided" if reaches_seat(core_insert["flange"]) else "clear"
            add(part_id, "insert-" + core_insert["id"], kind)
        if index < len(plan.get("springs", [])):
            add(part_id, "spring-" + str(index + 1), "clear")
    for index, pin in enumerate(plan.get("ejectorPins", [])):
        part_id = "ejector-pin-" + sanitize_part_id(str(pin["id"]))
        if pin.get("windowPlateId"):
            add(part_id, "plate-" + pin["windowPlateId"], "clear")
        if index < sample_limit:
            for fit in pin.get("plateIds", []):
                kind = "contact" if fit.get("fit") == "head-pocket" else "guided"
                if (layout_plate_by_id(layout, fit["plateId"]) or {}).get("windowMm"):
                    kind = "clear"
                add(part_id, "plate-" + fit["plateId"], kind)
            if core_insert is not None:
                kind = "guided" if insert_reaches(core_insert, finite_number(pin.get("xMm")),
                                                  finite_number(pin.get("yMm")), 0.5) else "clear"
                add(part_id, "insert-" + core_insert["id"], kind)
            for footprint in product_footprints:
                if (footprint["xMin"] <= finite_number(pin["xMm"]) <= footprint["xMax"]
                        and footprint["yMin"] <= finite_number(pin["yMm"]) <= footprint["yMax"]):
                    add(part_id, "product-" + footprint["label"], "product")
        else:
            for fit in pin.get("plateIds", []):
                if fit.get("fit") == "head-pocket":
                    add(part_id, "plate-" + fit["plateId"], "contact")
    for index, screw in enumerate(plan.get("screws", [])):
        part_id = "screw-" + sanitize_part_id(str(screw["id"]))
        add(part_id, "plate-" + screw["fromPlateId"], "contact")
        add(part_id, "plate-" + screw["toPlateId"], "fastener")
        if support is not None and screw["toPlateId"] != support["id"]:
            add(part_id, "plate-" + support["id"], "clear")
    for index, spring in enumerate(plan.get("springs", [])):
        part_id = "spring-" + str(index + 1)
        fit = "contact" if plan.get("profiled") else "clear"
        if support is not None:
            add(part_id, "plate-" + support["id"], fit)
        if ejector_plate is not None:
            add(part_id, "plate-" + ejector_plate["id"], fit)
    if plan.get("locatingRing") and top_clamp is not None:
        add("locating-ring", "plate-" + top_clamp["id"], "contact")
    if plan.get("sprueBushing"):
        if top_clamp is not None:
            add("sprue-bushing", "plate-" + top_clamp["id"], "contact")
        if cavity_plate is not None:
            add("sprue-bushing", "plate-" + cavity_plate["id"], "contact")
        if cavity_insert is not None:
            add("sprue-bushing", "insert-" + cavity_insert["id"], "contact")
    for index, bolt in enumerate(plan.get("eyeBolts", [])):
        add("eye-bolt-" + str(index + 1), "plate-" + bolt["plateId"], "fastener")
    for index, pillar in enumerate(plan.get("supportPillars", [])):
        part_id = "support-pillar-" + str(index + 1)
        if pillar.get("windowPlateId"):
            add(part_id, "plate-" + pillar["windowPlateId"], "clear")
        for plate_id in pillar.get("throughPlateIds", []):
            add(part_id, "plate-" + plate_id, "clear" if (layout_plate_by_id(layout, plate_id) or {}).get("windowMm") else "guided")
        for plate_id in pillar.get("seatPlateIds", []):
            add(part_id, "plate-" + plate_id, "contact")
    for index, pin in enumerate(plan.get("dowelPins", [])):
        part_id = "dowel-pin-" + str(index + 1)
        if pin.get("pressPlateId"):
            add(part_id, "plate-" + pin["pressPlateId"], "guided")
        if pin.get("clearancePlateId"):
            add(part_id, "plate-" + pin["clearancePlateId"], "guided")
    for fitting in plan.get("waterFittings", []):
        for circuit in (plan.get("cooling") or {}).get("circuits", []):
            if circuit.get("id") != fitting.get("circuitId"):
                continue
            for key in ("inlet", "outlet"):
                end = circuit.get(key)
                if end and abs(end["xMm"] - fitting["xMm"]) < 0.01 and abs(end["yMm"] - fitting["yMm"]) < 0.01:
                    add("water-fitting-" + sanitize_part_id(str(fitting["id"])), "plate-" + end["plateId"], "cooling")
    for circuit in (plan.get("cooling") or {}).get("circuits", []):
        for index, hole in enumerate(circuit.get("plugHoles", [])[:sample_limit]):
            # 堵头装在模板螺纹孔内，简化实体与沉孔深度不完全一致，按应有间隙判定
            add("water-plug-" + sanitize_part_id(str(circuit.get("id"))) + "-" + str(index + 1).zfill(2),
                "plate-" + hole["plateId"], "clear")
    for index, slider in enumerate(plan.get("sliders", [])):
        slot = slider.get("slot") or {}
        part_id = "slider-" + str(index + 1)
        if slot.get("plateId"):
            # 滑块体由滑座与耐磨板导向，本体与模板槽留装配间隙，不按 slide 容差判定
            add(part_id, "plate-" + slot["plateId"], "clear")
        add(part_id + "-angle-pin", part_id, "slide")
        angle_pin = slider.get("anglePin") if isinstance(slider.get("anglePin"), dict) else {}
        for plate_id in angle_pin.get("holePlateIds") if isinstance(angle_pin.get("holePlateIds"), list) else []:
            if plate_id:
                add(part_id + "-angle-pin", "plate-" + plate_id, "guided")
        for wear_index in range(len(slider.get("wearPlates", []))):
            add(part_id + "-wear-" + str(wear_index + 1), part_id, "slide")
            if slot.get("plateId"):
                add(part_id + "-wear-" + str(wear_index + 1), "plate-" + slot["plateId"], "slide")
        if slider.get("seat"):
            # 滑座上表面支承滑块，底面与模板槽另行校核。
            add(part_id + "-seat", part_id, "slide")
            if slot.get("plateId"):
                add(part_id + "-seat", "plate-" + slot["plateId"], "clear")
        if slider.get("stopBlock"):
            add(part_id + "-stop", part_id, "clear")
            if slider.get("seat"):
                add(part_id + "-stop", part_id + "-seat", "contact")
            if slot.get("plateId"):
                add(part_id + "-stop", "plate-" + slot["plateId"], "clear")
        for screw_index in range(len(slider.get("screws", []))):
            add(part_id + "-screw-" + str(screw_index + 1), part_id, "fastener")
        if slider.get("insert") and slider["insert"].get("modeled", True):
            add(part_id + "-insert", part_id, "contact")
            insert_side = str((slider.get("insert") or {}).get("side") or "core")
            for insert in inserts:
                if insert.get("kind") == insert_side:
                    # 侧型芯与镶件孔单边 0.02 mm 配合；分析孔位不含产品包围盒平移量，
                    # 装配按设计坐标留净距判定，避免把坐标近似当实体干涉
                    add(part_id + "-insert", "insert-" + insert["id"], "clear")
            insert_geometry = slider.get("insert") if isinstance(slider.get("insert"), dict) else {}
            for footprint in product_footprints:
                start = insert_geometry.get("startMm") or {}
                end = insert_geometry.get("endMm") or {}
                if not start or not end:
                    continue
                if (min(finite_number(start.get("xMm")), finite_number(end.get("xMm"))) <= footprint["xMax"]
                        and max(finite_number(start.get("xMm")), finite_number(end.get("xMm"))) >= footprint["xMin"]
                        and min(finite_number(start.get("yMm")), finite_number(end.get("yMm"))) <= footprint["yMax"]
                        and max(finite_number(start.get("yMm")), finite_number(end.get("yMm"))) >= footprint["yMin"]):
                    # 阶梯型芯采用产品实测孔径，工作面须贴合；预留配合间隙的普通芯另查净距。
                    intent = "product" if insert_geometry.get("segments") else "clear"
                    add(part_id + "-insert", "product-" + footprint["label"], intent)
    for index, lifter in enumerate(plan.get("lifters", [])):
        rod_id = "lifter-" + str(index + 1) + "-rod"
        guide_slot = lifter.get("guideSlot") if isinstance(lifter.get("guideSlot"), dict) else {}
        for plate_id in guide_slot.get("plateIds") if isinstance(guide_slot.get("plateIds"), list) else []:
            if plate_id:
                add(rod_id, "plate-" + plate_id, "clear")
        for insert in inserts:
            if insert.get("kind") == "core":
                add(rod_id, "insert-" + insert["id"], "clear")
        head = lifter["body"]["center"]
        for footprint in product_footprints:
            inside = (footprint["xMin"] <= head["xMm"] <= footprint["xMax"]
                      and footprint["yMin"] <= head["yMm"] <= footprint["yMax"])
            add(rod_id, "product-" + footprint["label"], "contact" if inside else "clear")
        wear = lifter.get("wearPlate") if isinstance(lifter.get("wearPlate"), dict) else None
        if wear:
            add("lifter-" + str(index + 1) + "-wear", rod_id, "slide")
            if wear.get("plateId"):
                support = guide_slot.get("support") or {}
                kind = "contact" if wear["plateId"] == support.get("plateId") else "clear"
                add("lifter-" + str(index + 1) + "-wear", "plate-" + wear["plateId"], kind)
    hot_runner = plan.get("hotRunner") if isinstance(plan.get("hotRunner"), dict) else {}
    for manifold in hot_runner.get("manifolds", []) if isinstance(hot_runner, dict) else []:
        manifold_id = "hot-runner-manifold-" + sanitize_part_id(str(manifold.get("id")))
        if cavity_plate is not None:
            add(manifold_id, "plate-" + cavity_plate["id"], "contact")
        if top_clamp is not None:
            add(manifold_id, "plate-" + top_clamp["id"], "contact")
        nozzle_ids = []
        for nozzle in manifold.get("nozzles", []):
            nozzle_id = manifold_id + "-nozzle-" + sanitize_part_id(str(nozzle.get("id")))
            nozzle_ids.append(nozzle_id)
            add(nozzle_id, manifold_id, "guided")
            if cavity_plate is not None:
                add(nozzle_id, "plate-" + cavity_plate["id"], "guided")
            for insert in inserts:
                if insert.get("kind") == "cavity":
                    add(nozzle_id, "insert-" + insert["id"], "guided")
        for valve_index, valve_pin in enumerate(manifold.get("valvePins", [])):
            pin_id = manifold_id + "-valve-pin-" + sanitize_part_id(str(valve_pin.get("id")))
            add(pin_id, manifold_id, "clear")
            if valve_index < len(nozzle_ids):
                add(pin_id, nozzle_ids[valve_index], "guided")
    for item in hot_runner.get("sprueBushings", []) if isinstance(hot_runner, dict) else []:
        part_id = "hot-runner-sprue-bushing-" + sanitize_part_id(str(item.get("id")))
        if top_clamp is not None:
            # 热浇口套穿过定位圈内孔，面板上只有定位圈沉台，不要求贴合面板
            add(part_id, "plate-" + top_clamp["id"], "clear")
        if plan.get("locatingRing"):
            add(part_id, "locating-ring", "guided")
        for manifold in hot_runner.get("manifolds", []):
            add(part_id, "hot-runner-manifold-" + sanitize_part_id(str(manifold.get("id"))), "contact")
    for index, thermocouple in enumerate(hot_runner.get("thermocouples", []) if isinstance(hot_runner, dict) else []):
        part_id = "hot-runner-thermocouple-" + str(index + 1)
        if thermocouple.get("plateId"):
            add(part_id, "plate-" + thermocouple["plateId"], "clear")
        for manifold in hot_runner.get("manifolds", []):
            add(part_id, "hot-runner-manifold-" + sanitize_part_id(str(manifold.get("id"))), "guided")
    connector_box = hot_runner.get("connectorBox") if isinstance(hot_runner, dict) else None
    if isinstance(connector_box, dict):
        if connector_box.get("plateId"):
            add("hot-runner-connector-box", "plate-" + connector_box["plateId"], "contact")
        for manifold in hot_runner.get("manifolds", []):
            add("hot-runner-connector-box", "hot-runner-manifold-" + sanitize_part_id(str(manifold.get("id"))), "clear")
        for index in range(len(hot_runner.get("thermocouples", []))):
            add("hot-runner-connector-box", "hot-runner-thermocouple-" + str(index + 1), "clear")
    # 冷却附件：隔水片/喷泉管与镶件/模板按冷却配合，集水块贴 B 板外侧
    for circuit in (plan.get("cooling") or {}).get("circuits", []):
        for index, hole in enumerate(circuit.get("baffles", [])):
            part_id = "cooling-baffle-" + str(index + 1) + "-" + sanitize_part_id(str(circuit.get("id")))
            for insert in inserts:
                if insert.get("kind") == "core":
                    add(part_id, "insert-" + insert["id"], "cooling")
            if hole.get("plateId"):
                add(part_id, "plate-" + hole["plateId"], "clear")
            for pin in plan.get("ejectorPins", [])[:6]:
                add(part_id, "ejector-pin-" + sanitize_part_id(str(pin["id"])), "clear")
        for index, hole in enumerate(circuit.get("bubblers", [])):
            part_id = "cooling-bubbler-" + str(index + 1) + "-" + sanitize_part_id(str(circuit.get("id")))
            for insert in inserts:
                if insert.get("kind") == "core":
                    add(part_id, "insert-" + insert["id"], "cooling")
            if hole.get("plateId"):
                add(part_id, "plate-" + hole["plateId"], "clear")
    junction = (plan.get("cooling") or {}).get("junctionBlock") if isinstance(plan.get("cooling"), dict) else None
    if isinstance(junction, dict) and junction.get("plateId"):
        add("cooling-junction-block", "plate-" + junction["plateId"], "contact")
        for insert in inserts:
            add("cooling-junction-block", "insert-" + insert["id"], "clear")
        for fitting in plan.get("waterFittings", []):
            add("cooling-junction-block", "water-fitting-" + sanitize_part_id(str(fitting["id"])), "clear")
    return pairs


def hot_runner_summary(plan):
    """
    热流道加工摘要；冷流道方案返回 enabled=false
    """
    hot = plan.get("hotRunner") if isinstance(plan.get("hotRunner"), dict) else {}
    manifolds = hot.get("manifolds") if isinstance(hot.get("manifolds"), list) else []
    if not hot or not hot.get("enabled"):
        return {"enabled": False, "drops": 0, "nozzles": 0, "manifolds": 0, "sprueBushings": 0}
    return {
        "enabled": True,
        "drops": int(finite_number(hot.get("drops"), 0)),
        "nozzles": sum(len(manifold.get("nozzles") or []) for manifold in manifolds),
        "manifolds": len(manifolds),
        "sprueBushings": len(hot.get("sprueBushings") or []),
        "thermocouples": len(hot.get("thermocouples") or []),
        "connectorBox": bool(hot.get("connectorBox")),
        "manifoldSize": (manifolds[0].get("size") if manifolds else None),
    }


STANDARD_PART_GROUPS = (
    ("guidePins", "导柱"),
    ("guideBushings", "导套"),
    ("returnPins", "回针"),
    ("ejectorPins", "顶针"),
    ("screws", "内六角螺钉"),
    ("springs", "复位弹簧"),
    ("eyeBolts", "吊环螺钉"),
    ("supportPillars", "支撑柱"),
    ("dowelPins", "圆柱销"),
    ("waterFittings", "水嘴"),
)


def build_standard_parts_report(plan):
    """
    标准件清单摘要：standard=true + 标准号 + 数据口径，供装配报告与结构校核引用

    数据全部来自加工计划的公称尺寸与标准号，不代表原厂认证 CAD
    """
    rows = []
    for key, label in STANDARD_PART_GROUPS:
        for item in plan.get(key) or []:
            if not isinstance(item, dict):
                continue
            spec = item.get("spec")
            rows.append({
                "planKey": key,
                "category": label,
                "id": str(item.get("id") or ""),
                "spec": str(spec) if spec is not None else "",
                "standard": str(item.get("standard") or ""),
                "source": str(item.get("source") or ""),
                "dataQuality": str(item.get("dataQuality") or "reference"),
            })
    for key, label in (("locatingRing", "定位圈"), ("sprueBushing", "浇口套")):
        item = plan.get(key)
        if not isinstance(item, dict):
            continue
        spec = item.get("outerDiaMm")
        rows.append({
            "planKey": key,
            "category": label,
            "id": key,
            "spec": ("Φ" + str(round_number(spec, 1))) if spec is not None else "",
            "standard": str(item.get("standard") or ""),
            "source": str(item.get("source") or ""),
            "dataQuality": str(item.get("dataQuality") or "reference"),
        })
    for circuit in (plan.get("cooling") or {}).get("circuits", []):
        for hole in circuit.get("plugHoles", []):
            thread_dia = finite_number(hole.get("threadDiaMm"), FITTING_THREAD_DIA_MM)
            rows.append({
                "planKey": "waterPlugs",
                "category": "水路堵头",
                "id": str(circuit.get("id")) + "-plug",
                "spec": "Φ" + str(round_number(thread_dia, 1)) + " 锥管螺纹",
                "standard": str((plan.get("water") or {}).get("plugStandard") or ""),
                "source": str((plan.get("water") or {}).get("source") or ""),
                "dataQuality": str((plan.get("water") or {}).get("dataQuality") or "reference"),
            })
    for item in plan.get("sliders") or []:
        rows.append({
            "planKey": "sliders",
            "category": "滑块机构",
            "id": str(item.get("id") or ""),
            "spec": "行程 " + str(round_number(item.get("strokeMm"), 1)) + " mm / "
                    + str(round_number(item.get("angleDeg"), 1)) + "°",
            "standard": str(item.get("standard") or "厂标（参考）"),
            "source": str(item.get("source") or STANDARD_REFERENCE_NOTE),
            "dataQuality": "reference",
        })
        angle_pin = item.get("anglePin") if isinstance(item.get("anglePin"), dict) else {}
        rows.append({
            "planKey": "sliders",
            "category": "斜导柱",
            "id": str(item.get("id") or "") + "-angle-pin",
            "spec": f"Φ{angle_pin['diaMm']:g}，杆长 {angle_pin['lengthMm']} mm，总长 {angle_pin['totalLengthMm']} mm",
            "standard": "厂标（参考）",
            "source": STANDARD_REFERENCE_NOTE,
            "dataQuality": "reference",
        })
    for item in plan.get("lifters") or []:
        pin = item.get("lifterPin") if isinstance(item.get("lifterPin"), dict) else {}
        rows.append({
            "planKey": "lifters",
            "category": "斜顶机构",
            "id": str(item.get("id") or ""),
            "spec": "行程 " + str(round_number(item.get("strokeMm"), 1)) + " mm / "
                    + str(round_number(item.get("angleDeg"), 1)) + "° / Φ"
                    + str(round_number(pin.get("diaMm"), 1)),
            "standard": str(item.get("standard") or "厂标（参考）"),
            "source": str(item.get("source") or STANDARD_REFERENCE_NOTE),
            "dataQuality": "reference",
        })
    hot_runner = plan.get("hotRunner") if isinstance(plan.get("hotRunner"), dict) else {}
    for manifold in hot_runner.get("manifolds", []) if isinstance(hot_runner, dict) else []:
        rows.append({
            "planKey": "hotRunner", "category": "热流道分流板",
            "id": str(manifold.get("id") or ""), "spec": str(manifold.get("drops")) + " 点",
            "standard": "供应商标准", "source": STANDARD_REFERENCE_NOTE, "dataQuality": "reference",
        })
        for nozzle in manifold.get("nozzles", []):
            rows.append({
                "planKey": "hotRunner", "category": "热喷嘴",
                "id": str(nozzle.get("id") or ""), "spec": "Φ" + str(round_number(nozzle.get("diaMm"), 1)),
                "standard": "供应商标准", "source": STANDARD_REFERENCE_NOTE, "dataQuality": "reference",
            })
    for thermocouple in hot_runner.get("thermocouples", []) if isinstance(hot_runner, dict) else []:
        rows.append({
            "planKey": "hotRunner", "category": "热电偶",
            "id": str(thermocouple.get("id") or ""), "spec": "Φ" + str(round_number(thermocouple.get("diaMm"), 1)),
            "standard": str(thermocouple.get("standard") or "供应商标准（J 型热电偶）"),
            "source": str(thermocouple.get("source") or STANDARD_REFERENCE_NOTE), "dataQuality": "reference",
        })
    connector_box = hot_runner.get("connectorBox") if isinstance(hot_runner, dict) else None
    if isinstance(connector_box, dict):
        rows.append({
            "planKey": "hotRunner", "category": "热流道接线盒",
            "id": str(connector_box.get("id") or ""), "spec": str(connector_box.get("pins")) + " 位",
            "standard": str(connector_box.get("standard") or "供应商标准（接线盒）"),
            "source": str(connector_box.get("source") or STANDARD_REFERENCE_NOTE), "dataQuality": "reference",
        })
    cooling = plan.get("cooling") if isinstance(plan.get("cooling"), dict) else {}
    for circuit in cooling.get("circuits", []) if isinstance(cooling, dict) else []:
        for hole in circuit.get("baffles", []):
            rows.append({
                "planKey": "cooling", "category": "隔水片",
                "id": str(hole.get("id") or ""), "spec": "Φ" + str(round_number(hole.get("diaMm"), 1)),
                "standard": str(hole.get("standard") or "厂标（参考）"),
                "source": str(hole.get("source") or STANDARD_REFERENCE_NOTE), "dataQuality": "reference",
            })
        for hole in circuit.get("bubblers", []):
            rows.append({
                "planKey": "cooling", "category": "喷泉管",
                "id": str(hole.get("id") or ""), "spec": "Φ" + str(round_number(hole.get("diaMm"), 1)),
                "standard": str(hole.get("standard") or "厂标（参考）"),
                "source": str(hole.get("source") or STANDARD_REFERENCE_NOTE), "dataQuality": "reference",
            })
    junction = cooling.get("junctionBlock") if isinstance(cooling, dict) else None
    if isinstance(junction, dict):
        rows.append({
            "planKey": "cooling", "category": "集水块/水排",
            "id": str(junction.get("id") or ""),
            "spec": str(len(junction.get("ports") or [])) + " 接口",
            "standard": str(junction.get("standard") or "厂标（参考）"),
            "source": str(junction.get("source") or STANDARD_REFERENCE_NOTE), "dataQuality": "reference",
        })
    return rows


def build_mechanism_report(plan):
    """
    机构摘要：滑块/斜顶数量、运动最小间隙、热流道与冷却附件计数，供制造页与机构校核引用
    """
    sliders = plan.get("sliders") if isinstance(plan.get("sliders"), list) else []
    lifters = plan.get("lifters") if isinstance(plan.get("lifters"), list) else []
    cooling = plan.get("cooling") if isinstance(plan.get("cooling"), dict) else {}
    baffles = []
    bubblers = []
    for circuit in cooling.get("circuits", []) if isinstance(cooling, dict) else []:
        baffles.extend(circuit.get("baffles", []))
        bubblers.extend(circuit.get("bubblers", []))
    return {
        "sliders": len(sliders),
        "lifters": len(lifters),
        "hotRunner": hot_runner_summary(plan),
        "baffles": len(baffles),
        "bubblers": len(bubblers),
        "junctionBlock": bool(cooling.get("junctionBlock")) if isinstance(cooling, dict) else False,
        "motion": [{
            "id": item.get("id"),
            **({"axisVerified": item["insert"].get("axisVerified", False),
                "coreModeled": item["insert"].get("modeled", False),
                "engagementMm": item["insert"].get("engagementMm"),
                "strokeInsufficient": item["insert"].get("strokeInsufficient"),
                "coreReviewReason": item["insert"].get("reviewReason", "")} if item.get("insert") else {}),
            **{key: item["anglePin"][key] for key in ("releaseMm", "openingMm", "deadTravelMm", "driveStrokeMm",
                                                       "driveInsufficient") if key in (item.get("anglePin") or {})},
            **{key: item["motion"][key] for key in ("sweepVerified", "sweepOverlapMm3", "lateralTravelMm",
                                                       "releaseCheck")
               if key in (item.get("motion") or {})},
            "minClearanceMm": (item.get("motion") or {}).get("minClearanceMm"),
            "status": (item.get("motion") or {}).get("status"),
        } for item in sliders + lifters],
    }


def build_machining_report(plan, layout, components, interference, timings, warnings, compensation=None):
    parts_by_id = {component["id"]: component for component in components}
    plates_report = []
    total_volume = 0.0
    bounds = None
    for component in components:
        volume = shape_volume(component["shape"])
        total_volume += volume
        bbox = shape_bbox(component["shape"])
        if bbox["xMm"] <= 0.0 and bbox["yMm"] <= 0.0:
            continue
        if bounds is None:
            bounds = {
                "xMin": bbox["xMin"], "yMin": bbox["yMin"], "zMin": bbox["zMin"],
                "xMax": bbox["xMax"], "yMax": bbox["yMax"], "zMax": bbox["zMax"],
            }
        else:
            bounds["xMin"] = min(bounds["xMin"], bbox["xMin"])
            bounds["yMin"] = min(bounds["yMin"], bbox["yMin"])
            bounds["zMin"] = min(bounds["zMin"], bbox["zMin"])
            bounds["xMax"] = max(bounds["xMax"], bbox["xMax"])
            bounds["yMax"] = max(bounds["yMax"], bbox["yMax"])
            bounds["zMax"] = max(bounds["zMax"], bbox["zMax"])
    for plate in layout["plates"]:
        component = parts_by_id.get("plate-" + plate["id"])
        if component is None:
            continue
        plates_report.append({
            "id": plate["id"],
            "name": plate["name"],
            "solidCount": len(component["shape"].Solids()),
            "volumeMm3": round_number(shape_volume(component["shape"]), 2),
        })
    features = plate_feature_counts(plan)
    stats = plan.get("stats") or {}
    gating = plan.get("gating") or {}
    sprue = plan.get("sprue") or {}
    bbox_payload = {
        "xMm": round_number(bounds["xMax"] - bounds["xMin"], 2) if bounds else 0.0,
        "yMm": round_number(bounds["yMax"] - bounds["yMin"], 2) if bounds else 0.0,
        "zMm": round_number(bounds["zMax"] - bounds["zMin"], 2) if bounds else 0.0,
    }
    return {
        "schema": ASSEMBLY_REPORT_SCHEMA,
        "detail": "machining",
        "partsCount": len(components),
        "solidCount": sum(len(item["shape"].Solids()) for item in components if item.get("shape") is not None),
        "guideFits": plan.get("guideFits", []),
        "totalVolumeMm3": round_number(total_volume, 2),
        "bbox": bbox_payload,
        "plates": plates_report,
        "machining": {
            "plateFeatures": features,
            "coolingBores": stats.get("coolingBores", 0),
            "gates": stats.get("gates", 0),
            "runnerLengthMm": round_number(gating.get("runnerLengthMm"), 2),
            "hotRunner": hot_runner_summary(plan),
            "mechanism": build_mechanism_report(plan),
            "sprue": {
                "topZmm": round_number(sprue.get("topZmm"), 2),
                "partingZmm": round_number(sprue.get("partingZmm"), 2),
                "bigRadiusMm": round_number(sprue.get("bigRadiusMm"), 2),
                "smallRadiusMm": round_number(sprue.get("smallRadiusMm"), 2),
                "seatDiaMm": round_number(sprue.get("seatDiaMm"), 2),
                "seatDepthMm": round_number(sprue.get("seatDepthMm"), 2),
            },
        },
        "compensation": compensation if isinstance(compensation, dict) else {},
        "moldBase": plan.get("moldBase") if isinstance(plan.get("moldBase"), dict) else {},
        "standardParts": {
            "standard": True,
            "dataQuality": str((plan.get("standardSource") or {}).get("dataQuality") or "reference"),
            "note": str((plan.get("standardSource") or {}).get("note") or ""),
            "count": len(build_standard_parts_report(plan)),
            "rows": build_standard_parts_report(plan),
        },
        "validationInputs": plan.get("validationInputs") if isinstance(plan.get("validationInputs"), dict) else {},
        "interference": interference,
        "timings": {
            "planMs": round_number(timings.get("planMs"), 0),
            "partsMs": round_number(timings.get("partsMs"), 0),
            "booleansMs": round_number(timings.get("booleansMs"), 0),
            "hlrMs": round_number(timings.get("hlrMs"), 0),
            "totalMs": round_number(timings.get("totalMs"), 0),
        },
        "warnings": list(warnings),
    }


def build_mesh_fallback_components(cq, design, product_mesh_path, warnings):
    mesh = mesh_from_json(product_mesh_path)
    if not mesh:
        return []
    components = []
    for instance in cavity_instances(design):
        vertices = []
        for vertex in mesh["vertices"]:
            vertices.append([round_number(vertex[0] + instance["cxMm"], 3),
                             round_number(vertex[1] + instance["cyMm"], 3),
                             round_number(vertex[2], 3)])
        components.append({
            "id": "product-" + str(instance["label"]),
            "name": "产品 · 腔位 " + str(instance["label"]),
            "category": "product",
            "role": "product",
            "color": MACHINING_PART_COLORS["product"],
            "shape": None,
            "mesh": {"vertices": vertices, "indices": mesh["indices"]},
            "standard": False,
            "visible": True,
            "opacity": 1.0,
            "explode": {"xMm": 0.0, "yMm": 0.0, "zMm": 0.0},
        })
        warnings.append("产品没有实体模型，加工级装配用预览网格占位，型腔未做真实切除")
    return components


def stepped_side_core(plan, products, slider, along, across, side):
    """
    将被分割的半圆柱面沿同轴同径合并。只允许外大内小、轴向连续的完整圆孔作为阶梯芯
    """
    from OCP.BRepAdaptor import BRepAdaptor_Surface
    from OCP.TopAbs import TopAbs_REVERSED

    core = slider["insert"]
    keys = ("xMm", "yMm", "zMm")
    key = keys[along]
    target = slider["undercut"].get("centerMm")
    if not target:
        return False
    groups = {}
    for product in products:
        for face in product["shape"].Faces():
            if face.geomType() != "CYLINDER" or face.wrapped.Orientation() != TopAbs_REVERSED:
                continue
            surface = BRepAdaptor_Surface(face.wrapped)
            cylinder = surface.Cylinder()
            origin = cylinder.Location().Coord()
            if (abs(cylinder.Axis().Direction().Coord()[along]) < 0.99999999
                    or abs(origin[across] - target[keys[across]]) > 0.02 or abs(origin[2] - target["zMm"]) > 0.02):
                continue
            box = face.BoundingBox()
            low, high = [(box.xmin, box.xmax), (box.ymin, box.ymax)][along]
            near, far = (high, low) if side > 0 else (low, high)
            radius = cylinder.Radius()
            group = groups.setdefault((round(radius, 6), round(far, 4)),
                                      {"near": near, "far": far, "radius": radius, "origin": origin, "sweep": 0.0})
            if side * (near - group["near"]) > 0:
                group["near"] = near
            group["sweep"] += surface.LastUParameter() - surface.FirstUParameter()
    bores = sorted([group for group in groups.values() if abs(group["sweep"] - math.tau) < 1e-4],
                   key=lambda b: -side * b["near"])
    # 只保留分析中当前外口相接的孔段，避免跨越材料连到另一侧盲孔。
    if not bores or abs(bores[0]["radius"] * 2 - core["diaMm"]) > 0.5:
        return False
    segments = []
    first = bores[0]
    origin = first["origin"]
    if (abs(origin[across] - slider["center"][keys[across]]) + first["radius"] + 2
            >= slider["bodySize"][keys[across]] / 2):
        return False
    last = core["startMm"][key]
    for bore in bores:
        if segments and abs(last - bore["near"]) > 0.01:
            break
        diameter = round(2 * bore["radius"], 8)
        if (segments and diameter > segments[-1]["diaMm"]) or side * (last - bore["far"]) <= 0:
            return False
        segments.append({"startMm": last, "endMm": bore["far"], "diaMm": diameter})
        last = bore["far"]
    for point in (core["startMm"], core["center"], core["endMm"]):
        point[keys[across]], point["zMm"] = origin[across], origin[2]
    start = segments[0]["startMm"]
    core["endMm"][key] = last
    core["center"][key] = (start + last) / 2
    core["lengthMm"] = core[key] = round(abs(start - last), 6)
    core["diaMm"] = core[keys[across]] = core["zMm"] = segments[0]["diaMm"]
    core["shape"] = "stepped-cylinder" if len(segments) > 1 else "cylinder"
    core["segments"] = segments
    core["axisVerified"] = True
    core["modeled"] = True
    core["engagementMm"] = round(abs(first["near"] - last), 5)
    core["strokeInsufficient"] = slider["strokeMm"] < core["engagementMm"]
    return True


def side_core_shape(cq, core, clearance=0.0):
    keys = ("xMm", "yMm", "zMm")
    along = 0 if core["axis"][0] else 1
    sections = []
    for segment in core["segments"]:
        start = [core["startMm"][key] for key in keys]
        end = start[:]
        start[along], end[along] = segment["startMm"], segment["endMm"]
        sections.append(solid_cylinder_between(cq, tuple(start), tuple(end), segment["diaMm"] / 2 + clearance))
    shape = sections[0] if len(sections) == 1 else sections[0].fuse(*sections[1:])
    if not valid_body(shape) or len(shape.Solids()) != 1:
        raise AssemblyError("侧向型芯台阶不连续，请复核侧孔轮廓")
    return shape


def align_side_cores(plan, products, warnings):
    """
    按收缩、旋转及排位后的圆柱孔面定位侧型芯，多个相近候选不作自动认定
    """
    from OCP.BRepAdaptor import BRepAdaptor_Surface
    from OCP.TopAbs import TopAbs_REVERSED

    for slider in plan.get("sliders", []):
        core = slider["insert"]
        def omit_core(reason):
            # 未确认型芯时不能用猜测的圆柱切穿制品；滑块支承和驱动部分仍可单独审查。
            core.clear()
            core.update({"axisVerified": False, "modeled": False, "reviewReason": reason})
            plan["stats"]["parts"] -= 1
            warnings.append(slider["id"] + " " + reason + "，未生成侧型芯及配合孔，禁止按当前方案开模")

        if slider["undercut"]["kind"] != "side-hole":
            omit_core("侧向开口轮廓待确认，无法按圆孔确定侧型芯")
            continue
        along = 1 if "Y" in slider["direction"] else 0
        across = 1 - along
        keys = ("xMm", "yMm", "zMm")
        side = slider["axis"][along]
        if plan.get("profiled"):
            if not stepped_side_core(plan, products, slider, along, across, side):
                omit_core("无法匹配完整、同轴且可退出的孔段")
            elif core["strokeInsufficient"]:
                warnings.append(slider["id"] + " 抽芯行程不足，须重新设计抽芯机构")
            continue
        candidates = []
        for product in products:
            for face in product["shape"].Faces():
                if face.geomType() != "CYLINDER" or face.wrapped.Orientation() != TopAbs_REVERSED:
                    continue
                cyl = BRepAdaptor_Surface(face.wrapped).Cylinder()
                axis = cyl.Axis().Direction().Coord()
                origin = cyl.Location().Coord()
                if abs(axis[along]) < 0.999999 or abs(cyl.Radius() * 2 - core["diaMm"]) > 0.5:
                    continue
                if abs(origin[2] - core["center"]["zMm"]) > 1:
                    continue
                box = face.BoundingBox()
                bounds = [(box.xmin, box.xmax), (box.ymin, box.ymax)][along]
                candidates.append((origin, bounds, cyl.Radius()))
        if len(candidates) != 1:
            omit_core("未能唯一匹配产品侧孔轴线")
            continue
        origin, bounds, radius = candidates[0]
        offset = abs(origin[across] - slider["center"][keys[across]])
        if offset + radius + 2 >= slider["bodySize"][keys[across]] / 2:
            omit_core("侧孔轴线超出滑块可用安装区")
            continue
        for point in (core["startMm"], core["center"], core["endMm"]):
            point[keys[across]] = round(origin[across], 5)
            point["zMm"] = round(origin[2], 5)
        far, near = bounds if side > 0 else bounds[::-1]
        key = keys[along]
        core["endMm"][key] = round(far, 5)
        core["center"][key] = round((core["startMm"][key] + far) / 2, 5)
        core["lengthMm"] = core[key] = round(abs(core["startMm"][key] - far), 5)
        core["diaMm"] = core[keys[across]] = core["zMm"] = round(2 * radius - 0.04, 5)
        core["axisVerified"] = True
        core["modeled"] = True
        core["engagementMm"] = round(abs(near - far), 4)
        core["strokeInsufficient"] = slider["strokeMm"] < core["engagementMm"]
        if core["strokeInsufficient"]:
            warnings.append("%s 侧孔有效长度 %g mm 大于抽芯行程 %g mm，须重设抽芯机构，禁止按当前方案开模" %
                            (slider["id"], core["engagementMm"], slider["strokeMm"]))


def run_machining_assembly(request):
    cq = import_cadquery()
    design = request.get("design")
    if not isinstance(design, dict) or not design:
        raise AssemblyError("缺少模具设计方案，无法生成加工级三维装配")
    out_dir = os.path.abspath(str(request.get("outDir") or ""))
    if not out_dir:
        raise AssemblyError("缺少输出目录，无法写出加工级三维装配文件")
    ensure_directory(out_dir)
    name = str(request.get("name") or "mold")
    warnings = []
    timings = {"planMs": 0.0, "partsMs": 0.0, "booleansMs": 0.0, "hlrMs": 0.0, "totalMs": 0.0}
    started = time.time()
    plan_started = time.time()
    plan = build_plan(design, {})
    timings["planMs"] = (time.time() - plan_started) * 1000.0
    layout = plan["layout"]
    plan_path = os.path.join(out_dir, "machining-plan.json")
    for warning in plan.get("warnings", []):
        text = str(warning or "").strip()
        if text and text not in warnings:
            warnings.append(text)
    cavity = design.get("cavity") if isinstance(design.get("cavity"), dict) else {}
    scale_factor = finite_number(cavity.get("scaleFactor"), 1.0)
    if scale_factor <= 0.5 or scale_factor >= 1.5:
        scale_factor = 1.0
    product_step_path = request.get("productStepPath")
    base_shape = load_product_base_solid(cq, product_step_path if isinstance(product_step_path, str) else None,
                                         scale_factor, warnings)
    placed_products = place_product_solids(cq, base_shape, design, warnings) if base_shape is not None else []
    if (design.get("parting") or {}).get("profiled") and len(placed_products) == 1:
        from mold_seats import seat_pins, FlatSeats
        placed = placed_products[0]["shape"]
        if plan["gating"].get("extension"):
            gate = plan["gating"]["gates"][0]
            match = FlatSeats(cq, placed, 1).match(0, 0, gate["widthMm"] / 2)
            if not match or abs(match[0] - gate["zMm"]) > 0.001:
                raise AssemblyError("进胶面与实际制品不符，请复核浇口位置")
        positions = seat_pins(cq, placed, plan, design)
        plan = build_plan(design, {})
        layout = plan["layout"]
        for note in plan.get("warnings", []):
            if note not in warnings:
                warnings.append(note)
        for pin in plan["ejectorPins"]:
            x, y, z = positions[pin["id"]]
            if math.hypot(pin["xMm"] - x, pin["yMm"] - y) > 0.001:
                raise AssemblyError("顶针位置与模板障碍物冲突，请重新排位")
            pin["seatZmm"] = z
    plan["rimParting"] = bool((design.get("parting") or {}).get("rim"))
    plan["profiled"] = bool((design.get("parting") or {}).get("profiled"))
    placed_products, draft_info = apply_product_draft_compensation(cq, placed_products, design, warnings, timings)
    align_side_cores(plan, placed_products, warnings)
    # 顶针长度必须对应完成收缩和拔模补偿后的最终型面。
    ejector_stats = resolve_ejector_pin_tops(cq, plan, placed_products, warnings)
    compensation = build_compensation_payload(design, plan, scale_factor, ejector_stats, draft_info)
    plan["compensation"] = compensation
    plan["cavityVerification"] = {"status": "unverified", "cavities": len(placed_products), "checks": []}
    product_components, product_halves = build_product_components(
        cq, placed_products, warnings, plan.get("rimParting"), (design.get("parting") or {}).get("profiled"))
    if not product_components:
        product_components = build_mesh_fallback_components(cq, design, request.get("productMeshPath"), warnings)
    integral = not plan.get("inserts")
    parts_started = time.time()
    plate_components = build_plate_components(cq, plan, layout,
                                              product_halves if integral else None, warnings, timings)
    insert_components = []
    if plan.get("inserts"):
        insert_components = build_insert_components(cq, plan, layout, product_halves, warnings, timings)
    verification = plan["cavityVerification"]
    if placed_products:
        if len(verification["checks"]) != 2 * len(placed_products):
            raise AssemblyError("型腔和型芯切除记录与实际腔位数量不匹配")
        verification["status"] = "verified"
    else:
        verification["reason"] = "缺少单一有效产品实体，未执行型腔切除，禁止作为完整开模方案"
        warnings.insert(0, verification["reason"])
    verify_lifter_sweep(cq, plan, plate_components + insert_components, warnings)
    write_json(plan_path, plan)
    standard_components, _standard_seconds = build_standard_components(cq, plan, layout, warnings, timings)
    remaining_components = build_remaining_standard_components(cq, plan, layout, design, warnings)
    write_json(plan_path, plan)
    del _standard_seconds
    timings["partsMs"] = (time.time() - parts_started) * 1000.0
    components = plate_components + insert_components + product_components + standard_components + remaining_components
    enriched_count = enrich_standard_components(components, plan, design)
    if enriched_count > 0:
        warnings.append("标准件装配记录已回填 code/spec/标准号/材料/硬度/配合/数据质量 " + str(enriched_count) + " 件")
    vendor_replaced = vendor_step.apply_vendor_geometries(cq, components, design, warnings)
    if vendor_replaced > 0:
        warnings.append("供应商三维模型已替换标准件 " + str(vendor_replaced) + " 件")
    expected_parts = part_count_of(plan)
    if expected_parts != len(components):
        warnings.append("装配零件数 " + str(len(components)) + " 与加工计划统计 " + str(expected_parts)
                        + " 不一致，报告以实际装配为准")
    from mold_motion import verify_fixed_core_release
    verify_fixed_core_release(plan, components, warnings)
    interference_pairs = build_interference_pairs(plan, layout, design)
    interference = check_interference(cq, components, interference_pairs, warnings)
    plan["marking"] = mark_components(cq, components, warnings)
    write_json(plan_path, plan)
    files = {
        "step": None,
        "stl": None,
        "isometricSvg": None,
        "machiningPlan": os.path.abspath(plan_path),
        "partsManifest": None,
        "assemblyReport": None,
        "previewMeshes": None,
        "parts": [],
    }
    parts_dir = os.path.join(out_dir, "parts")
    manifest, part_files = export_parts_and_manifest(cq, components, parts_dir, warnings,
                                                    compensation=compensation)
    manifest_path = os.path.join(out_dir, "parts-manifest.json")
    write_json(manifest_path, manifest)
    files["partsManifest"] = os.path.abspath(manifest_path)
    files["parts"] = part_files
    step_path = os.path.join(out_dir, "模具装配.step")
    try:
        write_xcaf_assembly_step(cq, components, name, step_path, warnings)
        files["step"] = os.path.abspath(step_path)
    except Exception as exc:
        warnings.append("命名装配模型导出失败")
    solids = [component["shape"] for component in components if component.get("shape") is not None]
    step_check = {"valid": False}
    if files["step"]:
        try:
            from solid_check import check_assembly
        except ImportError as exc:
            raise ImportError("缺少实体校验模块，请同步安装匹配版本的 planb-cadquery。") from exc
        step_check = check_assembly(files["step"], components)
        if step_check["multiSolidComponents"]:
            warnings.append("请复核多实体零件 " + "、".join(step_check["multiSolidComponents"]))
    stl_path = os.path.join(out_dir, "模具装配.stl")
    try:
        if solids:
            export_stl(cq, solids, stl_path)
            files["stl"] = os.path.abspath(stl_path)
    except Exception as exc:
        warnings.append("轻量模型导出失败")
    preview_config = request.get("preview") if isinstance(request.get("preview"), dict) else {}
    max_parts = int(clamp_number(finite_number(preview_config.get("maxParts"), DEFAULT_PREVIEW_MAX_PARTS),
                                 1, 200))
    max_triangles = int(clamp_number(finite_number(preview_config.get("maxTriangles"), DEFAULT_PREVIEW_MAX_TRIANGLES),
                                     2000, 400000))
    preview_records, preview_triangles = build_preview_records(components, max_parts, max_triangles, warnings)
    preview_path = os.path.join(out_dir, "preview-meshes.json")
    write_json(preview_path, {"schema": PREVIEW_MESH_SCHEMA, "parts": preview_records})
    files["previewMeshes"] = os.path.abspath(preview_path)
    svg_path = os.path.join(out_dir, "等轴测图.svg")
    files["isometricSvg"] = build_hlr_isometric_svg(cq, components, name, layout, svg_path, warnings, timings)
    timings["totalMs"] = (time.time() - started) * 1000.0
    report = build_machining_report(plan, layout, components, interference, timings, warnings,
                                    compensation=compensation)
    report["cavityVerification"] = verification
    report["marking"] = plan["marking"]
    detail_by_code = {str(item.get("code")): item for item in components if item.get("standard")}
    standard_section = report.get("standardParts") if isinstance(report.get("standardParts"), dict) else {}
    for row in standard_section.get("rows") or []:
        detail = detail_by_code.get(str(row.get("id")))
        if detail is None:
            continue
        row["code"] = detail.get("code")
        row["material"] = detail.get("material")
        row["hardness"] = detail.get("hardness")
        row["fit"] = detail.get("fit")
        row["spec"] = row.get("spec") or detail.get("spec")
        row["dataQuality"] = detail.get("dataQuality") or row.get("dataQuality")
    report["stepVerification"] = step_check
    if request.get("verifyTransfer"):
        from mold_contact import verify_transfer
        try:
            report["transfer"] = verify_transfer(cq, parts_dir, product_components, product_step_path, scale_factor,
                                                 not draft_info.get("applied"), part_files)
        except Exception as exc:
            raise AssemblyError("逐件成型面校核失败，请复核制品及镶件。" + str(exc)[:160]) from exc
    report["springSelectionReview"] = [s["id"] for s in plan.get("springs", []) if s.get("selectionRequired")]
    report["springTravelReview"] = [{k: s[k] for k in ("id", "travelToSolidMm", "requiredTravelMm")}
                                    for s in plan.get("springs", []) if s.get("travelInsufficient")]
    report["sideCoreReview"] = [s["id"] for s in plan.get("sliders", [])
                                if not s["insert"].get("axisVerified") or s["insert"].get("strokeInsufficient")
                                or s["anglePin"]["driveInsufficient"] or s["motion"]["status"] != "clear"]
    report["lifterReview"] = [l["id"] for l in plan.get("lifters", []) if l["motion"]["status"] != "clear"]
    report["degraded"] = bool(report.get("transfer", {}).get("review") or report["lifterReview"] or not step_check["valid"] or interference.get("unexpected") or
                              interference.get("needsReview") or step_check.get("multiSolidComponents") or
                              verification["status"] != "verified" or report["sideCoreReview"] or
                              report["springSelectionReview"])
    if step_check and step_check.get("valid"):
        from solid_check import steel_equivalent_mass
        report["massEstimate"] = steel_equivalent_mass(manifest["parts"], step_check)
    report_path = os.path.join(out_dir, "assembly-report.json")
    write_json(report_path, report)
    files["assemblyReport"] = os.path.abspath(report_path)
    if files["step"] is None and files["stl"] is None:
        raise AssemblyError("加工级三维装配模型与轻量模型都导出失败")
    if preview_triangles > 0 and not preview_records:
        warnings.append("预览网格为空，三维预览将退回示意几何")
    return {
        "ok": True,
        "detail": "machining",
        "files": files,
        "warnings": warnings,
        "degraded": report["degraded"],
        "partCount": len(components),
        "previewTriangles": preview_triangles,
        "report": report,
        "error": None,
    }


def run_assembly(request):
    detail = str(request.get("detail") or "schematic").strip().lower()
    if detail == "machining":
        return run_machining_assembly(request)
    if request.get("productStepPath") and not request.get("explicitSchematic"):
        raise AssemblyError("旧版装配请求缺少分型确认，请重新打开 iUniva 并按原件生成，未导出示意装配")
    cq = import_cadquery()
    design = request.get("design")
    if not isinstance(design, dict) or not design:
        raise AssemblyError("缺少模具设计方案，无法生成三维装配")
    out_dir = os.path.abspath(str(request.get("outDir") or ""))
    if not out_dir:
        raise AssemblyError("缺少输出目录，无法写出三维装配文件")
    ensure_directory(out_dir)
    name = str(request.get("name") or "mold")
    warnings = []
    layout = build_layout(design)
    product_step_path = request.get("productStepPath")
    product_mesh_path = request.get("productMeshPath")
    cavity = design.get("cavity") or {}
    scale_factor = finite_number(cavity.get("scaleFactor"), 1.0)
    if scale_factor <= 0.5 or scale_factor >= 1.5:
        scale_factor = 1.0
    warnings.extend([])
    product_shape = None
    if product_step_path and isinstance(product_step_path, str):
        product_shape, loaded, product_warnings = load_product_shape(cq, product_step_path, scale_factor)
        warnings.extend(product_warnings)
        if loaded and product_shape is None:
            warnings.append("产品实体为空，三维装配按盒形凹腔降级")
    else:
        warnings.append("没有产品实体模型，三维装配按盒形凹腔降级")
    parts = build_assembly(cq, design, layout, product_shape, product_mesh_path, warnings)
    marking = mark_components(cq, parts, warnings)
    marking["schematic"] = True
    shapes = collect_shapes(parts)
    if not shapes:
        raise AssemblyError("三维装配没有生成任何实体，请检查设计方案与产品模型")
    files = {"step": None, "stl": None, "isometricSvg": None, "parts": None}
    degraded = product_shape is None
    step_path = os.path.join(out_dir, "模具装配.step")
    try:
        export_step(cq, shapes, step_path)
        files["step"] = os.path.abspath(step_path)
    except Exception as exc:
        warnings.append("三维装配模型导出失败")
    stl_path = os.path.join(out_dir, "模具装配.stl")
    try:
        export_stl(cq, shapes, stl_path)
        files["stl"] = os.path.abspath(stl_path)
    except Exception as exc:
        warnings.append("轻量模型导出失败")
    if files["step"] is None and files["stl"] is None:
        raise AssemblyError("三维装配模型与轻量模型都导出失败")
    part_records = build_part_meshes(parts, warnings)
    if not part_records:
        warnings.append("没有零件写出预览网格，三维预览可能为空")
    parts_path = os.path.join(out_dir, "assembly-meshes.json")
    write_json(parts_path, {
        "schema": ASSEMBLY_MESH_SCHEMA,
        "parts": part_records,
    })
    files["parts"] = os.path.abspath(parts_path)
    svg_path = os.path.join(out_dir, "等轴测图.svg")
    try:
        svg = build_isometric_svg(name, layout, part_records)
        with open(svg_path, "w", encoding="utf-8") as handle:
            handle.write(svg)
        files["isometricSvg"] = os.path.abspath(svg_path)
    except Exception as exc:
        warnings.append("等轴测图生成失败")
    return {
        "ok": True,
        "files": files,
        "warnings": warnings,
        "degraded": degraded,
        "partCount": len(part_records),
        "marking": marking,
        "layout": {
            "widthMm": round_number(layout["width"], 2),
            "lengthMm": round_number(layout["length"], 2),
            "heightMm": round_number(layout["height"], 2),
            "partingZmm": round_number(layout["partingZ"], 2),
        },
        "error": None,
    }


def parse_arguments(argv):
    input_path = ""
    output_path = ""
    index = 0
    while index < len(argv):
        token = argv[index]
        if token == "--input" and index + 1 < len(argv):
            input_path = argv[index + 1]
            index += 2
            continue
        if token == "--output" and index + 1 < len(argv):
            output_path = argv[index + 1]
            index += 2
            continue
        index += 1
    return input_path, output_path


def main(argv=None):
    argv = list(sys.argv[1:] if argv is None else argv)
    input_path, output_path = parse_arguments(argv)
    if not input_path or not output_path:
        print("用法：mold_assembly.py --input request.json --output result.json", file=sys.stderr)
        return EXIT_ERROR
    try:
        request = read_json(input_path)
    except Exception as exc:
        notify("请求文件读取失败：" + str(exc))
        return EXIT_ERROR
    code = EXIT_ERROR
    try:
        result = run_assembly(request)
        code = EXIT_OK
    except DependencyError as exc:
        result = {"ok": False, "error": str(exc), "warnings": []}
        code = EXIT_DEPENDENCY
    except AssemblyError as exc:
        result = {"ok": False, "error": str(exc), "warnings": []}
        code = EXIT_ERROR
    except Exception as exc:
        result = {
            "ok": False,
            "error": "3D 装配生成失败：" + str(exc)[:400],
            "warnings": [],
            "trace": traceback.format_exc(limit=4),
        }
        code = EXIT_ERROR
    try:
        write_json(output_path, result)
    except Exception as exc:
        notify("结果文件写入失败：" + str(exc))
        return EXIT_ERROR
    notify("3D 装配：" + ("成功" if result.get("ok") else str(result.get("error"))))
    return code


if __name__ == "__main__":
    sys.exit(main())

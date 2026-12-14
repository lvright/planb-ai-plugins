"""
五金模具 P2 成形工艺计算（拉深/展开/DFM）

输入 P0 成形件解析结果 analysis.product（formed shell）或显式几何参数，输出拉深比、
极限拉深比、拉深力、压边力、压力机吨位、毛坯估算、K 因子与 DIN 6935 弯曲展开、
孔到边/孔到圆角/最小宽度 DFM 与起皱/拉裂/圆角/间隙/回弹风险。
热仿真简化实体没有真实料厚：壁厚按 2V/A（两倍体积/表面积）估算，非均匀时显式标注，
不冒充实测料厚；所有结果由公式确定性计算，不使用随机数、不伪造 FEA 结果。

协议
    python3 hmold_forming_process.py --input request.json --output result.json
    request:  { analysis | product, material?, thicknessMm?, quantity?, options?, productStepPath?, features?, holes? }
    result:   { ok, forming, warnings, error, trace? }
    退出码 0 成功 / 1 可读错误 / 2 依赖缺失（需要 cadquery 计算几何但不可用）
"""
import json
import math
import os
import sys
import traceback

SCHEMA_FORMING_PROCESS = "planb-hardware-mold/forming-process/v1"
EXIT_OK = 0
EXIT_ERROR = 1
EXIT_DEPENDENCY = 2
GRAVITY = 9.80665
PLUGIN_ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
MATERIALS_PATH = os.path.join(PLUGIN_ROOT, "data", "materials.json")
STAMP_RULES_PATH = os.path.join(PLUGIN_ROOT, "data", "stamp-rules.json")
DEFAULT_MATERIAL = "SPCC"
DEFAULT_QUANTITY = 20000
DEFAULT_BLANK_ALLOWANCE = 1.05
DEFAULT_PRESS_SERIES = [25, 40, 63, 80, 100, 125, 160, 200, 250, 315, 400]

DRAW_RATIO_TABLE = {
    "carbon-steel": {"first": 2.0, "subsequent": 1.45, "note": "碳钢首次拉深极限系数约 1.8–2.0"},
    "galvanized": {"first": 1.95, "subsequent": 1.42, "note": "镀锌板略保守，避免锌层开裂"},
    "stainless": {"first": 1.85, "subsequent": 1.40, "note": "不锈钢加工硬化快，需中间退火"},
    "high-strength-steel": {"first": 1.70, "subsequent": 1.30, "note": "高强钢成形极限低，必要时改多工序"},
    "aluminum": {"first": 1.90, "subsequent": 1.45, "note": "铝合金延伸率低，圆角与润滑要求高"},
    "copper": {"first": 1.80, "subsequent": 1.40, "note": "铜合金塑性好但易粘模"},
}

BLANK_HOLDER_PRESSURE_TABLE = {
    "carbon-steel": {"base": 2.2, "min": 1.2, "max": 3.0},
    "galvanized": {"base": 2.2, "min": 1.2, "max": 3.0},
    "stainless": {"base": 2.8, "min": 1.8, "max": 3.5},
    "high-strength-steel": {"base": 2.8, "min": 1.8, "max": 3.5},
    "aluminum": {"base": 1.5, "min": 0.8, "max": 2.0},
    "copper": {"base": 1.8, "min": 1.0, "max": 2.4},
}

DRAW_CLEARANCE_FACTOR = {
    "carbon-steel": 1.10,
    "galvanized": 1.10,
    "stainless": 1.15,
    "high-strength-steel": 1.15,
    "aluminum": 1.05,
    "copper": 1.08,
}

DIE_RADIUS_TABLE = {
    "carbon-steel": {"dieMinT": 4.0, "dieMaxT": 8.0, "punchMinT": 3.0, "punchMaxT": 6.0},
    "galvanized": {"dieMinT": 4.0, "dieMaxT": 8.0, "punchMinT": 3.0, "punchMaxT": 6.0},
    "stainless": {"dieMinT": 5.0, "dieMaxT": 9.0, "punchMinT": 4.0, "punchMaxT": 7.0},
    "high-strength-steel": {"dieMinT": 5.0, "dieMaxT": 10.0, "punchMinT": 4.0, "punchMaxT": 8.0},
    "aluminum": {"dieMinT": 3.0, "dieMaxT": 6.0, "punchMinT": 2.5, "punchMaxT": 5.0},
    "copper": {"dieMinT": 3.0, "dieMaxT": 6.0, "punchMinT": 2.5, "punchMaxT": 5.0},
}

# 公开资料整理的 K 因子表（r/t 比值 → K），用于 DIN 6935 弯曲展开；按材料类别做小幅修正
K_FACTOR_TABLE = [
    (0.25, 0.30),
    (0.5, 0.33),
    (1.0, 0.38),
    (1.5, 0.41),
    (2.0, 0.43),
    (3.0, 0.46),
    (4.0, 0.475),
    (5.0, 0.485),
    (8.0, 0.50),
]
K_FACTOR_CLASS_ADJUST = {
    "carbon-steel": 0.0,
    "galvanized": 0.005,
    "stainless": 0.02,
    "high-strength-steel": 0.03,
    "aluminum": -0.03,
    "copper": -0.01,
}

MATERIAL_FALLBACK = {
    "SPCC": {
        "id": "SPCC",
        "name": "SPCC 冷轧碳素钢薄板",
        "class": "carbon-steel",
        "classLabel": "碳钢",
        "densityGCm3": 7.85,
        "defaultThicknessMm": 1.5,
        "thicknessRangeMm": {"min": 0.3, "max": 4},
        "elongationPct": 38,
        "tensileStrengthMPa": 330,
        "yieldStrengthMPa": 210,
        "shearStrengthMPa": 200,
        "clearancePct": 7.5,
        "springbackDeg": 2,
        "minBendRadiusFactor": 0.8,
        "priceCnyPerKg": 5.8,
    },
}

FORMULA_ITEMS = [
    {"id": "nominal-thickness", "expression": "t = 2 × V / A", "unit": "mm", "note": "薄壁壳体中面厚度估算；热仿真简化实体不是实测料厚"},
    {"id": "draw-ratio", "expression": "m = D_blank / d_punch（等效圆直径 D = 2×sqrt(A/π)）", "unit": "1", "note": "非圆件按等效圆直径换算，规则化工程估算"},
    {"id": "draw-force-cylinder", "expression": "F = π × d_punch × t × σb × (D_blank / d_punch − 0.7) / 1000", "unit": "kN", "note": "圆筒形件首次拉深经验公式，σb 取抗拉强度"},
    {"id": "draw-force-perimeter", "expression": "F = L_punch × t × σb × 0.8 / 1000", "unit": "kN", "note": "非圆/矩形件按冲头截面周长 L 估算，取两种估算较大值"},
    {"id": "blank-holder-force", "expression": "F_BH = (A_blank − A_punch) × p / 1000", "unit": "kN", "note": "p 为压边比压（MPa），按材料类别与料厚经验取值"},
    {"id": "press-tonnage", "expression": "T = (F_draw + F_BH + F_strip) × 1.3 / 9.80665", "unit": "T", "note": "总力 × 1.3 安全系数，按标准压力机吨位向上取档"},
    {"id": "draw-energy", "expression": "E = F_total × h（kN × mm = J）", "unit": "J", "note": "拉深功近似，用于能耗评估"},
    {"id": "bend-allowance", "expression": "BA = angle(rad) × (r + K × t)", "unit": "mm", "note": "DIN 6935 弯曲线形式；K 按 r/t 查表并作材料类别修正"},
    {"id": "bend-deduction", "expression": "BD = 2 × (r + t) × tan(angle/2) − BA", "unit": "mm", "note": "90° 折弯展开扣除量，用于折弯件展开校核"},
    {"id": "material-utilization", "expression": "η = A_projected / A_blank × 100%", "unit": "%", "note": "按投影面积与毛坯面积之比估算，未计条料搭边"},
]


def read_json_file(path):
    """
    读取 JSON 文件，失败返回 None
    """
    try:
        with open(path, "r", encoding="utf-8") as handle:
            return json.load(handle)
    except Exception:
        return None


def write_json_file(path, value):
    """
    写 JSON 文件（UTF-8，缩进 2），目录不存在时创建
    """
    folder = os.path.dirname(os.path.abspath(path))
    if folder and not os.path.isdir(folder):
        os.makedirs(folder, exist_ok=True)
    with open(path, "w", encoding="utf-8") as handle:
        json.dump(value, handle, ensure_ascii=False, indent=2)
        handle.write("\n")


def finite_number(value, fallback=0.0):
    """
    数字转换：非数字返回 fallback
    """
    try:
        parsed = float(value)
    except (TypeError, ValueError):
        return fallback
    if math.isnan(parsed) or math.isinf(parsed):
        return fallback
    return parsed


def round_number(value, digits=2):
    """
    数值四舍五入；None/非数返回 0
    """
    return round(finite_number(value), digits)


def clampped(value, low, high):
    """
    数值夹紧到 [low, high]
    """
    return max(low, min(high, value))


def load_materials():
    """
    读取插件 data/materials.json，失败时使用内置板材兜底表
    """
    payload = read_json_file(MATERIALS_PATH)
    sheets = {}
    if isinstance(payload, dict):
        for item in payload.get("sheets") or []:
            if isinstance(item, dict) and item.get("id"):
                sheets[str(item["id"])] = item
    if not sheets:
        sheets = dict(MATERIAL_FALLBACK)
    return sheets


def load_stamp_rules():
    """
    读取 data/stamp-rules.json（压力机系列/间隙/弯曲规则），失败返回空对象
    """
    payload = read_json_file(STAMP_RULES_PATH)
    return payload if isinstance(payload, dict) else {}


def resolve_material(sheets, hint):
    """
    材料别名/大小写匹配：先精确 id，再按名称/别名词包含
    """
    text = str(hint or "").strip()
    if not text:
        return None
    upper = text.upper()
    if upper in sheets:
        return sheets[upper]
    for material_id, sheet in sheets.items():
        if str(material_id).upper() == upper:
            return sheet
        name = str(sheet.get("name") or "")
        if text and (text in name or name.upper().find(upper) >= 0):
            return sheet
        keywords = [str(item).upper() for item in (sheet.get("keywords") or [])]
        if upper in keywords:
            return sheet
    return None


def material_class_of(sheet):
    """
    材料类别：碳钢/镀锌/不锈钢/高强钢/铝/铜
    """
    value = str((sheet or {}).get("class") or "").strip()
    if value:
        return value
    return "carbon-steel"


def material_class_of_material(material):
    """
    材料快照 dict 的类别
    """
    value = str((material or {}).get("class") or "").strip()
    return value or "carbon-steel"


def material_snapshot(sheet, matched, hint):
    """
    输出材料参数快照，保留来源与匹配状态
    """
    data = sheet or MATERIAL_FALLBACK[DEFAULT_MATERIAL]
    return {
        "id": str(data.get("id") or DEFAULT_MATERIAL),
        "name": str(data.get("name") or data.get("id") or DEFAULT_MATERIAL),
        "class": material_class_of(data),
        "classLabel": str(data.get("classLabel") or ""),
        "matched": bool(matched),
        "source": "data/materials.json" if matched else "fallback",
        "inputHint": str(hint or ""),
        "tensileStrengthMPa": round_number(data.get("tensileStrengthMPa"), 1),
        "yieldStrengthMPa": round_number(data.get("yieldStrengthMPa"), 1),
        "shearStrengthMPa": round_number(data.get("shearStrengthMPa"), 1),
        "elongationPct": round_number(data.get("elongationPct"), 1),
        "densityGCm3": round_number(data.get("densityGCm3"), 3),
        "springbackDeg": round_number(data.get("springbackDeg"), 2),
        "minBendRadiusFactor": round_number(data.get("minBendRadiusFactor"), 2),
        "clearancePct": round_number(data.get("clearancePct"), 2),
        "priceCnyPerKg": round_number(data.get("priceCnyPerKg"), 2),
        "thicknessRangeMm": data.get("thicknessRangeMm") or {"min": 0.3, "max": 4},
        "defaultThicknessMm": round_number(data.get("defaultThicknessMm"), 2),
    }


def import_cadquery():
    """
    延迟导入 cadquery/OCP；不可用时抛出依赖错误
    """
    try:
        import cadquery as cq
        return cq
    except Exception as exc:
        raise DependencyError("缺少 cadquery/OCP，无法从 STEP 计算成形件几何：" + str(exc)[:200])


class DependencyError(RuntimeError):
    """
    依赖缺失（退出码 2）
    """


class FormingProcessError(RuntimeError):
    """
    可读业务错误（退出码 1）
    """


def detect_shell_features(shape, bbox):
    """
    从壳体几何识别成形特征：垂直轴圆柱面（转角半径）、圆环面（底部圆角）、
    水平轴小圆柱（侧壁孔）；识别不到时返回空值并降低置信度
    """
    features = {
        "cornerRadiusMm": 0.0,
        "bottomRadiusMm": 0.0,
        "holes": [],
        "detected": False,
        "note": "",
    }
    try:
        from OCP.TopExp import TopExp_Explorer
        from OCP.TopAbs import TopAbs_FACE
        from OCP.TopoDS import TopoDS
        from OCP.BRepAdaptor import BRepAdaptor_Surface
        from OCP.GeomAbs import GeomAbs_Cylinder, GeomAbs_Torus
    except Exception:
        features["note"] = "缺少 OCP 面类型接口，未识别圆角/孔特征"
        return features
    half_x = bbox["x"] / 2.0
    half_y = bbox["y"] / 2.0
    vertical_radii = []
    horizontal_holes = []
    side_fillet_radii = []
    torus_radii = []
    explorer = TopExp_Explorer(shape.wrapped, TopAbs_FACE)
    while explorer.More():
        face = TopoDS.Face_s(explorer.Current())
        surface = BRepAdaptor_Surface(face, True)
        if surface.GetType() == GeomAbs_Cylinder:
            cylinder = surface.Cylinder()
            radius = finite_number(cylinder.Radius())
            axis = cylinder.Axis()
            location = axis.Location()
            direction = axis.Direction()
            dz = abs(finite_number(direction.Z()))
            x = finite_number(location.X())
            y = finite_number(location.Y())
            if dz > 0.9:
                # 垂直轴：靠近四角的圆柱面是转角半径；居中/较大半径视作外形圆角
                if abs(x) > half_x * 0.25 or abs(y) > half_y * 0.25:
                    vertical_radii.append(radius)
            elif radius > 0.2 and radius < min(half_x, half_y) * 0.5:
                # 水平轴圆柱面：只有 UV 方向接近整圆（2π）才是通孔；
                # π/2、π 等局部圆柱面是内角/侧壁过渡圆角，按 R 角处理而不是孔
                try:
                    u_span = abs(finite_number(surface.LastUParameter()) - finite_number(surface.FirstUParameter()))
                except Exception:
                    u_span = 0.0
                if u_span >= 5.5:
                    horizontal_holes.append({
                        "diameterMm": round_number(radius * 2.0, 2),
                        "xMm": round_number(x, 2),
                        "yMm": round_number(y, 2),
                        "axis": "side" if abs(dz) < 0.3 else "oblique",
                        "uSpanRad": round_number(u_span, 3),
                    })
                else:
                    side_fillet_radii.append(radius)
        elif surface.GetType() == GeomAbs_Torus:
            torus = surface.Torus()
            torus_radii.append(finite_number(torus.MinorRadius()))
        explorer.Next()
    if vertical_radii:
        features["cornerRadiusMm"] = round_number(max(vertical_radii), 2)
    if torus_radii:
        features["bottomRadiusMm"] = round_number(max(torus_radii), 2)
    features["holes"] = horizontal_holes
    features["sideFilletRadiiMm"] = [round_number(value, 2) for value in sorted(set(side_fillet_radii))]
    features["detected"] = bool(vertical_radii or torus_radii or horizontal_holes or side_fillet_radii)
    if features["detected"]:
        features["note"] = "由 OCP 圆柱面/圆环面识别转角半径、底部圆角；水平轴圆柱面仅 UV 跨度接近 2π 时判为通孔，局部圆柱面按过渡圆角处理"
    else:
        features["note"] = "未识别到可用的圆角/孔特征"
    return features


def shell_geometry_from_step(step_path, options=None):
    """
    从壳体 STEP 计算 bbox/体积/表面积/拉深深度/薄壁厚度估算与成形特征
    """
    if not step_path or not os.path.isfile(step_path):
        raise FormingProcessError("找不到成形件 STEP 文件：" + str(step_path))
    cq = import_cadquery()
    try:
        imported = cq.importers.importStep(step_path)
        solids = imported.solids().vals()
        if not solids:
            raise FormingProcessError("STEP 中没有实体：" + os.path.basename(step_path))
        # 取表面积最大的实体作为壳体（下盖装配中可能有内部小块）
        solid = max(solids, key=lambda item: finite_number(item.Area()))
        box = solid.BoundingBox()
        volume = finite_number(solid.Volume())
        area = finite_number(solid.Area())
        bbox = {
            "x": round_number(box.xlen, 3),
            "y": round_number(box.ylen, 3),
            "z": round_number(box.zlen, 3),
        }
        thickness = (2.0 * volume / area) if area > 0 else 0.0
        features = detect_shell_features(solid, bbox)
    except FormingProcessError:
        raise
    except Exception as exc:
        raise FormingProcessError("STEP 几何读取失败：" + str(exc)[:300])
    draw_depth = bbox["z"]
    return {
        "source": "step:" + os.path.basename(step_path),
        "stepPath": os.path.abspath(step_path),
        "solids": len(solids),
        "bboxMm": bbox,
        "volumeMm3": round_number(volume, 2),
        "surfaceAreaMm2": round_number(area, 2),
        "projectedAreaMm2": round_number(bbox["x"] * bbox["y"], 2),
        "drawDepthMm": round_number(draw_depth, 3),
        "drawDepthIsEffective": False,
        "nominalThicknessMm": round_number(thickness, 3),
        "thicknessSource": "2V/A",
        "featuresDetected": features["detected"],
        "cornerRadiusMm": features["cornerRadiusMm"],
        "bottomRadiusMm": features["bottomRadiusMm"],
        "detectedHoles": features["holes"],
        "note": features["note"],
        "confidence": "medium" if features["detected"] else "low",
    }


def bbox_values(raw_bbox, fallback=None):
    """
    兼容 P0 的 bboxMm 两种写法：{x,y,z} 或 [x,y,z]
    """
    fallback = fallback or {}
    if isinstance(raw_bbox, dict):
        return [
            finite_number(raw_bbox.get("x"), finite_number(fallback.get("x"))),
            finite_number(raw_bbox.get("y"), finite_number(fallback.get("y"))),
            finite_number(raw_bbox.get("z"), finite_number(fallback.get("z"))),
        ]
    if isinstance(raw_bbox, (list, tuple)) and len(raw_bbox) >= 3:
        return [finite_number(raw_bbox[0]), finite_number(raw_bbox[1]), finite_number(raw_bbox[2])]
    return [finite_number(fallback.get("x")), finite_number(fallback.get("y")), finite_number(fallback.get("z"))]


def product_geometry(product):
    """
    从 P0 analysis.product 提取几何；兼容 bboxMm 字典/数组两种写法，
    缺关键字段时返回 None（由 STEP 路径兜底）
    """
    shell = product.get("shell") if isinstance(product.get("shell"), dict) else {}
    product_bbox = product.get("bboxMm") if isinstance(product.get("bboxMm"), dict) else {}
    bbox_list = bbox_values(shell.get("bboxMm"), product_bbox)
    bbox_x, bbox_y, bbox_z = bbox_list
    if bbox_x <= 0 or bbox_y <= 0 or bbox_z <= 0:
        return None
    volume = finite_number(shell.get("volumeMm3"), finite_number(product.get("volumeMm3")))
    area = finite_number(shell.get("surfaceAreaMm2"), finite_number(product.get("surfaceAreaMm2")))
    thickness = finite_number(shell.get("nominalThicknessMm"), 0.0)
    if thickness <= 0 and area > 0 and volume > 0:
        thickness = 2.0 * volume / area
    declared_depth = finite_number(shell.get("drawDepthMm"))
    draw_depth = declared_depth if declared_depth > 0 else bbox_z
    return {
        "source": "analysis.product",
        "solids": 1,
        "bboxMm": {"x": round_number(bbox_x, 3), "y": round_number(bbox_y, 3), "z": round_number(bbox_z, 3)},
        "volumeMm3": round_number(volume, 2),
        "surfaceAreaMm2": round_number(area, 2),
        "projectedAreaMm2": round_number(bbox_x * bbox_y, 2),
        "drawDepthMm": round_number(draw_depth, 3),
        "drawDepthIsEffective": declared_depth > 0,
        "nominalThicknessMm": round_number(thickness, 3),
        "thicknessSource": "analysis.product",
        "featuresDetected": False,
        "cornerRadiusMm": round_number(shell.get("cornerRadiusMm"), 2),
        "bottomRadiusMm": round_number(shell.get("bottomRadiusMm"), 2),
        "detectedHoles": [],
        "note": "几何取自 analysis.product.shell，未重新读取 STEP",
        "confidence": "medium" if volume > 0 and area > 0 else "low",
    }


def thickness_statistics(product, geometry, override_mm):
    """
    壁厚统计：优先实测采样（min/median/max），否则用 2V/A 估算并显式标注
    """
    shell = product.get("shell") if isinstance(product.get("shell"), dict) else {}
    samples = [round_number(item, 3) for item in (shell.get("thicknessSamples") or []) if finite_number(item) > 0]
    measured = finite_number(shell.get("measuredThicknessMm"), 0.0)
    nominal = finite_number(override_mm, 0.0)
    declared_nominal = finite_number(shell.get("nominalThicknessMm"), 0.0)
    if nominal <= 0 and declared_nominal > 0:
        nominal = declared_nominal
    if nominal <= 0 and samples:
        sorted_samples = sorted(samples)
        nominal = sorted_samples[len(sorted_samples) // 2]
    if nominal <= 0:
        nominal = finite_number(geometry.get("nominalThicknessMm"), 0.0)
    if nominal <= 0:
        nominal = 1.5
    uniform = shell.get("uniform")
    if uniform is None:
        uniform = (max(samples) - min(samples) <= 0.35) if len(samples) >= 3 else None
    return {
        "nominalThicknessMm": round_number(nominal, 3),
        "measuredThicknessMm": round_number(measured, 3) if measured > 0 else None,
        "minMm": round_number(min(samples), 3) if samples else None,
        "medianMm": round_number(sorted(samples)[len(samples) // 2], 3) if samples else None,
        "maxMm": round_number(max(samples), 3) if samples else None,
        "samples": samples[:40],
        "sampleCount": len(samples),
        "uniform": uniform if uniform is not None else None,
        "nonUniformWall": (uniform is False) or (len(samples) >= 3 and max(samples) - min(samples) > 0.35),
        "source": "measured-samples" if samples else ("override" if (override_mm and finite_number(override_mm) > 0) else ("analysis.product.shell" if declared_nominal > 0 else "2V/A-estimate")),
        "confidence": "high" if samples else "low",
        "caveat": (
            ""
            if samples
            else (
                "P0 名义料厚来自壳体射线采样（非均匀壁厚），正式开模需实测料厚或客户展开图确认"
                if declared_nominal > 0
                else "热仿真简化实体无实测壁厚，t 按 2V/A 估算；正式开模需实际料厚或展开图"
            )
        ),
    }


def process_type_of(product, geometry, thickness):
    """
    工艺判定：非平面且 bboxZ 大于 max(3t, 3 mm) 判深拉深，否则 stamping/flat
    """
    declared = str(product.get("processType") or "").strip()
    if declared:
        return declared
    height = finite_number(geometry.get("bboxMm", {}).get("z"))
    threshold = max(3.0 * thickness, 3.0)
    return "deep-draw" if height > threshold else "stamping"


def limiting_draw_ratio(sheet):
    """
    极限拉深比：首次与后续拉深系数（材料表，经验值）
    """
    data = DRAW_RATIO_TABLE.get(material_class_of(sheet), DRAW_RATIO_TABLE["carbon-steel"])
    return {
        "first": round_number(data["first"], 3),
        "subsequent": round_number(data["subsequent"], 3),
        "note": data["note"] + "；来自公开冲压工艺资料经验区间，正式工艺需试模修正",
    }


def compute_draw_sequence(ratio, limiting):
    """
    多工序拉深次数：首次不超过首次极限，后续不超过后续极限
    """
    first = finite_number(limiting.get("first"), 2.0)
    subsequent = finite_number(limiting.get("subsequent"), 1.45)
    if ratio <= first:
        return {"drawCount": 1, "perDrawRatios": [round_number(ratio, 3)], "intermediateDiametersMm": []}
    ratios = [first]
    remaining = ratio / first
    while remaining > 1.0001 and len(ratios) < 8:
        step = min(subsequent, remaining)
        ratios.append(round_number(step, 3))
        remaining /= step
    return {
        "drawCount": len(ratios),
        "perDrawRatios": [round_number(item, 3) for item in ratios],
        "intermediateDiametersMm": [],
        "note": "按首次/后续极限拉深比逐次分配；未做中间退火与回弹补偿校核",
    }


def blank_estimate(product, geometry, thickness, sheet, options, process_type):
    """
    毛坯估算：优先 P0 blankEstimate，否则按中性层面积（表面积/2）× 修边余量；
    长宽按 bbox 纵横比分配，置信度按采样/展开方式降级
    """
    source_blank = product.get("blankEstimate") if isinstance(product.get("blankEstimate"), dict) else {}
    allowance = finite_number(options.get("blankAllowanceFactor"), DEFAULT_BLANK_ALLOWANCE)
    allowance = clampped(allowance, 1.0, 1.15)
    surface = finite_number(geometry.get("surfaceAreaMm2"))
    developed = surface / 2.0
    method = "surface-area-mid-layer"
    confidence = "medium"
    area = finite_number(source_blank.get("areaMm2"))
    if area > 0:
        method = str(source_blank.get("method") or "p0-blank-estimate")
        confidence = str(source_blank.get("confidence") or "medium")
    else:
        if developed <= 0:
            raise FormingProcessError("缺少壳表面积，无法估算毛坯")
        area = developed * allowance
        if str(process_type) == "deep-draw":
            confidence = "low"
    bbox = geometry.get("bboxMm") or {}
    aspect = (finite_number(bbox.get("x")) / finite_number(bbox.get("y"))) if finite_number(bbox.get("y")) > 0 else 1.0
    declared_length = finite_number(source_blank.get("lengthMm"))
    declared_width = finite_number(source_blank.get("widthMm"))
    if declared_length > 0 and declared_width > 0:
        length = declared_length
        width = declared_width
    else:
        length = math.sqrt(area * aspect)
        width = math.sqrt(area / aspect) if aspect > 0 else length
    equivalent_diameter = 2.0 * math.sqrt(area / math.pi)
    return {
        "areaMm2": round_number(area, 2),
        "lengthMm": round_number(length, 2),
        "widthMm": round_number(width, 2),
        "equivalentDiameterMm": round_number(equivalent_diameter, 2),
        "method": method,
        "allowanceFactor": round_number(allowance, 3),
        "allowanceMm": round_number(allowance - 1.0, 3),
        "confidence": confidence,
        "source": "analysis.product.blankEstimate" if finite_number(source_blank.get("areaMm2")) > 0 else "p2-derived",
        "note": "毛坯按矩形/等效圆近似；非规则外形与折弯让位未逐段还原",
    }


def draw_ratio_result(blank, geometry, thickness):
    """
    拉深比：毛坯等效圆直径 / 冲头等效圆直径（按投影面积）
    """
    bbox = geometry.get("bboxMm") or {}
    punch_x = max(0.0, finite_number(bbox.get("x")) - 2.0 * thickness)
    punch_y = max(0.0, finite_number(bbox.get("y")) - 2.0 * thickness)
    punch_area = punch_x * punch_y
    if punch_area <= 0:
        punch_area = finite_number(geometry.get("projectedAreaMm2"))
    punch_diameter = 2.0 * math.sqrt(max(0.0, punch_area) / math.pi)
    blank_diameter = finite_number(blank.get("equivalentDiameterMm"))
    ratio = blank_diameter / punch_diameter if punch_diameter > 0 else 0.0
    return {
        "blankEquivalentDiameterMm": round_number(blank_diameter, 2),
        "punchEquivalentDiameterMm": round_number(punch_diameter, 2),
        "punchProjectedAreaMm2": round_number(punch_area, 2),
        "drawRatio": round_number(ratio, 4),
        "method": "等效圆直径（Blank / Punch 投影面积换算）",
    }


def blank_holder_pressure(sheet, thickness):
    """
    压边比压：材料类别基准值 × 料厚修正，夹紧到经验区间
    """
    table = BLANK_HOLDER_PRESSURE_TABLE.get(material_class_of(sheet), BLANK_HOLDER_PRESSURE_TABLE["carbon-steel"])
    base = finite_number(table.get("base"), 2.2)
    adjusted = base * (1.0 + 0.15 * (1.5 - thickness))
    pressure = clampped(adjusted, finite_number(table.get("min"), 1.0), finite_number(table.get("max"), 3.0))
    return {
        "pressureMPa": round_number(pressure, 3),
        "baseMPa": round_number(base, 3),
        "rangeMPa": [round_number(table.get("min"), 2), round_number(table.get("max"), 2)],
        "method": "p = p_base × (1 + 0.15 × (1.5 − t))，按材料类别取经验区间",
    }


def press_selection(press_rules, required_tonnage_t):
    """
    按 stamp-rules/presses 标准吨位向上取档；缺失时用内置系列
    """
    series = []
    for item in (press_rules.get("presses") or []):
        if isinstance(item, dict) and finite_number(item.get("tonnageT")) > 0:
            series.append(item)
    if not series:
        series = [{"tonnageT": value, "model": "J23-" + str(value)} for value in DEFAULT_PRESS_SERIES]
    series.sort(key=lambda item: finite_number(item.get("tonnageT")))
    for item in series:
        if finite_number(item.get("tonnageT")) >= required_tonnage_t:
            return item
    return series[-1]


def draw_forces(geometry, thickness, sheet, blank, ratio_data, holder_pressure, press_rules, options):
    """
    拉深力/压边力/卸料力/总力/压力机吨位/拉深功
    """
    material = material_snapshot(sheet, True, "")
    tensile = finite_number(material.get("tensileStrengthMPa"), 330.0)
    bbox = geometry.get("bboxMm") or {}
    blank_diameter = finite_number(ratio_data.get("blankEquivalentDiameterMm"))
    punch_diameter = finite_number(ratio_data.get("punchEquivalentDiameterMm"))
    draw_ratio = finite_number(ratio_data.get("drawRatio"))
    punch_perimeter = 2.0 * (max(0.0, finite_number(bbox.get("x")) - 2.0 * thickness) + max(0.0, finite_number(bbox.get("y")) - 2.0 * thickness))
    cylindrical = math.pi * punch_diameter * thickness * tensile * max(0.0, draw_ratio - 0.7) / 1000.0
    perimeter_force = punch_perimeter * thickness * tensile * 0.8 / 1000.0
    draw_force = max(cylindrical, perimeter_force)
    blank_area = finite_number(blank.get("areaMm2"))
    punch_area = finite_number(ratio_data.get("punchProjectedAreaMm2"))
    holder_area = max(0.0, blank_area - punch_area)
    holder_force = holder_area * finite_number(holder_pressure.get("pressureMPa")) / 1000.0
    stripping_factor = finite_number((options.get("strippingFactor") if isinstance(options, dict) else None), 0.06)
    stripping_force = draw_force * stripping_factor
    total_force = draw_force + holder_force + stripping_force
    safety = finite_number((options.get("safetyFactor") if isinstance(options, dict) else None), 1.3)
    required = total_force * safety / GRAVITY
    press = press_selection(press_rules, required)
    press_tonnage = finite_number(press.get("tonnageT"))
    load_ratio = total_force / (press_tonnage * GRAVITY) if press_tonnage > 0 else 0.0
    draw_depth = finite_number(geometry.get("effectiveDrawDepthMm"), finite_number(geometry.get("drawDepthMm")))
    energy = total_force * draw_depth
    return {
        "drawForceKn": round_number(draw_force, 2),
        "drawForceCylindricalKn": round_number(cylindrical, 2),
        "drawForcePerimeterKn": round_number(perimeter_force, 2),
        "blankHolderForceKn": round_number(holder_force, 2),
        "blankHolderPressureMPa": round_number(finite_number(holder_pressure.get("pressureMPa")), 3),
        "holderAreaMm2": round_number(holder_area, 2),
        "strippingForceKn": round_number(stripping_force, 2),
        "totalForceKn": round_number(total_force, 2),
        "safetyFactor": round_number(safety, 2),
        "pressTonnageRequiredT": round_number(required, 2),
        "pressTonnageT": round_number(press_tonnage, 0),
        "pressModel": str(press.get("model") or ""),
        "pressLoadRatio": round_number(load_ratio, 3),
        "energyJ": round_number(energy, 1),
        "drawDepthMm": round_number(draw_depth, 3),
        "method": "拉深力取圆筒公式与周长公式较大值；F_BH 按压边区面积×比压；总力×安全系数选压力机",
    }


def die_radius_and_clearance(sheet, thickness, geometry):
    """
    模具圆角与拉深间隙：按材料类别与料厚的经验倍数
    """
    table = DIE_RADIUS_TABLE.get(material_class_of(sheet), DIE_RADIUS_TABLE["carbon-steel"])
    clearance_factor = DRAW_CLEARANCE_FACTOR.get(material_class_of(sheet), 1.10)
    single_side = clearance_factor * thickness
    return {
        "cornerRadiusMm": round_number(geometry.get("cornerRadiusMm"), 2),
        "bottomFilletMm": round_number(geometry.get("bottomRadiusMm"), 2),
        "dieRadiusRecommendedMm": {
            "min": round_number(table["dieMinT"] * thickness, 2),
            "max": round_number(table["dieMaxT"] * thickness, 2),
        },
        "punchRadiusRecommendedMm": {
            "min": round_number(table["punchMinT"] * thickness, 2),
            "max": round_number(table["punchMaxT"] * thickness, 2),
        },
        "clearance": {
            "singleSideMm": round_number(single_side, 3),
            "factor": round_number(clearance_factor, 3),
            "punchDiameterOffsetMm": round_number(single_side * 2.0 / 2.0, 3),
            "note": "拉深间隙按单边 c = (1.05–1.15) × t 的经验系数，精整工序另计",
        },
    }


def interpolate_k_factor(ratio):
    """
    按 r/t 比值线性插值 DIN 6935 表
    """
    points = K_FACTOR_TABLE
    if ratio <= points[0][0]:
        return points[0][1]
    if ratio >= points[-1][0]:
        return points[-1][1]
    for index in range(1, len(points)):
        x0, y0 = points[index - 1]
        x1, y1 = points[index]
        if x0 <= ratio <= x1:
            return y0 + (y1 - y0) * (ratio - x0) / (x1 - x0)
    return 0.42


def k_factor_for(sheet, thickness, radius):
    """
    DIN 6935 形式 K 因子：r/t 查表 + 材料类别修正，夹紧到 0.28–0.52
    """
    ratio = finite_number(radius) / thickness if thickness > 0 else 0.0
    base = interpolate_k_factor(ratio)
    adjust = K_FACTOR_CLASS_ADJUST.get(material_class_of(sheet), 0.0)
    value = clampped(base + adjust, 0.28, 0.52)
    return {
        "rOverT": round_number(ratio, 3),
        "kFactor": round_number(value, 4),
        "baseKFactor": round_number(base, 4),
        "classAdjust": round_number(adjust, 4),
        "method": "DIN 6935 弯曲线 K 因子表插值 + 材料类别修正（公开资料整理）",
    }


def bend_allowance_mm(sheet, thickness, radius, angle_deg):
    """
    弯曲线长度 BA = angle(rad) × (r + K × t)
    """
    factor = k_factor_for(sheet, thickness, radius)
    angle = math.radians(finite_number(angle_deg))
    value = angle * (finite_number(radius) + factor["kFactor"] * finite_number(thickness))
    return {
        "bendAllowanceMm": round_number(value, 3),
        "angleDeg": round_number(angle_deg, 2),
        "radiusMm": round_number(radius, 3),
        "kFactor": factor["kFactor"],
        "method": "DIN 6935 弯曲线公式",
    }


def bend_deduction_mm(sheet, thickness, radius, angle_deg):
    """
    折弯扣除 BD = 2 × (r + t) × tan(angle/2) − BA
    """
    allowance = bend_allowance_mm(sheet, thickness, radius, angle_deg)
    angle = math.radians(finite_number(angle_deg))
    value = 2.0 * (finite_number(radius) + finite_number(thickness)) * math.tan(angle / 2.0) - allowance["bendAllowanceMm"]
    return {
        "bendDeductionMm": round_number(value, 3),
        "bendAllowanceMm": allowance["bendAllowanceMm"],
        "method": "折弯扣除 = 2 × (r + t) × tan(θ/2) − BA",
    }


def bend_interface(sheet, thickness):
    """
    折弯展开接口示例：覆盖 r/t = 0.5–4 的 K 因子与 90° 弯曲线长度
    """
    examples = []
    for ratio in [0.5, 1.0, 2.0, 3.0, 4.0]:
        radius = round_number(ratio * thickness, 3)
        factor = k_factor_for(sheet, thickness, radius)
        allowance = bend_allowance_mm(sheet, thickness, radius, 90)
        deduction = bend_deduction_mm(sheet, thickness, radius, 90)
        examples.append({
            "rOverT": ratio,
            "radiusMm": radius,
            "kFactor": factor["kFactor"],
            "bendAllowance90Mm": allowance["bendAllowanceMm"],
            "bendDeduction90Mm": deduction["bendDeductionMm"],
        })
    return {
        "method": "DIN 6935 / 中性层展开",
        "examples": examples,
        "flatLengthFormula": "L = Σ直边 + ΣBA − Σ折弯扣除（按工艺定义选择 BA 或 BD 之一）",
    }


def collect_holes(product, geometry):
    """
    汇总孔/开口：优先 product.openings / product.holes，退化时用 STEP 侧壁圆柱近似
    """
    holes = []
    for index, item in enumerate(product.get("openings") or []):
        if not isinstance(item, dict):
            continue
        diameter = finite_number(item.get("diameterMm"))
        width = finite_number(item.get("widthMm"))
        height = finite_number(item.get("heightMm"))
        holes.append({
            "id": str(item.get("id") or "O" + str(index + 1)),
            "shape": str(item.get("shape") or "polygon"),
            "diameterMm": round_number(diameter, 2),
            "widthMm": round_number(width, 2),
            "heightMm": round_number(height, 2),
            "xMm": round_number(item.get("xMm"), 2),
            "yMm": round_number(item.get("yMm"), 2),
            "source": "product.openings",
        })
    if holes:
        return holes
    for index, item in enumerate(product.get("holes") or []):
        if not isinstance(item, dict):
            continue
        holes.append({
            "id": str(item.get("id") or "H" + str(index + 1)),
            "shape": "circle",
            "diameterMm": round_number(item.get("diameterMm"), 2),
            "widthMm": round_number(item.get("diameterMm"), 2),
            "heightMm": round_number(item.get("diameterMm"), 2),
            "xMm": round_number(item.get("xMm"), 2),
            "yMm": round_number(item.get("yMm"), 2),
            "source": "product.holes",
        })
    if holes:
        return holes
    for index, item in enumerate(geometry.get("detectedHoles") or []):
        holes.append({
            "id": "S" + str(index + 1),
            "shape": "circle",
            "diameterMm": round_number(item.get("diameterMm"), 2),
            "widthMm": round_number(item.get("diameterMm"), 2),
            "heightMm": round_number(item.get("diameterMm"), 2),
            "xMm": round_number(item.get("xMm"), 2),
            "yMm": round_number(item.get("yMm"), 2),
            "source": "step-cylinder-face",
        })
    return holes


def dfm_checks(product, geometry, thickness, holes):
    """
    通用 DFM：孔到边/孔到圆角/孔间距/最小宽度；阈值按成形后冲孔经验（1.0t/1.5t/2.0t）
    """
    checks = []
    bbox = geometry.get("bboxMm") or {}
    half_x = finite_number(bbox.get("x")) / 2.0
    half_y = finite_number(bbox.get("y")) / 2.0
    required_edge = 1.0 * thickness
    required_corner = 1.5 * thickness
    checkable = [hole for hole in holes if hole.get("diameterMm") > 0 or hole.get("widthMm") > 0]
    if not checkable:
        checks.append({
            "code": "hole-edge",
            "level": "unknown",
            "title": "孔到边 DFM",
            "detail": "缺少开口/孔坐标（P0 未提供 product.openings/holes），本项跳过；正式开模前需从图纸或 3D 孔特征补全",
            "actualMm": None,
            "requiredMm": round_number(required_edge, 2),
        })
        return checks
    edge_results = []
    corner_results = []
    width_results = []
    for hole in checkable:
        radius = max(hole.get("diameterMm", 0) / 2.0, hole.get("widthMm", 0) / 2.0)
        distance_x = min(abs(hole.get("xMm", 0) - half_x), abs(hole.get("xMm", 0) + half_x))
        distance_y = min(abs(hole.get("yMm", 0) - half_y), abs(hole.get("yMm", 0) + half_y))
        edge = min(distance_x, distance_y) - radius
        corner = math.hypot(half_x - abs(hole.get("xMm", 0)), half_y - abs(hole.get("yMm", 0))) - radius
        edge_results.append({"id": hole.get("id"), "actualMm": round_number(edge, 2)})
        corner_results.append({"id": hole.get("id"), "actualMm": round_number(corner, 2)})
        if hole.get("shape") == "circle":
            width_results.append({"id": hole.get("id"), "actualMm": round_number(hole.get("diameterMm", 0), 2)})
        else:
            width_results.append({"id": hole.get("id"), "actualMm": round_number(min(hole.get("widthMm", 0), hole.get("heightMm", 0)), 2)})
    min_edge = min(item["actualMm"] for item in edge_results)
    min_corner = min(item["actualMm"] for item in corner_results)
    min_width = min(item["actualMm"] for item in width_results)
    required_width = 2.0 * thickness
    checks.append({
        "code": "hole-edge",
        "level": "ok" if min_edge >= required_edge else ("warn" if min_edge >= required_edge * 0.8 else "fail"),
        "title": "孔到边距离",
        "detail": "最小孔到边 " + str(min_edge) + " mm，要求 ≥ 1.0t（" + str(round_number(required_edge, 2)) + " mm）；拉深后冲孔需考虑材料流动",
        "actualMm": min_edge,
        "requiredMm": round_number(required_edge, 2),
        "items": edge_results[:20],
    })
    checks.append({
        "code": "hole-to-corner",
        "level": "ok" if min_corner >= required_corner else ("warn" if min_corner >= required_corner * 0.8 else "fail"),
        "title": "孔到圆角/凸角",
        "detail": "最小孔到凸角距离 " + str(min_corner) + " mm，要求 ≥ 1.5t（" + str(round_number(required_corner, 2)) + " mm）",
        "actualMm": min_corner,
        "requiredMm": round_number(required_corner, 2),
    })
    checks.append({
        "code": "min-opening-width",
        "level": "ok" if min_width >= required_width else ("warn" if min_width >= required_width * 0.8 else "fail"),
        "title": "最小开口宽度",
        "detail": "最小开口宽度 " + str(min_width) + " mm，要求 ≥ 2.0t（" + str(round_number(required_width, 2)) + " mm）以保冲头强度",
        "actualMm": min_width,
        "requiredMm": round_number(required_width, 2),
    })
    hole_count = len(checkable)
    checks.append({
        "code": "hole-count",
        "level": "ok" if hole_count >= 1 else "warn",
        "title": "开口数量",
        "detail": "识别 " + str(hole_count) + " 个开口/孔（" + str(len([item for item in checkable if item.get("shape") == "circle"])) + " 个圆形）",
        "actualMm": None,
        "requiredMm": None,
    })
    return checks


def risk_items(product, geometry, thickness, blank, draw, limiting, force_data, radius_clearance, dfm, material, options):
    """
    风险清单：非均匀壁厚/热仿真实体、拉裂、起皱、圆角、间隙、回弹、利用率
    """
    risks = []
    process_type = str(product.get("processType") or "")
    source_kind = str(options.get("sourceKind") or product.get("sourceKind") or "")
    thermal = source_kind == "thermal-sim" or "热仿真" in str((product.get("componentName") or "")) or "热仿真" in str((product.get("sourceNote") or ""))
    if thermal or not product.get("shell") or product.get("shell", {}).get("uniform") is False:
        risks.append({
            "code": "thermal-sim-solid",
            "severity": "high",
            "title": "热仿真简化实体 / 非等料厚",
            "detail": "输入为热仿真简化实体，壁厚非均匀且无实测料厚；当前 t=" + str(round_number(thickness, 3)) + " mm 按 2V/A 估算，不能作为正式开模壁厚依据",
            "suggestion": "正式开模前用实测料厚或客户展开图重算；关键尺寸做试模确认",
        })
    if draw.get("drawCount", 1) > 1:
        risks.append({
            "code": "multi-draw",
            "severity": "medium" if draw.get("drawCount", 1) == 2 else "high",
            "title": "需要多工序拉深",
            "detail": "总拉深比 " + str(draw.get("drawRatio")) + " > 首次极限 " + str(draw.get("limitingDrawRatio")) + "，估算需 " + str(draw.get("drawCount")) + " 次拉深（每道 " + "/".join(str(item) for item in draw.get("perDrawRatios") or []) + "）",
            "suggestion": "增加中间退火、工序间检验与拉深油；必要时改多工位连续模",
        })
    if draw.get("drawRatio", 0) > limiting.get("first", 2.0):
        risks.append({
            "code": "draw-ratio-exceeded",
            "severity": "high",
            "title": "首次拉深比超过材料极限",
            "detail": "drawRatio=" + str(draw.get("drawRatio")) + " > LDR=" + str(draw.get("limitingDrawRatio")),
            "suggestion": "必须多工序拉深；核对材料延伸率与圆角半径",
        })
    if force_data.get("pressLoadRatio", 0) > 0.8:
        risks.append({
            "code": "press-load-high",
            "severity": "high" if force_data.get("pressLoadRatio", 0) > 0.9 else "medium",
            "title": "压力机负载率偏高",
            "detail": "所选 " + str(force_data.get("pressTonnageT")) + " T 压力机负载率 " + str(round_number(force_data.get("pressLoadRatio", 0) * 100.0, 1)) + "%，超过 80% 建议上限",
            "suggestion": "选大一级压力机，或分序降低同时受力",
        })
    flange_ratio = finite_number(blank.get("areaMm2")) / finite_number(geometry.get("projectedAreaMm2")) if finite_number(geometry.get("projectedAreaMm2")) > 0 else 0.0
    if flange_ratio > 1.3 or (thickness < 1.2 and draw.get("drawCount", 1) > 1):
        risks.append({
            "code": "wrinkling",
            "severity": "medium",
            "title": "起皱风险（压边/法兰）",
            "detail": "毛坯面积/投影面积 = " + str(round_number(flange_ratio, 3)) + "，法兰区较大；压边比压 " + str(round_number(force_data.get("blankHolderPressureMPa", 0), 2)) + " MPa 需按试模调整，压边不足会起皱、过大则拉裂",
            "suggestion": "按经验比压先取中值，试模时调整压边力；必要时增加拉深筋或分序",
        })
    springback = finite_number(material.get("springbackDeg"))
    if springback > 0:
        severity = "medium" if (springback >= 3.0 or material_class_of_material(material) in ("stainless", "high-strength-steel")) else "low"
        risks.append({
            "code": "springback",
            "severity": severity,
            "title": "回弹风险（经验估算）",
            "detail": "材料经验回弹角约 " + str(round_number(springback, 2)) + "°；深拉深件回弹影响直径/高度与法兰平面度，本模块不做回弹仿真",
            "suggestion": "模具型面按经验回弹角预补偿，首件试模实测后修模；关键尺寸留修模余量",
        })
    clearance_value = finite_number((radius_clearance.get("clearance") or {}).get("singleSideMm"))
    if clearance_value > 0:
        risks.append({
            "code": "draw-clearance",
            "severity": "low" if thickness >= 1.2 else "medium",
            "title": "拉深间隙",
            "detail": "推荐单边拉深间隙 c=" + str(round_number(clearance_value, 3)) + " mm（按 (1.05–1.15)t）；间隙过小会拉裂/擦伤，过大起皱与尺寸超差",
            "suggestion": "按材料与精度取系数，试模后按壁厚减薄与表面质量微调；精整工序单独留间隙",
        })
    if thickness <= 0.5:
        risks.append({
            "code": "thin-wall",
            "severity": "medium",
            "title": "薄壁成形",
            "detail": "估算料厚 " + str(round_number(thickness, 3)) + " mm，拉深时易起皱/拉裂",
            "suggestion": "控制压边力与间隙，必要时改多工序或换高强度材料",
        })
    corner = finite_number(radius_clearance.get("cornerRadiusMm"))
    bottom = finite_number(radius_clearance.get("bottomFilletMm"))
    punch_min = finite_number((radius_clearance.get("punchRadiusRecommendedMm") or {}).get("min"))
    die_min = finite_number((radius_clearance.get("dieRadiusRecommendedMm") or {}).get("min"))
    if bottom > 0 and bottom < punch_min:
        risks.append({
            "code": "punch-radius-small",
            "severity": "medium",
            "title": "底部圆角小于推荐值",
            "detail": "底部圆角 " + str(bottom) + " mm < 推荐最小 " + str(punch_min) + " mm，拉深时易开裂",
            "suggestion": "增大凸模圆角或分序成形；必要时改材料",
        })
    if corner > 0 and die_min > 0 and corner < die_min:
        risks.append({
            "code": "die-radius-small",
            "severity": "medium",
            "title": "转角半径小于推荐值",
            "detail": "转角半径 " + str(corner) + " mm < 凹模推荐最小 " + str(die_min) + " mm，易起皱/拉裂",
            "suggestion": "增大凹模圆角或降低拉深速度，必要时增加整形工序",
        })
    failing = [item for item in dfm if item.get("level") == "fail"]
    if failing:
        risks.append({
            "code": "dfm-blocker",
            "severity": "high",
            "title": "DFM 硬性不满足",
            "detail": "；".join(item["title"] + "=" + str(item.get("actualMm")) + "mm" for item in failing),
            "suggestion": "调整孔位/开口尺寸或改冲孔顺序；正式设计前与工艺工程师确认",
        })
    utilization = finite_number(blank.get("utilizationPct"))
    if utilization > 0 and utilization < 45:
        risks.append({
            "code": "material-utilization",
            "severity": "low",
            "title": "材料利用率偏低",
            "detail": "毛坯利用率约 " + str(round_number(utilization, 1)) + "%，低于 45%",
            "suggestion": "优化排样/毛坯形状；核对是否可用拼焊或连续模套裁",
        })
    if process_type == "deep-draw" and not risks:
        risks.append({
            "code": "process-note",
            "severity": "low",
            "title": "深拉深工艺提示",
            "detail": "按 bboxZ > max(3t, 3 mm) 判为深拉深；本模块为规则校核，不含 FEA 与回弹仿真",
            "suggestion": "首件试模实测壁厚减薄与回弹，再冻结工艺参数",
        })
    return risks


def evaluating_verdict(dfm, risks, draw):
    """
    总体结论：fail 或高危风险 → conditional；拉深比超限 → not-recommended？
    这里只给 ok/conditional 两档，避免越权判定接单。
    """
    hard_fail = [item for item in dfm if item.get("level") == "fail"]
    high_risks = [item for item in risks if item.get("severity") == "high"]
    blockers = [item["code"] for item in hard_fail] + [item["code"] for item in high_risks]
    cautions = [item["code"] for item in risks if item.get("severity") == "medium"]
    if blockers:
        status = "conditional"
    elif cautions or (draw.get("drawCount", 1) > 1):
        status = "conditional"
    else:
        status = "ok"
    return {"status": status, "blockers": blockers, "cautions": cautions}


def extract_product(payload):
    """
    从请求提取 analysis/product；允许只给 product 或裸 analysis
    """
    analysis = payload.get("analysis") if isinstance(payload.get("analysis"), dict) else {}
    product = payload.get("product") if isinstance(payload.get("product"), dict) else None
    if product is None:
        product = analysis.get("product") if isinstance(analysis.get("product"), dict) else {}
    if not isinstance(product, dict) or not product:
        raise FormingProcessError("请求缺少 analysis.product（成形件解析结果）或 product 几何字段")
    return analysis, product


def build_forming_process(payload):
    """
    主计算入口：analysis.product/显式几何 → 成形工艺、力、毛坯、K 因子、DFM、风险
    """
    options = payload.get("options") if isinstance(payload.get("options"), dict) else {}
    merge_options = dict(options)
    for key in ["strippingFactor", "safetyFactor", "blankAllowanceFactor", "sourceKind"]:
        if key in payload and payload[key] is not None:
            merge_options[key] = payload[key]
    quantity = finite_number(payload.get("quantity"), finite_number(merge_options.get("quantity"), DEFAULT_QUANTITY))
    analysis, product = extract_product(payload)
    warnings = []
    assumptions = []

    sheets = load_materials()
    material_hint = str(
        payload.get("material")
        or merge_options.get("material")
        or product.get("materialHint")
        or product.get("material")
        or (analysis.get("product") or {}).get("materialHint")
        or ""
    ).strip()
    sheet = resolve_material(sheets, material_hint)
    matched = sheet is not None
    if sheet is None:
        sheet = sheets.get(DEFAULT_MATERIAL) or MATERIAL_FALLBACK[DEFAULT_MATERIAL]
        warnings.append("材料 " + (material_hint or "未指定") + " 不在材料目录，按 " + DEFAULT_MATERIAL + " 计算")
        assumptions.append("材料按 " + DEFAULT_MATERIAL + " 假设，需客户确认")
    material = material_snapshot(sheet, matched, material_hint)

    geometry = product_geometry(product)
    step_path = str(
        payload.get("productStepPath")
        or analysis.get("productStepPath")
        or product.get("productStepPath")
        or product.get("stepPath")
        or product.get("shellStepPath")
        or ""
    )
    if geometry is None or (finite_number(geometry.get("volumeMm3")) <= 0 and step_path):
        geometry = shell_geometry_from_step(step_path or "", merge_options)
        warnings.append("几何取自 productStepPath 重新计算的壳体 STEP；P0 analysis.product.shell 不完整")
    if geometry is None:
        raise FormingProcessError("缺少 product.shell 几何且没有可用的 productStepPath")

    shell_override = payload.get("thicknessMm")
    if shell_override is None:
        shell_override = merge_options.get("thicknessMm")
    thickness_data = thickness_statistics(product, geometry, shell_override)
    thickness = finite_number(thickness_data.get("nominalThicknessMm"))
    if thickness <= 0:
        raise FormingProcessError("无法确定料厚（名义厚度 ≤ 0）")
    if thickness_data.get("source") != "measured-samples":
        if thickness_data.get("source") == "analysis.product.shell":
            warnings.append("名义料厚来自 P0 analysis.product.shell（射线采样名义值）；壁厚非均匀，正式开模需实测确认")
            assumptions.append("名义料厚 " + str(round_number(thickness, 3)) + " mm 取自 P0 射线采样名义值，非全件实测料厚")
        else:
            warnings.append("壁厚按 2V/A 估算，未提供实测壁厚采样；热仿真简化实体的料厚风险需人工确认")
            assumptions.append("名义料厚 " + str(round_number(thickness, 3)) + " mm 由壳体体积/表面积估算，不是实测料厚")
    if thickness_data.get("nonUniformWall"):
        warnings.append("壁厚采样显示非均匀（min/max 差超过 0.35 mm），拉深工艺与毛坯需按展开图复核")
    process_type = process_type_of(product, geometry, thickness)
    if process_type == "deep-draw":
        assumptions.append("按 bboxZ > max(3t, 3 mm) 判为深拉深，成形工艺按拉深模估算")
    draw_depth = finite_number(geometry.get("drawDepthMm"))
    if geometry.get("drawDepthIsEffective"):
        effective_depth = max(0.0, draw_depth)
    else:
        effective_depth = max(0.0, draw_depth - thickness)
    geometry = dict(geometry)
    geometry["effectiveDrawDepthMm"] = round_number(effective_depth, 3)
    geometry["projectedAreaMm2"] = round_number(finite_number(geometry.get("projectedAreaMm2"), finite_number(geometry.get("bboxMm", {}).get("x")) * finite_number(geometry.get("bboxMm", {}).get("y"))), 2)
    geometry["processType"] = process_type

    limiting = limiting_draw_ratio(sheet)
    blank = blank_estimate(product, geometry, thickness, sheet, merge_options, process_type)
    ratio_data = draw_ratio_result(blank, geometry, thickness)
    projection_area = finite_number(geometry.get("projectedAreaMm2"))
    blank_area = finite_number(blank.get("areaMm2"))
    blank["utilizationPct"] = round_number((projection_area / blank_area * 100.0) if blank_area > 0 else 0.0, 2)
    blank["utilizationNote"] = "按产品投影面积 / 毛坯面积估算，未计条料搭边与工艺废料"
    sequence = compute_draw_sequence(finite_number(ratio_data.get("drawRatio")), limiting)
    ratio_data["limitingDrawRatio"] = limiting["first"]
    ratio_data["subsequentLimitingDrawRatio"] = limiting["subsequent"]
    ratio_data["drawCount"] = sequence["drawCount"]
    ratio_data["perDrawRatios"] = sequence["perDrawRatios"]
    ratio_data["multiDrawNote"] = sequence.get("note", "")
    ratio_data["verdict"] = "single-draw" if sequence["drawCount"] <= 1 else "multi-draw"
    holder = blank_holder_pressure(sheet, thickness)
    stamp_rules = load_stamp_rules()
    forces = draw_forces(geometry, thickness, sheet, blank, ratio_data, holder, stamp_rules, merge_options)
    radius_clearance = die_radius_and_clearance(sheet, thickness, geometry)
    holes = collect_holes(product, geometry)
    dfm = dfm_checks(product, geometry, thickness, holes)
    bend_interface_data = bend_interface(sheet, thickness)
    bend_results = []
    for index, bend in enumerate(product.get("bends") or []):
        if not isinstance(bend, dict):
            continue
        angle = finite_number(bend.get("angleDeg"), 90.0)
        radius = finite_number(bend.get("radiusMm"), 0.0)
        if radius <= 0:
            radius = finite_number(material.get("minBendRadiusFactor"), 0.8) * thickness
        bend_results.append({
            "id": str(bend.get("id") or "B" + str(index + 1)),
            "angleDeg": round_number(angle, 2),
            "radiusMm": round_number(radius, 3),
            "bendAllowanceMm": bend_allowance_mm(sheet, thickness, radius, angle)["bendAllowanceMm"],
            "bendDeductionMm": bend_deduction_mm(sheet, thickness, radius, angle)["bendDeductionMm"],
        })
    risks = risk_items(product, geometry, thickness, blank, ratio_data, limiting, forces, radius_clearance, dfm, material, merge_options)
    verdict = evaluating_verdict(dfm, risks, ratio_data)
    if quantity < 500:
        warnings.append("订单量 " + str(quantity) + " 件偏小，开模摊销压力大（本模块只影响报价/交期，不影响成形力）")
    assumptions.extend([
        "拉深力/压边力为规则经验公式估算，不含 FEA 与回火/回弹仿真",
        "毛坯按中性层面积与矩形/等效圆近似，非规则外形与折弯让位未逐段还原",
        "圆角/间隙按材料类别与料厚的经验倍数推荐，最终以模具设计与试模为准",
    ])
    result = {
        "schema": SCHEMA_FORMING_PROCESS,
        "quantity": int(quantity) if quantity >= 0 else DEFAULT_QUANTITY,
        "material": material,
        "geometry": {
            "source": geometry.get("source"),
            "processType": process_type,
            "bboxMm": geometry.get("bboxMm"),
            "volumeMm3": geometry.get("volumeMm3"),
            "surfaceAreaMm2": geometry.get("surfaceAreaMm2"),
            "projectedAreaMm2": round_number(projection_area, 2),
            "drawDepthMm": round_number(draw_depth, 3),
            "effectiveDrawDepthMm": round_number(effective_depth, 3),
            "nominalThicknessMm": round_number(thickness, 3),
            "thickness": thickness_data,
            "cornerRadiusMm": geometry.get("cornerRadiusMm"),
            "bottomRadiusMm": geometry.get("bottomRadiusMm"),
            "confidence": geometry.get("confidence"),
            "note": geometry.get("note"),
        },
        "blankEstimate": blank,
        "draw": ratio_data,
        "limitingDrawRatio": limiting,
        "forces": forces,
        "radii": radius_clearance,
        "kFactor": bend_interface_data["examples"][2] if bend_interface_data["examples"] else {},
        "bendInterface": bend_interface_data,
        "bends": bend_results,
        "holes": holes,
        "dfm": dfm,
        "risks": risks,
        "verdict": verdict,
        "assumptions": assumptions,
        "warnings": warnings,
        "limits": [
            "解析校核，不是 FEA：无起皱/回弹/壁厚减薄数值仿真",
            "热仿真简化实体的壁厚按 2V/A 估算，不能代替实测料厚或客户展开图",
            "毛坯/拉深次数/K 因子为规则化工程估算，正式模具需工艺评审与试模",
        ],
        "formulas": FORMULA_ITEMS,
        "references": [
            "GB/T 2851 冲模模架、GB/T 2861 导向件（标准件参数见 data/standards 规划）",
            "DIN 6935 弯曲展开与 K 因子（公开资料整理）",
            "冲压工艺手册拉深力/压边力经验公式（公开资料整理，采购前核对）",
        ],
        "confidence": "low" if (thickness_data.get("source") != "measured") else "medium",
    }
    return {"ok": True, "forming": result, "warnings": warnings, "error": None}


def parse_arguments(argv):
    """
    解析 --input/--output 参数
    """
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
    """
    CLI 入口：按 Python 辅助进程协议读写 JSON，返回退出码
    """
    argv = list(sys.argv[1:] if argv is None else argv)
    input_path, output_path = parse_arguments(argv)
    if not input_path or not output_path:
        print("用法：hmold_forming_process.py --input request.json --output result.json", file=sys.stderr)
        return EXIT_ERROR
    payload = read_json_file(input_path)
    if payload is None:
        print("请求文件读取失败：" + input_path, file=sys.stderr)
        return EXIT_ERROR
    code = EXIT_ERROR
    try:
        result = build_forming_process(payload)
        code = EXIT_OK
    except DependencyError as exc:
        result = {"ok": False, "forming": None, "warnings": [], "error": str(exc)}
        code = EXIT_DEPENDENCY
    except FormingProcessError as exc:
        result = {"ok": False, "forming": None, "warnings": [], "error": str(exc)}
        code = EXIT_ERROR
    except Exception as exc:
        result = {
            "ok": False,
            "forming": None,
            "warnings": [],
            "error": "成形工艺计算失败：" + str(exc)[:400],
            "trace": traceback.format_exc(limit=4),
        }
        code = EXIT_ERROR
    if output_path:
        write_json_file(output_path, result)
    return code


if __name__ == "__main__":
    sys.exit(main())

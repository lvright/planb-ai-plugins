"""
注塑模具 P2 CAE 桥接

把方案目录里的 product.step 变成可复核的 CAE 输入包：gmsh 生成 C3D4 体网格、
CalculiX 热-弹性 deck（材料/截面/初始温度/静态步/三点约束/节点温度梯度/位移应力输出），
可选真实调用 ccx 并解析 .frd/.dat 得到最大位移与最大 von Mises；同时从同一份 STEP
导出 product.stl 并生成 openInjMoldSim/OpenFOAM 填充-保压-冷却 case 骨架与进程参数。
求解器缺失或运行失败时只导出、只降级（solver-missing / solver-failed），不伪造数值

协议
    python3 mold_cae.py --input request.json --output result.json
    request:  { report?/reportPath?/scheme?, design?, analysis?, schemeDir?,
                productStepPath?, outDir?, name?, material?, options? }
    result:   { ok, cae, files, warnings, error }
    退出码 0 成功（含 solver-missing 降级）/ 1 可读错误 / 2 环境依赖不足

单位约定：mm / N / MPa / t / s（CalculiX 一致单位），温度 °C；OpenFOAM case 用 m / K
"""
import datetime
import json
import math
import os
import re
import shutil
import stat
import subprocess
import sys
import time
import traceback

FLOAT_PATTERN = re.compile(r"[-+]?(?:[0-9]+\.[0-9]*|\.[0-9]+|[0-9]+)(?:[Ee][-+]?[0-9]+)?")

SCHEMA_CAE = "planb-mold/cae/v1"
SCHEMA_MATERIALS = "planb-mold/cae-materials/v1"
SCHEMA_OPENFOAM_CASE = "planb-mold/cae-openfoam-case/v1"
EXIT_OK = 0
EXIT_ERROR = 1
EXIT_DEPENDENCY = 2

PLUGIN_ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
DATA_DIR = os.path.join(PLUGIN_ROOT, "data")
DEFAULT_OUTPUT_DIR = "/tmp/planb-injection-mold-cae"
DEFAULT_MESH_SIZE_MM = 4.0
MIN_MESH_SIZE_MM = 2.0
MAX_MESH_SIZE_MM = 10.0
TARGET_MAX_NODES = 30000
DEFAULT_GRADIENT_K = 20.0
DEFAULT_TEMPERATURE_DROP_K = 180.0
DEFAULT_TIMEOUT_S = 300
PROBE_TIMEOUT_S = 8
DEFAULT_FOAM_CELLS = 20
FOAM_LAYER_COUNT = 2
PROCESS_TEMPLATE_VERSION = "1.0.0"

CAE_LIMITS = [
    "研究/筛选级：CalculiX 为线弹性热-应力趋势，材料为各向同性参考值，不含黏弹性、结晶、取向与真实模具接触",
    "三点约束只消除刚体位移，均匀温度场下不产生约束应力；厚度方向抛物线梯度才产生残余热应力，数值只作趋势参考",
    "OpenFOAM/openInjMoldSim case 是研究级骨架：网格、入口/出口与边界层需专业 CAE 工程师按实际浇口与工艺复核后才能求解",
    "不是 Moldflow/Moldex3D 等商业模流的替代，不能作为模具签核、量产放行或安全结论依据",
    "未运行求解器时只提供 deck/case 与命令，不提供任何 FEA 数值",
]

FALLBACK_MATERIAL = {
    "id": "ABS",
    "name": "ABS",
    "youngMPa": 2300.0,
    "poisson": 0.35,
    "alphaPerK": 8.0e-05,
    "densityGCm3": 1.05,
    "densityTPerMm3": 1.05e-09,
    "thermalConductivityWmK": 0.18,
    "specificHeatJkgK": 1600.0,
    "meltTempC": 230.0,
    "moldTempC": 60.0,
    "cavityPressureMPa": 35.0,
    "cycleSeconds": 25.0,
    "source": "builtin-fallback",
    "dataQuality": "reference",
}

CALCULIX_CANDIDATES = [
    "ccx",
    "ccx_2.23",
    "ccx_2.22",
    "ccx_2.21",
    "ccx_2.20",
    "calculix",
    "CalculiX",
    "/opt/anaconda3/bin/ccx",
]

OPENFOAM_CANDIDATES = [
    "openInjMoldSim",
    "openinjmoldsim",
    "foamRun",
    "simpleFoam",
    "interFoam",
]

class DependencyError(RuntimeError):
    """
    Python 依赖（gmsh 等）缺失，对应退出码 2
    """


class CaeError(RuntimeError):
    """
    可读的 CAE 输入/产物错误，对应退出码 1
    """


def notify(message):
    """
    把进度写 stderr，供宿主日志查看；不污染 --output 结果文件
    """
    print(str(message), file=sys.stderr, flush=True)


def finite_number(value, fallback=0.0):
    """
    数字转换：非数字、NaN、Inf 返回 fallback
    """
    try:
        parsed = float(value)
    except (TypeError, ValueError):
        return fallback
    if math.isnan(parsed) or math.isinf(parsed):
        return fallback
    return parsed


def round_number(value, digits=3):
    """
    数值四舍五入，统一报告精度并保证重复生成一致
    """
    return round(finite_number(value), digits)


def clamp_number(value, low, high, fallback=0.0):
    """
    数值夹取；非法值用 fallback 再夹取
    """
    parsed = finite_number(value, fallback)
    return max(low, min(high, parsed))


def now_iso():
    """
    本地时区 ISO 时间戳
    """
    return datetime.datetime.now().astimezone().isoformat(timespec="seconds")


def read_json_file(path):
    """
    读取 JSON，失败返回 None
    """
    try:
        with open(path, "r", encoding="utf-8") as handle:
            return json.load(handle)
    except Exception:
        return None


def write_json_file(path, value):
    """
    写 UTF-8 JSON（缩进 2，保留中文）
    """
    folder = os.path.dirname(os.path.abspath(path))
    if folder and not os.path.isdir(folder):
        os.makedirs(folder, exist_ok=True)
    with open(path, "w", encoding="utf-8", newline="\n") as handle:
        json.dump(value, handle, ensure_ascii=False, indent=2)
        handle.write("\n")


def write_text_file(path, text):
    """
    写 UTF-8 文本并创建目录，统一 LF 换行
    """
    folder = os.path.dirname(os.path.abspath(path))
    if folder and not os.path.isdir(folder):
        os.makedirs(folder, exist_ok=True)
    with open(path, "w", encoding="utf-8", newline="\n") as handle:
        handle.write(text)


def ensure_directory(path):
    """
    创建目录并返回绝对路径
    """
    folder = os.path.abspath(path)
    os.makedirs(folder, exist_ok=True)
    return folder


def ensure_executable(path):
    """
    给 shell 脚本加可执行位（失败不影响产物）
    """
    try:
        mode = os.stat(path).st_mode
        os.chmod(path, mode | stat.S_IXUSR | stat.S_IXGRP | stat.S_IXOTH)
    except Exception:
        pass


def remove_tree(path):
    """
    清理本模块自己生成的旧产物，避免 run=false 时残留旧 dat/frd
    """
    if not path:
        return
    if os.path.isdir(path):
        shutil.rmtree(path, ignore_errors=True)
    elif os.path.isfile(path):
        try:
            os.remove(path)
        except OSError:
            pass


def file_entry(path, kind, label, required=False):
    """
    构造报告里的产物条目；文件不存在时返回 None（required 只影响调用方警告）
    """
    if not path:
        return None
    absolute = os.path.abspath(path)
    size = 0
    if os.path.isfile(absolute):
        try:
            size = os.path.getsize(absolute)
        except OSError:
            size = 0
    elif not os.path.isdir(absolute):
        return None
    return {"kind": kind, "label": label, "path": absolute, "bytes": size}


def relative_files(base_dir, paths):
    """
    把 case 内文件转成相对路径清单，报告里便于复核
    """
    items = []
    for path in paths:
        try:
            items.append(os.path.relpath(path, base_dir).replace(os.sep, "/"))
        except ValueError:
            items.append(path.replace(os.sep, "/"))
    return sorted(items)


def probe_command(command, args):
    """
    运行一次版本探测，返回 path/version/exitCode/output/error
    """
    path = shutil.which(command) if command else None
    if not path:
        return {"command": command, "path": "", "version": "", "exitCode": None, "output": "", "error": "not-found"}
    try:
        proc = subprocess.run(
            [path] + list(args),
            capture_output=True,
            text=True,
            timeout=PROBE_TIMEOUT_S,
            env=dict(os.environ, LC_ALL="C"),
        )
        text = ((proc.stdout or "") + (proc.stderr or "")).strip()
        version = ""
        for line in text.splitlines():
            line_text = line.strip()
            if line_text and "error" not in line_text.lower():
                version = line_text[:160]
                break
        return {
            "command": command,
            "path": path,
            "version": version,
            "exitCode": proc.returncode,
            "output": text[:400],
            "error": "" if version else "no-version-output",
        }
    except subprocess.TimeoutExpired:
        return {"command": command, "path": path, "version": "", "exitCode": None, "output": "", "error": "probe-timeout"}
    except Exception as exc:
        return {"command": command, "path": path, "version": "", "exitCode": None, "output": "", "error": str(exc)[:200]}


def detect_calculix():
    """
    探测 CalculiX ccx：优先 CCX_BIN，其次 PATH 与 anaconda 常见安装位置
    """
    probes = []
    found = None
    env_bin = str(os.environ.get("CCX_BIN") or "").strip()
    candidates = ([env_bin] if env_bin else []) + CALCULIX_CANDIDATES
    seen = set()
    for command in candidates:
        if not command or command in seen:
            continue
        seen.add(command)
        result = probe_command(command, ["-v"])
        probes.append(result)
        if result["path"] and found is None:
            found = result
    return {
        "id": "ccx",
        "kind": "calculix",
        "label": "CalculiX ccx",
        "found": found is not None,
        "selected": found or {},
        "probes": probes,
    }


def detect_openfoam():
    """
    探测 openInjMoldSim / OpenFOAM 求解器；找不到时只导出 case 不实跑
    """
    probes = []
    found = None
    for command in OPENFOAM_CANDIDATES:
        result = probe_command(command, ["-help"])
        probes.append(result)
        if result["path"] and found is None:
            found = result
    label = "openInjMoldSim/OpenFOAM"
    if found and found.get("command"):
        if "openinjmold" in found["command"].lower():
            label = "openInjMoldSim"
        elif found["command"] in ("foamRun", "simpleFoam", "interFoam"):
            label = "OpenFOAM " + found["command"]
    return {
        "id": "openfoam",
        "kind": "openfoam",
        "label": label,
        "found": found is not None,
        "selected": found or {},
        "probes": probes,
    }


def read_materials():
    """
    读取 CAE 材料表与既有工艺材料表，两表都缺时返回空清单
    """
    cae_data = read_json_file(os.path.join(DATA_DIR, "cae-materials.json")) or {}
    process_data = read_json_file(os.path.join(DATA_DIR, "materials.json")) or {}
    cae_items = cae_data.get("plastics") if isinstance(cae_data.get("plastics"), list) else []
    process_items = process_data.get("plastics") if isinstance(process_data.get("plastics"), list) else []
    cross_wlf = cae_data.get("crossWlfReference") if isinstance(cae_data.get("crossWlfReference"), dict) else {}
    notes = {
        "caeSchema": cae_data.get("schema") or "",
        "caeDisclaimer": cae_data.get("disclaimer") or "",
        "dataQuality": cae_data.get("dataQuality") or "reference",
        "crossWlf": cross_wlf,
    }
    return {"cae": cae_items, "process": process_items, "notes": notes}


def material_lookup(items, material_id):
    """
    按 id 大小写不敏感匹配材料；匹配不到返回 None
    """
    wanted = str(material_id or "").strip().lower()
    if not wanted:
        return None
    for item in items:
        if not isinstance(item, dict):
            continue
        if str(item.get("id") or "").strip().lower() == wanted:
            return item
        if str(item.get("name") or "").strip().lower() == wanted:
            return item
    return None


def resolve_material(payload, options, warnings, catalogs):
    """
    解析材料：请求覆盖 > 方案产品材料 > 分析材料提示 > ABS 兜底
    机械/热物性取 data/cae-materials.json，熔体/模温/型腔压力优先复用 data/materials.json
    """
    cae_items = catalogs.get("cae") or []
    process_items = catalogs.get("process") or []
    report = payload.get("report") if isinstance(payload.get("report"), dict) else {}
    design = payload.get("design") if isinstance(payload.get("design"), dict) else report.get("design") or {}
    analysis = payload.get("analysis") if isinstance(payload.get("analysis"), dict) else report.get("analysis") or {}
    product = design.get("product") if isinstance(design.get("product"), dict) else {}
    analysis_product = analysis.get("product") if isinstance(analysis.get("product"), dict) else {}

    material_id = ""
    request_material = payload.get("material")
    overrides = {}
    if isinstance(request_material, str) and request_material.strip():
        material_id = request_material.strip()
    elif isinstance(request_material, dict):
        material_id = str(request_material.get("id") or request_material.get("materialId") or "").strip()
        overrides = request_material
    if not material_id:
        material_id = str(options.get("material") or "").strip()
    if not material_id:
        material_id = str(product.get("materialId") or "").strip()
    if not material_id:
        material_id = str(analysis_product.get("materialHint") or "").strip()
    if not material_id:
        material_id = str(product.get("materialName") or "").strip()
    if not material_id:
        material_id = FALLBACK_MATERIAL["id"]
        warnings.append("方案未携带材料信息，CAE 按 ABS 参考值计算")

    cae_entry = material_lookup(cae_items, material_id)
    process_entry = material_lookup(process_items, material_id)
    if cae_entry is None:
        warnings.append("材料 " + material_id + " 不在 data/cae-materials.json 中，CAE 按 ABS 机械/热物性参考值计算")
        cae_entry = FALLBACK_MATERIAL
        source = "builtin-fallback"
    else:
        source = "data/cae-materials.json"
    resolved = {
        "id": str(cae_entry.get("id") or material_id),
        "name": str(cae_entry.get("name") or material_id),
        "youngMPa": finite_number(cae_entry.get("youngMPa"), FALLBACK_MATERIAL["youngMPa"]),
        "poisson": finite_number(cae_entry.get("poisson"), FALLBACK_MATERIAL["poisson"]),
        "alphaPerK": finite_number(cae_entry.get("alphaPerK"), FALLBACK_MATERIAL["alphaPerK"]),
        "densityGCm3": finite_number(cae_entry.get("densityGCm3"), FALLBACK_MATERIAL["densityGCm3"]),
        "densityTPerMm3": finite_number(cae_entry.get("densityTPerMm3"), 0.0),
        "thermalConductivityWmK": finite_number(cae_entry.get("thermalConductivityWmK"), FALLBACK_MATERIAL["thermalConductivityWmK"]),
        "specificHeatJkgK": finite_number(cae_entry.get("specificHeatJkgK"), FALLBACK_MATERIAL["specificHeatJkgK"]),
        "meltTempC": finite_number(cae_entry.get("meltTempC"), FALLBACK_MATERIAL["meltTempC"]),
        "moldTempC": finite_number(cae_entry.get("moldTempC"), FALLBACK_MATERIAL["moldTempC"]),
        "cavityPressureMPa": finite_number(cae_entry.get("cavityPressureMPa"), FALLBACK_MATERIAL["cavityPressureMPa"]),
        "cycleSeconds": finite_number(cae_entry.get("cycleSeconds"), FALLBACK_MATERIAL["cycleSeconds"]),
        "source": source,
        "dataQuality": str(catalogs.get("notes", {}).get("dataQuality") or "reference"),
        "note": str(cae_entry.get("note") or ""),
    }
    if process_entry is not None:
        # 方案侧材料表是工艺参数的单一来源：熔体温度/模温/型腔压力/周期以它为准
        for key in ("meltTempC", "moldTempC", "cavityPressureMPa", "cycleSeconds", "densityGCm3"):
            if process_entry.get(key) is not None:
                resolved[key] = finite_number(process_entry.get(key), resolved[key])
        resolved["processSource"] = "data/materials.json"
    if resolved["densityTPerMm3"] <= 0:
        resolved["densityTPerMm3"] = resolved["densityGCm3"] * 1.0e-09
    for key in ("youngMPa", "poisson", "alphaPerK", "densityTPerMm3", "meltTempC", "moldTempC"):
        if isinstance(overrides, dict) and overrides.get(key) is not None:
            resolved[key] = finite_number(overrides.get(key), resolved[key])
    if resolved["youngMPa"] <= 0 or resolved["poisson"] <= 0 or resolved["alphaPerK"] <= 0 or resolved["densityTPerMm3"] <= 0:
        warnings.append("材料弹性/热膨胀参数不完整，CAE 按 ABS 兜底值计算")
        resolved.update({
            "youngMPa": FALLBACK_MATERIAL["youngMPa"],
            "poisson": FALLBACK_MATERIAL["poisson"],
            "alphaPerK": FALLBACK_MATERIAL["alphaPerK"],
            "densityTPerMm3": FALLBACK_MATERIAL["densityTPerMm3"],
        })
    return resolved


def resolve_thermal(material, options, warnings):
    """
    解析冷却温场：初始为熔体温度，终态为模温 + 厚度方向抛物线梯度
    温度场只由模温/梯度决定；temperatureDropK 仅在材料缺熔体或模温时兜底
    """
    melt_c = finite_number(material.get("meltTempC"), FALLBACK_MATERIAL["meltTempC"])
    mold_c = finite_number(material.get("moldTempC"), FALLBACK_MATERIAL["moldTempC"])
    gradient_k = clamp_number(options.get("gradientK"), 0.0, 200.0, DEFAULT_GRADIENT_K)
    requested_drop = clamp_number(options.get("temperatureDropK"), 0.0, 500.0, DEFAULT_TEMPERATURE_DROP_K)
    if melt_c > mold_c > 0:
        surface_c = mold_c
        drop_k = melt_c - mold_c
        drop_source = "material:meltTempC-moldTempC"
        if abs(requested_drop - drop_k) > 5.0:
            warnings.append(
                "请求 temperatureDropK=" + str(round_number(requested_drop, 1))
                + " K 与材料熔体-模温=" + str(round_number(drop_k, 1))
                + " K 不一致；温场按材料值施加，temperatureDropK 只作缺参数兜底"
            )
    else:
        drop_k = requested_drop
        surface_c = max(0.0, melt_c - drop_k)
        drop_source = "options:temperatureDropK"
        warnings.append("材料缺少熔体/模温，冷却幅度按 temperatureDropK=" + str(round_number(drop_k, 1)) + " K 兜底")
    center_c = surface_c + gradient_k
    return {
        "initialTempC": round_number(melt_c, 2),
        "surfaceTempC": round_number(surface_c, 2),
        "centerTempC": round_number(center_c, 2),
        "gradientK": round_number(gradient_k, 2),
        "temperatureDropK": round_number(requested_drop, 2),
        "appliedDropK": round_number(drop_k, 2),
        "dropSource": drop_source,
        "profile": "抛物线：T(s)=surfaceTempC+gradientK*4*s*(1-s)，s 为包围盒 Z 归一化坐标（表层/心部）",
        "temperatureRangeC": {"min": round_number(surface_c, 2), "max": round_number(center_c, 2)},
    }


def resolve_scheme(payload, warnings):
    """
    解析 scheme 参数：支持 report 对象、report.json 路径、方案目录三种输入
    """
    report = payload.get("report") if isinstance(payload.get("report"), dict) else None
    report_path = ""
    scheme_dir = ""
    raw_scheme = payload.get("scheme")
    scheme_path = ""
    if isinstance(raw_scheme, str):
        scheme_path = raw_scheme
    elif isinstance(raw_scheme, dict):
        scheme_path = str(raw_scheme.get("path") or raw_scheme.get("scheme") or "")
        scheme_dir = str(raw_scheme.get("dir") or raw_scheme.get("schemeDir") or "")
        if not report and isinstance(raw_scheme.get("report"), dict):
            report = raw_scheme["report"]
    if payload.get("reportPath"):
        scheme_path = str(payload.get("reportPath"))
    if payload.get("schemeDir"):
        scheme_dir = str(payload.get("schemeDir"))
    if scheme_path:
        absolute = os.path.abspath(scheme_path)
        if os.path.isdir(absolute):
            scheme_dir = scheme_dir or absolute
            candidate = os.path.join(absolute, "report.json")
            if not report and os.path.isfile(candidate):
                report = read_json_file(candidate)
                report_path = candidate
        elif os.path.isfile(absolute):
            report_path = absolute
            scheme_dir = scheme_dir or os.path.dirname(absolute)
            if not report:
                report = read_json_file(absolute)
        else:
            warnings.append("scheme 路径不存在：" + str(scheme_path))
    if scheme_dir and not report:
        candidate = os.path.join(scheme_dir, "report.json")
        if os.path.isfile(candidate):
            report = read_json_file(candidate)
            report_path = candidate
    if not report_path and scheme_dir:
        candidate = os.path.join(scheme_dir, "report.json")
        if os.path.isfile(candidate):
            report_path = candidate
    if report is None:
        warnings.append("没有加载到 report.json；只按请求里的 design/analysis 生成 CAE 输入包")
        report = {}
    design = payload.get("design") if isinstance(payload.get("design"), dict) else None
    if design is None and isinstance(report.get("design"), dict):
        design = report["design"]
    analysis = payload.get("analysis") if isinstance(payload.get("analysis"), dict) else None
    if analysis is None and isinstance(report.get("analysis"), dict):
        analysis = report["analysis"]
    if not isinstance(design, dict):
        design = {}
    if not isinstance(analysis, dict):
        analysis = {}
    name = str(payload.get("name") or report.get("name") or "").strip()
    if not name and scheme_dir:
        name = os.path.basename(os.path.abspath(scheme_dir))
    if not name:
        name = "mold"
    return {
        "report": report,
        "design": design,
        "analysis": analysis,
        "reportPath": report_path,
        "schemeDir": os.path.abspath(scheme_dir) if scheme_dir else "",
        "name": name,
    }


def resolve_product_step(payload, context):
    """
    定位产品 STEP：显式路径 > 方案目录 input/product.step > 报告内相对路径
    """
    candidates = []
    explicit = payload.get("productStepPath")
    if isinstance(explicit, str) and explicit.strip():
        candidates.append(explicit)
    scheme_dir = context.get("schemeDir") or ""
    if scheme_dir:
        candidates.append(os.path.join(scheme_dir, "input", "product.step"))
        candidates.append(os.path.join(scheme_dir, "input", "product.stp"))
    analysis = context.get("analysis") or {}
    report_step = analysis.get("productStepPath")
    if isinstance(report_step, str) and report_step.strip():
        candidates.append(report_step)
        if scheme_dir:
            candidates.append(os.path.join(os.path.dirname(scheme_dir), os.path.basename(scheme_dir), report_step))
    for candidate in candidates:
        absolute = os.path.abspath(candidate)
        if os.path.isfile(absolute):
            return absolute
    return ""


def product_size_mm(design, analysis):
    """
    产品包围盒（mm）：设计产品尺寸 > 分析包围盒 > 100x80x20 兜底
    """
    product = design.get("product") if isinstance(design.get("product"), dict) else {}
    analysis_product = analysis.get("product") if isinstance(analysis.get("product"), dict) else {}
    bbox = analysis_product.get("bboxMm") if isinstance(analysis_product.get("bboxMm"), dict) else {}
    size_x = finite_number(product.get("lengthMm"), finite_number(bbox.get("x"), 0.0))
    size_y = finite_number(product.get("widthMm"), finite_number(bbox.get("y"), 0.0))
    size_z = finite_number(product.get("heightMm"), finite_number(bbox.get("z"), 0.0))
    source = "design.product"
    if size_x <= 0 or size_y <= 0 or size_z <= 0:
        size_x = finite_number(bbox.get("x"), 100.0)
        size_y = finite_number(bbox.get("y"), 80.0)
        size_z = finite_number(bbox.get("z"), 20.0)
        source = "analysis.product.bboxMm"
    if size_x <= 0 or size_y <= 0 or size_z <= 0:
        size_x, size_y, size_z = 100.0, 80.0, 20.0
        source = "fallback"
    return {"x": round_number(size_x, 3), "y": round_number(size_y, 3), "z": round_number(size_z, 3), "source": source}


def resolve_process(report, design, analysis, material, options, warnings):
    """
    汇总方案实际工艺参数并做研究级估算：注射时间、保压压力、冷却时间与射胶量
    熔体/模温/型腔压力/周期来自材料表；填充/保压/冷却时间为经验式估算并显式标注
    """
    product = design.get("product") if isinstance(design.get("product"), dict) else {}
    cavity = design.get("cavity") if isinstance(design.get("cavity"), dict) else {}
    machine = design.get("machine") if isinstance(design.get("machine"), dict) else {}
    analysis_product = analysis.get("product") if isinstance(analysis.get("product"), dict) else {}
    gating = design.get("gating") if isinstance(design.get("gating"), dict) else {}
    gate = gating.get("gate") if isinstance(gating.get("gate"), dict) else {}

    cavity_count = int(clamp_number(cavity.get("count"), 1, 64, 1))
    wall_mm = finite_number(product.get("wallThicknessMm"), 0.0)
    if wall_mm <= 0:
        thickness = analysis_product.get("wallThicknessMm") if isinstance(analysis_product.get("wallThicknessMm"), dict) else {}
        wall_mm = finite_number(thickness.get("mean"), 2.5)
    if wall_mm <= 0:
        wall_mm = 2.5
    volume_cm3 = finite_number(product.get("volumeCm3"), 0.0)
    if volume_cm3 <= 0:
        volume_cm3 = finite_number(analysis_product.get("volumeMm3"), 0.0) / 1000.0
    weight_g = finite_number(product.get("weightG"), 0.0)
    cycle_seconds = finite_number(material.get("cycleSeconds"), 25.0)
    shot_weight_g = finite_number(machine.get("shotWeightG"), 0.0)
    if shot_weight_g <= 0:
        shot_weight_g = (weight_g + volume_cm3 * 0.15) * cavity_count * 1.08
    if shot_weight_g <= 0:
        shot_weight_g = max(1.0, volume_cm3 * cavity_count * finite_number(material.get("densityGCm3"), 1.05))
    fill_volume_mm3 = max(0.0, volume_cm3 * 1000.0 * cavity_count)

    gate_area_mm2 = finite_number(gate.get("depthMm"), 0.0) * finite_number(gate.get("widthMm"), 0.0)
    if gate_area_mm2 <= 0:
        gate_area_mm2 = max(2.0, wall_mm * 2.0)
        gate_area_source = "经验式：壁厚x2"
    else:
        gate_area_source = "design.gating.gate（depthMm x widthMm）"

    # 注射时间经验式：随射胶量与壁厚增加，小件约 0.5 s、大件可到数秒；不是模流计算
    injection_time_s = clamp_number(0.4 + shot_weight_g / 80.0 + wall_mm / 40.0, 0.4, 8.0, 1.5)
    injection_time_s = round_number(injection_time_s, 2)
    gate_velocity_ms = 0.0
    if fill_volume_mm3 > 0 and gate_area_mm2 > 0:
        gate_velocity_ms = round_number(fill_volume_mm3 / (injection_time_s * gate_area_mm2) / 1000.0, 3)

    cavity_pressure = finite_number(material.get("cavityPressureMPa"), 35.0)
    # 保压压力取型腔压力的 70%（常见 60%-80% 工程区间），仅作 case 边界占位
    packing_pressure_mpa = round_number(clamp_number(cavity_pressure * 0.7, 10.0, 120.0), 2)

    density_kg_m3 = max(1.0, finite_number(material.get("densityGCm3"), 1.05) * 1000.0)
    conductivity = max(0.01, finite_number(material.get("thermalConductivityWmK"), 0.18))
    specific_heat = max(100.0, finite_number(material.get("specificHeatJkgK"), 1600.0))
    alpha_thermal = conductivity / (density_kg_m3 * specific_heat)
    mold_c = finite_number(material.get("moldTempC"), 60.0)
    melt_c = finite_number(material.get("meltTempC"), 230.0)
    eject_c = mold_c + 30.0
    cooling_time_s = 2.0
    if alpha_thermal > 0 and wall_mm > 0 and melt_c > mold_c > 0 and eject_c > mold_c:
        half_m = wall_mm / 2000.0
        ratio = (4.0 / math.pi) * (melt_c - mold_c) / (eject_c - mold_c)
        if ratio > 1.0:
            cooling_time_s = (half_m * half_m) / (math.pi * math.pi * alpha_thermal) * math.log(ratio)
        cooling_time_s = clamp_number(cooling_time_s, 2.0, 900.0, 20.0)
    packing_time_s = round_number(max(1.0, injection_time_s * 0.6), 2)
    cooling_time_s = round_number(cooling_time_s, 1)
    total_time_s = round_number(injection_time_s + packing_time_s + cooling_time_s, 2)

    warnings.append(
        "OpenFOAM 工艺参数为规则估算：注射时间 " + str(injection_time_s) + " s、保压 " + str(packing_pressure_mpa)
        + " MPa、冷却 " + str(cooling_time_s) + " s、射胶量 " + str(round_number(shot_weight_g, 2))
        + " g；以方案材料表与经验式推导，未经模流校核"
    )
    return {
        "materialId": material.get("id"),
        "cavityCount": cavity_count,
        "wallThicknessMm": round_number(wall_mm, 3),
        "volumeCm3": round_number(volume_cm3, 3),
        "shotWeightG": round_number(shot_weight_g, 2),
        "cycleSeconds": round_number(cycle_seconds, 2),
        "meltTempC": round_number(melt_c, 2),
        "moldTempC": round_number(mold_c, 2),
        "injectionTimeS": injection_time_s,
        "packingTimeS": packing_time_s,
        "packingPressureMPa": packing_pressure_mpa,
        "coolingTimeS": cooling_time_s,
        "totalTimeS": total_time_s,
        "gateAreaMm2": round_number(gate_area_mm2, 3),
        "gateAreaSource": gate_area_source,
        "gateVelocityMs": gate_velocity_ms,
        "fillVolumeMm3": round_number(fill_volume_mm3, 1),
        "estimates": {
            "injectionTimeS": "0.4 + shotWeightG/80 + wallThicknessMm/40，夹取 0.4–8 s（经验式，非模流）",
            "packingPressureMPa": "型腔压力 x 0.7（60%–80% 工程区间参考，非模流）",
            "coolingTimeS": "一维平板冷却解析式 t=(s^2/(π²α))·ln((4/π)(Tmelt-Tmold)/(Teject-Tmold))，Teject=模温+30 K",
            "gateVelocityMs": "fillVolume/(injectionTime×gateArea) 换算，仅用于入口速度边界占位",
        },
        "sources": {
            "meltTempC": "data/materials.json",
            "moldTempC": "data/materials.json",
            "cavityPressureMPa": "data/materials.json",
            "cycleSeconds": "data/materials.json",
            "injectionTimeS": "估算",
            "packingPressureMPa": "估算",
            "coolingTimeS": "估算",
        },
    }


def import_gmsh():
    """
    延迟导入 gmsh：缺失时抛依赖错误，避免在无 gmsh 环境里静默降级
    """
    try:
        import gmsh
    except Exception as exc:
        raise DependencyError("缺少 gmsh Python 模块（pip install gmsh 或使用 /opt/anaconda3/bin/python3）：" + str(exc)[:200])
    return gmsh


def gmsh_extract(mesh_size_mm):
    """
    从已生成的 gmsh 体网格提取确定性的节点/单元/包围盒/体积
    节点按 gmsh tag 升序重编号，只保留体单元实际引用的节点
    """
    import gmsh
    node_tags, coords, _ = gmsh.model.mesh.getNodes()
    coordinates = {}
    for index, tag in enumerate(node_tags):
        coordinates[int(tag)] = (float(coords[3 * index]), float(coords[3 * index + 1]), float(coords[3 * index + 2]))
    element_types, element_tags, element_nodes = gmsh.model.mesh.getElements(3)
    raw_elements = []
    used = set()
    for element_type, tags, nodes in zip(element_types, element_tags, element_nodes):
        if int(element_type) != 4:
            continue
        for index in range(len(tags)):
            corners = [int(nodes[4 * index + offset]) for offset in range(4)]
            raw_elements.append(corners)
            used.update(corners)
    if not raw_elements:
        raise CaeError("gmsh 没有生成 C3D4 体单元，无法写 CalculiX deck")
    ordered_tags = sorted(used)
    tag_to_id = {tag: position + 1 for position, tag in enumerate(ordered_tags)}
    nodes = []
    for tag in ordered_tags:
        x, y, z = coordinates[tag]
        nodes.append((tag_to_id[tag], round(x, 6), round(y, 6), round(z, 6)))
    elements = []
    for corners in raw_elements:
        elements.append(tuple([len(elements) + 1] + [tag_to_id[tag] for tag in corners]))
    xs = [item[1] for item in nodes]
    ys = [item[2] for item in nodes]
    zs = [item[3] for item in nodes]
    volume = 0.0
    for element in elements:
        by_id = {item[0]: item for item in nodes}
        a = by_id[element[1]]
        b = by_id[element[2]]
        c = by_id[element[3]]
        d = by_id[element[4]]
        ab = (b[1] - a[1], b[2] - a[2], b[3] - a[3])
        ac = (c[1] - a[1], c[2] - a[2], c[3] - a[3])
        ad = (d[1] - a[1], d[2] - a[2], d[3] - a[3])
        cross = (ac[1] * ad[2] - ac[2] * ad[1], ac[2] * ad[0] - ac[0] * ad[2], ac[0] * ad[1] - ac[1] * ad[0])
        volume += abs(ab[0] * cross[0] + ab[1] * cross[1] + ab[2] * cross[2]) / 6.0
    return {
        "nodes": nodes,
        "elements": elements,
        "bbox": {"xMin": min(xs), "xMax": max(xs), "yMin": min(ys), "yMax": max(ys), "zMin": min(zs), "zMax": max(zs)},
        "bboxMm": {"x": round(max(xs) - min(xs), 3), "y": round(max(ys) - min(ys), 3), "z": round(max(zs) - min(zs), 3)},
        "volumeMm3": round(volume, 3),
        "nodeCount": len(nodes),
        "elementCount": len(elements),
        "meshSizeMm": round(mesh_size_mm, 3),
        "elementType": "C3D4",
    }


def mesh_from_step(step_path, mesh_size_mm, warnings):
    """
    用 gmsh 导入 STEP 并生成 C3D4 体网格；节点超上限时自动粗化重划
    """
    gmsh = import_gmsh()
    size = clamp_number(mesh_size_mm, MIN_MESH_SIZE_MM, MAX_MESH_SIZE_MM, DEFAULT_MESH_SIZE_MM)
    attempts = 0
    last_error = None
    while attempts < 4:
        attempts += 1
        gmsh.initialize()
        try:
            gmsh.option.setNumber("General.Terminal", 0)
            gmsh.option.setNumber("General.Verbosity", 0)
            gmsh.option.setNumber("General.NumThreads", 1)
            gmsh.option.setNumber("Mesh.MeshSizeMax", size)
            gmsh.option.setNumber("Mesh.MeshSizeMin", max(0.4, size * 0.35))
            gmsh.option.setNumber("Mesh.MeshSizeExtendFromBoundary", 0)
            gmsh.option.setNumber("Mesh.MeshSizeFromPoints", 0)
            gmsh.option.setNumber("Mesh.MeshSizeFromCurvature", 0)
            gmsh.option.setNumber("Mesh.Algorithm", 6)
            gmsh.option.setNumber("Mesh.Algorithm3D", 1)
            gmsh.merge(step_path)
            gmsh.model.occ.synchronize()
            volumes = gmsh.model.getEntities(3)
            if not volumes:
                raise CaeError("STEP 中没有实体：无法生成 C3D4 体网格")
            gmsh.model.mesh.generate(3)
            mesh = gmsh_extract(size)
        except CaeError:
            raise
        except Exception as exc:
            last_error = exc
            mesh = None
        finally:
            gmsh.finalize()
        if mesh is None:
            break
        if mesh["nodeCount"] <= TARGET_MAX_NODES:
            mesh["source"] = "step"
            mesh["sourcePath"] = step_path
            return mesh
        warnings.append("gmsh 网格节点 " + str(mesh["nodeCount"]) + " 超过目标 " + str(TARGET_MAX_NODES) + "，按比例粗化后重划")
        ratio = (mesh["nodeCount"] / float(TARGET_MAX_NODES)) ** (1.0 / 3.0)
        size = clamp_number(size * ratio * 1.05, MIN_MESH_SIZE_MM, MAX_MESH_SIZE_MM, size)
    if last_error is not None:
        raise CaeError("gmsh 体网格生成失败：" + str(last_error)[:300])
    raise CaeError("gmsh 体网格生成失败：STEP 无有效实体")


def box_tet_mesh_with_gmsh(size_mm, mesh_size_mm, warnings):
    """
    产品 STEP 缺失时用包围盒代表实体：显式告警，结果只作趋势参考
    """
    gmsh = import_gmsh()
    size = clamp_number(mesh_size_mm, MIN_MESH_SIZE_MM, MAX_MESH_SIZE_MM, DEFAULT_MESH_SIZE_MM)
    length = max(1.0, finite_number(size_mm.get("x"), 100.0))
    width = max(1.0, finite_number(size_mm.get("y"), 80.0))
    height = max(1.0, finite_number(size_mm.get("z"), 20.0))
    attempts = 0
    while attempts < 4:
        attempts += 1
        gmsh.initialize()
        try:
            gmsh.option.setNumber("General.Terminal", 0)
            gmsh.option.setNumber("General.Verbosity", 0)
            gmsh.option.setNumber("General.NumThreads", 1)
            gmsh.option.setNumber("Mesh.MeshSizeMax", size)
            gmsh.option.setNumber("Mesh.MeshSizeMin", max(0.4, size * 0.5))
            gmsh.option.setNumber("Mesh.MeshSizeExtendFromBoundary", 0)
            gmsh.option.setNumber("Mesh.MeshSizeFromPoints", 0)
            gmsh.option.setNumber("Mesh.MeshSizeFromCurvature", 0)
            box = gmsh.model.occ.addBox(-length / 2.0, -width / 2.0, -height / 2.0, length, width, height)
            gmsh.model.occ.synchronize()
            gmsh.model.mesh.generate(3)
            mesh = gmsh_extract(size)
        finally:
            gmsh.finalize()
        if mesh["nodeCount"] <= TARGET_MAX_NODES:
            mesh["source"] = "bbox"
            mesh["sourcePath"] = ""
            warnings.append("产品 STEP 缺失，CalculiX 用 " + str(length) + " x " + str(width) + " x " + str(height)
                            + " mm 包围盒代表实体（非真实产品几何），结果只作趋势参考")
            return mesh
        ratio = (mesh["nodeCount"] / float(TARGET_MAX_NODES)) ** (1.0 / 3.0)
        size = clamp_number(size * ratio * 1.05, MIN_MESH_SIZE_MM, MAX_MESH_SIZE_MM, size)
    raise CaeError("包围盒代表实体网格生成失败")


def export_step_stl(step_path, stl_path, mesh_size_mm, warnings):
    """
    从 STEP 导出 STL 表面网格（gmsh 三角化），供 OpenFOAM snappyHexMesh 使用
    """
    gmsh = import_gmsh()
    size = clamp_number(mesh_size_mm, MIN_MESH_SIZE_MM, MAX_MESH_SIZE_MM, DEFAULT_MESH_SIZE_MM)
    ensure_directory(os.path.dirname(os.path.abspath(stl_path)))
    gmsh.initialize()
    try:
        gmsh.option.setNumber("General.Terminal", 0)
        gmsh.option.setNumber("General.Verbosity", 0)
        gmsh.option.setNumber("General.NumThreads", 1)
        gmsh.option.setNumber("Mesh.MeshSizeMax", max(1.0, size * 0.75))
        gmsh.option.setNumber("Mesh.MeshSizeMin", max(0.4, size * 0.35))
        gmsh.option.setNumber("Mesh.MeshSizeExtendFromBoundary", 0)
        gmsh.option.setNumber("Mesh.MeshSizeFromPoints", 0)
        gmsh.option.setNumber("Mesh.MeshSizeFromCurvature", 0)
        gmsh.merge(step_path)
        gmsh.model.occ.synchronize()
        gmsh.model.mesh.generate(2)
        gmsh.write(stl_path)
    except Exception as exc:
        raise CaeError("product.stl 导出失败：" + str(exc)[:300])
    finally:
        gmsh.finalize()
    bytes_count = 0
    triangles = 0
    if os.path.isfile(stl_path):
        bytes_count = os.path.getsize(stl_path)
        if bytes_count >= 84:
            triangles = int((bytes_count - 84) / 50) if bytes_count > 84 else 0
    else:
        raise CaeError("product.stl 未写出：" + str(stl_path))
    return {"path": stl_path, "bytes": bytes_count, "triangles": triangles, "meshSizeMm": round(size, 3), "source": "gmsh"}


def pick_constraint_nodes(nodes, bbox):
    """
    按包围盒角点选 3 个最近节点做 3-2-1 约束（避免刚体位移）
    """
    targets = [
        (bbox["xMin"], bbox["yMin"], bbox["zMin"]),
        (bbox["xMax"], bbox["yMin"], bbox["zMin"]),
        (bbox["xMin"], bbox["yMax"], bbox["zMin"]),
    ]
    chosen = []
    for target in targets:
        best_id = None
        best_distance = None
        for node in nodes:
            if node[0] in chosen:
                continue
            distance = (node[1] - target[0]) ** 2 + (node[2] - target[1]) ** 2 + (node[3] - target[2]) ** 2
            if best_distance is None or distance < best_distance:
                best_distance = distance
                best_id = node[0]
        if best_id is None:
            best_id = nodes[0][0]
        chosen.append(int(best_id))
    return chosen


def node_temperature(z_value, z_min, z_max, thermal):
    """
    厚度方向抛物线温场：表层=模温，心部=模温+gradientK
    """
    if z_max > z_min:
        s_value = (z_value - z_min) / (z_max - z_min)
    else:
        s_value = 0.5
    surface = finite_number(thermal.get("surfaceTempC"), 60.0)
    gradient = finite_number(thermal.get("gradientK"), DEFAULT_GRADIENT_K)
    return surface + gradient * 4.0 * s_value * (1.0 - s_value)


def build_inp(mesh, material, thermal):
    """
    生成 CalculiX 热-弹性 deck：C3D4 + 材料/截面 + 初始温度 + 静态步 + 3-2-1 约束 + 节点温度
    """
    nodes = mesh["nodes"]
    elements = mesh["elements"]
    bbox = mesh["bbox"]
    constraints = pick_constraint_nodes(nodes, bbox)
    lines = []
    lines.append("** 注塑模具 P2 CalculiX 热-弹性 deck（planb-injection-mold / mold_cae.py）")
    lines.append("** 单位：mm / N / MPa / t / s；温度 °C；网格：" + str(mesh["nodeCount"]) + " 节点 / "
                 + str(mesh["elementCount"]) + " C3D4 单元（" + str(mesh.get("source")) + "，meshSize "
                 + str(mesh.get("meshSizeMm")) + " mm）")
    lines.append("** 材料：" + str(material.get("id")) + "，E=" + str(round_number(material.get("youngMPa"), 3))
                 + " MPa，nu=" + str(round_number(material.get("poisson"), 4))
                 + "，alpha=" + str(finite_number(material.get("alphaPerK")))
                 + " 1/K，rho=" + str(finite_number(material.get("densityTPerMm3"))) + " t/mm3")
    lines.append("** 温场：初始 " + str(thermal.get("initialTempC")) + " °C，终态表层 " + str(thermal.get("surfaceTempC"))
                 + " °C / 心部 " + str(thermal.get("centerTempC")) + " °C（Z 向抛物线梯度 " + str(thermal.get("gradientK")) + " K）")
    lines.append("** 约束：3-2-1 三点约束，node1 DOF1-3 / node2 DOF2-3 / node3 DOF3；只消除刚体位移")
    lines.append("** 输出：.dat 节点位移与单元应力表、.frd 位移/应力；由 mold_cae.py 解析最大位移与最大 von Mises")
    lines.append("*NODE")
    for node in nodes:
        lines.append("%d, %.6f, %.6f, %.6f" % node)
    lines.append("*ELEMENT, TYPE=C3D4, ELSET=EALL")
    for element in elements:
        lines.append("%d, %d, %d, %d, %d" % element)
    lines.append("*NSET, NSET=NALL, GENERATE")
    lines.append("1, %d, 1" % len(nodes))
    lines.append("*SOLID SECTION, ELSET=EALL, MATERIAL=PLASTIC")
    lines.append("*MATERIAL, NAME=PLASTIC")
    lines.append("*ELASTIC")
    lines.append("%.6f, %.6f" % (finite_number(material.get("youngMPa"), 2300.0), finite_number(material.get("poisson"), 0.35)))
    lines.append("*EXPANSION")
    lines.append("%.8e" % finite_number(material.get("alphaPerK"), 8.0e-05))
    lines.append("*DENSITY")
    lines.append("%.8e" % finite_number(material.get("densityTPerMm3"), 1.05e-09))
    lines.append("*INITIAL CONDITIONS, TYPE=TEMPERATURE")
    lines.append("NALL, %.4f" % finite_number(thermal.get("initialTempC"), 230.0))
    lines.append("*STEP, INC=20")
    lines.append("*STATIC")
    lines.append("1.0, 1.0, 1e-05, 1.0")
    lines.append("*TEMPERATURE")
    z_min = bbox["zMin"]
    z_max = bbox["zMax"]
    for node in nodes:
        temperature = node_temperature(node[3], z_min, z_max, thermal)
        lines.append("%d, %.4f" % (node[0], temperature))
    lines.append("*BOUNDARY")
    lines.append("%d, 1, 3, 0." % constraints[0])
    lines.append("%d, 2, 3, 0." % constraints[1])
    lines.append("%d, 3, 3, 0." % constraints[2])
    lines.append("*NODE PRINT, NSET=NALL")
    lines.append("U")
    lines.append("*EL PRINT, ELSET=EALL")
    lines.append("S")
    lines.append("*NODE FILE")
    lines.append("U")
    lines.append("*EL FILE")
    lines.append("S")
    lines.append("*END STEP")
    text = "\n".join(lines) + "\n"
    return {
        "text": text,
        "nodeCount": len(nodes),
        "elementCount": len(elements),
        "elementType": "C3D4",
        "constraints": {
            "nodes": constraints,
            "dofs": [[1, 3], [2, 3], [3, 3]],
            "method": "3-2-1 三点约束，消除刚体平移与转动",
        },
        "initialTempC": round_number(thermal.get("initialTempC"), 2),
        "surfaceTempC": round_number(thermal.get("surfaceTempC"), 2),
        "centerTempC": round_number(thermal.get("centerTempC"), 2),
        "temperatureRangeC": thermal.get("temperatureRangeC"),
        "sections": [
            "NODE", "ELEMENT", "NSET", "SOLID SECTION", "MATERIAL", "ELASTIC", "EXPANSION", "DENSITY",
            "INITIAL CONDITIONS", "STEP", "STATIC", "TEMPERATURE", "BOUNDARY", "NODE PRINT", "EL PRINT",
            "NODE FILE", "EL FILE", "END STEP",
        ],
        "sizeBytes": len(text.encode("utf-8")),
    }


def build_ccx_run_script(deck_name, solver):
    """
    生成 ccx 运行脚本（自动找 CCX_BIN/PATH/探测路径），供用户复核或手工重跑
    """
    solver_path = ((solver or {}).get("selected") or {}).get("path") or ""
    lines = [
        "#!/bin/sh",
        "# 注塑模具 P2 CalculiX 运行脚本（研究级热-弹性 deck）",
        "set -e",
        'cd "$(dirname "$0")"',
        'if [ -n "$CCX_BIN" ]; then',
        '  CCX="$CCX_BIN"',
        'elif [ -n "' + solver_path + '" ] && [ -x "' + solver_path + '" ]; then',
        '  CCX="' + solver_path + '"',
        'elif command -v ccx >/dev/null 2>&1; then',
        '  CCX="$(command -v ccx)"',
        'else',
        '  echo "未找到 CalculiX ccx：安装 CalculiX 后把 ccx 加入 PATH，或设置 CCX_BIN" >&2',
        '  exit 2',
        'fi',
        'echo "使用求解器：$CCX"',
        '"$CCX" -i ' + deck_name + ' > ' + deck_name + '.ccx.log 2>&1',
        'echo "求解结束：$?"',
        'ls -l ' + deck_name + '.dat ' + deck_name + '.frd 2>/dev/null || true',
    ]
    return "\n".join(lines) + "\n"


def run_ccx(solver, deck_path, job_name, timeout_s, log_path):
    """
    用真实 ccx 运行 deck；不解析结果，只记录运行事实
    """
    selected = (solver or {}).get("selected") or {}
    binary = selected.get("path") or ""
    if not binary:
        return {"executed": False, "exitCode": None, "durationMs": 0, "command": "", "logPath": "", "finished": False, "error": "求解器不可用"}
    command = [binary, "-i", job_name]
    started = time.time()
    try:
        proc = subprocess.run(
            command,
            cwd=os.path.dirname(os.path.abspath(deck_path)),
            capture_output=True,
            text=True,
            timeout=max(10.0, finite_number(timeout_s, DEFAULT_TIMEOUT_S)),
            env=dict(os.environ, LC_ALL="C"),
        )
        duration = int((time.time() - started) * 1000)
        log = ((proc.stdout or "") + (proc.stderr or ""))
        write_text_file(log_path, log)
        finished = "Job finished" in log
        return {
            "executed": True,
            "exitCode": proc.returncode,
            "durationMs": duration,
            "command": " ".join(command),
            "logPath": log_path,
            "finished": finished,
            "error": "" if proc.returncode == 0 and finished else "ccx 返回码 " + str(proc.returncode),
            "logTail": log[-800:],
        }
    except subprocess.TimeoutExpired:
        return {
            "executed": True,
            "exitCode": None,
            "durationMs": int((time.time() - started) * 1000),
            "command": " ".join(command),
            "logPath": log_path,
            "finished": False,
            "error": "求解超时（" + str(round_number(timeout_s, 0)) + " s）",
        }
    except Exception as exc:
        return {
            "executed": False,
            "exitCode": None,
            "durationMs": int((time.time() - started) * 1000),
            "command": " ".join(command),
            "logPath": "",
            "finished": False,
            "error": str(exc)[:200],
        }


def float_tokens(text):
    """
    从 DAT 数据行提取浮点数：兼容固定宽度字段中负号与上一字段相连的情况
    """
    return [finite_number(item.group(0)) for item in FLOAT_PATTERN.finditer(str(text or ""))]


def frd_values(line, count):
    """
    解析 FRD 数据行（ -1 + I10 编号 + count 个 12 字符浮点字段），返回 (编号, 数值)
    """
    text = str(line or "").rstrip()
    if not text.startswith(" -1"):
        return None
    payload = text[3:]
    id_field = payload[:10].strip()
    if not id_field.isdigit():
        return None
    try:
        item_id = int(id_field)
    except ValueError:
        return None
    values = []
    for index in range(count):
        chunk = payload[10 + 12 * index:10 + 12 * (index + 1)].strip()
        if not chunk:
            return None
        try:
            values.append(finite_number(chunk, float("nan")))
        except Exception:
            return None
        if math.isnan(values[-1]):
            return None
    return item_id, values


def parse_frd(text):
    """
    解析 CalculiX FRD：按 PSTEP 分步读取 DISP/STRESS/TOSTRAIN 数据块
    数据行按 12 字符定宽解析，避免节点编号与负号相连导致漏读
    """
    steps_by_number = {}
    current = None
    block_name = ""
    block_count = 0
    block_data = []
    names = {"DISP": "displacement", "STRESS": "stress", "TOSTRAIN": "totalStrain", "ERROR": "error"}

    def flush_block():
        nonlocal block_data
        if current is not None and block_name and block_data:
            current["datasets"][block_name] = block_data
        block_data = []

    for raw in str(text or "").splitlines():
        line = raw.rstrip("\n")
        if line.startswith("    1PSTEP"):
            flush_block()
            parts = line.split()
            dataset_index = int(finite_number(parts[1], len(steps_by_number) + 1)) if len(parts) > 1 else len(steps_by_number) + 1
            increment = int(finite_number(parts[2], 1)) if len(parts) > 2 else 1
            step_no = int(finite_number(parts[3], 1)) if len(parts) > 3 else 1
            if step_no not in steps_by_number:
                steps_by_number[step_no] = {"step": step_no, "datasetIndex": dataset_index, "increment": increment, "datasets": {}}
            else:
                steps_by_number[step_no]["datasetIndex"] = dataset_index
                steps_by_number[step_no]["increment"] = increment
            current = steps_by_number[step_no]
            block_name = ""
            continue
        if line.startswith(" -4"):
            flush_block()
            parts = line.split()
            block_name = ""
            block_count = 0
            if len(parts) >= 2:
                block_name = names.get(parts[1], parts[1].lower())
            if len(parts) >= 3:
                block_count = int(finite_number(parts[2], 0))
            continue
        if line.startswith(" -5"):
            continue
        if line.startswith(" -1") and block_name:
            parsed = frd_values(line, block_count)
            if parsed is not None and current is not None:
                block_data.append({"id": parsed[0], "values": parsed[1]})
            continue
        if line.startswith(" -3"):
            flush_block()
            continue
    flush_block()
    return [steps_by_number[key] for key in sorted(steps_by_number)]


def summarize_frd(steps):
    """
    从 FRD 分步数据提取最大位移与最大 von Mises（实体单元，6 分量应力）
    """
    if not steps:
        return {}
    last = steps[-1]
    datasets = last.get("datasets") or {}
    result = {"stepCount": len(steps), "finalIncrement": last.get("increment")}
    displacement = datasets.get("displacement") or []
    if displacement:
        magnitudes = []
        for item in displacement:
            values = item.get("values") or []
            if len(values) >= 3:
                magnitudes.append(math.sqrt(values[0] ** 2 + values[1] ** 2 + values[2] ** 2))
        if magnitudes:
            result["maxDisplacementMm"] = round_number(max(magnitudes), 4)
            result["displacementNodeCount"] = len(displacement)
    stress = datasets.get("stress") or []
    if stress:
        von_mises = []
        for item in stress:
            values = item.get("values") or []
            if len(values) >= 6:
                sxx, syy, szz, sxy, syz, szx = values[:6]
                von_mises.append(math.sqrt(0.5 * ((sxx - syy) ** 2 + (syy - szz) ** 2 + (szz - sxx) ** 2) + 3.0 * (sxy ** 2 + syz ** 2 + szx ** 2)))
        if von_mises:
            result["maxVonMisesMPa"] = round_number(max(von_mises), 3)
            result["stressElementCount"] = len(stress)
    return result


def parse_dat(text):
    """
    解析 CalculiX .dat 的位移/应力表，返回统计值
    """
    result = {}
    lines = str(text or "").splitlines()
    index = 0
    while index < len(lines):
        line = lines[index].strip().lower()
        if line.startswith("displacements"):
            index += 1
            count = 0
            max_magnitude = 0.0
            while index < len(lines):
                row = lines[index].strip()
                if row.startswith("stresses") or row.startswith("strains") or row.startswith("displacements"):
                    break
                if not row:
                    index += 1
                    continue
                match = re.match(r"^([0-9]+)\s+(.*)$", row)
                if match:
                    values = float_tokens(match.group(2))
                    if len(values) >= 3:
                        max_magnitude = max(max_magnitude, math.sqrt(sum(value * value for value in values[:3])))
                        count += 1
                index += 1
            if count:
                result["datMaxDisplacementMm"] = round_number(max_magnitude, 4)
                result["datDisplacementCount"] = count
            continue
        if line.startswith("stresses"):
            index += 1
            count = 0
            max_von = 0.0
            while index < len(lines):
                row = lines[index].strip()
                if row.startswith("displacements") or row.startswith("strains") or row.startswith("stresses"):
                    break
                if not row:
                    index += 1
                    continue
                match = re.match(r"^([0-9]+)\s+([0-9]+)\s+(.*)$", row)
                if match:
                    values = float_tokens(match.group(3))
                    if len(values) >= 6:
                        sxx, syy, szz, sxy, sxz, syz = values[:6]
                        max_von = max(max_von, math.sqrt(0.5 * ((sxx - syy) ** 2 + (syy - szz) ** 2 + (szz - sxx) ** 2) + 3.0 * (sxy ** 2 + sxz ** 2 + syz ** 2)))
                        count += 1
                index += 1
            if count:
                result["datMaxVonMisesMPa"] = round_number(max_von, 3)
                result["datStressCount"] = count
            continue
        index += 1
    return result


def parse_solver_output(frd_path, dat_path):
    """
    合并 FRD/DAT 解析结果：位移取 FRD 节点位移，应力优先 DAT 单元积分点
    解析失败时 source=none，调用方不得写入任何数值
    """
    result = {
        "source": "none",
        "maxDisplacementMm": None,
        "maxVonMisesMPa": None,
        "displacementNodeCount": 0,
        "stressElementCount": 0,
        "stressSource": "none",
        "files": [],
        "notes": [],
    }
    frd_summary = {}
    dat_summary = {}
    if frd_path and os.path.isfile(frd_path):
        try:
            with open(frd_path, "r", encoding="utf-8", errors="replace") as handle:
                frd_summary = summarize_frd(parse_frd(handle.read()))
            if frd_summary:
                result["files"].append(os.path.basename(frd_path))
        except Exception as exc:
            result["notes"].append("FRD 解析失败：" + str(exc)[:160])
    if dat_path and os.path.isfile(dat_path):
        try:
            with open(dat_path, "r", encoding="utf-8", errors="replace") as handle:
                dat_summary = parse_dat(handle.read())
            if dat_summary:
                result["files"].append(os.path.basename(dat_path))
        except Exception as exc:
            result["notes"].append("DAT 解析失败：" + str(exc)[:160])
    if "maxDisplacementMm" in frd_summary:
        result["maxDisplacementMm"] = frd_summary["maxDisplacementMm"]
        result["displacementNodeCount"] = int(frd_summary.get("displacementNodeCount") or 0)
    elif "datMaxDisplacementMm" in dat_summary:
        result["maxDisplacementMm"] = dat_summary["datMaxDisplacementMm"]
        result["displacementNodeCount"] = int(dat_summary.get("datDisplacementCount") or 0)
    # 实体单元积分点应力比节点外推值更接近本构计算值，摘要优先 DAT
    if "datMaxVonMisesMPa" in dat_summary:
        result["maxVonMisesMPa"] = dat_summary["datMaxVonMisesMPa"]
        result["stressElementCount"] = int(dat_summary.get("datStressCount") or 0)
        result["stressSource"] = "dat-element-integration"
    elif "maxVonMisesMPa" in frd_summary:
        result["maxVonMisesMPa"] = frd_summary["maxVonMisesMPa"]
        result["stressElementCount"] = int(frd_summary.get("stressElementCount") or 0)
        result["stressSource"] = "frd-nodal"
    if result["maxDisplacementMm"] is not None or result["maxVonMisesMPa"] is not None:
        result["source"] = "fea"
    if result["maxDisplacementMm"] is None and result["maxVonMisesMPa"] is None:
        result["notes"].append("未解析到 FRD/DAT 有效数值；results.source=none，不提供仿真数值")
    if frd_summary.get("displacementNodeCount") and result["displacementNodeCount"] == 0:
        result["displacementNodeCount"] = int(frd_summary["displacementNodeCount"])
    result["frd"] = frd_summary
    result["dat"] = dat_summary
    return result


def format_float(value, digits=6):
    """
    数字格式化：保留固定小数位并去掉多余的 0，用于 OpenFOAM 字段
    """
    text = ("%." + str(digits) + "f") % finite_number(value)
    if "." in text:
        text = text.rstrip("0").rstrip(".")
    return text or "0"


def foam_header(class_name, object_name, location=""):
    """
    OpenFOAM 文件头：研究级 case 注释 + FoamFile 字典，location 用于 0/ 与 constant/ 目录下文件
    """
    lines = [
        "/* planb-injection-mold P2 研究级 OpenFOAM case，需专业 CAE 工程师复核网格与边界 */",
        "FoamFile",
        "{",
        "    version     2.0;",
        "    format      ascii;",
        "    class       " + class_name + ";",
    ]
    if location:
        lines.append('    location    "' + location + '";')
    lines.append('    object      ' + object_name + ";")
    lines.append("}")
    lines.append("")
    return "\n".join(lines) + "\n"


def foam_domain(bbox_mm, margin_mm):
    """
    由产品包围盒外扩得到流场域（mm），用于 blockMesh 与 snappy 定位点
    """
    x_min = finite_number(bbox_mm.get("xMin"), -60.0) - margin_mm
    x_max = finite_number(bbox_mm.get("xMax"), 60.0) + margin_mm
    y_min = finite_number(bbox_mm.get("yMin"), -40.0) - margin_mm
    y_max = finite_number(bbox_mm.get("yMax"), 40.0) + margin_mm
    z_min = finite_number(bbox_mm.get("zMin"), 0.0) - margin_mm
    z_max = finite_number(bbox_mm.get("zMax"), 18.0) + margin_mm
    return {"xMin": x_min, "xMax": x_max, "yMin": y_min, "yMax": y_max, "zMin": z_min, "zMax": z_max}


def build_block_mesh_dict(domain, cells=DEFAULT_FOAM_CELLS):
    """
    20^3 六面体背景网格：包围盒外扩，后期 snappyHexMesh 贴合产品表面
    """
    lines = [foam_header("dictionary", "blockMeshDict"), "convertToMeters 0.001;", ""]
    vertices = [
        (domain["xMin"], domain["yMin"], domain["zMin"]),
        (domain["xMax"], domain["yMin"], domain["zMin"]),
        (domain["xMax"], domain["yMax"], domain["zMin"]),
        (domain["xMin"], domain["yMax"], domain["zMin"]),
        (domain["xMin"], domain["yMin"], domain["zMax"]),
        (domain["xMax"], domain["yMin"], domain["zMax"]),
        (domain["xMax"], domain["yMax"], domain["zMax"]),
        (domain["xMin"], domain["yMax"], domain["zMax"]),
    ]
    lines.append("vertices")
    lines.append("(")
    for vertex in vertices:
        lines.append("    (" + format_float(vertex[0], 4) + " " + format_float(vertex[1], 4) + " " + format_float(vertex[2], 4) + ")")
    lines.append(");")
    lines.append("")
    lines.append("blocks")
    lines.append("(")
    lines.append("    hex (0 1 2 3 4 5 6 7) (" + str(cells) + " " + str(cells) + " " + str(cells) + ") simpleGrading (1 1 1)")
    lines.append(");")
    lines.append("")
    lines.append("edges")
    lines.append("(")
    lines.append(");")
    lines.append("")
    lines.append("boundary")
    lines.append("(")
    boundary = [
        ("inlet", "patch", "(0 4 7 3)", "// 入口面占位：实际浇口位置需按方案浇口坐标重新定义"),
        ("outlet", "patch", "(1 2 6 5)", "// 出口面占位：排气/溢料位置需按实际模具定义"),
        ("walls", "wall", "(0 1 5 4) (3 7 6 2) (0 3 2 1) (4 5 6 7)", ""),
    ]
    for name, kind, faces, note in boundary:
        lines.append("    " + name)
        lines.append("    {")
        lines.append("        type " + kind + ";")
        if note:
            lines.append("        " + note)
        lines.append("        faces (" + faces + ");")
        lines.append("    }")
    lines.append(");")
    lines.append("")
    lines.append("mergePatchPairs")
    lines.append("(")
    lines.append(");")
    return "\n".join(lines) + "\n"


def build_snappy_hex_mesh_dict(domain, location_point):
    """
    snappyHexMesh：以 product.stl 为壁面、2 层边界层；网格域取产品内部（填充域）
    """
    lines = [foam_header("dictionary", "snappyHexMeshDict")]
    lines.append("castellatedMesh true;")
    lines.append("snap            true;")
    lines.append("addLayers       true;")
    lines.append("")
    lines.append("geometry")
    lines.append("{")
    lines.append("    product.stl")
    lines.append("    {")
    lines.append("        type triSurfaceMesh;")
    lines.append("        name product;")
    lines.append("    }")
    lines.append("}")
    lines.append("")
    lines.append("castellatedMeshControls")
    lines.append("{")
    lines.append("    maxLocalCells 2000000;")
    lines.append("    maxGlobalCells 5000000;")
    lines.append("    minRefinementCells 10;")
    lines.append("    maxLoadUnbalance 0.10;")
    lines.append("    nCellsBetweenLevels 2;")
    lines.append("    features ();")
    lines.append("    refinementSurfaces")
    lines.append("    {")
    lines.append("        product")
    lines.append("        {")
    lines.append("            level (1 1);")
    lines.append("            patchInfo")
    lines.append("            {")
    lines.append("                type wall;")
    lines.append("            }")
    lines.append("        }")
    lines.append("    }")
    lines.append("    resolveFeatureAngle 30;")
    lines.append("    refinementRegions {}")
    lines.append("    // 定位点取产品包围盒中心（m）：snappyHexMesh 保留该点所在区域，即产品型腔填充域")
    lines.append("    locationInMesh (" + format_float(location_point[0], 6) + " " + format_float(location_point[1], 6) + " " + format_float(location_point[2], 6) + ");")
    lines.append("    allowFreeStandingZoneFaces true;")
    lines.append("}")
    lines.append("")
    lines.append("snapControls")
    lines.append("{")
    lines.append("    nSmoothPatch 3;")
    lines.append("    tolerance 2.0;")
    lines.append("    nSolveIter 30;")
    lines.append("    nRelaxIter 5;")
    lines.append("    nFeatureSnapIter 10;")
    lines.append("    implicitFeatureSnap false;")
    lines.append("    explicitFeatureSnap true;")
    lines.append("    multiRegionFeatureSnap false;")
    lines.append("}")
    lines.append("")
    lines.append("addLayersControls")
    lines.append("{")
    lines.append("    relativeSizes true;")
    lines.append("    layers")
    lines.append("    {")
    lines.append("        product")
    lines.append("        {")
    lines.append("            nSurfaceLayers " + str(FOAM_LAYER_COUNT) + ";")
    lines.append("        }")
    lines.append("    }")
    lines.append("    expansionRatio 1.2;")
    lines.append("    finalLayerThickness 0.3;")
    lines.append("    minThickness 0.1;")
    lines.append("    nGrow 0;")
    lines.append("    featureAngle 60;")
    lines.append("    slipFeatureAngle 30;")
    lines.append("    nRelaxIter 3;")
    lines.append("    nSmoothSurfaceNormals 1;")
    lines.append("    nSmoothNormals 3;")
    lines.append("    nSmoothThickness 10;")
    lines.append("    maxFaceThicknessRatio 0.5;")
    lines.append("    maxThicknessToMedialRatio 0.3;")
    lines.append("    minMedianAxisAngle 90;")
    lines.append("    nBufferCellsNoExtrude 0;")
    lines.append("    nLayerIter 50;")
    lines.append("}")
    lines.append("")
    lines.append("meshQualityControls")
    lines.append("{")
    lines.append("    maxNonOrtho 65;")
    lines.append("    maxBoundarySkewness 20;")
    lines.append("    maxInternalSkewness 4;")
    lines.append("    maxConcave 80;")
    lines.append("    minVol 1e-13;")
    lines.append("    minTetQuality 1e-15;")
    lines.append("    minArea -1;")
    lines.append("    minTwist 0.02;")
    lines.append("    minDeterminant 0.001;")
    lines.append("    minFaceWeight 0.02;")
    lines.append("    minVolRatio 0.01;")
    lines.append("    minTriangleTwist -1;")
    lines.append("    nSmoothScale 4;")
    lines.append("    errorReduction 0.75;")
    lines.append("}")
    lines.append("")
    lines.append("debug 0;")
    lines.append("mergeTolerance 1e-6;")
    return "\n".join(lines) + "\n"


def build_control_dict(process):
    """
    填充-保压-冷却时间控制：endTime 由工序时间估算；deltaT 是骨架初值，需按网格与求解器调整
    """
    lines = [foam_header("dictionary", "controlDict")]
    lines.append("application     openInjMoldSim;")
    lines.append("")
    lines.append("startFrom       startTime;")
    lines.append("startTime       0;")
    lines.append("stopAt          endTime;")
    lines.append("endTime         " + format_float(process.get("totalTimeS"), 3) + ";")
    lines.append("")
    lines.append("deltaT          0.0001;")
    lines.append("writeControl    adjustableRunTime;")
    lines.append("writeInterval   0.5;")
    lines.append("purgeWrite      20;")
    lines.append("writeFormat     ascii;")
    lines.append("writePrecision  8;")
    lines.append("writeCompression off;")
    lines.append("timeFormat      general;")
    lines.append("timePrecision   6;")
    lines.append("runTimeModifiable true;")
    lines.append("")
    lines.append("adjustTimeStep  yes;")
    lines.append("maxCo           0.5;")
    lines.append("maxAlphaCo      0.5;")
    lines.append("maxDeltaT       0.01;")
    lines.append("")
    lines.append("functions")
    lines.append("{")
    lines.append("    // 研究级骨架：可在此加 fieldMinMax / probes 监测熔体前沿与压力")
    lines.append("}")
    return "\n".join(lines) + "\n"


def build_fv_schemes():
    """
    interFoam/openInjMoldSim 常用离散格式骨架
    """
    lines = [foam_header("dictionary", "fvSchemes")]
    lines.append("ddtSchemes")
    lines.append("{")
    lines.append("    default         Euler;")
    lines.append("}")
    lines.append("")
    lines.append("gradSchemes")
    lines.append("{")
    lines.append("    default         Gauss linear;")
    lines.append("}")
    lines.append("")
    lines.append("divSchemes")
    lines.append("{")
    lines.append("    div(phi,alpha)          Gauss vanLeer;")
    lines.append("    div(phirb,alpha)        Gauss interfaceCompression;")
    lines.append("    div(phi,U)              Gauss limitedLinearV 1;")
    lines.append("    div(phi,T)              Gauss limitedLinear 1;")
    lines.append("    div(phi,k)              Gauss limitedLinear 1;")
    lines.append("    div(phi,epsilon)        Gauss limitedLinear 1;")
    lines.append("    div(phi,omega)          Gauss limitedLinear 1;")
    lines.append("    div((nuEff*dev2(T(grad(U))))) Gauss linear;")
    lines.append("}")
    lines.append("")
    lines.append("laplacianSchemes")
    lines.append("{")
    lines.append("    default         Gauss linear corrected;")
    lines.append("}")
    lines.append("")
    lines.append("interpolationSchemes")
    lines.append("{")
    lines.append("    default         linear;")
    lines.append("}")
    lines.append("")
    lines.append("snGradSchemes")
    lines.append("{")
    lines.append("    default         corrected;")
    lines.append("}")
    lines.append("")
    lines.append("fluxRequired")
    lines.append("{")
    lines.append("    default         no;")
    lines.append("    p_rgh;")
    lines.append("}")
    return "\n".join(lines) + "\n"


def build_fv_solution():
    """
    压力/速度/温度/相分数求解器设置骨架
    """
    lines = [foam_header("dictionary", "fvSolution")]
    lines.append('solvers')
    lines.append("{")
    lines.append('    "alpha.water.*"')
    lines.append("    {")
    lines.append("        nAlphaCorr      2;")
    lines.append("        nAlphaSubCycles 1;")
    lines.append("        cAlpha          1;")
    lines.append("        MULESCorr       yes;")
    lines.append("        nLimiterIter    3;")
    lines.append("        alphaApplyPrevCorr yes;")
    lines.append("        solver          smoothSolver;")
    lines.append("        smoother        symGaussSeidel;")
    lines.append("        tolerance       1e-8;")
    lines.append("        relTol          0;")
    lines.append("    }")
    lines.append('    "p_rgh.*"')
    lines.append("    {")
    lines.append("        solver          GAMG;")
    lines.append("        smoother        DICGaussSeidel;")
    lines.append("        tolerance       1e-7;")
    lines.append("        relTol          0.01;")
    lines.append("    }")
    lines.append('    "pcorr.*"')
    lines.append("    {")
    lines.append("        solver          PCG;")
    lines.append("        preconditioner  DIC;")
    lines.append("        tolerance       1e-5;")
    lines.append("        relTol          0;")
    lines.append("    }")
    lines.append('    U')
    lines.append("    {")
    lines.append("        solver          smoothSolver;")
    lines.append("        smoother        symGaussSeidel;")
    lines.append("        tolerance       1e-6;")
    lines.append("        relTol          0.1;")
    lines.append("    })")
    lines.append("")
    lines.append('PIMPLE')
    lines.append("{")
    lines.append("    momentumPredictor   no;")
    lines.append("    nOuterCorrectors    1;")
    lines.append("    nCorrectors         3;")
    lines.append("    nNonOrthogonalCorrectors 0;")
    lines.append("}")
    lines.append("")
    lines.append('relaxationFactors')
    lines.append("{")
    lines.append("}")
    return "\n".join(lines) + "\n"


def build_thermophysical_properties(material, cross_wlf):
    """
    两相热物性占位：聚合物/空气相 + Cross-WLF 参考块
    不是供应商材料数据，必须按实际牌号与求解器编译版本复核字段
    """
    melt_c = finite_number(material.get("meltTempC"), 230.0)
    mold_c = finite_number(material.get("moldTempC"), 60.0)
    density_g_cm3 = finite_number(material.get("densityGCm3"), 1.05)
    conductivity = finite_number(material.get("thermalConductivityWmK"), 0.18)
    specific_heat = finite_number(material.get("specificHeatJkgK"), 1600.0)
    note = str((cross_wlf or {}).get("note") or "Cross-WLF 占位参考，未用于任何计算")
    lines = [foam_header("dictionary", "thermophysicalProperties")]
    lines.append("// 研究级占位：openInjMoldSim/interFoam 两相热物性字段，需按实际编译版本与")
    lines.append("// 材料牌号复核后使用；本文件不参与任何数值计算，也不是供应商流变数据")
    lines.append("")
    lines.append("thermoType")
    lines.append("{")
    lines.append("    type            heRhoThermo;")
    lines.append("    mixture         pureMixture;")
    lines.append("    transport       const;")
    lines.append("    thermo          hConst;")
    lines.append("    equationOfState rhoConst;")
    lines.append("    specie          specie;")
    lines.append("    energy          sensibleEnthalpy;")
    lines.append("}")
    lines.append("")
    lines.append("phases (polymer air);")
    lines.append("")
    lines.append("polymer")
    lines.append("{")
    lines.append("    // 聚合物相参考值：密度 g/cm3 -> kg/m3，导热 W/(m·K)，比热 J/(kg·K)")
    lines.append("    specie")
    lines.append("    {")
    lines.append("        molWeight   100;")
    lines.append("    }")
    lines.append("    thermodynamics")
    lines.append("    {")
    lines.append("        Cp          " + format_float(specific_heat, 1) + ";")
    lines.append("        Hf          0;")
    lines.append("    }")
    lines.append("    transport")
    lines.append("    {")
    lines.append("        mu          1e-3;")
    lines.append("        Pr          7;")
    lines.append("    }")
    lines.append("    // 工艺参考：熔体 " + format_float(melt_c, 1) + " °C / 模温 " + format_float(mold_c, 1)
                 + " °C；密度 " + format_float(density_g_cm3, 3) + " g/cm3；导热 " + format_float(conductivity, 3) + " W/(m·K)")
    lines.append("}")
    lines.append("")
    lines.append("air")
    lines.append("{")
    lines.append("    specie")
    lines.append("    {")
    lines.append("        molWeight   28.9;")
    lines.append("    }")
    lines.append("    thermodynamics")
    lines.append("    {")
    lines.append("        Cp          1005;")
    lines.append("        Hf          0;")
    lines.append("    }")
    lines.append("    transport")
    lines.append("    {")
    lines.append("        mu          1.8e-5;")
    lines.append("        Pr          0.7;")
    lines.append("    }")
    lines.append("}")
    lines.append("")
    lines.append("// Cross-WLF 参考块：占位参数，未参与计算；" + note)
    lines.append("crossWlf")
    lines.append("{")
    for key in ("n", "tauStarPa", "d1PaS", "d2K", "d3KPa", "a1", "a2K"):
        if isinstance(cross_wlf, dict) and cross_wlf.get(key) is not None:
            lines.append("    " + key + "    " + str(cross_wlf.get(key)) + ";")
    lines.append("}")
    return "\n".join(lines) + "\n"


def build_foam_field(class_name, object_name, dimensions, internal_value, boundary_fields):
    """
    写 0/ 下字段文件：dimensions + internalField + boundaryField
    """
    lines = [foam_header(class_name, object_name, "0")]
    lines.append("dimensions      " + dimensions + ";")
    lines.append("")
    lines.append("internalField   " + internal_value + ";")
    lines.append("")
    lines.append("boundaryField")
    lines.append("{")
    for patch, content in boundary_fields:
        lines.append("    " + patch)
        lines.append("    {")
        for item in content:
            lines.append("        " + item)
        lines.append("    }")
    lines.append("}")
    return "\n".join(lines) + "\n"


def build_foam_fields(process, material):
    """
    0/ 目录字段：T / U / p / p_rgh / alpha.water；温度用 K，case 注释给出 °C 对照
    """
    melt_c = finite_number(process.get("meltTempC"), 230.0)
    mold_c = finite_number(process.get("moldTempC"), 60.0)
    melt_k = melt_c + 273.15
    mold_k = mold_c + 273.15
    velocity = max(0.01, finite_number(process.get("gateVelocityMs"), 1.0))
    files = {}
    files["0/T"] = build_foam_field(
        "volScalarField", "T", "[0 0 0 1 0 0 0]",
        "uniform " + format_float(mold_k, 2),
        [
            ("inlet", ["type fixedValue;", "value uniform " + format_float(melt_k, 2) + ";", "// 熔体 " + format_float(melt_c, 1) + " °C"]),
            ("outlet", ["type zeroGradient;"]),
            ("walls", ["type fixedValue;", "value uniform " + format_float(mold_k, 2) + ";", "// 模温 " + format_float(mold_c, 1) + " °C"]),
            ("product", ["type fixedValue;", "value uniform " + format_float(mold_k, 2) + ";", "// 型腔壁面：模温"]),
        ],
    )
    files["0/U"] = build_foam_field(
        "volVectorField", "U", "[0 1 -1 0 0 0 0]",
        "uniform (0 0 0)",
        [
            ("inlet", ["type fixedValue;", "value uniform (0 0 " + format_float(velocity, 4) + ");", "// 入口速度占位 " + format_float(velocity, 4) + " m/s，需按浇口面积复核"]),
            ("outlet", ["type zeroGradient;"]),
            ("walls", ["type noSlip;"]),
            ("product", ["type noSlip;"]),
        ],
    )
    files["0/p"] = build_foam_field(
        "volScalarField", "p", "[0 2 -2 0 0 0 0]",
        "uniform 0",
        [
            ("inlet", ["type zeroGradient;"]),
            ("outlet", ["type fixedValue;", "value uniform 0;"]),
            ("walls", ["type zeroGradient;"]),
            ("product", ["type zeroGradient;"]),
        ],
    )
    files["0/p_rgh"] = build_foam_field(
        "volScalarField", "p_rgh", "[0 2 -2 0 0 0 0]",
        "uniform 0",
        [
            ("inlet", ["type zeroGradient;"]),
            ("outlet", ["type fixedValue;", "value uniform 0;"]),
            ("walls", ["type zeroGradient;"]),
            ("product", ["type zeroGradient;"]),
        ],
    )
    files["0/alpha.water"] = build_foam_field(
        "volScalarField", "alpha.water", "[0 0 0 0 0 0 0]",
        "uniform 0",
        [
            ("inlet", ["type fixedValue;", "value uniform 1;", "// 入口为聚合物相"]),
            ("outlet", ["type zeroGradient;"]),
            ("walls", ["type zeroGradient;"]),
            ("product", ["type zeroGradient;"]),
        ],
    )
    return files


def build_foam_support_files():
    """
    OpenFOAM 运行必需的基础文件：g、turbulenceProperties
    """
    files = {}
    files["constant/g"] = foam_header("uniformDimensionedVectorField", "g", "constant") + (
        "dimensions      [0 1 -2 0 0 0 0];\n"
        "value           (0 0 -9.81);\n"
    )
    files["constant/turbulenceProperties"] = foam_header("dictionary", "turbulenceProperties", "constant") + (
        "simulationType  laminar;\n"
    )
    return files


def build_process_json(process, material, thermal, cross_wlf):
    """
    process.json：方案实际工艺参数与经验估算的显式来源
    """
    return {
        "schema": SCHEMA_OPENFOAM_CASE,
        "generatedBy": "planb-injection-mold/mold_cae.py",
        "materialId": material.get("id"),
        "materialName": material.get("name"),
        "meltTempC": process.get("meltTempC"),
        "moldTempC": process.get("moldTempC"),
        "injectionTimeS": process.get("injectionTimeS"),
        "packingPressureMPa": process.get("packingPressureMPa"),
        "packingTimeS": process.get("packingTimeS"),
        "coolingTimeS": process.get("coolingTimeS"),
        "totalTimeS": process.get("totalTimeS"),
        "shotWeightG": process.get("shotWeightG"),
        "cavityCount": process.get("cavityCount"),
        "gateAreaMm2": process.get("gateAreaMm2"),
        "gateVelocityMs": process.get("gateVelocityMs"),
        "thermalField": thermal,
        "crossWlfReference": cross_wlf,
        "estimates": process.get("estimates"),
        "notes": [
            "工艺时间为规则估算，不是模流计算结果",
            "温度场单位：字段 0/T 用 K；process.json 用 °C",
            "case 为研究级骨架，需专业 CAE 工程师复核网格、入口/出口与边界层",
        ],
    }


def build_openfoam_readme(process, material, solver, stl_info):
    """
    openfoam/README.md：编译与运行命令、gmshToFoam 说明、边界声明
    """
    lines = [
        "# OpenFOAM / openInjMoldSim case（研究级骨架）",
        "",
        "本目录由注塑模具插件 P2 的 mold_cae.py 生成：case/ 内是填充-保压-冷却的 OpenFOAM 输入骨架，",
        "process.json 是方案工艺参数与估算来源。**本机未安装 OpenFOAM 时只导出、不实跑，不提供任何数值结果。**",
        "",
        "## 求解器",
        "- 检测结果：" + ("已找到 " + str((solver or {}).get("label") or "") if (solver or {}).get("found") else "未检测到 openInjMoldSim / openFoam"),
        "- 可执行文件：" + str(((solver or {}).get("selected") or {}).get("path") or "未找到"),
        "- 版本：" + str(((solver or {}).get("selected") or {}).get("version") or "未知"),
        "",
        "## 方案工艺参数",
        "- 材料：" + str(material.get("id")) + "（" + str(material.get("name")) + "）",
        "- 熔体温度：" + str(process.get("meltTempC")) + " °C；模温：" + str(process.get("moldTempC")) + " °C",
        "- 注射时间：" + str(process.get("injectionTimeS")) + " s；保压压力：" + str(process.get("packingPressureMPa")) + " MPa；保压时间：" + str(process.get("packingTimeS")) + " s",
        "- 冷却时间：" + str(process.get("coolingTimeS")) + " s；总时间（controlDict endTime）：" + str(process.get("totalTimeS")) + " s",
        "- 射胶量：" + str(process.get("shotWeightG")) + " g；腔数：" + str(process.get("cavityCount")),
        "- 表面网格：" + str((stl_info or {}).get("triangles")) + " 三角形（product.stl）",
        "",
        "## 编译 openInjMoldSim（OpenFOAM 7）",
        "openInjMoldSim 是基于 OpenFOAM 7 interFoam 的注塑填充求解器，需按 README 自行编译：",
        "",
        "    git clone https://github.com/wilfried-3d/openInjMoldSim.git",
        "    cd openInjMoldSim",
        "    source /opt/openfoam7/etc/bashrc",
        "    wmake",
        "",
        "## 运行",
        "",
        "    source /opt/openfoam7/etc/bashrc",
        "    cd case",
        "    blockMesh",
        "    snappyHexMesh -overwrite",
        "    openInjMoldSim > log.openInjMoldSim 2>&1",
        "",
        "或直接执行本目录的 run-openfoam.sh（会依次 blockMesh / snappyHexMesh / 求解器并写日志）。",
        "",
        "## 用 gmshToFoam 替代 snappyHexMesh",
        "若已有产品体网格 .msh，可在 case 目录执行 gmshToFoam 导入后再用 createPatch 定义入口/出口：",
        "",
        "    gmsh -3 product.step -o product.msh",
        "    gmshToFoam product.msh",
        "    createPatch -overwrite",
        "",
        "本产物默认走 blockMesh + snappyHexMesh 路线，gmshToFoam 仅作为备选说明，未在本机验证。",
        "",
        "## 边界（必须阅读）",
        "- case 是研究级骨架：blockMesh 为 20^3 背景网格，snappyHexMesh 贴 product.stl 并加 2 层边界层；",
        "  入口/出口面为占位（blockMesh 的 inlet/outlet），实际浇口/排气位置需按模具方案重定义。",
        "- 0/T 用 K，0/U 入口速度按填充体积/注射时间/浇口面积估算，0/alpha.water 以聚合物相为入口。",
        "- constant/thermophysicalProperties 的 Cross-WLF 为占位参考，不是供应商流变数据。",
        "- 本 case 不是 Moldflow/Moldex3D 模型，网格/边界/材料需专业 CAE 工程师复核后才能作为分析依据。",
    ]
    return "\n".join(lines) + "\n"


def build_foam_run_script():
    """
    openfoam/run-openfoam.sh：检测 OpenFOAM 环境与求解器后依次运行
    """
    lines = [
        "#!/bin/sh",
        "# 注塑模具 P2 openInjMoldSim/OpenFOAM 运行脚本（研究级骨架）",
        "set -e",
        'cd "$(dirname "$0")"',
        'if ! command -v blockMesh >/dev/null 2>&1; then',
        '  echo "未找到 OpenFOAM blockMesh：请先 source $WM_PROJECT_DIR/etc/bashrc（OpenFOAM 7）" >&2',
        '  exit 2',
        'fi',
        'if command -v openInjMoldSim >/dev/null 2>&1; then',
        '  SOLVER=openInjMoldSim',
        'elif command -v foamRun >/dev/null 2>&1; then',
        '  SOLVER=foamRun',
        'elif command -v interFoam >/dev/null 2>&1; then',
        '  SOLVER=interFoam',
        'else',
        '  echo "未找到 openInjMoldSim / foamRun / interFoam：请先编译 openInjMoldSim 并 source 环境" >&2',
        '  exit 2',
        'fi',
        'cd case',
        'echo "使用求解器：$SOLVER"',
        'blockMesh > log.blockMesh 2>&1',
        'snappyHexMesh -overwrite > log.snappyHexMesh 2>&1',
        '"$SOLVER" > log.solver 2>&1',
        'echo "求解结束：$?"',
        'ls -d [0-9]* 2>/dev/null | tail -3',
    ]
    return "\n".join(lines) + "\n"


def write_openfoam_case(foam_dir, process, material, thermal, cross_wlf, solver, stl_info, domain, location_point, warnings):
    """
    写 openfoam/case 全部文件与说明脚本，返回 case 结构与文件清单
    """
    case_dir = ensure_directory(os.path.join(foam_dir, "case"))
    written = []
    system_files = {
        os.path.join(case_dir, "system", "controlDict"): build_control_dict(process),
        os.path.join(case_dir, "system", "fvSchemes"): build_fv_schemes(),
        os.path.join(case_dir, "system", "fvSolution"): build_fv_solution(),
        os.path.join(case_dir, "system", "blockMeshDict"): build_block_mesh_dict(domain),
        os.path.join(case_dir, "system", "snappyHexMeshDict"): build_snappy_hex_mesh_dict(domain, location_point),
    }
    constant_files = {
        os.path.join(case_dir, "constant", "thermophysicalProperties"): build_thermophysical_properties(material, cross_wlf),
    }
    constant_files.update({os.path.join(case_dir, key): text for key, text in build_foam_support_files().items()})
    field_files = {os.path.join(case_dir, key): text for key, text in build_foam_fields(process, material).items()}
    for path, text in list(system_files.items()) + list(constant_files.items()) + list(field_files.items()):
        write_text_file(path, text)
        written.append(path)
    process_payload = build_process_json(process, material, thermal, cross_wlf)
    process_path = os.path.join(case_dir, "process.json")
    write_json_file(process_path, process_payload)
    written.append(process_path)
    files = relative_files(case_dir, written)
    if stl_info and stl_info.get("path"):
        try:
            source_path = os.path.abspath(stl_info["path"])
            stl_target = os.path.join(case_dir, "constant", "triSurface", "product.stl")
            ensure_directory(os.path.dirname(stl_target))
            if os.path.abspath(stl_target) != source_path:
                shutil.copyfile(source_path, stl_target)
            files.append("constant/triSurface/product.stl")
            stl_info = dict(stl_info)
            stl_info["exportPath"] = source_path
            stl_info["casePath"] = stl_target
            stl_info["path"] = stl_target
        except Exception as exc:
            warnings.append("product.stl 复制到 case 失败：" + str(exc)[:200])
    readme_path = os.path.join(foam_dir, "README.md")
    write_text_file(readme_path, build_openfoam_readme(process, material, solver, stl_info))
    run_script_path = os.path.join(foam_dir, "run-openfoam.sh")
    write_text_file(run_script_path, build_foam_run_script())
    ensure_executable(run_script_path)
    return {
        "caseDir": case_dir,
        "files": sorted(files),
        "stl": stl_info,
        "domain": domain,
        "backgroundCells": DEFAULT_FOAM_CELLS,
        "boundaryLayers": FOAM_LAYER_COUNT,
        "readmePath": readme_path,
        "runScriptPath": run_script_path,
        "processPath": process_path,
        "locationInMesh": location_point,
        "writtenPaths": written,
    }


def run_openfoam(solver, case_dir, timeout_s, log_dir):
    """
    真实运行 OpenFOAM case：blockMesh → snappyHexMesh → 求解器；失败返回可读错误
    """
    selected = (solver or {}).get("selected") or {}
    binary = selected.get("path") or ""
    if not binary:
        return {"executed": False, "error": "求解器不可用", "steps": [], "finished": False}
    steps = []
    started = time.time()
    commands = [
        ("blockMesh", ["blockMesh"]),
        ("snappyHexMesh", ["snappyHexMesh", "-overwrite"]),
        (os.path.basename(binary), [binary]),
    ]
    for name, command in commands:
        step_started = time.time()
        log_path = os.path.join(log_dir, "openfoam-" + name + ".log")
        try:
            proc = subprocess.run(
                command,
                cwd=case_dir,
                capture_output=True,
                text=True,
                timeout=max(10.0, finite_number(timeout_s, DEFAULT_TIMEOUT_S)),
                env=dict(os.environ, LC_ALL="C"),
            )
            log_text = ((proc.stdout or "") + (proc.stderr or ""))
            write_text_file(log_path, log_text)
            steps.append({
                "name": name,
                "exitCode": proc.returncode,
                "durationMs": int((time.time() - step_started) * 1000),
                "logPath": log_path,
                "logTail": log_text[-400:],
            })
            if proc.returncode != 0:
                return {
                    "executed": True,
                    "exitCode": proc.returncode,
                    "durationMs": int((time.time() - started) * 1000),
                    "command": " && ".join(item[0] for item in commands),
                    "steps": steps,
                    "finished": False,
                    "error": name + " 返回码 " + str(proc.returncode),
                }
        except subprocess.TimeoutExpired:
            steps.append({"name": name, "exitCode": None, "durationMs": int((time.time() - step_started) * 1000), "error": "超时"})
            return {
                "executed": True,
                "exitCode": None,
                "durationMs": int((time.time() - started) * 1000),
                "command": " && ".join(item[0] for item in commands),
                "steps": steps,
                "finished": False,
                "error": name + " 运行超时（" + str(round_number(timeout_s, 0)) + " s）",
            }
        except Exception as exc:
            steps.append({"name": name, "exitCode": None, "error": str(exc)[:200]})
            return {
                "executed": True,
                "exitCode": None,
                "durationMs": int((time.time() - started) * 1000),
                "command": " && ".join(item[0] for item in commands),
                "steps": steps,
                "finished": False,
                "error": name + " 启动失败：" + str(exc)[:200],
            }
    time_dirs = []
    try:
        for entry in sorted(os.listdir(case_dir)):
            if entry.replace(".", "", 1).isdigit() and finite_number(entry) > 0:
                time_dirs.append(entry)
    except OSError:
        pass
    finished = bool(time_dirs)
    return {
        "executed": True,
        "exitCode": 0,
        "durationMs": int((time.time() - started) * 1000),
        "command": " && ".join(item[0] for item in commands),
        "steps": steps,
        "finished": finished,
        "timeDirectories": time_dirs[-5:],
        "error": "" if finished else "求解器结束但没有写出结果时间目录（可能提前退出）",
    }


def normalize_options(payload):
    """
    规范化 mold_cae 选项：solver/run/网格/梯度/超时/覆盖，全部夹取到契约范围
    """
    raw = payload.get("options") if isinstance(payload.get("options"), dict) else {}
    solver = str(raw.get("solver") or payload.get("solver") or "both").strip().lower()
    if solver not in ("both", "calculix", "openfoam"):
        solver = "both"
    return {
        "solver": solver,
        "run": bool(raw.get("run") if "run" in raw else payload.get("run")),
        "meshSizeMm": round_number(clamp_number(raw.get("meshSizeMm"), MIN_MESH_SIZE_MM, MAX_MESH_SIZE_MM, DEFAULT_MESH_SIZE_MM), 2),
        "temperatureDropK": round_number(clamp_number(raw.get("temperatureDropK"), 0.0, 500.0, DEFAULT_TEMPERATURE_DROP_K), 1),
        "gradientK": round_number(clamp_number(raw.get("gradientK"), 0.0, 200.0, DEFAULT_GRADIENT_K), 1),
        "timeoutSeconds": int(clamp_number(raw.get("timeoutSeconds"), 10.0, 3600.0, DEFAULT_TIMEOUT_S)),
        "overwrite": raw.get("overwrite") is not False,
        "material": raw.get("material"),
    }


def export_box_stl(size_mm, stl_path, mesh_size_mm):
    """
    产品 STEP 缺失时为 OpenFOAM 生成包围盒 STL，并告警非真实产品几何
    """
    gmsh = import_gmsh()
    length = max(1.0, finite_number(size_mm.get("x"), 100.0))
    width = max(1.0, finite_number(size_mm.get("y"), 80.0))
    height = max(1.0, finite_number(size_mm.get("z"), 20.0))
    size = clamp_number(mesh_size_mm, MIN_MESH_SIZE_MM, MAX_MESH_SIZE_MM, DEFAULT_MESH_SIZE_MM)
    ensure_directory(os.path.dirname(os.path.abspath(stl_path)))
    gmsh.initialize()
    try:
        gmsh.option.setNumber("General.Terminal", 0)
        gmsh.option.setNumber("General.Verbosity", 0)
        gmsh.option.setNumber("General.NumThreads", 1)
        gmsh.option.setNumber("Mesh.MeshSizeMax", max(1.0, size))
        box = gmsh.model.occ.addBox(-length / 2.0, -width / 2.0, -height / 2.0, length, width, height)
        gmsh.model.occ.synchronize()
        gmsh.model.mesh.generate(2)
        gmsh.write(stl_path)
    except Exception as exc:
        raise CaeError("包围盒 STL 导出失败：" + str(exc)[:300])
    finally:
        gmsh.finalize()
    bytes_count = os.path.getsize(stl_path) if os.path.isfile(stl_path) else 0
    triangles = int((bytes_count - 84) / 50) if bytes_count > 84 else 0
    return {"path": stl_path, "bytes": bytes_count, "triangles": triangles, "meshSizeMm": round(size, 3), "source": "bbox-gmsh"}


def build_report_readme(cae):
    """
    cae/README.md：状态、命令、结果、OpenFOAM 文件清单与边界声明
    """
    calculix = cae.get("calculix") or {}
    results = calculix.get("results") or {}
    deck = calculix.get("deck") or {}
    mesh = cae.get("mesh") or {}
    material = cae.get("material") or {}
    thermal = cae.get("thermal") or {}
    process = cae.get("process") or {}
    openfoam = cae.get("openfoam") or {}
    lines = [
        "# 注塑模具 P2 CAE 产物（研究级）",
        "",
        "- 方案：" + str(cae.get("name") or ""),
        "- 状态：" + str(cae.get("status") or ""),
        "- 生成时间：" + str(cae.get("generatedAt") or ""),
        "- 生成模块：planb-injection-mold / mold_cae.py",
        "",
        "## CalculiX",
        "- 状态：" + str(calculix.get("status") or ""),
        "- 求解器：" + str((calculix.get("solver") or {}).get("path") or "未检测到 ccx"),
        "- 网格：" + str(mesh.get("nodeCount")) + " 节点 / " + str(mesh.get("elementCount")) + " C3D4 单元（"
        + str(mesh.get("elementType")) + "，meshSize " + str(mesh.get("meshSizeMm")) + " mm，来源 " + str(mesh.get("source")) + "）",
        "- Deck：" + str(deck.get("path") or ""),
        "- 最大位移：" + display_value(results.get("maxDisplacementMm")) + " mm",
        "- 最大 von Mises：" + display_value(results.get("maxVonMisesMPa")) + " MPa",
        "- 结果来源：" + str(results.get("source") or "none"),
        "",
        "## 材料与温场",
        "- 材料：" + str(material.get("id")) + "（" + str(material.get("name")) + "）",
        "- E=" + str(material.get("youngMPa")) + " MPa，nu=" + str(material.get("poisson"))
        + "，alpha=" + str(material.get("alphaPerK")) + " 1/K，rho=" + str(material.get("densityTPerMm3")) + " t/mm3",
        "- 初始温度：" + str(thermal.get("initialTempC")) + " °C；表层 " + str(thermal.get("surfaceTempC"))
        + " °C；心部 " + str(thermal.get("centerTempC")) + " °C；梯度 " + str(thermal.get("gradientK")) + " K",
        "",
        "## OpenFOAM / openInjMoldSim",
        "- 状态：" + str(openfoam.get("status") or ""),
        "- 求解器：" + str((openfoam.get("solver") or {}).get("path") or "未检测到 openInjMoldSim"),
        "- case 目录：" + str(openfoam.get("caseDir") or ""),
        "- 工艺参数：注射 " + str(process.get("injectionTimeS")) + " s / 保压 " + str(process.get("packingPressureMPa"))
        + " MPa / 冷却 " + str(process.get("coolingTimeS")) + " s / 总时间 " + str(process.get("totalTimeS")) + " s",
        "- 运行说明：openfoam/README.md 与 openfoam/run-openfoam.sh",
        "",
        "## 命令",
        "- CalculiX：" + str((cae.get("commands") or {}).get("calculix") or ""),
        "- OpenFOAM：" + str((cae.get("commands") or {}).get("openfoam") or ""),
        "",
        "## 边界",
    ]
    for item in cae.get("limits") or []:
        lines.append("- " + str(item))
    if cae.get("warnings"):
        lines.append("")
        lines.append("## 警告")
        for item in cae.get("warnings"):
            lines.append("- " + str(item))
    return "\n".join(lines) + "\n"


def display_value(value):
    """
    报告展示用数字格式化：None 显示“未运行/未解析”
    """
    if value is None:
        return "—"
    return str(round_number(value, 4))


def build_cae(payload):
    """
    主流程：解析方案/材料/工艺 → 探测求解器 → gmsh 体网格与 CalculiX deck →
    OpenFOAM case → 可选真实运行与结果解析 → 组装 cae-report
    """
    warnings = []
    options = normalize_options(payload)
    context = resolve_scheme(payload, warnings)
    report = context["report"]
    design = context["design"]
    analysis = context["analysis"]
    name = context["name"]
    scheme_dir = context["schemeDir"]
    out_dir = str(payload.get("outDir") or "").strip()
    if not out_dir:
        if scheme_dir:
            out_dir = os.path.join(scheme_dir, "cae")
        elif context["reportPath"]:
            out_dir = os.path.join(os.path.dirname(context["reportPath"]), "cae")
        else:
            out_dir = os.path.join(DEFAULT_OUTPUT_DIR, name)
    out_dir = ensure_directory(os.path.abspath(out_dir))
    report_path = os.path.join(out_dir, "cae-report.json")

    if not options["overwrite"] and os.path.isfile(report_path):
        existing = read_json_file(report_path)
        if isinstance(existing, dict) and existing.get("schema") == SCHEMA_CAE:
            existing["warnings"] = list(existing.get("warnings") or []) + ["已存在 CAE 报告，options.overwrite=false 未重新生成"]
            return {"ok": True, "cae": existing, "files": existing.get("files") or [], "warnings": existing["warnings"], "error": None}

    calculix_dir = os.path.join(out_dir, "calculix")
    openfoam_dir = os.path.join(out_dir, "openfoam")
    remove_tree(calculix_dir)
    remove_tree(openfoam_dir)
    remove_tree(report_path)
    remove_tree(os.path.join(out_dir, "README.md"))

    product_step = resolve_product_step(payload, context)
    product_size = product_size_mm(design, analysis)
    catalogs = read_materials()
    material = resolve_material(
        {"report": report, "design": design, "analysis": analysis, "material": payload.get("material")},
        options,
        warnings,
        catalogs,
    )
    thermal = resolve_thermal(material, options, warnings)
    process = resolve_process(report, design, analysis, material, options, warnings)

    if not product_step:
        warnings.append("未找到产品 STEP（input/product.step）：CalculiX 与 OpenFOAM 都按包围盒代表实体导出，结果只作流程演示")
    if not context["reportPath"]:
        warnings.append("未找到 report.json：方案字段可能缺失，材料/工艺按请求与兜底值处理")

    calculix_solver = detect_calculix()
    openfoam_solver = detect_openfoam()
    requested = options["solver"]

    calculix = {
        "status": "skipped",
        "solver": {
            "found": calculix_solver["found"],
            "label": calculix_solver["label"],
            "path": (calculix_solver.get("selected") or {}).get("path") or "",
            "version": (calculix_solver.get("selected") or {}).get("version") or "",
            "command": (calculix_solver.get("selected") or {}).get("command") or "",
            "probes": calculix_solver["probes"],
        },
        "mesh": {},
        "deck": {},
        "run": None,
        "results": {
            "source": "none",
            "maxDisplacementMm": None,
            "maxVonMisesMPa": None,
            "displacementNodeCount": 0,
            "stressElementCount": 0,
            "stressSource": "none",
            "files": [],
            "notes": ["未运行求解器；不提供任何 FEA 数值"],
        },
        "meshFile": None,
        "runScriptPath": "",
        "logPath": "",
        "datPath": "",
        "frdPath": "",
    }
    mesh = {}
    if requested in ("calculix", "both"):
        try:
            if product_step:
                mesh = mesh_from_step(product_step, options["meshSizeMm"], warnings)
            else:
                mesh = box_tet_mesh_with_gmsh(product_size, options["meshSizeMm"], warnings)
        except DependencyError:
            raise
        except Exception as exc:
            calculix["status"] = "mesh-failed"
            warnings.append("CalculiX 网格生成失败：" + str(exc)[:300])
            mesh = {}
        if mesh:
            calculix["mesh"] = {
                "source": mesh.get("source"),
                "sourcePath": mesh.get("sourcePath") or "",
                "nodeCount": mesh.get("nodeCount"),
                "elementCount": mesh.get("elementCount"),
                "elementType": mesh.get("elementType"),
                "meshSizeMm": mesh.get("meshSizeMm"),
                "bboxMm": mesh.get("bboxMm"),
                "volumeMm3": mesh.get("volumeMm3"),
            }
            deck = build_inp(mesh, material, thermal)
            ensure_directory(calculix_dir)
            deck_name = "product"
            deck_path = os.path.join(calculix_dir, deck_name + ".inp")
            write_text_file(deck_path, deck["text"])
            run_script_path = os.path.join(calculix_dir, "run-ccx.sh")
            write_text_file(run_script_path, build_ccx_run_script(deck_name, calculix_solver))
            ensure_executable(run_script_path)
            calculix["deck"] = {
                "path": deck_path,
                "jobName": deck_name,
                "nodeCount": deck["nodeCount"],
                "elementCount": deck["elementCount"],
                "elementType": deck["elementType"],
                "constraints": deck["constraints"],
                "initialTempC": deck["initialTempC"],
                "surfaceTempC": deck["surfaceTempC"],
                "centerTempC": deck["centerTempC"],
                "temperatureRangeC": deck["temperatureRangeC"],
                "sections": deck["sections"],
                "sizeBytes": os.path.getsize(deck_path),
            }
            calculix["runScriptPath"] = run_script_path
            calculix["meshFile"] = deck_path
            if calculix_solver["found"] and options["run"]:
                log_path = os.path.join(calculix_dir, deck_name + ".ccx.log")
                run_record = run_ccx(calculix_solver, deck_path, deck_name, options["timeoutSeconds"], log_path)
                calculix["run"] = run_record
                calculix["logPath"] = run_record.get("logPath") or ""
                dat_path = os.path.join(calculix_dir, deck_name + ".dat")
                frd_path = os.path.join(calculix_dir, deck_name + ".frd")
                if run_record.get("executed") and run_record.get("exitCode") == 0 and run_record.get("finished"):
                    results = parse_solver_output(frd_path, dat_path)
                    calculix["results"] = results
                    if results.get("source") == "fea":
                        calculix["status"] = "completed"
                    else:
                        calculix["status"] = "solver-failed"
                        warnings.append("ccx 运行结束但未解析到有效 FRD/DAT 数值：" + "；".join(results.get("notes") or [])[:240])
                else:
                    calculix["status"] = "solver-failed"
                    warnings.append("ccx 运行失败：" + str(run_record.get("error") or ""))
                if os.path.isfile(dat_path):
                    calculix["datPath"] = dat_path
                if os.path.isfile(frd_path):
                    calculix["frdPath"] = frd_path
            elif calculix_solver["found"]:
                calculix["status"] = "exported"
                warnings.append("run=false：只导出 CalculiX deck 与运行脚本，未实际求解，不提供 FEA 数值")
            else:
                calculix["status"] = "solver-missing"
                warnings.append("未检测到 CalculiX ccx：只导出 deck 与运行脚本，status=solver-missing，未生成任何 FEA 数值")
    else:
        calculix["status"] = "skipped"
        warnings.append("options.solver 未包含 calculix：本次不生成 CalculiX deck")

    openfoam = {
        "status": "skipped",
        "solver": {
            "found": openfoam_solver["found"],
            "label": openfoam_solver["label"],
            "path": (openfoam_solver.get("selected") or {}).get("path") or "",
            "version": (openfoam_solver.get("selected") or {}).get("version") or "",
            "probes": openfoam_solver["probes"],
        },
        "caseDir": "",
        "files": [],
        "stl": None,
        "run": None,
    }
    if requested in ("openfoam", "both"):
        stl_info = None
        stl_path = os.path.join(openfoam_dir, "case", "constant", "triSurface", "product.stl")
        try:
            if product_step:
                stl_info = export_step_stl(product_step, stl_path, options["meshSizeMm"], warnings)
            else:
                stl_info = export_box_stl(product_size, stl_path, options["meshSizeMm"])
                warnings.append("OpenFOAM 的 product.stl 由包围盒生成（非真实产品几何），case 只作流程骨架")
        except DependencyError:
            raise
        except Exception as exc:
            warnings.append("OpenFOAM product.stl 导出失败：" + str(exc)[:300])
            stl_info = None
        if mesh and mesh.get("bbox"):
            bbox = mesh["bbox"]
        else:
            bbox = {
                "xMin": -product_size["x"] / 2.0, "xMax": product_size["x"] / 2.0,
                "yMin": -product_size["y"] / 2.0, "yMax": product_size["y"] / 2.0,
                "zMin": -product_size["z"] / 2.0, "zMax": product_size["z"] / 2.0,
            }
        margin = max(5.0, round_number(max(product_size["x"], product_size["y"], product_size["z"]) * 0.10, 2))
        domain = foam_domain(bbox, margin)
        location_point = (
            round_number((bbox["xMin"] + bbox["xMax"]) / 2000.0, 6),
            round_number((bbox["yMin"] + bbox["yMax"]) / 2000.0, 6),
            round_number((bbox["zMin"] + bbox["zMax"]) / 2000.0, 6),
        )
        foam = write_openfoam_case(openfoam_dir, process, material, thermal, catalogs.get("notes", {}).get("crossWlf") or {},
                                   openfoam_solver, stl_info, domain, location_point, warnings)
        openfoam["caseDir"] = foam["caseDir"]
        openfoam["files"] = foam["files"]
        openfoam["stl"] = stl_info
        openfoam["domainMm"] = {
            "xMin": round_number(domain["xMin"], 3), "xMax": round_number(domain["xMax"], 3),
            "yMin": round_number(domain["yMin"], 3), "yMax": round_number(domain["yMax"], 3),
            "zMin": round_number(domain["zMin"], 3), "zMax": round_number(domain["zMax"], 3),
        }
        openfoam["backgroundCells"] = foam["backgroundCells"]
        openfoam["boundaryLayers"] = foam["boundaryLayers"]
        openfoam["readmePath"] = foam["readmePath"]
        openfoam["runScriptPath"] = foam["runScriptPath"]
        openfoam["processPath"] = foam["processPath"]
        openfoam["locationInMeshM"] = list(location_point)
        openfoam["notes"] = [
            "case 为研究级骨架：blockMesh 20^3 背景网格 + snappyHexMesh 贴合 product.stl（2 层边界层），网格与边界需专业 CAE 工程师复核",
            "0/ 中的 patch 名（inlet/outlet/walls/product）需与 blockMesh/snappyHexMesh 实际生成结果一致，浇口/排气位置需按模具方案用 createPatch 等重定义后才能求解",
            "constant/thermophysicalProperties 的 Cross-WLF 为占位参数，未参与任何计算，必须替换为供应商流变数据",
            "本机未安装 openInjMoldSim/OpenFOAM 时只导出、不实跑，不提供填充/冷却数值",
        ]
        if openfoam_solver["found"] and options["run"]:
            run_record = run_openfoam(openfoam_solver, foam["caseDir"], options["timeoutSeconds"], os.path.join(openfoam_dir, "logs"))
            openfoam["run"] = run_record
            if run_record.get("exitCode") == 0 and run_record.get("finished"):
                openfoam["status"] = "completed"
            else:
                openfoam["status"] = "solver-failed"
                warnings.append("OpenFOAM 运行失败：" + str(run_record.get("error") or ""))
        elif not stl_info:
            openfoam["status"] = "case-incomplete"
            warnings.append("OpenFOAM case 缺少 product.stl，只导出其余骨架文件")
        elif openfoam_solver["found"]:
            openfoam["status"] = "exported"
            warnings.append("run=false：只导出 OpenFOAM case 与运行脚本，未实际求解，不提供填充/冷却数值")
        else:
            openfoam["status"] = "solver-missing"
            warnings.append("未检测到 openInjMoldSim/OpenFOAM：只导出 case 骨架，status=solver-missing，未实跑")
    else:
        openfoam["status"] = "skipped"
        warnings.append("options.solver 未包含 openfoam：本次不生成 OpenFOAM case")

    results = calculix.get("results") or {}
    calculix_status = "skipped"
    if requested in ("calculix", "both"):
        calculix_status = calculix["status"]
    openfoam_status = "skipped"
    if requested in ("openfoam", "both"):
        openfoam_status = openfoam["status"]
    # 顶层状态取主求解器（CalculiX）：OpenFOAM 只作可选 case 导出，不覆盖 FEA 主链状态
    # 只请求 openfoam 时用其状态；两者状态在 summary.calculixStatus/openfoamStatus 里分别可见
    primary = calculix_status if calculix_status != "skipped" else openfoam_status
    status = "completed"
    if primary == "completed":
        status = "completed"
    elif primary == "solver-failed":
        status = "solver-failed"
    elif primary in ("mesh-failed", "case-incomplete"):
        status = "failed"
    elif primary == "solver-missing":
        status = "solver-missing"
    elif primary == "exported":
        status = "exported"
    else:
        status = "skipped" if primary == "skipped" else "exported"

    summary = {
        "schema": SCHEMA_CAE,
        "status": status,
        "calculixStatus": calculix_status,
        "openfoamStatus": openfoam_status,
        "maxDisplacementMm": results.get("maxDisplacementMm"),
        "maxVonMisesMPa": results.get("maxVonMisesMPa"),
        "nodeCount": (mesh or {}).get("nodeCount"),
        "elementCount": (mesh or {}).get("elementCount"),
        "elementType": (mesh or {}).get("elementType"),
        "meshSizeMm": (mesh or {}).get("meshSizeMm"),
        "temperatureRangeC": thermal.get("temperatureRangeC"),
        "solverFound": bool(calculix["solver"]["found"]),
        "solverPath": calculix["solver"]["path"],
        "solverVersion": calculix["solver"]["version"],
        "runExecuted": bool((calculix.get("run") or {}).get("executed")),
        "durationMs": int((calculix.get("run") or {}).get("durationMs") or 0),
        "openfoamSolverFound": bool(openfoam["solver"]["found"]),
        "caseDir": openfoam.get("caseDir") or "",
        "materialId": material.get("id"),
        "warnings": warnings[:8],
    }
    commands = {
        "calculix": (calculix["runScriptPath"] and ("sh " + calculix["runScriptPath"])) or "",
        "openfoam": (openfoam.get("runScriptPath") and ("sh " + openfoam["runScriptPath"])) or "",
        "deck": calculix.get("deck", {}).get("path") if calculix.get("deck") else "",
        "case": openfoam.get("caseDir") or "",
    }
    assumptions = [
        "材料机械/热物性取 data/cae-materials.json 的行业参考值（dataQuality=reference），不是供应商牌号数据",
        "温场：初始 " + str(thermal.get("initialTempC")) + " °C 冷却到表层 " + str(thermal.get("surfaceTempC"))
        + " °C、心部 " + str(thermal.get("centerTempC")) + " °C（Z 向抛物线梯度 " + str(thermal.get("gradientK")) + " K）",
        "约束为 3-2-1 三点约束，只消除刚体位移；均匀温场不产生约束应力，梯度场产生残余热应力",
        "网格尺寸 " + str((mesh or {}).get("meshSizeMm")) + " mm，目标节点数 < " + str(TARGET_MAX_NODES),
        "OpenFOAM 时间参数为规则估算（注射时间/保压压力/冷却时间），不是模流计算结果",
        "OpenFOAM 温度字段用 K，process.json 与报告用 °C",
    ]
    files = []
    if calculix.get("deck"):
        files.append(file_entry(calculix["deck"]["path"], "calculix-deck", "CalculiX 计算 deck"))
    if calculix.get("runScriptPath"):
        files.append(file_entry(calculix["runScriptPath"], "calculix-run-script", "CalculiX 运行脚本"))
    if calculix.get("logPath"):
        files.append(file_entry(calculix["logPath"], "calculix-log", "CalculiX 求解日志"))
    if calculix.get("datPath"):
        files.append(file_entry(calculix["datPath"], "calculix-dat", "CalculiX 结果 DAT"))
    if calculix.get("frdPath"):
        files.append(file_entry(calculix["frdPath"], "calculix-frd", "CalculiX 结果 FRD"))
    if openfoam.get("caseDir"):
        files.append(file_entry(openfoam["caseDir"], "openfoam-case", "OpenFOAM case 目录"))
    if openfoam.get("runScriptPath"):
        files.append(file_entry(openfoam["runScriptPath"], "openfoam-run-script", "OpenFOAM 运行脚本"))
    if openfoam.get("processPath"):
        files.append(file_entry(openfoam["processPath"], "openfoam-process", "OpenFOAM 工艺参数"))
    if openfoam.get("stl"):
        files.append(file_entry(openfoam["stl"].get("path"), "openfoam-stl", "产品 STL（snappyHexMesh 输入）"))
    if openfoam.get("readmePath"):
        files.append(file_entry(openfoam["readmePath"], "openfoam-readme", "OpenFOAM 说明"))
    files = [item for item in files if item]

    cae = {
        "schema": SCHEMA_CAE,
        "version": PROCESS_TEMPLATE_VERSION,
        "generatedAt": now_iso(),
        "name": name,
        "status": status,
        "requested": {
            "solver": requested,
            "run": bool(options["run"]),
            "meshSizeMm": options["meshSizeMm"],
            "temperatureDropK": options["temperatureDropK"],
            "gradientK": options["gradientK"],
            "timeoutSeconds": options["timeoutSeconds"],
            "overwrite": bool(options["overwrite"]),
        },
        "source": {
            "schemeDir": scheme_dir,
            "reportPath": context["reportPath"],
            "productStepPath": product_step,
            "productStepFound": bool(product_step),
            "productSizeMm": product_size,
            "meshSource": (mesh or {}).get("source") or "none",
        },
        "mesh": {
            "source": (mesh or {}).get("source") or "none",
            "sourcePath": (mesh or {}).get("sourcePath") or "",
            "nodeCount": (mesh or {}).get("nodeCount") or 0,
            "elementCount": (mesh or {}).get("elementCount") or 0,
            "elementType": (mesh or {}).get("elementType") or "C3D4",
            "meshSizeMm": (mesh or {}).get("meshSizeMm") or options["meshSizeMm"],
            "targetMaxNodes": TARGET_MAX_NODES,
            "bboxMm": (mesh or {}).get("bboxMm") or product_size,
            "volumeMm3": (mesh or {}).get("volumeMm3") or 0.0,
        },
        "material": {
            "id": material.get("id"),
            "materialId": material.get("id"),
            "name": material.get("name"),
            "youngMPa": round_number(material.get("youngMPa"), 2),
            "poisson": round_number(material.get("poisson"), 4),
            "alphaPerK": finite_number(material.get("alphaPerK")),
            "densityTPerMm3": finite_number(material.get("densityTPerMm3")),
            "densityGCm3": round_number(material.get("densityGCm3"), 3),
            "thermalConductivityWmK": round_number(material.get("thermalConductivityWmK"), 3),
            "specificHeatJkgK": round_number(material.get("specificHeatJkgK"), 1),
            "meltTempC": round_number(material.get("meltTempC"), 2),
            "moldTempC": round_number(material.get("moldTempC"), 2),
            "gradientK": thermal.get("gradientK"),
            "temperatureDropK": thermal.get("temperatureDropK"),
            "appliedDropK": thermal.get("appliedDropK"),
            "source": material.get("source"),
            "dataQuality": material.get("dataQuality"),
            "note": material.get("note"),
        },
        "thermal": thermal,
        "process": process,
        "calculix": calculix,
        "openfoam": openfoam,
        "temperatureRangeC": thermal.get("temperatureRangeC"),
        "materialId": material.get("id"),
        "summary": summary,
        "commands": commands,
        "assumptions": assumptions,
        "limits": list(CAE_LIMITS),
        "references": [
            "CalculiX 手册：C3D4 实体单元、SOLID SECTION、ELASTIC/EXPANSION/DENSITY、INITIAL CONDITIONS TYPE=TEMPERATURE、STATIC、TEMPERATURE、BOUNDARY",
            "OpenFOAM 7 与 openInjMoldSim（interFoam 派生）用户文档：controlDict、fvSchemes、fvSolution、blockMesh、snappyHexMesh",
            "插件 data/cae-materials.json 与 data/materials.json 材料参考表",
        ],
        "warnings": warnings,
        "files": files,
    }
    readme_path = os.path.join(out_dir, "README.md")
    write_text_file(readme_path, build_report_readme(cae))
    files.append(file_entry(readme_path, "cae-readme", "CAE 说明"))
    cae["files"] = [item for item in files if item]
    write_json_file(report_path, cae)
    cae["files"].append(file_entry(report_path, "cae-report", "CAE 结构化报告"))
    write_json_file(report_path, cae)
    return {"ok": True, "cae": cae, "files": cae["files"], "warnings": warnings, "error": None}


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
        print("用法：mold_cae.py --input request.json --output result.json", file=sys.stderr)
        return EXIT_ERROR
    payload = read_json_file(input_path)
    if payload is None:
        print("请求文件读取失败：" + input_path, file=sys.stderr)
        return EXIT_ERROR
    try:
        result = build_cae(payload)
        code = EXIT_OK
        notify("CAE：" + str(result.get("cae", {}).get("status")) + "，警告 " + str(len(result.get("warnings") or [])) + " 条")
    except DependencyError as exc:
        result = {"ok": False, "cae": None, "files": [], "warnings": [], "error": str(exc)[:400]}
        code = EXIT_DEPENDENCY
        notify("CAE 依赖缺失：" + str(exc)[:200])
    except CaeError as exc:
        result = {"ok": False, "cae": None, "files": [], "warnings": [], "error": str(exc)[:400]}
        code = EXIT_ERROR
        notify("CAE 失败：" + str(exc)[:200])
    except Exception as exc:
        result = {
            "ok": False,
            "cae": None,
            "files": [],
            "warnings": [],
            "error": "CAE 生成失败：" + str(exc)[:400],
            "trace": traceback.format_exc(limit=4),
        }
        code = EXIT_ERROR
        notify("CAE 异常：" + str(exc)[:200])
    if output_path:
        write_json_file(output_path, result)
    return code


if __name__ == "__main__":
    sys.exit(main())

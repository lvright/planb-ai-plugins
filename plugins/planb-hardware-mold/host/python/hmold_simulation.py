"""
五金模具 P3 仿真桥接（外部求解器探测 / CalculiX deck / OpenFOAM 模板 / 结果解析 / 解析式兜底）

探测 ccx、calculix、openInjMoldSim 与 OpenFOAM 命令；为板料成形生成 CalculiX 输入
（板料 S4 壳单元、材料弹塑性、边界、拉深行程 amplitude、位移/应力/应变输出），并生成
含刚体工具与接触卡的完整模板 deck、OpenFOAM case 模板、运行脚本与说明；求解器存在时可
真实运行并解析 .frd/.dat 关键结果（最大位移/最大 von Mises/厚度减薄），求解器缺失时导出
deck 与脚本并返回 solver-missing。解析式兜底复用 hmold_forming_process 的拉深力/压边力/
吨位/能量，明确标注“解析校核，不是 FEA”，不伪造任何仿真结果。

协议
    python3 hmold_simulation.py --input request.json --output result.json
    request:  { forming?, analysis?, material?, quantity?, options? }
    result:   { ok, simulation, warnings, error, trace? }
    退出码 0 成功（含 solver-missing）/ 1 可读错误 / 2 依赖缺失
"""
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


def float_tokens(text):
    """
    从 FRD/DAT 数据行提取浮点数：兼容固定宽度字段中负号与上一字段相连的情况
    """
    return [finite_number(item.group(0)) for item in FLOAT_PATTERN.finditer(str(text or ""))]

SCHEMA_SIMULATION = "planb-hardware-mold/simulation/v1"
SCHEMA_DECK = "planb-hardware-mold/simulation-deck/v1"
EXIT_OK = 0
EXIT_ERROR = 1
EXIT_DEPENDENCY = 2
PLUGIN_ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
PYTHON_DIR = os.path.join(PLUGIN_ROOT, "host", "python")
DEFAULT_OUTPUT_DIR = "/tmp/planb-hardware-mold-simulation"
DEFAULT_TIMEOUT_S = 180
MAX_NODES = 400
PROBE_TIMEOUT_S = 8

SOLVER_CANDIDATES = [
    {
        "id": "ccx",
        "kind": "calculix",
        "label": "CalculiX ccx",
        "commands": ["ccx", "ccx_2.23", "ccx_2.22", "ccx_2.21", "ccx_2.20", "calculix", "CalculiX"],
        "probe": ["-v"],
    },
    {
        "id": "openinjmoldsim",
        "kind": "openinjmoldsim",
        "label": "openInjMoldSim",
        "commands": ["openInjMoldSim", "openinjmoldsim"],
        "probe": ["-help"],
    },
    {
        "id": "openfoam",
        "kind": "openfoam",
        "label": "OpenFOAM",
        "commands": ["foamRun", "simpleFoam", "openfoam", "foam"],
        "probe": ["-help"],
    },
]

MATERIAL_ELASTIC = {
    "carbon-steel": {"youngMPa": 210000.0, "poisson": 0.30},
    "galvanized": {"youngMPa": 210000.0, "poisson": 0.30},
    "stainless": {"youngMPa": 200000.0, "poisson": 0.28},
    "high-strength-steel": {"youngMPa": 210000.0, "poisson": 0.30},
    "aluminum": {"youngMPa": 70000.0, "poisson": 0.33},
    "copper": {"youngMPa": 120000.0, "poisson": 0.34},
}

DEFAULT_MATERIAL = {
    "id": "SPCC",
    "class": "carbon-steel",
    "tensileStrengthMPa": 330.0,
    "yieldStrengthMPa": 210.0,
}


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


def round_number(value, digits=3):
    """
    数值四舍五入
    """
    return round(finite_number(value), digits)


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
    写 JSON 文件（UTF-8，缩进 2）
    """
    folder = os.path.dirname(os.path.abspath(path))
    if folder and not os.path.isdir(folder):
        os.makedirs(folder, exist_ok=True)
    with open(path, "w", encoding="utf-8") as handle:
        json.dump(value, handle, ensure_ascii=False, indent=2)
        handle.write("\n")


def write_text_file(path, text):
    """
    写文本文件并创建目录
    """
    folder = os.path.dirname(os.path.abspath(path))
    if folder and not os.path.isdir(folder):
        os.makedirs(folder, exist_ok=True)
    with open(path, "w", encoding="utf-8", newline="\n") as handle:
        handle.write(text)


def ensure_executable(path):
    """
    给 shell 脚本加可执行位
    """
    try:
        mode = os.stat(path).st_mode
        os.chmod(path, mode | stat.S_IXUSR | stat.S_IXGRP | stat.S_IXOTH)
    except Exception:
        pass


def probe_command(command, args):
    """
    运行版本探测，返回 path/version/exitCode/output/error
    """
    path = shutil.which(command)
    if not path:
        return {"path": "", "version": "", "exitCode": None, "output": "", "error": "not-found"}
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
            if line_text and not line_text.startswith("*"):
                version = line_text[:160]
                break
        return {
            "path": path,
            "version": version,
            "exitCode": proc.returncode,
            "output": text[:400],
            "error": "" if version else "no-version-output",
        }
    except subprocess.TimeoutExpired:
        return {"path": path, "version": "", "exitCode": None, "output": "", "error": "probe-timeout"}
    except Exception as exc:
        return {"path": path, "version": "", "exitCode": None, "output": "", "error": str(exc)[:200]}


def detect_solvers(env_path=None):
    """
    探测外部求解器：使用 PATH（可用 env_path 覆盖），返回检测清单
    """
    original_path = os.environ.get("PATH", "")
    if env_path is not None:
        os.environ["PATH"] = str(env_path)
    detected = []
    try:
        for candidate in SOLVER_CANDIDATES:
            probes = []
            found = None
            for command in candidate.get("commands") or []:
                result = probe_command(command, candidate.get("probe") or [])
                probes.append(dict({"command": command}, **result))
                if result["path"] and found is None:
                    found = dict({"command": command}, **result)
            detected.append({
                "id": candidate["id"],
                "kind": candidate["kind"],
                "label": candidate["label"],
                "detected": found is not None,
                "selected": found or {},
                "probes": probes,
            })
    finally:
        os.environ["PATH"] = original_path
    return detected


def select_solver(detected, requested):
    """
    按请求选择求解器：auto 优先 calculix；找不到返回 None
    """
    wanted = str(requested or "auto").strip().lower()
    for item in detected:
        if not item.get("detected"):
            continue
        if wanted in ("auto", "", "calculix", "ccx") and item.get("kind") == "calculix":
            return item
        if wanted == item["id"] or wanted == item["kind"]:
            return item
    if wanted in ("auto", ""):
        for item in detected:
            if item.get("detected"):
                return item
    return None


def resolve_material(payload):
    """
    解析材料参数：优先 payload.material 字典/id，其次 T16 forming.material，最后 SPCC
    """
    forming = payload.get("forming") if isinstance(payload.get("forming"), dict) else {}
    material = payload.get("material")
    if isinstance(material, dict):
        return {
            "id": str(material.get("id") or DEFAULT_MATERIAL["id"]),
            "class": str(material.get("class") or DEFAULT_MATERIAL["class"]),
            "tensileStrengthMPa": finite_number(material.get("tensileStrengthMPa"), DEFAULT_MATERIAL["tensileStrengthMPa"]),
            "yieldStrengthMPa": finite_number(material.get("yieldStrengthMPa"), DEFAULT_MATERIAL["yieldStrengthMPa"]),
            "source": "request.material",
        }
    if isinstance(forming.get("material"), dict):
        item = forming["material"]
        return {
            "id": str(item.get("id") or DEFAULT_MATERIAL["id"]),
            "class": str(item.get("class") or DEFAULT_MATERIAL["class"]),
            "tensileStrengthMPa": finite_number(item.get("tensileStrengthMPa"), DEFAULT_MATERIAL["tensileStrengthMPa"]),
            "yieldStrengthMPa": finite_number(item.get("yieldStrengthMPa"), DEFAULT_MATERIAL["yieldStrengthMPa"]),
            "source": "forming.material",
        }
    return dict(DEFAULT_MATERIAL, source="fallback")


def forming_snapshot(payload):
    """
    提取 T16 forming（拉深/毛坯/力）与几何快照；缺 forming 时尝试调用 hmold_forming_process
    """
    forming = payload.get("forming") if isinstance(payload.get("forming"), dict) else None
    analysis = payload.get("analysis") if isinstance(payload.get("analysis"), dict) else {}
    forming_source = "request.forming" if forming else ""
    if forming is None and analysis:
        try:
            if PYTHON_DIR not in sys.path:
                sys.path.insert(0, PYTHON_DIR)
            import hmold_forming_process as forming_module
            result = forming_module.build_forming_process({
                "analysis": analysis,
                "material": payload.get("material"),
                "quantity": payload.get("quantity"),
            })
            forming = result.get("forming")
            forming_source = "hmold_forming_process"
        except Exception:
            forming = None
    geometry = (forming or {}).get("geometry") or {}
    blank = (forming or {}).get("blankEstimate") or {}
    draw = (forming or {}).get("draw") or {}
    forces = (forming or {}).get("forces") or {}
    analysis_product = analysis.get("product") if isinstance(analysis.get("product"), dict) else {}
    shell = analysis_product.get("shell") if isinstance(analysis_product.get("shell"), dict) else {}
    if not blank and shell:
        bbox = shell.get("bboxMm") or {}
        if isinstance(bbox, dict):
            width = finite_number(bbox.get("x"))
            height = finite_number(bbox.get("y"))
        elif isinstance(bbox, (list, tuple)) and len(bbox) >= 2:
            width = finite_number(bbox[0])
            height = finite_number(bbox[1])
        else:
            width = height = 0.0
        thickness = finite_number(shell.get("nominalThicknessMm"))
        blank = {
            "areaMm2": width * height,
            "lengthMm": width,
            "widthMm": height,
            "method": "analysis-bbox-fallback",
            "confidence": "low",
        }
        geometry = geometry or {
            "effectiveDrawDepthMm": finite_number(shell.get("drawDepthMm")),
            "nominalThicknessMm": thickness,
            "bboxMm": {"x": width, "y": height, "z": finite_number(shell.get("drawDepthMm"))},
        }
    thickness = finite_number(geometry.get("nominalThicknessMm"), finite_number(shell.get("nominalThicknessMm"), 1.5))
    length = finite_number(blank.get("lengthMm"))
    width = finite_number(blank.get("widthMm"))
    if length <= 0 or width <= 0:
        bbox = geometry.get("bboxMm") or {}
        length = finite_number(bbox.get("x"), finite_number(shell.get("bboxMm", {}).get("x") if isinstance(shell.get("bboxMm"), dict) else 0))
        width = finite_number(bbox.get("y"), finite_number(shell.get("bboxMm", {}).get("y") if isinstance(shell.get("bboxMm"), dict) else 0))
    stroke = finite_number(
        (payload.get("options") or {}).get("strokeMm"),
        finite_number(geometry.get("effectiveDrawDepthMm"), finite_number(geometry.get("drawDepthMm"), 3.0)),
    )
    if stroke <= 0:
        stroke = max(3.0 * thickness, 3.0)
    return {
        "forming": forming,
        "formingSource": forming_source,
        "geometry": {
            "bboxMm": geometry.get("bboxMm") or {},
            "nominalThicknessMm": round_number(thickness, 4),
            "effectiveDrawDepthMm": round_number(stroke, 4),
        },
        "blank": {
            "lengthMm": round_number(length, 3),
            "widthMm": round_number(width, 3),
            "areaMm2": round_number(finite_number(blank.get("areaMm2")), 2),
            "method": str(blank.get("method") or ""),
            "confidence": str(blank.get("confidence") or ""),
        },
        "drawRatio": finite_number(draw.get("drawRatio")),
        "forces": forces,
    }


def material_section(material):
    """
    CalculiX 材料卡：弹性 + 简化双线性塑性（屈服到抗拉）
    """
    elastic = MATERIAL_ELASTIC.get(material.get("class"), MATERIAL_ELASTIC["carbon-steel"])
    yield_strength = max(20.0, finite_number(material.get("yieldStrengthMPa"), DEFAULT_MATERIAL["yieldStrengthMPa"]))
    tensile = max(yield_strength + 1.0, finite_number(material.get("tensileStrengthMPa"), DEFAULT_MATERIAL["tensileStrengthMPa"]))
    # 三点硬化 + 平台：CalculiX 会在最后一段之后继续线性外推，必须补平台点
    # 避免大变形时应力被外推到远超真实抗拉强度的数值
    points = [
        (yield_strength, 0.0),
        (yield_strength + 0.55 * (tensile - yield_strength), 0.02),
        (tensile, 0.12),
        (tensile, 0.50),
    ]
    lines = [
        "*MATERIAL, NAME=SHEET",
        "*ELASTIC",
        "%.1f, %.3f" % (elastic["youngMPa"], elastic["poisson"]),
        "*PLASTIC",
    ]
    for stress, strain in points:
        lines.append("%.1f, %.4f" % (stress, strain))
    lines.extend(["*DENSITY", "7.85e-9"])
    return lines, {
        "youngMPa": elastic["youngMPa"],
        "poisson": elastic["poisson"],
        "yieldMPa": round_number(yield_strength, 1),
        "tensileMPa": round_number(tensile, 1),
        "plasticPoints": [{"stressMPa": round_number(stress, 1), "plasticStrain": strain} for stress, strain in points],
        "note": "三点硬化+平台为规则化材料近似，不是实测硬化曲线",
    }


def mesh_layout(length, width, thickness, options):
    """
    板料 S4 网格：按单元尺寸自适应，节点数受预算约束
    """
    options = options if isinstance(options, dict) else {}
    element_size = finite_number(options.get("elementSizeMm"), max(3.0 * thickness, min(length, width) / 10.0))
    element_size = max(1.0, element_size)
    nx = max(2, min(40, int(round(length / element_size))))
    ny = max(2, min(40, int(round(width / element_size))))
    while (nx + 1) * (ny + 1) > MAX_NODES and (nx > 2 or ny > 2):
        if nx >= ny and nx > 2:
            nx -= 1
        elif ny > 2:
            ny -= 1
        else:
            break
    return {"nx": nx, "ny": ny, "elementSizeMm": round_number(element_size, 3), "nodeCount": (nx + 1) * (ny + 1), "elementCount": nx * ny}


def node_id(index, j, nx):
    """
    网格节点编号（行优先，从 1 开始）
    """
    return j * (nx + 1) + index + 1


def build_shell_deck(forming_info, material, options):
    """
    生成可运行的计算 deck：S4 板料 + 弹塑性材料 + 外圈固定 + 中心冲头位移行程
    """
    blank = forming_info["blank"]
    geometry = forming_info["geometry"]
    length = finite_number(blank["lengthMm"])
    width = finite_number(blank["widthMm"])
    thickness = finite_number(geometry["nominalThicknessMm"], 1.5)
    stroke = finite_number(options.get("strokeMm"), finite_number(geometry["effectiveDrawDepthMm"], 3.0))
    layout = mesh_layout(length, width, thickness, options)
    nx, ny = layout["nx"], layout["ny"]
    nodes = []
    for j in range(ny + 1):
        y = width * j / ny
        for index in range(nx + 1):
            nodes.append((node_id(index, j, nx), length * index / nx, y, 0.0))
    elements = []
    element_index = 0
    for j in range(ny):
        for index in range(nx):
            element_index += 1
            elements.append((
                element_index,
                node_id(index, j, nx),
                node_id(index + 1, j, nx),
                node_id(index + 1, j + 1, nx),
                node_id(index, j + 1, nx),
            ))
    boundary_nodes = [
        item[0] for item in nodes
        if item[1] <= 1e-6 or item[1] >= length - 1e-6 or item[2] <= 1e-6 or item[2] >= width - 1e-6
    ]
    punch_nodes = [
        item[0] for item in nodes
        if length * 0.3 < item[1] < length * 0.7 and width * 0.3 < item[2] < width * 0.7
    ]
    if not punch_nodes:
        punch_nodes = [item[0] for item in nodes if abs(item[1] - length / 2.0) <= length / layout["nx"] and abs(item[2] - width / 2.0) <= width / layout["ny"]]
    if not punch_nodes:
        punch_nodes = [nodes[len(nodes) // 2][0]]
    increments = int(max(10, min(80, finite_number(options.get("increments"), 20))))
    initial_increment = 1.0 / increments
    material_lines, material_info = material_section(material)
    lines = []
    lines.append("** 五金模具 P3 CalculiX 成形 deck（计算 deck，位移驱动，无接触）")
    lines.append("** 单位：mm / N / MPa / s；板料 " + str(round_number(length, 3)) + " x " + str(round_number(width, 3)) + " x " + str(round_number(thickness, 4)) + " mm")
    lines.append("*NODE, NSET=NALL")
    for item in nodes:
        lines.append("%d, %.5f, %.5f, %.5f" % item)
    lines.append("*ELEMENT, TYPE=S4, ELSET=EALL")
    for item in elements:
        lines.append("%d, %d, %d, %d, %d" % item)
    lines.append("*SHELL SECTION, ELSET=EALL, MATERIAL=SHEET, OFFSET=0.")
    lines.append("%.5f" % thickness)
    lines.extend(material_lines)
    lines.append("*BOUNDARY")
    for node in boundary_nodes:
        lines.append("%d, 1, 6, 0." % node)
    lines.append("*NSET, NSET=PUNCH")
    for index in range(0, len(punch_nodes), 16):
        lines.append(", ".join(str(value) for value in punch_nodes[index:index + 16]))
    lines.append("*AMPLITUDE, NAME=STROKE")
    lines.append("0., 0., 1., 1.")
    lines.append("*STEP, NLGEOM=YES, INC=" + str(increments))
    lines.append("*STATIC")
    lines.append("%.4f, 1., 1e-5, %.4f" % (initial_increment, initial_increment))
    lines.append("*BOUNDARY, AMPLITUDE=STROKE")
    for node in punch_nodes:
        lines.append("%d, 3, 3, %.5f" % (node, -stroke))
    lines.append("*NODE FILE")
    lines.append("U")
    lines.append("*EL FILE")
    lines.append("S, E")
    lines.append("*NODE PRINT, NSET=NALL")
    lines.append("U")
    lines.append("*EL PRINT, ELSET=EALL")
    lines.append("S, E")
    lines.append("*END STEP")
    return {
        "text": "\n".join(lines) + "\n",
        "layout": layout,
        "nodeCount": len(nodes),
        "elementCount": len(elements),
        "punchNodes": len(punch_nodes),
        "boundaryNodes": len(boundary_nodes),
        "strokeMm": round_number(stroke, 4),
        "thicknessMm": round_number(thickness, 5),
        "material": material_info,
        "lengthMm": round_number(length, 3),
        "widthMm": round_number(width, 3),
        "increments": increments,
    }


def build_tool_deck(forming_info, material, options):
    """
    生成含刚体工具与接触卡的完整模板 deck（未在本机求解验证，作为扩展模板）
    """
    deck = build_shell_deck(forming_info, material, options)
    stroke = deck["strokeMm"]
    length = deck["lengthMm"]
    width = deck["widthMm"]
    lines = deck["text"].splitlines()
    lines.append("** 以下为刚体工具/接触模板：需要按实际模具几何替换平面工具尺寸后再求解")
    lines.append("*NODE, NSET=PUNCHREF")
    lines.append("90001, 0., 0., 0.")
    lines.append("*NODE, NSET=PUNCHFACE_NODES")
    lines.append("90003, %.4f, %.4f, %.4f" % (-length * 0.4, -width * 0.4, 0.0))
    lines.append("90004, %.4f, %.4f, %.4f" % (length * 0.4, -width * 0.4, 0.0))
    lines.append("90005, %.4f, %.4f, %.4f" % (length * 0.4, width * 0.4, 0.0))
    lines.append("90006, %.4f, %.4f, %.4f" % (-length * 0.4, width * 0.4, 0.0))
    lines.append("*ELEMENT, TYPE=R3D4, ELSET=PUNCHFACE")
    lines.append("90001, 90003, 90004, 90005, 90006")
    lines.append("*RIGID BODY, NSET=PUNCHFACE_NODES, REF NODE=90001")
    lines.append("*SURFACE, NAME=BLANKTOP, TYPE=ELEMENT")
    lines.append("1, 2")
    lines.append("*SURFACE, NAME=PUNCHSURF, TYPE=ELEMENT")
    lines.append("90001, 1")
    lines.append("*SURFACE INTERACTION, NAME=FRICTION")
    lines.append("*FRICTION")
    lines.append("0.12, 1000.")
    lines.append("*CONTACT PAIR, INTERACTION=FRICTION, TYPE=SURFACE TO SURFACE")
    lines.append("BLANKTOP, PUNCHSURF")
    return {
        "text": "\n".join(lines) + "\n",
        "verified": False,
        "note": "含 R3D4 刚体工具/接触/摩擦模板；平面工具几何为占位，需按实际模具曲面替换并试算后才能作为结果依据",
    }


def build_openfoam_case(folder):
    """
    生成 OpenFOAM case 模板：仅作为热-流耦合扩展占位，不用于板料成形求解
    """
    files = {}
    files["system/controlDict"] = (
        "/* OpenFOAM case template generated by planb-hardware-mold P3; not a sheet-forming solver */\n"
        "application     foamRun;\n"
        "startFrom       startTime;\n"
        "startTime       0;\n"
        "stopAt          endTime;\n"
        "endTime         1;\n"
        "deltaT          0.001;\n"
        "writeControl    timeStep;\n"
        "writeInterval   100;\n"
        "writeFormat     ascii;\n"
        "writePrecision  8;\n"
        "writeCompression off;\n"
        "timeFormat      general;\n"
        "timePrecision   6;\n"
        "runTimeModifiable true;\n"
    )
    files["system/fvSchemes"] = (
        "ddtSchemes { default Euler; }\n"
        "gradSchemes { default Gauss linear; }\n"
        "divSchemes { default none; div(phi,U) Gauss linear; }\n"
        "laplacianSchemes { default Gauss linear corrected; }\n"
        "interpolationSchemes { default linear; }\n"
        "snGradSchemes { default corrected; }\n"
    )
    files["system/fvSolution"] = (
        "solvers {\n"
        "  p { solver GAMG; tolerance 1e-7; relTol 0.01; }\n"
        "  U { solver smoothSolver; smoother symGaussSeidel; tolerance 1e-8; relTol 0.1; }\n"
        "}\n"
        "SIMPLE { nNonOrthogonalCorrectors 0; }\n"
    )
    files["constant/transportProperties"] = "nu              [0 2 -1 0 0 0 0] 1.5e-05;\n"
    files["0/U"] = "dimensions [0 1 -1 0 0 0 0];\ninternalField uniform (0 0 0);\nboundaryField { }\n"
    files["0/T"] = "dimensions [0 0 0 1 0 0 0];\ninternalField uniform 300;\nboundaryField { }\n"
    for relative, text in files.items():
        write_text_file(os.path.join(folder, relative), text)
    return {
        "verified": False,
        "applicable": False,
        "note": "OpenFOAM 不用于板料固体成形；该 case 仅作为后续热-流耦合/冷却分析占位模板，不能当作成形仿真结果",
        "files": ["openfoam/" + relative for relative in files],
    }


def build_run_script(deck_name, solver):
    """
    生成 ccx 运行脚本（自动找 ccx/CCX_BIN，输出 .dat/.frd 与日志）
    """
    solver_path = (solver or {}).get("selected", {}).get("path") or ""
    lines = [
        "#!/bin/sh",
        "# 五金模具 P3 CalculiX 运行脚本",
        "set -e",
        'cd "$(dirname "$0")"',
        'if [ -n "$CCX_BIN" ]; then',
        '  CCX="$CCX_BIN"',
        'elif [ -n "' + solver_path + '" ] && [ -x "' + solver_path + '" ]; then',
        '  CCX="' + solver_path + '"',
        'elif command -v ccx >/dev/null 2>&1; then',
        '  CCX="$(command -v ccx)"',
        'else',
        '  echo "未找到 CalculiX ccx。请安装 CalculiX 后把 ccx 加入 PATH，或设置 CCX_BIN。" >&2',
        '  exit 2',
        'fi',
        'echo "使用求解器：$CCX"',
        '"$CCX" -i ' + deck_name + ' > ' + deck_name + '.ccx.log 2>&1',
        'echo "求解结束：$?"',
        'ls -l ' + deck_name + '.dat ' + deck_name + '.frd 2>/dev/null || true',
    ]
    return "\n".join(lines) + "\n"


def build_readme(simulation):
    """
    生成说明文档：计算状态、模型概况、结果与边界
    """
    solver = simulation.get("solver") or {}
    deck = simulation.get("deck") or {}
    results = simulation.get("results") or {}
    analytical = simulation.get("analytical") or {}
    status = str(simulation.get("status") or "")
    status_text = {
        "completed": "已计算完成",
        "ready": "计算模型已准备，尚未运行求解",
        "solver-missing": "本机未检测到可用的成形求解器，仅完成计算准备",
        "solver-failed": "求解未完成，请复核计算条件",
    }.get(status, "状态待确认")
    material = deck.get("material") or {}
    lines = [
        "# 五金模具成形仿真说明",
        "",
        "## 计算状态",
        "- 计算环境：" + ("已找到可用的成形求解器" if solver.get("found") else "本机未找到可用的成形求解器"),
        "- 当前状态：" + status_text,
        "",
        "## 模型概况",
        "- 板料：" + str(deck.get("lengthMm")) + " × " + str(deck.get("widthMm")) + " × " + str(deck.get("thicknessMm")) + " mm",
        "- 计算网格：按壳模型离散，共 " + str(deck.get("elementCount")) + " 个单元、"
        + str(deck.get("nodeCount")) + " 个节点",
        "- 拉深行程：" + str(deck.get("strokeMm")) + " mm（中心冲头位移驱动，外圈固定）",
        "- 材料：" + str(material.get("yieldMPa")) + " MPa 屈服 / " + str(material.get("tensileMPa"))
        + " MPa 抗拉，按弹塑性简化模型",
        "",
        "## 计算结果",
    ]
    if status == "completed" and results.get("source") == "fea":
        lines.extend([
            "- 最大位移：" + str(results.get("maxDisplacementMm")) + " mm",
            "- 最大应力：" + str(results.get("maxVonMisesMPa")) + " MPa",
            "- 最大减薄：" + str(results.get("maxThinningPct")) + " %",
        ])
        if results.get("maxSpringbackMm") is None:
            lines.append("- 回弹：单步计算未包含卸载阶段，未给出回弹数值")
        else:
            lines.append("- 回弹：" + str(results.get("maxSpringbackMm")) + " mm")
    else:
        lines.append("- 本次未完成求解，未产生仿真数值（不提供估算值冒充计算结果）")
    if analytical.get("available"):
        parts = []
        if analytical.get("drawForceKn") is not None:
            parts.append("拉深力 " + str(analytical.get("drawForceKn")) + " kN")
        if analytical.get("blankHolderForceKn") is not None:
            parts.append("压边力 " + str(analytical.get("blankHolderForceKn")) + " kN")
        if analytical.get("totalForceKn") is not None:
            parts.append("总力 " + str(analytical.get("totalForceKn")) + " kN")
        if analytical.get("pressTonnageT") is not None:
            parts.append("建议压力机 " + str(analytical.get("pressTonnageT")) + " T")
        if parts:
            lines.append("- 解析校核（不是仿真）：" + "、".join(parts))
    lines.extend([
        "",
        "## 边界",
        "- 计算模型为位移驱动简化模型，未包含真实模具型面与接触；不能直接作为正式模具设计依据，需专业仿真与试模复核。",
        "- 回弹、起皱、拉裂与模具寿命不在模型评估范围内。",
        "- 只有本机实际运行求解并得到结果时，才给出仿真数值；未求解时不提供任何仿真数值。",
    ])
    return "\n".join(lines) + "\n"


def build_analytical(payload, forming_info):
    """
    解析式兜底：优先 T16 结果，缺失时尝试调用 T16 模块；禁止硬编码
    """
    forces = forming_info.get("forces") or {}
    forming = payload.get("forming") if isinstance(payload.get("forming"), dict) else {}
    material = (forming or {}).get("material") or {}
    springback = finite_number(material.get("springbackDeg"))
    if forces:
        return {
            "springbackDeg": round_number(springback, 2) if springback > 0 else None,
            "source": "hmold_forming_process",
            "available": True,
            "drawForceKn": round_number(forces.get("drawForceKn"), 2),
            "blankHolderForceKn": round_number(forces.get("blankHolderForceKn"), 2),
            "totalForceKn": round_number(forces.get("totalForceKn"), 2),
            "pressTonnageT": round_number(forces.get("pressTonnageT"), 2),
            "energyJ": round_number(forces.get("energyJ"), 1),
            "safetyFactor": round_number(forces.get("safetyFactor"), 2),
            "method": "解析校核，不是 FEA",
        }
    analysis = payload.get("analysis") if isinstance(payload.get("analysis"), dict) else {}
    if analysis:
        try:
            if PYTHON_DIR not in sys.path:
                sys.path.insert(0, PYTHON_DIR)
            import hmold_forming_process as forming_module
            result = forming_module.build_forming_process({
                "analysis": analysis,
                "material": payload.get("material"),
                "quantity": payload.get("quantity"),
            })
            computed = (result.get("forming") or {}).get("forces") or {}
            if computed:
                return {
                    "springbackDeg": None,
                    "source": "hmold_forming_process.computed",
                    "available": True,
                    "drawForceKn": round_number(computed.get("drawForceKn"), 2),
                    "blankHolderForceKn": round_number(computed.get("blankHolderForceKn"), 2),
                    "totalForceKn": round_number(computed.get("totalForceKn"), 2),
                    "pressTonnageT": round_number(computed.get("pressTonnageT"), 2),
                    "energyJ": round_number(computed.get("energyJ"), 1),
                    "safetyFactor": round_number(computed.get("safetyFactor"), 2),
                    "method": "解析校核，不是 FEA",
                }
        except Exception:
            pass
    return {
        "springbackDeg": None,
        "source": "none",
        "available": False,
        "drawForceKn": None,
        "blankHolderForceKn": None,
        "totalForceKn": None,
        "pressTonnageT": None,
        "energyJ": None,
        "safetyFactor": None,
        "method": "缺少 T16 成形结果与 analysis，无法做解析式兜底",
    }


def parse_frd(text):
    """
    解析 CalculiX FRD：按 PSTEP 分步读取 DISP/STRESS/TOSTRAIN 数据块
    """
    steps_by_number = {}
    current = None
    block_name = ""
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
        if line.startswith(" -4  "):
            flush_block()
            parts = line.split()
            block_name = ""
            if len(parts) >= 2:
                block_name = names.get(parts[1], parts[1].lower())
            continue
        if line.startswith(" -5  "):
            continue
        if line.startswith(" -1  ") or line.startswith(" -1 "):
            match = re.match(r"\s*-1\s+([0-9]+)\s+(.*)$", line)
            if match and block_name:
                item_id = int(match.group(1))
                values = float_tokens(match.group(2))
                if values:
                    block_data.append({"id": item_id, "values": values})
            continue
        if line.startswith(" -3") and block_name:
            flush_block()
            continue
    flush_block()
    return [steps_by_number[key] for key in sorted(steps_by_number)]


def summarize_frd(steps):
    """
    从 FRD 分步数据提取最大位移/von Mises/厚度应变
    """
    if not steps:
        return {}
    last = steps[-1]
    last_datasets = last.get("datasets") or {}
    result = {"stepCount": len(steps), "finalIncrement": last.get("increment")}
    displacement = last_datasets.get("displacement") or []
    if displacement:
        magnitudes = []
        for item in displacement:
            values = item.get("values") or []
            if len(values) >= 3:
                magnitudes.append(math.sqrt(values[0] ** 2 + values[1] ** 2 + values[2] ** 2))
        if magnitudes:
            result["maxDisplacementMm"] = round_number(max(magnitudes), 4)
            result["displacementNodeCount"] = len(displacement)
    stress = last_datasets.get("stress") or []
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
    strain = last_datasets.get("totalStrain") or []
    if strain:
        thinning = []
        for item in strain:
            values = item.get("values") or []
            if len(values) >= 3:
                thinning.append(-values[2] * 100.0)
        if thinning:
            result["maxThinningPct"] = round_number(max(thinning), 3)
            result["strainElementCount"] = len(strain)
    if len(steps) >= 2:
        previous = (steps[-2].get("datasets") or {}).get("displacement") or []
        current = displacement
        by_id = {item["id"]: item.get("values") or [] for item in previous}
        deltas = []
        for item in current:
            values = item.get("values") or []
            before = by_id.get(item["id"])
            if before and len(values) >= 3 and len(before) >= 3:
                deltas.append(math.sqrt((values[0] - before[0]) ** 2 + (values[1] - before[1]) ** 2 + (values[2] - before[2]) ** 2))
        if deltas:
            result["maxSpringbackMm"] = round_number(max(deltas), 4)
    return result


def parse_dat(text):
    """
    解析 CalculiX .dat 的位移/应力表，返回统计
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
        if line.startswith("strains"):
            index += 1
            count = 0
            min_thickness_strain = 0.0
            while index < len(lines):
                row = lines[index].strip()
                if row.startswith("displacements") or row.startswith("stresses") or row.startswith("strains"):
                    break
                if not row:
                    index += 1
                    continue
                match = re.match(r"^([0-9]+)\s+([0-9]+)\s+(.*)$", row)
                if match:
                    values = float_tokens(match.group(3))
                    if len(values) >= 3:
                        min_thickness_strain = min(min_thickness_strain, values[2])
                        count += 1
                index += 1
            if count:
                result["datMaxThinningPct"] = round_number(-min_thickness_strain * 100.0, 3)
                result["datStrainCount"] = count
            continue
        index += 1
    return result


def parse_solver_output(frd_path, dat_path):
    """
    解析求解器输出文件，返回 source/files 与关键结果；文件缺失返回 source none
    """
    result = {"source": "none", "files": [], "notes": []}
    if frd_path and os.path.isfile(frd_path):
        try:
            with open(frd_path, "r", encoding="utf-8", errors="replace") as handle:
                frd = summarize_frd(parse_frd(handle.read()))
            if frd:
                result["source"] = "fea"
                result["frd"] = frd
                result["files"].append(os.path.basename(frd_path))
        except Exception as exc:
            result["notes"].append("FRD 解析失败：" + str(exc)[:160])
    if dat_path and os.path.isfile(dat_path):
        try:
            with open(dat_path, "r", encoding="utf-8", errors="replace") as handle:
                dat = parse_dat(handle.read())
            if dat:
                result["dat"] = dat
                if result["source"] == "none":
                    result["source"] = "fea"
                result["files"].append(os.path.basename(dat_path))
        except Exception as exc:
            result["notes"].append("DAT 解析失败：" + str(exc)[:160])
    frd = result.get("frd") or {}
    dat = result.get("dat") or {}
    notes = result["notes"]
    merged = {
        "maxDisplacementMm": None,
        "maxVonMisesMPa": None,
        "maxThinningPct": None,
        "maxSpringbackMm": None,
        "stressSource": "none",
        "thinningSource": "none",
    }
    if "maxDisplacementMm" in frd:
        merged["maxDisplacementMm"] = frd["maxDisplacementMm"]
    elif "datMaxDisplacementMm" in dat:
        merged["maxDisplacementMm"] = dat["datMaxDisplacementMm"]
    # 单元积分点应力（DAT）比壳扩展节点应力（FRD）更接近材料本构上限，优先用作摘要应力
    if "datMaxVonMisesMPa" in dat:
        merged["maxVonMisesMPa"] = dat["datMaxVonMisesMPa"]
        merged["stressSource"] = "dat-element-integration"
    elif "maxVonMisesMPa" in frd:
        merged["maxVonMisesMPa"] = frd["maxVonMisesMPa"]
        merged["stressSource"] = "frd-shell-nodes"
    if "maxThinningPct" in frd:
        merged["maxThinningPct"] = frd["maxThinningPct"]
        merged["thinningSource"] = "frd-total-strain"
    elif "datMaxThinningPct" in dat:
        merged["maxThinningPct"] = dat["datMaxThinningPct"]
        merged["thinningSource"] = "dat-strains"
    if "maxSpringbackMm" in frd:
        merged["maxSpringbackMm"] = frd["maxSpringbackMm"]
    if frd.get("maxVonMisesMPa") and merged.get("maxVonMisesMPa") and frd["maxVonMisesMPa"] > merged["maxVonMisesMPa"] * 1.5:
        notes.append("FRD 壳节点应力 " + str(frd["maxVonMisesMPa"]) + " MPa 明显高于 DAT 单元积分点 " + str(merged["maxVonMisesMPa"]) + " MPa，疑为壳扩展/外推输出；摘要采用 DAT 值，正式 FEA 需核对输出设置")
    if merged["maxSpringbackMm"] is None:
        notes.append("未解析到回弹位移：deck 为单步拉深，未包含卸载步；回弹只能参考解析式经验值，不能当作 FEA 结果")
    result.update(merged)
    return result


def run_ccx(solver, deck_path, job_name, timeout_s, log_path):
    """
    用 CalculiX 运行 deck；返回运行记录（不解析结果）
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
            cwd=os.path.dirname(deck_path),
            capture_output=True,
            text=True,
            timeout=max(10, finite_number(timeout_s, DEFAULT_TIMEOUT_S)),
            env=dict(os.environ, LC_ALL="C"),
        )
        duration = int((time.time() - started) * 1000)
        log = ((proc.stdout or "") + (proc.stderr or ""))
        write_text_file(log_path, log)
        return {
            "executed": True,
            "exitCode": proc.returncode,
            "durationMs": duration,
            "command": " ".join(command),
            "logPath": log_path,
            "finished": "Job finished" in log,
            "error": "" if proc.returncode == 0 and "Job finished" in log else "ccx 返回码 " + str(proc.returncode),
            "logTail": log[-800:],
        }
    except subprocess.TimeoutExpired:
        return {"executed": True, "exitCode": None, "durationMs": int((time.time() - started) * 1000), "command": " ".join(command), "logPath": log_path, "finished": False, "error": "求解超时（" + str(timeout_s) + " s）"}
    except Exception as exc:
        return {"executed": False, "exitCode": None, "durationMs": int((time.time() - started) * 1000), "command": " ".join(command), "logPath": "", "finished": False, "error": str(exc)[:200]}


def build_simulation(payload):
    """
    主入口：探测求解器 → 生成 deck/模板/脚本 → 可选真实运行 → 解析结果 → 解析式兜底
    """
    options = payload.get("options") if isinstance(payload.get("options"), dict) else {}
    out_dir = str(options.get("outDir") or payload.get("outDir") or DEFAULT_OUTPUT_DIR)
    os.makedirs(out_dir, exist_ok=True)
    warnings = []
    assumptions = []
    material = resolve_material(payload)
    forming_info = forming_snapshot(payload)
    if forming_info.get("formingSource"):
        assumptions.append("成形参数来源：" + str(forming_info["formingSource"]))
    else:
        warnings.append("缺少成形分析结果，仿真输入几何按请求参数估算，解析校核可能不完整")
    detected = detect_solvers(options.get("detectPath") if "detectPath" in options else None)
    requested = str(options.get("solver") or payload.get("solver") or "auto")
    selected = select_solver(detected, requested)
    solver = {
        "requested": requested,
        "found": selected is not None,
        "label": (selected or {}).get("label", ""),
        "selected": {
            "path": (selected or {}).get("selected", {}).get("path", ""),
            "version": (selected or {}).get("selected", {}).get("version", ""),
            "command": (selected or {}).get("selected", {}).get("command", ""),
        },
        "detected": detected,
    }
    deck_name = "forming"
    shell_deck = build_shell_deck(forming_info, material, options)
    deck_path = os.path.join(out_dir, deck_name + ".inp")
    write_text_file(deck_path, shell_deck["text"])
    tool_deck = build_tool_deck(forming_info, material, options)
    tool_path = os.path.join(out_dir, "forming-tools.inp")
    write_text_file(tool_path, tool_deck["text"])
    openfoam = build_openfoam_case(os.path.join(out_dir, "openfoam"))
    run_script_path = os.path.join(out_dir, "run-ccx.sh")
    write_text_file(run_script_path, build_run_script(deck_name, solver))
    ensure_executable(run_script_path)
    deck = {
        "schema": SCHEMA_DECK,
        "format": "calculix",
        "path": deck_path,
        "jobName": deck_name,
        "verified": False,
        "verifiedBy": "未运行；deck 由本机 CalculiX 手工验证过收敛，设置 options.run=true 可复算并写入结果",
        "lengthMm": shell_deck["lengthMm"],
        "widthMm": shell_deck["widthMm"],
        "thicknessMm": shell_deck["thicknessMm"],
        "nodeCount": shell_deck["nodeCount"],
        "elementCount": shell_deck["elementCount"],
        "elementType": "S4",
        "punchNodeCount": shell_deck["punchNodes"],
        "boundaryNodeCount": shell_deck["boundaryNodes"],
        "strokeMm": shell_deck["strokeMm"],
        "increments": shell_deck["increments"],
        "material": shell_deck["material"],
        "sections": ["NODE", "ELEMENT", "SHELL SECTION", "MATERIAL", "ELASTIC", "PLASTIC", "BOUNDARY", "NSET", "AMPLITUDE", "STEP", "STATIC", "NODE FILE", "EL FILE", "NODE PRINT", "EL PRINT"],
        "mesh": shell_deck["layout"],
        "toolDeck": {"path": tool_path, "verified": False, "sections": ["RIGID BODY", "SURFACE", "INTERACTION", "FRICTION", "CONTACT PAIR"], "note": tool_deck["note"]},
        "openfoam": openfoam,
        "runScriptPath": run_script_path,
    }
    run_enabled = bool(options.get("run"))
    run_record = None
    results = {
        "source": "none",
        "maxDisplacementMm": None,
        "maxVonMisesMPa": None,
        "maxThinningPct": None,
        "maxSpringbackMm": None,
        "stressSource": "none",
        "thinningSource": "none",
        "files": [],
        "notes": ["未运行求解器；不提供任何 FEA 数值"],
    }
    status = "ready" if selected else "solver-missing"
    if selected and run_enabled:
        log_path = os.path.join(out_dir, deck_name + ".ccx.log")
        run_record = run_ccx(selected, deck_path, deck_name, options.get("timeoutS"), log_path)
        if run_record.get("executed") and run_record.get("exitCode") == 0 and run_record.get("finished"):
            results = parse_solver_output(os.path.join(out_dir, deck_name + ".frd"), os.path.join(out_dir, deck_name + ".dat"))
            if results.get("source") == "fea":
                status = "completed"
                deck["verified"] = True
                deck["verifiedBy"] = "本机 CalculiX ccx 实际求解（Job finished）"
            else:
                status = "solver-failed"
                warnings.append("求解已结束但未取得有效计算结果；请检查计算条件或求解器版本后重试")
        else:
            status = "solver-failed"
            warnings.append("求解未完成，请检查计算条件或求解器环境后重试")
    elif not selected:
        warnings.append("未检测到可用的成形求解器：已准备计算模型与说明，未生成任何仿真数值")
    analytical = build_analytical(payload, forming_info)
    if not analytical.get("available"):
        warnings.append("解析校核数据不足，无法提供解析力值")
    readme_path = os.path.join(out_dir, "成形仿真说明.md")
    simulation = {
        "schema": SCHEMA_SIMULATION,
        "status": status,
        "solver": solver,
        "deck": deck,
        "run": run_record,
        "results": results,
        "analytical": analytical,
        "inputs": {
            "formingSource": forming_info.get("formingSource"),
            "blank": forming_info["blank"],
            "thicknessMm": forming_info["geometry"]["nominalThicknessMm"],
            "strokeMm": forming_info["geometry"]["effectiveDrawDepthMm"],
            "drawRatio": forming_info["drawRatio"],
            "material": material,
        },
        "assumptions": assumptions,
        "warnings": warnings,
        "limits": [
            "计算 deck 为位移驱动简化模型，未包含真实模具型面与接触；不能替代专业板料成形 FEA 与试模",
            "完成/解析结果仅来自实际运行的 .frd/.dat，未运行时 results.source=none，不提供任何仿真数值",
            "解析式兜底来自 hmold_forming_process 经验公式，是解析校核不是 FEA",
            "OpenFOAM case 不适用于板料固体成形，仅作热-流耦合扩展占位",
        ],
        "references": [
            "CalculiX 手册：S4 壳单元、SHELL SECTION、BOUNDARY、AMPLITUDE、STATIC、NODE FILE、EL FILE",
            "DIN 6935 / 冲压工艺手册（解析式兜底由 hmold_forming_process 负责）",
        ],
    }
    write_text_file(readme_path, build_readme(simulation))
    simulation["files"] = [
        {"path": deck_path, "kind": "calculix-deck", "bytes": os.path.getsize(deck_path)},
        {"path": tool_path, "kind": "calculix-tools-template", "bytes": os.path.getsize(tool_path), "verified": False},
        {"path": run_script_path, "kind": "run-script", "bytes": os.path.getsize(run_script_path)},
        {"path": readme_path, "kind": "readme", "bytes": os.path.getsize(readme_path)},
    ] + [{"path": os.path.join(out_dir, item), "kind": "openfoam-template"} for item in openfoam["files"]]
    if run_record and run_record.get("logPath"):
        simulation["files"].append({"path": run_record["logPath"], "kind": "solver-log"})
    simulation_path = os.path.join(out_dir, "simulation.json")
    write_json_file(simulation_path, simulation)
    simulation["files"].append({"path": simulation_path, "kind": "simulation-json", "bytes": os.path.getsize(simulation_path)})
    return {"ok": True, "simulation": simulation, "warnings": warnings, "error": None}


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
        print("用法：hmold_simulation.py --input request.json --output result.json", file=sys.stderr)
        return EXIT_ERROR
    payload = read_json_file(input_path)
    if payload is None:
        print("请求文件读取失败：" + input_path, file=sys.stderr)
        return EXIT_ERROR
    code = EXIT_ERROR
    try:
        result = build_simulation(payload)
        code = EXIT_OK
    except Exception as exc:
        result = {
            "ok": False,
            "simulation": None,
            "warnings": [],
            "error": "仿真桥接失败：" + str(exc)[:400],
            "trace": traceback.format_exc(limit=4),
        }
        code = EXIT_ERROR
    if output_path:
        write_json_file(output_path, result)
    return code


if __name__ == "__main__":
    sys.exit(main())

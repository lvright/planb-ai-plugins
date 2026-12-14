"""
五金模具 P2 成形工艺夹具：从真实底壳电池 STEP 选择“下盖”外壳并调用 hmold_forming_process

选择规则按 FORMING-CONTRACT 第 1 节：优先按组件名包含“下盖/下壳/lower/bottom”，
组件为 compound 时取表面积最大的实体作为外壳；计算 bbox/体积/表面积/薄壁料厚，
再调用 P2 模块做拉深比、拉深力、压边力、毛坯、K 因子、DFM 与风险计算。
真实目标件只在本地读取，不复制进仓库；目标件缺失时用 cadquery 生成合成拉深杯
兜底验证，确保夹具可复现。

用法
    python3 forming-battery-shell.py [--target <stp>] [--output <dir>] [--synthetic]
输出
    /tmp 下的 product-shell.step、request.json、result.json、marker 行
    PLANB_FORMING_FIXTURE <json>
"""
import json
import math
import os
import subprocess
import sys
import time

SCRIPT_DIR = os.path.dirname(os.path.abspath(__file__))
PLUGIN_ROOT = os.path.dirname(os.path.dirname(SCRIPT_DIR))
PYTHON_DIR = os.path.join(PLUGIN_ROOT, "host", "python")
MODULE_PATH = os.path.join(PYTHON_DIR, "hmold_forming_process.py")
DEFAULT_TARGET = "/Users/lvright/Desktop/WorkSpace/CAD与图纸/图纸库/热仿真测试案例(1)/底壳电池/底壳电池.stp"
DEFAULT_OUTPUT = "/tmp/hmold-forming-fixture"
COMPONENT_KEYWORDS = ["下盖", "下壳", "lower", "bottom", "LOWER", "BOTTOM"]
MARKER = "PLANB_FORMING_FIXTURE"


def ensure_dir(path):
    """
    创建目录
    """
    if path and not os.path.isdir(path):
        os.makedirs(path, exist_ok=True)
    return path


def parse_arguments(argv):
    """
    解析夹具参数
    """
    options = {"target": DEFAULT_TARGET, "output": DEFAULT_OUTPUT, "synthetic": False}
    index = 0
    while index < len(argv):
        token = argv[index]
        if token == "--target" and index + 1 < len(argv):
            options["target"] = argv[index + 1]
            index += 2
            continue
        if token == "--output" and index + 1 < len(argv):
            options["output"] = argv[index + 1]
            index += 2
            continue
        if token == "--synthetic":
            options["synthetic"] = True
            index += 1
            continue
        index += 1
    return options


def import_dependencies():
    """
    导入 cadquery/OCP；缺失时退出码 2
    """
    try:
        import cadquery as cq
        from OCP.STEPCAFControl import STEPCAFControl_Reader
        from OCP.TDocStd import TDocStd_Document
        from OCP.TCollection import TCollection_ExtendedString
        from OCP.XCAFDoc import XCAFDoc_DocumentTool, XCAFDoc_ShapeTool
        from OCP.TDF import TDF_LabelSequence, TDF_Label
        from OCP.TDataStd import TDataStd_Name
        from OCP.Bnd import Bnd_Box
        from OCP.BRepBndLib import BRepBndLib
        from OCP.GProp import GProp_GProps
        from OCP.BRepGProp import BRepGProp
        from OCP.TopExp import TopExp_Explorer
        from OCP.TopAbs import TopAbs_SOLID
        from OCP.TopoDS import TopoDS
        from OCP.STEPControl import STEPControl_Writer, STEPControl_AsIs
        return {
            "cq": cq,
            "STEPCAFControl_Reader": STEPCAFControl_Reader,
            "TDocStd_Document": TDocStd_Document,
            "TCollection_ExtendedString": TCollection_ExtendedString,
            "XCAFDoc_DocumentTool": XCAFDoc_DocumentTool,
            "XCAFDoc_ShapeTool": XCAFDoc_ShapeTool,
            "TDF_LabelSequence": TDF_LabelSequence,
            "TDF_Label": TDF_Label,
            "TDataStd_Name": TDataStd_Name,
            "Bnd_Box": Bnd_Box,
            "BRepBndLib": BRepBndLib,
            "GProp_GProps": GProp_GProps,
            "BRepGProp": BRepGProp,
            "TopExp_Explorer": TopExp_Explorer,
            "TopAbs_SOLID": TopAbs_SOLID,
            "TopoDS": TopoDS,
            "STEPControl_Writer": STEPControl_Writer,
            "STEPControl_AsIs": STEPControl_AsIs,
        }
    except Exception as exc:
        print("缺少 cadquery/OCP 依赖：" + str(exc)[:300], file=sys.stderr)
        sys.exit(2)


def label_name(env, label):
    """
    读取 XCAF 标签名称
    """
    TDataStd_Name = env["TDataStd_Name"]
    attr = TDataStd_Name()
    try:
        if label.FindAttribute(TDataStd_Name.GetID_s(), attr):
            return attr.Get().ToExtString()
    except Exception:
        return ""
    return ""


def solid_stats(env, shape):
    """
    实体面积/体积/包围盒
    """
    Bnd_Box = env["Bnd_Box"]
    BRepBndLib = env["BRepBndLib"]
    GProp_GProps = env["GProp_GProps"]
    BRepGProp = env["BRepGProp"]
    box = Bnd_Box()
    BRepBndLib.Add_s(shape, box)
    if box.IsVoid():
        bbox = (0.0, 0.0, 0.0)
    else:
        x0, y0, z0, x1, y1, z1 = box.Get()
        bbox = (x1 - x0, y1 - y0, z1 - z0)
    props = GProp_GProps()
    BRepGProp.VolumeProperties_s(shape, props)
    area = GProp_GProps()
    BRepGProp.SurfaceProperties_s(shape, area)
    return {"bbox": bbox, "volume": props.Mass(), "area": area.Mass()}


def collect_component(env, target_name):
    """
    在 XCAF 树中按名称关键字找目标组件标签；找不到返回 None
    """
    XCAFDoc_ShapeTool = env["XCAFDoc_ShapeTool"]
    TDF_LabelSequence = env["TDF_LabelSequence"]
    doc = env["document"]
    tool = env["shape_tool"]
    free = TDF_LabelSequence()
    tool.GetFreeShapes(free)
    wanted = str(target_name or "").strip()
    found = {"label": None, "name": "", "chain": ""}

    def walk(label, chain):
        name = label_name(env, label)
        current_chain = chain + ([name] if name else [])
        matched = False
        if name and (name == wanted or any(key in name for key in COMPONENT_KEYWORDS)):
            matched = True
        if name and wanted and wanted in name:
            matched = True
        if matched and found["label"] is None:
            found["label"] = label
            found["name"] = name
            found["chain"] = " > ".join(current_chain)
        children = TDF_LabelSequence()
        XCAFDoc_ShapeTool.GetComponents_s(label, children, False)
        for index in range(1, children.Length() + 1):
            walk(children.Value(index), current_chain)

    for index in range(1, free.Length() + 1):
        walk(free.Value(index), [])
    return found


def select_shell_solid(env, component_shape):
    """
    从组件 compound 中选外壳实体：取表面积最大的实体（下盖内部还有小块）
    """
    TopExp_Explorer = env["TopExp_Explorer"]
    TopAbs_SOLID = env["TopAbs_SOLID"]
    TopoDS = env["TopoDS"]
    solids = []
    explorer = TopExp_Explorer(component_shape, TopAbs_SOLID)
    while explorer.More():
        solid = TopoDS.Solid_s(explorer.Current())
        solids.append(solid)
        explorer.Next()
    if not solids:
        return None, []
    scored = []
    for solid in solids:
        stats = solid_stats(env, solid)
        scored.append({"shape": solid, "stats": stats})
    scored.sort(key=lambda item: item["stats"]["area"], reverse=True)
    selected = scored[0]
    ignored = [
        {
            "index": index + 1,
            "areaMm2": round(item["stats"]["area"], 2),
            "volumeMm3": round(item["stats"]["volume"], 2),
            "bboxMm": [round(value, 3) for value in item["stats"]["bbox"]],
        }
        for index, item in enumerate(scored[1:])
    ]
    return selected, ignored


def write_step(env, shape, path):
    """
    把 TopoDS 实体写成 STEP
    """
    writer = env["STEPControl_Writer"]()
    writer.Transfer(shape, env["STEPControl_AsIs"])
    status = writer.Write(path)
    return int(status) == 1


def build_synthetic_shell(env, output_dir):
    """
    目标件缺失时生成合成拉深杯（开口圆筒）用于兜底验证
    """
    cq = env["cq"]
    outer = cq.Workplane("XY").circle(22).extrude(24)
    inner = cq.Workplane("XY").circle(20.8).extrude(22.5).translate((0, 0, 1.5))
    shell = outer.cut(inner)
    path = os.path.join(output_dir, "synthetic-cup.step")
    cq.exporters.export(shell, path)
    return path, {
        "widthMm": 44.0,
        "heightMm": 24.0,
        "depthMm": 24.0,
        "thicknessMm": 1.2,
        "holes": 0,
        "source": "synthetic-cup",
    }


def main(argv=None):
    """
    夹具主流程：选下盖外壳 → 写 product-shell.step → 调 P2 模块 → 断言与 marker
    """
    started = time.time()
    options = parse_arguments(list(sys.argv[1:] if argv is None else argv))
    output_dir = ensure_dir(options["output"])
    env = import_dependencies()
    warnings = []
    target_path = options["target"]
    selected_info = {}
    shell_path = ""
    if options["synthetic"] or not os.path.isfile(target_path):
        if not options["synthetic"]:
            warnings.append("目标件不存在，使用合成拉深杯兜底：" + target_path)
        shell_path, synthetic_info = build_synthetic_shell(env, output_dir)
        selected_info = {
            "componentName": "synthetic-cup",
            "selectedSolidIndex": 1,
            "ignoredSolids": [],
            "inputSource": "synthetic",
            **synthetic_info,
        }
    else:
        STEPCAFControl_Reader = env["STEPCAFControl_Reader"]
        TDocStd_Document = env["TDocStd_Document"]
        TCollection_ExtendedString = env["TCollection_ExtendedString"]
        XCAFDoc_DocumentTool = env["XCAFDoc_DocumentTool"]
        doc = TDocStd_Document(TCollection_ExtendedString("forming-fixture"))
        reader = STEPCAFControl_Reader()
        reader.SetNameMode(True)
        reader.SetColorMode(True)
        if int(reader.ReadFile(target_path)) != 1:
            print("目标 STEP 读取失败：" + target_path, file=sys.stderr)
            return 1
        reader.Transfer(doc)
        env["document"] = doc
        env["shape_tool"] = XCAFDoc_DocumentTool.ShapeTool_s(doc.Main())
        component = collect_component(env, "下盖")
        if component["label"] is None:
            print("未在装配中找到下盖组件；可加 --synthetic 使用合成夹具", file=sys.stderr)
            return 1
        shape = env["shape_tool"].GetShape_s(component["label"])
        selected, ignored = select_shell_solid(env, shape)
        if selected is None:
            print("下盖组件中没有实体", file=sys.stderr)
            return 1
        shell_path = os.path.join(output_dir, "product-shell.step")
        if not write_step(env, selected["shape"], shell_path):
            print("写 product-shell.step 失败", file=sys.stderr)
            return 1
        selected_info = {
            "componentName": component["name"],
            "componentChain": component["chain"],
            "selectedSolidIndex": 1,
            "ignoredSolids": ignored,
            "inputSource": "target-step",
            "shellBboxMm": [round(value, 3) for value in selected["stats"]["bbox"]],
            "shellVolumeMm3": round(selected["stats"]["volume"], 2),
            "shellAreaMm2": round(selected["stats"]["area"], 2),
        }

    # 计算真实壳体几何（P2 模块会再做一次 STEP 读取/特征识别）
    if PYTHON_DIR not in sys.path:
        sys.path.insert(0, PYTHON_DIR)
    import hmold_forming_process as forming

    source_kind = "thermal-sim" if selected_info.get("inputSource") == "target-step" else "synthetic"
    geometry = forming.shell_geometry_from_step(shell_path, {"sourceKind": source_kind})
    thickness = geometry["nominalThicknessMm"]
    detected_holes = geometry.get("detectedHoles") or []
    holes = [
        {
            "id": "S" + str(index + 1),
            "shape": "circle",
            "diameterMm": item.get("diameterMm"),
            "xMm": item.get("xMm"),
            "yMm": item.get("yMm"),
            "source": "step-cylinder-face",
        }
        for index, item in enumerate(detected_holes)
    ]
    product = {
        "name": selected_info.get("componentName") or "下盖",
        "componentName": "下盖",
        "processType": "",
        "sourceKind": source_kind,
        "materialHint": "SPCC",
        "bboxMm": geometry["bboxMm"],
        "shell": {
            "bboxMm": geometry["bboxMm"],
            "volumeMm3": geometry["volumeMm3"],
            "surfaceAreaMm2": geometry["surfaceAreaMm2"],
            "drawDepthMm": max(0.0, geometry["drawDepthMm"] - geometry["nominalThicknessMm"]),
            "drawDepthMmRaw": geometry["drawDepthMm"],
            "nominalThicknessMm": geometry["nominalThicknessMm"],
            "thicknessSamples": [],
            "uniform": None,
            "cornerRadiusMm": geometry.get("cornerRadiusMm"),
            "bottomRadiusMm": geometry.get("bottomRadiusMm"),
        },
        "holes": holes,
        "openings": holes,
        "stepPath": shell_path,
    }
    request = {
        "product": product,
        "analysis": {"product": product, "forming": selected_info},
        "material": "SPCC",
        "quantity": 20000,
        "options": {"sourceKind": source_kind, "quantity": 20000},
        "productStepPath": shell_path,
    }
    request_path = os.path.join(output_dir, "request.json")
    with open(request_path, "w", encoding="utf-8") as handle:
        json.dump(request, handle, ensure_ascii=False, indent=2)
    forming_result = forming.build_forming_process(request)

    # 确定性：同请求两次结果一致
    second = forming.build_forming_process(request)
    deterministic = json.dumps(forming_result, ensure_ascii=False, sort_keys=True) == json.dumps(second, ensure_ascii=False, sort_keys=True)

    # CLI 协议：模块 --input/--output 真实可运行
    result_path = os.path.join(output_dir, "result.json")
    cli = subprocess.run(
        [sys.executable, MODULE_PATH, "--input", request_path, "--output", result_path],
        capture_output=True,
        text=True,
        timeout=300,
    )
    cli_payload = {}
    if os.path.isfile(result_path):
        with open(result_path, "r", encoding="utf-8") as handle:
            cli_payload = json.load(handle)
    cli_ok = cli.returncode == 0 and cli_payload.get("ok") is True
    missing_input = subprocess.run(
        [sys.executable, MODULE_PATH, "--input", os.path.join(output_dir, "not-exist.json"), "--output", os.path.join(output_dir, "bad.json")],
        capture_output=True,
        text=True,
        timeout=120,
    )
    cli_error_code = missing_input.returncode

    data = forming_result.get("forming") or {}
    draw = data.get("draw") or {}
    forces = data.get("forces") or {}
    blank = data.get("blankEstimate") or {}
    risks = data.get("risks") or []
    dfm = data.get("dfm") or []
    checks = []

    def record(name, ok, detail=""):
        checks.append({"name": name, "ok": bool(ok), "detail": str(detail)})
        if not ok:
            warnings.append("检查失败：" + name + " " + str(detail))

    record("target-selected", bool(selected_info.get("componentName")), selected_info.get("componentChain", ""))
    record("shell-step-written", os.path.isfile(shell_path) and os.path.getsize(shell_path) > 1000, shell_path)
    record("geometry-positive", geometry["volumeMm3"] > 0 and geometry["surfaceAreaMm2"] > 0, str(geometry["volumeMm3"]))
    record("shell-quality", abs(geometry["volumeMm3"] - (selected_info.get("shellVolumeMm3") or geometry["volumeMm3"])) <= 1.0, "重组体积一致性")
    record("thickness-estimated", 0.2 <= thickness <= 6.0, str(thickness))
    record("process-deep-draw", (data.get("geometry") or {}).get("processType") == "deep-draw", str((data.get("geometry") or {}).get("processType")))
    record("draw-ratio", 1.0 <= float(draw.get("drawRatio") or 0) <= 3.5, str(draw.get("drawRatio")))
    record("limiting-ratio", float(draw.get("limitingDrawRatio") or 0) >= 1.5, str(draw.get("limitingDrawRatio")))
    record("draw-count", int(draw.get("drawCount") or 0) >= 1, str(draw.get("drawCount")))
    record("draw-force", float(forces.get("drawForceKn") or 0) > 0, str(forces.get("drawForceKn")))
    record("blank-holder-force", float(forces.get("blankHolderForceKn") or 0) > 0, str(forces.get("blankHolderForceKn")))
    record("press-tonnage", float(forces.get("pressTonnageT") or 0) >= 25, str(forces.get("pressTonnageT")))
    total_ok = abs(
        float(forces.get("totalForceKn") or 0)
        - (float(forces.get("drawForceKn") or 0) + float(forces.get("blankHolderForceKn") or 0) + float(forces.get("strippingForceKn") or 0))
    ) <= 0.5
    record("force-balance", total_ok, str(forces.get("totalForceKn")))
    record("energy-positive", float(forces.get("energyJ") or 0) > 0, str(forces.get("energyJ")))
    record("blank-area", float(blank.get("areaMm2") or 0) > float((data.get("geometry") or {}).get("projectedAreaMm2") or 0), str(blank.get("areaMm2")))
    record("utilization", 10.0 <= float(blank.get("utilizationPct") or 0) <= 100.0, str(blank.get("utilizationPct")))
    thermal_expected = selected_info.get("inputSource") == "target-step"
    record("thermal-risk", any(item.get("code") == "thermal-sim-solid" for item in risks) == thermal_expected, "热仿真简化实体风险出现状态与输入类型一致")
    risk_codes = [item.get("code") for item in risks]
    record("craft-risks", all(code in risk_codes for code in ["wrinkling", "springback", "draw-clearance"]), "起皱/回弹/间隙风险必须出现")
    record("blank-confidence", (blank.get("confidence") == "low") == ((data.get("geometry") or {}).get("processType") == "deep-draw"), "深拉深毛坯置信度应降为 low")
    record("dfm-present", len(dfm) >= (3 if len(holes) > 0 else 1), str(len(dfm)))
    if selected_info.get("inputSource") == "target-step":
        hole_edge = [item for item in dfm if item.get("code") == "hole-edge"]
        record("no-false-holes", len(detected_holes) == 0, "真实下盖无整圆通孔（R3 圆柱面 UV 跨度 π/2 属于内角/过渡圆角），不应误判侧壁孔")
        record("dfm-unknown-without-holes", bool(hole_edge) and hole_edge[0].get("level") == "unknown", "无孔数据时孔到边 DFM 必须 unknown 而不是 fail")
    record("k-factor", 0.25 <= float(((data.get("kFactor") or {}).get("kFactor")) or 0) <= 0.55, str((data.get("kFactor") or {}).get("kFactor")))
    record("assumptions", len(data.get("assumptions") or []) >= 3, str(len(data.get("assumptions") or [])))
    record("deterministic", deterministic, "两次计算结果一致")
    record("cli-protocol", cli_ok, "exit=" + str(cli.returncode))
    record("cli-error-branch", cli_error_code == 1, "缺少输入文件时退出码应为 1（实际 " + str(cli_error_code) + "）")

    marker = {
        "ok": all(item["ok"] for item in checks),
        "input": {"target": target_path, "shell": shell_path, "source": selected_info.get("inputSource"), "component": selected_info.get("componentName"), "componentChain": selected_info.get("componentChain", "")},
        "geometry": {
            "bboxMm": geometry["bboxMm"],
            "volumeMm3": geometry["volumeMm3"],
            "surfaceAreaMm2": geometry["surfaceAreaMm2"],
            "drawDepthMm": geometry["drawDepthMm"],
            "nominalThicknessMm": thickness,
            "cornerRadiusMm": geometry.get("cornerRadiusMm"),
            "bottomRadiusMm": geometry.get("bottomRadiusMm"),
            "detectedHoles": detected_holes,
            "processType": (data.get("geometry") or {}).get("processType"),
        },
        "forming": {
            "material": (data.get("material") or {}).get("id"),
            "drawRatio": draw.get("drawRatio"),
            "limitingDrawRatio": draw.get("limitingDrawRatio"),
            "drawCount": draw.get("drawCount"),
            "perDrawRatios": draw.get("perDrawRatios"),
            "drawForceKn": forces.get("drawForceKn"),
            "drawForceCylindricalKn": forces.get("drawForceCylindricalKn"),
            "drawForcePerimeterKn": forces.get("drawForcePerimeterKn"),
            "blankHolderForceKn": forces.get("blankHolderForceKn"),
            "blankHolderPressureMPa": forces.get("blankHolderPressureMPa"),
            "totalForceKn": forces.get("totalForceKn"),
            "pressTonnageT": forces.get("pressTonnageT"),
            "pressModel": forces.get("pressModel"),
            "pressLoadRatio": forces.get("pressLoadRatio"),
            "energyJ": forces.get("energyJ"),
            "blankEstimate": blank,
            "kFactor": data.get("kFactor"),
            "risks": [{"code": item.get("code"), "severity": item.get("severity")} for item in risks],
            "dfm": [{"code": item.get("code"), "level": item.get("level"), "actualMm": item.get("actualMm")} for item in dfm],
            "verdict": data.get("verdict"),
            "confidence": data.get("confidence"),
        },
        "checks": checks,
        "warnings": warnings,
        "elapsedMs": int((time.time() - started) * 1000),
    }
    marker_path = os.path.join(output_dir, "fixture-result.json")
    with open(marker_path, "w", encoding="utf-8") as handle:
        json.dump(marker, handle, ensure_ascii=False, indent=2)
    print(MARKER + " " + json.dumps(marker, ensure_ascii=False))
    return 0 if marker["ok"] else 1


if __name__ == "__main__":
    sys.exit(main())

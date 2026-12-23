"""
五金模具 P3 仿真桥接夹具：外部求解器探测 + CalculiX deck + 真实运行 + FRD/DAT 解析 + 解析式兜底

先复用 T16 夹具产物（/tmp/hmold-forming-fixture/result.json，不存在时自动运行 T16 夹具），
再调用 hmold_simulation 生成 deck/工具模板/OpenFOAM 模板/运行脚本与说明；本机存在 CalculiX
时真实求解并解析 .frd/.dat，验证最大位移/最大 von Mises/厚度减薄；另外覆盖 solver-missing、
未运行无假结果、解析器单元测试、CLI 协议、确定性与 deck 结构一致性。

用法
    python3 forming-simulation.py [--output <dir>]
输出
    /tmp/hmold-simulation-fixture 下的 deck、模板、结果与 marker 行
    PLANB_FORMING_SIMULATION <json>
"""
import json
import math
import os
import re
import subprocess
import sys
import time

SCRIPT_DIR = os.path.dirname(os.path.abspath(__file__))
PLUGIN_ROOT = os.path.dirname(os.path.dirname(SCRIPT_DIR))
PYTHON_DIR = os.path.join(PLUGIN_ROOT, "host", "python")
MODULE_PATH = os.path.join(PYTHON_DIR, "hmold_simulation.py")
T16_FIXTURE = os.path.join(SCRIPT_DIR, "forming-battery-shell.py")
T16_RESULT = "/tmp/hmold-forming-fixture/result.json"
DEFAULT_OUTPUT = "/tmp/hmold-simulation-fixture"
MARKER = "PLANB_FORMING_SIMULATION"
SECTION_CARDS = ["*NODE", "*ELEMENT", "*SHELL SECTION", "*MATERIAL", "*ELASTIC", "*PLASTIC", "*BOUNDARY", "*NSET", "*AMPLITUDE", "*STEP", "*STATIC"]


def parse_arguments(argv):
    """
    解析夹具参数
    """
    output = DEFAULT_OUTPUT
    index = 0
    while index < len(argv):
        token = argv[index]
        if token == "--output" and index + 1 < len(argv):
            output = argv[index + 1]
            index += 2
            continue
        index += 1
    return {"output": output}


def ensure_dir(path):
    """
    创建目录
    """
    if path and not os.path.isdir(path):
        os.makedirs(path, exist_ok=True)
    return path


def load_t16_forming(output_dir):
    """
    读取 T16 成形结果；缺失时先运行 T16 夹具（真实目标件优先）
    """
    if os.path.isfile(T16_RESULT):
        payload = json.load(open(T16_RESULT, "r", encoding="utf-8"))
        forming = payload.get("forming")
        if forming:
            return forming, "reused:" + T16_RESULT
    if not os.path.isfile(T16_FIXTURE):
        raise RuntimeError("缺少 T16 夹具：" + T16_FIXTURE)
    started = time.time()
    proc = subprocess.run(
        [sys.executable, T16_FIXTURE],
        capture_output=True,
        text=True,
        timeout=600,
        cwd=PLUGIN_ROOT,
    )
    if proc.returncode != 0 or not os.path.isfile(T16_RESULT):
        raise RuntimeError("T16 夹具运行失败：exit=" + str(proc.returncode) + " stderr=" + (proc.stderr or "")[-300:])
    payload = json.load(open(T16_RESULT, "r", encoding="utf-8"))
    forming = payload.get("forming") or {}
    if not forming:
        raise RuntimeError("T16 结果缺少 forming")
    return forming, "ran-fixture:" + str(int(time.time() - started)) + "s"


def synthetic_frd():
    """
    构造解析器单元测试用 FRD 文本（非求解结果，只验证解析器分组/统计）
    """
    lines = [
        "    1PSTEP                         1           1           1",
        " -4  DISP        4    1",
        " -5  D1          1    2    1    0",
        " -1         1 1.00000E+00 2.00000E+00 2.00000E+00",
        " -1         2 0.00000E+00 0.00000E+00 0.00000E+00",
        "    1PSTEP                         2           2           1",
        " -4  DISP        4    1",
        " -1         1 1.10000E+00 2.05000E+00 2.00000E+00",
        " -1         2 0.00000E+00 0.00000E+00 0.00000E+00",
        "    1PSTEP                         3           1           2",
        " -4  DISP        4    1",
        " -1         1 1.15000E+00 2.10000E+00 2.00000E+00",
        " -1         2 0.00000E+00 0.00000E+00 0.00000E+00",
        "    1PSTEP                         4           1           2",
        " -4  STRESS      6    1",
        " -5  SXX         1    4    1    1",
        " -1         1 2.00000E+02 1.00000E+02 0.00000E+00 0.00000E+00 0.00000E+00 0.00000E+00",
        "    1PSTEP                         5           1           2",
        " -4  TOSTRAIN    6    1",
        " -5  EXX         1    4    1    1",
        " -1         1 1.00000E-01 1.00000E-01-1.00000E-01 0.00000E+00 0.00000E+00 0.00000E+00",
    ]
    return "\n".join(lines) + "\n"


def synthetic_dat():
    """
    构造解析器单元测试用 DAT 文本（非求解结果）
    """
    lines = [
        "                        S T E P       1",
        "",
        "                                INCREMENT     1",
        "",
        " displacements (vx,vy,vz) for set NALL and time  0.1000000E+01",
        "",
        "         1  3.000000E+00  4.000000E+00  0.000000E+00",
        "         2  0.000000E+00  0.000000E+00  0.000000E+00",
        "",
        " strains (elem, integ.pnt.,exx,eyy,ezz,exy,exz,eyz) for set EALL and time  0.1000000E+01",
        "",
        "         1  1  1.000000E-01  1.000000E-01 -2.000000E-01  0.000000E+00  0.000000E+00  0.000000E+00",
    ]
    return "\n".join(lines) + "\n"


def check_deck_structure(deck_path, deck):
    """
    校验 deck 结构与统计一致：节点/单元数、必要卡片、行程、节点集行长度
    """
    text = open(deck_path, "r", encoding="utf-8").read()
    lines = text.splitlines()
    problems = []
    for card in SECTION_CARDS:
        if not any(line.startswith(card) for line in lines):
            problems.append("缺少卡片 " + card)
    node_lines = []
    element_lines = []
    in_nodes = False
    in_elements = False
    for line in lines:
        if re.match(r"^\*NODE(,|$)", line):
            in_nodes = True
            in_elements = False
            continue
        if re.match(r"^\*ELEMENT(,|$)", line):
            in_nodes = False
            in_elements = True
            continue
        if line.startswith("*"):
            in_nodes = False
            in_elements = False
            continue
        if in_nodes and line.strip():
            node_lines.append(line)
        elif in_elements and line.strip():
            element_lines.append(line)
    if len(node_lines) != deck["nodeCount"]:
        problems.append("节点行数 " + str(len(node_lines)) + " != " + str(deck["nodeCount"]))
    if len(element_lines) != deck["elementCount"]:
        problems.append("单元行数 " + str(len(element_lines)) + " != " + str(deck["elementCount"]))
    stroke_lines = [line for line in lines if re.match(r"^\d+, 3, 3, ", line)]
    if len(stroke_lines) != deck["punchNodeCount"]:
        problems.append("冲头位移行数 " + str(len(stroke_lines)) + " != " + str(deck["punchNodeCount"]))
    return problems


def main(argv=None):
    """
    夹具主流程：T16 输入 → deck/模板 → 未运行/缺失求解器/真实运行 → 解析器/CLI/确定性断言
    """
    started = time.time()
    options = parse_arguments(list(sys.argv[1:] if argv is None else argv))
    output_dir = ensure_dir(options["output"])
    checks = []
    warnings = []

    def record(name, ok, detail=""):
        checks.append({"name": name, "ok": bool(ok), "detail": str(detail)})
        if not ok:
            warnings.append("检查失败：" + name + " " + str(detail))

    if PYTHON_DIR not in sys.path:
        sys.path.insert(0, PYTHON_DIR)
    import hmold_simulation as simulation

    try:
        forming, forming_source = load_t16_forming(output_dir)
    except Exception as exc:
        print("T16 输入准备失败：" + str(exc), file=sys.stderr)
        return 2
    material = forming.get("material") if isinstance(forming.get("material"), dict) else None
    base_payload = {"forming": forming, "material": material, "quantity": 20000}

    detected = simulation.detect_solvers()
    ccx = next((item for item in detected if item["id"] == "ccx"), None)
    record("detect-shape", len(detected) >= 3, str([(item["id"], item["detected"]) for item in detected]))
    record("detect-ccx-real", bool(ccx and ccx.get("detected") and (ccx.get("selected") or {}).get("path")), "ccx detected=" + str(bool(ccx and ccx.get("detected"))) + " path=" + str((ccx or {}).get("selected", {}).get("path")))

    # 未运行分支：status ready/solver-missing，绝不出现 FEA 数值
    payload_ready = dict(base_payload)
    payload_ready["options"] = {"outDir": output_dir, "run": False}
    ready = simulation.build_simulation(payload_ready)
    ready_sim = ready["simulation"]
    record("ready-ok", ready.get("ok") is True and ready_sim["status"] in ("ready", "solver-missing"), "status=" + ready_sim["status"])
    record("ready-no-fea", ready_sim["results"]["source"] == "none" and ready_sim["results"]["maxDisplacementMm"] is None, "未运行不得给 FEA 数值")
    record("deck-file", os.path.isfile(ready_sim["deck"]["path"]) and os.path.getsize(ready_sim["deck"]["path"]) > 2000, str(os.path.getsize(ready_sim["deck"]["path"])))
    deck_problems = check_deck_structure(ready_sim["deck"]["path"], ready_sim["deck"])
    record("deck-structure", not deck_problems, "；".join(deck_problems) if deck_problems else "节点/单元/行程/卡片一致")
    record("deck-verified-false", ready_sim["deck"]["verified"] is False, "未运行前 verified 必须 False")
    tool_text = open(ready_sim["deck"]["toolDeck"]["path"], "r", encoding="utf-8").read()
    record("tool-template", all(card in tool_text for card in ["*RIGID BODY", "*CONTACT PAIR", "*SURFACE", "*FRICTION"]), "刚体/接触/摩擦卡齐全")
    openfoam_files = [item for item in ready_sim["files"] if item["kind"] == "openfoam-template"]
    record("openfoam-template", len(openfoam_files) >= 4, str(len(openfoam_files)))
    run_script = ready_sim["deck"]["runScriptPath"]
    record("run-script", os.path.isfile(run_script) and os.access(run_script, os.X_OK), "可执行脚本")
    readme = os.path.join(output_dir, "成形仿真说明.md")
    readme_text = open(readme, "r", encoding="utf-8").read() if os.path.isfile(readme) else ""
    record("readme", os.path.isfile(readme) and "边界" in readme_text and "未完成求解" in readme_text, "包含计算状态、结果与边界说明")
    simulation_json = os.path.join(output_dir, "simulation.json")
    simulation_payload = json.load(open(simulation_json, "r", encoding="utf-8")) if os.path.isfile(simulation_json) else {}
    record("simulation-json", simulation_payload.get("schema") == "planb-hardware-mold/simulation/v1" and simulation_payload.get("status") in ("ready", "solver-missing"), "schema=" + str(simulation_payload.get("schema")))
    record("analytical", ready_sim["analytical"]["available"] is True and abs(ready_sim["analytical"]["drawForceKn"] - forming["forces"]["drawForceKn"]) <= 0.5, "解析式兜底与 T16 一致：" + str(ready_sim["analytical"]["drawForceKn"]))

    # 确定性：同请求重复构建结果一致
    again = simulation.build_simulation(payload_ready)["simulation"]
    record("deterministic", json.dumps(ready_sim, ensure_ascii=False, sort_keys=True) == json.dumps(again, ensure_ascii=False, sort_keys=True), "两次构建 JSON 一致")

    # solver-missing 分支：PATH 指向不存在的目录
    payload_missing = dict(base_payload)
    payload_missing["options"] = {"outDir": os.path.join(output_dir, "missing"), "run": True, "detectPath": "/nonexistent-planb-solver-path"}
    missing = simulation.build_simulation(payload_missing)["simulation"]
    record("solver-missing-status", missing["status"] == "solver-missing", "status=" + missing["status"])
    record("solver-missing-no-fea", missing["results"]["source"] == "none" and missing["results"]["maxDisplacementMm"] is None, "缺失求解器不得伪造结果")
    record("solver-missing-deck", os.path.isfile(missing["deck"]["path"]) and os.path.getsize(missing["deck"]["path"]) > 2000, "deck 仍导出")
    missing_detected = {item["id"]: item["detected"] for item in missing["solver"]["detected"]}
    record("solver-missing-detect", not any(missing_detected.values()), "PATH 覆盖后全部未检测到")

    # 解析器单元测试（合成 FRD/DAT，明确不是求解结果）
    parsed_frd = simulation.summarize_frd(simulation.parse_frd(synthetic_frd()))
    expected_disp = math.sqrt(1.15 * 1.15 + 2.1 * 2.1 + 2.0 * 2.0)
    expected_springback = math.sqrt(0.05 * 0.05 + 0.05 * 0.05)
    parsed_dat = simulation.parse_dat(synthetic_dat())
    record("parser-frd-disp", parsed_frd.get("stepCount") == 2 and abs(parsed_frd.get("maxDisplacementMm", 0) - expected_disp) < 0.01, json.dumps(parsed_frd, ensure_ascii=False)[:200])
    record("parser-frd-springback", parsed_frd.get("maxSpringbackMm") is not None and abs(parsed_frd["maxSpringbackMm"] - expected_springback) < 0.01, str(parsed_frd.get("maxSpringbackMm")))
    record("parser-frd-stress", abs(parsed_frd.get("maxVonMisesMPa", 0) - 173.205) < 0.5, str(parsed_frd.get("maxVonMisesMPa")))
    record("parser-frd-thinning", abs(parsed_frd.get("maxThinningPct", 0) - 10.0) < 0.01, str(parsed_frd.get("maxThinningPct")))
    record("parser-dat-disp", abs(parsed_dat.get("datMaxDisplacementMm", 0) - 5.0) < 0.01, str(parsed_dat.get("datMaxDisplacementMm")))
    record("parser-dat-thinning", abs(parsed_dat.get("datMaxThinningPct", 0) - 20.0) < 0.01, str(parsed_dat.get("datMaxThinningPct")))

    # CLI 协议：真实 request/response
    cli_dir = os.path.join(output_dir, "cli")
    request_path = os.path.join(output_dir, "request.json")
    response_path = os.path.join(output_dir, "cli-result.json")
    cli_payload = dict(base_payload)
    cli_payload["options"] = {"outDir": cli_dir, "run": False}
    json.dump(cli_payload, open(request_path, "w", encoding="utf-8"), ensure_ascii=False, indent=2)
    cli = subprocess.run([sys.executable, MODULE_PATH, "--input", request_path, "--output", response_path], capture_output=True, text=True, timeout=300)
    cli_result = json.load(open(response_path, "r", encoding="utf-8")) if os.path.isfile(response_path) else {}
    record("cli-protocol", cli.returncode == 0 and cli_result.get("ok") is True, "exit=" + str(cli.returncode))
    bad = subprocess.run([sys.executable, MODULE_PATH, "--input", os.path.join(output_dir, "missing.json"), "--output", os.path.join(output_dir, "bad.json")], capture_output=True, text=True, timeout=60)
    record("cli-error-branch", bad.returncode == 1, "缺输入退出码=" + str(bad.returncode))

    # 真实运行分支（本机有 ccx 时）
    run_record = None
    run_results = None
    if ccx and ccx.get("detected"):
        run_dir = os.path.join(output_dir, "run")
        payload_run = dict(base_payload)
        payload_run["options"] = {"outDir": run_dir, "run": True, "timeoutS": 300}
        run_sim = simulation.build_simulation(payload_run)["simulation"]
        run_record = run_sim["run"]
        run_results = run_sim["results"]
        record("run-status", run_sim["status"] == "completed", "status=" + run_sim["status"])
        record("run-exit", bool(run_record and run_record.get("executed") and run_record.get("exitCode") == 0 and run_record.get("finished")), json.dumps(run_record, ensure_ascii=False)[:240])
        stroke = run_sim["deck"]["strokeMm"]
        displacement = run_results.get("maxDisplacementMm") or 0
        record("run-displacement", 0.3 * stroke <= displacement <= 3.0 * stroke, "maxDisp=" + str(displacement) + " stroke=" + str(stroke))
        stress = run_results.get("maxVonMisesMPa") or 0
        record("run-stress", 50 <= stress <= 2.0 * (material or {}).get("tensileStrengthMPa", 330), "maxVM=" + str(stress) + " source=" + str(run_results.get("stressSource")))
        thinning = run_results.get("maxThinningPct") or 0
        record("run-thinning", 0 < thinning < 40, "maxThinningPct=" + str(thinning))
        record("run-parsed-files", bool(run_results.get("files")) and bool(run_results.get("frd")) and bool(run_results.get("dat")), str(run_results.get("files")))
        record("run-deck-verified", run_sim["deck"]["verified"] is True, "真实求解后 verified=True")
        record("run-log", bool(run_record and run_record.get("logPath") and os.path.isfile(run_record["logPath"])), "日志存在")
    else:
        record("run-skipped", True, "本机未检测到 ccx，真实运行分支跳过（solver-missing 已覆盖）")

    marker = {
        "ok": all(item["ok"] for item in checks),
        "input": {"formingSource": forming_source, "blankMm": [forming.get("blankEstimate", {}).get("lengthMm"), forming.get("blankEstimate", {}).get("widthMm")], "thicknessMm": (forming.get("geometry") or {}).get("nominalThicknessMm"), "strokeMm": (forming.get("geometry") or {}).get("effectiveDrawDepthMm")},
        "solvers": [{"id": item["id"], "detected": item["detected"], "path": item["selected"].get("path", ""), "version": item["selected"].get("version", ""), "probes": [{"command": probe["command"], "command_path": probe["path"], "error": probe["error"]} for probe in item["probes"]]} for item in detected],
        "ready": {"status": ready_sim["status"], "deck": {key: ready_sim["deck"][key] for key in ["lengthMm", "widthMm", "thicknessMm", "nodeCount", "elementCount", "punchNodeCount", "strokeMm", "increments", "verified"]}, "analytical": ready_sim["analytical"]},
        "missing": {"status": missing["status"], "resultsSource": missing["results"]["source"], "deckPath": missing["deck"]["path"]},
        "run": {"status": run_sim_status(ccx), "record": {key: (run_record or {}).get(key) for key in ["executed", "exitCode", "durationMs", "finished", "command", "logPath", "error"]} if run_record else None, "results": {key: (run_results or {}).get(key) for key in ["source", "maxDisplacementMm", "maxVonMisesMPa", "maxThinningPct", "maxSpringbackMm", "stressSource", "thinningSource"]} if run_results else None, "frd": (run_results or {}).get("frd"), "dat": (run_results or {}).get("dat")},
        "checks": checks,
        "warnings": warnings,
        "elapsedMs": int((time.time() - started) * 1000),
    }
    marker_path = os.path.join(output_dir, "fixture-result.json")
    with open(marker_path, "w", encoding="utf-8") as handle:
        json.dump(marker, handle, ensure_ascii=False, indent=2)
    print(MARKER + " " + json.dumps(marker, ensure_ascii=False))
    return 0 if marker["ok"] else 1


def run_sim_status(ccx):
    """
    marker 中本次真实运行状态（未检测到 ccx 时为 skipped）
    """
    if ccx and ccx.get("detected"):
        return "completed-or-failed"
    return "skipped"


if __name__ == "__main__":
    sys.exit(main())

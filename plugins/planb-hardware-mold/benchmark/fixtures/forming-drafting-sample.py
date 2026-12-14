"""
形成模 P1 制图内核独立样例验收

直接调用 hmold_drafting + hmold_forming_drawings 生成 4 张独立样例图，校验：
图幅、GB 图层、标题栏/改版栏块属性、DIMENSION 数量、表格/孔表/气泡/剖视/局部放大文本、
DXF R2010 $INSUNITS=4、SVG 无脚本无外链、PDF 页幅、PNG 非空、重复生成确定性、成形计划骨架模式
用法：python3 forming-drafting-sample.py [--out /tmp/...]
"""
import json
import os
import sys

FIXTURE_DIR = os.path.dirname(os.path.abspath(__file__))
HOST_PYTHON = os.path.abspath(os.path.join(FIXTURE_DIR, "..", "..", "host", "python"))
if HOST_PYTHON not in sys.path:
    sys.path.insert(0, HOST_PYTHON)

import hmold_drafting as drafting
import hmold_forming_drawings as forming

EXPECTED_SHEETS = [
    ("01-die-assembly", "A1", 841.0, 594.0),
    ("02-process-layout", "A3", 420.0, 297.0),
    ("03-working-parts", "A2", 594.0, 420.0),
    ("04-parts-detail", "A2", 594.0, 420.0),
]
REQUIRED_LAYERS = ["FRAME", "TITLE", "OUTLINE", "HIDDEN", "CENTER", "DIM", "TEXT", "BOM",
                   "BALLOON", "TABLE", "SECTION", "DETAIL", "HATCH"]
CORE_LAYERS = ["FRAME", "TITLE", "OUTLINE", "DIM", "TEXT"]
REQUIRED_TEXTS = ["明细表", "孔表", "技术要求", "局部放大", "工作零件", "序号", "名称"]
PASSED = []
FAILED = []


def check(name, condition, detail=""):
    if condition:
        PASSED.append(name)
        print("  PASS " + name + ((" — " + str(detail)) if detail else ""))
    else:
        FAILED.append(name)
        print("  FAIL " + name + ((" — " + str(detail)) if detail else ""))


def dxf_info(path):
    try:
        import ezdxf

        document = ezdxf.readfile(path)
        modelspace = document.modelspace()
        texts = []
        layers = set()
        counts = {}
        insert_attribs = set()
        for entity in modelspace:
            entity_type = entity.dxftype()
            counts[entity_type] = counts.get(entity_type, 0) + 1
            layers.add(entity.dxf.layer)
            if entity_type in ("TEXT", "MTEXT"):
                texts.append(entity.dxf.text if entity_type == "TEXT" else entity.text)
            if entity_type == "INSERT":
                for attrib in entity.attribs:
                    insert_attribs.add(attrib.dxf.tag)
        block_atags = set()
        for block in document.blocks:
            for entity in block:
                if entity.dxftype() == "ATTDEF":
                    block_atags.add(entity.dxf.tag)
        return {"ok": True, "version": document.dxfversion,
                "insUnits": int(document.header.get("$INSUNITS", 0)),
                "layers": layers, "counts": counts, "texts": "\n".join(texts),
                "attribs": insert_attribs, "blockAttdefs": block_atags}
    except Exception as exc:
        return {"ok": False, "error": str(exc)[:300]}


def main(argv):
    out_dir = "/tmp/planb-hardware-mold-forming-drafting-fixture"
    index = 0
    while index < len(argv):
        if argv[index] == "--out" and index + 1 < len(argv):
            out_dir = argv[index + 1]
            index += 2
            continue
        index += 1
    out_dir = os.path.abspath(out_dir)
    print("形成模 P1 制图样例验收 · 输出目录 " + out_dir)
    result = forming.build_forming_drawings({
        "name": "formed-cover-sample",
        "outDir": out_dir,
        "formats": ["dxf", "svg", "pdf", "png"],
    })
    report = result.get("report") or {}
    sheets = report.get("sheets") or []
    check("样例生成成功", bool(result.get("ok")) and len(sheets) == 4,
          str(result.get("error") or "4 张图"))
    check("4 张图 id / 图幅 / 尺寸", len(sheets) == 4 and all(
        sheets[i]["id"] == EXPECTED_SHEETS[i][0]
        and sheets[i]["sheetSize"] == EXPECTED_SHEETS[i][1]
        and abs(float(sheets[i]["widthMm"]) - EXPECTED_SHEETS[i][2]) < 0.5
        and abs(float(sheets[i]["heightMm"]) - EXPECTED_SHEETS[i][3]) < 0.5
        for i in range(len(sheets))), "A1/A3/A2/A2")
    check("checks 汇总通过", all(report.get("checks", {}).get(key) for key in
                              ("dimPerSheetOk", "dimTotalOk", "layersOk", "dxfOk",
                               "svgNoScript", "pdfPageSizeOk")),
          json.dumps(report.get("checks"), ensure_ascii=False))
    dim_total = 0
    all_layers = set()
    for sheet in sheets:
        files = sheet.get("files") or {}
        info = dxf_info(files.get("dxf") or "")
        all_layers |= set(info.get("layers", set()))
        dim_total += int(info.get("counts", {}).get("DIMENSION", 0)) if info.get("ok") else 0
        check(sheet["id"] + " DXF R2010 / INSUNITS=4 / 核心图层 / DIMENSION",
              info.get("ok") and info.get("version") == "AC1024" and info.get("insUnits") == 4
              and int(info.get("counts", {}).get("DIMENSION", 0)) >= 4
              and set(CORE_LAYERS) <= info.get("layers", set()),
              "dims=" + str(info.get("counts", {}).get("DIMENSION")) + " layers="
              + str(len(info.get("layers", []))))
        check(sheet["id"] + " 标题栏/改版栏块属性",
              {"TITLE_NAME", "DWG_NO", "SCALE", "REV1_MARK", "REV1_DATE"} <= info.get("attribs", set())
              and len(info.get("blockAttdefs", set())) >= 20,
              "insert attribs=" + str(len(info.get("attribs", []))) + " attdefs="
              + str(len(info.get("blockAttdefs", []))))
        svg = drafting.inspect_svg(files.get("svg") or "")
        check(sheet["id"] + " SVG 无脚本/无外链可解析",
              svg.get("ok") and not svg.get("hasScript") and not svg.get("hasExternal")
              and svg.get("bytes", 0) > 5000, str(svg.get("bytes")) + " B")
        pdf = drafting.inspect_pdf(files.get("pdf") or "", sheet["widthMm"], sheet["heightMm"])
        check(sheet["id"] + " PDF 可打开且页幅正确", pdf.get("ok") and bool(pdf.get("pageSizeOk")),
              str(pdf.get("widthMm")) + "×" + str(pdf.get("heightMm")))
        png = drafting.inspect_png(files.get("png") or "", min_bytes=30000)
        check(sheet["id"] + " PNG 非空", png.get("ok"), str(png.get("bytes")) + " B")
    check("全模 DIMENSION ≥ 20", dim_total >= 20, "共 " + str(dim_total))
    check("GB 图层全集齐全", set(REQUIRED_LAYERS) <= all_layers,
          ",".join(sorted(set(REQUIRED_LAYERS) - all_layers)) or "13 个图层齐全")
    texts = ""
    balloons = 0
    section_entities = 0
    detail_entities = 0
    for sheet in sheets:
        info = dxf_info((sheet.get("files") or {}).get("dxf") or "")
        texts += info.get("texts", "")
        balloons += int(info.get("counts", {}).get("CIRCLE", 0)) if "BALLOON" in info.get("layers", set()) else 0
        section_entities += len([1 for layer in ["SECTION"] if layer in info.get("layers", set())])
        detail_entities += len([1 for layer in ["DETAIL"] if layer in info.get("layers", set())])
    check("表格/BOM/孔表/技术条件文本", all(item in texts for item in REQUIRED_TEXTS),
          ",".join(item for item in REQUIRED_TEXTS if item not in texts) or "全部存在")
    section_present = any("SECTION" in (dxf_info((sheet.get("files") or {}).get("dxf") or "").
                                        get("layers", set())) for sheet in sheets)
    detail_present = any("DETAIL" in (dxf_info((sheet.get("files") or {}).get("dxf") or "").
                                      get("layers", set())) for sheet in sheets)
    hatch_present = any("HATCH" in (dxf_info((sheet.get("files") or {}).get("dxf") or "").
                                    get("layers", set())) for sheet in sheets)
    check("件号气泡/剖视/局部放大/剖面线", balloons > 0 and section_present
          and detail_present and hatch_present,
          "balloonCircles=" + str(balloons) + " section=" + str(section_present)
          + " detail=" + str(detail_present) + " hatch=" + str(hatch_present))
    # 重复生成确定性
    out_dir2 = out_dir + "-repeat"
    result2 = forming.build_forming_drawings({"name": "formed-cover-sample", "outDir": out_dir2,
                                             "formats": ["dxf", "svg"]})
    report2 = result2.get("report") or {}
    sheets2 = report2.get("sheets") or []
    deterministic = (result2.get("ok") and len(sheets2) == len(sheets)
                     and all(sheets2[i]["dimCount"] == sheets[i]["dimCount"]
                             and sheets2[i]["entityCount"] == sheets[i]["entityCount"]
                             for i in range(len(sheets))))
    check("重复生成确定性（DIMENSION/实体数一致）", deterministic,
          " / ".join(str(sheet["dimCount"]) for sheet in sheets2))
    # 成形计划骨架模式
    plan_result = forming.build_forming_drawings({
        "name": "formed-cover-plan",
        "outDir": out_dir + "-plan",
        "formats": ["dxf"],
        "plan": {"name": "fixture-plan", "forming": {
            "punch": {"wMm": 180.0, "lMm": 110.0, "heightMm": 42.0, "cornerRadiusMm": 2.0,
                      "clearanceMm": 1.0},
            "die": {"wMm": 240.0, "lMm": 190.0, "heightMm": 55.0, "cavityDepthMm": 40.0,
                    "cavityWMm": 182.0, "cavityLMm": 112.0},
            "blankHolder": {"wMm": 230.0, "lMm": 180.0, "heightMm": 30.0,
                            "openingWMm": 184.0, "openingLMm": 114.0},
            "holes": [{"id": "H1", "xMm": -70.0, "yMm": 0.0, "diameterMm": 8.0,
                       "depthMm": 1.0, "purpose": "定位孔"}],
        }},
        "analysis": {"product": {"componentName": "下盖", "shell": {"nominalThicknessMm": 1.2}}},
    })
    plan_report = plan_result.get("report") or {}
    check("成形计划骨架模式可出图", bool(plan_result.get("ok"))
          and plan_report.get("mode") in ("plan", "plan-skeleton")
          and len(plan_report.get("sheets") or []) == 4,
          "mode=" + str(plan_report.get("mode")))
    check("成形分析壁厚风险警告", any("壁厚" in str(item) for item in (plan_result.get("warnings") or [])
                                  + (plan_report.get("warnings") or [])),
          "；".join((plan_result.get("warnings") or [])[:2]))
    print("")
    print("形成模 P1 制图样例验收：" + str(len(PASSED)) + " 通过 / " + str(len(FAILED)) + " 失败")
    if FAILED:
        for name in FAILED:
            print("  ✗ " + name)
        return 1
    return 0


if __name__ == "__main__":
    sys.exit(main(sys.argv[1:]))

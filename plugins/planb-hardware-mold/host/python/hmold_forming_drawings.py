"""
成形模 2D 图纸（P1 骨架 + 独立样例生成器）

复用 hmold_drafting.py 的 GB 图框/标题栏/图层/尺寸/表格/气泡/剖视与 DXF/SVG/PDF/PNG 输出，
生成 4 张成形模图纸：01 总装（俯视 + A-A 剖视）、02 工序/排样、03 工作零件、04 零件明细
成形计划与工作零件 STEP 由 P0/P1 后续接入；未提供时按独立样例几何出图并明确标注骨架模式

协议
    python3 hmold_forming_drawings.py --input request.json --output result.json
    request:  { name, outDir, design?, plan?, analysis?, partsDir?, assemblyStepPath?,
                formats?, timeoutMs?, sample? }
    result:   { ok, sheets, report, warnings, error }
    退出码 0 成功 / 1 可读错误 / 2 依赖缺失
"""
import json
import math
import os
import sys
import time
import traceback

try:
    import hmold_drafting as drafting
except ImportError:
    sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
    import hmold_drafting as drafting
from hmold_projection import draw_marking_table, draw_motion_table, projection_sources

SCHEMA_REPORT = "planb-hardware-mold/forming-drawings-report/v1"
SCHEMA_RESULT = "planb-hardware-mold/forming-drawings/v1"
EXIT_OK = 0
EXIT_ERROR = 1
EXIT_DEPENDENCY = 2
DEFAULT_TIMEOUT_MS = 300000

SHEET_DEFS = [
    {"id": "01-die-assembly", "title": "成形模总装图", "sheetSize": "A1",
     "drawingNo": "HM-FORM-01", "fileBase": "01-成形模总装图"},
    {"id": "02-process-layout", "title": "成形工序与排样图", "sheetSize": "A3",
     "drawingNo": "HM-FORM-02", "fileBase": "02-成形工序与排样图"},
    {"id": "03-working-parts", "title": "工作零件图（拉深凸模/凹模/压边圈）", "sheetSize": "A2",
     "drawingNo": "HM-FORM-03", "fileBase": "03-工作零件图"},
    {"id": "04-parts-detail", "title": "零件明细与技术条件", "sheetSize": "A2",
     "drawingNo": "HM-FORM-04", "fileBase": "04-零件明细与技术条件"},
]

SAMPLE_PLATES = [
    {"id": "1", "code": "HM-FORM-101", "name": "下模座", "thicknessMm": 45.0, "wMm": 400.0, "lMm": 315.0,
     "material": "Q235", "hardness": "正火", "spec": "400×315×45", "role": "lower-shoe"},
    {"id": "2", "code": "HM-FORM-102", "name": "下垫板", "thicknessMm": 15.0, "wMm": 315.0, "lMm": 250.0,
     "material": "45#", "hardness": "HRC28-32", "spec": "315×250×15", "role": "lower-backing"},
    {"id": "3", "code": "HM-FORM-103", "name": "拉深凹模", "thicknessMm": 60.0, "wMm": 250.0, "lMm": 200.0,
     "material": "Cr12MoV", "hardness": "HRC60-62", "spec": "250×200×60", "role": "die"},
    {"id": "4", "code": "HM-FORM-104", "name": "压边圈", "thicknessMm": 35.0, "wMm": 240.0, "lMm": 190.0,
     "material": "Cr12MoV", "hardness": "HRC58-60", "spec": "240×190×35", "role": "blank-holder"},
    {"id": "5", "code": "HM-FORM-105", "name": "上固定板", "thicknessMm": 30.0, "wMm": 315.0, "lMm": 250.0,
     "material": "45#", "hardness": "HRC28-32", "spec": "315×250×30", "role": "upper-holder"},
    {"id": "6", "code": "HM-FORM-106", "name": "上垫板", "thicknessMm": 15.0, "wMm": 315.0, "lMm": 250.0,
     "material": "45#", "hardness": "HRC28-32", "spec": "315×250×15", "role": "upper-backing"},
    {"id": "7", "code": "HM-FORM-107", "name": "上模座", "thicknessMm": 40.0, "wMm": 400.0, "lMm": 315.0,
     "material": "Q235", "hardness": "正火", "spec": "400×315×40", "role": "upper-shoe"},
]
SAMPLE_PUNCH = {"wMm": 182.0, "lMm": 108.0, "heightMm": 45.0, "cornerRadiusMm": 2.0,
                "material": "Cr12MoV", "hardness": "HRC60-62", "drawDepthMm": 45.0,
                "clearanceMm": 1.0}
SAMPLE_BLANK = {"lengthMm": 240.0, "widthMm": 162.0, "thicknessMm": 1.0,
                "material": "SPCC", "utilizationPct": 68.4}
SAMPLE_HOLES = [
    {"id": "H1", "xMm": -80.0, "yMm": -52.0, "diameterMm": 8.0, "depthMm": 1.0, "purpose": "定位孔"},
    {"id": "H2", "xMm": 80.0, "yMm": -52.0, "diameterMm": 8.0, "depthMm": 1.0, "purpose": "定位孔"},
    {"id": "H3", "xMm": -80.0, "yMm": 52.0, "diameterMm": 8.0, "depthMm": 1.0, "purpose": "定位孔"},
    {"id": "H4", "xMm": 80.0, "yMm": 52.0, "diameterMm": 8.0, "depthMm": 1.0, "purpose": "定位孔"},
    {"id": "H5", "xMm": 0.0, "yMm": -38.0, "diameterMm": 12.0, "depthMm": 1.0, "purpose": "安装孔"},
    {"id": "H6", "xMm": 0.0, "yMm": 38.0, "diameterMm": 12.0, "depthMm": 1.0, "purpose": "安装孔"},
]
SAMPLE_BOUNDARIES = [
    "本图为独立样例图纸：几何为规则化样例，不代表目标件实际模具",
    "尺寸为参考尺寸，不是经审签的正式模具图；材料、热处理、公差与表面粗糙度需工艺评审确认",
    "未做冲压仿真、回弹补偿、模具应力与疲劳校核；拉深系数、压边力与拉深力按解析式计算",
    "图纸标准按 GB/T 14689 图幅、GB/T 14691 字体、GB/T 1804 未注公差组织，采购前核对最新标准版本",
]


class FormingDrawingsError(RuntimeError):
    """
    可读的成形模图纸错误
    """


def finite(value, fallback=0.0):
    return drafting.finite(value, fallback)


def round_number(value, digits=2):
    return drafting.round_number(value, digits)


def format_mm(value, digits=1):
    return drafting.format_mm(value, digits)


def format_int(value):
    return drafting.format_int(value)


def ensure_directory(path):
    return drafting.ensure_directory(path)


def read_json(path):
    return drafting.read_json(path)


def write_json(path, payload):
    return drafting.write_json(path, payload)


def notify(message):
    try:
        print("[hardware-mold] " + str(message), file=sys.stderr)
    except Exception:
        pass


def build_sample_context():
    """
    独立样例上下文：板叠、拉深凸凹模、压边圈、冲孔凸模、毛坯与孔表，供 4 张样例图共用
    """
    punch = dict(SAMPLE_PUNCH)
    blank = dict(SAMPLE_BLANK)
    plates = [dict(plate) for plate in SAMPLE_PLATES]
    total_thickness = sum(finite(plate.get("thicknessMm")) for plate in plates)
    stack = []
    z = 0.0
    order = ["1", "2", "3", "4", "5", "6", "7"]
    by_id = {plate["id"]: plate for plate in plates}
    for plate_id in order:
        plate = by_id[plate_id]
        thickness = finite(plate.get("thicknessMm"))
        entry = dict(plate)
        entry["z0Mm"] = z
        entry["z1Mm"] = z + thickness
        stack.append(entry)
        z += thickness
    guide_diameter = 32.0
    guide_count = 4
    guide_inset = guide_diameter / 2.0 + 18.0
    guides = [
        {"xMm": -(400.0 / 2.0 - guide_inset), "yMm": -(315.0 / 2.0 - guide_inset),
         "diameterMm": guide_diameter, "bushingMm": 45.0},
        {"xMm": 400.0 / 2.0 - guide_inset, "yMm": -(315.0 / 2.0 - guide_inset),
         "diameterMm": guide_diameter, "bushingMm": 45.0},
        {"xMm": -(400.0 / 2.0 - guide_inset), "yMm": 315.0 / 2.0 - guide_inset,
         "diameterMm": guide_diameter, "bushingMm": 45.0},
        {"xMm": 400.0 / 2.0 - guide_inset, "yMm": 315.0 / 2.0 - guide_inset,
         "diameterMm": guide_diameter, "bushingMm": 45.0},
    ]
    screws = [
        {"xMm": -150.0, "yMm": 120.0, "diameterMm": 10.0},
        {"xMm": 150.0, "yMm": 120.0, "diameterMm": 10.0},
        {"xMm": -150.0, "yMm": -120.0, "diameterMm": 10.0},
        {"xMm": 150.0, "yMm": -120.0, "diameterMm": 10.0},
    ]
    dowels = [
        {"xMm": 0.0, "yMm": 140.0, "diameterMm": 8.0},
        {"xMm": 0.0, "yMm": -140.0, "diameterMm": 8.0},
    ]
    return {
        "name": "formed-cover-sample",
        "targetName": "下盖（热仿真简化实体，按钣金冲压/深拉深假设）",
        "plates": plates,
        "stack": stack,
        "totalThicknessMm": total_thickness,
        "punch": punch,
        "blank": blank,
        "holes": [dict(hole) for hole in SAMPLE_HOLES],
        "guides": guides,
        "screws": screws,
        "dowels": dowels,
        "die": {"wMm": 250.0, "lMm": 200.0, "heightMm": 60.0, "cavityDepthMm": 46.0,
                "cavityWMm": 184.0, "cavityLMm": 110.0, "material": "Cr12MoV",
                "hardness": "HRC60-62"},
        "blankHolder": {"wMm": 240.0, "lMm": 190.0, "heightMm": 35.0,
                        "openingWMm": 186.0, "openingLMm": 112.0,
                        "material": "Cr12MoV", "hardness": "HRC58-60"},
        "press": {"tonnageT": 160.0, "model": "J23-160"},
        "material": "SPCC 1.0 mm",
        "thicknessMm": finite(blank.get("thicknessMm"), 1.0),
        "drawDepthMm": finite(punch.get("drawDepthMm"), 45.0),
        "sample": True,
    }


def build_sample_solids(warnings):
    """
    样例工作零件实体：cadquery/OCP 可用时生成真实实体供 HLR；不可用返回 None 由图纸退化
    """
    try:
        import cadquery as cq
    except ImportError:
        warnings.append("缺少三维几何组件，工作零件图按参数化轮廓绘制（无真实投影）")
        return None
    try:
        punch = cq.Workplane("XY").rect(SAMPLE_PUNCH["wMm"], SAMPLE_PUNCH["lMm"]).extrude(
            SAMPLE_PUNCH["heightMm"]).val()
        die_block = cq.Workplane("XY").rect(250.0, 200.0).extrude(60.0)
        die = die_block.faces(">Z").workplane().rect(184.0, 110.0).cutBlind(-46.0).val()
        holder_block = cq.Workplane("XY").rect(240.0, 190.0).extrude(35.0)
        blank_holder = holder_block.faces(">Z").workplane().rect(186.0, 112.0).cutThruAll().val()
        pierce = cq.Workplane("XY").circle(6.0).extrude(60.0).val()
        return {"punch": punch, "die": die, "blankHolder": blank_holder,
                "piercePunch": pierce, "ok": True}
    except Exception as exc:
        warnings.append("样例工作零件实体生成失败，03 图按参数化轮廓绘制：" + str(exc)[:160])
        return None


def sheet_meta(ctx, sheet, material="", weight=""):
    meta = drafting.default_meta(ctx["name"], sheet, material=material, weight=weight,
                                drawing_no=sheet.drawing_no)
    return meta


def build_assembly_sheet(ctx):
    sheet_def = SHEET_DEFS[0]
    sheet = drafting.Sheet(sheet_def["id"], sheet_def["title"], sheet_def["sheetSize"],
                           sheet_def["drawingNo"], 1, len(SHEET_DEFS), "见视图")
    sheet.file_base = sheet_def.get("fileBase", "")
    sheet.draw_frame()
    sheet.draw_revision_block([{"mark": "A", "count": "1", "zone": "B3",
                                "date": time.strftime("%Y-%m-%d"), "sign": "iuniva", "note": "参考图"}])
    sheet.draw_title_block(sheet_meta(ctx, sheet, material=ctx["material"], weight="—"))
    plates = ctx["stack"]
    total_height = finite(ctx["totalThicknessMm"])
    base_width = finite(ctx.get("baseWidthMm"), 400.0)
    base_length = finite(ctx.get("baseLengthMm"), 315.0)

    # 俯视图：板叠外框、导柱导套、螺钉、销、毛坯/凸模/凹模/压边圈与件号气泡
    top_box = {"x": 36.0, "y": 335.0, "w": 400.0, "h": 232.0}
    scale, _label = drafting.fit_scale(base_width, base_length,
                                       top_box["w"] - 40.0, top_box["h"] - 36.0)
    mapper = drafting.make_mapper((-base_width / 2.0, -base_length / 2.0),
                                  (base_width / 2.0, base_length / 2.0),
                                  top_box["x"] + (top_box["w"] - base_width * scale) / 2.0,
                                  top_box["y"] + 14.0, scale)
    sheet.active_scale = scale
    corner = drafting.map_point(mapper, -base_width / 2.0, -base_length / 2.0)
    sheet.rect("OUTLINE", corner[0], corner[1], base_width * scale, base_length * scale)
    upper = next((plate for plate in plates if plate.get("role") == "upper-shoe"), None)
    upper_w = finite((upper or {}).get("wMm"), 315.0)
    upper_l = finite((upper or {}).get("lMm"), 250.0)
    upper_corner = drafting.map_point(mapper, -upper_w / 2.0, -upper_l / 2.0)
    sheet.rect("OUTLINE", upper_corner[0], upper_corner[1], upper_w * scale, upper_l * scale)
    blank_corner = drafting.map_point(mapper, -ctx["blank"]["lengthMm"] / 2.0,
                                      -ctx["blank"]["widthMm"] / 2.0)
    sheet.rect("HIDDEN", blank_corner[0], blank_corner[1],
               ctx["blank"]["lengthMm"] * scale, ctx["blank"]["widthMm"] * scale)
    if ctx.get("workingSolids", {}).get("punch"):
        draw_working_outline(sheet, mapper, ctx["workingSolids"]["punch"])
    else:
        punch_corner = drafting.map_point(mapper, -ctx["punch"]["wMm"] / 2.0, -ctx["punch"]["lMm"] / 2.0)
        sheet.rect("PROFILE", punch_corner[0], punch_corner[1],
                   ctx["punch"]["wMm"] * scale, ctx["punch"]["lMm"] * scale)
    die_corner = drafting.map_point(mapper, -ctx["die"]["wMm"] / 2.0, -ctx["die"]["lMm"] / 2.0)
    sheet.rect("PROFILE", die_corner[0], die_corner[1],
               ctx["die"]["wMm"] * scale, ctx["die"]["lMm"] * scale)
    for guide in ctx["guides"]:
        center = drafting.map_point(mapper, guide["xMm"], guide["yMm"])
        sheet.circle("OUTLINE", center[0], center[1], guide["diameterMm"] / 2.0 * scale)
        sheet.circle("HIDDEN", center[0], center[1], guide["bushingMm"] / 2.0 * scale)
        sheet.center_cross(center[0], center[1], max(4.0, guide["bushingMm"] * scale * 0.6))
    for screw in ctx["screws"]:
        center = drafting.map_point(mapper, screw["xMm"], screw["yMm"])
        sheet.circle("CENTER", center[0], center[1], max(0.5, screw["diameterMm"] * scale * 0.9))
    for dowel in ctx["dowels"]:
        center = drafting.map_point(mapper, dowel["xMm"], dowel["yMm"])
        sheet.circle("CENTER", center[0], center[1], max(0.5, dowel["diameterMm"] * scale * 0.8))
    for number, sign in [(1, -1), (len(plates), 1)]:
        target = drafting.map_point(mapper, sign * base_width / 2, sign * base_length / 2)
        sheet.balloon(number, target, (target[0] + sign * 12, target[1] + sign * 7), radius=4)
    top_edge_y = drafting.map_point(mapper, 0.0, base_length / 2.0)[1]
    sheet.dim_h(drafting.map_point(mapper, -base_width / 2.0, 0.0)[0],
                drafting.map_point(mapper, base_width / 2.0, 0.0)[0],
                top_edge_y + 8.0, top_edge_y + 2.0, base_width, format_mm(base_width, 0))
    sheet.dim_v(drafting.map_point(mapper, 0.0, -base_length / 2.0)[1],
                drafting.map_point(mapper, 0.0, base_length / 2.0)[1],
                top_box["x"] + 12.0, top_box["x"] + 6.0, base_length, format_mm(base_length, 0))
    if len(ctx["guides"]) >= 3:
        guide_span_x = abs(ctx["guides"][1]["xMm"] - ctx["guides"][0]["xMm"])
        guide_span_y = abs(ctx["guides"][2]["yMm"] - ctx["guides"][0]["yMm"])
        sheet.dim_v(drafting.map_point(mapper, ctx["guides"][0]["xMm"], ctx["guides"][0]["yMm"])[1],
                    drafting.map_point(mapper, ctx["guides"][2]["xMm"], ctx["guides"][2]["yMm"])[1],
                    drafting.map_point(mapper, -base_width / 2.0, 0.0)[0] + 14.0,
                    drafting.map_point(mapper, -base_width / 2.0, 0.0)[0] + 4.0,
                    guide_span_y, "导柱距 " + format_mm(guide_span_y, 1))
    sheet.leader(drafting.map_point(mapper, 0.0, 0.0),
                 drafting.map_point(mapper, 0.0, -40.0),
                 drafting.map_point(mapper, 55.0, -70.0),
                 "毛坯 " + format_mm(ctx["blank"]["lengthMm"], 1) + "×"
                 + format_mm(ctx["blank"]["widthMm"], 1) + "（虚线）", size=2.1)
    sheet.view_label(top_box["x"] + top_box["w"] / 2.0, top_box["y"] - 2.0,
                     "俯视图", "板叠 / 导柱导套 / 毛坯 / 拉深凸凹模 / 压边圈")

    # A-A 剖视：横向为模具宽度 X，纵向为板厚 Z
    section_box = {"x": 36.0, "y": 92.0, "w": 400.0, "h": 228.0}
    section_scale, _section_label = drafting.fit_scale(base_width, total_height,
                                                       section_box["w"] - 80.0,
                                                       section_box["h"] - 46.0)
    sheet.active_scale = section_scale
    section_mapper = drafting.make_mapper((-base_width / 2.0, 0.0),
                                          (base_width / 2.0, total_height),
                                          section_box["x"] + (section_box["w"] - base_width * section_scale) / 2.0,
                                          section_box["y"] + 26.0, section_scale)
    section_left = drafting.map_point(section_mapper, -base_width / 2.0, 0.0)[0]
    # 截面取自逐件实体，避免把中空工作件及板间运动空隙填实。
    files = ctx.get("sectionFiles", {})
    required = [plate["id"] for plate in plates] + ["punch-draw"]
    actual = all(part_id in files for part_id in required)
    if actual:
        import cadquery as cq

        plane = cq.Face.makePlane(basePnt=(0, 0, 0), dir=(0, 1, 0))
        for index, part_id in enumerate(required + ["ejector", "ejector-pin-1"]):
            if part_id not in files:
                continue
            body = drafting.load_step_shape(files[part_id])
            for face in body.intersect(plane).Faces():
                loops = []
                for wire in face.Wires():
                    points, _ = wire.sample(0.01)
                    loop = [drafting.map_point(section_mapper, point.x, point.z) for point in points]
                    if len(loop) >= 3:
                        sheet.polyline("OUTLINE", loop, True)
                        loops.append(loop)
                if loops:
                    sheet.hatch(loops, spacing=2.6 + index % 3 * 0.4, angle=45 if index % 2 else -45)
    for plate in plates:
        bottom = drafting.map_point(section_mapper, -plate["wMm"] / 2, plate["z0Mm"])
        top = drafting.map_point(section_mapper, plate["wMm"] / 2, plate["z1Mm"])
        if not actual:
            sheet.rect("OUTLINE", *bottom, top[0] - bottom[0], top[1] - bottom[1])
            sheet.hatch([[bottom, (top[0], bottom[1]), top, (bottom[0], top[1])]], spacing=2.6)
        sheet.dim_v(bottom[1], top[1], section_left - 12.0, bottom[0],
                    plate["thicknessMm"], format_mm(plate["thicknessMm"], 3), size=2.4)
    total_bottom = drafting.map_point(section_mapper, -base_width / 2.0, 0.0)
    total_top = drafting.map_point(section_mapper, -base_width / 2.0, total_height)
    sheet.dim_v(total_bottom[1], total_top[1], section_left - 30.0, section_left - 22.0,
                total_height, "总高 " + format_mm(total_height, 1), size=2.6)
    sheet.dim_h(drafting.map_point(section_mapper, -base_width / 2.0, 0.0)[0],
                drafting.map_point(section_mapper, base_width / 2.0, 0.0)[0],
                section_box["y"] + 4.0, section_box["y"] + 10.0, base_width,
                "模架宽 " + format_mm(base_width, 0))
    sheet.view_label(section_box["x"] + section_box["w"] / 2.0, section_box["y"] - 2.0,
                     "A-A 中央断面" if actual else "板叠外形示意", "板叠自下而上 / 冲压方向 -Z")
    sheet.section_line(drafting.map_point(mapper, -base_width / 2 - 6, 0),
                       drafting.map_point(mapper, base_width / 2 + 6, 0), "A", direction=(0, 1))

    # BOM、技术参数与技术条件
    bom_rows = ctx.get("bom_rows") or []
    sheet.bom_table(456.0, 574.0, bom_rows, heading="明细表 / BOM",
                    row_height=4.0, font_size=1.7)
    draw_marking_table(sheet, ctx.get("marking"), 456.0, 359.0, 10)
    draw_motion_table(sheet, ctx.get("motion"), 665.0, 359.0, forming=True)
    sheet.draw_table(665.0, 574.0, [{"title": "技术参数", "width": 54.0},
                                    {"title": "数值", "width": 96.0}],
                     [["拉深深度", format_mm(ctx["drawDepthMm"], 1) + " mm"],
                      ["单边间隙", format_mm(ctx["punch"]["clearanceMm"], 2) + " mm"],
                      ["导柱总长", format_mm(ctx["guideMotion"].get("postTopZmm", 0) - (ctx["guides"][0].get("z0Mm", 0) if ctx.get("guides") else 0), 3) + " mm"],
                      ["上止点有效啮合", format_mm(ctx["motion"].get("guideMotion", {}).get("topEngagementMm", 0), 3) + " mm"],
                      ["最低有效啮合", format_mm(ctx["guideMotion"].get("minimumEngagementMm", 0), 3) + " mm"],
                      ["压力机", str(ctx["press"]["model"]) + " / "
                       + format_mm(ctx["press"]["tonnageT"], 0) + " T"],
                      ["闭合高度", format_mm(ctx["totalThicknessMm"], 1) + " mm"],
                      ["导套 / 弹簧", f"{len(ctx.get('bushings', []))} 件 / {len(ctx.get('springs', []))} 件"]],
                     row_height=5.0, header_height=7.0, heading="技术参数", font_size=2.0)
    notes = [
        "1. 未注公差按 GB/T 1804-m；未注表面粗糙度 Ra3.2，工作型面 Ra0.8。",
        "2. 拉深凸模与凹模单边间隙 " + format_mm(ctx["punch"]["clearanceMm"], 2)
        + " mm，拉深深度 " + format_mm(ctx["drawDepthMm"], 1) + " mm。",
        "3. 压边间隙按实际板厚核对，压边力与弹簧预压量须按载荷曲线复核。",
        "4. 俯视外形及毛坯按包络示意。断面仅示模板及工作件，省略非中央导向和紧固件。",
        "5. 正式开模前须核对实际料厚、毛坯、拉深方向和顶出空间。",
    ]
    sheet.notes_box(456.0, 270.0, 360.0, 90.0, "技术要求", notes, base_size=2.0)
    return sheet


def draw_working_outline(sheet, mapper, body):
    """
    工位俯视只投影凸模直壁定位面，实际工作面由仰视图表示
    """
    curve = drafting.hlr_project([body], "top", deflection=0.01, with_hidden=False)["visible"]
    for start, end in curve["lines"]:
        sheet.line("PROFILE", *drafting.map_point(mapper, *start), *drafting.map_point(mapper, *end))
    for cx, cy, radius in curve["circles"]:
        sheet.circle("PROFILE", *drafting.map_point(mapper, cx, cy), radius * mapper["s"])
    for cx, cy, radius, start, end in curve["arcs"]:
        sheet.arc("PROFILE", *drafting.map_point(mapper, cx, cy), radius * mapper["s"], start, end)
    for points in curve["polylines"]:
        sheet.polyline("PROFILE", [drafting.map_point(mapper, *point) for point in points])


def draw_formed_process(ctx, sheet):
    import cadquery as cq

    product = ctx["workingSolids"]["product"]
    reference = sheet.draw_hlr_view([product], "top", {"x": 38, "y": 190, "w": 278, "h": 200},
                                    "成形件俯视图", "原点为外包络中心，向右为 +X，向上为 +Y", with_hidden=False)
    if not reference:
        raise FormingDrawingsError("无法从成形件 STEP 投影后冲孔及工作面。")
    mapper = reference["mapper"]
    scale = mapper["s"]
    sheet.active_scale = scale
    x, y = mapper["x"], mapper["y"]
    w, h = mapper["widthMm"], mapper["heightMm"]
    sheet.center_cross(*drafting.map_point(mapper, 0, 0), 6)
    sheet.dim_h(x, x+w, y-8, y, w/scale, format_mm(w/scale, 4), size=2.6)
    sheet.dim_v(y, y+h, x-9, x, h/scale, format_mm(h/scale, 4), size=2.6)
    surface = ctx["workingFaces"]
    for hole in surface["piercings"]:
        center = drafting.map_point(mapper, hole["xMm"], hole["yMm"])
        sheet.center_cross(*center, max(3, min(hole["widthMm"], hole["heightMm"])*scale*1.2))
        sheet.text("TEXT", center[0]+2, center[1]+2, hole["id"], 2.2)
    # 剖切优先穿过压筋或凸台。工作型面局部截取后投影，避免长柄影响工作段比例。
    punch, ejector = (ctx["workingSolids"][k] for k in ("punch", "ejector"))
    bbox = product.BoundingBox()
    reliefs = [loop for face in punch.Faces() if face.geomType() == "PLANE" and face.normalAt().z < -0.9999
               for loop in face.innerWires()]
    cy = 0.0
    if reliefs:
        bounds = max(reliefs, key=lambda loop: loop.Length()).BoundingBox()
        cy = bounds.center.y
        low = drafting.map_point(mapper, bounds.xmin, bounds.ymin)
        high = drafting.map_point(mapper, bounds.xmax, bounds.ymax)
        sheet.dim_h(low[0], high[0], y+h+8, high[1], bounds.xlen, format_mm(bounds.xlen, 4), size=2.4)
        sheet.dim_v(low[1], high[1], x+w+8, high[0], bounds.ylen, format_mm(bounds.ylen, 4), size=2.4)
    plane = cq.Face.makePlane(basePnt=(0, cy, 0), dir=(0, 1, 0))
    window = cq.Workplane("XY", origin=(0, 0, bbox.center.z)).box(bbox.xlen+4, bbox.ylen+4, bbox.zlen+10).val()
    cuts = [body.intersect(window).intersect(plane) for body in (punch, ejector, product)]
    section = [face for cut in cuts for face in cut.Faces()]
    sec = sheet.draw_hlr_view(section, "front", {"x": 38, "y": 75, "w": 278, "h": 98},
                              "B-B 工作型面剖视", "凸模、制品与顶件块，剖切 Y = " + format_mm(cy, 4) + " mm",
                              with_hidden=False, margin=12)
    if not sec:
        raise FormingDrawingsError("无法从凸模、制品及顶件块生成工作型面剖面。")
    sy = drafting.map_point(mapper, 0, cy)[1]
    sheet.section_line((x-3, sy), (x+w+3, sy), "B")
    m = sec["mapper"]
    sheet.active_scale = m["s"]
    for index, cut in enumerate(cuts):
        for face in cut.Faces():
            loops = []
            for wire in face.Wires():
                points, _ = wire.sample(0.01)
                loops.append([drafting.map_point(m, point.x, point.z) for point in points])
            sheet.hatch(loops, spacing=1.6 if index == 2 else 3.5, angle=(45, -45, 60)[index])
    profile = cuts[2].BoundingBox()
    left, bottom = drafting.map_point(m, profile.xmin, profile.zmin)
    right, top = drafting.map_point(m, profile.xmax, profile.zmax)
    sheet.dim_v(bottom, top, right+7, right, profile.zlen, format_mm(profile.zlen, 4), size=2.5)
    sheet.dim_h(left, right, m["y"]-6, bottom, profile.xlen, format_mm(profile.xlen, 4), size=2.5)
    blank = ctx["blank"]
    rows = [
        ["材料", ctx["material"]], ["名义料厚", format_mm(blank["thicknessMm"], 4)],
        ["毛坯估算", format_mm(blank["lengthMm"], 2) + " × " + format_mm(blank["widthMm"], 2)],
        ["拉深深度", format_mm(ctx["drawDepthMm"], 4)],
        ["实测单边间隙", format_mm(surface["measuredSideMm"], 4)],
        ["最小型面间隙", format_mm(surface["measuredBottomMm"], 4)],
        ["后冲开口", str(len(surface["piercings"])) + " 处，见 04 孔表"],
    ]
    sheet.draw_table(335, 397, [{"title": "工序参数", "width": 80}, {"title": "尺寸 / mm", "width": 145}],
                     rows, row_height=8, header_height=9, heading="拉深工位", font_size=2.6)
    sheet.draw_hlr_view([product], "iso", {"x": 335, "y": 181, "w": 220, "h": 135},
                        "成形制品", "等轴测参考", with_hidden=False)
    sheet.notes_box(335, 161, 225, 55, "工序说明", [
        "底孔按成形后冲处理，剖面显示最终制品，拉深时孔位封料。",
        "异形孔按制品三维轮廓配作，孔表列轮廓外包尺寸。",
        "毛坯按面积估算，局部减薄与回弹须试模确认。后冲模另行设计。",
    ], base_size=2.1)
    return sheet


def build_process_sheet(ctx):
    sheet_def = SHEET_DEFS[1]
    if ctx.get("workingFaces"):
        sheet_def = {**sheet_def, "sheetSize": "A2", "title": "成形工序与型面剖视图"}
    sheet = drafting.Sheet(sheet_def["id"], sheet_def["title"], sheet_def["sheetSize"],
                           sheet_def["drawingNo"], 2, len(SHEET_DEFS), "见视图")
    sheet.file_base = sheet_def.get("fileBase", "")
    sheet.draw_frame()
    sheet.draw_revision_block([{"mark": "A", "count": "1", "zone": "A2",
                                "date": time.strftime("%Y-%m-%d"), "sign": "iuniva", "note": "参考图"}])
    sheet.draw_title_block(sheet_meta(ctx, sheet, material=ctx["material"], weight="—"))
    if ctx.get("workingFaces"):
        return draw_formed_process(ctx, sheet)
    blank = ctx["blank"]
    punch = ctx["punch"]
    notes = [
        "1. 展开毛坯按规则化中面展开估算，弯曲/拉深圆角与回弹补偿未计入；正式开模需 P2 展开与试模修正。",
        "2. 孔在成形后冲，孔位以拉深件内腔基准标注；修边余量按经验取 4–6 mm。",
        "3. 材料利用率 = 毛坯面积 / 条料面积，仅作估算，不含搭边、料头与废料带。",
        "4. 分析未识别整圆孔：本工序免冲孔，修边/翻边后按产品图确认是否需要补孔。",
    ]
    sheet.notes_box(40.0, 284.0, 360.0, 46.0, "工序说明", notes, base_size=1.9)

    blank_box = {"x": 40.0, "y": 112.0, "w": 200.0, "h": 126.0}
    scale, _label = drafting.fit_scale(blank["lengthMm"], blank["widthMm"],
                                       blank_box["w"] - 30.0, blank_box["h"] - 34.0)
    mapper = drafting.make_mapper((-blank["lengthMm"] / 2.0, -blank["widthMm"] / 2.0),
                                  (blank["lengthMm"] / 2.0, blank["widthMm"] / 2.0),
                                  blank_box["x"] + (blank_box["w"] - blank["lengthMm"] * scale) / 2.0,
                                  blank_box["y"] + 20.0, scale)
    sheet.active_scale = scale
    outline = [(-blank["lengthMm"] / 2.0, -blank["widthMm"] / 2.0),
               (blank["lengthMm"] / 2.0, -blank["widthMm"] / 2.0),
               (blank["lengthMm"] / 2.0, blank["widthMm"] / 2.0),
               (-blank["lengthMm"] / 2.0, blank["widthMm"] / 2.0)]
    sheet.polyline("OUTLINE", [drafting.map_point(mapper, point[0], point[1]) for point in outline], True)
    trim_outline = [(-blank["lengthMm"] / 2.0 + 5.0, -blank["widthMm"] / 2.0 + 4.0),
                    (blank["lengthMm"] / 2.0 - 5.0, -blank["widthMm"] / 2.0 + 4.0),
                    (blank["lengthMm"] / 2.0 - 5.0, blank["widthMm"] / 2.0 - 4.0),
                    (-blank["lengthMm"] / 2.0 + 5.0, blank["widthMm"] / 2.0 - 4.0)]
    sheet.polyline("HIDDEN", [drafting.map_point(mapper, point[0], point[1]) for point in trim_outline], True)
    if ctx.get("workingSolids", {}).get("punch"):
        draw_working_outline(sheet, mapper, ctx["workingSolids"]["punch"])
    else:
        punch_outline = [(-punch["wMm"] / 2.0, -punch["lMm"] / 2.0),
                         (punch["wMm"] / 2.0, -punch["lMm"] / 2.0),
                         (punch["wMm"] / 2.0, punch["lMm"] / 2.0),
                         (-punch["wMm"] / 2.0, punch["lMm"] / 2.0)]
        sheet.polyline("PROFILE", [drafting.map_point(mapper, point[0], point[1]) for point in punch_outline], True)
    for hole in ctx["holes"]:
        center = drafting.map_point(mapper, hole["xMm"], hole["yMm"])
        sheet.circle("PROFILE", center[0], center[1], hole["diameterMm"] / 2.0 * scale)
        sheet.center_cross(center[0], center[1], max(3.0, hole["diameterMm"] * scale * 1.2))
    sheet.dim_h(drafting.map_point(mapper, -blank["lengthMm"] / 2.0, 0.0)[0],
                drafting.map_point(mapper, blank["lengthMm"] / 2.0, 0.0)[0],
                blank_box["y"] + 8.0, blank_box["y"] + 14.0, blank["lengthMm"],
                "毛坯长 " + format_mm(blank["lengthMm"], 1))
    sheet.dim_v(drafting.map_point(mapper, 0.0, -blank["widthMm"] / 2.0)[1],
                drafting.map_point(mapper, 0.0, blank["widthMm"] / 2.0)[1],
                blank_box["x"] + 10.0, blank_box["x"] + 4.0, blank["widthMm"],
                "毛坯宽 " + format_mm(blank["widthMm"], 1))
    holes = ctx.get("holes") or []
    blank_top_y = drafting.map_point(mapper, 0.0, blank["widthMm"] / 2.0)[1]
    if len(holes) >= 2:
        first_hole = holes[0]
        second_hole = holes[1]
        hole_span = abs(second_hole["xMm"] - first_hole["xMm"])
        sheet.dim_h(drafting.map_point(mapper, first_hole["xMm"], 0.0)[0],
                    drafting.map_point(mapper, second_hole["xMm"], 0.0)[0],
                    blank_top_y + 8.0, blank_top_y + 2.0, hole_span,
                    "孔距 " + format_mm(hole_span, 1))
    else:
        punch_span = finite(ctx["punch"].get("wMm"), blank["lengthMm"] * 0.7)
        sheet.dim_h(drafting.map_point(mapper, -punch_span / 2.0, 0.0)[0],
                    drafting.map_point(mapper, punch_span / 2.0, 0.0)[0],
                    blank_top_y + 8.0, blank_top_y + 2.0, punch_span,
                    "拉深凸模宽 " + format_mm(punch_span, 1))
    sheet.view_label(blank_box["x"] + blank_box["w"] / 2.0, blank_box["y"] - 2.0,
                     "展开毛坯图", "冲孔/修边位置（成形后冲）")
    if holes:
        hole = holes[4] if len(holes) > 4 else holes[0]
        center = drafting.map_point(mapper, hole["xMm"], hole["yMm"])
        sheet.leader((center[0], center[1]), (center[0] + 18.0, center[1] + 14.0),
                     (center[0] + 36.0, center[1] + 16.0),
                     "Φ" + format_mm(hole["diameterMm"], 1) + " 冲孔（成形后冲）", size=2.1)
    sheet.leader(drafting.map_point(mapper, 0.0, -blank["widthMm"] / 2.0 + 4.0),
                 drafting.map_point(mapper, 0.0, -blank["widthMm"] / 2.0 + 12.0),
                 drafting.map_point(mapper, 50.0, -blank["widthMm"] / 2.0 + 26.0),
                 "修边线（余量 4–6 mm）", size=2.1)

    process_box = {"x": 250.0, "y": 150.0, "w": 140.0, "h": 87.0}
    depth = ctx["drawDepthMm"]
    process_scale, ratio = drafting.fit_scale(punch["wMm"], depth, 88, 53)
    sheet.active_scale = process_scale
    x = 314 - punch["wMm"] * process_scale / 2
    y = process_box["y"] + 18
    right = x + punch["wMm"] * process_scale
    top = y + depth * process_scale
    sheet.polyline("PROFILE", [(x, top), (x, y), (right, y), (right, top)])
    sheet.dim_v(y, top, right + 12, right, depth, "拉深深度 " + format_mm(depth, 3))
    sheet.view_label(320, process_box["y"] + 6, "拉深工作段  " + ratio,
                     "工作段为拉深深度，凸模总高见工作零件图")

    rows = [
        ["工序", "拉深 → 修边" + (" → 冲孔" if holes else "")],
        ["展开毛坯", format_mm(blank["lengthMm"], 1) + " × " + format_mm(blank["widthMm"], 1)
         + " × " + format_mm(blank["thicknessMm"], 2) + " mm"],
        ["材料", ctx["material"]],
        ["拉深深度", format_mm(ctx["drawDepthMm"], 1) + " mm"],
        ["单边间隙", format_mm(punch["clearanceMm"], 4) + " mm"],
        ["材料利用率", format_mm(blank["utilizationPct"], 1) + " %" if blank["utilizationPct"] else "待排样确认"],
        ["压力机", str(ctx["press"]["model"]) + " / " + format_mm(ctx["press"]["tonnageT"], 0) + " T"],
    ]
    sheet.draw_table(250.0, 145.0, [{"title": "项目", "width": 50.0},
                                    {"title": "内容", "width": 100.0}],
                     rows, row_height=5.4, header_height=7.0, heading="工序参数", font_size=2.0)
    return sheet


def draw_part_view_pair(sheet, solids, key, box, title, geometry, warnings, tolerance):
    shape = (solids or {}).get(key)
    top_box = {"x": box["x"], "y": box["y"], "w": box["w"] * 0.55, "h": box["h"]}
    front_box = {"x": box["x"] + box["w"] * 0.58, "y": box["y"], "w": box["w"] * 0.40, "h": box["h"]}
    width = finite(geometry.get("wMm"), 100.0)
    length = finite(geometry.get("lMm"), 80.0)
    height = finite(geometry.get("heightMm"), 40.0)
    top_mapper = None
    front_mapper = None
    if shape is not None:
        surface_view = ("bottom", top_box, "仰视") if key == "punch" else ("top", top_box, "俯视")
        for view, target_box, label in (surface_view, ("front", front_box, "正视")):
            try:
                result = sheet.draw_hlr_view([shape], view, target_box,
                                              label + " " + title, "", with_hidden=False)
                if result is None:
                    continue
                if view in ("top", "bottom"):
                    top_mapper = result["mapper"]
                else:
                    front_mapper = result["mapper"]
            except Exception as exc:
                warnings.append(title + " " + label + " 投影失败：" + str(exc)[:160])
    if shape is not None and (top_mapper is None or front_mapper is None):
        raise FormingDrawingsError(title + "投影失败，请检查工作零件实体。")
    if top_mapper is None:
        scale, _label = drafting.fit_scale(width, length, top_box["w"] - 18.0, top_box["h"] - 30.0)
        top_mapper = drafting.make_mapper((-width / 2.0, -length / 2.0), (width / 2.0, length / 2.0),
                                          top_box["x"] + (top_box["w"] - width * scale) / 2.0,
                                          top_box["y"] + 8.0, scale)
        sheet.rect("OUTLINE", top_mapper["x"], top_mapper["y"], width * scale, length * scale)
        if geometry.get("cavityWMm"):
            cavity = drafting.map_point(top_mapper, -finite(geometry["cavityWMm"]) / 2.0,
                                        -finite(geometry["cavityLMm"]) / 2.0)
            sheet.rect("PROFILE", cavity[0], cavity[1],
                       finite(geometry["cavityWMm"]) * scale, finite(geometry["cavityLMm"]) * scale)
        sheet.view_label(top_box["x"] + top_box["w"] / 2.0, top_box["y"] - 2.0, "俯视", "")
    if front_mapper is None:
        scale, _label = drafting.fit_scale(width, height, front_box["w"] - 16.0, front_box["h"] - 30.0)
        front_mapper = drafting.make_mapper((-width / 2.0, 0.0), (width / 2.0, height),
                                            front_box["x"] + (front_box["w"] - width * scale) / 2.0,
                                            front_box["y"] + 8.0, scale)
        sheet.rect("OUTLINE", front_mapper["x"], front_mapper["y"], width * scale, height * scale)
        sheet.view_label(front_box["x"] + front_box["w"] / 2.0, front_box["y"] - 2.0, "正视", "")
    sheet.surface_finish(top_box["x"] + top_box["w"] - 18.0, top_box["y"] + top_box["h"] - 30.0,
                         "Ra0.8", direction="up")
    return top_mapper, front_mapper


def build_working_parts_sheet(ctx, solids, warnings):
    sheet_def = SHEET_DEFS[2]
    if ctx.get("workingFaces"):
        sheet_def = {**sheet_def, "title": "工作零件图（凸模、凹模、压边圈及顶件块）"}
    sheet = drafting.Sheet(sheet_def["id"], sheet_def["title"], sheet_def["sheetSize"],
                           sheet_def["drawingNo"], 3, len(SHEET_DEFS), "见视图")
    sheet.file_base = sheet_def.get("fileBase", "")
    sheet.draw_frame()
    sheet.draw_revision_block([{"mark": "A", "count": "1", "zone": "C2",
                                "date": time.strftime("%Y-%m-%d"), "sign": "iuniva", "note": "参考图"}])
    sheet.draw_title_block(sheet_meta(ctx, sheet, material=ctx["punch"]["material"], weight="—"))
    punch = ctx["punch"]
    die = ctx["die"]
    holder = ctx["blankHolder"]
    tolerance = drafting.TOLERANCE_BANDS["precision"]
    boxes = {
        "punch": {"x": 40.0, "y": 295.0, "w": 250.0, "h": 100.0},
        "die": {"x": 310.0, "y": 295.0, "w": 250.0, "h": 100.0},
        "blankHolder": {"x": 40.0, "y": 185.0, "w": 250.0, "h": 100.0},
        "piercePunch": {"x": 310.0, "y": 185.0, "w": 120.0, "h": 100.0},
    }
    punch_top, punch_front = draw_part_view_pair(
        sheet, solids, "punch", boxes["punch"], "拉深凸模",
        {"wMm": punch["wMm"], "lMm": punch["lMm"], "heightMm": punch["heightMm"]},
        warnings, tolerance)
    die_top, die_front = draw_part_view_pair(
        sheet, solids, "die", boxes["die"], "拉深凹模",
        {"wMm": die["wMm"], "lMm": die["lMm"], "heightMm": die["heightMm"],
         "cavityWMm": die["cavityWMm"], "cavityLMm": die["cavityLMm"]},
        warnings, tolerance)
    holder_top, holder_front = draw_part_view_pair(
        sheet, solids, "blankHolder", boxes["blankHolder"], "压边圈",
        {"wMm": holder["wMm"], "lMm": holder["lMm"], "heightMm": holder["heightMm"],
         "cavityWMm": holder["openingWMm"], "cavityLMm": holder["openingLMm"]},
        warnings, tolerance)
    if ctx.get("workingFaces"):
        pierce_top, pierce_front = None, None
        box = {"x": 310, "y": 185, "w": 250, "h": 100}
        face, side = draw_part_view_pair(sheet, solids, "ejector", box, "顶件块", {}, warnings, tolerance)
        sheet.active_scale = face["s"]
        width = face["widthMm"] / face["s"]
        sheet.dim_h(face["x"], face["x"]+face["widthMm"], box["y"]+5, face["y"],
                    width, format_mm(width, 4), size=2.6)
        sheet.active_scale = side["s"]
        height = side["heightMm"] / side["s"]
        sheet.dim_v(side["y"], side["y"]+side["heightMm"], box["x"]+box["w"]-4, side["x"]+side["widthMm"],
                    height, "H"+format_mm(height, 4), size=2.5)
    elif not ctx.get("holes") or not ctx.get("sample"):
        pierce_top, pierce_front = None, None
        sheet.rect("OUTLINE", boxes["piercePunch"]["x"], boxes["piercePunch"]["y"],
                   boxes["piercePunch"]["w"], boxes["piercePunch"]["h"])
        sheet.text("TEXT", boxes["piercePunch"]["x"] + boxes["piercePunch"]["w"] / 2.0,
                   boxes["piercePunch"]["y"] + boxes["piercePunch"]["h"] / 2.0 + 4.0,
                   "本工位未建冲孔凸模", 2.8, anchor="middle", bold=True)
        sheet.text("TEXT", boxes["piercePunch"]["x"] + boxes["piercePunch"]["w"] / 2.0,
                   boxes["piercePunch"]["y"] + boxes["piercePunch"]["h"] / 2.0 - 3.0,
                   "后续冲孔按产品图另行设计", 2.0, anchor="middle")
    else:
        pierce_top, pierce_front = draw_part_view_pair(
            sheet, solids, "piercePunch", boxes["piercePunch"], "冲孔凸模",
            {"wMm": 12.0, "lMm": 12.0, "heightMm": 60.0, "diameterMm": 12.0},
            warnings, tolerance)
    for key, plan_view, front_view in (("punch", punch_top, punch_front), ("die", die_top, die_front),
                                       ("blankHolder", holder_top, holder_front)):
        box = boxes[key]
        sheet.active_scale = plan_view["s"]
        width = plan_view["widthMm"] / sheet.active_scale
        sheet.dim_h(plan_view["x"], plan_view["x"] + plan_view["widthMm"], box["y"] + 5,
                    plan_view["y"], width, format_mm(width, 4), size=2.6)
        sheet.active_scale = front_view["s"]
        height = front_view["heightMm"] / sheet.active_scale
        sheet.dim_v(front_view["y"], front_view["y"] + front_view["heightMm"],
                    box["x"] + box["w"] - 4, front_view["x"] + front_view["widthMm"],
                    height, "H" + format_mm(height, 4), size=2.5)
    if pierce_top is not None and pierce_front is not None:
        sheet.dim_h(drafting.map_point(pierce_top, -6.0, 0.0)[0],
                    drafting.map_point(pierce_top, 6.0, 0.0)[0],
                    boxes["piercePunch"]["y"] + 4.0, boxes["piercePunch"]["y"] + 10.0,
                    12.0, "Φ12", size=2.4)
        sheet.dim_v(drafting.map_point(pierce_front, 0.0, 0.0)[1],
                    drafting.map_point(pierce_front, 0.0, 60.0)[1],
                    boxes["piercePunch"]["x"] + boxes["piercePunch"]["w"] - 6.0,
                    boxes["piercePunch"]["x"] + boxes["piercePunch"]["w"] - 14.0,
                    60.0, "L60", size=2.4)
    sheet.gdt_frame(boxes["punch"]["x"], boxes["punch"]["y"] + boxes["punch"]["h"] + 2.0, "flatness",
                    tolerance["geometric"], "")
    sheet.gdt_frame(boxes["die"]["x"], boxes["die"]["y"] + boxes["die"]["h"] + 2.0, "parallelism",
                    tolerance["geometric"], "A")
    sheet.gdt_frame(boxes["blankHolder"]["x"], boxes["blankHolder"]["y"] + boxes["blankHolder"]["h"] + 2.0,
                    "position", "Φ" + tolerance["geometric"], "A B")
    if not ctx.get("workingFaces"):
        detail_box = {"x": 440.0, "y": 185.0, "w": 130.0, "h": 86.0}
        sheet.rect("DETAIL", detail_box["x"], detail_box["y"], detail_box["w"], detail_box["h"])
        detail_scale = 4.0
        corner_origin = (detail_box["x"] + 34.0, detail_box["y"] + 34.0)
        radius = punch["cornerRadiusMm"]
        sheet.active_scale = detail_scale
        sheet.line("OUTLINE", corner_origin[0], corner_origin[1] + radius * detail_scale,
                   corner_origin[0], corner_origin[1] + 26.0)
        sheet.line("OUTLINE", corner_origin[0] + radius * detail_scale, corner_origin[1],
                   corner_origin[0] + 26.0, corner_origin[1])
        sheet.arc("OUTLINE", corner_origin[0] + radius * detail_scale,
                  corner_origin[1] + radius * detail_scale, radius * detail_scale, 180.0, 270.0)
        sheet.dim_radius((corner_origin[0] + radius * detail_scale,
                          corner_origin[1] + radius * detail_scale),
                         radius * detail_scale, 225.0,
                         (corner_origin[0] + 30.0, corner_origin[1] + 26.0),
                         text="R" + format_mm(radius, 1), size=2.6)
        sheet.surface_finish(corner_origin[0] + 12.0, corner_origin[1] + 14.0, "Ra0.4")
        sheet.text("TEXT", detail_box["x"] + detail_box["w"] / 2.0, detail_box["y"] + detail_box["h"] + 6.0,
                   "局部放大 I（4:1）凸模圆角/刃口", 2.6, anchor="middle", bold=True)
    notes = [
        "1. 工作零件（拉深凸模/凹模/压边圈）淬火 HRC58-62，型面 Ra0.8、刃口 Ra0.4，热处理后精加工。",
        "2. 拉深凸模与凹模单边间隙 " + format_mm(punch["clearanceMm"], 4)
        + " mm；压边间隙按实际料厚复核。",
        "3. 未注公差按 " + tolerance["label"] + "；未注形位公差按 GB/T 1184-K。",
        "4. 局部压筋与台阶依制品工作面配作，型面见 02 剖视图。" if ctx.get("workingFaces") else
        "4. 凸模圆角 R" + format_mm(radius, 1) + "，试模后按拉深件起皱/开裂情况修正。",
        "5. 直壁由口沿等距偏置，须复核局部减薄、圆角与回弹补偿。",
    ]
    sheet.notes_box(40.0, 176.0, 250.0, 72.0, "工作零件技术要求", notes, base_size=1.7)
    sheet.draw_table(310.0, 176.0, [{"title": "零件", "width": 56.0},
                                    {"title": "材料/硬度", "width": 78.0},
                                    {"title": "型面 Ra", "width": 32.0},
                                    {"title": "公差带", "width": 50.0}],
                     [["拉深凸模", "Cr12MoV / HRC60-62", "0.8", tolerance["linear"]],
                      ["拉深凹模", "Cr12MoV / HRC60-62", "0.8", tolerance["linear"]],
                      ["压边圈", "Cr12MoV / HRC58-60", "1.6", tolerance["linear"]],
                      ["顶件块", "按工作钢料复核", "0.8", tolerance["linear"]]],
                     row_height=5.4, header_height=7.0, heading="工作零件参数", font_size=2.0)
    return sheet


def build_parts_sheet(ctx):
    sheet_def = SHEET_DEFS[3]
    sheet = drafting.Sheet(sheet_def["id"], sheet_def["title"], sheet_def["sheetSize"],
                           sheet_def["drawingNo"], 4, len(SHEET_DEFS), "见视图")
    sheet.file_base = sheet_def.get("fileBase", "")
    sheet.draw_frame()
    sheet.draw_revision_block([{"mark": "A", "count": "1", "zone": "D3",
                                "date": time.strftime("%Y-%m-%d"), "sign": "iuniva", "note": "参考图"}])
    sheet.draw_title_block(sheet_meta(ctx, sheet, material=ctx["material"], weight="—"))
    plates = ctx["plates"]
    rows = [row[:7] for row in (ctx.get("bom_rows") or [])]
    sheet.bom_table(40.0, 400.0, rows, heading="零件明细表 / BOM",
                    row_height=4.4, font_size=2.0)
    hole_rows = []
    for hole in ctx["holes"]:
        size = ("Φ" + format_mm(hole["diameterMm"], 4) if hole.get("diameterMm") else
                format_mm(hole["widthMm"], 4) + "×" + format_mm(hole["heightMm"], 4))
        hole_rows.append([hole["id"], format_mm(hole["xMm"], 4), format_mm(hole["yMm"], 4),
                          size, "待定", format_mm(hole.get("depthMm", ctx["thicknessMm"]), 4),
                          hole.get("purpose") or hole.get("name")])
    if hole_rows:
        columns = [{"title": label, "width": width} for label, width in zip(
            ("孔号", "X", "Y", "孔径或轮廓外包尺寸", "公差", "料厚", "类别"), (18, 32, 32, 60, 24, 24, 46))]
        sheet.draw_table(330, 400, columns, hole_rows, heading="后冲孔表（制品外包络中心为原点）",
                         header_height=7, row_height=5.2, font_size=2.2)
    else:
        sheet.notes_box(330.0, 400.0, 250.0, 58.0, "孔表 / HOLE TABLE",
                        ["本件为深拉深壳体，分析未识别整圆孔（无冲孔工序）；",
                         "修边/翻边后若需冲孔，须按产品图补充孔位与孔径。"], base_size=2.0)
    notes = [
        "1. 本模共 " + str(len(ctx.get("bom_rows") or [])) + " 项零件："
        + str(len(plates)) + " 块板件 + " + str(len(ctx.get("punches_detail") or []))
        + " 个工作件 + " + str(len(ctx.get("standard_parts") or []))
        + " 类标准件；件号与 01 总装图气泡一致。",
        "2. 板件材料/热处理：模座 Q235 正火，垫板 45# HRC28-32，凹模/压边圈/凸模 Cr12MoV HRC58-62。",
        "3. 标准件按 GB/T 2861、GB/T 70.1、GB/T 119.2-2000、GB/T 2089 选用；采购前核对最新版本与实物规格。",
        "4. 装配技术要求：导柱导套滑动无卡滞；压边圈与凹模间隙均匀；顶件块行程 ≥ 拉深深度 + 5 mm。",
        "5. 正式开模必须按实际料厚/展开图重新校核拉深系数、压边力与间隙。",
        "6. 未注公差按 GB/T 1804-m，未注形位公差按 GB/T 1184-K；图纸供工艺评审，加工前须审签。",
        "7. 板件销孔/螺纹孔配作，装配后导柱导套滑动无卡滞、压边圈运动灵活。",
    ]
    sheet.notes_box(330.0, 280.0, 250.0, 96.0, "技术条件", notes, base_size=1.9)
    # 下模座简图 + 外形尺寸（保证本图有真实 DIMENSION）
    base_plate = next((plate for plate in plates if plate.get("role") == "lower-shoe"), plates[0])
    small_box = {"x": 40.0, "y": 58.0, "w": 250.0, "h": 112.0}
    scale, _label = drafting.fit_scale(base_plate["wMm"], base_plate["lMm"],
                                       small_box["w"] - 30.0, small_box["h"] - 30.0)
    mapper = drafting.make_mapper((-base_plate["wMm"] / 2.0, -base_plate["lMm"] / 2.0),
                                  (base_plate["wMm"] / 2.0, base_plate["lMm"] / 2.0),
                                  small_box["x"] + 18.0, small_box["y"] + 14.0, scale)
    sheet.active_scale = scale
    corner = drafting.map_point(mapper, -base_plate["wMm"] / 2.0, -base_plate["lMm"] / 2.0)
    sheet.rect("OUTLINE", corner[0], corner[1], base_plate["wMm"] * scale, base_plate["lMm"] * scale)
    for guide in ctx["guides"]:
        center = drafting.map_point(mapper, guide["xMm"], guide["yMm"])
        sheet.circle("OUTLINE", center[0], center[1], guide["diameterMm"] / 2.0 * scale)
        sheet.center_cross(center[0], center[1], 4.0)
    sheet.dim_h(corner[0], corner[0] + base_plate["wMm"] * scale,
                small_box["y"] + 4.0, small_box["y"] + 10.0, base_plate["wMm"],
                format_mm(base_plate["wMm"], 1))
    sheet.dim_v(corner[1], corner[1] + base_plate["lMm"] * scale,
                small_box["x"] + 10.0, small_box["x"] + 4.0, base_plate["lMm"],
                format_mm(base_plate["lMm"], 1))
    if len(ctx["guides"]) >= 2:
        guide_span_x = abs(ctx["guides"][1]["xMm"] - ctx["guides"][0]["xMm"])
        guide_span_y = abs(ctx["guides"][2]["yMm"] - ctx["guides"][0]["yMm"]) if len(ctx["guides"]) >= 3 else 0.0
        sheet.dim_h(drafting.map_point(mapper, ctx["guides"][0]["xMm"], 0.0)[0],
                    drafting.map_point(mapper, ctx["guides"][1]["xMm"], 0.0)[0],
                    small_box["y"] + 16.0, small_box["y"] + 10.0, guide_span_x,
                    "导柱距 " + format_mm(guide_span_x, 1))
        if guide_span_y > 0:
            sheet.dim_v(drafting.map_point(mapper, 0.0, ctx["guides"][0]["yMm"])[1],
                        drafting.map_point(mapper, 0.0, ctx["guides"][2]["yMm"])[1],
                        small_box["x"] + 22.0, small_box["x"] + 10.0, guide_span_y,
                        "导柱距 " + format_mm(guide_span_y, 1))
    sheet.view_label(small_box["x"] + small_box["w"] / 2.0, small_box["y"] - 2.0,
                     "下模座外形", format_mm(base_plate["wMm"], 1) + "×"
                     + format_mm(base_plate["lMm"], 1) + "×"
                     + format_mm(base_plate["thicknessMm"], 1) + "，导柱孔按配合要求复核")
    return sheet


def role_of_plate(name, hint=""):
    text = str(name or "")
    hint_text = str(hint or "").lower()
    if "lower-shoe" in hint_text or "下模座" in text:
        return "lower-shoe"
    if "upper-shoe" in hint_text or "上模座" in text:
        return "upper-shoe"
    if "lower-backing" in hint_text or "下垫板" in text:
        return "lower-backing"
    if "upper-backing" in hint_text or "上垫板" in text:
        return "upper-backing"
    if "die-holder" in hint_text or "凹模固定板" in text:
        return "die-holder"
    if "die-plate" in hint_text or "die-insert" in hint_text or "拉深凹模" in text or "凹模镶块" in text:
        return "die"
    if "blank-holder" in hint_text or "压边圈" in text:
        return "blank-holder"
    if "punch-holder" in hint_text or "凸模固定板" in text or "上固定板" in text:
        return "punch-holder"
    if "ejector" in hint_text or "顶件" in text:
        return "ejector"
    if "stripper" in hint_text or "卸料" in text:
        return "stripper"
    return "plate"


PLATE_MATERIALS = {
    "lower-shoe": ("Q235", "正火 120-150 HB"),
    "upper-shoe": ("Q235", "正火 120-150 HB"),
    "lower-backing": ("45", "HRC28-32"),
    "upper-backing": ("45", "HRC28-32"),
    "die-holder": ("45", "HRC28-32"),
    "punch-holder": ("45", "HRC28-32"),
    "die": ("Cr12MoV", "HRC60-62"),
    "blank-holder": ("Cr12MoV", "HRC58-60"),
    "ejector": ("Cr12MoV", "HRC58-60"),
    "stripper": ("Cr12MoV", "HRC58-60"),
    "plate": ("45", "HRC28-32"),
}


def default_plate_material(role):
    return PLATE_MATERIALS.get(str(role), PLATE_MATERIALS["plate"])


def load_parts_info(parts_dir, warnings):
    """
    读取逐件 STEP 文件名与 3D 预览网格包围盒，供 01/03/04 使用真实尺寸与位置
    """
    info = {"files": {}, "byId": {}, "previewPath": "", "triangleParts": 0}
    if not parts_dir or not os.path.isdir(parts_dir):
        return info
    try:
        for name in sorted(os.listdir(parts_dir)):
            if name.lower().endswith(".step"):
                info["files"][name[:-5]] = os.path.join(parts_dir, name)
    except Exception as exc:
        warnings.append("读取逐件 STEP 目录失败：" + str(exc)[:160])
    candidates = [os.path.join(os.path.dirname(parts_dir), "preview-meshes.json"),
                  os.path.join(parts_dir, "preview-meshes.json")]
    for candidate in candidates:
        if os.path.isfile(candidate):
            info["previewPath"] = candidate
            break
    if not info["previewPath"]:
        return info
    try:
        payload = read_json(info["previewPath"])
    except Exception as exc:
        warnings.append("读取 3D 预览网格失败：" + str(exc)[:160])
        return info
    for part in payload.get("parts") or []:
        if not isinstance(part, dict):
            continue
        mesh = part.get("mesh") if isinstance(part.get("mesh"), dict) else {}
        vertices = mesh.get("vertices") if isinstance(mesh.get("vertices"), list) else []
        xs = []
        ys = []
        zs = []
        for vertex in vertices:
            if not isinstance(vertex, (list, tuple)) or len(vertex) < 3:
                continue
            xs.append(finite(vertex[0]))
            ys.append(finite(vertex[1]))
            zs.append(finite(vertex[2]))
        if not xs:
            continue
        bbox = {"xMin": min(xs), "xMax": max(xs), "yMin": min(ys), "yMax": max(ys),
                "zMin": min(zs), "zMax": max(zs),
                "xMm": max(xs) - min(xs), "yMm": max(ys) - min(ys),
                "zMm": max(zs) - min(zs)}
        info["byId"][str(part.get("id") or "")] = {
            "id": str(part.get("id") or ""),
            "name": str(part.get("name") or ""),
            "category": str(part.get("category") or ""),
            "bbox": bbox,
            "center": ((bbox["xMin"] + bbox["xMax"]) / 2.0,
                       (bbox["yMin"] + bbox["yMax"]) / 2.0),
        }
        info["triangleParts"] += 1
    return info


def bbox_of_part(parts_info, *part_ids):
    by_id = (parts_info or {}).get("byId") or {}
    for part_id in part_ids:
        if part_id in by_id:
            return by_id[part_id]
    return None


def normalize_holes(analysis, plan):
    forming = plan.get("forming") if isinstance(plan.get("forming"), dict) else {}
    source = forming.get("holes")
    if not isinstance(source, list) or not source:
        product = (analysis or {}).get("product") if isinstance(analysis, dict) else {}
        source = (product or {}).get("holes") or (product or {}).get("openings") or []
    holes = []
    for index, item in enumerate(source or []):
        if not isinstance(item, dict):
            continue
        diameter = finite(item.get("diameterMm"))
        if diameter <= 0.2:
            continue
        holes.append({"id": str(item.get("id") or ("H" + str(index + 1))),
                      "xMm": finite(item.get("xMm")), "yMm": finite(item.get("yMm")),
                      "diameterMm": diameter, "depthMm": finite(item.get("depthMm"), 0.0),
                      "purpose": str(item.get("purpose") or item.get("name") or "冲孔")})
    return holes


def build_bom_rows(ctx):
    rows = []
    for index, plate in enumerate(ctx.get("plates") or []):
        rows.append([str(len(rows) + 1), str(plate.get("code") or ""), str(plate.get("name") or ""),
                     str(plate.get("spec") or ""), str(plate.get("material") or ""),
                     str(int(finite(plate.get("quantity"), 1))), str(plate.get("hardness") or "—"),
                     "板件"])
    for punch in ctx.get("punches_detail") or []:
        rows.append([str(len(rows) + 1), str(punch.get("code") or punch.get("id") or ""),
                     str(punch.get("name") or "冲头"), str(punch.get("spec") or ""),
                     str(punch.get("material") or "Cr12MoV"),
                     str(int(finite(punch.get("quantity"), 1))),
                     str(punch.get("hardness") or "HRC60-62"), "工作件"])
    for part in ctx.get("standard_parts") or []:
        rows.append([str(len(rows) + 1), str(part.get("code") or part.get("standard") or ""),
                     str(part.get("name") or "标准件"), str(part.get("spec") or ""),
                     str(part.get("material") or ""),
                     str(int(finite(part.get("quantity"), 1))),
                     str(part.get("hardness") or "—"), "标准件"])
    return rows


def build_from_plan(plan, warnings, parts_info=None, analysis=None):
    """
    由成形计划（plan.forming 或原始 forming-plan）构造 4 图上下文；缺字段用 STEP/预览/分析回填
    """
    plan = plan if isinstance(plan, dict) else {}
    forming = plan.get("forming") if isinstance(plan.get("forming"), dict) else {}
    if not forming and isinstance(plan.get("plates"), list):
        forming = plan
    sample = build_sample_context()
    ctx = dict(sample)
    ctx["sample"] = False
    ctx["planMode"] = True
    ctx["name"] = str(plan.get("name") or forming.get("name") or ctx["name"])
    parts_info = parts_info or {}
    by_id = parts_info.get("byId") or {}
    layout = plan.get("layout") if isinstance(plan.get("layout"), dict) else {}
    product = (analysis or {}).get("product") if isinstance(analysis, dict) and isinstance(analysis.get("product"), dict) else {}

    # 板叠：优先 JS 推导的真实 plate 数据，其次原始 plan.plates + 预览包围盒
    plates = []
    raw_plates = forming.get("plates") if isinstance(forming.get("plates"), list) else plan.get("plates")
    for index, raw in enumerate(raw_plates or []):
        if not isinstance(raw, dict):
            continue
        plate_id = str(raw.get("id") or ("plate-" + str(index + 1)))
        name = str(raw.get("name") or plate_id)
        role = role_of_plate(name, raw.get("role"))
        preview = by_id.get(plate_id)
        bbox = preview.get("bbox") if isinstance(preview, dict) else None
        thickness = finite(raw.get("thicknessMm"))
        width = finite(raw.get("wMm")) or finite((bbox or {}).get("xMm"))
        length = finite(raw.get("lMm")) or finite((bbox or {}).get("yMm"))
        if thickness <= 0:
            thickness = finite((bbox or {}).get("zMm"), 20.0)
        material = str(raw.get("material") or default_plate_material(role)[0])
        hardness = str(raw.get("hardness") or default_plate_material(role)[1])
        plates.append({
            "id": plate_id, "code": str(raw.get("code") or ("HM-FORM-" + str(101 + index))),
            "name": name, "role": role, "wMm": round_number(width, 1),
            "lMm": round_number(length, 1), "thicknessMm": round_number(thickness, 1),
            "material": material, "hardness": hardness,
            "quantity": int(finite(raw.get("quantity"), 1)),
            "spec": format_mm(width, 1) + "×" + format_mm(length, 1) + "×"
                    + format_mm(thickness, 1),
            "stepFile": str(raw.get("stepFile") or ((parts_info.get("files") or {}).get(plate_id) or "")),
            "source": "plan" if raw.get("wMm") and raw.get("thicknessMm") else "preview",
        })
    if not plates:
        plates = [dict(item) for item in sample["plates"]]
    stack = []
    z_cursor = 0.0
    for plate in plates:
        entry = dict(plate)
        raw = next((item for item in (raw_plates or []) if isinstance(item, dict)
                    and str(item.get("id") or "") == plate["id"]), {})
        raw_z0 = finite(raw.get("z0Mm"), float("nan"))
        raw_z1 = finite(raw.get("z1Mm"), float("nan"))
        if math.isfinite(raw_z0) and math.isfinite(raw_z1) and raw_z1 > raw_z0:
            entry["z0Mm"], entry["z1Mm"] = raw_z0, raw_z1
            z_cursor = max(z_cursor, raw_z1)
        else:
            entry["z0Mm"] = z_cursor
            entry["z1Mm"] = z_cursor + finite(plate.get("thicknessMm"))
            z_cursor = entry["z1Mm"]
        stack.append(entry)
    ctx["plates"] = plates
    ctx["stack"] = stack
    ctx["totalThicknessMm"] = z_cursor
    ctx["baseWidthMm"] = finite(max(finite(plate.get("wMm")) for plate in plates), 400.0) or 400.0
    ctx["baseLengthMm"] = finite(max(finite(plate.get("lMm")) for plate in plates), 315.0) or 315.0
    ctx["layout"] = {"widthMm": finite(layout.get("widthMm"), ctx["baseWidthMm"]),
                     "lengthMm": finite(layout.get("lengthMm"), ctx["baseLengthMm"]),
                     "heightMm": finite(layout.get("heightMm"), ctx["totalThicknessMm"])}
    ctx["componentName"] = str(forming.get("componentName") or plan.get("componentName") or ctx["targetName"])
    ctx["targetName"] = ctx["componentName"]
    ctx["material"] = str(forming.get("material") or (product.get("materialHint"))
                         or ctx["material"])

    layer_by_id = {plate["id"]: plate for plate in stack}

    def layer_z(plate_id):
        plate = layer_by_id.get(plate_id)
        return (finite(plate.get("z0Mm")), finite(plate.get("z1Mm"))) if plate else (0.0, 0.0)

    # 工作零件：真实 STEP 包围盒优先，plan 字段其次
    def merge_part(base, raw_part, part_ids):
        result = dict(base)
        raw_part = raw_part if isinstance(raw_part, dict) else {}
        preview = bbox_of_part(parts_info, *part_ids)
        bbox = preview.get("bbox") if preview else None
        if raw_part.get("wMm"):
            result["wMm"] = finite(raw_part["wMm"])
        elif bbox:
            result["wMm"] = bbox["xMm"]
        if raw_part.get("lMm"):
            result["lMm"] = finite(raw_part["lMm"])
        elif bbox:
            result["lMm"] = bbox["yMm"]
        if raw_part.get("heightMm"):
            result["heightMm"] = finite(raw_part["heightMm"])
        elif bbox:
            result["heightMm"] = bbox["zMm"]
        for key in ("material", "hardness", "cavityDepthMm", "cavityWMm", "cavityLMm",
                    "openingWMm", "openingLMm", "clearanceMm", "cornerRadiusMm"):
            if raw_part.get(key) not in (None, ""):
                result[key] = raw_part[key]
        return result

    punch = merge_part(sample["punch"], forming.get("punch"), ("punch-draw", "punch"))
    die = merge_part(sample["die"], forming.get("die"), ("die-insert", "die"))
    blank_holder = merge_part(sample["blankHolder"], forming.get("blankHolder"),
                              ("blank-holder", "blankHolder"))
    blank = dict(sample["blank"])
    raw_blank = forming.get("blank") if isinstance(forming.get("blank"), dict) else {}
    for key in ("lengthMm", "widthMm", "thicknessMm", "material", "utilizationPct"):
        if raw_blank.get(key) not in (None, ""):
            blank[key] = raw_blank[key]
    if product:
        blank["lengthMm"] = finite(product.get("blankLengthMm"),
                                   finite((product.get("blankEstimate") or {}).get("lengthMm"),
                                          blank["lengthMm"]))
        blank["widthMm"] = finite(product.get("blankWidthMm"),
                                  finite((product.get("blankEstimate") or {}).get("widthMm"),
                                         blank["widthMm"]))
        shell = product.get("shell") if isinstance(product.get("shell"), dict) else {}
        blank["thicknessMm"] = finite(shell.get("nominalThicknessMm"),
                                      finite(product.get("thicknessMm"), blank["thicknessMm"]))
        blank["material"] = str(product.get("materialHint") or blank["material"])
        outline = product.get("outline") if isinstance(product.get("outline"), list) else []
        if len(outline) >= 3:
            blank["outline"] = [[finite(point[0]), finite(point[1])] for point in outline
                                if isinstance(point, (list, tuple)) and len(point) >= 2]
    if isinstance(raw_blank.get("outline"), list) and len(raw_blank["outline"]) >= 3:
        blank["outline"] = [[finite(point[0]), finite(point[1])] for point in raw_blank["outline"]]
    if finite(blank.get("utilizationPct")) <= 0:
        blank_area = finite(blank.get("lengthMm")) * finite(blank.get("widthMm"))
        projected_area = abs(drafting.polygon_area(blank.get("outline") or [])) if blank.get("outline") else 0.0
        if blank_area > 0 and projected_area > 0:
            blank["utilizationPct"] = round_number(min(100.0, projected_area / blank_area * 100.0), 1)
    ctx["punch"] = punch
    ctx["die"] = die
    ctx["blankHolder"] = blank_holder
    ctx["blank"] = blank
    ctx["thicknessMm"] = finite(blank.get("thicknessMm"), ctx["thicknessMm"])
    shell = product.get("shell") if isinstance(product, dict) and isinstance(product.get("shell"), dict) else {}
    draw_depth = finite(forming.get("drawDepthMm"),
                        finite(product.get("drawDepthMm"),
                               finite(shell.get("drawDepthMm"), ctx["drawDepthMm"])))
    ctx["drawDepthMm"] = max(0.5, draw_depth)
    tool = plan.get("drawTool") or forming.get("drawTool") or {}
    punch["cornerRadiusMm"] = finite(tool.get("punchRadiusMm"), finite((forming.get("punch") or {}).get("punchRadiusMm"), 0))
    punch["clearanceMm"] = finite(tool.get("clearanceMm"), punch["clearanceMm"])
    ctx["drawDepthMm"] = finite(tool.get("drawDepthMm"), ctx["drawDepthMm"])
    die["cavityDepthMm"] = finite(die.get("cavityDepthMm"), ctx["drawDepthMm"])
    die["cavityWMm"] = finite(die.get("cavityWMm"), blank["lengthMm"])
    die["cavityLMm"] = finite(die.get("cavityLMm"), blank["widthMm"])
    blank_holder["openingWMm"] = finite(blank_holder.get("openingWMm"), blank["lengthMm"] + 2.0)
    blank_holder["openingLMm"] = finite(blank_holder.get("openingLMm"), blank["widthMm"] + 2.0)
    die_plate = next((plate for plate in stack if plate.get("role") == "die"), None)
    punch_holder = next((plate for plate in stack if plate.get("role") in ("punch-holder", "upper-backing")), None)
    ctx["dieTopZ"] = finite((die_plate or {}).get("z1Mm"), ctx["totalThicknessMm"] * 0.5)
    ctx["punchTopZ"] = finite((punch_holder or {}).get("z1Mm"), ctx["totalThicknessMm"])

    # 导向/紧固/弹簧/限位：plan 明确给坐标则用，否则用 3D 预览零件中心
    def collect_parts(prefixes):
        items = []
        for part_id, part in by_id.items():
            if any(part_id.startswith(prefix) for prefix in prefixes):
                bbox = part.get("bbox") or {}
                center = part.get("center") or (0.0, 0.0)
                items.append({"id": part_id, "name": part.get("name") or part_id,
                              "xMm": finite(center[0]), "yMm": finite(center[1]),
                              "diameterMm": finite(bbox.get("xMm"), 20.0),
                              "lengthMm": finite(bbox.get("zMm"), 0.0),
                              "bbox": bbox})
        items.sort(key=lambda item: item["id"])
        return items

    raw_guides = forming.get("guides") if isinstance(forming.get("guides"), list) else None
    if raw_guides is None and isinstance(forming.get("guides"), dict):
        raw_guides = forming["guides"].get("posts")
    raw_screws = forming.get("screws") if isinstance(forming.get("screws"), list) else None
    raw_dowels = forming.get("dowels") if isinstance(forming.get("dowels"), list) else None
    ctx["guides"] = raw_guides if raw_guides else collect_parts(("guide-post",))
    ctx["bushings"] = forming.get("bushings") or (plan.get("guides") or {}).get("bushings", []) or collect_parts(("guide-bushing",))
    ctx["screws"] = raw_screws if raw_screws else collect_parts(("screw-",))
    ctx["dowels"] = raw_dowels if raw_dowels else collect_parts(("dowel",))
    ctx["springs"] = forming.get("springs") or plan.get("springs") or collect_parts(("spring-",))
    ctx["limitBlocks"] = collect_parts(("limit-block",))
    if not ctx["guides"]:
        warnings.append("成形计划/零件 STEP 缺少导柱，图纸不绘制未确认导柱")
    for guide in ctx["guides"]:
        sleeve = next((item for item in ctx["bushings"] if item.get("xMm") == guide["xMm"]
                       and item.get("yMm") == guide["yMm"]), {})
        guide["bushingMm"] = sleeve.get("outerDiameterMm") or sleeve.get("diameterMm") or guide["diameterMm"]

    # 产品孔/开口：无整圆孔时 02/04 明确标注免冲孔
    ctx["workingFaces"] = plan.get("workingFaces") or {}
    ctx["holes"] = (ctx["workingFaces"]["piercings"] if ctx["workingFaces"] else normalize_holes(analysis, plan))
    ctx["noHoles"] = len(ctx["holes"]) == 0
    # 工作件明细：plan.punches（若 JS 已给）否则用 punch/die/blankHolder 三项
    punches_detail = forming.get("punches") if isinstance(forming.get("punches"), list) else None
    if not punches_detail:
        punches_detail = [
            {"id": "punch-draw", "code": "HM-FORM-108", "name": "拉深凸模",
             "spec": format_mm(punch["wMm"], 1) + "×" + format_mm(punch["lMm"], 1)
                     + "×" + format_mm(punch["heightMm"], 1),
             "material": punch.get("material"), "hardness": punch.get("hardness"), "quantity": 1},
            {"id": "die-insert", "code": "HM-FORM-103", "name": "拉深凹模镶块",
             "spec": format_mm(die["wMm"], 1) + "×" + format_mm(die["lMm"], 1)
                     + "×" + format_mm(die["heightMm"], 1),
             "material": die.get("material"), "hardness": die.get("hardness"), "quantity": 1},
            {"id": "blank-holder", "code": "HM-FORM-104", "name": "压边圈",
             "spec": format_mm(blank_holder["wMm"], 1) + "×" + format_mm(blank_holder["lMm"], 1)
                     + "×" + format_mm(blank_holder["heightMm"], 1),
             "material": blank_holder.get("material"), "hardness": blank_holder.get("hardness"),
             "quantity": 1},
        ]
    ctx["punches_detail"] = punches_detail
    # 标准件：plan.standardParts 优先，否则按 3D 零件推断
    standard_parts = forming.get("standardParts")
    if not isinstance(standard_parts, list) or not standard_parts:
        standard_parts = []
        for kind, items, spec_builder in (
                ("导柱", ctx["guides"], lambda item: "Φ" + format_mm(item["diameterMm"], 1)),
                ("导套", ctx["bushings"], lambda item: "Φ" + format_mm(item["diameterMm"], 1)),
                ("模具弹簧", ctx["springs"], lambda item: "Φ" + format_mm(item["diameterMm"], 1)),
                ("内六角螺钉", ctx["screws"], lambda item: "M" + format_mm(item["diameterMm"], 0)),
                ("圆柱销", ctx["dowels"], lambda item: "Φ" + format_mm(item["diameterMm"], 1)),
                ("限位柱", ctx["limitBlocks"], lambda item: "Φ" + format_mm(item["diameterMm"], 1))):
            if not items:
                continue
            standard_parts.append({"name": kind, "spec": spec_builder(items[0]),
                                   "material": "20# 渗碳" if "导" in kind else "标准件",
                                   "hardness": "HRC58-62" if "导" in kind else "—",
                                   "quantity": len(items),
                                   "standard": "GB/T 2861" if "导" in kind else "GB/T",
                                   "code": ""})
    ctx["standard_parts"] = standard_parts
    ctx["baseWidthMm"] = max(ctx["baseWidthMm"], max([abs(item["xMm"]) * 2.0 for item in ctx["guides"]] or [0.0]))
    ctx["baseLengthMm"] = max(ctx["baseLengthMm"], max([abs(item["yMm"]) * 2.0 for item in ctx["guides"]] or [0.0]))
    ctx["productOutline"] = blank.get("outline") or []
    ctx["press"] = {"model": "待核", "tonnageT": 0}
    if isinstance(forming.get("press"), dict):
        ctx["press"].update(forming["press"])
    if tool:
        ctx["punches_detail"] = [{"name": "拉深凸模", "code": "HM-FORM-108", "material": punch["material"],
                                  "hardness": punch["hardness"], "spec": "×".join(format_mm(punch[k], 4)
                                  for k in ("wMm", "lMm", "heightMm"))}]
    ctx["bom_rows"] = build_bom_rows(ctx)
    ctx["stepFiles"] = {}
    files = parts_info.get("files") or {}
    ctx["sectionFiles"] = files
    for key, candidates in (("punch", ("punch-draw", "punch")),
                            ("die", ("die-insert", "die")),
                            ("ejector", ("ejector",)),
                            ("blankHolder", ("blank-holder", "blankHolder"))):
        for candidate in candidates:
            if files.get(candidate):
                ctx["stepFiles"][key] = files[candidate]
                break
    ctx["marking"] = plan.get("marking") if isinstance(plan.get("marking"), dict) else {}
    ctx["motion"] = plan.get("motion") if isinstance(plan.get("motion"), dict) else {}
    ctx["guideMotion"] = plan.get("guideMotion") if isinstance(plan.get("guideMotion"), dict) else {}
    ctx["warningsPlan"] = warnings
    return ctx


def load_working_solids(ctx, warnings):
    solids = {}
    used = []
    step_files = ctx.get("stepFiles") or {}
    for key in ("punch", "die", "blankHolder", "ejector", "product"):
        path = step_files.get(key)
        if not path or not os.path.isfile(path):
            continue
        try:
            solids[key] = drafting.load_step_shape(path)
            used.append({"key": key, "file": os.path.basename(path)})
        except Exception as exc:
            warnings.append("工作零件 STEP 读取失败（" + os.path.basename(str(path)) + "）："
                            + str(exc)[:160])
    return solids, used


def build_forming_drawings(request):
    started = time.time()
    request = request if isinstance(request, dict) else {}
    name = str(request.get("name") or "formed-cover")
    out_dir = str(request.get("outDir") or "").strip()
    if out_dir == "":
        raise FormingDrawingsError("缺少 outDir，无法写出成形模图纸")
    out_dir = os.path.abspath(out_dir)
    ensure_directory(out_dir)
    formats = request.get("formats") if isinstance(request.get("formats"), list) else None
    formats = [str(item).lower() for item in (formats or ["dxf", "svg", "pdf", "png"])]
    warnings = []
    try:
        import ezdxf  # noqa: F401
    except ImportError as exc:
        raise drafting.DependencyError("需要 ezdxf 才能生成 DXF 图纸：" + str(exc))
    try:
        import matplotlib  # noqa: F401
        has_matplotlib = True
    except ImportError:
        has_matplotlib = False
        if "pdf" in formats or "png" in formats:
            warnings.append("缺少 matplotlib，本次只输出 DXF/SVG")
            formats = [item for item in formats if item in ("dxf", "svg")]
    plan = request.get("plan") if isinstance(request.get("plan"), dict) else {}
    analysis = request.get("analysis") if isinstance(request.get("analysis"), dict) else {}
    parts_dir = request.get("partsDir")
    parts_dir = os.path.abspath(parts_dir) if isinstance(parts_dir, str) and parts_dir.strip() else ""
    parts_info = load_parts_info(parts_dir, warnings) if parts_dir else {}
    if parts_dir and plan.get("marking"):
        manifest = os.path.join(os.path.dirname(parts_dir), "parts-manifest.json")
        if os.path.isfile(manifest):
            with open(manifest, encoding="utf-8") as handle:
                projections = projection_sources(parts_dir, json.load(handle).get("parts", []), plan["marking"])
            for key, path in parts_info["files"].items():
                parts_info["files"][key] = projections.get(path, path)
    mode = "sample"
    if plan:
        ctx = build_from_plan(plan, warnings, parts_info, analysis)
        forming = plan.get("forming") if isinstance(plan.get("forming"), dict) else {}
        mode = "plan" if (forming.get("plates") or forming.get("punch") or parts_info.get("files")) else "plan-skeleton"
        if not parts_info.get("files"):
            warnings.append("未找到逐件 STEP 目录，03 工作零件按 plan 字段/参数化轮廓绘制")
    else:
        ctx = build_sample_context()
        ctx["name"] = name
        warnings.append("未提供成形计划 plan.forming 与逐件 STEP：本次按独立样例几何生成 P1 骨架图纸")
    ctx["name"] = name
    if analysis and isinstance(analysis.get("product"), dict) and mode == "sample":
        product = analysis["product"]
        shell = product.get("shell") if isinstance(product.get("shell"), dict) else {}
        ctx["blank"]["lengthMm"] = finite(product.get("blankLengthMm"), ctx["blank"]["lengthMm"])
        ctx["blank"]["widthMm"] = finite(product.get("blankWidthMm"), ctx["blank"]["widthMm"])
        ctx["blank"]["thicknessMm"] = finite(shell.get("nominalThicknessMm"),
                                             finite(product.get("thicknessMm"), ctx["blank"]["thicknessMm"]))
        ctx["drawDepthMm"] = finite(product.get("drawDepthMm"), ctx["drawDepthMm"])
        ctx["thicknessMm"] = finite(ctx["blank"].get("thicknessMm"), ctx["thicknessMm"])
        ctx["material"] = str(product.get("materialHint") or ctx["material"])
        outline = product.get("outline") if isinstance(product.get("outline"), list) else []
        if len(outline) >= 3:
            ctx["productOutline"] = [[finite(point[0]), finite(point[1])] for point in outline
                                     if isinstance(point, (list, tuple)) and len(point) >= 2]
    if analysis and isinstance(analysis.get("product"), dict):
        product = analysis["product"]
        shell = product.get("shell") if isinstance(product.get("shell"), dict) else {}
        if shell.get("uniform") is False or shell.get("nonUniformWall"):
            warnings.append("分析提示壁厚非均匀（实测 " + format_mm(shell.get("nominalThicknessMm"), 2)
                            + " mm / 中位 " + format_mm(shell.get("measuredThicknessMm"), 2)
                            + " mm），正式开模需实际料厚或展开图")
        elif finite(shell.get("nominalThicknessMm")) > 0:
            warnings.append("成形图使用分析壁厚 " + format_mm(shell.get("nominalThicknessMm"), 2)
                            + " mm；需按实际料厚/展开图复核")
        ctx["analysisUsed"] = True
    solids = None
    used_steps = []
    if mode in ("plan", "plan-skeleton") and parts_dir:
        if ctx.get("workingFaces"):
            ctx["stepFiles"]["product"] = os.path.join(os.path.dirname(parts_dir), "成形制品参考.step")
        solids, used_steps = load_working_solids(ctx, warnings)
        if not solids:
            warnings.append("逐件 STEP 中没有拉深凸模/凹模/压边圈实体，03 图按参数化轮廓绘制")
    if solids is None:
        solids = build_sample_solids(warnings) if mode == "sample" else None
    ctx["workingSolids"] = solids or {}
    if ctx.get("workingFaces") and not all(k in ctx["workingSolids"] for k in ("punch", "ejector", "die", "product", "blankHolder")):
        raise FormingDrawingsError("工作件或成形制品参考 STEP 缺失，无法生成精确型面剖视图。")
    ctx["stepFilesUsed"] = used_steps
    ctx["hlr"] = bool(solids)
    # 未提供真实孔时 02/04 明确“免冲孔”
    ctx["noHoles"] = not bool(ctx.get("holes"))
    sheets = [
        build_assembly_sheet(ctx),
        build_process_sheet(ctx),
        build_working_parts_sheet(ctx, solids, warnings),
        build_parts_sheet(ctx),
    ]
    dpi_map = {"A1": 100, "A2": 115, "A3": 135, "A4": 150}
    export = drafting.export_sheets(sheets, out_dir, formats=formats, dpi_map=dpi_map, name=name)
    warnings.extend(export.get("warnings") or [])
    entries = export.get("entries") or []
    checks = drafting.artifact_checks(entries)
    if not checks["dimPerSheetOk"]:
        warnings.append("存在图纸 DIMENSION 少于 4 的图幅")
    if not checks["dimTotalOk"]:
        warnings.append("全模 DIMENSION 少于 20 个")
    if not checks["layersOk"]:
        warnings.append("图纸图层不完整（FRAME/TITLE/DIM）")
    if not checks["svgNoScript"]:
        warnings.append("SVG 安全检查未通过")
    elapsed_ms = (time.time() - started) * 1000.0
    report = {
        "schema": SCHEMA_REPORT,
        "detail": "forming-p1",
        "mode": mode,
        "planSource": "plan.forming" if mode != "sample" else "sample",
        "realParts": sorted({item["file"] for item in used_steps}),
        "target": {"name": ctx.get("componentName") or ctx.get("targetName"),
                   "material": ctx.get("material"),
                   "thicknessMm": round_number(ctx.get("thicknessMm"), 2),
                   "drawDepthMm": round_number(ctx.get("drawDepthMm"), 1),
                   "blankMm": [round_number(ctx["blank"].get("lengthMm"), 2),
                               round_number(ctx["blank"].get("widthMm"), 2)],
                   "plateStackMm": round_number(ctx.get("totalThicknessMm"), 1),
                   "holeCount": len(ctx.get("holes") or [])},
        "sheets": [{
            "id": entry.get("id"),
            "title": entry.get("title"),
            "sheetSize": entry.get("sheetSize"),
            "widthMm": entry.get("widthMm"),
            "heightMm": entry.get("heightMm"),
            "dimCount": entry.get("dimCount"),
            "entityCount": entry.get("entityCount"),
            "attribCount": entry.get("attribCount"),
            "blocks": entry.get("blocks"),
            "layerNames": entry.get("layerNames"),
            "files": {"dxf": entry.get("dxf"), "svg": entry.get("svg"),
                      "pdf": entry.get("pdf"), "png": entry.get("png")},
            "checks": entry.get("checks"),
            "timings": entry.get("timings"),
        } for entry in entries],
        "totals": {
            "sheets": len(entries),
            "dimensionEntities": checks["dimensionEntities"],
            "entities": sum(int(entry.get("entityCount") or 0) for entry in entries),
            "attribs": sum(int(entry.get("attribCount") or 0) for entry in entries),
            "dxfBytes": sum(os.path.getsize(entry["dxf"]) for entry in entries if entry.get("dxf")
                            and os.path.isfile(entry["dxf"])),
        },
        "checks": checks,
        "timings": {"totalMs": round_number(elapsed_ms, 1),
                    "sheets": [entry.get("timings") or {} for entry in entries]},
        "warnings": warnings,
        "assumptions": [
            "拉深深度、拉深系数与压边力按解析式计算，未做有限元仿真",
            "按钣金冲压与拉深假设计算，实际料厚和工艺条件须复核",
            "图纸为成形模参考图，不是经审签的正式模具图纸",
        ],
        "boundaries": list(SAMPLE_BOUNDARIES if mode == "sample" else SAMPLE_BOUNDARIES[1:]),
    }
    result = {
        "ok": bool(entries),
        "schema": SCHEMA_RESULT,
        "sheets": entries,
        "report": report,
        "warnings": warnings,
        "error": None,
    }
    if not entries:
        result["ok"] = False
        result["error"] = "成形模图纸没有生成任何图幅"
    return result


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
        print("用法：hmold_forming_drawings.py --input request.json --output result.json", file=sys.stderr)
        return EXIT_ERROR
    try:
        request = read_json(input_path)
    except Exception as exc:
        notify("请求文件读取失败：" + str(exc))
        return EXIT_ERROR
    code = EXIT_ERROR
    try:
        result = build_forming_drawings(request)
        code = EXIT_OK if result.get("ok") else EXIT_ERROR
    except drafting.DependencyError as exc:
        result = {"ok": False, "error": str(exc), "warnings": []}
        code = EXIT_DEPENDENCY
    except FormingDrawingsError as exc:
        result = {"ok": False, "error": str(exc), "warnings": []}
        code = EXIT_ERROR
    except Exception as exc:
        result = {"ok": False, "error": "成形模图纸生成失败：" + str(exc)[:400],
                  "warnings": [], "trace": traceback.format_exc(limit=4)}
        code = EXIT_ERROR
    try:
        write_json(output_path, result)
    except Exception as exc:
        notify("结果文件写入失败：" + str(exc))
        return EXIT_ERROR
    notify("成形模图纸：" + ("成功" if result.get("ok") else str(result.get("error"))))
    return code


def build_sample_drawings(out_dir, formats=None):
    """
    独立样例入口：生成 4 张 P1 骨架图纸到 out_dir，返回 {ok, sheets, report, warnings}
    """
    request = {"name": "formed-cover-sample", "outDir": out_dir,
               "formats": formats or ["dxf", "svg", "pdf", "png"], "sample": True}
    return build_forming_drawings(request)


if __name__ == "__main__":
    sys.exit(main())

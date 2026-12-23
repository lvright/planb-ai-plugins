#!/usr/bin/env python3
"""
二维图纸排版内核自检：度量、文本框、容器、标题栏、表格、注释框与保留区

被 verify-drawing-layout.mjs 调用；全部用例通过退出码 0，失败 1
"""

import math
import os
import sys

PLUGIN_ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
DRAWING_DIR = os.path.join(PLUGIN_ROOT, "host", "drawing")
if DRAWING_DIR not in sys.path:
    sys.path.insert(0, DRAWING_DIR)

from layout import (Grid, HStack, Rect, VStack, notes_box_layout, table_layout,
                    title_block_layout, ReservedAreas, SheetLayout, Occupancy,
                    place_balloon, place_balloon_group, place_dimension_text, place_leader_label,
                    place_view_label)
from layout.dimension import assign_levels, level_offset, short_dimension_layout
from layout.metrics import MIN_BODY_MM, TextMetrics, default_metrics
from layout.template import (fit_view_grid, layout_view_grid, notes_required_height,
                             sheet_commands, sheet_layout, stack_blocks, zone_layout)
from layout.textbox import TextBox

RESULTS = []


def check(name, fn):
    try:
        detail = fn()
        RESULTS.append((name, True, detail if detail is not None else ""))
        print("  OK   " + name + (("  —  " + str(detail)) if detail else ""))
    except Exception as exc:
        RESULTS.append((name, False, str(exc)))
        print("  FAIL " + name + "  —  " + str(exc))


def approx(value, expected, tolerance, label):
    if abs(float(value) - float(expected)) > tolerance:
        raise AssertionError("%s：%s 与 %s 相差超过 %s" % (label, value, expected, tolerance))


def line_hits_box(line, box, tolerance=0.04):
    """
    轴对齐线段与包围盒相交（表格线与单元格文本用）
    """
    x1, y1, x2, y2 = line
    x0, y0, x3, y3 = box
    left = x0 + tolerance
    right = x3 - tolerance
    bottom = y0 + tolerance
    top = y3 - tolerance
    if right <= left or top <= bottom:
        return False
    if abs(y1 - y2) < 1e-9:
        return bottom < y1 < top and min(x1, x2) < right and max(x1, x2) > left
    if abs(x1 - x2) < 1e-9:
        return left < x1 < right and min(y1, y2) < top and max(y1, y2) > bottom
    return False


def boxes_clear(lines, boxes, label):
    for line in lines:
        for box in boxes:
            if line_hits_box(line, box.bbox()):
                raise AssertionError("%s：文本「%s」与表格线相交 %s" % (label, box.text[:20], line))
    return len(lines)


def assert_inside(cells, label):
    count = 0
    for cell in cells:
        for box in cell.get("boxes") or []:
            if not box.text:
                continue
            if not box.inside(cell["rect"], 0.25):
                raise AssertionError("%s：文本「%s」越出单元格 %s" % (label, box.text[:24], cell["rect"].as_dict()))
            count += 1
    return count


def main():
    metrics = default_metrics()
    print("排版内核自检 · 字体 " + str(metrics.font_path or "fallback") + " · estimated=" + str(metrics.estimated))

    check("文本度量：CJK 宽于 ASCII、行高与字号成比例", lambda: (
        assert_true(metrics.width("中文", 2.5) > metrics.width("AB", 2.5) * 1.2, "CJK 宽度应大于 ASCII"),
        assert_true(metrics.measure("中文", 2.5)["lineHeight"] > metrics.measure("中文", 2.5)["ascent"], "行高应包含 descent"),
        "w(中文)=%.2f w(AB)=%.2f" % (metrics.width("中文", 2.5), metrics.width("AB", 2.5))
    )[-1])

    def wrap_case():
        lines = metrics.wrap("这是一段需要换行的注释文字用来验证换行逻辑", 40.0, 2.5)
        assert_true(len(lines) >= 2, "换行后应多于一行")
        for line in lines:
            assert_true(metrics.width(line, 2.5) <= 40.0 + 0.6, "单行宽度超限")
        return "行数 %d" % len(lines)

    check("文本度量：按宽度换行且每行不超宽", wrap_case)

    def clip_case():
        text, clipped = metrics.clip("超长文本" * 20, 20.0, 2.5)
        assert_true(clipped, "应标记为裁切")
        assert_true(text.endswith("…"), "裁切结果应带省略号")
        assert_true(metrics.width(text, 2.5) <= 20.0 + 0.6, "裁切后仍超宽")
        return text[:12] + "…"

    check("文本度量：超宽裁切并带省略号", clip_case)

    def fit_case():
        size = metrics.fit_size("超长文本" * 20, 20.0, 3.0, MIN_BODY_MM)
        approx(size, MIN_BODY_MM, 1e-6, "缩字号下限")
        assert_true(metrics.fit_size("短", 20.0, 3.0) == 3.0, "短文本不应缩字号")
        return "fit=%.2f" % size

    check("文本度量：缩字号不低于下限", fit_case)

    def textbox_case():
        box = TextBox("中文ABC", 50, 80, 2.5, "middle")
        x0, y0, x1, y1 = box.bbox()
        approx((x0 + x1) / 2.0, 50, 1e-6, "居中框水平中心")
        approx(y1 - y0, box.ascent + box.descent, 1e-6, "框高")
        assert_true(box.inside(Rect(20, 60, 80, 100)), "文本框应落在区域内")
        assert_true(box.intersects(Rect(45, 70, 55, 90)), "文本框应与相交区域命中")
        rotated = TextBox("中文", 10, 10, 2.5, rotate=90)
        assert_true(rotated.bbox()[3] - rotated.bbox()[1] > 3.0, "旋转后包围盒高度应接近文本宽度")
        return "bbox=(%.2f, %.2f, %.2f, %.2f)" % (x0, y0, x1, y1)

    check("文本框：包围盒、居中、旋转与命中断言", textbox_case)

    def container_case():
        rect = Rect(10, 20, 50, 60)
        approx(rect.width, 40, 1e-9, "矩形宽")
        approx(rect.height, 40, 1e-9, "矩形高")
        assert_true(rect.contains(Rect(20, 30, 40, 50)), "包含关系")
        approx(rect.intersection_area(Rect(30, 40, 70, 80)), 400, 1e-9, "相交面积")
        stack = VStack(10, 100, 50, gap=2.0)
        approx(stack.measure([10, 20]), 32, 1e-9, "VStack 高度")
        places = stack.places([10, 20])
        approx(places[0].top, 100, 1e-9, "VStack 第一块顶部")
        approx(places[1].top, 88, 1e-9, "VStack 第二块顶部")
        hstack = HStack(10, 0, 20, gap=1.0)
        approx(hstack.measure([10, 30]), 41, 1e-9, "HStack 宽度")
        grid = Grid(10, 100, [20, 30])
        cell = grid.cell(1, 1, [10, 12])
        approx(cell.left, 30, 1e-9, "Grid 第二列左边")
        approx(cell.top, 90, 1e-9, "Grid 第二行顶部")
        return "Rect/VStack/HStack/Grid OK"

    check("容器：矩形、纵栈、横栈与网格测量", container_case)

    sample_meta = {
        "title": "注塑模具总装图（A1）", "drawingNo": "MD-TEST-01", "designer": "iuniva",
        "checker": "待复核", "process": "待复核", "standardizer": "—", "approver": "—",
        "date": "2026-12-09", "material": "P20（1.2311）", "weight": "12.3 kg",
        "hardness": "28-32 HRC", "scale": "1:2", "sheetTotal": 5, "sheetIndex": 1,
        "company": "iuniva 注塑模具工程", "stage": "加工图 A", "revision": "A", "version": "2.2.0",
    }

    def title_case():
        layout = title_block_layout(500, 10, 180, 64, sample_meta)
        count = assert_inside(layout["cells"], "标题栏")
        boxes = [box for cell in layout["cells"] for box in cell["boxes"]]
        boxes_clear([line for line in layout["lines"] if line[0] == line[2] or line[1] == line[3]], boxes, "标题栏")
        for box in boxes:
            if box.text:
                assert_true(box.size >= MIN_BODY_MM - 1e-6, "标题栏字号低于下限：%.2f" % box.size)
        assert_true(not layout["warnings"], "正常标题栏不应有 warning：%s" % layout["warnings"])
        return "%d 个文本，全部在格内" % count

    check("标题栏：文本在单元格内、不压线、字号不低", title_case)

    def title_clip_case():
        meta = dict(sample_meta)
        meta["title"] = "超长图名" * 30
        layout = title_block_layout(500, 10, 180, 64, meta)
        assert_true(layout["warnings"], "超长标题应产生裁切告警")
        const = [box for cell in layout["cells"] for box in cell["boxes"]]
        assert_inside(layout["cells"], "标题栏")
        return layout["warnings"][0][:40]

    check("标题栏：超长值裁切并告警", title_clip_case)

    table_columns = [
        {"title": "序号", "width": 12, "align": "middle"},
        {"title": "名称", "width": 60},
        {"title": "材料 / 规格", "width": 52},
    ]
    table_rows = [
        ["1", "落料凸模", "SKD11 / HRC60"],
        ["2", "导柱 Φ20 H7/g6", "SUJ2 / GB/T 4169.4-2006"],
        ["3", "超长名称测试：" + "顶针" * 24, "—"],
    ]

    def table_case():
        layout = table_layout(20, 120, table_columns, table_rows, heading="模具明细表", row_height=5.0)
        count = assert_inside(layout["cells"], "表格")
        boxes = [box for cell in layout["cells"] for box in cell["boxes"]]
        boxes_clear(layout["lines"], boxes, "表格")
        assert_true(layout["rows"] == 3, "应绘制 3 行")
        assert_true(layout["warnings"], "超长单元格应产生裁切告警")
        assert_true(all(box.size >= 1.8 - 1e-6 for box in boxes), "表格字号低于下限")
        return "%d 个文本，%d 条裁切告警" % (count, len(layout["warnings"]))

    check("表格：单元格内排版、0 压线、超长裁切告警", table_case)

    def table_overflow_case():
        rows = [["%d" % index, "零件 %d" % index, "—"] for index in range(30)]
        layout = table_layout(20, 120, table_columns, rows, heading="长明细表", row_height=5.0, max_height=40.0)
        assert_true(layout["rows"] < 30, "超出高度应减少绘制行数")
        assert_true(any("超出可用高度" in warning for warning in layout["warnings"]), "缺少超行告警")
        return "绘制 %d / %d 行" % (layout["rows"], layout["rowsTotal"])

    check("表格：超出行数时裁行并告警", table_overflow_case)

    def table_font_case():
        layout = table_layout(20, 120, table_columns, [["1", "低字号", "—"]], font_size=1.5)
        assert_true(any("低于下限" in warning for warning in layout["warnings"]), "低字号应告警")
        assert_true(layout["cells"][-1]["boxes"][0].size >= 1.8 - 1e-6, "低字号应抬到下限")
        return "字号已抬到 %.2f" % layout["cells"][-1]["boxes"][0].size

    check("表格：请求字号低于下限时抬高并告警", table_font_case)

    def notes_case():
        layout = notes_box_layout(20, 140, 160, 50, "技术要求",
                                  ["未注圆角 R0.5，未注公差按 GB/T 1804-m。",
                                   "超长注释：" + "冷却水路需保压 1.0 MPa 保持 30 分钟。" * 6], base_size=2.0)
        assert_true(not layout["warnings"], "高度足够的注释框不应裁切：%s" % layout["warnings"])
        for text in layout["texts"]:
            box = TextBox(text["text"], text["x"], text["y"], text["size"], text["anchor"], text["bold"])
            assert_true(box.inside(layout["rect"], 0.2), "注释文本越出框")
        return "%d 行" % layout["linesDrawn"]

    check("注释框：换行落在框内、不越界", notes_case)

    def notes_overflow_case():
        layout = notes_box_layout(20, 140, 160, 20, "技术要求", ["长注释：" + "内容" * 120], base_size=2.0)
        assert_true(layout["clipped"] > 0, "应裁切")
        assert_true(any("超出框高" in warning for warning in layout["warnings"]), "缺少超框告警")
        return "裁切 %d 行" % layout["clipped"]

    check("注释框：超出框高时裁切并告警", notes_overflow_case)

    def notes_font_case():
        layout = notes_box_layout(20, 140, 160, 40, "注记", ["1.5 mm 字号测试"], base_size=1.5)
        approx(layout["bodySize"], 1.8, 1e-6, "注释字号下限")
        assert_true(layout["fontAdjusted"], "应记录字号修正")
        return "抬到 %.2f mm" % layout["bodySize"]

    check("注释框：字号低于下限时抬到 1.8 mm", notes_font_case)

    def reserved_case():
        sheet = SheetLayout(841, 594)
        areas = ReservedAreas(sheet.frame)
        areas.add("titleBlock", sheet.title_block_rect(180, 56), "标题栏")
        areas.add("table", Rect(455, 300, 825, 360), "方案参数表")
        areas.add("notes", Rect(455, 100, 825, 160), "技术要求")
        assert_true(not areas.warnings(), "不重叠区域不应告警：%s" % areas.warnings())
        areas.add("table2", Rect(400, 320, 500, 340), "重叠表格")
        assert_true(areas.warnings(), "重叠保留区应告警")
        return areas.warnings()[0][:40]

    check("图纸保留区：重叠可检测并告警", reserved_case)

    def dimension_case():
        normal = short_dimension_layout(60.0, 12.0, 3.5)
        assert_true(normal["mode"] == "normal", "长尺寸应为 normal")
        outside = short_dimension_layout(14.0, 12.0, 3.5)
        assert_true(outside["mode"] == "text_outside", "中等短尺寸应把文字移到线外")
        tiny = short_dimension_layout(5.0, 12.0, 3.5)
        assert_true(tiny["mode"] == "arrows_outside", "极短尺寸应箭头外置")
        levels = assign_levels([
            {"p1": 0, "p2": 100, "side": "+", "span": 100},
            {"p1": 20, "p2": 60, "side": "+", "span": 40},
            {"p1": 120, "p2": 160, "side": "+", "span": 40},
        ], spacing=2.0)
        assert_true(levels[0] >= levels[1] + 2.0, "长尺寸应分到更外层")
        assert_true(levels[2] == levels[1], "不相交的尺寸可共用层")
        assert_true(level_offset(1, 3.5) > level_offset(0, 3.5), "层偏移应递增")
        return "normal/text_outside/arrows_outside + 分层 OK"

    check("尺寸求解：短尺寸降级与分层", dimension_case)

    def annotation_case():
        frame = Rect(25, 10, 831, 584)
        occupancy = Occupancy(frame)
        occupancy.add_text((100, 300, 160, 310), "已有文字")
        occupancy.add_rect(Rect(600, 10, 780, 74), "titleBlock", "标题栏")
        occupancy.add_rect(Rect(300, 300, 420, 400), "view", "俯视图")
        occupancy.add_segment((100, 305, 500, 305), "DIM")
        anchor = (420, 400)
        placed = place_leader_label(anchor, "引线注记", 2.1, occupancy)
        assert_true(placed is not None, "应能放置引线标签")
        assert_true(not occupancy.text_conflicts(placed["box"]), "引线标签不得压已有文字")
        assert_true(not occupancy.rect_conflicts(placed["box"]), "引线标签不得压保留区/视图")
        for index in range(len(placed["points"]) - 1):
            first = placed["points"][index]
            second = placed["points"][index + 1]
            box = (min(first[0], second[0]), min(first[1], second[1]),
                   max(first[0], second[0]), max(first[1], second[1]))
            assert_true(not occupancy.text_conflicts(box), "引线不得穿过文字")
        again = place_leader_label(anchor, "引线注记", 2.1, occupancy)
        assert_true(again["box"] == placed["box"], "相同输入必须得到相同标签位置")
        return "标签 (%.1f, %.1f)" % (placed["text_x"], placed["baseline"])

    check("标注求解：引线标签避让与确定性", annotation_case)

    def view_label_case():
        frame = Rect(25, 10, 831, 584)
        occupancy = Occupancy(frame)
        occupancy.add_segment((400, 350, 400, 375), "DIM")
        placed = place_view_label(400.0, 361.5, [("A—A", 3.4, 0.0), ("阶梯剖视 1:1.5", 2.4, -4.4)],
                                  occupancy)
        assert_true(placed is not None, "视图标题应能避开尺寸线")
        assert_true(abs(placed["dy"]) > 0.01 or abs(placed["dx"]) > 0.01, "原位置压线时应发生平移")
        return "平移 (%.1f, %.1f)" % (placed["dx"], placed["dy"])

    check("标注求解：视图标题避开尺寸线", view_label_case)

    def balloon_case():
        frame = Rect(25, 10, 831, 584)
        occupancy = Occupancy(frame)
        occupancy.add_text((430, 400, 470, 410), "已有文字")
        placed = place_balloon((420, 400), 3.0, 2.4, occupancy)
        assert_true(placed is not None, "应能放置气泡")
        assert_true(not occupancy.text_conflicts((placed["cx"] - 3, placed["cy"] - 3,
                                              placed["cx"] + 3, placed["cy"] + 3)),
                "气泡不得压已有文字")
        return "圆心 (%.1f, %.1f)" % (placed["cx"], placed["cy"])

    check("标注求解：BOM 气泡避让", balloon_case)

    def balloon_group_case():
        frame = Rect(25, 10, 831, 584)
        occupancy = Occupancy(frame)
        occupancy.add_text((520, 300, 620, 320), "占用文字")
        anchors = [(300, 400), (320, 380), (280, 360), (310, 340)]
        group = place_balloon_group(anchors, 3.0, 2.4, occupancy)
        assert_true(group is not None, "应能成组放置 BOM 气泡")
        assert_true(len(group["leaders"]) == len(anchors), "气泡数量应与锚点一致")
        lane = group["lane"]
        for item in group["circles"]:
            assert_true(abs(item["cx"] - lane) < 1e-6 or abs(item["cy"] - lane) < 1e-6,
                        "同组气泡应落在同一条车道")
        second = place_balloon_group(anchors, 3.0, 2.4, occupancy)
        assert_true(second["lane"] == group["lane"], "相同输入必须得到相同车道")
        return "车道 %s x=%.1f · %d 个气泡" % (group["side"], lane, len(group["leaders"]))

    check("标注求解：BOM 气泡成组共享主干", balloon_group_case)

    def dim_text_case():
        frame = Rect(25, 10, 831, 584)
        occupancy = Occupancy(frame)
        occupancy.add_text((290, 250, 310, 260), "注记文字")
        placed = place_dimension_text(300.0, 255.0, "250", 3.5, 0.0, occupancy)
        assert_true(placed is not None, "尺寸文字应能避让注记")
        assert_true(not occupancy.text_conflicts((placed["x"] - 2, placed["baseline"] - 1,
                                              placed["x"] + 2, placed["baseline"] + 1)),
                "尺寸文字不得压注记")
        return "偏移 %.1f mm" % placed["moved"]

    check("标注求解：尺寸文字避让注记", dim_text_case)

    def template_sheets_case():
        notes = ["1. 尺寸单位为毫米（mm），未注公差按 GB/T 1804-m。",
                 "2. 未注圆角 R1，未注倒角 C0.5；去毛刺、锐边倒钝。"]
        for paper, orientation in (("A4", "landscape"), ("A4", "portrait"), ("A3", "landscape"), ("A1", "landscape")):
            sheet = sheet_layout(paper, orientation, notes_lines=notes, notes_base_size=2.6)
            frame = sheet["frame"]
            title = sheet["title"]
            body = sheet["notes"]
            content = sheet["content"]
            assert_true(frame.contains(title, 0.01), paper + " 标题栏应落在图框内")
            assert_true(frame.contains(body, 0.01), paper + " 说明栏应落在图框内")
            assert_true(title.intersection_area(body) < 1e-6, paper + " 标题栏与说明栏不得重叠")
            assert_true(title.intersection_area(content) < 1e-6, paper + " 标题栏不得侵入内容区")
            assert_true(body.intersection_area(content) < 1e-6, paper + " 说明栏不得侵入内容区")
            assert_true(content.height > 40.0, paper + " 内容区过小")
        long_notes = ["技术要求说明第 %d 条：长文本用于验证说明栏自动上移且不裁切内容，覆盖多行换行。" % i
                      for i in range(14)]
        grown = sheet_layout("A3", "landscape", notes_lines=long_notes, notes_base_size=2.6)
        assert_true(grown["bandHeight"] > 56.0, "长说明应扩展底部带高度")
        assert_true(grown["notes"].height >= notes_required_height(
            grown["notes"].width, long_notes, "技术要求 / NOTES", default_metrics(), 2.6) - 0.1,
            "扩展后的说明栏应容纳全部文本")
        assert_true(grown["notes"].intersection_area(grown["content"]) < 1e-6, "扩展后不得侵入内容区")
        return "4 种图幅 + 长说明扩展"

    check("图纸模板：标题栏/说明栏/内容区互不重叠", template_sheets_case)

    def template_commands_case():
        sheet = sheet_layout("A3", "landscape", notes_lines=["1. 技术要求"], notes_base_size=2.4)
        commands = sheet_commands(sheet, {"title": "测试", "drawingNo": "T-1", "company": "iuniva"},
                                  ["1. 技术要求"], metrics=default_metrics())
        assert_true(len(commands["lines"]) > 20 and len(commands["texts"]) > 10, "模板应产出图框、分区与标题栏")
        zones = zone_layout(sheet, default_metrics())
        assert_true(zones["columns"] >= 2 and zones["rows"] >= 2, "分区数量不足")
        for item in zones["texts"]:
            box = TextBox(item["text"], item["x"], item["y"], item["size"], "middle", False,
                          metrics=default_metrics()).bbox()
            assert_true(sheet["outer"].contains_point(box[0], box[1], 0.5)
                        and sheet["outer"].contains_point(box[2], box[3], 0.5), "分区号应落在图框与图纸边框之间")
        return "%d 线 · %d 文本" % (len(commands["lines"]), len(commands["texts"]))

    check("图纸模板：图框分区与标题栏组合", template_commands_case)

    def view_grid_case():
        area = Rect(29, 70, 406, 283)
        views = [
            {"id": "top", "w": 120, "h": 40, "col": 1, "row": 0, "margin": {"left": 12, "right": 12, "top": 2, "bottom": 12}},
            {"id": "front", "w": 120, "h": 80, "col": 1, "row": 1, "margin": {"left": 12, "right": 12, "top": 2, "bottom": 12}},
            {"id": "right", "w": 30, "h": 80, "col": 2, "row": 1, "margin": {"left": 12, "right": 12, "top": 2, "bottom": 12}},
        ]
        fitted = fit_view_grid(views, area, preferred=2.0)
        assert_true(fitted["fits"], "三视图应在 A3 内容区内放下")
        assert_true(fitted["ratio"] in [2.0, 1.5, 1.0, 2.0 / 3.0, 0.5, 0.4, 1.0 / 3.0, 0.25, 0.2], "应选标准比例")
        for result in fitted["placements"]:
            assert_true(area.contains(Rect(result["cellX"], result["cellY"],
                                           result["cellX"] + result["cellW"], result["cellY"] + result["cellH"]), 0.01),
                        "视图单元应落在内容区内")
            assert_true(abs(result["w"] / max(0.01, result["h"]) - 0) > 0, "视图尺寸无效")
        placements = fitted["placements"]
        for index, first in enumerate(placements):
            for second in placements[index + 1:]:
                overlap_w = min(first["cellX"] + first["cellW"], second["cellX"] + second["cellW"]) - max(first["cellX"], second["cellX"])
                overlap_h = min(first["cellY"] + first["cellH"], second["cellY"] + second["cellH"]) - max(first["cellY"], second["cellY"])
                assert_true(overlap_w <= 0.01 or overlap_h <= 0.01, "视图单元不得互压")
        too_big = layout_view_grid(views, area, 4.0)
        assert_true(not too_big["fits"], "放大后应报告放不下而不是挤压")
        return "比例 %s · %d 视图" % (fitted["ratio"], len(placements))

    check("视图网格：标准比例、不重叠、不挤压", view_grid_case)

    def stack_case():
        area = Rect(0, 0, 100, 60)
        result = stack_blocks(area, [20, 20, 20], gap=4)
        assert_true(result["overflow"] > 0, "超出高度应报告 overflow")
        assert_true(all(item["bottom"] >= area.bottom - 1e-6 for item in result["placements"]), "堆叠块不得越出区域")
        return "溢出 %.1f mm" % result["overflow"]

    check("堆叠区：溢出可见且不越界", stack_case)

    failed = [item for item in RESULTS if not item[1]]
    print("")
    print("排版内核自检：%d 通过 / %d 失败" % (len(RESULTS) - len(failed), len(failed)))
    return 0 if not failed else 1


def assert_true(condition, message):
    if not condition:
        raise AssertionError(message)
    return True


if __name__ == "__main__":
    sys.exit(main())

"""
二维图纸排版极端夹具：长文本、大表格、小/大图幅、密集标注与确定性

被 verify-drawing-layout.mjs 调用；20 组用例全部通过退出码 0，失败 1
"""

import math
import os
import sys

PLUGIN_ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
DRAWING_DIR = os.path.join(PLUGIN_ROOT, "host", "drawing")
if DRAWING_DIR not in sys.path:
    sys.path.insert(0, DRAWING_DIR)

from layout import Rect, notes_box_layout, table_layout, title_block_layout
from layout import Occupancy, ReservedAreas, SheetLayout
from layout import place_balloon_group, place_dimension_text, place_free_label, place_leader_label, place_view_label
from layout.dimension import assign_levels, level_offset, short_dimension_layout
from layout.metrics import default_metrics
from layout.textbox import TextBox

METRICS = default_metrics()
RESULTS = []


def check(name, fn):
    try:
        detail = fn()
        RESULTS.append((name, True, detail or ""))
        print("  OK   " + name + (("  —  " + str(detail)) if detail else ""))
    except Exception as exc:
        RESULTS.append((name, False, str(exc)))
        print("  FAIL " + name + "  —  " + str(exc))


def boxes_of(texts):
    return [TextBox(item["text"], item["x"], item["y"], item["size"],
                    item.get("anchor") or "start", item.get("bold") or False,
                    item.get("rotate") or 0.0, metrics=METRICS)
            for item in texts]


def assert_inside(boxes, rect, label):
    for box in boxes:
        bbox = box.bbox()
        if bbox[0] < rect.left - 0.6 or bbox[1] < rect.bottom - 0.6 \
                or bbox[2] > rect.right + 0.6 or bbox[3] > rect.top + 0.6:
            raise AssertionError("%s 越出区域：%r" % (label, bbox))
    return len(boxes)


def assert_no_text_overlap(boxes, label):
    for index in range(len(boxes)):
        for other in range(index + 1, len(boxes)):
            if boxes[index].bbox()[0] < boxes[other].bbox()[2] - 0.1 \
                    and boxes[other].bbox()[0] < boxes[index].bbox()[2] - 0.1 \
                    and boxes[index].bbox()[1] < boxes[other].bbox()[3] - 0.1 \
                    and boxes[other].bbox()[1] < boxes[index].bbox()[3] - 0.1:
                raise AssertionError("%s 存在文本互压：%r / %r"
                                     % (label, boxes[index].text, boxes[other].text))
    return len(boxes)


TITLE_META = {
    "title": "注塑模具型腔镶件加工图（含收缩与热处理说明）",
    "drawingNo": "FBX-MD-2026-0001-R3",
    "company": "东莞市诺高汽车空调设备有限公司",
    "stage": "正式生产", "version": "V3.2", "material": "718H 预硬模具钢",
    "weight": "12.6 kg", "hardness": "HRC 32-36", "scale": "1:1.5",
    "revision": "C", "sheetTotal": "12", "sheetIndex": "3",
    "designer": "张工", "checker": "李工", "process": "王工",
    "standardizer": "赵工", "approver": "陈工", "date": "2026-12-09",
}


def long_title_case():
    layout = title_block_layout(40.0, 56.0, 180.0, 56.0, TITLE_META, metrics=METRICS)
    boxes = boxes_of(layout["texts"])
    assert_inside(boxes, layout["rect"], "长中文标题")
    if layout["clipped"] <= 0 and not layout["warnings"]:
        raise AssertionError("超长标题应裁切或告警")
    return "%d 个文本 · clipped %d" % (len(boxes), layout["clipped"])


def bom_100_rows_case():
    columns = [{"title": "序号", "width": 10}, {"title": "名称", "width": 60},
               {"title": "规格", "width": 55}, {"title": "数量", "width": 14}]
    rows = [[str(index + 1), "标准件名称 %d" % (index + 1), "M%d×%d" % (6 + index % 8, 10 + index % 40), "1"]
            for index in range(100)]
    layout = table_layout(20.0, 260.0, columns, rows, row_height=4.5, header_height=6.0,
                          heading="100 行明细表", max_height=200.0, metrics=METRICS)
    assert_inside(boxes_of(layout["texts"]), layout["rect"], "100 行 BOM")
    if not layout["warnings"]:
        raise AssertionError("100 行表格应提示未绘制行")
    return "%d 个文本 · %d 条告警" % (len(layout["texts"]), len(layout["warnings"]))


def a4_sheet_case():
    sheet = SheetLayout(297.0, 210.0)
    layout = title_block_layout(sheet.title_block_rect().left, sheet.title_block_rect().bottom,
                                180.0, 56.0, dict(TITLE_META, title="A4 零件图"), metrics=METRICS)
    assert_inside(boxes_of(layout["texts"]), sheet.frame, "A4 标题栏")
    return "A4 图框 %.0f×%.0f" % (sheet.frame.width, sheet.frame.height)


def a0_sheet_case():
    sheet = SheetLayout(1189.0, 841.0)
    layout = title_block_layout(sheet.title_block_rect().left, sheet.title_block_rect().bottom,
                                180.0, 56.0, dict(TITLE_META, title="A0 总装图"), metrics=METRICS)
    assert_inside(boxes_of(layout["texts"]), sheet.frame, "A0 标题栏")
    return "A0 图框 %.0f×%.0f" % (sheet.frame.width, sheet.frame.height)


def thin_plate_case():
    columns = [{"title": "板厚", "width": 14}, {"title": "材料", "width": 28},
               {"title": "热处理", "width": 40}, {"title": "备注", "width": 52}]
    rows = [["0.8 mm", "SUS304", "固溶处理并做平整度校验", "薄板易变形，加工与检测均需真空吸附"]]
    layout = table_layout(25.0, 60.0, columns, rows, row_height=6.0, metrics=METRICS)
    assert_inside(boxes_of(layout["texts"]), layout["rect"], "薄板表格")
    return "%d 个文本" % len(layout["texts"])


def many_views_case():
    sheet = SheetLayout(594.0, 420.0)
    occupancy = Occupancy(sheet.frame)
    views = []
    for row in range(3):
        for column in range(4):
            rect = Rect(60.0 + column * 90.0, 120.0 + row * 70.0,
                        60.0 + column * 90.0 + 80.0, 120.0 + row * 70.0 + 60.0)
            views.append(rect)
            occupancy.add_rect(rect, "view", "视图 %d" % (row * 4 + column + 1))
    placed = []
    for index, rect in enumerate(views):
        found = place_view_label(rect.center_x, rect.bottom - 3.0,
                                 [("视图 %d" % (index + 1), 2.4, 0.0), ("比例 1:2", 1.8, 3.2)],
                                 occupancy, metrics=METRICS, view_boxes=[(view.left, view.bottom, view.right, view.top) for view in views])
        if found is None:
            raise AssertionError("第 %d 个视图标题放不下" % (index + 1))
        placed.append(found)
        for line_index, line in enumerate([("视图 %d" % (index + 1), 2.4, 0.0), ("比例 1:2", 1.8, 3.2)]):
            occupancy.add_text(TextBox(line[0], rect.center_x + found["dx"],
                                       rect.bottom - 3.0 + found["dy"] + line[2], line[1],
                                       "middle", False, 0.0, metrics=METRICS).bbox(), line[0])
    return "%d 个多腔视图标题" % len(placed)


def dense_leaders_case():
    sheet = SheetLayout(420.0, 297.0)
    occupancy = Occupancy(sheet.frame)
    for row in range(3):
        for column in range(3):
            occupancy.add_rect(Rect(80.0 + column * 90.0, 140.0 + row * 60.0,
                                    80.0 + column * 90.0 + 70.0, 140.0 + row * 60.0 + 45.0),
                               "view", "视图")
    placed = []
    for index in range(20):
        anchor = (40.0 + (index % 5) * 62.0, 60.0 + (index // 5) * 40.0)
        found = place_leader_label(anchor, "密集标注 %d" % (index + 1), 1.8, occupancy,
                                   metrics=METRICS)
        if found is None:
            raise AssertionError("密集标注 %d 放置失败" % (index + 1))
        placed.append(found)
        occupancy.add_text(TextBox("密集标注 %d" % (index + 1), found["text_x"],
                                   found["baseline"], 1.8, found["anchor"], False, 0.0,
                                   metrics=METRICS).bbox(), "密集标注")
    boxes = [TextBox("密集标注 %d" % (index + 1), item["text_x"], item["baseline"], 1.8,
                     item["anchor"], False, 0.0, metrics=METRICS) for index, item in enumerate(placed)]
    assert_no_text_overlap(boxes, "密集标注")
    return "%d 条引线无互压" % len(boxes)


def balloons_20_case():
    anchors = [(40.0 + (index % 5) * 55.0, 50.0 + (index // 5) * 35.0) for index in range(20)]
    occupancy = Occupancy(Rect(10.0, 10.0, 410.0, 287.0))
    group = place_balloon_group(anchors, 3.0, 2.4, occupancy, metrics=METRICS)
    if group is None:
        raise AssertionError("20 个 BOM 气泡放不下")
    circles = group["circles"]
    for index in range(len(circles)):
        for other in range(index + 1, len(circles)):
            if math.hypot(circles[index]["cx"] - circles[other]["cx"],
                          circles[index]["cy"] - circles[other]["cy"]) < 5.9:
                raise AssertionError("气泡重叠：%d / %d" % (index + 1, other + 1))
    return "车道 %s · %d 个气泡" % (group["side"], len(circles))


def levels_50_case():
    items = []
    for index in range(50):
        start = (index * 7) % 300
        items.append({"p1": start, "p2": start + 40 + index % 30, "side": "+" if index % 2 == 0 else "-",
                      "span": 40 + index % 30})
    levels = assign_levels(items, spacing=2.0)
    if len(levels) != 50 or min(levels) < 0:
        raise AssertionError("分层结果异常")
    if level_offset(2, 3.5) <= level_offset(1, 3.5):
        raise AssertionError("层偏移未递增")
    return "50 条尺寸 · 最大层偏移 %.1f" % max(levels)


def short_dimension_case():
    modes = [short_dimension_layout(span, 12.0, 3.5)["mode"] for span in (1.0, 6.0, 14.0, 80.0)]
    expected = ["arrows_outside", "arrows_outside", "text_outside", "normal"]
    if modes != expected:
        raise AssertionError("短尺寸降级异常：%r" % (modes,))
    return " / ".join(modes)


def notes_10_paragraph_case():
    notes = ["第 %d 条：加工前确认基准、余量与热处理状态，避免重复装夹带来的误差。" % (index + 1)
             for index in range(20)]
    layout = notes_box_layout(30.0, 200.0, 170.0, 40.0, "技术要求 / NOTES", notes, metrics=METRICS,
                              base_size=2.4)
    assert_inside(boxes_of(layout["texts"]), layout["rect"], "10 段注释")
    if not layout["warnings"]:
        raise AssertionError("10 段注释应提示裁切")
    return "绘制 %d 行 · clipped %d" % (layout["linesDrawn"], layout["clipped"])


def rotated_dimension_case():
    occupancy = Occupancy(Rect(10.0, 10.0, 410.0, 287.0))
    occupancy.add_rect(Rect(200.0, 150.0, 260.0, 200.0), "table", "参数表")
    found = place_dimension_text(180.0, 170.0, "Φ25H7", 3.2, 90.0, occupancy,
                                 metrics=METRICS, max_shift=30.0)
    if found is None:
        raise AssertionError("旋转尺寸文字放置失败")
    box = TextBox("Φ25H7", found["x"], found["baseline"], 3.2, "middle", False, 90.0, metrics=METRICS)
    if occupancy.text_conflicts(box.bbox()) or occupancy.rect_conflicts(box.bbox()):
        raise AssertionError("旋转尺寸文字仍冲突")
    return "偏移 %.1f mm" % found["moved"]


def narrow_column_case():
    columns = [{"title": "序号", "width": 4}, {"title": "名称", "width": 5},
               {"title": "规格说明", "width": 6}]
    rows = [["1", "特别长的中文零件名称示例", "M6×12 内六角圆柱头螺钉"]]
    layout = table_layout(20.0, 80.0, columns, rows, row_height=5.0, metrics=METRICS)
    assert_inside(boxes_of(layout["texts"]), layout["rect"], "窄列")
    if layout["clipped"] <= 0:
        raise AssertionError("窄列应产生裁切告警")
    return "clipped %d" % layout["clipped"]


def reserved_overlap_case():
    sheet = SheetLayout(420.0, 297.0)
    reserved = ReservedAreas(sheet.frame)
    reserved.add("table", Rect(40.0, 120.0, 160.0, 200.0), "参数表")
    reserved.add("notes", Rect(100.0, 150.0, 220.0, 220.0), "技术要求")
    pairs = reserved.overlaps()
    if not pairs:
        raise AssertionError("重叠保留区应被检出")
    return "%d 对重叠" % len(pairs)


def occupancy_200_case():
    occupancy = Occupancy(Rect(0.0, 0.0, 500.0, 400.0))
    for index in range(200):
        x = 10.0 + (index * 37) % 420
        y = 10.0 + (index * 53) % 330
        occupancy.add_text((x, y, x + 20, y + 6), "文本 %d" % index)
    hit_a = occupancy.text_conflicts((10.0, 10.0, 40.0, 30.0))
    hit_b = occupancy.text_conflicts((2000.0, 2000.0, 2050.0, 2050.0))
    if not hit_a or hit_b:
        raise AssertionError("占用索引查询异常")
    return "200 文本框 · 命中 %d" % len(hit_a)


def overlapping_labels_case():
    occupancy = Occupancy(Rect(10.0, 10.0, 410.0, 287.0))
    for index in range(10):
        occupancy.add_text((40.0 + index * 2.0, 100.0, 80.0 + index * 2.0, 106.0), "静态文本")
    placed = []
    for index in range(20):
        found = place_free_label(150.0, 120.0, "标签 %d" % index, 2.0, "start", occupancy,
                                 metrics=METRICS, max_shift=60.0, step=4.0)
        if found is None:
            raise AssertionError("第 %d 个标签放不下" % index)
        placed.append(found)
        occupancy.add_text(TextBox("标签 %d" % index, found["x"], found["baseline"], 2.0,
                                   "start", False, 0.0, metrics=METRICS).bbox(), "标签 %d" % index)
    boxes = [TextBox("标签 %d" % index, item["x"], item["baseline"], 2.0, "start", False, 0.0,
                     metrics=METRICS) for index, item in enumerate(placed)]
    assert_no_text_overlap(boxes, "重叠标签")
    return "%d 个标签无互压" % len(boxes)


def long_ascii_case():
    columns = [{"title": "名称", "width": 40}, {"title": "详细规格", "width": 50}]
    rows = [["LONG-ASCII-NAME-" + "X" * 60, "M6×12-ISO4762-12.9-ZINC-PLATED"]]
    layout = table_layout(20.0, 60.0, columns, rows, row_height=5.0, metrics=METRICS)
    if layout["clipped"] <= 0:
        raise AssertionError("超长 ASCII 应裁切")
    return "clipped %d" % layout["clipped"]


def mixed_wrap_case():
    text = "Cooling circuit CV1 / 冷却回路 1：距型面 14.4 mm，间距 25 mm；baffle 隔水片 2 件"
    layout = notes_box_layout(30.0, 200.0, 90.0, 40.0, "混合排版", [text], metrics=METRICS)
    if layout["linesDrawn"] < 2:
        raise AssertionError("混合文本应换行")
    return "绘制 %d 行" % layout["linesDrawn"]


def title_fields_case():
    layout = title_block_layout(40.0, 56.0, 180.0, 56.0, TITLE_META, metrics=METRICS)
    values = {item["text"] for item in layout["texts"]}
    for field in ("单位名称", "图样代号", "材料", "比例", "设计", "日期"):
        if not any(field in value for value in values):
            raise AssertionError("标题栏缺少字段：" + field)
    return "字段齐全 · %d 个文本" % len(values)


def determinism_case():
    first = []
    for _ in range(2):
        group = place_balloon_group([(40.0 + index * 12.0, 60.0 + index * 9.0) for index in range(12)],
                                    3.0, 2.4, Occupancy(Rect(10.0, 10.0, 410.0, 287.0)), metrics=METRICS)
        first.append(group)
    if first[0] != first[1]:
        raise AssertionError("气泡成组两次结果不一致")
    levels = assign_levels([{"p1": index * 10, "p2": index * 10 + 30, "side": "+", "span": 30}
                            for index in range(10)], spacing=2.0)
    if levels != assign_levels([{"p1": index * 10, "p2": index * 10 + 30, "side": "+", "span": 30}
                                for index in range(10)], spacing=2.0):
        raise AssertionError("分层两次结果不一致")
    return "气泡与分层均确定性"


CASES = [
    ("长中文标题（40 字）", long_title_case),
    ("100 行明细表", bom_100_rows_case),
    ("A4 小图幅", a4_sheet_case),
    ("A0 大图幅", a0_sheet_case),
    ("薄板参数表", thin_plate_case),
    ("12 个多腔视图标题", many_views_case),
    ("20 条密集引线", dense_leaders_case),
    ("20 个 BOM 气泡", balloons_20_case),
    ("50 条尺寸分层", levels_50_case),
    ("短尺寸降级四档", short_dimension_case),
    ("20 段注释裁切", notes_10_paragraph_case),
    ("旋转尺寸文字避让", rotated_dimension_case),
    ("4-6 mm 窄列表格", narrow_column_case),
    ("保留区重叠告警", reserved_overlap_case),
    ("200 文本框占用索引", occupancy_200_case),
    ("20 个重叠标签求解", overlapping_labels_case),
    ("80 字符 ASCII 名称", long_ascii_case),
    ("中英混合换行", mixed_wrap_case),
    ("标题栏字段齐全", title_fields_case),
    ("极端夹具确定性", determinism_case),
]


def main():
    print("二维图纸排版极端夹具：%d 组" % len(CASES))
    for name, fn in CASES:
        check(name, fn)
    passed = sum(1 for item in RESULTS if item[1])
    failed = len(RESULTS) - passed
    print("极端夹具：%d 通过 / %d 失败" % (passed, failed))
    return 0 if failed == 0 else 1


if __name__ == "__main__":
    sys.exit(main())

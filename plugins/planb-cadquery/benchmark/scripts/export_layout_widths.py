"""
导出 JS 侧共用的字宽表：从排版内核的字体度量生成紧凑 JSON

用法
    python3 export_layout_widths.py [--output path] [--check]

--check 只比较现有文件与当前系统字体度量，结构或数值偏差超过 12% 时退出码 1，
用于 CI 检查 JS 宽度表没有被手改或长期未更新
"""

import argparse
import json
import os
import sys

PLUGIN_ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
DRAWING_DIR = os.path.join(PLUGIN_ROOT, "host", "drawing")
if DRAWING_DIR not in sys.path:
    sys.path.insert(0, DRAWING_DIR)

from layout.metrics import LINE_SPACING, default_metrics

SCHEMA = "planb.layout-widths/1"
DEFAULT_OUTPUT = os.path.join(DRAWING_DIR, "layout", "widths.json")
ASCII_FIRST = 32
ASCII_LAST = 126
DRIFT_LIMIT = 0.12


def build_payload():
    metrics = default_metrics()
    engine = metrics.engine
    advances = {}
    for code in range(ASCII_FIRST, ASCII_LAST + 1):
        advances[str(code)] = round(engine.advance(chr(code)), 4)
    return {
        "schema": SCHEMA,
        "source": "layout_kernel",
        "font": os.path.basename(engine.font_path) if engine.font_path else "fallback",
        "estimated": not engine.loaded,
        "unitsPerEm": round(engine.units_per_em, 2),
        "ascent": round(engine.ascent, 4),
        "descent": round(engine.descent, 4),
        "lineSpacing": LINE_SPACING,
        "cjk": 1.0,
        "fallback": 0.56,
        "boldFactor": 1.04,
        "ascii": advances,
    }


def read_payload(path):
    with open(path, "r", encoding="utf-8") as handle:
        return json.load(handle)


def compare(existing, current):
    problems = []
    for key in ("schema", "unitsPerEm", "lineSpacing", "cjk", "fallback"):
        if existing.get(key) != current.get(key):
            problems.append("%s：%s != %s" % (key, existing.get(key), current.get(key)))
    old_ascii = existing.get("ascii") or {}
    new_ascii = current.get("ascii") or {}
    if set(old_ascii) != set(new_ascii):
        problems.append("ASCII 码位集合不一致")
    drift = 0
    for code, value in new_ascii.items():
        previous = old_ascii.get(code)
        if previous is None:
            continue
        base = max(0.05, abs(float(value)))
        if abs(float(previous) - float(value)) / base > DRIFT_LIMIT:
            drift += 1
    if drift:
        problems.append("%d 个字符宽度偏差超过 %.0f%%" % (drift, DRIFT_LIMIT * 100))
    return problems


def main(argv=None):
    parser = argparse.ArgumentParser(description="导出/检查 JS 共用字宽表")
    parser.add_argument("--output", default=DEFAULT_OUTPUT)
    parser.add_argument("--check", action="store_true", help="只检查现有宽度表")
    args = parser.parse_args(argv)
    current = build_payload()
    output = os.path.abspath(args.output)
    if args.check:
        if not os.path.isfile(output):
            print("缺少字宽表：" + output, file=sys.stderr)
            return 1
        problems = compare(read_payload(output), current)
        if problems:
            print("字宽表与系统字体度量不一致：", file=sys.stderr)
            for problem in problems:
                print("  - " + problem, file=sys.stderr)
            print("如确认字体变化，重新运行 export_layout_widths.py 更新", file=sys.stderr)
            return 1
        print("字宽表检查通过：" + os.path.basename(output) + "（%d 个 ASCII 字符，字体 %s）"
              % (len(current["ascii"]), current["font"]))
        return 0
    ensure = os.path.dirname(output)
    if ensure:
        os.makedirs(ensure, exist_ok=True)
    with open(output, "w", encoding="utf-8") as handle:
        json.dump(current, handle, ensure_ascii=False, separators=(",", ":"))
        handle.write("\n")
    print("字宽表已导出：" + output + "（字体 " + current["font"] + "）")
    return 0


if __name__ == "__main__":
    sys.exit(main())

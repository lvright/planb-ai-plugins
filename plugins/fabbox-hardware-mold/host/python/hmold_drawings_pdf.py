"""
五金模具示意图纸 DXF 转 PDF/PNG

扫描图纸目录下的 DXF，用 ezdxf 渲染到 matplotlib 后输出同名 PDF 与 PNG：
图幅按文件名前缀 01→A1、02→A3、03/04→A2，未知时按图形范围推断；
中文字体从系统可用字体里挑，找不到时退回无衬线字体并写警告；
单张图纸渲染失败不影响其它图纸，全部失败才返回 ok:false

协议
    python3 hmold_drawings_pdf.py --input request.json --output result.json
    request:  { name, drawingsDir, outDir, formats }
    result:   { ok, files: [{ id, pdf, png, sheetSize, widthMm, heightMm }], warnings, error }
    退出码 0 成功 / 1 可读错误 / 2 依赖缺失
"""
import glob
import json
import os
import sys
import traceback

PAGE_SIZES = {
    "01": (841.0, 594.0, "A1"),
    "02": (420.0, 297.0, "A3"),
    "03": (594.0, 420.0, "A2"),
    "04": (594.0, 420.0, "A2"),
}
SIZE_SEQUENCE = [
    (297.0, 210.0, "A4"),
    (420.0, 297.0, "A3"),
    (594.0, 420.0, "A2"),
    (841.0, 594.0, "A1"),
    (1189.0, 841.0, "A0"),
]
DEFAULT_PAGE = (420.0, 297.0, "A3")
FONT_CANDIDATES = [
    "Arial Unicode MS",
    "PingFang SC",
    "Heiti TC",
    "Noto Sans CJK SC",
    "Noto Sans SC",
    "Microsoft YaHei",
    "SimSun",
    "DejaVu Sans",
]
EXIT_OK = 0
EXIT_ERROR = 1
EXIT_DEPENDENCY = 2


class DependencyError(RuntimeError):
    """
    ezdxf/matplotlib 缺失
    """


class DrawingPdfError(RuntimeError):
    """
    图纸目录或渲染错误
    """


def read_json(path):
    with open(path, "r", encoding="utf-8") as handle:
        return json.load(handle)


def write_json(path, payload):
    ensure_directory(os.path.dirname(os.path.abspath(path)))
    with open(path, "w", encoding="utf-8") as handle:
        json.dump(payload, handle, ensure_ascii=False)


def ensure_directory(path):
    if path:
        os.makedirs(path, exist_ok=True)
    return path


def notify(message):
    try:
        print("[hardware-mold] " + str(message), file=sys.stderr)
    except Exception:
        pass


def import_dependencies():
    try:
        import ezdxf
    except ImportError as exc:
        raise DependencyError("需要 ezdxf 才能读取 DXF 图纸：python3 -m pip install ezdxf（" + str(exc) + "）")
    try:
        import matplotlib
        matplotlib.use("Agg")
        import matplotlib.pyplot as plt
    except ImportError as exc:
        raise DependencyError("需要 matplotlib 才能把 DXF 渲染成 PDF：python3 -m pip install matplotlib（"
                              + str(exc) + "）")
    try:
        from ezdxf.addons.drawing import Frontend, RenderContext
        from ezdxf.addons.drawing.matplotlib import MatplotlibBackend
    except ImportError as exc:
        raise DependencyError("ezdxf 的绘图扩展不可用：" + str(exc))
    return ezdxf, matplotlib, plt, RenderContext, Frontend, MatplotlibBackend


def pick_chinese_font(matplotlib):
    """
    从系统字体里挑中文可用字体；返回 (字体名, 警告)
    """
    from matplotlib import font_manager

    names = set()
    for font in font_manager.fontManager.ttflist:
        try:
            names.add(font.name)
        except Exception:
            continue
    for candidate in FONT_CANDIDATES:
        if candidate in names:
            return candidate, ""
    return "DejaVu Sans", "系统中没有找到中文字体（Arial Unicode MS / PingFang SC / Heiti TC），中文标注可能显示为方框"


def configure_matplotlib(matplotlib):
    font_name, warning = pick_chinese_font(matplotlib)
    matplotlib.rcParams["font.family"] = "sans-serif"
    matplotlib.rcParams["font.sans-serif"] = [font_name, "DejaVu Sans", "sans-serif"]
    matplotlib.rcParams["axes.unicode_minus"] = False
    matplotlib.rcParams["pdf.fonttype"] = 42
    return warning


def document_extents(document):
    try:
        from ezdxf import bbox

        extents = bbox.extents(document.modelspace())
        if not extents.has_data:
            return None
        return {
            "minX": float(extents.extmin.x),
            "minY": float(extents.extmin.y),
            "maxX": float(extents.extmax.x),
            "maxY": float(extents.extmax.y),
        }
    except Exception:
        return None


def resolve_sheet(dxf_path, extents, declared_size=""):
    stem = os.path.splitext(os.path.basename(dxf_path))[0]
    prefix = stem[:2]
    if prefix in PAGE_SIZES:
        return PAGE_SIZES[prefix]
    declared = str(declared_size or "").upper()
    if declared in ("A0", "A1", "A2", "A3", "A4"):
        for width, height, label in SIZE_SEQUENCE:
            if label == declared:
                return width, height, label
    if extents:
        width = max(1.0, extents["maxX"] - extents["minX"])
        height = max(1.0, extents["maxY"] - extents["minY"])
        style_width = max(width, height)
        style_height = min(width, height)
        for candidate_width, candidate_height, label in SIZE_SEQUENCE:
            if candidate_width >= style_width * 0.96 and candidate_height >= style_height * 0.96:
                return candidate_width, candidate_height, label
    return DEFAULT_PAGE


def render_layout(plt, RenderContext, Frontend, MatplotlibBackend, document, sheet, output_pdf, output_png, dpi):
    from ezdxf.addons.drawing.config import BackgroundPolicy, ColorPolicy, Configuration

    width_mm, height_mm, _label = sheet
    figure = plt.figure(figsize=(width_mm / 25.4, height_mm / 25.4))
    axis = figure.add_axes([0.0, 0.0, 1.0, 1.0])
    context = RenderContext(document)
    # 图纸按白底黑白出图，adjust_figure=False 保留图幅尺寸
    backend = MatplotlibBackend(axis, adjust_figure=False)
    configuration = Configuration(background_policy=BackgroundPolicy.WHITE, color_policy=ColorPolicy.BLACK)
    Frontend(context, backend, config=configuration).draw_layout(document.modelspace(), finalize=True)
    extents = document_extents(document)
    if extents:
        span_x = max(1.0, extents["maxX"] - extents["minX"])
        span_y = max(1.0, extents["maxY"] - extents["minY"])
        margin = max(2.0, min(20.0, max(span_x, span_y) * 0.02))
        axis.set_xlim(extents["minX"] - margin, extents["maxX"] + margin)
        axis.set_ylim(extents["minY"] - margin, extents["maxY"] + margin)
    axis.set_aspect("equal")
    figure.patch.set_facecolor("white")
    axis.set_facecolor("white")
    figure.savefig(output_pdf, format="pdf", dpi=dpi, facecolor="white")
    figure.savefig(output_png, format="png", dpi=dpi, facecolor="white")
    plt.close(figure)


def resolve_drawings_dir(request):
    candidates = []
    drawings_dir = request.get("drawingsDir")
    if isinstance(drawings_dir, str) and drawings_dir.strip():
        candidates.append(drawings_dir)
    out_dir = request.get("outDir")
    if isinstance(out_dir, str) and out_dir.strip():
        if os.path.basename(os.path.normpath(out_dir)) == "drawings":
            candidates.append(out_dir)
        candidates.append(os.path.join(out_dir, "drawings"))
    for candidate in candidates:
        if os.path.isdir(candidate) and glob.glob(os.path.join(candidate, "*.dxf")):
            return os.path.abspath(candidate)
    raise DrawingPdfError("还没有可转换的 2D 图纸 DXF：请先生成 2D 模具图纸（drawings/*.dxf）后重试")


def run_render(request):
    ezdxf, matplotlib, plt, RenderContext, Frontend, MatplotlibBackend = import_dependencies()
    drawings_dir = resolve_drawings_dir(request)
    out_dir = os.path.abspath(str(request.get("outDir") or drawings_dir))
    ensure_directory(out_dir)
    warnings = []
    font_warning = configure_matplotlib(matplotlib)
    if font_warning:
        warnings.append(font_warning)
    formats = request.get("formats") if isinstance(request.get("formats"), list) else ["pdf", "png"]
    formats = [str(item).lower() for item in formats] or ["pdf", "png"]
    declared = request.get("sheets") if isinstance(request.get("sheets"), list) else []
    declared_sizes = {}
    for item in declared:
        if isinstance(item, dict) and item.get("id"):
            declared_sizes[str(item.get("id"))] = str(item.get("sheetSize") or "")
    dxf_files = sorted(glob.glob(os.path.join(drawings_dir, "*.dxf")))
    if not dxf_files:
        raise DrawingPdfError("图纸目录里没有 DXF：请先生成 2D 模具图纸")
    files = []
    for dxf_path in dxf_files:
        stem = os.path.splitext(os.path.basename(dxf_path))[0]
        try:
            document = ezdxf.readfile(dxf_path)
        except Exception as exc:
            warnings.append("图纸 " + os.path.basename(dxf_path) + " 无法读取：" + str(exc)[:160])
            continue
        extents = document_extents(document)
        sheet = resolve_sheet(dxf_path, extents, declared_sizes.get(stem, ""))
        output_pdf = os.path.join(out_dir, stem + ".pdf")
        output_png = os.path.join(out_dir, stem + ".png")
        dpi = 120 if sheet[2] in ("A1", "A2") else 150
        try:
            render_layout(plt, RenderContext, Frontend, MatplotlibBackend, document, sheet,
                          output_pdf, output_png, dpi)
        except Exception as exc:
            warnings.append("图纸 " + stem + " 渲染失败：" + str(exc)[:200])
            try:
                plt.close("all")
            except Exception:
                pass
            continue
        entry = {"id": stem, "sheetSize": sheet[2], "widthMm": sheet[0], "heightMm": sheet[1],
                 "pdf": None, "png": None}
        if "pdf" in formats and os.path.isfile(output_pdf) and os.path.getsize(output_pdf) > 200:
            entry["pdf"] = os.path.abspath(output_pdf)
        if "png" in formats and os.path.isfile(output_png) and os.path.getsize(output_png) > 100:
            entry["png"] = os.path.abspath(output_png)
        if entry["pdf"] is None and entry["png"] is None:
            warnings.append("图纸 " + stem + " 没有生成有效 PDF/PNG")
            continue
        if entry["pdf"] is None:
            warnings.append("图纸 " + stem + " 没有生成有效 PDF")
        files.append(entry)
    if not files:
        raise DrawingPdfError("所有 DXF 图纸都转换失败：" + "；".join(warnings[-3:]))
    return {"ok": True, "files": files, "warnings": warnings, "error": None}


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
        print("用法：hmold_drawings_pdf.py --input request.json --output result.json", file=sys.stderr)
        return EXIT_ERROR
    try:
        request = read_json(input_path)
    except Exception as exc:
        notify("请求文件读取失败：" + str(exc))
        return EXIT_ERROR
    code = EXIT_ERROR
    try:
        result = run_render(request)
        code = EXIT_OK
    except DependencyError as exc:
        result = {"ok": False, "error": str(exc), "warnings": []}
        code = EXIT_DEPENDENCY
    except DrawingPdfError as exc:
        result = {"ok": False, "error": str(exc), "warnings": []}
        code = EXIT_ERROR
    except Exception as exc:
        result = {
            "ok": False,
            "error": "图纸转 PDF 失败：" + str(exc)[:400],
            "warnings": [],
            "trace": traceback.format_exc(limit=4),
        }
        code = EXIT_ERROR
    try:
        write_json(output_path, result)
    except Exception as exc:
        notify("结果文件写入失败：" + str(exc))
        return EXIT_ERROR
    notify("图纸 PDF：" + ("成功" if result.get("ok") else str(result.get("error"))))
    return code


if __name__ == "__main__":
    sys.exit(main())

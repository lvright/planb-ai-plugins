"""
知识库 OCR 后端：调用 macOS Vision 识别图片与扫描 PDF 里的图纸文字

协议：argv[1] 是 JSON 请求，stdout 最后一行输出 KB_OCR_RESULT 加 JSON 结果；
依赖缺失或识别失败时输出 ok:false 与 hint，退出码保持 0，避免宿主解析失败
"""
from __future__ import annotations

import json
import math
import os
import shutil
import subprocess
import sys
import tempfile

ENGINE = 'macos-vision'
RESULT_PREFIX = 'KB_OCR_RESULT'
MAX_TEXT = 30000
DEFAULT_MAX_PAGES = 3
DEFAULT_DPI = 140
DEFAULT_LANGUAGES = ['zh-Hans', 'en-US']
PDFTOPPM_DIRS = ['/opt/homebrew/bin', '/usr/local/bin']
PDFTOPPM_TIMEOUT = 90
MAX_RENDER_WIDTH = 4200
MAX_RENDER_HEIGHT = 4200
MAX_RENDER_PIXELS = 16000000
HINT_PYOBJC = '安装 PyObjC：/opt/anaconda3/bin/python3 -m pip install pyobjc-framework-Vision pyobjc-framework-Quartz'
HINT_POPPLER = '安装 poppler：brew install poppler（缺失时改走 Quartz 渲染 PDF，速度略慢）'


def clamp_int(value, fallback, low, high):
    """
    把任意输入夹到整数区间，非法值回退默认
    """
    try:
        number = int(value)
    except (TypeError, ValueError):
        return fallback
    return max(low, min(high, number))


def parse_languages(value):
    """
    规整识别语言列表，缺失或为空时回退中英混排
    """
    if not isinstance(value, list):
        return list(DEFAULT_LANGUAGES)
    items = []
    for item in value:
        text = str(item or '').strip()
        if text and text not in items:
            items.append(text)
    return items[:6] or list(DEFAULT_LANGUAGES)


def read_request():
    """
    解析 argv 里的 JSON 请求并校验必填字段
    """
    raw = sys.argv[1] if len(sys.argv) > 1 else ''
    if not raw:
        raise RuntimeError('缺少 JSON 请求参数')
    request = json.loads(raw)
    if not isinstance(request, dict):
        raise RuntimeError('请求 JSON 必须是对象')
    mode = str(request.get('mode') or '').strip().lower()
    if mode not in ('image', 'pdf'):
        raise RuntimeError('mode 只支持 image 或 pdf')
    path = str(request.get('path') or '').strip()
    if not path:
        raise RuntimeError('缺少 path')
    max_pages = clamp_int(request.get('maxPages'), DEFAULT_MAX_PAGES, 1, 20)
    dpi = clamp_int(request.get('dpi'), DEFAULT_DPI, 72, 400)
    languages = parse_languages(request.get('languages'))
    return mode, path, max_pages, dpi, languages


def import_pyobjc():
    """
    导入 PyObjC 的 Quartz、Vision 与 Foundation，缺失时抛出带安装提示的错误
    """
    try:
        import Quartz
        import Vision
        from Foundation import NSURL
    except Exception as error:
        raise RuntimeError('缺少 PyObjC 的 Quartz/Vision：' + str(error)) from error
    return Quartz, Vision, NSURL


def load_cgimage(path):
    """
    用 Quartz 读取图片并返回 CGImage 与像素宽高
    """
    Quartz, Vision, NSURL = import_pyobjc()
    url = NSURL.fileURLWithPath_(path)
    source = Quartz.CGImageSourceCreateWithURL(url, None)
    if source is None:
        raise RuntimeError('读不到图片文件：' + path)
    image = Quartz.CGImageSourceCreateImageAtIndex(source, 0, None)
    if image is None:
        raise RuntimeError('图片解码失败：' + path)
    width = float(Quartz.CGImageGetWidth(image))
    height = float(Quartz.CGImageGetHeight(image))
    return image, width, height


def run_vision_request(Vision, image, languages, level):
    """
    按给定识别级别执行一次 Vision 请求，返回是否成功、错误文本与请求对象
    """
    request = Vision.VNRecognizeTextRequest.alloc().init()
    request.setRecognitionLevel_(level)
    request.setUsesLanguageCorrection_(True)
    try:
        request.setRecognitionLanguages_(list(languages))
    except Exception:
        pass
    handler = Vision.VNImageRequestHandler.alloc().initWithCGImage_options_(image, None)
    ok, error = handler.performRequests_error_([request], None)
    if ok:
        return True, '', request
    return False, str(error) if error else '未知错误', request


def recognize_cgimage(image, width, height, languages, page):
    """
    对 CGImage 执行 Vision 文字识别，返回按阅读顺序排序、带像素坐标的行
    """
    Quartz, Vision, NSURL = import_pyobjc()
    ok, error, request = run_vision_request(Vision, image, languages, Vision.VNRequestTextRecognitionLevelAccurate)
    if not ok:
        # 个别 macOS 版本的 Accurate 模型不可用会返回 unknownError，退回 Fast 保住识别能力
        fast_ok, fast_error, fast_request = run_vision_request(Vision, image, languages, Vision.VNRequestTextRecognitionLevelFast)
        if not fast_ok:
            raise RuntimeError('Vision 识别失败：Accurate ' + (error or '未知错误') + '；Fast ' + (fast_error or '未知错误'))
        request = fast_request
    items = []
    for observation in request.results() or []:
        candidates = observation.topCandidates_(1)
        if not candidates:
            continue
        candidate = candidates[0]
        text = ' '.join(str(candidate.string() or '').split())
        if not text:
            continue
        box = observation.boundingBox()
        origin_x = float(box.origin.x)
        origin_y = float(box.origin.y)
        box_width = float(box.size.width)
        box_height = float(box.size.height)
        items.append({
            'text': text,
            'page': page,
            'confidence': round(float(candidate.confidence()), 3),
            'x': round(origin_x * width, 1),
            'y': round((1.0 - origin_y - box_height) * height, 1),
            'w': round(box_width * width, 1),
            'h': round(box_height * height, 1),
        })
    items.sort(key=lambda item: (item['y'], item['x']))
    return items


def recognize_image_path(path, languages, page):
    """
    读取并识别单张图片，返回行列表
    """
    image, width, height = load_cgimage(path)
    return recognize_cgimage(image, width, height, languages, page)


def build_page_text(lines):
    """
    按阅读顺序拼单页文本，去掉连续重复行并截断
    """
    texts = []
    for line in lines:
        value = str(line.get('text') or '').strip()
        if not value:
            continue
        if texts and texts[-1] == value:
            continue
        texts.append(value)
    return '\n'.join(texts)[:MAX_TEXT]


def build_pdf_text(page_texts):
    """
    多页文本用页码分隔，单页直接返回，总长截断
    """
    if not page_texts:
        return ''
    if len(page_texts) == 1:
        return page_texts[0][:MAX_TEXT]
    parts = []
    for index, text in enumerate(page_texts):
        parts.append('--- 第 ' + str(index + 1) + ' 页 ---')
        if text.strip():
            parts.append(text)
    return '\n'.join(parts)[:MAX_TEXT]


def find_pdftoppm():
    """
    在 PATH 与常见的 Homebrew 目录里查找 pdftoppm，找不到返回空字符串
    """
    found = shutil.which('pdftoppm')
    if found:
        return found
    for directory in PDFTOPPM_DIRS:
        candidate = os.path.join(directory, 'pdftoppm')
        if os.path.isfile(candidate) and os.access(candidate, os.X_OK):
            return candidate
    return ''


def rasterize_with_pdftoppm(tool, path, max_pages, dpi, temp_dir):
    """
    用 pdftoppm 把前几页转成 PNG，按页码排序返回路径，失败返回空列表
    """
    prefix = os.path.join(temp_dir, 'page')
    command = [tool, '-png', '-r', str(dpi), '-f', '1', '-l', str(max_pages), path, prefix]
    try:
        completed = subprocess.run(command, stdout=subprocess.PIPE, stderr=subprocess.PIPE, timeout=PDFTOPPM_TIMEOUT)
    except Exception:
        return []
    if completed.returncode != 0:
        return []
    pages = []
    for name in os.listdir(temp_dir):
        if not name.lower().endswith('.png'):
            continue
        digits = ''.join(char for char in name if char.isdigit())
        if digits:
            pages.append((int(digits), os.path.join(temp_dir, name)))
    pages.sort(key=lambda item: item[0])
    return [item[1] for item in pages]


def render_pdf_page(Quartz, NSURL, page, dpi, output):
    """
    把单页 PDF 渲染成 PNG，限制像素宽高避免超大图片
    """
    box = Quartz.CGPDFPageGetBoxRect(page, Quartz.kCGPDFMediaBox)
    page_width = float(box.size.width)
    page_height = float(box.size.height)
    if page_width <= 0 or page_height <= 0:
        raise RuntimeError('PDF 页面尺寸无效')
    rotation = int(Quartz.CGPDFPageGetRotationAngle(page) or 0) % 360
    scale = dpi / 72.0
    area = page_width * page_height
    limit = min(MAX_RENDER_WIDTH / page_width, MAX_RENDER_HEIGHT / page_height, math.sqrt(MAX_RENDER_PIXELS / area))
    if limit < scale:
        scale = limit
    rotated = rotation in (90, 270)
    draw_width = page_height if rotated else page_width
    draw_height = page_width if rotated else page_height
    pixel_width = max(1, int(round(draw_width * scale)))
    pixel_height = max(1, int(round(draw_height * scale)))
    color_space = Quartz.CGColorSpaceCreateDeviceRGB()
    context = Quartz.CGBitmapContextCreate(None, pixel_width, pixel_height, 8, 0, color_space,
                                          Quartz.kCGImageAlphaPremultipliedLast)
    if context is None:
        raise RuntimeError('无法创建 PDF 渲染位图上下文')
    Quartz.CGContextSetRGBFillColor(context, 1.0, 1.0, 1.0, 1.0)
    Quartz.CGContextFillRect(context, Quartz.CGRectMake(0, 0, pixel_width, pixel_height))
    Quartz.CGContextScaleCTM(context, scale, scale)
    if rotation == 90:
        Quartz.CGContextTranslateCTM(context, 0, page_width)
        Quartz.CGContextRotateCTM(context, -math.pi / 2)
    elif rotation == 180:
        Quartz.CGContextTranslateCTM(context, page_width, page_height)
        Quartz.CGContextRotateCTM(context, math.pi)
    elif rotation == 270:
        Quartz.CGContextTranslateCTM(context, page_height, 0)
        Quartz.CGContextRotateCTM(context, math.pi / 2)
    Quartz.CGContextDrawPDFPage(context, page)
    image = Quartz.CGBitmapContextCreateImage(context)
    if image is None:
        raise RuntimeError('PDF 页面转位图失败')
    destination = Quartz.CGImageDestinationCreateWithURL(NSURL.fileURLWithPath_(output), 'public.png', 1, None)
    if destination is None:
        raise RuntimeError('无法创建 PNG 输出目标')
    Quartz.CGImageDestinationAddImage(destination, image, None)
    if not Quartz.CGImageDestinationFinalize(destination):
        raise RuntimeError('PNG 写入失败：' + output)


def render_pdf_pages(path, max_pages, dpi, temp_dir):
    """
    没有 pdftoppm 时用 Quartz 渲染 PDF 前几页，返回 PNG 路径列表
    """
    Quartz, Vision, NSURL = import_pyobjc()
    document = Quartz.CGPDFDocumentCreateWithURL(NSURL.fileURLWithPath_(path))
    if document is None:
        raise RuntimeError('读不到 PDF 文件：' + path)
    total = int(Quartz.CGPDFDocumentGetNumberOfPages(document) or 0)
    if total <= 0:
        raise RuntimeError('PDF 没有可渲染页面：' + path)
    pages = []
    for index in range(1, min(total, max_pages) + 1):
        page = Quartz.CGPDFDocumentGetPage(document, index)
        if page is None:
            continue
        output = os.path.join(temp_dir, 'page-' + str(index) + '.png')
        try:
            render_pdf_page(Quartz, NSURL, page, dpi, output)
        except Exception:
            continue
        pages.append(output)
    return pages


def run_image(path, languages):
    """
    识别单张图片，返回协议结果字段
    """
    lines = recognize_image_path(path, languages, 1)
    page_text = build_page_text(lines)
    return {
        'ok': True,
        'engine': ENGINE,
        'mode': 'image',
        'text': page_text,
        'lines': lines,
        'pageTexts': [page_text],
        'pages': 1,
    }


def run_pdf(path, max_pages, dpi, languages):
    """
    光栅化 PDF 前几页后逐页识别，单页失败跳过但保留页数
    """
    import_pyobjc()
    temp_dir = tempfile.mkdtemp(prefix='planb-kb-ocr-')
    try:
        pages = []
        tool = find_pdftoppm()
        if tool:
            pages = rasterize_with_pdftoppm(tool, path, max_pages, dpi, temp_dir)
        if not pages:
            pages = render_pdf_pages(path, max_pages, dpi, temp_dir)
        if not pages:
            raise RuntimeError('PDF 光栅化失败：找不到 pdftoppm，Quartz 也没有渲染出页面')
        lines = []
        page_texts = []
        for index, page_path in enumerate(pages):
            try:
                page_lines = recognize_image_path(page_path, languages, index + 1)
            except Exception:
                page_lines = []
            lines.extend(page_lines)
            page_texts.append(build_page_text(page_lines))
        return {
            'ok': True,
            'engine': ENGINE,
            'mode': 'pdf',
            'text': build_pdf_text(page_texts),
            'lines': lines,
            'pageTexts': page_texts,
            'pages': len(pages),
        }
    finally:
        shutil.rmtree(temp_dir, ignore_errors=True)


def failure_hint(mode, error):
    """
    按失败原因给出依赖安装提示，与依赖无关的错误不硬塞提示
    """
    message = str(error or '')
    if 'PyObjC' in message or 'Quartz' in message or 'Vision' in message:
        hints = [HINT_PYOBJC]
        if mode == 'pdf':
            hints.append(HINT_POPPLER)
        return '；'.join(hints)
    if '光栅化' in message or 'pdftoppm' in message:
        return HINT_POPPLER
    return ''


def emit(result):
    """
    把结果写成单行协议输出，保证 UTF-8 字节且位于 stdout 最后一行
    """
    payload = json.dumps(result, ensure_ascii=False, separators=(',', ':'))
    line = RESULT_PREFIX + ' ' + payload + '\n'
    sys.stdout.buffer.write(line.encode('utf-8'))
    sys.stdout.buffer.flush()


def main():
    """
    解析请求、分发识别并输出结果，任何异常都转成 ok:false
    """
    mode = ''
    try:
        mode, path, max_pages, dpi, languages = read_request()
        if not os.path.isfile(path):
            raise RuntimeError('文件不存在或不是普通文件：' + path)
        if mode == 'image':
            result = run_image(path, languages)
        else:
            result = run_pdf(path, max_pages, dpi, languages)
    except Exception as error:
        result = {
            'ok': False,
            'engine': ENGINE,
            'mode': mode,
            'text': '',
            'lines': [],
            'pageTexts': [],
            'pages': 0,
            'error': str(error) or error.__class__.__name__,
            'hint': failure_hint(mode, error),
        }
    emit(result)


if __name__ == '__main__':
    main()

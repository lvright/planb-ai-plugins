"""
知识库 PDF 预览兜底：用 Quartz 把 PDF 第一页渲染成 PNG

协议：argv[1] 是 JSON 请求，字段 path / out / dpi / page；stdout 最后一行输出
PREVIEW_RESULT 加 JSON 结果，失败时 ok 为 false 且退出码保持 0，让宿主按没有预览降级
"""
from __future__ import annotations

import json
import math
import os
import sys

RESULT_PREFIX = 'PREVIEW_RESULT'
DEFAULT_DPI = 110
MIN_DPI = 36
MAX_DPI = 300
MAX_RENDER_WIDTH = 6000
MAX_RENDER_HEIGHT = 6000
MAX_RENDER_PIXELS = 32000000


def clamp_int(value, fallback, low, high):
    """
    把任意输入夹到整数区间，非法值回退默认
    """
    try:
        number = int(value)
    except (TypeError, ValueError):
        return fallback
    return max(low, min(high, number))


def read_request():
    """
    解析 argv 里的 JSON 请求并校验 path 与 out
    """
    raw = sys.argv[1] if len(sys.argv) > 1 else ''
    if not raw:
        raise RuntimeError('缺少 JSON 请求参数')
    request = json.loads(raw)
    if not isinstance(request, dict):
        raise RuntimeError('请求 JSON 必须是对象')
    source = str(request.get('path') or '').strip()
    output = str(request.get('out') or '').strip()
    if not source:
        raise RuntimeError('缺少 path')
    if not output:
        raise RuntimeError('缺少 out')
    if not os.path.isfile(source):
        raise RuntimeError('PDF 不存在：' + source)
    dpi = clamp_int(request.get('dpi'), DEFAULT_DPI, MIN_DPI, MAX_DPI)
    page = clamp_int(request.get('page'), 1, 1, 100000)
    return source, output, dpi, page


def import_quartz():
    """
    导入 Quartz 与 Foundation，缺失时抛出带安装提示的错误
    """
    try:
        import Quartz
        from Foundation import NSURL
    except Exception as error:
        raise RuntimeError('缺少 PyObjC 的 Quartz：' + str(error)) from error
    return Quartz, NSURL


def render_page(Quartz, NSURL, document, page_number, dpi, output):
    """
    渲染指定页到 PNG，限制像素宽高避免超大位图
    """
    page = Quartz.CGPDFDocumentGetPage(document, page_number)
    if page is None:
        raise RuntimeError('读不到 PDF 第 ' + str(page_number) + ' 页')
    box = Quartz.CGPDFPageGetBoxRect(page, Quartz.kCGPDFMediaBox)
    page_width = float(box.size.width)
    page_height = float(box.size.height)
    if page_width <= 0 or page_height <= 0:
        raise RuntimeError('PDF 页面尺寸无效')
    rotation = int(Quartz.CGPDFPageGetRotationAngle(page) or 0) % 360
    scale = dpi / 72.0
    limit = min(
        MAX_RENDER_WIDTH / page_width,
        MAX_RENDER_HEIGHT / page_height,
        math.sqrt(MAX_RENDER_PIXELS / (page_width * page_height)),
    )
    if limit < scale:
        scale = max(limit, 0.05)
    rotated = rotation in (90, 270)
    draw_width = page_height if rotated else page_width
    draw_height = page_width if rotated else page_height
    pixel_width = max(1, int(round(draw_width * scale)))
    pixel_height = max(1, int(round(draw_height * scale)))
    color_space = Quartz.CGColorSpaceCreateDeviceRGB()
    context = Quartz.CGBitmapContextCreate(
        None, pixel_width, pixel_height, 8, 0, color_space, Quartz.kCGImageAlphaPremultipliedLast,
    )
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
        raise RuntimeError('PDF 渲染结果为空')
    parent = os.path.dirname(output)
    if parent:
        os.makedirs(parent, exist_ok=True)
    destination = Quartz.CGImageDestinationCreateWithURL(NSURL.fileURLWithPath_(output), 'public.png', 1, None)
    if destination is None:
        raise RuntimeError('无法写入预览图片：' + output)
    Quartz.CGImageDestinationAddImage(destination, image, None)
    if not Quartz.CGImageDestinationFinalize(destination):
        raise RuntimeError('预览图片写入失败：' + output)


def main():
    try:
        source, output, dpi, page = read_request()
        Quartz, NSURL = import_quartz()
        document = Quartz.CGPDFDocumentCreateWithURL(NSURL.fileURLWithPath_(source))
        if document is None:
            raise RuntimeError('PDF 无法解析：' + source)
        total = int(Quartz.CGPDFDocumentGetNumberOfPages(document) or 0)
        if total <= 0:
            raise RuntimeError('PDF 没有页面')
        if page > total:
            raise RuntimeError('PDF 只有 ' + str(total) + ' 页，请求第 ' + str(page) + ' 页')
        render_page(Quartz, NSURL, document, page, dpi, output)
        payload = {'ok': True, 'out': os.path.abspath(output), 'dpi': dpi, 'page': page}
    except Exception as error:
        payload = {'ok': False, 'error': str(error)[:300]}
    print(RESULT_PREFIX + ' ' + json.dumps(payload, ensure_ascii=False))
    return 0


if __name__ == '__main__':
    sys.exit(main())

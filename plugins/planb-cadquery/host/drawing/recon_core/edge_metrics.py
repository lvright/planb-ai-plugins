"""
解析式边线距离：不做栅格化、不做缩放对齐的毫米级投影误差

栅格化对比（512 格）在 100 mm 视图上的分辨率约 0.2 mm，
亚毫米误差被量化吃掉；策略选优与交付自检都需要真实毫米读数，
因此这里按固定步长采样线段、解析求点到线段距离。

对外：
sample_segments(segments, step) -> [(N,2) 数组]
distance_to_segments(points, segments) -> 每个点到线段集合的最近距离
edge_distance(a, b, step) -> {'aToB': {...}, 'bToA': {...}, 'p95Mm': ...}
"""
from __future__ import annotations

import math

import numpy as np


def sample_segments(segments, step=0.2):
    """
    线段集合按步长采样（保留两端点），返回拼接后的点数组
    """
    if not segments:
        return np.zeros((0, 2))
    blocks = []
    for segment in segments:
        x0, y0, x1, y1 = [float(value) for value in segment]
        length = math.hypot(x1 - x0, y1 - y0)
        count = max(2, int(math.ceil(length / max(step, 1e-6))) + 1)
        ratios = np.linspace(0.0, 1.0, count)
        blocks.append(np.stack([x0 + (x1 - x0) * ratios, y0 + (y1 - y0) * ratios], axis=1))
    return np.concatenate(blocks, axis=0)


def point_segment_distance(points, segment):
    """
    点到线段集合的距离（数组广播）
    """
    x, y = points[:, 0], points[:, 1]
    x0, y0, x1, y1 = [float(value) for value in segment]
    dx, dy = x1 - x0, y1 - y0
    length_sq = dx * dx + dy * dy
    if length_sq < 1e-18:
        return np.hypot(x - x0, y - y0)
    ratio = np.clip(((x - x0) * dx + (y - y0) * dy) / length_sq, 0.0, 1.0)
    return np.hypot(x - (x0 + dx * ratio), y - (y0 + dy * ratio))


def distance_to_segments(points, segments, chunk=2048):
    """
    每个点到线段集合的最近距离（分块，避免一次性分配过大矩阵）
    """
    if len(points) == 0:
        return np.zeros(0)
    if not segments:
        return np.full(len(points), np.inf)
    result = np.full(len(points), np.inf)
    for start in range(0, len(points), chunk):
        block = points[start:start + chunk]
        best = np.full(len(block), np.inf)
        for segment in segments:
            best = np.minimum(best, point_segment_distance(block, segment))
        result[start:start + chunk] = best
    return result


def summarize(values):
    """
    分位数摘要（毫米）
    """
    if values is None or len(values) == 0:
        return {'p50Mm': None, 'p95Mm': None, 'maxMm': None}
    return {
        'p50Mm': round(float(np.percentile(values, 50)), 4),
        'p95Mm': round(float(np.percentile(values, 95)), 4),
        'maxMm': round(float(np.max(values)), 4),
    }


def normalize(segments):
    """
    平移到包围盒左下角（不缩放），保持尺寸误差可见
    """
    if not segments:
        return []
    xs = np.array([value for segment in segments for value in (segment[0], segment[2])])
    ys = np.array([value for segment in segments for value in (segment[1], segment[3])])
    x0, y0 = float(xs.min()), float(ys.min())
    return [[segment[0] - x0, segment[1] - y0, segment[2] - x0, segment[3] - y0]
            for segment in segments]


def edge_distance(a, b, step=0.2):
    """
    两组线框的双向边线距离（同一坐标系，调用方负责对齐）
    """
    points_a = sample_segments(a, step)
    points_b = sample_segments(b, step)
    a_to_b = summarize(distance_to_segments(points_a, b))
    b_to_a = summarize(distance_to_segments(points_b, a))
    return {
        'aToB': a_to_b,
        'bToA': b_to_a,
        'p95Mm': round(max(a_to_b['p95Mm'] or 0.0, b_to_a['p95Mm'] or 0.0), 4),
        'maxMm': round(max(a_to_b['maxMm'] or 0.0, b_to_a['maxMm'] or 0.0), 4),
    }


def bounds(segments):
    """
    线框包围盒 [x0, y0, x1, y1]
    """
    if not segments:
        return None
    xs = [value for segment in segments for value in (segment[0], segment[2])]
    ys = [value for segment in segments for value in (segment[1], segment[3])]
    return [float(min(xs)), float(min(ys)), float(max(xs)), float(max(ys))]

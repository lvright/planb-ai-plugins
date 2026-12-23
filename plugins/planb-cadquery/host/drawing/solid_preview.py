"""
正交实体预览，共用模型坐标并按深度处理遮挡
"""

import numpy as np
from PIL import Image


def render_solid(shape, target, size=1024):
    vertices, triangles = shape.tessellate(0.035, 0.09)
    if not triangles:
        raise ValueError('没有可预览的三角面')
    points = np.array([v.toTuple() for v in vertices], dtype=float)
    faces = np.asarray(triangles, dtype=int)
    eye = np.array([1.0, -1.3, 0.94])
    eye /= np.linalg.norm(eye)
    right = np.cross([0, 0, 1], eye)
    right /= np.linalg.norm(right)
    up = np.cross(eye, right)
    screen = points @ np.stack((right, -up, eye), axis=1)
    span = float(np.ptp(screen[:, :2], axis=0).max())
    if not (0 < span < np.inf):
        raise ValueError('投影尺寸无效')
    side = size * 2
    scale = side * 0.87 / span
    screen -= (screen.max(axis=0) + screen.min(axis=0)) / 2
    screen *= scale
    screen[:, :2] += side / 2
    flat = screen[faces]
    normal = np.cross(flat[:, 1] - flat[:, 0], flat[:, 2] - flat[:, 0])
    normal /= np.maximum(1e-12, np.linalg.norm(normal, axis=1))[:, None]
    normal[normal[:, 2] < 0] *= -1
    light = np.array([-0.43, -0.76, 0.49])
    half = light + [0, 0, 1]
    half /= np.linalg.norm(half)
    diffuse = np.clip(normal @ light, 0, 1)
    specular = np.clip(normal @ half, 0, 1) ** 20
    shade = 0.35 + 0.58 * diffuse + 0.13 * normal[:, 2]
    colors = np.clip(shade[:, None] * [142, 177, 205] + 55 * specular[:, None], 0, 255).astype(np.uint8)
    depth = np.full((side, side), -np.inf, dtype=np.float32)
    rgb = np.full((side, side, 3), 255, dtype=np.uint8)
    for face, color in zip(flat, colors):
        (x0, y0, z0), (x1, y1, z1), (x2, y2, z2) = face
        det = (y1 - y2) * (x0 - x2) + (x2 - x1) * (y0 - y2)
        if abs(det) < 1e-9:
            continue
        left, top = np.ceil(face[:, :2].min(axis=0)).astype(int)
        right_px, bottom = np.floor(face[:, :2].max(axis=0)).astype(int) + 1
        if left >= right_px or top >= bottom:
            continue
        # 分带限制大平面的临时数组，不随整张图的像素数反复分配。
        for row in range(top, bottom, 96):
            end = min(bottom, row + 96)
            y, x = np.ogrid[row:end, left:right_px]
            a = ((y1 - y2) * (x - x2) + (x2 - x1) * (y - y2)) / det
            b = ((y2 - y0) * (x - x2) + (x0 - x2) * (y - y2)) / det
            z = z2 + a * (z0 - z2) + b * (z1 - z2)
            buf = depth[row:end, left:right_px]
            visible = (a >= -1e-9) & (b >= -1e-9) & (a + b <= 1 + 1e-9) & (z > buf)
            buf[visible] = z[visible]
            rgb[row:end, left:right_px][visible] = color
    mask = np.isfinite(depth)
    if not mask.any():
        raise ValueError('投影为空')
    # 仅强调轮廓和真实深度突变，不描绘曲面网格线。
    edge = np.zeros_like(mask)
    for axis in (0, 1):
        for step in (-1, 1):
            neighbor = np.roll(depth, step, axis=axis)
            edge |= mask & (depth > neighbor + 6)
    rgb[edge] = (rgb[edge] * 0.45).astype(np.uint8)
    Image.fromarray(rgb).resize((size, size), Image.Resampling.LANCZOS).save(target, format='PNG')

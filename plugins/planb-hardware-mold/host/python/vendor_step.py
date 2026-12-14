"""
供应商 STEP 标准件几何导入：按 design.standardParts[].vendorStep 替换装配件形状

只处理已标 standard=True 的装配件；导入失败写 warning 并保留参数化几何，不阻止整模输出
"""
import os


def text(value, fallback=""):
    return str(value if value is not None else "").strip() or fallback


def component_keys(component):
    keys = []
    for key in ("code", "vendorCode", "id", "name", "spec"):
        value = text(component.get(key))
        if value:
            keys.append(value)
    return keys


def row_keys(row):
    keys = []
    for key in ("code", "vendorCode", "name", "spec"):
        value = text(row.get(key))
        if value:
            keys.append(value)
    return keys


def match_row(component, rows):
    keys = component_keys(component)
    if not keys:
        return None
    for row in rows:
        row_values = row_keys(row)
        for key in keys:
            if key in row_values:
                return row
    for row in rows:
        row_name = text(row.get("name"))
        for key in keys:
            if row_name and (key in row_name or row_name in key):
                return row
    return None


def apply_vendor_geometries(cq, components, design, warnings=None):
    """
    返回成功替换数量；vendorStep 不存在的条目跳过，避免把目录元数据误当几何
    """
    warnings = warnings if isinstance(warnings, list) else []
    rows = []
    for row in design.get("standardParts") or []:
        if not isinstance(row, dict):
            continue
        step = text(row.get("vendorStep"))
        if not step:
            continue
        if not os.path.isfile(step):
            warnings.append("供应商 STEP 不存在，保留参数化几何：" + step)
            continue
        rows.append({**row, "vendorStep": os.path.abspath(step)})
    if not rows:
        return 0
    replaced = 0
    for component in components:
        if component.get("standard") is not True:
            continue
        if component.get("shape") is None:
            continue
        row = match_row(component, rows)
        if row is None:
            continue
        try:
            imported = cq.importers.importStep(row["vendorStep"])
            imported = imported.val() if hasattr(imported, "val") and not hasattr(imported, "BoundingBox") else imported
            if imported is None or not imported.isValid():
                warnings.append("供应商 STEP 无效，保留参数化几何：" + row["vendorStep"])
                continue
            target_shape = component["shape"]
            target_shape = target_shape.val() if hasattr(target_shape, "val") and not hasattr(target_shape, "BoundingBox") else target_shape
            target = target_shape.BoundingBox()
            source = imported.BoundingBox()
            dx = (target.xmin + target.xlen / 2.0) - (source.xmin + source.xlen / 2.0)
            dy = (target.ymin + target.ylen / 2.0) - (source.ymin + source.ylen / 2.0)
            dz = target.zmin - source.zmin
            placed = imported.translate(cq.Vector(dx, dy, dz))
            component["shape"] = placed
            component["vendorStep"] = row["vendorStep"]
            component["vendorCode"] = text(row.get("code") or row.get("vendorCode"))
            component["dataQuality"] = "vendor"
            component["source"] = "vendor-step"
            replaced += 1
            if abs(source.zlen - target.zlen) > max(1.0, target.zlen * 0.2):
                warnings.append("供应商 STEP Z 向长度与装配位不一致："
                                + text(component.get("name") or component.get("id"))
                                + " STEP " + str(round(source.zlen, 2)) + " / 装配 " + str(round(target.zlen, 2)) + " mm")
        except Exception as error:
            warnings.append("供应商 STEP 导入失败，保留参数化几何：" + row["vendorStep"] + "：" + str(error)[:160])
    return replaced

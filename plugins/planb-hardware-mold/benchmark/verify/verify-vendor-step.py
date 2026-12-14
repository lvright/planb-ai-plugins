"""
供应商 STEP 几何导入验收：合成 STEP → 装配件替换 → 位姿/元数据断言
"""
import os
import sys
import tempfile

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(HERE, "..", "..", "host", "python"))

import cadquery as cq
import vendor_step


def main():
    root = tempfile.mkdtemp(prefix="planb-vendor-step-")
    step_path = os.path.join(root, "GP-30x220.step")
    cq.exporters.export(cq.Workplane("XY").box(30, 30, 220), step_path)
    target = cq.Workplane("XY").box(30, 30, 220).translate((10, 20, 110))
    components = [{
        "id": "guide-pin-1", "name": "导柱 Φ30×220", "code": "GP-30x220",
        "standard": True, "shape": target, "dataQuality": "reference",
    }]
    design = {"standardParts": [{
        "code": "GP-30x220", "name": "导柱 Φ30×220", "vendorStep": step_path,
        "vendorCode": "GP-30x220", "supplier": "TEST",
    }]}
    warnings = []
    replaced = vendor_step.apply_vendor_geometries(cq, components, design, warnings)
    assert replaced == 1, replaced
    assert components[0]["dataQuality"] == "vendor"
    assert components[0]["vendorStep"] == os.path.abspath(step_path)
    box = components[0]["shape"].BoundingBox()
    assert abs((box.xmin + box.xmax) / 2.0 - 10.0) < 0.01, box
    assert abs((box.ymin + box.ymax) / 2.0 - 20.0) < 0.01, box
    assert abs(box.zmin - 0.0) < 0.01, box
    assert abs(box.zlen - 220.0) < 0.01, box
    missing = vendor_step.apply_vendor_geometries(cq, components, {"standardParts": [{"code": "GP-30x220", "vendorStep": "/no/such.step"}]}, [])
    assert missing == 0
    print("vendor STEP 导入验收通过：替换/中心对齐/zmin/元数据/缺失路径降级")


if __name__ == "__main__":
    main()

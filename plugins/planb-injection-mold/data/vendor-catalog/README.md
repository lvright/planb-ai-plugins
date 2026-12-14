# 供应商 STEP 标准件目录

本目录给 P5 供应商目录留入口。默认 `index.json` 为空，插件仍使用参数化标准件。

## 目录结构

```
vendor-catalog/
├── index.json
├── GP-30x220.step
├── GBU-30x90.step
└── ...
```

## index.json

```json
{
  "schema": "planb-injection-mold/vendor-catalog/v1",
  "name": "LKM 标准件",
  "supplier": "LKM",
  "entries": [
    {
      "code": "GP-30x220",
      "name": "导柱 Φ30×220",
      "category": "guide",
      "supplier": "LKM",
      "standard": "GB/T 2861.1-2008",
      "spec": "Φ30×220",
      "material": "GCr15",
      "hardness": "HRC58-62",
      "diameterMm": 30,
      "lengthMm": 220,
      "fit": "H7/g6",
      "step": "GP-30x220.step"
    }
  ]
}
```

- `step` 必须在目录内部，禁止 `..` 越界；只接受 `.step/.stp`，单个不超过 80 MB。
- 没有 STEP 的条目也可以只作为目录元数据；有 STEP 时 BOM 会标记 `dataQuality=vendor`。
- 分类沿用插件既有 category：guide / screw / dowel / spring / cooling / sprue / slider / lifter / other。

## 当前能力

- 目录读取、schema 校验、STEP 路径安全检查；
- 按 code/spec/category/公称尺寸匹配；
- 标准件元数据回填：`vendor / vendorCode / vendorStep / dataQuality=vendor`；
- 装配端按 `vendorStep` 导入 STEP，平移对中 XY、对齐 zmin，替换参数化标准件；导入失败保留参数化几何并写 warning；
- 测试：`node benchmark/verify/verify-vendor-catalog.mjs`、`python3 benchmark/verify/verify-vendor-step.py`。

## 边界

供应商 STEP 只做位姿对中，不自动修正厂商建模基准/朝向差异；Z 向长度偏差 >20% 会写 warning，由工艺复核。

# 图片转 3D / 2D 图纸

独立插件：把图片先变成结构化参数和完整 2D 图纸，再生成/校核 3D。

## 工作流

1. 视觉分析图片，生成 `spec`：尺寸、特征、未知项、置信度。
2. 为每个零件编写 CadQuery Python 脚本（最终赋值给 `result`）。
3. 调用 `image_cad_generate`：
   - 生成每个零件 STEP/STL；
   - 合并装配体；
   - 调用 planb-cad-convert 生成完整六视图和每个零件 2D 图纸；
   - 写出 `spec.json`、源图片、脚本和 `审查说明.md`。
4. 审核 2D 图纸，修正尺寸/孔深/隐藏结构，再重新构建。

## 工具

| 工具 | 用途 |
| --- | --- |
| `image_cad_ocr` | 图纸图片 OCR（macOS Vision，回退 pytesseract）：输出 `ocr.json`（文字 + 包围盒 + 尺寸候选）；不可用时明确 `ocr_available=false`，不伪造 |
| `image_cad_to_3d` | 图纸图片 → 3D：必须显式毫米校准（`mmPerPixel` / `dpi` / `knownMm+knownPx` / OCR 尺寸+线长）；无校准直接拒绝，不生成毫米几何 |
| `image_cad_generate` | 结构化 spec + CadQuery 脚本 → 零件/装配 STEP/STL + 完整 2D 图纸（原链路） |

`image_cad_generate`

参数：

- `image`：输入图片路径
- `name`：项目名称
- `spec`：结构化参数对象
- `parts`：`[{ name, script }]`
- `formats2d`：默认 pdf/dxf/svg/png
- `sheet`：combined / six / parts / views
- `paper`：auto / A4 / A3 / A2 / A1 / A0

## 输出

`image_cad_to_3d` 以同一组解析轮廓生成 STEP、STL、1∶1 毫米 DXF 和原图叠图。共享渲染模块可用时另出着色预览。支持圆、矩形、长圆槽及四角同半径的圆角矩形。比例需显式校准，OCR 尺寸必须与像素长度绑定。侧视推厚需独立校准的完整矩形。

未指定名称时，默认项目名为「图片建模」，分析项目名为「图片分析」，零件默认名为「零件」，装配模型固定为 `装配体.step`。结果文件默认使用中文主文件名：原图叠图 `名称-原图叠图.png`、着色预览 `名称-着色预览.png`；线框分析输出 `视图1-线框轮廓.svg`、`视图1-线框轮廓.dxf`、`视图1-边缘叠加.png`。内部视图数据（analysis.json、features.json、recon.json、验收对比数据等）不作为交付物展示。

安装 `planb-cad-convert` 后，直转工具默认从回读后的 STEP 投影六视图。工程图进入 `2d/`，与 1∶1 轮廓分开，默认 PDF、DXF 和 SVG。可设置 `projection=third`、`paper`、`formats2d` 或 `includeDrawings=false`。工程图注明贯通假设。核对 `recon.json` 下的 `drawings.status`、`files`、`warnings` 和 `meta.page_layouts`。未安装转换插件时保留轮廓与三维结果。

只从同级插件、用户安装目录或设置中指定的绝对路径加载转换器。工程图状态为 `partial` 时按提示补齐缺少的格式或页。参数化生成的 `verification.json` 只列本轮文件，单独指定目录验收时标记为 `unverified`，需核对图纸版次。

`features.json` 记录坐标原点、槽窗、圆孔和轮廓拟合残差。`recon.json` 记录净体积与文件回读检查。同心嵌套、模糊轮廓和近似外形会提示复核，未识别内轮廓不自动切除。单视图开口按贯通建模，须核对深度。参见[制图与实体质量校核](../../../docs/CAD/制图与实体质量校核.md)。

```text
image-cad/<name>/
  source/         原始图片
  spec.json       结构化参数
  scripts/        每个零件的 CadQuery 脚本
  3d/             零件与装配 STEP/STL
  2d/             完整六视图、总图、零件图
  审查说明.md
```

## 依赖

- Python 3 + cadquery / OCP / ezdxf / Pillow
- 可选 OCR：macOS 安装 `pyobjc-framework-Vision` 与 `pyobjc-framework-Quartz` 使用系统 Vision；其他平台安装 `pytesseract` + Tesseract
- 同目录或用户插件目录中的 `planb-cad-convert` 插件

图片推断不是测量。单张图片无法恢复隐藏特征，生成的 2D 图必须经过工程审核。

## 防止错误结构

- 先调用 `image_cad_catalog` 选择标准零件类型；
- `spec.part_type`、`spec.confidence`、`spec.dimensions` 必填；
- 非 `high` 置信度必须用户确认后设置 `spec.confirmed=true`；
- 合页/铰链还必须提供 `spec.hinge`：类型、叶片长宽厚、销径、节数、孔径、孔距、孔数。
- 不满足条件时工具会直接拒绝建模，而不是按猜测生成错误结构。

## 新增分析/校验工具

### image_cad_analyze

- 单张或多张图片；
- 反色 / CLAHE / 自适应阈值 / Canny；
- Hough 线段、Hough 圆、闭合轮廓；
- 端点图、平行/垂直约束；
- 输出内部视图数据（analysis.json）、`视图N-线框轮廓.svg`、`视图N-线框轮廓.dxf`、`视图N-边缘叠加.png`；
- 每个视图额外输出 `视图N-边缘图.png`（与视图数据坐标同尺度的边缘图，供 `image_cad_sketch_features` 做圆周边缘支撑校验）；内部草图数据另存，不作为交付物。

线框坐标是像素，不是毫米；分析结果明确标记未知尺寸。

### image_cad_validate

校验结构化产品理解：

- product.family / confidence；
- part_specs 的 id、dimensions、features；
- assembly.parts / mates；
- mate 类型与引用；
- 多零件必须有装配；
- 合页特定参数；
- 非 high 置信度必须用户确认。

生成 3D 前会自动再校验一次，失败直接拒绝。

### 推荐 spec 结构

```json
{
  "product": {"family": "hinge", "subtype": "lift-off", "confidence": "medium"},
  "dimensions": {"length": 80, "width": 55, "thickness": 4},
  "part_specs": [
    {"id": "leaf_A", "type": "hinge_leaf", "dimensions": {"length": 80, "width": 55, "thickness": 4}, "features": []}
  ],
  "assembly": {"parts": ["leaf_A"], "mates": []},
  "hinge": {"hinge_type": "lift-off", "leaf_length": 80, "leaf_width": 55, "leaf_thickness": 4, "pin_diameter": 8, "knuckle_count": 2, "hole_diameter": 6, "hole_spacing": 55, "hole_count": 4},
  "unknowns": ["hidden edges"],
  "confirmed": true
}
```

## 多视图当前能力

`image_cad_analyze` 一次可分析多张图片，分别输出线框、圆、轮廓和约束（views 数组）。

`image_cad_sketch_features` 已支持最小侵入的“两视图厚度融合”：

- 主视图（俯视/轮廓）提供外形尺寸和孔；
- 侧视图（前视/左视）提供厚度：传 `sideViewIndex`（同一 analysis.json 的另一个 view）或
  `sideAnalysis`（另一份 analysis.json），用侧视图轮廓像素高度 × 侧视图自身比例得到厚度；
- 侧视图比例优先用 `sideKnownWidthMm`（侧视图轮廓对应的已知 mm 宽度）校准，其次按与主视图
  像素宽/高匹配的 `widthMm`/`heightMm` 校准，最后才假设两视图同比例；
- 显式 `thickness` 永远优先于侧视图推断；推断结果写入 `features.json.thickness`（含
  `source`、`sideView.basis`、`sidePxHeight`、`sideMmPerPixel` 便于审核）。

当前还没有内置 SfM / 线段三角化；真正的多视图 3D 需要额外的 COLMAP/Line3D++/Open3D 阶段，避免在无相机位姿时伪造“多视图重建”。

## OCR / 视图 / 约束草图（当前实现）

- OCR 全部在 Python 内完成：macOS 用 `native/ocr_macos.py` 调 Vision（需 PyObjC），未安装时回退 `pytesseract`；都不可用则 `ocr_available=false`，不伪造尺寸。
- 尺寸候选解析：长度、直径、半径、角度、螺纹；日期和中文说明会被过滤。
- 按 OCR 视图标题归并视图：主视图、俯视图、左/右视图、轴测图、剖视图；中英文标题会合并。
- 内部草图数据（`视图N-草图数据.json`）记录 line/circle 实体、平行/垂直约束、尺寸候选及最近实体。
- 尺寸是 OCR 候选，必须人工确认；像素坐标不是毫米。

## image_cad_verify

生成后自动执行，也可单独调用：

- 装配 STEP 的 B-Rep 有效性；
- 实体数；
- 体积；
- 包围盒；
- spec.dimensions 与包围盒尺寸误差；
- 2D 图纸文件；
- 零件数一致性。

输出：

```text
verify/verification.json（内部验收数据）
verify/验收报告.md
```

验证不通过只报告错误，不隐藏已生成文件；修复后重新验证。

## 参数化特征图

如果 `parts` 没有显式 CadQuery 脚本，`image_cad_generate` 会从 `spec.part_specs[].features` 自动生成脚本。

支持：

- `box`：size, origin；
- `cylinder`：diameter, height, origin；
- `extrude` 使用 profile 点集或 outline 参数和 height。
- `hole` 使用 diameter、center，盲孔 depth 自基体顶面量取。
- `slot` 使用 length、diameter、center 和 angle。
- `window` 表示直角窗或圆角窗，可给定 radius 和 angle。
- `fillet`：radius。

未知特征操作会直接拒绝，不会静默生成错误几何。

## image_cad_sketch_features

从 `image_cad_analyze` 提取板件外形和内环，与 `image_cad_to_3d` 共用圆角、孔和槽窗的识别结果。亮底、暗底、描边图和旋转件均按原图像素校准。图片处理缩放记录在 `pixelScale`，无需手工乘第二次。

- 最大闭合轮廓 → `extrude`；
- 轮廓内通过校验的圆 → `hole`；
- 需要 `mmPerPixel` 或 `widthMm`/`heightMm` 做毫米校准；
- 长圆槽、矩形窗或圆角窗分别形成 `slot` 或 `window`。嵌套岛形须复核。
- 未标定、默认 3 mm 厚度的结果仅供预览。已知宽高标定互相矛盾时须先修正输入。不同来源的侧视图须单独标定。
- 确认校准和厚度后，把 `features.json` 中的特征加入 `spec.part_specs`。单件及装配 STEP 均做回读，任一必需零件失败时停止装配。二维投影默认第一角法，也可选第三角法。

### 圆校验（过滤尺寸线/引线造成的假圆）

`HoughCircles` 对长直线/箭头敏感，会在板内生成假圆。`image_cad_sketch_features` 对轮廓内圆做：

- 半径下限（默认 2 px）与上限（默认 0.45 × 轮廓短边）；
- 圆周边缘支撑：用 analyze 输出的 `视图N-边缘图.png` 沿圆周采样（默认 72 点、±2 px 容差），
  命中率低于 0.6 的圆判为假圆；
- 同心去重：默认保留小半径（通孔径），丢弃更大的沉头/外圆轮廓（`concentricPolicy`
  可选 `through` / `largest` / `keep`）；
- 阈值可用请求里的 `circleValidation`（minRadiusPx / maxRadiusFraction / minEdgeSupport）覆盖。

过滤结果写入 `features.json.circleFilter`（`inputCircles`、`insideProfileCircles`、`kept`、
`dropped[].reason`、`keptCircles[].edgeSupport`），便于审核与回归测试。

### 多视图厚度

可选参数（全部向后兼容，不传时行为不变，厚度默认 3 mm 并告警）：

- `sideViewIndex`：侧视图在 analysis.json `views` 中的下标；
- `sideAnalysis`：侧视图所在的另一份 analysis.json 路径；
- `sideKnownWidthMm`：侧视图轮廓对应的已知实际宽度 mm；
- `thickness`：显式厚度，优先级最高。

推断过程与依据记录在 `features.json.thickness`。这一步仍只处理“闭合轮廓 + 孔”，不是完整特征识别。

## image_cad_repair

根据 correspondence/defects 生成保守参数修复：

- 匹配线段比例差 > 8% 时，按比例缩放尺寸和特征参数；
- 孔/轮廓/多余边缺陷写入 unresolved，不自动增删拓扑；
- 输出 verify/repair.json 和 verify/spec.repaired.json。

必须审核修复后的 spec 再重新调用 image_cad_generate。

## image_cad_optimize

自动闭环：

```text
generate
→ verify / HLR compare / correspondence / defects
→ repair
→ regenerate
```

最多 3 轮。只自动做参数缩放；遇到孔/轮廓/拓扑缺陷会停止并交给用户确认。

输出 `verify/optimize.json`。

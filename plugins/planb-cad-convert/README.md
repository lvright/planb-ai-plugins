# planb-cad-convert · CAD 2D ↔ 3D 图纸转换

iuniva 主机侧插件，把 **OCCT / CADQuery / ezdxf / PyMuPDF / OpenCV / ReportLab** 的图纸转换能力接入 Agent 工具链。

| 工具 | 能力 |
| --- | --- |
| `cad_3d_to_2d` | STEP/STP/IGES/IGS/STL → **供审签的工程图** SVG / DXF / PNG / PDF / DWG；OCP HLR 真隐藏线；GB/T 14689 图框 + 分区 + GB/T 10609.1 180×56 标题栏；三视图 / 六视图 / 多实体零件分图；检查标注重叠与越界，需复核告警 |
| `cad_2d_to_3d` | DXF / DWG / PDF / SVG / PNG / JPG 等闭合轮廓 → STEP / STL / PNG 实体预览，`thickness` 控制拉伸厚度 |
| `cad_convert_reference` | 返回使用速查（格式、视图、图纸版式、输入规则、限制） |

输出统一写入当前会话工作区的 `cad-convert/` 目录，并注册交付物：PNG/SVG 为 `image`，
PDF 为 `pdf`，DXF/STEP/STL/DWG 为 `drawing`。

交付文件的默认主文件名使用中文：三维出图按视图与版式回退为「三视图」「六视图」「零件图」
「装配图」「工程图」，二维拉伸回退为「三维实体」「装配模型」「三维预览图」；输入文件名含中文时沿用，
常见英文名称（如 drawing / bracket / part）会转成「图纸」「支架」「零件」。显式传入的 `name` 原样使用，
请优先传中文名。多页图纸按 `名称-第N页.ext` 输出，二维选区预览为 `名称-选区.png`；
装配计算的内部数据仅用于校验，不返回为交付物。

## 输入路径

1. **工作区相对路径**：如 `drawings/part.dxf`，相对当前会话工作区解析，不能越界；
2. **绝对只读路径**：如 Composer 附件 `PlanbHome/uploads/<timestamp>-name.step`（不在会话 workspace 内），
   直接传绝对路径即可转换。绝对输入按只读处理：要求存在、是普通文件、扩展名白名单、大小 ≤ 200MB。

输出/临时文件只能写当前会话工作区（`cad-convert/`，可配置），绝对路径输入不会被复制或改动。

## cad_3d_to_2d

```json
{
  "path": "/Users/me/.planb-dsh/uploads/1730000000000-assembly.step",
  "views": ["front", "top", "right", "iso"],
  "formats": ["pdf", "svg", "dxf", "png"],
  "sheet": "combined",
  "paper": "auto",
  "scale": 1,
  "precisionMm": 0.01,
  "title": "支架装配图",
  "drawingNumber": "FBX-001",
  "revision": "B",
  "name": "支架装配图"
}
```

| 参数 | 说明 |
| --- | --- |
| `path` | 必填。`.step/.stp/.iges/.igs/.stl`，工作区相对或绝对只读路径 |
| `views` | front / top / right / left / back / bottom / iso 任意组合，默认 `[front, top, right]` |
| `format` / `formats` | `svg`（默认）/ `dxf` / `png` / `pdf` / `dwg`；`formats` 可一次输出多个 |
| `sheet` | `views`（默认，按 views 出图）/ `combined`（总体三视图 + 总体六视图 + 多实体时每零件分图）/ `six`（六视图）/ `parts`（零件分图）/ `auto` |
| `paper` / `orientation` | `auto`（默认，优先 A4，放不下用 A3）/ A4 / A3 / A2 / A1 / A0；landscape / portrait |
| `scale` | 输出缩放倍数 0.05–20，默认 1；标题栏显示实际图纸比例 |
| `precisionMm` | HLR 曲线自适应离散的最大弦高偏差 mm（默认 0.01，范围 0.0005–2，单边最多 4096 点）；直线始终取精确端点；结果写入 `meta.precision_mm` |
| `drawingScale` | 指定图纸比例，如 `"1:2"`、`"2:1"` 或数值；放不下时自动降级并提示 |
| `title` / `drawingNumber` / `revision` / `date` | 标题栏内容；默认标题=输出名、图号自动生成、版本 A、日期=今天 |
| `projection` | `third`（默认）俯视在上、右视在右。`first` 俯视在下、右视在左。六视图按投影对应关系展开 |
| `includeDimensions` / `includeBalloons` | 分别控制尺寸及标注、装配序号 |
| `dimensions` | 线性标注数组。每项含 `view`、`type`（horizontal 或 vertical）、`from` 和 `to`。点为视图平面毫米坐标，U 向右、V 向上。可选 `offset`、`part`、覆盖文字 `text` |
| `callouts` / `gdt` / `datums` | 引线、设计方指定的几何公差框和基准符号 |
| `includeHidden` / `includeParts` / `maxParts` / `partViews` | 隐藏线、零件分图、最大分图数（默认 16）、分图视图（默认 front/top/right/iso） |
| `timeoutSeconds` | 可选超时覆盖（10–600s） |

### 正式图纸内容

- **图框**：按 GB/T 14689 取装订边 25 mm、其余 10 mm（A4 竖放等放不下 180 mm 标题栏时自动改用 10 mm 不留装订边）；A4–A0 全部支持；
- **分区**：按约 50 mm 分区并强制偶数，字母 A/B/C… 在上下、数字 1/2/3… 在左右，带 5 mm 刻度线和对中符号；
- **标题栏**：GB/T 10609.1 的 180×56 mm、四行（名称 / 图号；设计 / 审核 / 批准 / 日期；材料 / 重量 / 比例 / 共张 / 第张；单位名称 / 阶段标记 / 版本），文字按单元格宽度自动缩号或省略，长文本需核对；
- **技术要求**：优先放在标题栏左侧（宽度不足时自动移到标题栏上方），按可用宽度自动换行并缩号；
- **视图标签**：中文 + 英文两行（主视图 / FRONT、俯视图 / TOP、左视图 / LEFT、后视图 / BACK、仰视图 / BOTTOM、轴测图 / ISO），每个视图独占标签带，标签随单元格宽度缩号，不会压到图线；
- **版式自检**：出图后检查文字/文字、文字/图线、视图/视图、视图/标题栏或技术要求的重叠与越界，结果写入 `meta.layout_issues`（正常为空）；有冲突时随 `warnings` 返回；
- **多实体**：STEP 优先通过 XCAF 读取装配/产品名并按 solid 拆分；`combined` 第 1 页为总体三视图 + 六视图，随后每个零件一页；
- **页数**：SVG/DXF/PNG 每页输出 `名称-第N页.ext`；PDF 一个文件包含全部页面。

### 输出格式

工具返回 `deliverables` 和本次出图清单。检查 `payload.status`、`missing` 及 `meta.page_layouts`。图纸先临时写入，必需格式缺页时不替换原图。可选 DWG 不可用时其他完整格式仍可查看。缺少矢量组件时 `meta.pdf_mode` 为 `raster`，按实际图幅生成栅格 PDF。打印时关闭缩放并核对已知尺寸。

- **SVG**：矢量，白底；可直接预览/导入矢量软件；
- **DXF** 使用 R2010，`$INSUNITS=4`（mm）。图层含 `VISIBLE`、`HIDDEN`、`CENTER` 和 `DIMENSIONS`。标注保存测量点和 DIMLFAC，支持原生 CIRCLE、ARC、DIMENSION。每页实际比例与视图原点见 `meta.page_layouts`。带图框的图纸不能直接作 1∶1 下料轮廓。
- **PNG**：1800px 长边抗锯齿渲染，含完整图框与标题栏；
- **PDF**：ReportLab 矢量 PDF（中文使用 STSong-Light）；ReportLab 不可用时用 Pillow 生成栅格 PDF；
- **DWG**：先写 R2000 DXF，再调用 `dxf2dwg`（libredwg）；缺少转换器时明确提示，可改用 DXF/PDF。

隐藏线由 OCCT HLR 计算：`HLRBRep_Algo` + `HLRAlgo_Projector` + `HLRBRep_HLRToShape`，
分别取 `VCompound/OutLineVCompound/Rg1LineVCompound` 与 `HCompound/OutLineHCompound/Rg1LineHCompound`；
曲线按弦高容差用 `GCPnts_QuasiUniformDeflection` 自适应离散（默认 0.01 mm，`precisionMm` 可调），再输出为
SVG path / PNG 线段 / PDF 路径，DXF 可解析的圆和圆弧保留曲线。STL 网格在 HLR 前经 `ShapeUpgrade_UnifySameDomain` 合并共面相邻三角面，
避免把三角剖分内部边画成图线。

## cad_2d_to_3d

> **拆图检测（2026-11 起）**：输入若被识别为「多视图工程图」（图框/标题栏/多个视图/尺寸标注），
> 默认不再把整张图纸所有闭合轮廓一起拉伸：自动裁到最大主视图（并在输出里提示），或对 PDF 多视图
> 明确拒绝并建议改用 planb-cadquery 的 `drawing_reconstruct`；可用 `view` 参数指定主视图框。
> 单视图/单轮廓拉伸的定位不变。

```json
{
  "path": "drawings/bracket.dwg",
  "thickness": 4,
  "precisionMm": 0.005,
  "formats": ["step", "stl", "png"],
  "name": "支架三维模型"
}
```

| 参数 | 说明 |
| --- | --- |
| `path` | 必填。`.dxf` / `.dwg` / `.pdf` / `.svg` / `.png` / `.jpg` / `.jpeg` / `.bmp` / `.tif` / `.tiff` / `.webp` |
| `thickness` | 拉伸厚度 mm，默认 3 |
| `formats` | `step` / `stl` / `png` 任意组合，默认全部 |
| `page` | PDF 页码，默认 1 |
| `pdfMode` | `auto`（默认，矢量优先、栅格回退）/ `vector` / `raster` |
| `dpi` / `pixelSize` | 栅格比例；pixelSize（mm/px）优先于 dpi |
| `rasterMode` | `auto` / `lineart`（线稿封闭区域）/ `silhouette`（轮廓/剪影） |
| `precisionMm` | 曲线展平/轮廓简化的最大偏差 mm（矢量默认 0.005，栅格默认 0.05，范围 0.0005–2）；越小越精确、顶点越多 |
| `pdfScale` | PDF 绘图比例系数（默认 1，1 pt = 0.3528 mm 视为实长）；1:2 图纸传 2 换算成实长 |
| `threshold` | 栅格前景阈值 0–255，默认 Otsu |
| `region` | DXF/DWG 选区 `[x0, y0, x1, y1]`（图纸坐标）；只保留中心点落在框内的闭合轮廓 |
| `layers` / `blocks` | 只转换这些图层 / 块参照；`blocks` 选中的顶层块参照按其插入图层放行，`layers` 只过滤块内实体 |
| `preview` | `true` 时额外输出 `名称-选区.png`（选中轮廓 + 选区框） |
| `allowLarge` / `maxEntities` / `maxContours` | 整图实体上限（默认 20000，超限直接拒绝）/ 闭合轮廓上限（默认 3000）/ 强制跳过实体数门禁 |
| `gapToleranceMm` / `maxChains` | 开放线段端点吸附容差（默认按选区尺寸自适应，上限 1mm）/ 参与拼接的开放线段上限（默认 6000） |
| `assembly` | `true` 时按块实例输出装配树（默认按 block 分组），每件单独拉伸；装配细节只用于内部校验，不作为交付物返回 |
| `clearanceMm` / `clearanceMode` | 装配间隙 mm（默认 0.5）；`stack`（默认）用 Z 偏移逐件分层，`none` 全部 Z=0 并报告平面重叠 |
| `groupBy` / `maxInstances` | 装配树分组键 `block`（默认）/ `layer`；最大实例数（默认 100） |
| `name` / `summary` / `timeoutSeconds` | 同上；`name` 建议使用中文主文件名 |

### 孔与比例复核

自动比例优先取 1:1、2:1、5:1 和 1:2、1:5、1:10 及相应十进档。精确指定原大请用 `drawingScale="1:1"`。固定比例放不下时，以实际纸面标注和 `page_layouts[].ratio` 为准。

孔位表按各正投影视图外形包围盒的左下角量取，X 向右、Y 向上。坐标是模型毫米值，见 `holeGroups[].features[].offsetMm`。这只是读图参考原点，工艺基准需另行确认。图幅不足时保留完整数据，`holeTable.drawn` 为假并提示放大图幅或分图。

在 `meta.page_layouts` 中逐页核对比例、视图原点和 `holeGroups`。第一角法的俯视在主视下方、右视在左方，第三角法相反。通孔、平底盲孔、单级平底沉孔和锥形沉孔按孔径、深度及角度分组，从入口可见的一侧引出。无法确认的孔面记录在 `meta.bore_faces_to_review`，不得据此假定通孔、螺纹或公差。形位公差和基准按给定数据出图。

### 轮廓处理

- **DXF** 线段、圆、圆弧和带 bulge 的多段线尽量保留解析边。采样点用于嵌套判断和预览。椭圆、椭圆弧和包含完整控制点、节点及权重信息的非周期样条可按解析曲线拉伸，
  开放 LINE/ARC/SPLINE 按端点容差首尾相连成闭合轮廓，INSERT 用 `virtual_entities()` 展开，HATCH 取边界路径；
  TEXT/DIMENSION/POINT 等跳过；按 `$INSUNITS` 换算为 mm（4=mm、1=英寸→25.4、6=米→1000 等，0/无单位按 mm，
  可用 `unitScale` 覆盖）。展平容差先按 mm 指定再除以单位换算系数（米制图纸 1 单位=1000 mm 时不会被放大 1000 倍）；
  多条开放线可接时选端点距离最近的实体，避免按实体顺序先接错把相邻零件拼成一条轮廓。
- **DWG**：优先复用 `planb-cadquery` 的 ODA File Converter 转换 + 质量门禁；ODA 不可用时回退
  `ezdxf.addons.odafc` / `dwg2dxf`，libredwg 输出会先清理重复 handle 并做可读性校验，仍不可读则明确报错。
- **总装图**：整图直接拉伸没有工程意义。实体数超过 20000 且未提供 `region` / `layers` / `blocks` 时直接拒绝，
  并提示选区方式；提供了过滤后仍超过 `maxContours` 也会拒绝。
- **开放轮廓**：端点吸附容差按当前选区/块尺寸自适应（上限 1mm，可用 `gapToleranceMm` 覆盖），
  超过 `maxChains` 条开放线直接拒绝而不是长时间拼接；薄件/小轮廓（最小边 ≤ 2×厚度）会全部保留并计数。
- **PDF**：PyMuPDF `page.get_drawings()` 读取矢量路径（line / cubic / rect / quad），
  三次贝塞尔按 `precisionMm` 自适应递归展平；按 1 pt = 0.3528 mm × `pdfScale` 换算；
  无矢量闭合路径时按 `dpi`（默认 300）栅格回退；忽略页面边框级闭合路径。
- **PNG/JPG**：OpenCV 提取封闭轮廓；`lineart` 模式取墨线包围的封闭区域，`silhouette` 模式取前景轮廓；
  近似圆用最小二乘拟合圆心/半径（不再用最小外接圆外扩）；多边形简化容差按 `precisionMm` 换算成像素；
  按 DPI 或 `pixelSize` 换算 mm；长边超过 4096 px 时等比缩小并提示有效像素；自动去除描边双线与重复轮廓。
- **SVG**：path（M/L/H/V/C/S/Q/T/A/Z）、polygon、polyline、rect（含圆角 rx/ry）、circle、ellipse、line、`use`；
  按根 `width/height` 与 `viewBox`（含 `preserveAspectRatio`）换算成 mm（物理单位 mm/cm/in/pt/pc，无单位/px 按 96 DPI），
  递归应用元素与分组的 `translate/scale/rotate/skew/matrix`，曲线按 `precisionMm` 自适应展平；仍不解析 CSS 样式表。
- 闭合轮廓按包含关系建树，每个外轮廓只切自己的孔。相交开口需核实布尔结果，
  孔中岛（深度 2/4…）单独成体；核对法兰时应同时检查内孔直径和净体积。
- 去重只合并 bbox IoU≥0.98、面积差≤2%、质心距≤0.5% 且边界最大间距 ≤ max(0.02 mm, 0.15% 跨度) 的轮廓
  （描边双线/重复路径）；同心圆环外圆与内孔等有间距的嵌套轮廓不会合并。
- 开放轮廓只计数并提示忽略；没有闭合轮廓时返回明确错误。
- 自检：BRepCheck 有效性、实体数、体积与「轮廓面积 × 厚度」偏差（>2% 警告）、零体积拒绝导出；
  结果写入 `meta.checks` 与 `stats.checks`；跨度 >5000 mm 或 <0.5 mm 时提示疑似单位错误。
- 结果统计：闭合轮廓、外轮廓、孔、开放轮廓、跳过实体、包围盒、体积、输入类型、精度容差、栅格模式/DPI。

## 安装

iuniva：设置 → 插件 → 添加插件 → **本地文件夹**，选择本目录，选择全局 / 会话作用域并启用。
无需 `pnpm install`：插件没有 Node 依赖，Python 依赖使用本机解释器。

运行时依赖（本机已具备）：

```bash
/opt/anaconda3/bin/python3 -c "import cadquery, OCP, ezdxf, PIL, reportlab, fitz, cv2; print('ok')"
# cadquery 2.8.0 / OCP 7.9.3.1 / ezdxf 1.4.4 / Pillow 10.4.0 / reportlab 4.4.10
# PyMuPDF 1.27.2 / OpenCV 4.11.0 / Python 3.12.2
```

插件默认使用 `/opt/anaconda3/bin/python3`；也可在设置里填写解释器路径，或设置环境变量
`PLANB_CAD_CONVERT_PYTHON`。可选配置：单次超时（默认 180s）、输出子目录（默认 `cad-convert`）。

可选外部转换器（DWG）：

- `dwg2dxf` / `dxf2dwg`（libredwg，本机 Homebrew 已安装）；
- 或 ODA File Converter（`ODAFileConverter`），可用 `PLANB_DWG2DXF` / `PLANB_DXF2DWG` 指定路径。

## 协议与实现

host/index.js 用子进程 JSON 行协议调用 host/cadquery/runner.py：

```text
stdin  : {"op":"3d_to_2d","input":"/abs/in.step","outDir":"/ws/cad-convert","name":"三视图","formats":["pdf","svg"],"views":["front"],"sheet":"combined","scale":1,...}
stdout : PLANB_CAD_CONVERT_RESULT {"ok":true,"files":[{"format":"pdf","path":"...","bytes":123}],...}
```

host 侧负责：输入 path 解析（工作区相对 / 绝对只读）、扩展名与 200MB 上限、输出目录包含性校验、
超时与最小环境、stdout 结果行解析、输出文件二次校验（必须在 workspace 的 `cad-convert/` 内）、
交付物注册（SVG/PNG→image，PDF→pdf，DXF/STEP/STL/DWG→drawing）。

## 安全边界

- host 半部是受信任插件代码（见 `docs/插件开发/插件包格式.md`）；转换在 Python 子进程中执行；
- 子进程最小环境：`PATH / HOME / LANG / PYTHONIOENCODING / PYTHONDONTWRITEBYTECODE`，不继承 API Key、代理或云端凭据；
- **输入**：工作区相对路径必须落在工作区内（符号链接越界拒绝）；绝对路径按只读输入开放（存在/普通文件/扩展名白名单/≤200MB），不 copy、不 move、不修改；
- **输出**：只允许写当前会话工作区的 `cad-convert/`（`path.resolve` + `path.relative` 包含性校验，返回文件路径再次校验），单文件上限 120MB；
- 超时（默认 180s，可配 10–600s）会终止子进程；转换器不执行用户脚本，只解析 CAD 文件。

## 回归

仓库不保留插件单测目录与样例资产；转换链路复用 planb-cadquery 的共享排版度量与审计：

```bash
pnpm run verify:cad-convert   # STEP → 三视图 SVG/DXF/PDF + 共享排版审计
pnpm run verify:bench         # 产品无关 CAD 基准（含 DXF → 2D 视图）
pnpm run plugins:smoke        # 插件协议无头冒烟
```

出图的文本度量（`text_width` / bbox）、标题栏、注释框与标注求解优先使用 planb-cadquery 的 `layout` 内核；
未安装该插件时退回本插件内置的保守字符宽度估算与旧排版实现，保证 cad-convert 可独立安装。

多零件 `sheet=combined` 出图时，每个零件分页会按实际可用区域自动选择放大比例（如 1:1 / 2:1），
避免零件视图在 A3 上过小、视图标题被截断；总装页仍按整体图幅统一比例。

出图模板支持 `template="process"` 工序指导书版式（A3 横放）：右侧工序流程/一般公差/用量侧栏、
底部公司/编制审核/零件信息标题带、BOM 与技术要求在标题带上方；不传时保持原 GB 标题栏。
SVG/DXF/PDF/PNG 都由同一份毫米场景生成，不是用 SVG 当母版；跨格式文本位置用 bbox DIFF 校验。

`verify:cad-convert` 另含精度回归：圆柱 STEP 的顶视图圆弧弦高 ≤ `precisionMm` 且采样点加密、
长方体 STL 三视图只保留 12 条棱边、同心嵌套圆环保留内孔、米制 DXF 展平与体积、
SVG viewBox/单位/transform 尺寸与孔、栅格圆拟合直径、PDF 矢量圆体积。
同时检查宿主未指定名称时的中文默认文件名、多零件分图的中文页序、工具说明中的中文命名引导与参考文案。


## 已知限制

- HLR 样条等一般曲线仍按 `precisionMm` 采样。详见[制图与实体质量校核](../../../docs/CAD/制图与实体质量校核.md)。
  隐藏线数量为 0 时可能是该视角下隐藏线与可见线重合（如立方体正视图）；STL 只合并共面三角面，曲面仍是网格近似。
- 装配体按 solid 拆分，XCAF 名称缺失时使用 `PART n`；不解析配合/约束/材料/颜色。
- SVG 支持 viewBox/物理单位/元素与分组 transform/use；不解析 CSS 样式表、clipPath 与 filter，复杂二维图纸仍建议先转 DXF。
- PDF 输入按 1 pt = 0.3528 mm × `pdfScale` 换算，不自动识别图纸标题栏比例；PDF 页面边框/TITLE 块可能成为轮廓，建议使用纯轮廓 PDF。
- 栅格输入依赖图像质量：线稿需闭合、对比清晰；照片/阴影/手绘会得到近似或失败轮廓；DPI 元数据缺失时默认 96（可用 dpi/pixelSize 覆盖）；长边超过 4096 px 会缩小，细节精度受有效像素限制。
- DWG 输入/输出为 best effort，依赖本机 dwg2dxf/dxf2dwg/ODA；libredwg 对复杂 DWG 的兼容性有限，失败会返回明确错误。
- 2D→3D 假定轮廓闭合且不自交；自交/退化轮廓会被 BRepCheck 拦下并返回明确错误（不会再导出零体积文件）；重叠孔会逐次切除。
- DXF 输入的圆、圆弧、椭圆和非周期样条优先使用解析几何。其他路径或缺少解析数据的轮廓会按容差离散，检查返回的告警和 STEP 曲面类型。
- 仅做单层拉伸（`thickness`），不支持多厚度/抽壳/倒角。
- 多页 PNG/SVG/DXF 以 `-第N页` 后缀输出；PDF 为单文件多页。总装页和各零件页各自适配比例，回读时按 `meta.page_layouts` 对应页换算。
- DWG 由 libredwg 生成，复杂图纸可能在 AutoCAD 中出现兼容性提示；需要严格兼容时优先交付 DXF/PDF。

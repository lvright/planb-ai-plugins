# planb-cadquery · 自然语言生成 2D / 3D CAD 图纸

iuniva 主机侧插件：把 **CADQuery（OCCT / OpenCascade）** 接入 Agent 工具链。
大模型根据用户的自然语言描述写出 CADQuery Python，本插件在工作区内执行并导出：

- **3D**：STEP（.step）、STL（.stl），以及自动渲染的 PNG 预览图
- **2D**：DXF（.dxf）、SVG（.svg）截面/轮廓图纸
- 输出统一写入当前会话工作区的 `cad/` 目录，并注册交付物卡片（PNG / SVG 可直接在右侧预览）

> 2026-11 起本插件不再包含 `planb_cad` 原生内核（design spec → headless CLI）。

## 工作方式

1. 用户说「做一个 120×80 的安装板，四角 M4 孔，中间 30mm 圆凸台，边角 R3」；
2. Agent 先调用 `cadquery_reference` 获取速查示例（可选），再写 CADQuery 代码；
3. Agent 调用 `cadquery_generate`：

```json
{
  "name": "安装板",
  "summary": "120×80 安装板，四角 M4，中央凸台",
  "formats": ["step", "stl", "dxf", "svg"],
  "script": "result = cq.Workplane(\"XY\").box(120, 80, 8).faces(\">Z\").workplane().rect(90, 50, forConstruction=True).vertices().hole(4.5).edges(\"|Z\").fillet(3)"
}
```

4. 插件执行脚本 → 导出文件 → 返回文件列表、体积、外形尺寸**与关键结果**（自检信息不再丢失）并注册交付物卡片。

## 工具

| 工具 | 用途 |
| --- | --- |
| `cadquery_generate` | 执行建模脚本并导出三维模型、二维图纸与预览图；返回体积、外形尺寸等关键结果；输出文件默认中文命名 |
| `cadquery_reference` | 返回 CADQuery/OCCT 速查与示例（建模、孔、圆角、截面、装配） |
| `cadquery_local` | 不用 LLM 的本地参数化模板（plate / bracket / flange / shaft / hinge） |
| `cad_step_inspect` | STEP 特征识别与质量统计（孔/槽/台阶/通道/倒角/圆角） |
| `cad_step_heal` | STEP 修复（缝合/清理）后重新导出 |
| `cad_dxf_clean` | DXF 几何清理（重复线/零长线/细缝） |
| `drawing_compare` | 单件重投影对比图（轮廓重合度、边线覆盖率、重投影对比.png） |

## 图纸 → 3D 确定性重建（drawing_reconstruct）

单件/整套 2D 图纸（DWG/DXF/PDF）→ 3D 的首选链路：先把图纸解析成 CAD-IR（视图/轮廓/孔/尺寸/校准），
再由内置重建核心（`host/drawing/recon_core/`，vendored 自实验验证流水线）求解，并用**尺寸对账 + HLR 重投影 +
拓扑/体积/孔数自检**做闸门。几何不靠 LLM 猜测；`needsReview=true` 的零件必须人工确认，禁止声称可制造。

| 工具 | 用途 |
| --- | --- |
| `drawing_reconstruct` | 图纸文件/目录 → 逐件三维模型/网格/预览图（零件.step / 零件.stl / 零件预览.png）+ 重投影对比图 + 中文《重建报告.md》；重建过程数据另存内部使用 |
| `drawing_dxf_extract` / `drawing_dxf_audit` | DWG/DXF 读取与几何/标注/图层审计 |
| `drawing_profile_extract` | 单视图轮廓提取，供 `cad_2d_to_3d` 拉伸 |
| `cad_2d_to_3d`（cad-convert） | 仅适合**单个闭合轮廓**拉伸；多视图/图框图纸会被拆图检测拦下并提示改用 `drawing_reconstruct` |

能力边界、质量口径、真实素材实测数据见 [`docs/CAD/图纸确定性重建.md`](../../../docs/CAD/图纸确定性重建.md)；
回归 `pnpm run verify:drawing-recon`。

## 图纸集 → 3D（通用）

按整套 2D 图纸（总成/组件/零件/明细表）生成真实零件级 3D：

| 工具 | 用途 |
| --- | --- |
| `drawing_set_audit` | 图纸集审计：BOM、缺图、图号冲突、比例、材料 |
| `drawing_views_extract` | 每张图的视图切分、线段/圆孔/尺寸换算 mm |
| `drawing_part_build` | 参数化零件模板（板/管/折弯板/轮廓拉伸/回转/多轮廓/hull） |
| `drawing_assembly_build` | 通用装配计划（零件/STEP/位移/阵列 + 配合求解 + 干涉） |
| `drawing_sheet_census` | 图纸张次/缺页审计：解析标题栏「共N张 第M张」，按产品代号汇总主套/借用件子套覆盖率，缺页转为 assumptions |
| `drawing_compare` | 单件 3D→2D 重投影叠图 |
| `drawing_deliver` | 交付包（《交付说明.md》+ 压缩包）；默认名称「图纸三维交付」，默认输出到 `~/Downloads/Planb/<name>/`，也可传 `outDir`（绝对路径，必须在会话工作区外）；禁止在项目/工作区内创建 `deliverables/` |

脚本约定：

- `cq` / `cadquery` / `exporters` 已预导入；
- 把最终 `Workplane` / `Shape` / `Assembly` 赋给 `result`；
- 不要手动 `exporters.export` 到任意路径，插件统一导出到工作区；
- 单位默认 mm，2D 图纸用 `.section()` 或 2D Workplane。

## 2D 工程图

脚本返回平面线框时可导出草图。实体 DXF 输出 1∶1 的俯视可见轮廓，保留多实体工作平面。STEP 导出后比较实体数、六个边界与单体体积，并返回校核数据。需要图框、正投影、尺寸和隐藏线时使用 `planb-cad-convert` 的 `cad_3d_to_2d`。参见[制图与实体质量校核](../../../docs/CAD/制图与实体质量校核.md)。

图纸清理、钣金、通用提取及确定性重建共用 `host/drawing/drawing_units.py`。DXF 未声明单位时核对实际尺寸。重建的内部数据给出模型回读和沉孔深度来源，未确认孔深仅作区间中点预览。样条板的定位使用曲面极值，避免控制点外包范围引入整体平移。

## 安装与配置

iuniva：设置 → 插件 → 添加插件 → 本地文件夹，选择本目录，选择全局作用域并启用。

运行时依赖：

```bash
python3 -c "import cadquery, OCP; print(cadquery.__version__)"
# 若缺失：
python3 -m pip install cadquery
```

插件自动探测 `python3`、`/opt/anaconda3/bin/python3`、`/opt/homebrew/bin/python3` 等解释器。
也可在「设置 → 插件 → CADQuery 图纸生成 → 配置」中填写 Python 路径，或设置环境变量
`PLANB_CADQUERY_PYTHON`。可选配置：单次超时（默认 180s）、输出子目录（默认 `cad`）。

## 安全边界

- 插件 host 半部在 Electron 主进程运行，属于受信任代码（与 iuniva 插件模型一致）；
- 生成的 Python 以子进程运行，只继承最小环境（PATH / HOME / LANG / PYTHONIOENCODING / MPLCONFIGDIR），
  不会拿到 DeepSeek API Key、代理或云端凭据；
- 输出目录强制在当前会话工作区内，单文件上限 120MB，超时（默认 180s）会终止子进程；
- 脚本仍可访问当前用户可写的文件，请只对可信任务启用本插件。

## 验收

```bash
pnpm run verify:drawing-recon   # 图纸 → 3D 确定性重建
pnpm run verify:image-cad       # 图片 → CAD 真图链路
pnpm run verify:bench           # 产品无关 CAD 基准（suite / dataset 用例）
pnpm run verify:layout          # 排版审计 + 布局内核/标注求解自检 + 极端夹具 + 字宽表一致性（13 项）
pnpm run layout:widths          # 重新导出 JS 共用字宽表（换字体/跨平台后运行）
```

## 二维图纸排版内核

`host/drawing/layout/` 是注塑、五金等出图插件共用的排版内核（P1）：

- `metrics.py` / `textbox.py`：真实字体度量、文本框与基线；
- `containers.py` / `sheet.py`：Rect/VStack/HStack/Grid、图幅与保留区重叠检测；
- `table.py` / `titleblock.py` / `notes.py`：表格、GB 标题栏、注释框，单元格文本保证在框内，
  放不下时按字号下限裁切并写 warnings；
- `occupancy.py` / `annotation.py`：标注求解（视图标题避让、引线标签候选/评分、BOM 气泡成组共享主干、
  尺寸文字避让），各插件的 Sheet 在落盘前调用 `resolve_annotations()`；
- `dimension.py`：短尺寸降级（文字外置/箭头外置）与尺寸分层，SVG 手绘图元按降级结果绘制；
- `benchmark/scripts/layout_output_diff.py`：同一张图的 SVG/DXF/PDF 文本 bbox DIFF（DIM 与数值尺寸文字跳过）；
- `benchmark/scripts/layout_extreme_cases.py`：20 组极端夹具（长文本、大表格、大小图幅、密集标注、确定性）。
- `widths.json` 由 `benchmark/scripts/export_layout_widths.py` 导出，JS 出图器通过各自
  `host/layout-metrics.js` 读取同一份字宽表。

排版审计（`host/drawing/layout_audit.py`）同时被注塑、五金与包装印刷的 `verify-*` 复用，
默认 warning；方案、P0 与 P1 基线见 `docs/CAD/二维图纸排版内核.md`。

## 已知限制

- 3D 预览目前是插件渲染的 PNG 等轴测图；原生 STEP 查看器只做展示，不可编辑；
- DXF 在 iuniva 预览里按文本打开，SVG / PNG 才能以图片形式预览；
- CADQuery 建模质量取决于 Agent 写出的脚本，复杂装配/工程图建议多次迭代；
- 需要本机 Python 环境含 cadquery + OCP（本次验收环境：Python 3.12.2 / cadquery 2.8.0）。

# 注塑模具工程（planb-injection-mold）

从产品图纸生成注塑模具方案：产品分析 → 分型/排位/模架/浇注/冷却/顶出设计 → 标准件 BOM →
模具工艺与交期 → 参数化报价 → 2D 模具图纸 → 3D 模具装配 → `.mold` 交互方案。

插件不注册左侧菜单，只通过对话工具与 `.mold` 交付物进入：点击工作区里的 `.mold` 文件，
右侧预览坞打开「注塑模具方案」工作台（概览 / 3D / 2D 图纸 / 制造 / BOM / 工艺 / 报价 / 风险）。

几何精细度由 `detail` 控制：

- `machining`（默认，L3-A 加工级）：板件真实开框/孔系/冷却钻孔/浇注切除、标准件实体、
  XCAF 命名着色装配 STEP、逐件 STEP、真实 HLR 加工图（DXF 含 DIMENSION 实体）与干涉/间隙报告；
  典型 1–4 分钟。
- `schematic`（快速示意）：盒体示意装配 + 参数化示意图纸，约 10–20 秒，适合方案讨论与反复迭代。

## 能力

- **产品分析**：STEP/STP/IGES 取包围盒、体积、表面积、凸包投影面积、孔、拔模角、射线采样壁厚、
  侧向孔倒扣；STL 取网格体积/面积/投影；DXF/DWG/PDF 提取主视图闭合外轮廓、圆孔与厚度。
- **模具设计**：分型方向与分型面、型腔数与排位、标准模架与 A/B 板厚、型腔/型芯镶件与钢料、
  浇口/流道/浇口套（或热流道）、冷却回路、顶针布置与弹簧、滑块/斜顶、排气、注塑机吨位校核。
- **标准件与材料**：龙记 LKM / 双叶 FUTABA 常用模架，导柱/导套/回针/顶针/弹簧/螺钉/销钉/吊环/
  定位圈/浇口套/水嘴/堵头/热流道/滑块组件；产品塑料与模具钢参数表。
- **模具工艺**：设计 → 备料 → 模架加工 → 镶件粗加工 → 热处理 → 精加工 → EDM/线割 → 抛光 →
  装配 → 试模 → 修模 → 验收，逐工序工时、设备、费率、金额与交期。
- **报价**：设计/材料/标准件/加工/热处理/表面/试模/管理费/风险储备/利润/税，分组占比、
  单腔摊销、腔数/精度/数量敏感性、付款与交期条款；新增规则估算区间（低/典型/高）、置信度、
  成本驱动、估算假设与供应商询价包 `rfq.md`。
- **加工级 3D（detail=machining）**：A/B 板开镶件沉台（带法兰座与背衬）；导柱压入孔、导套孔、
  回针/顶针/KO 孔、螺钉沉头孔、主流道/分流道/浇口真实切除、冷却钻孔按回路从侧面钻入；
  导柱导套、回针、顶针、弹簧、螺钉、定位圈、浇口套、吊环、水嘴/堵头为实体零件；
  产品按收缩率放大后切出所有腔位的型腔/型芯；XCAF 命名着色装配 STEP + 逐件 STEP + 加工计划 +
  装配/干涉报告 + HLR 等轴测 SVG。
- **加工级 2D（detail=machining）**：总装（A1，真实剖视 + 动模板俯视 + 明细表 + 尺寸链 + 技术要求）、
  型腔/型芯镶件图（A2，HLR 三视图 + 公差/表面注释）、顶针布置图、冷却水路图（A3）；DXF 含真实
  DIMENSION 实体（全模 ≥ 20 个）、SVG/PDF/PNG；图纸由 OCC HLR 投影生成，不是手绘示意。
- **干涉/制造可见化**：「制造」页展示加工计划摘要、装配/出图耗时、干涉逐对明细（设计意图类别、
  原因、最小距离、重叠体积、允许偏差）与通过/警告状态；无法自动判定的 pair 标记 needsReview。
- **收缩/拔模补偿**：按材料收缩率放大产品后切腔；对分型面上下半的平面侧壁做 OCC DraftAngle 拔模
  （默认取材料最小拔模角，可用 `draftAngleDeg` 覆盖；失败回退并写 warnings）。补偿记录写入
  design/report/drawings/machining-plan/parts-manifest。
- **多腔与热流道/滑块**：1/2/4/8 腔布局；热流道生成分流板/热喷嘴/阀针/热浇口套并真实切除模板；
  滑块生成滑块体/斜导柱/耐磨板/滑座/镶件。
- **P0 结构增强（2.2.0）**：真实模架参考库 6 系列 / 48 规格（LKM ACI/AII/DCI、FUTABA SB、HASCO-A、DME-A），标准件库 20 类 / 118 项带几何字段；导柱头+颈+杆、导套法兰+通孔、回针/顶针带头、内六角螺钉、真实螺旋弹簧、支撑柱/销钉/水嘴/堵头/吊环；模板孔系与标准件坐标一致；结构校核 15 项（板叠/导柱啮合/导套压入/螺钉啮合/回针/顶针/弹簧压缩/同轴/KO/水路/BOM/来源/干涉/零件数）。数据为公称尺寸参考（dataQuality=reference），不是原厂认证 CAD。
- **P1 机构级（2.3.0）**：滑块（滑块体/镶件/斜导柱/2 耐磨板/滑座/限位/螺钉，行程 ≥ 倒扣+3 mm、角度 12–20°、5 点运动采样）、斜顶（斜顶杆/头/导滑槽/耐磨板，行程=顶出）、热流道（分流板/热喷嘴/阀针/热浇口套/热电偶/接线盒/模板切除，喷嘴同轴 ≤0.2 mm）、冷却（隔水片/喷泉管/集水块）；新增 `mechanism-check.js` 8 项机构校核（行程/斜导柱/滑块间隙/斜顶/热流道同轴与碰撞/隔水片/机构 BOM），写入报告/.mold/制造页「机构」卡。
- **P2 CAE（2.4.0，研究级）**：新增第 8 个工具 mold_cae。CalculiX：gmsh 从产品 STEP 生成 C3D4 体网格，导出/真实运行热-弹性 deck（材料、初始温度、三点约束、厚度方向温度梯度），解析 .dat/.frd 得最大位移/最大 von Mises；OpenFOAM/openInjMoldSim：导出 product.stl + case 骨架（system/constant/0、process.json、run 脚本），solver 缺失时明确 solver-missing、不伪造结果。输出 cae/cae-report.json、报告「CAE 分析（研究级）」章节、制造页 CAE 卡；研究/筛选级，不是 Moldflow/Moldex3D 签核。
- **交互方案**：`.mold` 内联量化网格与图纸 SVG，3D 分解/显隐/线框/半透明，新增**角色配色**（面板/A板/B板/支承板/方铁/顶针板/镶件/产品/水嘴/堵头/顶针/回弹/螺钉/吊环等分别配色）、
  **X/Y/Z 剖切**、**型腔视图**与**装配校验**徽标（assembly-validation + alignment）；
  3D 页保留原有 Viewer3D 的全部功能；模型数据通过宿主 CAD 网格接口从 `3d/mold-assembly.step` 读取完整装配网格，替换原来的量化裁剪预览网格（不再只显示 30 件）；
  3D 页默认结构透视：模板/板件低透明度，镶件/顶针/弹簧/水路/滑块/产品高饱和角色色并带边线，内部结构可见；
  双栏布局：左侧为模型画布与分解、X/Y/Z 剖切、型腔、线框、透明、定位产品、**成型件（带浇口/流道余料）**、重置控件，右侧为完整零件列表（显隐/隔离）；不跳转、不切换视图；
  「成型件（带余料）」展示注塑成型后尚未脱模的制件：产品 + 浇口凝料 + 流道余料 + 主流道/冷料井余料，隐藏模具本体单独取景；
  2D 缩放、BOM 过滤、工艺分组、报价区间/驱动/假设、风险分级；跟随宿主明暗主题与窄面板重排。
  宿主预览上限 2 MB，生成端按三角预算自动裁剪预览网格。

## 安装与依赖

1. 仓库内开发：`pnpm run plugins:sync` 后重启 iuniva（或 `pnpm run restart:packaged`）。
   插件卡片「注塑模具工程」默认启用。
2. 宿主侧 Python（几何分析、加工级装配、HLR 加工图）：
   - 必需：`cadquery`、`OCP`、`ezdxf`、`numpy`；
   - PDF 输入：`PyMuPDF`；PDF/PNG 出图：`matplotlib`。
   - 在插件设置里填 Python 绝对路径，或留空自动探测 `python3` / Anaconda。
   - 同时启用 `planb-cadquery` 插件：DXF/DWG/PDF 图纸解析与 STEP 修复/特征识别复用它内置的
     `host/drawing` 与 `host/step` Python 模块。
3. DWG 输入需要 ODA File Converter（headless 转换）；没有时请先导出 DXF。
4. 客户端依赖 `three`（构建期内联，运行时不装 npm 包）。

## 工具

| 工具 | 用途 |
| --- | --- |
| `mold_reference` | 能力、输入格式、选项（含 detail）、产物、数据口径、工作流与边界 |
| `mold_input_analyze` | 产品图纸解析 + DFM 预检，写 `input/analysis.json` 与产品网格 |
| `mold_standard_parts` | 模架/标准件/材料目录查询（类别、关键词、直径/长度） |
| `mold_scheme_generate` | 全链路生成方案、BOM、工艺、报价、2D 图纸、3D 装配与 `.mold` |
| `mold_3d_build` | 由已有方案重建 3D 装配（可按 detail 覆盖加工级/示意级） |
| `mold_2d_drawings` | 由已有方案重建 2D 图纸（加工级 HLR 图或示意图纸） |
| `mold_quote` | 按数量/地区/精度/加工模式/试模次数重算报价（区间/置信度/驱动/假设/RFQ） |

## 产物

所有产物写入当前会话工作区的 `mold/<name>/`：

```text
mold/<name>/
  <name>.mold                 交互方案（右侧预览）
  report.json                 全量结构化报告（含 detail 与 manufacturing 摘要）
  scheme.md / report.html     方案说明书与自包含报告
  process.md/.csv quote.md/.csv rfq.md
  bom.csv / standard-parts.csv
  input/                      analysis.json、input-report.md、product-mesh.json、product.step
  drawings/                   01-mold-assembly、02-cavity-insert、03-core-insert、
                              04-ejector-layout、05-cooling（DXF/SVG/PDF/PNG）+ report.json
  3d/                         mold-assembly.step（XCAF 命名/着色）、.stl、
                              machining-plan.json、parts-manifest.json、
                              assembly-report.json（加工特征 + 干涉/间隙）、
                              preview-meshes.json、parts/<id>.step、isometric.svg
```

## 验证

```bash
pnpm run verify:injection-mold        # 21 项：示意级回归（detail=schematic，约 1–2 分钟）
pnpm run verify:injection-mold:l3     # L3-A 加工级验收（detail=machining，约 3–4 分钟）
pnpm run verify:injection-mold:gate   # 22 项工艺可行性闸门验收（金属/轴/钣金/装配/微型/低批量拒绝、齿轮有条件、拒绝产物清理、规则文本）
pnpm run verify:injection-mold:p0     # 12 项 P0 结构/标准件/2D 制图验收（默认重新生成 machining 方案，约 5–8 分钟）
pnpm run verify:injection-mold:p1     # 15 项 P1 机构/运动/热流道/冷却/2D/UI 验收（约 4–6 分钟）
pnpm run verify:injection-mold:p2     # 15 项 P2 CAE（CalculiX 实跑 + OpenFOAM case + UI/旧回归，约 1–2 分钟）
```

P2 验收（新增 15 项，实测 15/15）：工具注册 8 个、CalculiX deck 字段/网格、真实 ccx 求解（样例 1345 节点/4862 C3D4，maxDisp 1.776 mm / maxVon 9.64 MPa；加工级样例 2595 节点/11012 单元，maxDisp 2.50 mm / maxVon 1.65 MPa）、DAT/FRD 独立交叉核对、OpenFOAM case 15 个文件、cae-report/报告/.mold/UI/确定性/旧回归。

P1 验收（新增 15 项，实测 15/15）：机构触发/plan 几何/行程角度/滑块全行程间隙/斜导柱/热流道喷嘴同轴/冷却隔水片/机构 BOM/3D 装配机构实体/`.mold`/2D 机构剖视/UI 机构卡/旧回归/校核器降级/性能。P1 样本 102 零件/255 对/非预期 0、DIMENSION 65、`.mold` 1.66 MB。

P0 验收（新增 12 项）：模架/标准件库数据、BOM 几何字段、加工计划标准件尺寸、装配标准件、结构校核 15 项、2D 气泡/孔表/局部放大、DXF LEADER/MTEXT/CIRCLE、SVG/标题栏、逐件 STEP 体积、BOM CSV、`.mold` 预算与性能。实测 12/12（首次全新生成 3D 116 s / 2D 46 s；复用已生成方案可直接复核）。

L3 验收覆盖（实测 11/11）：加工计划（8 板/孔/沉头/沉台/冷却钻孔/浇注）、装配报告（75 零件/75 solid、
183 对干涉检查/预期接触 50/非预期 0/needsReview 0）、STEP 2.35 MB 可重新导入 104 solid 与 XCAF 命名/颜色、
板件圆柱孔面 37/46、逐件 STEP 与产品收缩尺寸（scaleFactor 1.005）、5 张 DXF 的 DIMENSION 40/图层、
PDF 页幅、`.mold` 1.41 MB/81 264 三角形/75 零件、确定性、降级与性能（3D ≤ 240 s、2D ≤ 180 s）。
缺少 Python 几何依赖时退出码 2。

## 工艺可行性闸门（生成前判定，不建议的产品不生成）

在画任何模具之前先判定“该不该用单色热塑性注塑模”。命中硬性限制时 **mold_scheme_generate 返回 ok:false，不写任何模具文件**，
并给出原因与替代工艺；有条件的产品继续生成但强制带风险与“不可直接开模”提示。

| 判定 | 典型产品 | 行为 |
| --- | --- | --- |
| 可以做（suitable） | 常规 ABS/PP/PC/PA66/POM 等热塑性塑料件，最大边 ≤600 mm、单件 ≤8 kg、壁厚 0.25–25 mm、倒扣 ≤6、单实体、订单 ≥100 件 | 正常生成 |
| 有条件通过（conditional） | 齿轮/蜗轮/齿条（齿形收缩与精度需专项）、高精度、薄壁 0.25–0.8 mm、厚壁、细孔/深孔、倒扣 3–6、小批量 100–1000 件、2D 厚度按 2.5 mm 假设、材料未提供 | 生成方案 + 显著风险 + 报告“工艺可行性”章节 |
| 不建议（not-recommended） | 金属/橡胶/热固性/陶瓷玻璃/复合材料/木材纸张；轴销套等回转件、钣金/冲压、瓶桶、管材、薄膜、密封件、电子件/PCB、多零件装配体；微型件（<4 mm 或 <40 mm³ 或 <0.05 g）、超大件（>600 mm）、超重件（>8 kg）、超薄壁（<0.25 mm）、超厚壁（>25 mm）、倒扣 >6；订单 <100 件 | **拒绝生成**，返回原因 + 替代工艺，不产生 report/.mold/drawings/3d |

替代工艺示例：金属→CNC/滚齿插齿磨齿/粉末冶金/锻造/压铸；钣金→冲压/折弯/激光；瓶桶→吹塑；管材→挤出；薄膜→吹膜/热成型；密封件→橡胶模压/LSR；装配体→拆件分别开模；微型件→微注塑/精密机加工/3D 打印；小批量→CNC/3D 打印/快速模。

产品类型参数 `productType`：auto/general/gear/shaft/sheet-metal/bottle/tube/film/seal/electronics/assembly；不确定传 auto。
工具返回的 `analysis.processFit` 与 `report.json.processFit` 记录判定、证据、注意项与替代工艺；规则数据在 `data/process-fit-rules.json`。

## 插件身份与命名边界

- 注塑模插件：`planb-injection-mold` / 显示名「注塑模具工程」/ `.mold` / 工具前缀 `mold_*` / 输出 `mold/`。
- 五金模是另一个已实现插件：`planb-hardware-mold` / 显示名「五金模具工程」/ `.hmold` / 工具前缀 `hardware_*` / 输出 `hardware-mold/`，
  首个工艺为冲压/钣金，不与注塑插件混用工具名、预览 kind 或输出目录；详见
  [五金模具插件](../../docs/插件开发/五金模具插件.md)。

## 能力边界（必须如实转述）

- 只覆盖**单色热塑性注塑模**；压铸、冲压、吹塑/吸塑、双色/包胶与叠模不在范围内。
- 分型/浇口/冷却/顶出是规则化启发式设计，**没有模流、填充/保压/翘曲、冷却时间、结构强度与寿命仿真**。
- `detail=machining` 只把几何做到加工级（开框/孔系/冷却钻孔/浇注切除/标准件实体/干涉间隙/HLR 图纸）。
  真实模流/翘曲/真实接触、电极、CAM 刀路、GD&T 分配属于 L3-B，未实现；mold_cae 只做研究级 CalculiX 热-弹性趋势与 openInjMoldSim/OpenFOAM case 骨架，不是 Moldflow/Moldex3D 签核；
  不能声称“可直接开模”。
- 2D 公差带是按精度等级的参考文本，不是经审签的正式模具图；3D 不含螺纹、公差配合与热处理变形。
- 干涉检查是**设计意图分类**（contact/guided/fastener/cooling/slide/product/clear）加容差判定，
  不是严格碰撞仿真；无法自动判定的 pair 进 needsReview 需人工复核；不做运动学、装配顺序与热态间隙。
- 收缩补偿是统一 scaleFactor；齿轮/玻纤取向/异形件需非均匀收缩专项。拔模只对平面侧壁自动应用，
  圆柱/曲面/齿形会排除并回退，需模具厂补。
- 滑块/斜顶几何与部件已生成，但自动倒扣识别只覆盖侧向孔等有限特征，复杂抽芯可能不触发，需人工确认。
- 报价是规则估算：区间/置信度/驱动/假设可解释，但未经历史报价统计校准，不是厂商报价单。
- DWG 依赖 ODA File Converter；PDF 矢量化是启发式路径；STL 无法可靠识别孔与倒扣。
- 未检测到 Python 时：方案/BOM/工艺/报价/示意图纸/.mold 仍生成，加工级 3D/HLR 图纸会回退或跳过并警告。

## 目录

```text
plugins/planb/planb-injection-mold/
  plugin.json / package.json / README.md
  host/            编排、分析、设计、目录、工艺、报价、报告、2D 示意图、加工级装配/加工图编排、
                   python/（mold_analyze.py、mold_machining.py、mold_assembly.py、
                   mold_drawings_l3.py、mold_drawings_pdf.py）
  client/          预览工作台（JSX 源码 + 构建产物 index.js）
  data/            模架、标准件、材料、费率、工艺规则、CAE 材料 JSON
  benchmark/verify 21 项示意级回归 + verify-injection-mold-l3.mjs 加工级验收
                   + verify-injection-mold-gate.mjs 工艺闸门 + verify-injection-mold-p0.mjs P0 结构/图纸
                   + verify-injection-mold-p1.mjs P1 机构/运动/2D/UI
                   + verify-injection-mold-p2.mjs P2 CAE + ui-shots-l3.mjs 截图
  scripts/         客户端构建
```

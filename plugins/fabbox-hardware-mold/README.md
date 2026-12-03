# 五金模具工程（fabbox-hardware-mold）

从板件图纸生成冷冲压五金模具方案：板件分析 → 冲压工艺可行性判定 → 模具类型/模架/排样/冲裁间隙/
冲裁与折弯力/压力机校核 → 凸模凹模与模板结构 → 标准件 BOM → 制造工艺与交期 → 参数化报价 →
2D 模具图纸 → 3D 模具装配 → `.hmold` 交互方案。

插件不注册左侧菜单，只通过对话工具与 `.hmold` 交付物进入：点击工作区里的 `.hmold` 文件，
右侧预览坞打开「五金模具方案」工作台（概览 / 3D / 2D 图纸 / BOM / 工艺 / 报价 / 风险）。

工艺范围只覆盖**冷冲压模**：冲裁、冲孔、折弯（单工序模 / 复合模 / 连续模）。
深拉深、成形、翻边、精冲、热冲压、压铸与锻造模不在本插件范围内。

输入可以是单视图平板件，也可以是**多视图折弯钣金件**（主视 / 上视 / 左视，C/L/U/Z 截面）：
插件复用 fabbox-cadquery 的 `sheetmetal_core` 做 DWG/DXF 容错转换、视图聚类与轴测图剔除，
按中面规则化展开成平板毛坯，并把**全部内轮廓**（圆孔 / 矩形 / 长槽 / 圆角矩形 / 异形）识别为开口，
用于冲头拆分、BOM、工艺、图纸与加工级装配。

几何精细度由 `detail` 控制（插件设置 `detailLevel` 默认 schematic）：

- `schematic`（默认，快速示意）：参数化示意图纸（SVG）+ 纯 JS 盒体/圆柱示意装配与预览网格，
  约 10–30 秒，适合方案讨论与反复迭代；Python 可用时仍导出示意级 STEP/STL。
- `machining`（加工级）：板件真实开孔/开框、冲头与凹模镶块实体、导向件/弹簧/紧固件实体、
  XCAF 命名着色装配 STEP + 逐件 STEP、加工计划、HLR 加工图（DXF 含 DIMENSION 实体）、
  干涉/间隙报告；较慢，需要 Python 几何环境。

## 能力

- **板件分析**：STEP/STP/IGES 薄板件取包围盒、体积、表面积、孔、板厚与展开近似（写警告）；
  STL 只取网格几何（孔/板厚不可靠，闸门给 conditional）；DXF/DWG/PDF 取主视图闭合外轮廓、
  圆孔、比例标定与板厚文字。
- **多视图钣金识别与展开**：DWG/DXF 经 `sheetmetal_core` 容错转换与视图聚类（自适应间距、剔除图框/
  标题栏/文字描边、识别并排除轴测图），按主视/上视/左视角色识别折弯截面（C/L/U/Z）、腹板与上下翼缘、
  板厚与折弯半径，按**中面规则化展开**出平板毛坯（`flatPattern`：长度 × 展开宽度 × 板厚、腹板/翼缘宽度、
  折弯数、来源与说明）；平板件为 `flat-view`。
- **全部开口识别**：把主视图全部闭合内轮廓识别为 `openings`（圆孔 / 矩形 / 长槽 / 圆角矩形 / 异形多边形），
  带形状、尺寸、面积、周长、中心、区域（web / flange-bottom / flange-top）与轮廓点；腹板孔与矩形/长槽/
  异形开口直接可用，翼缘孔按法兰带中心映射到展开毛坯。输出 `openings`、`openingPerimeterMm`、
  `flatPattern`、展开轮廓、面积/周长、重量、DFM 风险与 `processFit`。2D 图纸没有板厚时按材料默认板厚
  （默认 1.5 mm）假设并在报告与 warnings 标注。
- **工艺可行性闸门**：生成方案前先判定 suitable / conditional / not-recommended；非金属、铸锻件/块料、
  多实体装配、深拉深、微型件、超大件、板厚超限与订单过低直接拒绝并给替代工艺，不写任何方案文件。
- **模具设计**：以展开毛坯（`blankLengthMm` × `blankWidthMm`）为落料轮廓，按 `openings` 生成冲孔/冲开口冲头：
  圆孔按孔径分组为冲孔凸模，异形开口按「形状 + 宽 × 高 + 面积」分组为 **profile 冲头**（kind=`profile`，
  矩形/长槽/圆角矩形/多边形），开口多时拆分冲孔工位（圆孔与异形分站），避免单工位冲头过密与废料干涉；
  模具类型自动推荐（单工序 / 复合 / 连续）；国标 GB/T 2851 系列模架选型（5 系列 × 12 档）；
  冲裁单边间隙 = 板厚 × 材料间隙系数；冲裁力/卸料力/折弯力与安全系数；标准压力机吨位档
  （25–400 T）与装模高度/台面校核；连续模单排/双排排样（条宽取标准卷宽最近档、步距、搭边、
  材料利用率、每千件条料重量）；模板结构（上模座/凸模固定板/垫板/卸料板/凹模板/下模座，
  连续模加导料板与侧刃挡块）；凸模/凹模材料与热处理。
- **标准件 BOM**：自制板件 + 冲头（含圆孔凸模与 profile 异形冲头）+ 外购标准件三类都带数量、单价与金额；
  合计与报价模块同口径，不重复计价；profile 冲头按轮廓周长与面积计价并在 BOM 单列。
- **制造工艺**：设计 → 备料 → 粗加工 → 热处理 → 磨/线割 → 电火花（按需）→ 装配 → 总装 →
  T1 试模 → 修模 → 检验验收；工时随展开面积、开口数（profile 冲头按更高权重计入）、工位数、精度、材料
  与试模轮次确定性缩放，交期由工时与并行系数推导（不少于 5 个工作日）。
- **报价**：设计/材料/标准件/加工/热处理/试模/管理费与风险金/利润/税，分组占比、单件摊销、
  订单量/精度/交期/模具类型敏感性、估算区间与置信度、成本驱动、付款与交期条款、供应商询价包
  （RFQ Markdown）；报价单号取输入哈希，同输入可复现。
- **2D 图纸**：示意图纸为纯 JS SVG（总装、排样、凸模固定板/凹模板、零件明细与技术要求四类）；
  加工级由 Python HLR 真实投影输出 DXF（含 DIMENSION 实体）、SVG，并可转 PDF/PNG。
  图纸绘制**全部开口**：圆孔画圆，矩形/长槽/圆角矩形/异形画闭合轮廓并引出标注；加工级凹模镶块顶面
  绘制落料口与异形让位轮廓。图幅：01 总装 A1、02 排样 A3、03 凸模固定板/凹模板 A2、04 零件明细与技术要求 A2。
- **3D 装配**：下模座底面 Z=0、+Z 向上；schematic 为盒体/圆柱示意图，machining 为加工级实体
  （模板开框/孔系、冲头/凹模、导向/弹簧/紧固件、板件与条料）；板件、凹模镶块与卸料件按**全部 openings**
  真实开孔，异形开口生成 profile 冲头与镶块让位实体。输出装配 STEP/STL、逐件 STEP、零件清单、
  加工计划、预览网格、等轴测 SVG 与装配/干涉报告（非预期干涉与待确认配对分开记录）。
- **交互方案**：`.hmold`（schema `fabbox-hardware-mold/scene/v1`）内联量化网格与图纸 SVG，
  3D 分解/显隐/线框/半透明，2D 缩放平移与图纸切换，BOM 分组过滤（异形冲头单独标记）、工艺阶段分组、
  报价占比/敏感性/区间、风险分级；概览显示展开毛坯与开口统计（圆孔/异形）、BOM 标记 profile 冲头；
  跟随宿主明暗主题与窄面板重排；宿主预览上限 2 MB，生成端按三角预算自动裁剪并写 warnings。

## 设计口径

- **展开毛坯与开口**：落料轮廓取展开毛坯（`flatPattern.lengthMm × widthMm`，来源 `sheetmetal-core` 或图纸
  外轮廓）；平板件 `flat-view`，弯曲件 `bent-flat-pattern`（中面规则化展开）。`openings` 是全部内轮廓：
  圆孔按孔径分组、矩形/长槽/圆角矩形/异形按形状分组，均带面积/周长/轮廓点；孔数 ≥1 是 suitable 的条件，
  空开口按纯落料件评估。
- **冲头与工位**：圆孔生成冲孔凸模；异形开口生成 profile 冲头（kind=`profile`），同形状 + 尺寸 + 面积合并为
  一套；复合/连续模开口多时拆分冲孔工位（圆孔与异形分开），连续模工位数由展开长度/步距与折弯站推导。
- **模具类型**：`dieType=auto` 按订单量、折弯与孔特征推荐单工序模 / 复合模（落料+冲孔）/ 连续模；
  连续模给出工位数与排样，复合/单工序模 `strip.mode='none'`。
- **模架**：按展开件外形 + 单边余量（默认 80 mm，复合 90 mm、连续 100 mm，复杂件更大）从
  GB/T 2851 后侧/对角/中间/四导柱/窄形系列中选最小标准档；超出标准范围返回最大档并写"需非标定制"警告；
  校核闭合高度与压力机装模高度，不匹配时选大一级压机并写警告。
- **间隙**：冲裁单边间隙 = 板厚 × 材料间隙系数（碳钢 6–9%、镀锌 7–10%、不锈钢 10–12%、铝 5–7%、铜 6–8%）；
  折弯间隙 = 板厚 × 1.05–1.1。
- **力与压力机**：冲裁力 = 冲裁周长 × 板厚 × 抗剪强度 / 1000（kN）；卸料力 ≈ 冲裁力 × 0.05–0.08；
  折弯力按 V 形自由折弯经验公式；总力 × 1.3 安全系数后从 25–400 T 标准系列选压力机并校核台面/装模高度。
- **排样**：连续模必须有单排/双排排样（条宽、步距、搭边/边距、材料利用率、每千件条料重量），
  条宽取标准卷宽最近档；搭边 ≈ 1.2–1.5t、边距 ≈ 1.5–2t。
- **板件结构**：上模座、凸模固定板、垫板、卸料板、凹模板、下模座（连续模加导料板/侧刃挡块）；
  非工作板 45#/Q235，工作件 Cr12MoV/SKD11/DC53（淬火 58–62 HRC），按用途/订单/精度查 `stamp-rules.dieSteelSelection`。
- **BOM**：`plates` + `punches` + `standardParts` 三类都带数量、单价、金额，合计等于 `design.bomTotalCny`，
  报价模块读取同一对象、不重复计价。
- **工艺与交期**：设计 → 备料 → 粗加工 → 热处理 → 磨/线割 → 电火花（按需）→ 装配 → 总装 → T1 试模 →
  修模 → 检验验收，工序模板 14 道、按需跳过电火花等（典型 13 道），8 个里程碑；
  交期 = 总工时 / 8 / 并行系数，且不少于 5 个工作日。
- **报价**：设计/材料/标准件/加工/热处理/试模/管理费与风险金/利润/税，分组之和等于含税总价；
  敏感性覆盖订单量、精度、交期与模具类型；另给估算区间、置信度、成本驱动、假设与供应商询价包。
  报价单号取输入哈希，同一输入可复现。

## .hmold 预览

- 场景 schema `fabbox-hardware-mold/scene/v1`，kind `hmold`，provider `hardware-mold-preview`；
  页签：概览 / 3D / 2D 图纸 / BOM / 工艺 / 报价 / 风险；只读 `document.content`，不发 HTTP。
- 3D 网格为量化格式（int16 小端三连 × scale + base64；索引 uint16/uint32），支持分解/显隐/线框/半透明；
  2D 为内联 SVG，可缩放平移与切换图纸；BOM/工艺/报价/风险分别做分组、合计、占比与分级。
- 产品区展示展开毛坯（长度 × 展开宽度 × 板厚，模式/来源/腹板/翼缘/折弯数）、开口统计（圆孔/异形、按形状）、
  开口周长；客户端 `decode.js` 解码 `product.openings`、`product.flatPattern` 与 `openingStats`，缺省时从
  design.part 的展开字段推定并标注。
- 宿主预览上限 2 MB；生成端按"小件 → 图纸 → strip 网格 → 工艺明细"裁剪并写 warnings，
  完整数据仍保留在 STEP/DXF/CSV 中。

## 安装与依赖

1. 仓库内开发：`pnpm run plugins:sync` 后重启 Fabbox（或 `pnpm run restart:packaged`），
   插件卡片「五金模具工程」默认启用。
2. 宿主侧 Python（板件分析、加工级装配、HLR 加工图）：
   - 必需：`cadquery`、`OCP`、`ezdxf`、`numpy`；
   - PDF 输入：PyMuPDF；DXF → PDF/PNG：`matplotlib`；
   - 在插件设置里填 Python 绝对路径，或留空自动探测 `python3` / Anaconda；
   - DXF/DWG/PDF 图纸解析与 STEP 读入/修复复用 `fabbox-cadquery` 插件的
     `host/drawing` 与 `host/step` Python 模块，两个插件需同时启用。
3. DWG 输入需要 ODA File Converter（headless 转换）；没有时请先导出 DXF。
4. 客户端依赖 `three`（构建期内联，运行时不装 npm 包）。

插件设置：Python 解释器、单次几何超时（默认 600 秒）、默认几何精细度（schematic / machining）、
输出目录（默认 `hardware-mold`）、默认地区费率、默认板材（SECC）。

## 工具

| 工具 | 用途 |
| --- | --- |
| `hardware_reference` | 能力、输入格式、选项、产物、数据口径、工作流、能力边界与工艺可行性闸门 |
| `hardware_input_analyze` | 板件图纸解析 + 冲压 DFM 预检 + processFit，写 `input/analysis.json` 与 `input-report.md` |
| `hardware_standard_parts` | 模架/导向件/冲头凹模/弹簧/螺钉销钉/模具钢/板材目录查询 |
| `hardware_scheme_generate` | 一次生成：设计、排样、力与压力机、BOM、工艺、报价、2D 图纸、3D 装配与 `.hmold` |
| `hardware_3d_build` | 由已有 `.hmold`/report.json 重建 3D 装配（可覆盖 detail） |
| `hardware_2d_drawings` | 由已有方案重建 2D 图纸（加工级 HLR 图或示意图纸） |
| `hardware_quote` | 按数量/地区/精度/加工模式/试模轮次重算报价，不改设计 |

主要选项（默认值）：`material: 'SECC'`、`thicknessMm: 0`（沿用分析）、`quantity: 20000`、
`dieType: 'auto'`、`stripMode: 'auto'`、`precision: 'standard'`、`region: 'shenzhen'`、
`machining: 'standard'`、`tryoutRuns: 2`、`toleranceGrade: 'normal'`、`dieLife: 'standard'`、
`pressTonnageT: 0`（自动）、`productType: 'auto'`、`detail: 'schematic'`、
`build2d/build3d/buildPdf: true`。枚举：dieType `auto|single|compound|progressive`、
stripMode `auto|none|single-row|double-row`、precision `standard|precision|high`、
machining `standard|fast`、toleranceGrade `normal|fine`、dieLife `standard|long`、
productType `auto|flat|bracket|enclosure|contact|spring|shaft|deep-draw|machined|plastic|assembly`。

## 产物

所有产物写入当前会话工作区的 `hardware-mold/<name>/`：

```text
hardware-mold/<name>/
  <name>.hmold                 交互方案（右侧预览，≤2 MB）
  report.json                  全量结构化报告
  scheme.md / report.html      方案说明书与自包含报告
  process.md/.csv quote.md/.csv
  bom.csv / standard-parts.csv / rfq.md
  input/                       analysis.json、input-report.md、product-mesh.json、product.step（Python 可用时）
  drawings/                    01-die-assembly、02-strip-layout、03-punch-die-plate、04-parts-detail
                               （DXF/SVG，Python 可用时另出 PDF/PNG）+ report.json
  3d/                          die-assembly.step（machining 为 XCAF 命名/着色）、.stl、
                               parts/<id>.step、parts-manifest.json、machining-plan.json、
                               assembly-report.json（加工特征 + 干涉/间隙）、
                               preview-meshes.json、isometric.svg
```

## 验证

```bash
pnpm run verify:hardware-mold:gate    # 工艺可行性闸门：三档判定、拒绝不产生产物、规则文本
pnpm run verify:hardware-mold         # 示意级回归：分析/设计/BOM/工艺/报价/2D/3D/.hmold/客户端
pnpm run verify:hardware-mold:l3      # 加工级验收：加工计划、装配/逐件 STEP、HLR 图纸 DIMENSION、干涉检查
# 预览截图（Electron，写 /tmp）：
node plugins/fabbox/fabbox-hardware-mold/benchmark/verify/ui-shots.mjs --scene <path/to/*.hmold>
```

三个 verify 脚本位于 `benchmark/verify/`，夹具由 `benchmark/fixtures/make-fixtures.py` 生成（11 个夹具，含
`multi-opening.dxf`：180×95、4×Φ8 圆孔 + 2 矩形 + 2 长槽共 8 个开口；内容物写 /tmp，不写仓库）；
缺少 Python 几何依赖时退出码 2 并明确 SKIP，不伪造通过。

2026-11-29 本机实测（EXIT 0）：工艺闸门 32 通过 / 0 失败（15 条判定用例）、示意级 30 通过 / 0 失败、
加工级 19 通过 / 0 失败（方案约 18.6 s、装配约 8.3 s、HLR 出图约 4.6 s、重复重建约 10.5 s，随机器负载波动）。
示意级覆盖多开口识别（8 开口 = 4 圆 + 2 矩形 + 2 长槽）、`flat-view` 展开毛坯、profile 冲头分组、
旧 4 圆平板不回归、`.hmold` 客户端解码；加工级覆盖多开口装配/profile 冲头、非预期干涉 0 / 待确认 0、
HLR 图纸含全部开口与 DIMENSION。断言条数与耗时会随脚本演进而变，以脚本输出为准。

## 工艺可行性闸门（生成前判定，不建议的产品不生成）

命中硬性限制时 `hardware_scheme_generate` 返回 `ok:false`，不写 report/.hmold/drawings/3d，
并给原因与替代工艺；有条件的产品继续生成，但把注意项转成风险并标注"不可直接开模"。

| 判定 | 条件 | 行为 |
| --- | --- | --- |
| suitable | 金属板材且在目录内；板厚 0.2–4 mm；展开最大边 ≤1000 mm；单实体；订单 ≥2000 件；孔数 ≥1；最小孔径 ≥板厚；孔边距 ≥1.2×板厚；折弯数 ≤3；产品类型为平板/折弯件 | 正常生成 |
| conditional | 材料未指定/不在目录；板厚 4–6 mm 或 0.1–0.2 mm；订单 500–2000；精度 high；孔边距 1.0–1.2t；折弯半径 <1t；不锈钢/高强钢；连续模折弯站 >3；2D 厚度假设或成形件轮廓近似展开；STL 网格输入；无孔；微小孔径 | 继续生成 + 显著风险 + 报告"工艺可行性"章节 |
| not-recommended | 非金属（塑料/橡胶/木/玻璃/陶瓷/复合材料）；铸锻件/块料/机加工块；多实体装配；板厚 >6 mm 或 <0.1 mm；微型件（最大边 <5 mm）；超大件（>1500 mm）；深拉深/复杂成形；订单 <500 件 | **拒绝生成**，返回替代工艺；不产生任何方案文件 |

产品类型 `productType`：auto/flat/bracket/enclosure/contact/spring/shaft/deep-draw/machined/plastic/assembly。
规则数据在 `data/process-fit-rules.json`，模块 `host/process-fit.js`；判定证据（包围盒/板厚/展开面积/孔数/
开口数（圆孔/异形）、孔边距/异形开口最小宽度与边距、展开模式与是否中面展开、折弯/订单/精度/实体数）
写入 `analysis.processFit`、`report.json.processFit` 与方案报告；弯曲件中面展开、异形开口过窄/边距过小给
conditional 注意项，窄小到无法稳定冲压时可升为硬性拒绝。

## 数据口径

- 板材 14 种（SPCC/SECC/SGCC/SUS304/SUS430/AL5052/AL6061/C2680/C1100/Q235/65Mn 及 DC01/SUS301/AL1060）：
  密度、抗拉/屈服/抗剪强度、延伸率、最小折弯半径系数、回弹角、冲裁间隙系数、参考价。
- 模具钢 10 种（Q235/45#/65Mn/CrWMn/9SiCr/Cr12/Cr12MoV/SKD11/DC53/SKH-9）：硬度、热处理、耐磨/韧性/加工性、参考价。
- 标准模架：GB/T 2851.1/.2/.3/.4/.5 五个系列 × 12 档，含上下模座厚、导柱直径/数量、重量与参考价。
- 标准件 12 类（导柱/导套/模具弹簧/氮气弹簧/落料凸模/冲孔凸模/凹模镶块/内六角螺钉/圆柱销/卸料螺钉/
  定位销/侧导板），共 63 条目录；另提供模架/板材/模具钢三个目录虚拟类别。
- 费率 8 个地区（深圳/东莞/苏州/宁波/青岛/成都/重庆/其他），含设计/CAM/CNC/铣/磨/线割/EDM/钻/车/钳工/
  试模/检验/抛光工时费率与热处理 ¥/kg、管理/风险/利润/税与报价区间规则。
- 全部数据根级带 disclaimer：尺寸、价格、工时与交期为参考估算，不构成报价或交期承诺。

## 能力边界（必须如实转述）

- 只覆盖**冷冲压模**（冲裁/冲孔/折弯）；深拉深、成形、翻边、精冲、热冲压、压铸与锻造模不在范围内。
- 排样、间隙、冲裁/卸料/折弯力、模架与模板结构是**规则化工程估算**：没有冲压仿真（材料流动、回弹补偿、
  成形极限、模具应力/疲劳），没有真实试模数据、CAM 刀路与 GD&T 公差分配。
- 折弯回弹只给经验补偿建议，不做回弹仿真；连续模排样是规则排样，不替代工艺工程师评审。
- **弯曲件展开是规则化中面展开**：按 C/L/U/Z 截面（90° 折弯假设）与腹板/翼缘面积比例推导展开宽度，
  没有 K 因子逐段还原、折弯补偿、回弹补偿与成形仿真；展开长度与翼缘位置必须由工艺工程师复核。
- **翼缘孔按法兰带中心映射**：翼缘孔只按法兰展开带中心映射到平板毛坯，上下翼缘展开长度不同时写警告；
  端部缺口、折弯让位与孔口凸缘未逐段还原。
- **矩形外轮廓近似**：识别不到闭合展开轮廓或钣金展开失败时，落料/模架/报价按矩形毛坯近似估算，
  不能当作可下料的展开图。
- **异形冲头按形状分组**：同形状 + 尺寸 + 面积的开口合并为一套 profile 冲头，冲头刃口强度、让位与
  防跳屑只做规则化估算，逐开口的冲头结构与废料排出需工艺评审。
- 2D 图纸（含加工级 DIMENSION）是参数化示意/加工参考图，不是经审签的正式模具图，不能直接下发加工。
- 3D 装配是几何示意或加工级几何，不含螺纹、公差配合、热处理变形与真实装配顺序；布尔失败会降级盒体示意并警告。
- 加工级 3D 按主模板叠装建模（典型 6 块：上下模座/凹模板/卸料板/固定板/垫板）；设计中的导料板、
  侧刃挡块等附加板不进入装配模型，只产生闭合高度/板厚映射 warning，不影响干涉统计口径。
- 干涉检查是相邻零件最小距离 + 公共体积筛查，容差按装配关系与孔径推导（接触/导向/紧固/间隙），
  不是公差分析与接触非线性分析；真实重叠或超差仍会列为非预期干涉。
- 报价是参数化估算，不是厂商报价单；实际价格随地区、供应商、精度与交期波动。
- DWG 优先经 ODA File Converter 转换，钣金识别链路也带容错转换与回退；转换失败时明确报错。
  PDF 矢量化是启发式路径；STL 无法可靠识别孔与板厚。
- 未检测到 Python 时：方案/BOM/工艺/报价/示意图纸/.hmold 仍生成，加工级 3D/HLR 图纸回退或跳过并警告。

## 目录

```text
plugins/fabbox/fabbox-hardware-mold/
  plugin.json / package.json / README.md
  host/             index.js、tool-definitions.js、python.js；
                    analyze/catalog/process-fit（输入与数据层）、
                    scheme/process/cost/report（设计/工艺/报价/报告）、
                    preview/meshes（预览）、drawing/exporters/manufacturing-drawings（2D/3D 编排）、
                    python/（hmold_analyze.py、hmold_sheetmetal.py、hmold_assembly.py、
                    hmold_drawings.py、hmold_drawings_pdf.py）
  client/           client.jsx / preview.jsx / viewer3d.jsx / drawing2d.jsx / tables.jsx / decode.js / styles.js
  data/             materials / die-bases / standard-parts / stamp-rules / processes / rates / process-fit-rules
  benchmark/        fixtures/make-fixtures.py + verify/（gate、示意级、加工级验证与 ui-shots.mjs）
  scripts/          build-client.mjs（client/index.js 构建）
```
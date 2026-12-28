# 五金模具工程（planb-hardware-mold）

## 0.3.1 的实体成形、工作面回读与复杂结构校核

冲裁按七块主模板叠装，包含下垫板、卸料限位螺钉和导套沉孔。按装模方向核对标准或非标模架、闭高、压力中心偏载、导向和卸料行程。800 × 600 mm 板件回归使用 1000 × 800 mm 四导柱模架。拉深按中截面轮廓偏置构造凸凹模，区分凹模入口圆角、直壁、工作深度和凸模全长，检查压边和顶件底隙。拉深几何与工序图仍为工程参考。

打开新版 `.hmold` 的「3D → 开合预览」，拖动上模开距。上模、卸料板或压边圈按分组与随动行程移动。零件标识、边界或运动数据缺失时不启用相应预览。仅预览轴向开合，板料变形、顶件驱动、回弹及连续送料时序须另行验证。

每套模具只刻一处「iUniva模具设计」，字高 4 mm，刻深 0.15 mm。优先选上模座，其次选下模座，必要时检查其他自制模板的外露侧面。避开孔槽、邻件、工作面和标准件。所有位置都不满足空间或余厚要求时，保留原面并提示复核。刻字随实体导出至 STEP 和 STL。轻量网格和投影可省略笔画，按刻字位置表与实体复核装夹、工艺性及表面处理。

机台参数 `machineLimits` 只填同一台设备的可用净值。按实际装模方向填写 `widthMm`、`lengthMm`、`minHeightMm`、`maxHeightMm`、`tonnageT`、`strokeMm`。未知值留空，缺项标为待核对。部件审图条目按工况筛选，列出参考标准和核对资料，标准版本以合同为准，仍需供应商数据和工程签审。

## 功能范围

从板件图纸生成冷冲压五金模具方案：板件分析 → 冲压工艺可行性判定 → 模具类型/模架/排样/冲裁间隙/
冲裁与折弯力/压力机校核 → 凸模凹模与模板结构 → 标准件 BOM → 制造工艺与交期 → 参数化报价 →
2D 模具图纸 → 3D 模具装配 → `.hmold` 交互方案。

插件不注册左侧菜单，只通过对话工具与 `.hmold` 交付物进入：点击工作区里的 `.hmold` 文件，
右侧预览坞打开「五金模具方案」工作台（概览 / 3D / 2D 图纸 / BOM / 工艺 / 报价 / 风险）。

工艺范围以**冷冲压模**为主：冲裁、冲孔、折弯（单工序模 / 复合模 / 连续模）。
本轮 P0–P3 另实现**成形件（深拉深）假设链路**：三维 STEP 装配按名称选“下盖/下壳”外壳、按 2V/A 取有效料厚、
按面积/中性层估算毛坯、给出拉深模（落料+拉深+修边/冲孔）结构、拉深力/压边力/拉深比解析校核，
并可选 CalculiX 生成/实跑成形 deck。该链路建立在“热仿真/装配简化实体按成形件处理”的假设上，
不替代专业板料成形 FEA、回弹补偿、真实接触与试模；翻边、精冲、热冲压、压铸与锻造模仍不在范围内。

输入可以是单视图平板件，也可以是**多视图折弯钣金件**（主视 / 上视 / 左视，C/L/U/Z 截面）：
插件复用 planb-cadquery 的 `sheetmetal_core` 做 DWG/DXF 容错转换、视图聚类与轴测图剔除，
按中面规则化展开成平板毛坯，并把**全部内轮廓**（圆孔 / 矩形 / 长槽 / 圆角矩形 / 异形）识别为开口，
用于冲头拆分、BOM、工艺、图纸与加工级装配。

几何精细度由 `detail` 控制，插件设置 `detailLevel` 默认 `machining`。已有显式设置继续生效。

- `schematic`（快速示意）：参数化示意图纸（SVG）+ 纯 JS 盒体/圆柱示意装配与预览网格，
  约 10–30 秒，适合方案讨论与反复迭代；Python 可用时仍导出示意级 STEP/STL。
- `machining`（加工级）：板件真实开孔/开框、冲头与凹模镶块实体、导向件/弹簧/紧固件实体、
  XCAF 命名着色装配 STEP + 逐件 STEP、加工计划、HLR 加工图（DXF 含 DIMENSION 实体）、
  干涉/间隙报告；较慢，需要 Python 几何环境。

加工级冲裁方案以单工位对置复合结构为参考。落料刃口按凹模外形定尺寸，冲孔按下模凸模定尺寸，配对轮廓作单边等距偏置。图纸从逐件 STEP 生成断面、俯视、轴测和冲头详图。连续模分站、折弯工位、固定、卸料与排废需另行设计。深拉深仍按独立参考链路处理。参见[制图与实体质量校核](../../../docs/CAD/制图与实体质量校核.md)。

平板从 DXF 声明单位换算到毫米。按模型坐标核对偏心孔、窗口与所有内环，`drawing.stepVerification` 给出开口数、净面积和体积。加工级重绘在整套图纸校验完成后写入，三维重建后旧图标为 `stale`。标准冲裁样件含 38 个零件、4 张图和 29 个可重算尺寸，多开口样件另验 4 个异形冲头。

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
  材料利用率、每千件条料重量）；模板结构（上模座/凸模固定板/上下垫板/卸料板/凹模板/下模座，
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
- **交互方案**：`.hmold`（schema `planb-hardware-mold/scene/v1`）内联量化网格与图纸 SVG，
  3D 分解/显隐/线框/半透明，新增**角色配色**（模板/凸模/凹模/压边/顶件/导向/弹簧/紧固/产品分别配色）、
  **X/Y/Z 剖切**、**型腔视图**与**装配校验**徽标；
  3D 页保留原有 Viewer3D 的全部功能；模型数据通过宿主 CAD 网格接口从 `3d/模具装配.step` 读取完整装配网格，替换原来的量化裁剪预览网格（不再只显示 30 件）；
  3D 页默认结构透视：模板/板件低透明度，凸模/凹模/导向/弹簧/紧固件/产品高饱和角色色并带边线，内部结构可见；
  双栏布局：左侧为模型画布与分解、X/Y/Z 剖切、型腔、线框、透明、定位产品、重置控件，右侧为完整零件列表（显隐/隔离）；不跳转、不切换视图；
  2D 缩放平移与图纸切换，BOM 分组过滤（异形冲头单独标记）、工艺阶段分组、
  报价占比/敏感性/区间、风险分级；概览显示展开毛坯与开口统计（圆孔/异形）、BOM 标记 profile 冲头；
  跟随宿主明暗主题与窄面板重排；宿主预览上限 2 MB，生成端按三角预算自动裁剪并写 warnings。

## 成形件（深拉深）链路（P0–P3）

当输入是**三维 STEP 装配/成形件**（例如热仿真简化实体）时，`hardware_input_analyze` 走成形分析器
（`analyzer=step-forming`），`hardware_scheme_generate` 自动选择拉深模结构，`hardware_simulation` 做 P3 仿真桥接。

- **P0 目标组件与有效料厚**
  - 装配体按 `componentName`（如“下盖”）或名称包含“下壳/下盖/lower/bottom”选组件；组件为 compound 时
    选面域/包围盒最大的外壳实体，其余内部实体记入 `ignoredSolids` 并写 warning；
  - 真实目标件实测：`底壳电池.stp` 选“下盖”外壳（3 实体，选最大面域，忽略 2 个内部实体）；
    外壳 bbox 34.9×42.3×6.05 mm、体积 3117.8 mm³、表面积 3809.8 mm²、拉深深度 4.413 mm；
    有效料厚 **1.6367 mm** 由体积/双表面积（2V/A）推导；壁厚射线采样 1–3.83 mm（中位 2.96 mm，
    min/max 差 >0.35 mm 判非均匀），按 `thicknessSource=3d` 使用、非均匀只作风险；
  - 毛坯 **49×40.43 mm**、面积 1981.08 mm²、等效圆 Φ50.22 mm，方法 `surface-area/neutral-layer`、
    置信度 low、修边余量 4 mm；外壳未识别到整圆通孔时冲孔工位预留、不生成冲孔凸模并写 warning；
  - 旧平板/折弯板件路径不受影响：无法判定 deep-draw 时仍由原冷冲压链路处理。
- **P0 标准件库与真实成形模结构**：见下节「GB/T 标准件库与参数表」。成形装配（detail=machining）
  圆角壳回归为 38 件、114 对检查，复核凸模和凹模直壁的单边间隙、入口圆角、顶件底隙与压边圈开口。逐件 STEP 和成形计划随装配生成。
- **P1 成形模 2D 图（参考图）**：4 张固定图幅 **A1/A3/A2/A2**：01 成形模总装图、02 成形工序与排样图、
  03 工作零件图（拉深凸模/凹模/压边圈）、04 零件明细与技术条件；GB/T 14689 图幅、GB/T 14691 字体、
  标题栏/明细栏/剖视/件号气泡/孔表、未注公差 GB/T 1804，真实 HLR 投影 + DIMENSION。
  成形参考图历史实测 DIMENSION 14/4/5/4，共 **27 个**，实体 1475，ATTRIB 112，DXF（R2010、$INSUNITS=4）可读。
  该组图为**成形骨架参考图**，不是目标件实际工作零件图、不能直接下发加工。
- **P2 拉深工艺解析校核**：拉深比 **1.267**（毛坯/冲头等效圆 50.22/39.64 mm）< 极限首次拉深比 1.9 →
  1 次拉深；拉深力取圆筒公式与冲头周长公式较大值 **39.78 kN**（圆筒式 24.85 kN）、
  压边力 **1.10 kN**（比压 1.469 MPa × 压边面积 746.8 mm²）；落料/修边冲裁力 38.06 kN、
  卸料 4.67 kN、总力 83.61 kN（两工位保守叠加），×1.3 得 11.08 T，压力机按台面/闭合高度
  206.05 mm 取 **40 T J23-40**；另给拉深凹模圆角 R6.55、凸模圆角 R4.91、单边拉深间隙 1.719 mm（1.05t）、
  K 因子（DIN 6935 查表 + 材料类别修正）、起皱/拉裂/回弹经验风险。
- **P3 CalculiX 仿真桥接**：`hardware_simulation` 生成壳单元板料 + 位移驱动凸模 + 材料/边界的 CalculiX
  deck、`run-ccx.sh` 与 README，探测本机 `ccx` / openInjMoldSim / OpenFOAM；`run=false` 只导出，
  `run=true` 实际求解并解析 FRD/DAT。实测 CalculiX **2.23** 实跑 `completed`（exit 0，约 0.5 s）：
  deck 99 节点/80 个 S4 单元、冲程 4.413 mm、20 增量、AL5052 弹性+简化双线性塑性；
  最大位移 **4.4805 mm**、von Mises **330 MPa**（摘要取 DAT 单元积分点值）、最大减薄 **11.312%**
  （DAT 应变口径为 9.471%）；FRD 壳节点应力 818.5 MPa 与 DAT 差异已写 note，单步 deck 无卸载步 →
  **不回弹结果**。无求解器时 `status=solver-missing` 并只导出 deck/脚本，**不伪造 FEA 数值**；
  P2 解析式校核作为兜底（拉深 39.79 kN / 压边 1.1 kN / 总力 43.27 kN / 25 T 档，仅成形工序口径）。

## GB/T 标准件库与参数表

- 数据：`data/standards/` 7 个 JSON（公开标准资料整理，采购前核对最新版本）：
  `gb-t-2851-die-bases.json`（5 系列 43 档模架）、`gb-t-2861-guide-components.json`
  （导柱 8 直径系列、导套 8 系列，含台阶固定段/法兰/油槽参数）、`gb-t-70-1-fasteners.json`
  （M3–M20 共 9 规格内六角圆柱头螺钉）、`gb-t-119-2-pins.json`（淬硬，Φ3–Φ25 共 10 规格圆柱销）、
  `gb-t-2089-springs.json`（15 种圆柱螺旋压缩弹簧）、`other-common-parts.json`（卸料螺钉/限位块/
  挡料块/导正销/斜楔顶升块）、`index.json`（索引、材料密度、采购提示）。
- 几何库：`host/python/hmold_standard_parts.py` 用 CadQuery/OCP 生成真实实体：台阶导柱（导向段+固定段+
  倒角+油槽）、法兰导套（外圆+法兰+内孔+内壁油槽）、内六角螺钉（头+杆+真实六角孔+倒角）、倒角圆柱销、
  螺旋压缩弹簧（等螺距螺旋线扫掠，控制面数）、卸料螺钉、限位块（沉头孔）、挡料块（挡料槽+安装孔）、
  导正销、斜楔顶升块。
- 接口：`guide_post / guide_bushing / socket_screw / dowel_pin / die_spring / stripper_bolt /
  limit_block / stock_guide / pilot_pin / lifter(spec)` 与统一入口 `build_standard_part(category, spec)`；
  返回 `{shape, partNumber, name, spec, material, standard, category, massG, volumeMm3, bboxMm,
  faceCount, valid}`；装配可用 `move_shape(shape,x,y,z,rotateZ)` 放置。
  spec 支持 dict、数字或 `Φ25×180` / `M8×40` / `DS-25-60-M` 字符串；CLI `--self-test` / `--input/--output` /
  `--list`，退出码 0/1/2。
- 自测（本机实测）：`python3 host/python/hmold_standard_parts.py --self-test --step-dir <tmp>` → EXIT 0，
  10 类零件全部有效单实体、bbox 与公称尺寸一致（0.01–0.6 mm）、质量合理、两次构建确定性、STEP 导出回读一致；
  数据表 11 项校验通过。样例：导柱 GP-25x180 785.22 g（32×32×180）、导套 GBU-25x100 562.12 g、
  M8×40 螺钉 23.24 g、Φ8×40 销 15.52 g、DS-25-60-M 弹簧 38.26 g（面数 3）、卸料螺钉 SB-M8x70 38.57 g、
  限位块 LB-40 150.26 g、挡料块 SG-100 422.67 g、导正销 PP-10 88.58 g、斜楔顶升块 LF-50 265.91 g。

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

- 场景 schema `planb-hardware-mold/scene/v1`，kind `hmold`，provider `hardware-mold-preview`；
  页签：概览 / 3D / 2D 图纸 / BOM / 工艺 / 报价 / 风险；只读 `document.content`，不发 HTTP。
- 3D 网格为量化格式（int16 小端三连 × scale + base64；索引 uint16/uint32），支持分解/显隐/线框/半透明；
  2D 为内联 SVG，可缩放平移与切换图纸；BOM/工艺/报价/风险分别做分组、合计、占比与分级。
- 产品区展示展开毛坯（长度 × 展开宽度 × 板厚，模式/来源/腹板/翼缘/折弯数）、开口统计（圆孔/异形、按形状）、
  开口周长；客户端 `decode.js` 解码 `product.openings`、`product.flatPattern` 与 `openingStats`，缺省时从
  design.part 的展开字段推定并标注。
- 宿主预览上限 2 MB；生成端按"小件 → 图纸 → strip 网格 → 工艺明细"裁剪并写 warnings，
  完整数据仍保留在 STEP/DXF/CSV 中。

## 安装与依赖

1. 仓库内开发：`pnpm run plugins:sync` 后重启 iuniva（或 `pnpm run restart:packaged`），
   插件卡片「五金模具工程」默认启用。
2. 宿主侧 Python（板件分析、加工级装配、HLR 加工图）：
   - 必需：`cadquery`、`OCP`、`ezdxf`、`numpy`；
   - PDF 输入：PyMuPDF；DXF → PDF/PNG：`matplotlib`；
   - 在插件设置里填 Python 绝对路径，或留空自动探测 `python3` / Anaconda；
   - DXF/DWG/PDF 图纸解析与 STEP 读入/修复复用 `planb-cadquery` 插件的
     `host/drawing` 与 `host/step` Python 模块，两个插件需同时启用。
3. DWG 输入需要 ODA File Converter（headless 转换）；没有时请先导出 DXF。
4. 成形模 P3 仿真可选：本机安装 CalculiX（`ccx`，实测 2.23）后 `hardware_simulation(run=true)` 才会实际求解；
   未安装时只导出 deck/run 脚本/README 并返回 `solver-missing`，不会伪造 FEA 结果。
5. 客户端依赖 `three`（构建期内联，运行时不装 npm 包）。

插件设置：Python 解释器、单次几何超时（默认 600 秒）、默认几何精细度（schematic / machining）、
输出目录（默认 `hardware-mold`）、默认地区费率、默认板材（SECC）。

## 工具

| 工具 | 用途 |
| --- | --- |
| `hardware_reference` | 能力、输入格式、选项、产物、数据口径、工作流、能力边界与工艺可行性闸门 |
| `hardware_input_analyze` | 板件图纸解析 + 冲压工艺预检，写内部 `input/analysis.json` 与交付文档 `input/板件分析报告.md` |
| `hardware_standard_parts` | 模架/导向件/冲头凹模/弹簧/螺钉销钉/模具钢/板材目录查询 |
| `hardware_scheme_generate` | 一次生成：设计、排样、力与压力机、BOM、工艺、报价、二维图纸、三维装配与 `五金模具方案.hmold`；成形件自动走拉深模结构 |
| `hardware_3d_build` | 由已有方案重建三维装配（可覆盖加工级/示意级；成形模输出成形装配与成形计划） |
| `hardware_2d_drawings` | 由已有方案重建二维图纸（加工级投影图或示意图纸；成形模输出 4 张成形参考图） |
| `hardware_quote` | 按数量/地区/精度/加工模式/试模轮次重算报价，不改设计 |
| `hardware_simulation` | 成形模仿真：准备位移驱动简化计算模型，可选实跑并给出最大位移/应力/减薄，输出中文 `成形仿真说明.md`；无求解器时只准备计算，不伪造仿真数值 |

主要选项（默认值）：`material: 'SECC'`、`thicknessMm: 0`（沿用分析）、`quantity: 20000`、
`dieType: 'auto'`、`stripMode: 'auto'`、`precision: 'standard'`、`region: 'shenzhen'`、
`machining: 'standard'`、`tryoutRuns: 2`、`toleranceGrade: 'normal'`、`dieLife: 'standard'`、
`pressTonnageT: 0`（自动）、`productType: 'auto'`、`detail: 'schematic'`、
`build2d/build3d/buildPdf: true`。枚举：dieType `auto|single|compound|progressive`、
stripMode `auto|none|single-row|double-row`、precision `standard|precision|high`、
machining `standard|fast`、toleranceGrade `normal|fine`、dieLife `standard|long`、
productType `auto|flat|bracket|enclosure|contact|spring|shaft|deep-draw|machined|plastic|assembly`。

## 产物

所有产物写入当前会话工作区的 `hardware-mold/<name>/`。面向用户的交付文件统一使用中文主文件名，内部工作文件不对外交付：

```text
hardware-mold/<name>/
  五金模具方案.hmold           交互方案（右侧预览，≤2 MB）
  方案说明书.md / 方案报告.html 方案说明书与自包含报告
  工艺说明.md / 工艺路线.csv    工艺说明与工艺路线
  报价单.md / 报价明细.csv      报价单与报价明细
  物料清单.csv / 标准件清单.csv 物料清单与标准件清单
  供应商询价包.md              供应商询价包
  input/                       板件分析报告.md（交付）；analysis.json、product-mesh.json、product.step 为内部文件
  drawings/                    板件路径：01-模具总装图 / 02-排样图 / 03-凸模固定板与凹模板 / 04-零件明细与技术要求；
                               成形路径：01-成形模总装图 / 02-成形工序与排样图 / 03-工作零件图 / 04-零件明细与技术条件
                               （DXF/SVG，计算环境可用时另出 PDF/PNG）
  3d/                          模具装配.step、模具装配.stl、等轴测图.svg、parts/<id>.step；
                               parts-manifest.json、machining-plan.json、forming-plan.json、
                               assembly-report.json、preview-meshes.json 为内部文件
  simulation/                  成形仿真说明.md（交付）；forming.inp、forming-tools.inp、run-ccx.sh、
                               forming.frd/.dat/.sta（实跑时）、simulation.json 为内部计算文件
```

内部 JSON 只服务后续工具与装配校验，不出现在交付物列表，也不写进用户文档；工具返回只说明完成了什么、关键结果、风险与下一步。

## 验证

```bash
pnpm run verify:hardware-mold:gate    # 工艺可行性闸门：三档判定、拒绝不产生产物、规则文本
pnpm run verify:hardware-mold         # 示意级回归：分析/设计/BOM/工艺/报价/2D/3D/.hmold/客户端
pnpm run verify:hardware-mold:l3      # 加工级验收：加工计划、装配/逐件 STEP、HLR 图纸 DIMENSION、干涉检查
pnpm run verify:hardware-mold:motion
pnpm run verify:hardware-mold:marking
pnpm run verify:hardware-mold:machine
# 预览截图（Electron，写 /tmp）：
node plugins/planb/planb-hardware-mold/benchmark/verify/ui-shots.mjs --scene <path/to/五金模具方案.hmold>
```

三个 verify 脚本位于 `benchmark/verify/`，夹具由 `benchmark/fixtures/make-fixtures.py` 生成（11 个夹具，含
`multi-opening.dxf`：180×95、4×Φ8 圆孔 + 2 矩形 + 2 长槽共 8 个开口；内容物写 /tmp，不写仓库）；
缺少 Python 几何依赖时退出码 2 并明确 SKIP，不伪造通过。

2026-11-29 本机实测（EXIT 0）：工艺闸门 32 通过 / 0 失败（15 条判定用例）、示意级 30 通过 / 0 失败、
加工级 19 通过 / 0 失败（方案约 18.6 s、装配约 8.3 s、HLR 出图约 4.6 s、重复重建约 10.5 s，随机器负载波动）。
示意级覆盖多开口识别（8 开口 = 4 圆 + 2 矩形 + 2 长槽）、`flat-view` 展开毛坯、profile 冲头分组、
旧 4 圆平板不回归、`.hmold` 客户端解码；加工级覆盖多开口装配/profile 冲头、非预期干涉 0 / 待确认 0、
HLR 图纸含全部开口与 DIMENSION。断言条数与耗时会随脚本演进而变，以脚本输出为准。

### P0–P3 成形件端到端实测（2026-12-09，本机）

历史版本 P0–P3 用一次性端到端脚本（host apply 注册真实工具链，未固化进仓库 verify）实测：
输入 `底壳电池.stp`（仅本机样本，不入库）→ hardware_input_analyze（componentName=下盖）→
hardware_scheme_generate(detail=machining) → hardware_simulation(run=true)；产物保留在
`/tmp/hmold-p0p3-e2e/workspace/hardware-mold/battery/`。实测结果：

- 分析约 4.9 s、方案生成约 23.8 s、仿真约 0.75 s；产物含方案说明书、方案报告、4 张图纸、
  三维装配模型与 26 个逐件模型、成形仿真说明与内部计算文件。
- P0：下盖外壳（3 实体选外壳、忽略 2 内部实体），有效料厚 1.6367 mm（2V/A），壁厚 1–3.83 mm 非均匀；
  毛坯 49×40.43 mm（surface-area/neutral-layer，置信度 low），拉深深度 4.413 mm；成形装配 26 零件/26 实体，
  8 块模板总高 228 mm，6 对干涉检查（预期接触 1/导向 2/间隙 3）、非预期 0。
- P1：4 张 A1/A3/A2/A2 成形图，DIMENSION 14/4/5/4 = 27，实体 1475，DXF R2010 可读（参考图，不是正式模具图）。
- P2：拉深比 1.267 < 1.9 → 1 次拉深；拉深力 39.78 kN、压边力 1.10 kN、冲裁 38.06 kN、总力 83.61 kN，
  压力机 40 T（J23-40，档位由装模高度 206.05 mm 决定）。
- P3：CalculiX 2.23 实跑 completed（exit 0），最大位移 4.4805 mm、von Mises 330 MPa（DAT 口径）、
  最大减薄 11.312%；FRD 壳节点应力与 DAT 差异、未做卸载步回弹均在 simulation.json 标注；
  无 ccx 时只导出 deck/脚本（solver-missing），不伪造结果。
- 标准件库自测：`python3 host/python/hmold_standard_parts.py --self-test --step-dir /tmp/hmold-std-test`
  → EXIT 0，10 类零件 + 11 项参数表校验通过（详见「GB/T 标准件库与参数表」）。

**待固化**：上述成形/仿真验收尚未加入 package.json 脚本与 benchmark/verify；建议后续新增
`verify:hardware-mold:p0p3`（或 forming）脚本，把 analyze→scheme(detail=machining)→simulation(run=true)
与 P0/P1/P2/P3 断言固化；ccx 缺失时应退出码 2 或明确 SKIP，不能当作通过。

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
- 标准模架：参照 GB/T 2851-2008 编排的五个选型系列 × 12 档，含上下模座厚、导柱直径/数量、重量与参考价。
- 标准件 12 类（导柱/导套/模具弹簧/氮气弹簧/落料凸模/冲孔凸模/凹模镶块/内六角螺钉/圆柱销/卸料螺钉/
  定位销/侧导板），共 63 条目录；另提供模架/板材/模具钢三个目录虚拟类别。
- 成形/标准件参数表：`data/standards/` 7 个 JSON（公开资料整理，采购前核对）——GB/T 2851 模架
  5 系列 43 档、GB/T 2861 导柱/导套各 8 个直径系列、GB/T 70.1 内六角螺钉 M3–M20 共 9 规格、
  GB/T 119.2-2000 淬硬圆柱销 Φ3–Φ25 共 10 规格、GB/T 2089 压缩弹簧 15 种、卸料螺钉/限位块/挡料块/导正销/斜楔
  常用结构件，以及索引（材料密度、来源与免责声明）。成形工艺参数（极限拉深比、压边比压区间、
  K 因子表/DIN 6935、拉深/压边力经验系数、毛坯修边余量、成形风险规则）在 `host/python/hmold_forming_process.py`。
- 费率 8 个地区（深圳/东莞/苏州/宁波/青岛/成都/重庆/其他），含设计/CAM/CNC/铣/磨/线割/EDM/钻/车/钳工/
  试模/检验/抛光工时费率与热处理 ¥/kg、管理/风险/利润/税与报价区间规则。
- 全部数据根级带 disclaimer：尺寸、价格、工时与交期为参考估算，不构成报价或交期承诺。

## 能力边界（必须如实转述）

- 主线覆盖**冷冲压模**（冲裁/冲孔/折弯）；P0–P3 成形件（深拉深）链路是**假设驱动**的解析级能力：
  目标件是热仿真/装配简化实体，壁厚非均匀（实测 1–3.83 mm，非等料厚），2V/A 有效料厚与面积/中性层毛坯
  都是规则估算（毛坯置信度 low）；外壳组件选择、内部实体忽略与无通孔假设都需要用户确认。
- 成形件 3D/2D 是**参考几何/参考图**：P1 四张成形图为骨架样例（规则化工作零件轮廓，不代表目标件实际模具），
  不能直接下发加工；成形装配不含真实模具型面接触与回弹补偿。
- P3 CalculiX deck 是**位移驱动简化模型**：无真实模具型面接触/摩擦/压边圈接触非线性、无卸载步回弹，
  材料为三点硬化+平台近似；FRD 与 DAT 输出口径差异已在 simulation.json 标注；无 ccx 时只导出 deck，
  **不伪造 FEA 数值**。成形解析校核（拉深力/压边力/拉深比/K 因子）是经验公式，不是 FEA；
  起皱/拉裂/回弹只做经验风险提示。
- 五金模具方案与注塑模具方案是两套独立能力；成形件按方案生成时的成形分支处理。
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
- 加工级冲裁图覆盖孔系、导向配合和单边间隙。板件轮廓无效或缺少开口时停止生成对应实体。螺纹、热处理变形与真实装配顺序仍需工艺确认。
- 加工级 3D 按主模板叠装建模（典型 7 块：上下模座/凹模板/卸料板/固定板/上下垫板）；设计中的导料板、
  侧刃挡块等附加板不进入装配模型，只产生闭合高度/板厚映射 warning，不影响干涉统计口径。
- 干涉检查是相邻零件最小距离 + 公共体积筛查，容差按装配关系与孔径推导（接触/导向/紧固/间隙），
  不是公差分析与接触非线性分析；真实重叠或超差仍会列为非预期干涉。
- 报价是参数化估算，不是厂商报价单；实际价格随地区、供应商、精度与交期波动。
- DWG 优先经 ODA File Converter 转换，钣金识别链路也带容错转换与回退；转换失败时明确报错。
  PDF 矢量化是启发式路径；STL 无法可靠识别孔与板厚。
- 未检测到 Python 时：方案/BOM/工艺/报价/示意图纸/.hmold 仍生成，加工级 3D/HLR 图纸回退或跳过并警告。

## 目录

```text
plugins/planb/planb-hardware-mold/
  plugin.json / package.json / README.md
  host/             index.js、tool-definitions.js、python.js；
                    analyze/catalog/process-fit（输入与数据层）、
                    scheme/process/cost/report（设计/工艺/报价/报告）、
                    preview/meshes（预览）、drawing/exporters/manufacturing-drawings（二维/三维编排）、
                    wording（面向用户的文案净化）、
                    python/（hmold_analyze.py、hmold_sheetmetal.py、hmold_forming.py、hmold_forming_process.py、
                    hmold_forming_assembly.py、hmold_forming_drawings.py、hmold_drafting.py、
                    hmold_standard_parts.py、hmold_simulation.py、hmold_assembly.py、
                    hmold_drawings.py、hmold_drawings_pdf.py）
  client/           client.jsx / preview.jsx / viewer3d.jsx / drawing2d.jsx / tables.jsx / decode.js / styles.js
  data/             materials / die-bases / standard-parts / stamp-rules / processes / rates / process-fit-rules /
                    standards/（GB/T 2851/2861/70.1/119.2/2089 参数表与常用结构件、索引）
  benchmark/        fixtures/make-fixtures.py + verify/（gate、示意级、加工级验证与 ui-shots.mjs；成形/仿真
                    目前为一次性 e2e，尚未固化脚本）
  scripts/          build-client.mjs（client/index.js 构建）
```

/**
 * 五金模具工程工具的 JSON Schema 与 Agent 参考文本。
 *
 * 工具定义集中在这里，host/index.js 只负责编排；参考文本是 Agent 规划任务的
 * 唯一数据字典，避免模型凭记忆编造模架、板材、压力机吨位或报价口径。
 */

const ANALYZE_DESCRIPTION = '解析板件图纸并做五金冲压 DFM 预检：DXF/DWG/PDF 图纸取主视图闭合外轮廓、圆孔、比例与板厚文字；STEP/STP/IGES 薄板件取包围盒、体积、表面积、孔与板厚；STL 只取网格几何。输出板厚、展开轮廓/面积/周长、孔、折弯、重量、风险与工艺可行性判定（processFit：可以做/有条件/不建议）；不建议的产品会明确给出替代工艺，后续 hardware_scheme_generate 将拒绝生成模具方案。'

const STANDARD_PARTS_DESCRIPTION = '查询五金冲压模具标准件与材料目录：模架系列、导柱导套、冲头、凹模镶块、模具弹簧、内六角螺钉、圆柱销、卸料螺钉、定位销、侧导板、氮气弹簧，以及板材与模具钢参数。按类别、关键词、直径/长度筛选，返回规格与参考单价。'

const SCHEME_DESCRIPTION = '由板件图纸或 STEP 成形件生成五金模具方案。平板件走冷冲压链路（单工序/复合/连续模、排样、冲裁/折弯力、模架/冲头/标准件 BOM）；STEP 装配中的深拉深外壳（analysis.processType=deep-draw）自动走成形模链路（拉深凸/凹模、压边圈、顶件、GB/T 标准件、拉深力/压边力/毛坯/DFM）。detail=schematic 为快速示意，detail=machining 生成加工级几何、XCAF 装配、逐件 STEP、HLR 加工图与干涉检查；成形件 detail=machining 出 4 张成形模图纸（总装/工序/工作零件/明细）。生成前先做工艺可行性闸门；缺参数按默认值生成并列出假设，报价是估算不是厂商报价单。'

const BUILD3D_DESCRIPTION = '按已有 .hmold 方案重建模具 3D 装配。detail=machining 为加工级：板件真实开孔/开框、冲头与凹模镶块实体、导向件/弹簧/紧固件实体、XCAF 命名着色装配 STEP、逐件 STEP、装配与干涉/间隙报告；detail=schematic 为盒体示意图装配。输出 STEP/STL、等轴测 SVG，并更新 .hmold 中的 3D 预览网格。'

const DRAWINGS2D_DESCRIPTION = '按已有 .hmold 方案重建 2D 模具图纸：模具总装图（A1）、排样图（A3）、凸模固定板/凹模板（A2）、零件明细与技术要求（A2）。detail=machining 用真实 HLR 投影与 DXF DIMENSION 实体出图；detail=schematic 为参数化示意图纸。输出 DXF/SVG/PDF/PNG。公差带只是参考文本，不是经审签的正式模具图纸。'

const QUOTE_DESCRIPTION = '按已有 .hmold 方案重算报价：可调整订单数量、地区费率、精度等级、加工模式与试模轮次，输出新的成本明细、分组占比、敏感性与报价单（CSV/Markdown），并更新 .hmold 中的报价页。不改变模具设计。'

const SIMULATION_DESCRIPTION = '对成形模做 P3 仿真桥接：从 analysis/design 生成拉深成形 CalculiX 输入 deck（壳单元板料 + 位移驱动凸模 + 材料/边界）、run-ccx 脚本与 README；检测本机 ccx/openInjMoldSim/OpenFOAM；run=false 只导出 deck，run=true 实际运行 CalculiX 并解析 FRD/DAT 的最大位移、von Mises、减薄；无求解器时 status=solver-missing，不伪造 FEA 数值。结果是简化位移驱动模型，不是完整模具型面接触仿真。'

const REFERENCE_DESCRIPTION = '查看 planb-hardware-mold 插件的能力范围、输入格式与依赖、选项与默认值、产物清单、模架/板材/费率数据口径、工艺可行性闸门、工作流与能力边界。开始五金模具任务前先调用一次。'

export const TOOL_INPUT_ANALYZE = {
  name: 'hardware_input_analyze',
  description: ANALYZE_DESCRIPTION,
  parameters: {
    type: 'object',
    properties: {
      path: { type: 'string', description: '工作区内板件图纸路径，支持 STEP/STP/IGES/IGS/STL/DXF/DWG/PDF。' },
      material: { type: 'string', description: '板材 id（SPCC/SECC/SGCC/SUS304/SUS430/AL5052/AL6061/C2680/C1100/Q235/65Mn），用于间隙、回弹与 DFM 规则；塑料/橡胶/木材等非金属会被工艺闸门拒绝。' },
      thicknessMm: { type: 'number', description: '2D 图纸板厚 mm；省略时从图纸文字/尺寸解析，解析不到按材料默认板厚（1.5 mm）假设并在报告标注。' },
      productType: { type: 'string', enum: ['auto', 'flat', 'bracket', 'enclosure', 'contact', 'spring', 'shaft', 'deep-draw', 'machined', 'plastic', 'assembly'], description: '产品类型，用于工艺可行性判定；不确定时传 auto。深拉深/机加工块/塑料/装配体会被拒绝或降级判定并给替代工艺。' },
      componentName: { type: 'string', description: 'STEP 装配体中目标组件名（如“下盖/下壳”）；省略时自动按名称优先匹配下壳/下盖/lower/bottom。' },
      quantity: { type: 'number', description: '预计订单件数（用于工艺可行性判定，<500 件会被判定开模不经济）；可省略。' },
      name: { type: 'string', description: '输出目录名，默认取图纸文件名。' },
    },
    required: ['path'],
    additionalProperties: false,
  },
}

export const TOOL_STANDARD_PARTS = {
  name: 'hardware_standard_parts',
  description: STANDARD_PARTS_DESCRIPTION,
  parameters: {
    type: 'object',
    properties: {
      category: { type: 'string', description: '类别 id，如 die-base、guide-post、guide-bushing、punch-blank、punch-hole、die-insert、die-spring、nitrogen-spring、screw、dowel-pin、stripper-bolt、locating-pin、side-guide、sheet-material、die-steel；省略则列出全部类别。' },
      keyword: { type: 'string', description: '在名称/规格/标准号里模糊匹配的关键词，如 M8、Φ25、GB/T 2861。' },
      diameterMm: { type: 'number', description: '按直径就近匹配（导柱/冲头/螺钉等）。' },
      lengthMm: { type: 'number', description: '按长度就近匹配。' },
      region: { type: 'string', description: '地区 id，仅用于展示该地区工时费率时使用。' },
      limit: { type: 'number', description: '返回条数上限，默认 30，最大 80。' },
    },
    additionalProperties: false,
  },
}

const OPTION_PROPERTIES = {
  material: { type: 'string', description: '板材 id，默认取插件配置 defaultMaterial（SECC）。' },
  thicknessMm: { type: 'number', description: '板厚 mm；输入分析已解析时沿用，可在此覆盖。' },
  quantity: { type: 'number', description: '订单件数，默认 20000；影响模具类型、摊销与报价。' },
  dieType: { type: 'string', enum: ['auto', 'single', 'compound', 'progressive'], description: '模具类型：auto 自动推荐；single 单工序模；compound 复合模；progressive 连续模。' },
  stripMode: { type: 'string', enum: ['auto', 'none', 'single-row', 'double-row'], description: '排样方式：auto 按连续模与件形决定；single-row/double-row 用于连续模；复合/单工序模为 none。' },
  precision: { type: 'string', enum: ['standard', 'precision', 'high'], description: '模具精度等级，默认 standard。' },
  region: { type: 'string', description: '地区费率 id：shenzhen/dongguan/suzhou/ningbo/qingdao/chengdu/chongqing/other，默认取插件配置。' },
  machining: { type: 'string', enum: ['standard', 'fast'], description: '加工模式：standard 常规 / fast 加急（工时与费率上浮），默认 standard。' },
  tryoutRuns: { type: 'number', description: '试模轮次，默认 2。' },
  toleranceGrade: { type: 'string', enum: ['normal', 'fine'], description: '尺寸精度等级，默认 normal。' },
  dieLife: { type: 'string', enum: ['standard', 'long'], description: '模具寿命档：standard 约 30 万冲次 / long 约 100 万冲次，默认 standard。' },
  pressTonnageT: { type: 'number', description: '覆盖压力机吨位（吨）；0=按冲裁/折弯力自动推荐。' },
  productType: { type: 'string', enum: ['auto', 'flat', 'bracket', 'enclosure', 'contact', 'spring', 'shaft', 'deep-draw', 'machined', 'plastic', 'assembly'], description: '产品类型，用于工艺可行性闸门；不确定传 auto。' },
  detail: { type: 'string', enum: ['schematic', 'machining'], description: '几何精细度：schematic（默认，快速示意装配与示意图纸）/ machining（板件真实开孔、冲头/凹模实体、XCAF 装配、HLR 加工图、干涉检查；耗时长）。' },
  build2d: { type: 'boolean', description: '是否生成 2D 图纸，默认 true。' },
  build3d: { type: 'boolean', description: '是否生成 3D 装配，默认 true。' },
  buildPdf: { type: 'boolean', description: '是否把 DXF 转 PDF/PNG（需要 matplotlib），默认 true。' },
}

export const TOOL_SCHEME_GENERATE = {
  name: 'hardware_scheme_generate',
  description: SCHEME_DESCRIPTION,
  parameters: {
    type: 'object',
    properties: {
      path: { type: 'string', description: '工作区内板件图纸路径（STEP/STP/IGES/STL/DXF/DWG/PDF）；与 analysis 二选一。' },
      analysis: { type: 'string', description: '已有 hardware_input_analyze 产出的 input/analysis.json 路径；与 path 二选一。' },
      name: { type: 'string', description: '方案名（同时作为输出目录 hardware-mold/<name>/），默认取板件文件名。' },
      overwrite: { type: 'boolean', description: '同名输出已存在时是否覆盖，默认 false；覆盖会先删除旧产物。' },
      options: { type: 'object', description: '可选：把下面所有选项打包传入；与扁平参数合并，扁平参数优先。', properties: OPTION_PROPERTIES, additionalProperties: false },
      ...OPTION_PROPERTIES,
    },
    additionalProperties: false,
  },
}

export const TOOL_BUILD3D = {
  name: 'hardware_3d_build',
  description: BUILD3D_DESCRIPTION,
  parameters: {
    type: 'object',
    properties: {
      scheme: { type: 'string', description: '工作区内 .hmold 方案文件或 report.json 路径。' },
      formats: { type: 'array', items: { type: 'string', enum: ['step', 'stl', 'svg'] }, description: '输出格式，默认 step/stl/svg。' },
      detail: { type: 'string', enum: ['schematic', 'machining'], description: '覆盖方案的几何精细度；省略时沿用方案 detail。' },
      overwrite: { type: 'boolean', description: '是否覆盖已有 3D 产物，默认 true。' },
    },
    required: ['scheme'],
    additionalProperties: false,
  },
}

export const TOOL_DRAWINGS2D = {
  name: 'hardware_2d_drawings',
  description: DRAWINGS2D_DESCRIPTION,
  parameters: {
    type: 'object',
    properties: {
      scheme: { type: 'string', description: '工作区内 .hmold 方案文件或 report.json 路径。' },
      formats: { type: 'array', items: { type: 'string', enum: ['dxf', 'svg', 'pdf', 'png'] }, description: '输出格式，默认 dxf/svg，Python 可用时补 pdf/png。' },
      detail: { type: 'string', enum: ['schematic', 'machining'], description: '覆盖方案的几何精细度；省略时沿用方案 detail。' },
      overwrite: { type: 'boolean', description: '是否覆盖已有图纸，默认 true。' },
    },
    required: ['scheme'],
    additionalProperties: false,
  },
}

export const TOOL_QUOTE = {
  name: 'hardware_quote',
  description: QUOTE_DESCRIPTION,
  parameters: {
    type: 'object',
    properties: {
      scheme: { type: 'string', description: '工作区内 .hmold 方案文件或 report.json 路径。' },
      quantity: { type: 'number', description: '订单件数；省略沿用方案。' },
      region: { type: 'string', description: '地区费率 id；省略沿用方案。' },
      precision: { type: 'string', enum: ['standard', 'precision', 'high'], description: '精度等级；省略沿用方案。' },
      machining: { type: 'string', enum: ['standard', 'fast'], description: '加工模式；省略沿用方案。' },
      tryoutRuns: { type: 'number', description: '试模轮次；省略沿用方案。' },
      note: { type: 'string', description: '写入报价单的备注（付款/交期/说明）。' },
      overwrite: { type: 'boolean', description: '是否覆盖旧报价文件，默认 true。' },
    },
    required: ['scheme'],
    additionalProperties: false,
  },
}

export const TOOL_SIMULATION = {
  name: 'hardware_simulation',
  description: SIMULATION_DESCRIPTION,
  parameters: {
    type: 'object',
    properties: {
      analysis: { type: 'string', description: 'analysis.json 路径（工作区内相对路径或绝对路径）；省略时尝试 hardware-mold/<name>/input/analysis.json。' },
      name: { type: 'string', description: '方案名；缺省从 analysis 文件名推导。' },
      run: { type: 'boolean', description: 'true 时实际运行 CalculiX（需要 ccx），默认 false 只生成 deck/脚本/README。' },
      detectPath: { type: 'string', description: '可选：额外探测求解器的 PATH/目录，测试 solver-missing 分支时使用。' },
      material: { type: 'string', description: '材料 id；缺省取 analysis 的 materialHint 或 SPCC。' },
      quantity: { type: 'number', description: '订单件数，用于解析式校核兜底。' },
    },
    required: ['analysis'],
    additionalProperties: false,
  },
}

export const TOOL_REFERENCE = {
  name: 'hardware_reference',
  description: REFERENCE_DESCRIPTION,
  parameters: {
    type: 'object',
    properties: {
      section: { type: 'string', enum: ['overview', 'inputs', 'options', 'outputs', 'data', 'workflow', 'boundaries', 'process-fit'], description: '要查看的章节，默认 overview（全部章节）；process-fit 为工艺可行性闸门规则。' },
    },
    additionalProperties: false,
  },
}

export const HARDWARE_TOOL_DEFINITIONS = {
  analyze: TOOL_INPUT_ANALYZE,
  standardParts: TOOL_STANDARD_PARTS,
  scheme: TOOL_SCHEME_GENERATE,
  build3d: TOOL_BUILD3D,
  drawings2d: TOOL_DRAWINGS2D,
  quote: TOOL_QUOTE,
  simulation: TOOL_SIMULATION,
  reference: TOOL_REFERENCE,
}

export const REFERENCE = [
  '# planb-hardware-mold · 五金模具工程',
  '',
  '由板件图纸生成冷冲压五金模具方案：展开/DFM 分析 → 工艺判定 → 模具类型与排样 → 模架/模板/冲头/凹模设计 → 冲裁/折弯力与压力机校核 → 标准件 BOM → 制造工艺与交期 → 报价 → 2D 模具图纸 + 3D 装配 + .hmold 交互方案。',
  '',
  '## 1. 输入格式',
  '',
  '- DXF：首选。复用 planb-cadquery 的图纸解析（视图切分 + 比例标定），取主视图闭合外轮廓、圆孔与板厚文字；没有板厚时用参数或材料默认板厚。',
  '- DWG：先转 DXF（ODA File Converter 优先），转换失败会明确报错。',
  '- PDF：自动提取图框内主视图（优先同目录配套 DWG/DXF 的几何；纯 PDF 矢量为实验路径）。',
  '- STEP / STP / IGES：cadquery/OCP 读入薄板件，取包围盒、体积、表面积、孔与板厚；展开轮廓按投影近似，会写 warning。',
  '- STL：网格体积/面积/包围盒可用；孔、板厚与折弯不可靠，工艺判定会给 conditional。',
  '- 2D 图纸没有板厚就不会有真实 3D：未传 thicknessMm 且图纸文字解析不到时按材料默认板厚（1.5 mm）假设并在报告与 warnings 标注。',
  '',
  '## 2. 选项（hardware_scheme_generate）',
  '',
  '- material：板材，默认 SECC；影响间隙、抗剪强度、最小折弯半径、回弹与价格。',
  '- thicknessMm：板厚；输入分析已解析时沿用，可覆盖。',
  '- quantity：订单件数，默认 20000；影响模具类型与摊销。',
  '- dieType：auto/single/compound/progressive；auto 时订单 >= 20000、孔数 >= 2、折弯 <= 1 倾向连续模或复合模，小批量平板件用单工序/复合模。',
  '- stripMode：auto/none/single-row/double-row；连续模必出排样（条宽、步距、搭边、利用率）。',
  '- precision：standard/precision/high，影响加工工时、检测与模板材料。',
  '- region：shenzhen/dongguan/suzhou/ningbo/qingdao/chengdu/chongqing/other，影响工时费率。',
  '- machining：standard/fast（加急会缩短交期并提高费率）。',
  '- tryoutRuns：试模轮次默认 2；toleranceGrade：normal/fine；dieLife：standard/long。',
  '- pressTonnageT：覆盖压力机吨位，0=自动；productType：工艺判定用，不确定传 auto。',
  '- detail：schematic（默认，约 10–30 秒，示意装配与示意图纸）/ machining（加工级：板件开孔、冲头/凹模实体、XCAF 命名装配 STEP、逐件 STEP、HLR 加工图与干涉检查，较慢）。',
  '- build2d / build3d / buildPdf：控制 2D 图纸、3D 装配与 PDF/PNG 转换，默认全开。',
  '',
  '## 3. 输出（工作区 hardware-mold/<name>/）',
  '',
  '- <name>.hmold：交互方案 JSON（schema planb-hardware-mold/scene/v1），右侧预览：概览 / 3D / 2D 图纸 / BOM / 工艺 / 报价 / 风险。',
  '- report.json：全量结构化报告；scheme.md：方案说明书；report.html：自包含报告；process.md：工艺卡；quote.md：报价单。',
  '- bom.csv、standard-parts.csv、process.csv、quote.csv。',
  '- drawings/01-die-assembly、02-strip-layout、03-punch-die-plate、04-parts-detail：DXF + SVG，Python 可用时另出 PDF/PNG。',
  '- 3d/die-assembly.step（detail=machining 时为 XCAF 命名/着色装配）、.stl、isometric.svg、machining-plan.json、parts-manifest.json、parts/<id>.step、assembly-report.json、preview-meshes.json。',
  '- input/analysis.json、input/input-report.md、input/product-mesh.json、input/product.step（Python 可用时）。',
  '',
  '## 4. 数据口径',
  '',
  '- 模架：国标 GB/T 2851 后侧/对角/中间导柱模架与常用非标系列，含上下模座厚、导柱直径/数量、重量与参考价。',
  '- 标准件：导柱/导套/冲头/凹模镶块/模具弹簧/氮气弹簧/内六角螺钉/圆柱销/卸料螺钉/定位销/侧导板，带标准号、材料、硬度与参考单价。',
  '- 板材：SPCC/SECC/SGCC/SUS304/SUS430/AL5052/AL6061/C2680/C1100/Q235/65Mn 的密度、抗剪强度、屈服、延伸率、最小折弯半径、回弹与参考价。',
  '- 模具钢：45#/Q235 非工作板 + Cr12MoV/SKD11/DC53/65Mn 工作件，含硬度、热处理与价格。',
  '- 工艺与费率：设计、备料、粗加工、热处理、精加工、电火花、装配、试模、检验分阶段，工时随板件面积/孔数/模具类型/精度变化；费率按地区配置。',
  '- 报价 = 设计 + 材料 + 标准件 + 加工工时 + 热处理 + 试模 + 管理费 + 风险储备 + 利润 + 税；敏感性覆盖数量、精度、交期与模具类型。',
  '',
  '## 5. 工作流',
  '',
  '1. 上传/放置板件图纸到工作区。',
  '2. hardware_input_analyze → 核对板厚、展开尺寸、孔、折弯与 DFM 风险；2D 图必须确认板厚。',
  '3. hardware_scheme_generate → 全链路产物；把模具类型、模架、压力机、交期、总价与假设写进回答。',
  '4. 改设计/补出图/重报价分别用 hardware_3d_build / hardware_2d_drawings / hardware_quote，不要整条链重跑。',
  '5. 成形件需要 FEA 桥接时用 hardware_simulation（run=false 只导出 deck，run=true 需本机 ccx）。',
  '6. 交付：.hmold + scheme.md + 主要 2D DXF + 3D STEP + 报价单一次 present。',
  '',
  '## 6. 能力边界（必须如实转述）',
  '',
  '- 平板件覆盖冷冲压：冲裁、冲孔、折弯（单工序/复合/连续模）；STEP 成形件覆盖单次/多工序深拉深成形模估算；翻边、精冲、热冲压、压铸/锻造模不在范围内。',
  '- 排样、间隙、冲裁力、折弯力、拉深力/压边力、模架与模板结构都是规则化工程估算；成形路径另有 hardware_simulation 的 CalculiX 位移驱动简化 deck，但不是完整模具型面/接触/回弹 FEA，不能替代专业冲压仿真与试模。',
  '- detail=machining 的 2D 图纸使用 HLR 投影与 DXF DIMENSION 实体，但公差带只是按精度等级的参考文本，不是经审签的正式模具图，不能直接下发加工。',
  '- detail=schematic 的 3D 装配是盒体示意；machining 会真实开孔/开框并生成冲头/凹模实体，但仍不含螺纹、公差配合与热处理变形。',
  '- 报价是参数化估算：板材价、标准件价格、工时与费率均为参考区间，不是厂商报价单；实际价格随地区、供应商、精度与交期波动。',
  '- 没有试模、真实模具型面接触仿真、回弹补偿、模具寿命与安全校核；成形件 STEP 常为热仿真简化实体，壁厚非均匀，必须提供实际料厚/展开图；量产可行性结论由用户/模具厂复核。',
  '- 未检测到 Python 环境时：方案/BOM/工艺/报价/2D SVG/DXF/.hmold 仍生成，3D STEP/STL 与 PDF/PNG 跳过并给出警告。',
  '',
  '## 7. 失败与降级',
  '',
  '- 输入无法解析：返回明确中文错误（缺依赖/缺 ODA/图纸无闭合轮廓），不要连续重试同一输入。',
  '- 2D 板厚缺失：按材料默认板厚 1.5 mm 假设并标注，回答里必须列出。',
  '- 3D 布尔失败：降级盒体/圆柱示意并写 warnings；STEP 仍尽量导出。',
  '- Python 缺失：3D 输入分析会失败；2D/STL 走降级路径，方案、表格与 SVG 仍可完成。',
  '',
  '## 8. 工艺可行性闸门（生成前判定，不建议的产品不生成）',
  '',
  '可以做（suitable）：金属薄板冲压件——板材在支持列表内、板厚 0.2–4 mm、展开最大边 <= 1000 mm、单实体、孔数 >= 1、最小孔径 >= 板厚、孔边距 >= 1.2 倍板厚、折弯数 <= 3、订单 >= 2000 件。',
  '有条件通过（conditional）：材料未指定/不在目录、板厚 4–6 mm、订单 500–2000 件、高精度、孔边距 1.0–1.2t、折弯半径 < 1t、不锈钢/高强钢、连续模折弯站 > 3、2D 成形件轮廓近似展开、STL 网格输入。',
  '不建议（not-recommended，直接拒绝且不生成方案文件）：',
  '- 非金属材料：塑料/橡胶/硅胶/木材/玻璃/陶瓷/复合材料/碳纤维；',
  '- 产品类型：厚块料/铸锻件/机加工块、多实体装配、微型件（最大边 < 5 mm）；STEP 成形件按成形路径单独判定，不适用 2D 平板件闸门。',
  '- 几何/规模：板厚 > 6 mm 或 < 0.1 mm、展开最大边 > 1500 mm；',
  '- 订单 < 500 件（开模不经济）。',
  '替代工艺示例：塑料件→注塑模/3D 打印；厚板/铸锻件→CNC/铸造/锻造；多实体装配→拆件分别开模；深拉深→拉深模/专业冲压厂；小批量→激光切割+折弯/CNC/3D 打印；微型件→精密冲压/蚀刻/激光。',
  'productType 参数：auto/flat/bracket/enclosure/contact/spring/shaft/deep-draw/machined/plastic/assembly；不确定传 auto。',
  '拒绝时工具返回 ok:false，错误信息包含原因、替代工艺与“未生成任何模具方案文件”；不要把拒绝改写成“已生成”。',
  '五金模具（冲压/钣金）与注塑模具是两套独立插件：金属薄板件在本插件处理；注塑插件会拒绝钣金件并提示改用五金模具插件。',
].join('\n')

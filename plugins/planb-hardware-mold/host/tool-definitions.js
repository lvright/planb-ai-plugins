/**
 * 五金模具工程工具的 JSON Schema 与 Agent 参考文本。
 *
 * 工具定义集中在这里，host/index.js 只负责编排；参考文本是 Agent 规划任务的
 * 唯一数据字典，避免模型凭记忆编造模架、板材、压力机吨位或报价口径。
 */

import { machineLimitsSchema, reviewGuide } from './design-review.js'

const ANALYZE_DESCRIPTION = '解析板件图纸并做五金冲压工艺预检：从二维图纸或三维模型提取外形、板厚、展开尺寸、孔与开口、折弯、重量和风险，给出工艺可行性判定（可以做 / 有条件 / 不建议）；不建议的产品会说明替代工艺，后续生成方案会拒绝。'

const STANDARD_PARTS_DESCRIPTION = '查询五金冲压模具标准件与材料目录：模架系列、导柱导套、冲头、凹模镶块、模具弹簧、内六角螺钉、圆柱销、卸料螺钉、定位销、侧导板、氮气弹簧，以及板材与模具钢参数。按类别、关键词、直径或长度筛选，返回规格与参考单价。'

const SCHEME_DESCRIPTION = '由板件图纸或成形件三维模型生成五金模具方案。平板件走冷冲压链路（单工序 / 复合 / 连续模、排样、冲裁与折弯力、模架、冲头与标准件清单）；深拉深外壳自动走成形模链路（拉深凸模与凹模、压边圈、顶件、标准件、拉深力与压边力、毛坯与工艺注意项）。detail=machining 生成加工级几何、带名称的装配、逐件三维零件、加工图纸与干涉检查；detail=schematic 为快速示意。成形件加工级出 4 张成形模图纸（总装、工序、工作零件、明细）。生成前先做工艺可行性闸门；缺参数按默认值生成并列出假设，报价是估算不是厂商报价单。交付文件默认使用中文文件名，方案名建议使用中文。'

const BUILD3D_DESCRIPTION = '按已有五金模具方案重建三维装配。加工级会做板件真实开孔与开框、冲头与凹模镶块实体、导向件、弹簧与紧固件实体，并生成带名称与颜色的装配模型、逐件三维零件、装配与干涉检查结果；示意级为外形盒体示意装配。输出模具三维装配模型、网格模型与等轴测图，并更新交互方案中的三维预览。'

const DRAWINGS2D_DESCRIPTION = '按已有五金模具方案重建二维模具图纸：模具总装图（A1）、排样图（A3）、凸模固定板与凹模板（A2）、零件明细与技术要求（A2）；成形模对应成形模总装图、成形工序与排样图、工作零件图、零件明细与技术条件。加工级按实体投影出图并带尺寸标注；示意级为参数化示意图纸。默认输出中文文件名的二维图纸，计算环境支持时另出打印版与图片。公差带只是参考文本，不是经审签的正式模具图纸。'

const QUOTE_DESCRIPTION = '按已有五金模具方案重算报价：可调整订单数量、地区费率、精度等级、加工模式与试模轮次，输出新的报价单、报价明细、分组占比与敏感性分析，并更新交互方案中的报价页。不改变模具设计。'

const SIMULATION_DESCRIPTION = '对深拉深成形件做成形仿真：准备位移驱动的板料成形简化模型并检测本机计算环境；可选择实际求解，求解成功时给出最大位移、应力与减薄，没有可用求解器或未求解时不提供任何仿真数值。结果基于简化假设，不是完整模具型面接触仿真，不能替代专业仿真与试模。'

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
      productType: { type: 'string', enum: ['auto', 'flat', 'bracket', 'enclosure', 'contact', 'spring', 'shaft', 'deep-draw', 'machined', 'plastic', 'assembly'], description: '产品类型，用于工艺可行性判定；不确定时传 auto。可识别单口直壁成形件 STEP 的拉深工位。超出范围的复杂成形件、机加工块、塑料及多实体装配需另行判定工艺。' },
      componentName: { type: 'string', description: 'STEP 装配体中目标组件名（如“下盖/下壳”）；省略时自动按名称优先匹配下壳/下盖/lower/bottom。' },
      quantity: { type: 'number', description: '预计订单件数（用于工艺可行性判定，<500 件会被判定开模不经济）；可省略。' },
      name: { type: 'string', description: '输出目录名，建议使用中文方案名；省略时取图纸文件名。' },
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
  machineLimits: machineLimitsSchema,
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
  detail: { type: 'string', enum: ['schematic', 'machining'], default: 'machining', description: '默认 machining，生成开孔板件、冲头、凹模实体、带名称的装配、加工图纸与干涉检查，耗时较长。快速示意请指定 schematic。' },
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
      name: { type: 'string', description: '方案名（同时作为输出目录和方案文件名），建议使用中文方案名；省略时取板件文件名。' },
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
      scheme: { type: 'string', description: '工作区内五金模具方案文件路径（默认文件名 五金模具方案.hmold）。' },
      formats: { type: 'array', items: { type: 'string', enum: ['step', 'stl', 'svg'] }, description: '输出格式，默认 step/stl/svg。' },
      detail: { type: 'string', enum: ['schematic', 'machining'], description: '覆盖方案的几何精细度；省略时沿用方案设置。' },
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
      scheme: { type: 'string', description: '工作区内五金模具方案文件路径（默认文件名 五金模具方案.hmold）。' },
      formats: { type: 'array', items: { type: 'string', enum: ['dxf', 'svg', 'pdf', 'png'] }, description: '图纸输出格式，默认二维图纸与矢量图；计算环境支持时补打印版与图片。' },
      detail: { type: 'string', enum: ['schematic', 'machining'], description: '覆盖方案的几何精细度；省略时沿用方案设置。' },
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
      scheme: { type: 'string', description: '工作区内五金模具方案文件路径（默认文件名 五金模具方案.hmold）。' },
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
      analysis: { type: 'string', description: '已有板件分析结果路径（板件分析产出的 input/analysis.json，工作区内相对路径或绝对路径）。' },
      name: { type: 'string', description: '方案名，建议使用中文方案名；省略时从分析结果推导。' },
      run: { type: 'boolean', description: '是否实际执行成形计算，默认否，只做计算准备。' },
      detectPath: { type: 'string', description: '可选：额外指定求解器所在目录。' },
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
  '# 五金模具工程 · 使用参考',
  '', reviewGuide,
  '',
  '由板件图纸或成形件三维模型生成冷冲压五金模具方案：展开与工艺预检 → 模具类型与排样 → 模架/模板/冲头/凹模设计 → 冲裁/折弯力与压力机校核 → 标准件与物料清单 → 制造工艺与交期 → 报价 → 二维图纸 + 三维装配 + 交互方案。交付文件使用中文文件名，方案名建议也用中文。',
  '',
  '## 1. 输入格式',
  '',
  '- 二维图纸（DXF/DWG/PDF）：取主视图闭合外轮廓、圆孔与板厚文字；DWG 会先转成 DXF，转换失败会说明原因。',
  '- 三维模型（STEP/STP/IGES）：取外形、体积、表面积、孔与板厚；展开轮廓按投影近似，会在提示里说明。',
  '- 三维网格（STL）：可读体积、面积与外形；孔、板厚与折弯不可靠，工艺判定会给“有条件通过”。',
  '- 二维图纸未标注板厚：未传板厚且图纸文字解析不到时，按材料默认板厚（1.5 mm）假设，并在报告与提示中标注。',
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
  '- name：方案名，同时作为输出目录与方案文件名，建议使用中文方案名。',
  '- detail 默认 machining，生成开孔板件、冲头、凹模实体、带名称的装配、逐件三维零件、加工图纸与干涉检查。schematic 为快速示意。',
  '- build2d / build3d / buildPdf：控制二维图纸、三维装配与打印版/图片转换，默认全开。',
  '',
  '## 3. 输出（工作区 hardware-mold/<name>/，以下为交付文件）',
  '',
  '- 五金模具方案.hmold：交互方案，右侧预览：概览 / 三维 / 二维图纸 / 物料清单 / 工艺 / 报价 / 风险。',
  '- 方案说明书.md；方案报告.html；工艺说明.md；报价单.md；供应商询价包.md。',
  '- 物料清单.csv、标准件清单.csv、工艺路线.csv、报价明细.csv。',
  '- drawings/01-模具总装图、02-排样图、03-凸模固定板与凹模板、04-零件明细与技术要求（成形模为 01-成形模总装图、02-成形工序与排样图、03-工作零件图、04-零件明细与技术条件）：默认输出二维图纸与矢量图，计算环境支持时另出打印版与图片。',
  '- 3d/模具装配.step、模具装配.stl、等轴测图.svg；逐件三维零件在 3d/parts/ 下。',
  '- 内部工作文件（方案报告、加工计划、成形计划、装配报告、零件清单、预览网格、板件分析结果与中间模型等）只供后续工具使用，不要作为交付物展示，也不要在回答里引用。',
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
  '2. hardware_input_analyze → 核对板厚、展开尺寸、孔、折弯与 DFM 风险；二维图纸必须确认板厚。',
  '3. hardware_scheme_generate → 全链路产物；把模具类型、模架、压力机、交期、总价与假设写进回答。',
  '4. 改设计/补出图/重报价分别用 hardware_3d_build / hardware_2d_drawings / hardware_quote，不要整条链重跑。',
  '5. 成形件需要成形仿真时用 hardware_simulation（默认只准备计算，运行求解需要本机有可用求解器）。',
  '6. 交付：五金模具方案.hmold + 方案说明书.md + 主要二维图纸 + 三维装配模型 + 报价单一次 present；全部使用中文文件名，不 present 内部工作文件。',
  '',
  '## 6. 能力边界（必须如实转述）',
  '',
  '- 平板件覆盖冷冲压：冲裁、冲孔、折弯（单工序/复合/连续模）；成形件三维模型覆盖单次/多工序深拉深成形模估算；翻边、精冲、热冲压、压铸/锻造模不在范围内。',
  '- 单闭合口沿、底部有配对面的成形件 STEP 应核对凸模仰视、顶件块、工作型面剖视与制品孔表。配对贯通孔在拉深时封料，后冲模另行设计。钢料无法分离、侧冲或脱模干涉时先修订工艺。轴向离散抽查不能证明全程无干涉。',
  '- 排样、间隙、冲裁力、折弯力、拉深力/压边力、模架与模板结构都是规则化工程估算；成形路径另有位移驱动简化计算，但不是完整模具型面/接触/回弹有限元分析，不能替代专业冲压仿真与试模。',
  '- 加工级二维图纸按实体投影出图并带尺寸标注，但公差带只是按精度等级的参考文本，不是经审签的正式模具图，不能直接下发加工。',
  '- 示意级三维装配是盒体示意；加工级会真实开孔/开框并生成冲头/凹模实体，但仍不含螺纹、公差配合与热处理变形。',
  '- 报价是参数化估算：板材价、标准件价格、工时与费率均为参考区间，不是厂商报价单；实际价格随地区、供应商、精度与交期波动。',
  '- 没有试模、真实模具型面接触仿真、回弹补偿、模具寿命与安全校核；成形件三维模型常为热仿真简化实体，壁厚非均匀，必须提供实际料厚/展开图；量产可行性结论由用户/模具厂复核。',
  '- 未检测到可用几何分析环境时：方案、物料清单、工艺、报价、二维图纸与交互方案仍生成，三维装配模型与打印版/图片跳过并给出提示。',
  '',
  '## 7. 失败与降级',
  '',
  '- 输入无法解析：返回明确中文错误（缺组件/缺转换工具/图纸无闭合轮廓），不要连续重试同一输入。',
  '- 二维图纸板厚缺失：按材料默认板厚 1.5 mm 假设并标注，回答里必须列出。',
  '- 三维布尔失败：降级盒体/圆柱示意并给出提示；三维模型仍尽量导出。',
  '- 计算环境缺失：三维输入分析会失败；二维图纸与三维网格走降级路径，方案、表格与示意图纸仍可完成。',
  '',
  '## 8. 工艺可行性闸门（生成前判定，不建议的产品不生成）',
  '',
  '可以做（suitable）：金属薄板冲压件——板材在支持列表内、板厚 0.2–4 mm、展开最大边 <= 1000 mm、单实体、孔数 >= 1、最小孔径 >= 板厚、孔边距 >= 1.2 倍板厚、折弯数 <= 3、订单 >= 2000 件。',
  '有条件通过（conditional）：材料未指定/不在目录、板厚 4–6 mm、订单 500–2000 件、高精度、孔边距 1.0–1.2t、折弯半径 < 1t、不锈钢/高强钢、连续模折弯站 > 3、二维成形件轮廓近似展开、三维网格输入。',
  '不建议（not-recommended，直接拒绝且不生成方案文件）：',
  '- 非金属材料：塑料/橡胶/硅胶/木材/玻璃/陶瓷/复合材料/碳纤维；',
  '- 产品类型：厚块料/铸锻件/机加工块、多实体装配、微型件（最大边 < 5 mm）；成形件三维模型按成形路径单独判定，不适用二维平板件闸门。',
  '- 几何/规模：板厚 > 6 mm 或 < 0.1 mm、展开最大边 > 1500 mm；',
  '- 订单 < 500 件（开模不经济）。',
  '替代工艺示例：塑料件→注塑模/3D 打印；厚板/铸锻件→CNC/铸造/锻造；多实体装配→拆件分别开模；深拉深→拉深模/专业冲压厂；小批量→激光切割+折弯/CNC/3D 打印；微型件→精密冲压/蚀刻/激光。',
  'productType 参数：auto/flat/bracket/enclosure/contact/spring/shaft/deep-draw/machined/plastic/assembly；不确定传 auto。',
  '拒绝时工具返回 ok:false，错误信息包含原因、替代工艺与“未生成任何模具方案文件”；不要把拒绝改写成“已生成”。',
  '五金模具（冲压/钣金）与注塑模具是两套独立方案：金属薄板件在本流程处理；注塑方案不处理钣金件，会提示改用五金模具方案。',
].join('\n')

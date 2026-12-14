/**
 * 注塑模具工程工具的 JSON Schema 与 Agent 参考文本。
 *
 * 工具定义集中在这里，host/index.js 只负责编排；参考文本是 Agent 规划任务的
 * 唯一数据字典，避免模型凭记忆编造选项、标准件或报价口径。
 */

const ANALYZE_DESCRIPTION = '解析产品图纸并做模具 DFM 预检：STEP/STP/IGES/STL 3D 模型取包围盒、体积、表面积、投影面积、孔、拔模角与等效壁厚；DXF/DWG/PDF 2D 图纸取主视图外轮廓、孔与厚度（DWG 需 ODA 转换，PDF 优先同目录配套 DWG/DXF）。输出产品分析 JSON、DFM 风险、工艺可行性判定（processFit：可以做/有条件/不建议）与产品网格；不建议的产品会明确给出替代工艺，后续 mold_scheme_generate 将拒绝生成模具方案。'

const STANDARD_PARTS_DESCRIPTION = '查询模具标准件与材料目录：模架、导柱导套、回针、顶针、弹簧、内六角螺钉、销钉、吊环、定位圈、浇口套、水嘴/堵头、热流道、滑块与斜顶组件，以及产品塑料与模具钢材料参数。按类别、关键词、直径/长度筛选，返回规格与参考单价。'

const SCHEME_DESCRIPTION = '由产品图纸一次生成完整注塑模具方案：分型面与型腔排布、标准模架与镶件选型、浇注系统、冷却水路、顶出系统、滑块/斜顶、标准件 BOM、模具制造工艺与交期、参数化报价、5 张 2D 模具图纸（DXF/SVG/PDF）、3D 模具装配（STEP/STL）以及 .mold 交互方案。detail=machining（默认）生成加工级几何：模板开框/孔系/冷却钻孔/浇注切除、标准件实体、XCAF 命名装配 STEP、逐件 STEP、HLR 加工图与干涉/间隙检查，并按材料收缩率做型腔/型芯补偿、对平面侧壁自动拔模（失败降级并警告）；detail=schematic 为快速示意。生成前先做工艺可行性闸门：材料非热塑性、钣金/轴类/吹塑件/装配体、微型件、超大/过重件、壁厚过薄/过厚、复杂倒扣、订单 <100 件等会被直接拒绝并给替代工艺；齿轮等精密传动件走有条件通过并标注专项风险。报价为规则估算，输出区间/置信度/成本驱动/供应商询价包，不是厂商报价单。'

const BUILD3D_DESCRIPTION = '按已有 .mold 方案重建模具 3D 装配。detail=machining（默认）为加工级：板件真实开框/孔系/冷却钻孔/浇注切除、标准件实体、XCAF 命名着色装配 STEP、逐件 STEP、装配与干涉/间隙报告；detail=schematic 为盒体示意装配。输出 STEP/STL、等轴测 SVG，并更新 .mold 中的 3D 预览网格。产品实体可用时切出真实型腔，失败会降级并给出警告。'

const DRAWINGS2D_DESCRIPTION = '按已有 .mold 方案重建 2D 模具图纸：总装图（A1）、型腔/型芯镶件图、顶针布置图、冷却水路图（A2/A3）。detail=machining（默认）用真实 HLR 投影与 DXF DIMENSION 实体出图；detail=schematic 为参数化示意图。输出 DXF/SVG/PDF/PNG。公差带只是参考文本，不是经审签的正式模具图纸。'

const QUOTE_DESCRIPTION = '按已有 .mold 方案重算报价：可调整订单数量、地区费率、精度等级、加工模式、试模次数，输出新的成本明细、分组占比、敏感性、估算区间与置信度、成本驱动项、估算假设与供应商询价包（rfq.md），并更新 .mold 中的报价页。不改变模具设计。'

const REFERENCE_DESCRIPTION = '查看 planb-injection-mold 插件的能力范围、输入格式与依赖、选项与默认值、产物清单、标准件/材料/费率数据口径、工艺可行性闸门（哪些产品可以做/有条件/不建议）、工作流与能力边界。开始模具任务前先调用一次。'

export const TOOL_INPUT_ANALYZE = {
  name: 'mold_input_analyze',
  description: ANALYZE_DESCRIPTION,
  parameters: {
    type: 'object',
    properties: {
      path: { type: 'string', description: '工作区内产品图纸路径，支持 STEP/STP/IGES/IGS/STL/DXF/DWG/PDF。' },
      material: { type: 'string', description: '产品塑料 id（ABS/PP/PC/PA66/POM/PBT/PMMA/PE/PS/PVC/TPE/PA6-GF30），用于 DFM 规则与材料提示；金属/橡胶/热固性/陶瓷玻璃/复合材料会被工艺闸门拒绝。' },
      thicknessMm: { type: 'number', description: '2D 图纸的板厚/平均壁厚 mm；省略时从图纸文字/DIMENSION 解析，解析不到按 2.5 mm 假设并在报告标注。' },
      productType: { type: 'string', enum: ['auto', 'general', 'gear', 'shaft', 'sheet-metal', 'bottle', 'tube', 'film', 'seal', 'electronics', 'assembly'], description: '产品类型，用于工艺可行性判定；不确定时传 auto。齿轮传 gear，金属/钣金/轴类等会被拒绝并给替代工艺。' },
      quantity: { type: 'number', description: '预计订单件数（用于工艺可行性判定，<100 件会被判定开模不经济）；可省略。' },
      name: { type: 'string', description: '输出目录名，默认取图纸文件名。' },
    },
    required: ['path'],
    additionalProperties: false,
  },
}

export const TOOL_STANDARD_PARTS = {
  name: 'mold_standard_parts',
  description: STANDARD_PARTS_DESCRIPTION,
  parameters: {
    type: 'object',
    properties: {
      category: { type: 'string', description: '类别 id，如 mold-base、guide-pin、guide-bushing、return-pin、ejector-pin、spring、screw、dowel-pin、eye-bolt、locating-ring、sprue-bushing、water-fitting、water-plug、hot-runner、slider；省略则列出全部类别。' },
      keyword: { type: 'string', description: '在名称/规格/标准号里模糊匹配的关键词，如 M8、Φ20、GB/T 4169。' },
      diameterMm: { type: 'number', description: '按直径就近匹配（导柱/顶针/螺钉等）。' },
      lengthMm: { type: 'number', description: '按长度就近匹配。' },
      region: { type: 'string', description: '地区 id，仅用于展示该地区工时费率时使用。' },
      limit: { type: 'number', description: '返回条数上限，默认 30，最大 80。' },
    },
    additionalProperties: false,
  },
}

const OPTION_PROPERTIES = {
  material: { type: 'string', description: '产品塑料 id，默认取插件配置 defaultMaterial（ABS）。' },
  cavityCount: { type: 'number', enum: [0, 1, 2, 4, 8], description: '型腔数；0=按订单量与尺寸自动推荐。' },
  gateType: { type: 'string', enum: ['auto', 'side', 'pin-point', 'hot-runner'], description: '浇口类型，默认 auto。' },
  moldBaseSeries: { type: 'string', description: '模架系列 id（auto/LKM-ACI/LKM-AII/LKM-DCI/FUTABA-SB），默认 auto。' },
  precision: { type: 'string', enum: ['standard', 'precision', 'high'], description: '模具精度等级，默认 standard。' },
  quantity: { type: 'number', description: '订单件数，默认 50000；影响腔数推荐与摊销。' },
  region: { type: 'string', description: '地区费率 id：shenzhen/dongguan/suzhou/ningbo/qingdao/chengdu/chongqing/other，默认取插件配置。' },
  texture: { type: 'string', description: '外观处理：none/mt11010/vdi3400/etching，默认 none。' },
  thicknessMm: { type: 'number', description: '2D 输入的板厚/平均壁厚 mm；3D 输入可省略。' },
  machining: { type: 'string', enum: ['standard', 'fast'], description: '加工模式：standard 常规 / fast 加急（工时与费率上浮），默认 standard。' },
  trialShots: { type: 'number', description: '试模次数（射出次数），默认 200。' },
  toleranceGrade: { type: 'string', enum: ['normal', 'fine'], description: '尺寸精度等级，默认 normal。' },
  hotRunner: { type: 'boolean', description: '是否采用热流道（多腔大批量时更合适），默认 false。' },
  draftCompensation: { type: 'boolean', description: '是否在加工级 3D 里对分型面上/下半侧壁做拔模补偿（中性面=分型面，±Z），默认 true；失败会回退并写警告。' },
  draftAngleDeg: { type: 'number', description: '拔模角覆盖值（度），0 表示取材料最小拔模角；范围 0–5。' },
  slider: { type: 'string', enum: ['auto', 'none', 'required'], description: '滑块策略：auto 按倒扣识别 / none 无滑块 / required 强制滑块，默认 auto。' },
  insertMode: { type: 'string', enum: ['auto', 'integral', 'insert'], description: '镶件策略：auto/integral 整体式/insert 镶拼式，默认 auto。' },
  machineTonnageT: { type: 'number', description: '覆盖注塑机吨位（吨）；0=自动推荐。' },
  productType: { type: 'string', enum: ['auto', 'general', 'gear', 'shaft', 'sheet-metal', 'bottle', 'tube', 'film', 'seal', 'electronics', 'assembly'], description: '产品类型，用于工艺可行性闸门：auto 自动；gear 齿轮走有条件通过；shaft/sheet-metal/bottle/tube/film/seal/electronics/assembly 会被拒绝并给替代工艺。' },
  detail: { type: 'string', enum: ['machining', 'schematic'], description: '几何精细度：machining（默认，加工级：模板开框/钻孔/冷却/浇注切除、XCAF 装配、HLR 加工图、干涉检查；耗时长）/ schematic（快速示意装配与示意图纸）。' },
  build2d: { type: 'boolean', description: '是否生成 2D 图纸，默认 true。' },
  build3d: { type: 'boolean', description: '是否生成 3D 装配，默认 true。' },
  buildPdf: { type: 'boolean', description: '是否把 DXF 转 PDF/PNG（需要 matplotlib），默认 true。' },
}

export const TOOL_SCHEME_GENERATE = {
  name: 'mold_scheme_generate',
  description: SCHEME_DESCRIPTION,
  parameters: {
    type: 'object',
    properties: {
      path: { type: 'string', description: '工作区内产品图纸路径（STEP/STP/IGES/STL/DXF/DWG/PDF）；与 analysis 二选一。' },
      analysis: { type: 'string', description: '已有 mold_input_analyze 产出的 input/analysis.json 路径；与 path 二选一。' },
      name: { type: 'string', description: '方案名（同时作为输出目录 mold/<name>/），默认取产品文件名。' },
      overwrite: { type: 'boolean', description: '同名输出已存在时是否覆盖，默认 false；覆盖会先删除旧产物。' },
      options: { type: 'object', description: '可选：把下面所有选项打包传入；与扁平参数合并，扁平参数优先。', properties: OPTION_PROPERTIES, additionalProperties: false },
      ...OPTION_PROPERTIES,
    },
    additionalProperties: false,
  },
}

export const TOOL_BUILD3D = {
  name: 'mold_3d_build',
  description: BUILD3D_DESCRIPTION,
  parameters: {
    type: 'object',
    properties: {
      scheme: { type: 'string', description: '工作区内 .mold 方案文件或 report.json 路径。' },
      formats: { type: 'array', items: { type: 'string', enum: ['step', 'stl', 'svg'] }, description: '输出格式，默认 step/stl/svg。' },
      detail: { type: 'string', enum: ['machining', 'schematic'], description: '覆盖方案的几何精细度；省略时沿用方案 detail。' },
      overwrite: { type: 'boolean', description: '是否覆盖已有 3D 产物，默认 true。' },
    },
    required: ['scheme'],
    additionalProperties: false,
  },
}

export const TOOL_DRAWINGS2D = {
  name: 'mold_2d_drawings',
  description: DRAWINGS2D_DESCRIPTION,
  parameters: {
    type: 'object',
    properties: {
      scheme: { type: 'string', description: '工作区内 .mold 方案文件或 report.json 路径。' },
      formats: { type: 'array', items: { type: 'string', enum: ['dxf', 'svg', 'pdf', 'png'] }, description: '输出格式，默认 dxf/svg，Python 可用时补 pdf/png。' },
      detail: { type: 'string', enum: ['machining', 'schematic'], description: '覆盖方案的几何精细度；省略时沿用方案 detail。' },
      overwrite: { type: 'boolean', description: '是否覆盖已有图纸，默认 true。' },
    },
    required: ['scheme'],
    additionalProperties: false,
  },
}

export const TOOL_QUOTE = {
  name: 'mold_quote',
  description: QUOTE_DESCRIPTION,
  parameters: {
    type: 'object',
    properties: {
      scheme: { type: 'string', description: '工作区内 .mold 方案文件或 report.json 路径。' },
      quantity: { type: 'number', description: '订单件数；省略沿用方案。' },
      region: { type: 'string', description: '地区费率 id；省略沿用方案。' },
      precision: { type: 'string', enum: ['standard', 'precision', 'high'], description: '精度等级；省略沿用方案。' },
      machining: { type: 'string', enum: ['standard', 'fast'], description: '加工模式；省略沿用方案。' },
      trialShots: { type: 'number', description: '试模次数；省略沿用方案。' },
      note: { type: 'string', description: '写入报价单的备注（付款/交期/说明）。' },
      overwrite: { type: 'boolean', description: '是否覆盖旧报价文件，默认 true。' },
    },
    required: ['scheme'],
    additionalProperties: false,
  },
}

export const TOOL_REFERENCE = {
  name: 'mold_reference',
  description: REFERENCE_DESCRIPTION,
  parameters: {
    type: 'object',
    properties: {
      section: { type: 'string', enum: ['overview', 'inputs', 'options', 'outputs', 'data', 'workflow', 'boundaries', 'process-fit', 'cae'], description: '要查看的章节，默认 overview（全部章节）；process-fit 为工艺可行性闸门规则，cae 为研究级 CAE 接口。' },
    },
    additionalProperties: false,
  },
}


const CAE_DESCRIPTION = '研究级 CAE 接口：按已有 .mold 方案导出 CalculiX 热-弹性 deck（gmsh 生成 C3D4 体网格，材料/温度初场/三点约束/沿厚度方向温度梯度/*NODE PRINT U/*EL PRINT S）与 openInjMoldSim/OpenFOAM 填充-保压-冷却 case 骨架（product.stl、system/constant/0 字段、process.json、run-openfoam.sh），run=true 且探测到 ccx / OpenFOAM 时真实求解并解析 .dat/.frd 得最大位移、最大 von Mises 与温度范围。无求解器时只导出计算包并标 solver-missing，不伪造结果。输出 cae/cae-report.json（schema planb-mold/cae/v1）、cae/README.md、cae/calculix/、cae/openfoam/，并更新 report.cae、.mold 制造页 CAE 卡与报告「CAE 分析（研究级）」章节。研究/筛选级能力，不是 Moldflow/Moldex3D，也不能替代产线签核。'

export const TOOL_CAE = {
  name: 'mold_cae',
  description: CAE_DESCRIPTION,
  parameters: {
    type: 'object',
    properties: {
      scheme: { type: 'string', description: '工作区内 .mold 方案文件或 report.json 路径。' },
      solver: { type: 'string', enum: ['calculix', 'openfoam', 'both'], description: '导出/求解范围：calculix 只做 CalculiX 热-弹性；openfoam 只做 openInjMoldSim case；both 两者都做，默认 both。' },
      run: { type: 'boolean', description: '是否实际求解，默认 false：CalculiX 需探测到 ccx 才运行；OpenFOAM 需探测到 openInjMoldSim/foamRun/simpleFoam 才运行。' },
      meshSizeMm: { type: 'number', description: 'CalculiX 体网格最大单元尺寸 mm，范围 2–10，默认 4；网格越细越慢。' },
      temperatureDropK: { type: 'number', description: '熔体温度到模温的总温降 K，默认 180，用于节点温度场。' },
      gradientK: { type: 'number', description: '沿厚度方向（Z）附加的热梯度 K，默认 20。' },
      timeoutSeconds: { type: 'number', description: '单次求解超时秒数，默认 300。' },
      overwrite: { type: 'boolean', description: '是否覆盖已有 cae/ 产物，默认 true。' },
    },
    required: ['scheme'],
    additionalProperties: false,
  },
}

export const MOLD_TOOL_DEFINITIONS = {
  analyze: TOOL_INPUT_ANALYZE,
  standardParts: TOOL_STANDARD_PARTS,
  scheme: TOOL_SCHEME_GENERATE,
  build3d: TOOL_BUILD3D,
  drawings2d: TOOL_DRAWINGS2D,
  quote: TOOL_QUOTE,
  cae: TOOL_CAE,
  reference: TOOL_REFERENCE,
}

export const REFERENCE = [
  '# planb-injection-mold · 注塑模具工程',
  '',
  '由产品图纸生成注塑模具方案：产品分析 → 分型/排布/模架/浇注/冷却/顶出设计 → 标准件 BOM → 制造工艺与交期 → 报价 → 2D 模具图纸 + 3D 装配 + .mold 交互方案。',
  '',
  '## 1. 输入格式',
  '',
  '- STEP / STP / IGES：cadquery/OCP 读入，取包围盒、体积、表面积、凸包投影面积、孔、拔模角、射线采样壁厚与侧向孔倒扣；可信度最高。',
  '- STL：网格体积/面积/投影凸包可用；孔、拔模与倒扣不可靠，3D 型腔按盒形降级。',
  '- DXF：复用 planb-cadquery 的图纸解析（视图切分 + 比例标定），取主视图闭合外轮廓与圆孔；厚度需参数或图纸文字解析。',
  '- DWG：先转 DXF（ODA File Converter 优先，LibreDWG 仅质量门禁通过时），转换失败会明确报错。',
  '- PDF：自动提取图框内主视图（PDF 优先同目录配套 DWG/DXF 的几何；纯 PDF 矢量为实验路径）。',
  '- 2D 图纸没有厚度就不会有真实 3D：默认按 2.5 mm 假设并在报告与 warnings 中标明，交付前必须让用户确认。',
  '',
  '## 2. 选项（mold_scheme_generate）',
  '',
  '- material：产品塑料，默认 ABS；影响收缩率、壁厚/拔模规则、型腔压力与推荐浇口。',
  '- cavityCount：0=自动（订单量 ≥ 30 万倾向 4/8 腔，≥ 8 万倾向 2/4 腔，再受锁模力与模架容量约束）。',
  '- gateType：auto/side/pin-point/hot-runner；多腔小件默认点浇口，大批量/透明件建议热流道。',
  '- moldBaseSeries：auto/LKM-ACI（大水口）/LKM-AII/LKM-DCI（细水口）/FUTABA-SB。',
  '- precision：standard/precision/high，影响加工工时、检测与钢料选择。',
  '- quantity：订单件数，默认 50000；影响腔数与摊销。',
  '- region：shenzhen/dongguan/suzhou/ningbo/qingdao/chengdu/chongqing/other，影响工时费率；默认取插件配置。',
  '- machining：standard/fast（加急会缩短交期并提高费率）。',
  '- trialShots：试模射出次数，默认 200；toleranceGrade：normal/fine。',
  '- hotRunner / slider / insertMode / machineTonnageT：可显式覆盖自动决策；hotRunner=true 会生成分流板/热喷嘴/阀针/热浇口套实体并切除模板。',
  '- draftCompensation（默认 true）/ draftAngleDeg（0=材料最小角，0–5°）：对分型面上/下半的平面侧壁做拔模补偿；圆柱/曲面不自动拔模，失败回退并写 warnings。',
  '- detail：几何精细度。machining（默认）生成加工级装配：模板开框/孔系/冷却钻孔/浇注切除、标准件实体、XCAF 命名着色 STEP、逐件 STEP、HLR 加工图（DXF 含真实 DIMENSION）与干涉/间隙报告，耗时较长（典型 1–4 分钟）；schematic 生成快速示意装配与示意图纸（约 10–20 秒）。',
  '- build2d / build3d / buildPdf：控制 2D 图纸、3D 装配与 PDF/PNG 转换，默认全开。',
  '',
  '## 3. 输出（工作区 mold/<name>/）',
  '',
  '- <name>.mold：交互方案 JSON（schema planb-mold/scene/v1），右侧预览：概览 / 3D / 2D 图纸 / 制造（加工计划与干涉逐对明细）/ BOM / 工艺 / 报价 / 风险。',
  '- report.json：全量结构化报告；scheme.md：方案说明书；report.html：自包含报告；process.md：工艺卡；quote.md：报价单；rfq.md：供应商询价包（BOM/费用摘要、技术/交付要求、报价口径）。',
  '- bom.csv、standard-parts.csv、process.csv、quote.csv。',
  '- drawings/01-mold-assembly、02-cavity-insert、03-core-insert、04-ejector-layout、05-cooling：DXF + SVG，Python 可用时另出 PDF/PNG。',
  '- 3d/mold-assembly.step（detail=machining 时为 XCAF 命名/着色装配）、.stl、isometric.svg（真实 HLR 可见线）。',
  '- 3d/machining-plan.json、3d/parts-manifest.json、3d/parts/<id>.step（逐件 STEP）、3d/assembly-report.json（加工特征与干涉/间隙检查）、3d/preview-meshes.json（受三角预算限制的预览网格）。',
  '- drawings/report.json（HLR 视图数、DIMENSION 数、实体数、耗时）。',
  '- input/analysis.json、input/input-report.md、input/product-mesh.json、input/product.step（有实体产品时）。',
  '- cae/cae-report.json（schema planb-mold/cae/v1）、cae/README.md、cae/calculix/job.inp（run=true 时另有 .dat/.frd/日志）、cae/openfoam/<case>/（system/constant/0、process.json、run-openfoam.sh）。',
  '',
  '## 4. 数据口径',
  '',
  '- 模架：龙记 LKM ACI/AII/DCI 与双叶 FUTABA SB 常用规格（150×150 到 500×600），价格是 2024–2025 国内参考区间。',
  '- 标准件：导柱/导套/回针/顶针/弹簧/内六角螺钉/销钉/吊环/定位圈/浇口套/水嘴/堵头/热流道/滑块组件，均带参考单价与标准号（GB/T 4169 系列等）。',
  '- 材料：产品塑料（ABS/PP/PC/PA66/POM/PBT/PMMA/PE/PS/PVC/TPE/PA6-GF30）与模具钢（P20/718H/NAK80/S136/H13/2316/8407 等）。',
  '- 工艺与费率：按设计、备料、加工、热处理、表面、装配、试模、验收分阶段，工时随尺寸/腔数/精度/镶件数变化；费率按地区配置。',
  '- 报价 = 设计 + 材料 + 标准件 + 加工工时 + 热处理/表面 + 试模 + 管理费 + 风险储备 + 利润 + 税；敏感性覆盖腔数、精度、数量；estimateRange 低/典型/高由选项、设计、工艺与目录完整度确定性推导，confidence 反映证据完整度，不是命中概率。',
  '',
  '## 5. 工作流',
  '',
  '1. 迁移/上传图纸到工作区（或在已有工作区路径）。',
  '2. mold_input_analyze → 核对产品尺寸、材料、壁厚、孔与 DFM 风险；2D 图必须确认厚度。',
  '3. mold_scheme_generate → 全链路产物；把腔数/模架/浇口/交期/总价与假设写进回答。',
  '4. 用户改设计/补出图/重报价时分别用 mold_3d_build / mold_2d_drawings / mold_quote，不要整条链重跑。',
  '5. 交付：.mold + scheme.md + 主要 2D DXF + 3D STEP + 报价单一次 present。',
  '6. 需要 CAE 时在已有方案上调用 mold_cae：默认只导出 CalculiX deck 与 openInjMoldSim/OpenFOAM case；run=true 且本机有 ccx 时才实跑并解析结果，没有求解器就只导出并标 solver-missing。',
  '',
  '## 6. 能力边界（必须如实转述）',
  '',
  '- 模具类型只覆盖单色热塑性注塑模；压铸模、冲压模、吹塑/吸塑、双色/包胶与叠模不在范围内。',
  '- 分型面、浇口位置、冷却与顶出是规则化启发式设计，不是模流/结构仿真结果；没有填充、保压、翘曲、冷却时间与应力分析。',
  '- detail=machining 的 2D 图纸使用真实 HLR 投影与 DXF DIMENSION 实体，但公差带只是按精度等级的参考文本，不是经审签的正式模具图，不能直接下发加工。',
  '- detail=schematic 的 3D 装配是盒体示意；machining 会真实开框/钻孔/切冷却与浇注，但仍不含螺纹、公差与热处理变形；布尔失败会逐级降级为盒形凹腔。',
  '- 报价是参数化估算：钢价、标准件价格、工时与费率均为参考区间，不是厂商报价单；实际价格随地区、供应商、精度与交期波动。',
  '- detail=machining 只覆盖几何加工级（开框/孔/冷却钻孔/浇注切除/标准件/干涉间隙/HLR 图纸）；模流（填充/保压/冷却/翘曲）、真实接触/回弹、电极、CAM 刀路、GD&T 公差分配均未实现，需要专业 CAE 软件与工程师复核，不能声称“可直接开模”。',
  '- mold_cae 是研究级 CAE 接口：CalculiX 只做热-弹性趋势（简化温度场与三点约束，不做真实接触/材料非线性/模流耦合），OpenFOAM/openInjMoldSim 只导出 case 骨架；结果不能替代 Moldflow/Moldex3D 或产线签核。',
  '- 拔模补偿只对平面侧壁自动应用，圆柱/曲面/复杂齿形需模具厂补；齿轮等非均匀收缩件不能只靠整体 scaleFactor。',
  '- 滑块/斜顶几何与部件已生成，但自动倒扣识别只覆盖侧向孔等有限特征，复杂抽芯机构仍可能不触发，需要人工确认。',
  '- 干涉检查是设计意图分类（contact/guided/fastener/cooling/slide/product/clear）加容差判定，不是严格碰撞仿真；无法判定的 pair 进 needsReview，需人工复核。',
  '- 没有试模与模流/翘曲/寿命校核；CAE 只有研究级 CalculiX 热-弹性趋势与 openInjMoldSim/OpenFOAM case 骨架，不是结构强度或模流签核；凡涉及安全、量产可行性、模具寿命的结论必须由用户/模具厂复核。',
  '- 未检测到 Python 环境时：方案/BOM/工艺/报价/2D DXF/SVG/.mold 仍生成，3D STEP/STL 与 PDF/PNG 跳过并给出警告。',
  '',
  '## 7. 失败与降级',
  '',
  '- 输入无法解析：返回明确中文错误（缺依赖/缺 ODA/图纸无闭合轮廓），不要连续重试同一输入。',
  '- 2D 厚度缺失：按 2.5 mm 假设并标注，回答里必须列出。',
  '- 3D 布尔失败：降级盒形凹腔并写 warnings；STEP 仍导出。',
  '- Python 缺失：分析 3D 输入会失败；2D/STL 走降级路径，报价与方案仍可完成。',
  '',
  '## 8. 工艺可行性闸门（生成前判定，不建议的产品不生成）',
  '',
  '可以做（suitable）：常规单色热塑性注塑件——材料在支持列表内、最大边 <= 600 mm、单件 <= 8000 g、壁厚 0.25–25 mm、倒扣 <= 6、订单 >= 100 件、单实体。',
  '有条件通过（conditional）：齿轮/蜗轮/齿条（齿形收缩与精度需专项）、高精度、薄壁 0.25–0.8 mm、厚壁、细孔/深孔、倒扣 3–6、小批量 100–1000 件、2D 厚度为 2.5 mm 假设、材料未提供/未确认。',
  '不建议（not-recommended，直接拒绝且不生成方案文件）：',
  '- 材料非热塑性塑料：钢/铁/铝/铜/合金/压铸、橡胶硅胶、热固性（环氧/酚醛）、陶瓷/玻璃、碳纤维/木材/纸张；',
  '- 产品类型：轴/销/套等回转机加工件、钣金/冲压件、瓶/桶等中空容器、管材/型材、薄膜/片材、密封件/垫片、电子件/PCB/嵌件组件、多零件装配体；',
  '- 几何/规模：最大边 > 600 mm（超标准模架）、微型件（最大边 <4 mm 或体积 <40 mm³ 或重量 <0.05 g）、单件 >8000 g、最小壁厚 <0.25 mm、平均壁厚 >25 mm、倒扣 >6；',
  '- 订单 <100 件（开模不经济）。',
  '替代工艺示例：金属→CNC/滚齿/粉末冶金/锻造/压铸；钣金→冲压/折弯/激光；瓶桶→吹塑；管材→挤出；薄膜→吹膜/热成型；密封件→橡胶模压/LSR；装配体→拆件分别开模；微型件→微注塑/精密机加工/3D 打印；小批量→CNC/3D 打印/快速模。',
  'productType 参数：auto/general/gear/shaft/sheet-metal/bottle/tube/film/seal/electronics/assembly；不确定传 auto。',
  '拒绝时工具返回 ok:false，错误信息包含原因、替代工艺与“未生成任何模具方案文件”；不要把拒绝改写成“已生成”。',
  '',
  '## 9. CAE（研究级，mold_cae）',
  '',
  '- 参数：scheme（.mold 或 report.json）、solver（calculix/openfoam/both，默认 both）、run（默认 false）、meshSizeMm（2–10，默认 4）、temperatureDropK（默认 180）、gradientK（默认 20）、timeoutSeconds（默认 300）、overwrite（默认 true）。',
  '- CalculiX：gmsh 从方案 input/product.step 生成 C3D4 体网格（设计目标 < 30000 节点；缺 STEP 时用包围盒代表实体并警告），写 cae/calculix/job.inp（*NODE、*ELEMENT TYPE=C3D4 ELSET=EALL、*SOLID SECTION、*INITIAL CONDITIONS TYPE=TEMPERATURE、三点约束、*STEP *STATIC、*TEMPERATURE 节点温度（模温 + 沿 Z 的 gradientK）、*NODE PRINT U、*EL PRINT S、*NODE FILE U、*EL FILE S）；run=true 且探测到 ccx 时真实求解并解析 .dat/.frd 得最大位移/最大 von Mises/温度范围，解析失败标 results.source=none，不伪造数值。',
  '- OpenFOAM/openInjMoldSim：导出 product.stl 到 case/constant/triSurface、system（controlDict application openInjMoldSim、fvSchemes、fvSolution、blockMeshDict、snappyHexMeshDict）、constant（thermophysicalProperties）、0/T、0/U、0/p、0/alpha.water、process.json 与 run-openfoam.sh；本机没有 OpenFOAM/openInjMoldSim 时只导出 case，status=solver-missing 并明确“未实跑”。',
  '- 材料默认 ABS 参考参数：E=2300 MPa、ν=0.35、α=8e-5/K、ρ=1.05e-9 t/mm³；cae-report 记录 materialId、youngMPa、poisson、alphaPerK、densityTPerMm3、meltTempC、moldTempC、gradientK。',
  '- 输出写 report.cae、.mold scene.manufacturing.cae、报告「CAE 分析（研究级）」章节与制造页 CAE 卡；求解器缺失/未实跑时卡片明确标注，不显示假数值。',
  '- 边界：研究/筛选级能力，不是 Moldflow/Moldex3D，不能替代产线签核；材料、网格、边界与接触设置需专业 CAE 工程师复核。',
].join('\n')
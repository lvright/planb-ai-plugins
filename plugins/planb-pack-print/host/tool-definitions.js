/**
 * 包装印刷工程工具的 JSON Schema 与 Agent 参考文本。
 *
 * 工具定义是模型规划任务的唯一数据字典；盒型、材料、纸张、工艺与价格都以
 * data/*.json 与 catalog.js 为准，不在提示词里重复硬编码。
 */

const REFERENCE_DESCRIPTION = '查看 planb-pack-print 插件的能力范围、盒型/材料/纸张/工艺口径、输入参数、产物清单、工作流与能力边界。开始包装印刷任务前先调用一次。'

const CATALOG_DESCRIPTION = '查询包装印刷数据目录：盒型结构、结构数据模型库（标准/尺寸基准/特征参数）、纸板材料、开纸规格（全张/对开/四开）、印刷方式、表面整饰、地区费率。返回 id、规格、价格区间与适配约束；不确定材料或工艺时先查目录，不要凭记忆编造克重、纸价或版费。'

const GENERATE_DESCRIPTION = '按盒型与尺寸一次生成完整包装印刷方案：参数化刀模图（SVG/DXF）、折叠树与折盒动画数据、折合状态 3D 模型（OBJ/STL）、拼版与开纸方案、印刷工艺与表面整饰、BOM、工序路线、成本报价、报告与 .pack 交互预览。支持 RTE/STE 插口盒、封套、瓦楞 RSC 开槽箱、浅盘/托盘；缺参数时按盒型默认尺寸与材料生成并在报告中列出假设。几何由 data/structures.json 结构模型库驱动；可用 layoutMode=auto/rect/nest 选择矩形或异形排样；生成前会校验尺寸范围、材料家族、纸板承重与拼版可行性；不会用不合规的输入硬生成。报价为规则估算，不是供应商报价单。'

const IMPOSITION_DESCRIPTION = '按已有 .pack 方案重算拼版与开纸：可调整订单量、开纸规格、拼版留边/咬口/出血/间距、是否允许旋转、印刷方式；重新计算 ups、利用率、净张数、含损耗张数、开纸刀数与拼版标记，并更新 .pack、拼版 SVG/DXF、开纸图与报价。不改变盒型尺寸与材料。'

const QUOTE_DESCRIPTION = '按已有 .pack 方案重算报价：可调整订单量、地区费率、印刷方式、颜色数、表面整饰与备注；重新计算材料/印刷/整饰/刀模/版费/工时/包装/运费/管理/利润/税，输出报价单与成本明细，并更新 .pack 报价页。不改变盒型、拼版与工艺路线中的几何参数。'

const EXPORT2D_DESCRIPTION = '按已有 .pack 方案重建 2D 文件：刀模展开图、拼版图与开纸图，输出 SVG/DXF（刀模图另含 PDF 前置的 1:1 mm 坐标与图层）；同时刷新 .pack 里的图纸预览数据。适合修改标题栏/标注策略或重新导出给刀模厂时使用。'

const EXPORT3D_DESCRIPTION = '按已有 .pack 方案重建 3D 模型：从折叠树与刀模几何重新生成完全折合状态的 OBJ/STL，并刷新 .pack 中的折叠数据与尺寸校验。OBJ/STL 是网格模型，不含 STEP/B-Rep 与装配约束。'

export const REFERENCE = `# 包装印刷工程（planb-pack-print）

## 1. 能力范围
- 盒型：反向插口盒 RTE、正向插口盒 STE、封套 sleeve、瓦楞开槽箱 RSC、浅盘/托盘 tray。
- 由长/宽/高、纸板、订单量一次生成刀模展开图、折叠树、3D 模型、拼版/开纸、印刷工艺、BOM、工序与报价。
- 输出 .pack 交互预览：概览 / 3D 折叠 / 2D 刀模 / 拼版开纸 / 印刷工艺 / BOM / 报价 / 风险。
- 3D 模型为 OBJ/STL 网格；折盒动画是刚体折叠示意，不做纸张回弹、粘胶固化、压痕回弹与跌落仿真。
- 2D 图为参数化工程示意图：1:1 mm 坐标、刀线/压痕/出血/尺寸标注/标题栏，可给刀模厂做初稿，但必须经结构工程师复核。
- 报价是规则估算（材料/版费/工时/整饰/刀模/运费/管理利润税），不是厂商报价单，实际价格随地区、供应商、批量与交期波动。

## 2. 盒型与尺寸口径
| id | 名称 | 尺寸口径 | 适用 |
| --- | --- | --- | --- |
| rte | 反向插口盒 | 长 L × 宽 W × 高 D（外尺寸，mm） | 折叠纸盒，上下插口反向 |
| ste | 正向插口盒 | 长 L × 宽 W × 高 D（外尺寸，mm） | 折叠纸盒，上下插口同向 |
| sleeve | 封套 | 长 L × 宽 W × 高 D（外尺寸，mm） | 上下开口套筒 |
| rsc | 瓦楞开槽箱 | 长 L × 宽 W × 高 D（外尺寸，mm） | 运输箱，长/短摇盖 |
| tray | 浅盘 / 托盘 | 长 L × 宽 W × 高 D（外尺寸，mm） | 开口托盘、展示内衬、天地盖地盒 |

L 是正面宽度，W 是盒体深度，D 是盒高。默认材料：折叠纸盒 SBS-350，瓦楞箱 CORR-B。纸板厚度来自材料 caliperMm，不单独作为价格参数（换厚度请换材料 id）。

## 2.1 结构数据模型库
- data/structures.json 为每个盒型登记标准/参考结构、尺寸基准、面板顺序、闭合方式和毫米级特征参数（粘口、插口深、插舌宽/折入角、防尘翼、摇盖、墙板）。
- 结构参考：RTE = FEFCO 0211 reverse tuck end；STE = FEFCO 0210 straight tuck end；RSC = FEFCO 0201 regular slotted container；sleeve/tray 为通用折叠结构。标准名仅作结构参考，不代表标准原文或认证。
- 几何层只消费 host/structure-library.js 解析后的毫米参数；粘口斜切、插舌宽/折入角、防尘翼深度/内缩/斜角、RSC 摇盖深度均由库驱动。
- 查询：pack_catalog({ category: 'structures' })；报告与预览“结构数据模型”卡会显示标准、来源、尺寸基准和关键参数。
- 尺寸默认外尺寸；FEFCO 常用内尺寸口径的产品需要另行换算/标注，批量前必须按实物与刀模厂图纸复核。

## 3. 材料目录
- 折叠纸盒：SBS-250/300/350/400、FBB-300/350、CCNB-350、KRAFT-300、RECYCLED-300；克重 250–400 g，厚度 0.30–0.48 mm。
- 瓦楞：CORR-E（1.5 mm）、CORR-B（3.0 mm）、CORR-C（4.0 mm）、CORR-BC（7.0 mm）；楞向与边压/耐破参数见 data/materials.json。
- 材料家族必须与盒型匹配；不匹配会拒绝生成，不会偷偷换材料继续算。

## 4. 开纸与拼版
- 开纸 parent：大度全张 889×1194、正度全张 787×1092、特度全张 965×1194；可切 full/half/quarter 印刷用纸；瓦楞有 1200×2400、1400×2200、1600×2400 全张；数码另有 SRA3 320×450。
- 拼版按含出血/间距的单元计算 ups；同时评估纹向（折叠纸盒纹向沿盒高方向，瓦楞楞向见 data/sheets.json）与印刷机最大纸张；返回利用率、净张数、含损耗张数、开纸刀数与切纸说明。
- layoutMode：auto 自动比较矩形拼版与异形排样；rect 只用矩形网格；nest 按刀模真实轮廓做栅格碰撞嵌套（支持 0/90/180/270°、纹向和出血间距），适合插口翼/防尘翼/浅盘墙等异形轮廓。异形排样是启发式，不保证全局最优。
- 默认出血 3 mm（瓦楞 5 mm）、安全线 5 mm、间距 3 mm、咬口 10 mm（瓦楞 12 mm）、留边 8 mm；可用参数覆盖。

## 5. 印刷与整饰
- offset 单张胶印：300 件以上，四色/专色，版费+过版纸+调机；适合折叠纸盒。
- digital 数字印刷：1–500 件打样/小批量，无版费，适合 SRA3；专色/大面积实地色差需签样。
- flexo 柔性版：瓦楞箱大批量，水性墨，联线开槽/模切；通常单面印刷。
- 表面整饰：哑膜/光膜、水性上光、局部 UV、烫金、击凸、开窗贴膜；按材料家族过滤。
- 工艺路线：印前检查/制版/印刷/表面整饰/模切压痕/糊盒/检验包装（折叠盒）；瓦楞为印前/制版/印刷/开槽模切/粘箱打捆/检验包装。

## 6. 工具与产物
- pack_reference：本参考。
- pack_catalog：查盒型/材料/纸张/印刷/整饰/费率。
- pack_scheme_generate：一次生成全套（.pack、scheme.md、report.html、report.json、刀模 SVG/DXF、拼版 SVG/DXF、开纸 SVG、OBJ/STL、BOM/工序/报价 CSV）。
- pack_imposition_replan：重算拼版与开纸，更新 .pack 与报价。
- pack_quote：重算报价。
- pack_2d_export：重建 2D 图纸。
- pack_3d_export：重建 OBJ/STL 3D 模型。
- pack_svg_import：上传 SVG 刀版，识别刀线/压痕/特殊工艺图层，输出工艺预检、每层 process-*.svg/.dxf 分色图、2D 拼版与 .pack 预览（无 3D 折叠树）。
- 默认输出目录：工作区 pack/<name>/；素材文件均在方案目录内，便于整包交付。

## 7. 工作流
1. 用户给出参数化盒型/尺寸/数量/材料/颜色/整饰；缺省先按盒型默认值生成并列出假设。若用户上传 SVG 刀版，改用 pack_svg_import（path、material、quantity、layoutMode）。
2. 不确定材料或纸价时先 pack_catalog。
3. pack_scheme_generate 生成全套，检查输出中的拼版 ups、纸张、印刷方式、报价与风险；SVG 方案检查 analysis/svg-analysis.md 的 verdict 与 findings。
4. 需要改拼版/数量/报价时分别调用 pack_imposition_replan / pack_quote；需要重出图时用 pack_2d_export / pack_3d_export。
5. 交付时一次 present .pack + scheme.md + 刀模 DXF + 拼版/开纸 SVG + 3D STL/OBJ（参数化）；SVG 方案另附 analysis/svg-analysis.md 与 process-* 工艺分色图；说明估算边界。

## 8. 能力边界
- 不做结构强度/堆码/边压/耐破仿真，也不做运输包装测试；瓦楞 ECT/耐破仅作为材料参数展示。
- 不做印刷色彩管理/打样/墨量精确计算，不含专色墨调配、G7/ISO 12647 认证与合同签样。
- 不做模切刀模的桥位/弹片/清废结构设计，不做糊盒机参数与粘胶量仿真。
- SVG 上传只支持常规矢量刀版，文字需转曲、图片需转矢量；不执行 SVG 脚本；特殊工艺图层按名称/颜色识别，需印前复核。
- 2D 拼版做轮廓级重叠/越界自检，但不替代机台咬口、刀模、纸张与打样验证。
- 3D 折叠为运动学示意，没有纸张材料非线性、回弹、压痕恢复与碰撞检测。
- 不支持异形盒、天地盖、抽屉盒、自动底、锁底、飞机盒、软包装、标签与书刊装订；这些需要独立结构库或人工设计。
- 报价按参考费率估算，不含模具/刀模修改、打样费、专色墨费、加急费与运输保险；以供应商正式报价为准。
`

const STYLE_PROPERTIES = {
  style: { type: 'string', enum: ['rte', 'ste', 'sleeve', 'rsc', 'tray'], description: '盒型 id；默认取插件配置 defaultStyle（rte）。' },
  lengthMm: { type: 'number', description: '盒长 L（mm）；省略取盒型默认值。默认按外尺寸处理，sizeBasis=inside 时按内尺寸加纸厚换算。' },
  widthMm: { type: 'number', description: '盒宽 W（mm）；省略取盒型默认值。默认外尺寸。' },
  depthMm: { type: 'number', description: '盒高 D（mm）；省略取盒型默认值。默认外尺寸。' },
  sizeBasis: { type: 'string', enum: ['outside', 'inside'], description: '尺寸基准：outside（默认，外尺寸）或 inside（内尺寸，按纸厚加回 2t 后生成刀模/3D）。' },
  material: { type: 'string', description: '纸板 id，如 SBS-350、FBB-300、CCNB-350、CORR-B、CORR-BC；必须与盒型家族匹配。' },
  quantity: { type: 'number', description: '成品订单量（件），默认 5000（折叠盒）/2000（瓦楞箱）。' },
  colors: { type: 'number', description: '印刷色数（含 CMYK 工艺色），折叠盒默认 4、瓦楞默认 1；范围 0–8。' },
  spotColors: { type: 'array', items: { type: 'string' }, description: '专色名称数组，如 PANTONE 185 C、PANTONE 877 C；最多 6 个。' },
  printMethod: { type: 'string', enum: ['auto', 'offset', 'digital', 'flexo'], description: '印刷方式；auto 按订单量/材料/纸张自动选择。' },
  printSides: { type: 'number', enum: [1, 2], description: '印刷面数，默认 1；瓦楞固定单面。' },
  finishings: { type: 'array', items: { type: 'string', enum: ['laminate-matte', 'laminate-gloss', 'varnish-water', 'uv-spot', 'foil-stamp', 'emboss', 'window-patch'] }, description: '表面整饰 id 数组；按材料家族过滤。' },
  region: { type: 'string', description: '地区费率 id：shenzhen/dongguan/suzhou/ningbo/qingdao/chengdu/chongqing/other。' },
  bleedMm: { type: 'number', description: '出血 mm，默认 3/5（折叠盒/瓦楞），范围 1–10。' },
  safeMm: { type: 'number', description: '安全线 mm，默认 5，范围 2–20。' },
  gapMm: { type: 'number', description: '拼版间距 mm，默认 3/4，范围 1–20。' },
  marginMm: { type: 'number', description: '拼版四周留边 mm，默认 8，范围 3–30。' },
  gripMm: { type: 'number', description: '咬口 mm，默认 10/12，范围 5–30。' },
  allowRotate: { type: 'boolean', description: '拼版时是否允许盒型旋转 90°（可能牺牲纹向），默认 false。' },
  sheetParent: { type: 'string', description: '指定开纸 parent id（dadou/zhengdu/tedu/sra3/corr-1200/corr-1400/corr-1600），auto 为自动选择。' },
  layoutMode: { type: 'string', enum: ['auto', 'rect', 'nest'], description: '排版方式：auto 在矩形拼版与异形排样间自动选择；rect 只用矩形 ups 网格；nest 按刀模实际轮廓嵌套（支持 0/90/180/270°、纹向与出血间距）。' },
  grain: { type: 'string', enum: ['auto', 'flatX', 'flatY'], description: '纹向/楞向约束；auto 按盒型默认。' },
  inkCoveragePct: { type: 'number', description: '平均 ink coverage 覆盖比例（5–100），省略按印刷方式默认值估算。' },
  notes: { type: 'string', description: '写入方案与报价的备注。' }
}

export const TOOL_REFERENCE = {
  name: 'pack_reference',
  description: REFERENCE_DESCRIPTION,
  parameters: {
    type: 'object',
    properties: {
      section: { type: 'string', enum: ['overview', 'styles', 'materials', 'imposition', 'printing', 'outputs', 'workflow', 'boundaries'], description: '章节；默认 overview（全部）。' },
    },
    additionalProperties: false,
  },
}

export const TOOL_CATALOG = {
  name: 'pack_catalog',
  description: CATALOG_DESCRIPTION,
  parameters: {
    type: 'object',
    properties: {
      category: { type: 'string', enum: ['styles', 'boards', 'sheets', 'print-methods', 'finishings', 'regions'], description: '类别；省略时返回全部类别摘要。' },
      family: { type: 'string', enum: ['folding-carton', 'corrugated'], description: '按盒型家族过滤材料/纸张/印刷方式/整饰。' },
      keyword: { type: 'string', description: '在 id/名称/说明里模糊匹配的关键词，如 SBS、350、E 楞、哑膜。' },
      limit: { type: 'number', description: '返回条数上限，默认 30，最大 80。' },
    },
    additionalProperties: false,
  },
}

export const TOOL_GENERATE = {
  name: 'pack_scheme_generate',
  description: GENERATE_DESCRIPTION,
  parameters: {
    type: 'object',
    properties: {
      name: { type: 'string', description: '方案名与输出目录 pack/<name>/，默认按盒型与时间生成。' },
      overwrite: { type: 'boolean', description: '同名输出目录已存在时是否覆盖，默认 false。' },
      ...STYLE_PROPERTIES,
    },
    additionalProperties: false,
  },
}

export const TOOL_IMPOSITION = {
  name: 'pack_imposition_replan',
  description: IMPOSITION_DESCRIPTION,
  parameters: {
    type: 'object',
    properties: {
      scheme: { type: 'string', description: '工作区内 .pack 方案文件或 report.json 路径。' },
      quantity: { type: 'number', description: '覆盖订单量。' },
      sheetParent: { type: 'string', description: '指定开纸 parent id，auto 自动。' },
      layoutMode: { type: 'string', enum: ['auto', 'rect', 'nest'], description: '覆盖排版方式。' },
      printMethod: { type: 'string', enum: ['auto', 'offset', 'digital', 'flexo'], description: '覆盖印刷方式。' },
      allowRotate: { type: 'boolean', description: '覆盖是否允许旋转拼版。' },
      bleedMm: { type: 'number', description: '覆盖出血 mm。' },
      gapMm: { type: 'number', description: '覆盖拼版间距 mm。' },
      marginMm: { type: 'number', description: '覆盖留边 mm。' },
      gripMm: { type: 'number', description: '覆盖咬口 mm。' },
      region: { type: 'string', description: '覆盖地区费率。' },
      overwrite: { type: 'boolean', description: '是否覆盖旧文件，默认 true。' },
    },
    required: ['scheme'],
    additionalProperties: false,
  },
}

export const TOOL_QUOTE = {
  name: 'pack_quote',
  description: QUOTE_DESCRIPTION,
  parameters: {
    type: 'object',
    properties: {
      scheme: { type: 'string', description: '工作区内 .pack 方案文件或 report.json 路径。' },
      quantity: { type: 'number', description: '覆盖订单量。' },
      region: { type: 'string', description: '覆盖地区费率 id。' },
      printMethod: { type: 'string', enum: ['auto', 'offset', 'digital', 'flexo'], description: '覆盖印刷方式。' },
      colors: { type: 'number', description: '覆盖印刷色数。' },
      spotColors: { type: 'array', items: { type: 'string' }, description: '覆盖专色数组。' },
      finishings: { type: 'array', items: { type: 'string' }, description: '覆盖表面整饰数组。' },
      note: { type: 'string', description: '写入报价单的备注。' },
      overwrite: { type: 'boolean', description: '是否覆盖旧报价，默认 true。' },
    },
    required: ['scheme'],
    additionalProperties: false,
  },
}

export const TOOL_EXPORT2D = {
  name: 'pack_2d_export',
  description: EXPORT2D_DESCRIPTION,
  parameters: {
    type: 'object',
    properties: {
      scheme: { type: 'string', description: '工作区内 .pack 方案文件或 report.json 路径。' },
      includeCutting: { type: 'boolean', description: '是否同时输出开纸图，默认 true。' },
      overwrite: { type: 'boolean', description: '是否覆盖旧图纸，默认 true。' },
    },
    required: ['scheme'],
    additionalProperties: false,
  },
}

export const TOOL_EXPORT3D = {
  name: 'pack_3d_export',
  description: EXPORT3D_DESCRIPTION,
  parameters: {
    type: 'object',
    properties: {
      scheme: { type: 'string', description: '工作区内 .pack 方案文件或 report.json 路径。' },
      formats: { type: 'array', items: { type: 'string', enum: ['obj', 'stl'] }, description: '输出格式，默认 obj/stl。' },
      overwrite: { type: 'boolean', description: '是否覆盖旧模型，默认 true。' },
    },
    required: ['scheme'],
    additionalProperties: false,
  },
}

const SVG_IMPORT_DESCRIPTION = '解析工作区内的 SVG 刀版图纸并生成完整包装工艺方案：识别 mm 单位、画布/viewBox、刀线/压痕/齿线/出血与烫金/UV/击凸/开窗等特殊工艺图层；做闭合轮廓、开放线、极短线段、工艺越界与单位风险预检；输出刀模图、工艺分色图（每层 SVG/DXF）、拼版/开纸图（可矩形或异形排样）、分析报告与 .pack 预览。上传 SVG 只提供 2D 刀版，没有 3D 折叠树，3D 页签会提示仅 2D；盒高参数只用于报价面积估算，不代表真实盒高。工艺图层按名称/颜色识别，正式生产前需印前与刀模工程师复核。'

export const TOOL_SVG_IMPORT = {
  name: 'pack_svg_import',
  description: SVG_IMPORT_DESCRIPTION,
  parameters: {
    type: 'object',
    properties: {
      path: { type: 'string', description: '工作区内 SVG 刀版路径。支持 path/polyline/polygon/line/rect/circle/ellipse、group transform、class/id/inkscape:label 图层。' },
      name: { type: 'string', description: '方案名与输出目录 pack/<name>/，默认取 SVG 文件名。' },
      material: { type: 'string', description: '纸板 id；省略取插件默认材料。' },
      quantity: { type: 'number', description: '成品数量，默认 1000。' },
      depthMm: { type: 'number', description: '仅用于报价面积估算的盒高 mm；2D SVG 无真实盒高，默认按展开高度的 10% 估算并写警告。' },
      colors: { type: 'number', description: '印刷色数，默认 4。' },
      spotColors: { type: 'array', items: { type: 'string' }, description: '专色名称。' },
      finishings: { type: 'array', items: { type: 'string' }, description: '表面整饰 id。' },
      region: { type: 'string', description: '地区费率 id。' },
      printMethod: { type: 'string', enum: ['auto', 'offset', 'digital', 'flexo'], description: '印刷方式。' },
      layoutMode: { type: 'string', enum: ['auto', 'rect', 'nest'], description: '排版方式；上传异形刀版建议 nest。' },
      sheetParent: { type: 'string', description: '指定开纸规格，auto 自动。' },
      bleedMm: { type: 'number', description: '出血 mm，默认 3。' },
      safeMm: { type: 'number', description: '安全线 mm，默认 5。' },
      gapMm: { type: 'number', description: '拼版间距 mm，默认 3。' },
      marginMm: { type: 'number', description: '拼版留边 mm，默认 8。' },
      gripMm: { type: 'number', description: '咬口 mm，默认 10。' },
      unitScale: { type: 'number', description: 'mm/用户单位；SVG 无 mm 宽高时用于强制校准 1:1。' },
      allowRotate: { type: 'boolean', description: '异形排样是否允许 90/270° 旋转，默认 true。' },
      overwrite: { type: 'boolean', description: '同名输出已存在时是否覆盖，默认 false。' },
    },
    required: ['path'],
    additionalProperties: false,
  },
}

export const PACK_TOOL_DEFINITIONS = {
  reference: TOOL_REFERENCE,
  catalog: TOOL_CATALOG,
  generate: TOOL_GENERATE,
  imposition: TOOL_IMPOSITION,
  quote: TOOL_QUOTE,
  export2d: TOOL_EXPORT2D,
  export3d: TOOL_EXPORT3D,
  svgImport: TOOL_SVG_IMPORT,
}

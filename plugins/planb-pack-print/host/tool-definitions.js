import { STYLES, FINISHINGS, PRINT_METHODS } from './catalog.js'
/**
 * 包装印刷工程工具的 JSON Schema 与 Agent 参考文本。
 *
 * 工具定义是模型规划任务的唯一数据字典；盒型、材料、纸张、工艺与价格都以
 * data/*.json 与 catalog.js 为准，不在提示词里重复硬编码。
 */

const REFERENCE_DESCRIPTION = '查看包装印刷工程的能力范围、产品与材料、开纸与拼版、印刷与整饰口径、输入说明、交付文件、工作流程与能力边界。开始包装印刷任务前先调用一次。'

const CATALOG_DESCRIPTION = '查询包装印刷数据目录：产品结构、结构数据模型库（标准、尺寸基准、特征参数）、纸板材料、开纸规格（全张、对开、四开）、印刷方式、表面整饰、地区费率。用于确认可选结构、规格与价格口径；不确定材料或工艺时先查目录，不要凭记忆编造克重、纸价或版费。'

const GENERATE_DESCRIPTION = '生成纸盒、瓦楞箱、软包装袋、卷筒不干胶和商业印品方案，含分层刀版、成型动画、拼版、开纸或分切、工艺、成本及签样预检。袋型 lengthMm=袋面宽，depthMm=袋高，widthMm=展开底深或侧深。平面印品仅需成品 lengthMm 和 widthMm。先查包装印刷数据目录，严禁用相近模板替代未知结构。预检阻断不得投产，通过仍需实物签样。方案名请使用中文，省略时按产品类型与尺寸生成中文方案名。'

const IMPOSITION_DESCRIPTION = '按已有 .pack 方案重算拼版与开纸：可调整订单量、开纸规格、拼版留边、咬口、出血、间距、是否允许旋转、印刷方式；重新计算每张出数、利用率、净张数、含损耗张数、开纸刀数与拼版标记，并更新方案交互预览、拼版图、开纸图与报价单。不改变盒型尺寸与材料。'

const QUOTE_DESCRIPTION = '按已有 .pack 方案重算报价：可调整订单量、地区费率、印刷方式、颜色数、表面整饰与备注；重新计算材料、印刷、整饰、刀模、版费、工时、包装、运费、管理费、利润与税，输出报价单与报价明细，并更新方案交互预览中的报价页。不改变盒型、拼版与工艺路线中的几何参数。'

const EXPORT2D_DESCRIPTION = '按已有 .pack 方案重建二维图纸：刀模展开图、拼版图与开纸图，输出矢量图与交换图纸（刀模图含 1:1 毫米坐标与图层）；同时刷新方案交互预览中的图纸数据。适合修改标题栏、标注策略或重新导出给刀模厂时使用。'

const EXPORT3D_DESCRIPTION = '按已有 .pack 方案重建三维模型：从折叠树与刀模几何重新生成完全折合状态的包装盒.obj 与 包装盒.stl，并刷新方案交互预览中的折叠数据与尺寸校验。三维模型为外观网格，不含装配约束。'

export const REFERENCE = `# 包装印刷工程

## 1. 能力范围
- 盒型：反向插口盒 RTE、正向插口盒 STE、封套 sleeve、瓦楞开槽箱 RSC、浅盘/托盘 tray。
- 由长/宽/高、纸板、订单量一次生成刀模展开图、折叠树、三维模型、拼版/开纸、印刷工艺、物料清单、工序与报价。
- 输出方案交互预览：概览 / 三维折叠 / 二维刀模 / 拼版开纸 / 印刷工艺 / 物料清单 / 报价 / 风险。
- 三维模型为成型外观网格；折盒动画是刚体折叠示意，不做纸张回弹、粘胶固化、压痕回弹与跌落仿真。
- 二维图为参数化工程示意图：1:1 毫米坐标、刀线、压痕、出血、尺寸标注与标题栏，可给刀模厂做初稿，但必须经结构工程师复核。
- 报价是规则估算（材料/版费/工时/整饰/刀模/运费/管理利润税），不是厂商报价单，实际价格随地区、供应商、批量与交期波动。

## 2. 产品结构与尺寸口径
${STYLES.slice(5).map(item => '- ' + item.id + ' ' + item.name + '：' + item.description).join('\n')}

袋型 lengthMm 为袋面宽，depthMm 为袋高，widthMm 为完全展开的底深或侧深，平袋和枕袋填 0。sealMm 为单边侧封或鳍封，endSealMm 为端封，tearNotchMm 与 zipperOffsetMm 从袋口量至中心。标签与商业印品仅需成品 lengthMm、widthMm，折页按折后单页填写。
| id | 名称 | 尺寸口径 | 适用 |
| --- | --- | --- | --- |
| rte | 反向插口盒 | 长 L × 宽 W × 高 D（外尺寸，mm） | 折叠纸盒，上下插口反向 |
| ste | 正向插口盒 | 长 L × 宽 W × 高 D（外尺寸，mm） | 折叠纸盒，上下插口同向 |
| sleeve | 封套 | 长 L × 宽 W × 高 D（外尺寸，mm） | 上下开口套筒 |
| rsc | 瓦楞开槽箱 | 长 L × 宽 W × 高 D（外尺寸，mm） | 运输箱，长/短摇盖 |
| tray | 浅盘 / 托盘 | 长 L × 宽 W × 高 D（外尺寸，mm） | 开口托盘、展示内衬、天地盖地盒 |

L 是正面宽度，W 是盒体深度，D 是盒高。默认材料：折叠纸盒 SBS-350，瓦楞箱 CORR-B。纸板厚度来自材料 caliperMm，不单独作为价格参数（换厚度请换材料 id）。

## 2.1 结构数据模型库
- 结构数据模型库为每个盒型登记标准/参考结构、尺寸基准、面板顺序、闭合方式和毫米级特征参数（粘口、插口深、插舌宽与折入角、防尘翼、摇盖、墙板）。
- 结构参考：RTE = FEFCO 0211 reverse tuck end；STE = FEFCO 0210 straight tuck end；RSC = FEFCO 0201 regular slotted container；sleeve/tray 为通用折叠结构。标准名仅作结构参考，不代表标准原文或认证。
- 粘口斜切、插舌宽与折入角、防尘翼深度、内缩与斜角、瓦楞摇盖深度均由结构参数驱动；方案报告与预览会显示标准、来源、尺寸基准和关键参数。
- 可在包装印刷数据目录中查询结构模型。
- 尺寸默认外尺寸；FEFCO 常用内尺寸口径的产品需要另行换算/标注，批量前必须按实物与刀模厂图纸复核。

## 3. 材料目录
- 复合膜、标签、商业印品按软包装、标签、商业印品类别在包装印刷数据目录中查询材料。
- 折叠纸盒：SBS-250/300/350/400、FBB-300/350、CCNB-350、KRAFT-300、RECYCLED-300；克重 250–400 g，厚度 0.30–0.48 mm。
- 瓦楞：CORR-E（1.5 mm）、CORR-B（3.0 mm）、CORR-C（4.0 mm）、CORR-BC（7.0 mm）；楞向与边压、耐破参数可在材料目录查询。
- 材料家族必须与盒型匹配；不匹配会拒绝生成，不会偷偷换材料继续算。

## 4. 开纸与拼版
- 袋型和标签使用卷材，可指定 webWidthMm 卷宽与 repeatMm 版周，固定沿 Y 走料，分切线以左边为零位。
- 开纸 parent：大度全张 889×1194、正度全张 787×1092、特度全张 965×1194；可切 full/half/quarter 印刷用纸；瓦楞有 1200×2400、1400×2200、1600×2400 全张；数码另有 SRA3 320×450。
- 拼版按含出血与间距的单元计算每张出数；同时评估纹向（折叠纸盒纹向沿盒高方向，瓦楞楞向按开纸规格校验）与印刷机最大纸张；返回利用率、净张数、含损耗张数、开纸刀数与切纸说明。
- layoutMode：auto 自动比较矩形拼版与异形排样；rect 只用矩形网格；nest 按刀模真实轮廓做栅格碰撞嵌套（支持 0/90/180/270°、纹向和出血间距），适合插口翼/防尘翼/浅盘墙等异形轮廓。异形排样是启发式，不保证全局最优。
- 默认出血 3 mm（瓦楞 5 mm）、安全线 5 mm、间距 3 mm、咬口 10 mm（瓦楞 12 mm）、留边 8 mm；可用参数覆盖。

## 5. 印刷与整饰
- gravure 卷筒凹印用于复合膜袋，web-flexo 卷筒柔印和 web-digital 卷筒数码用于袋与标签。袋默认 reverse 里印，标签表印。商业印品按 offset 或 digital 计算，可选双面。
- offset 单张胶印：300 件以上，四色/专色，版费+过版纸+调机；适合折叠纸盒。
- digital 数字印刷：1–500 件打样/小批量，无版费，适合 SRA3；专色/大面积实地色差需签样。
- flexo 柔性版：瓦楞箱大批量，水性墨，联线开槽/模切；通常单面印刷。
- 表面整饰：哑膜/光膜、水性上光、局部 UV、烫金、击凸、开窗贴膜；按材料家族过滤。
- 工艺路线：印前检查/制版/印刷/表面整饰/模切压痕/糊盒/检验包装（折叠盒）；瓦楞为印前/制版/印刷/开槽模切/粘箱打捆/检验包装。

## 6. 工具与产物
- pack_reference：本参考。
- pack_catalog：查盒型/材料/纸张/印刷/整饰/费率。
- pack_scheme_generate：一次生成全套交付文件（中文方案名.pack、方案说明书.md、方案报告.html、刀模展开图.svg、刀模展开图.dxf、拼版图.svg、拼版图.dxf、开纸图.svg、包装盒.obj、包装盒.stl、物料清单.csv、工艺路线.csv、报价单.md、报价明细.csv）。
- pack_imposition_replan：重算拼版与开纸，更新方案交互预览与报价单。
- pack_quote：重算报价。
- pack_2d_export：重建二维图纸。
- pack_3d_export：重建三维模型。
- pack_svg_import：上传刀版图纸，识别刀线、压痕与特殊工艺图层，输出刀模预检报告.md、每层“特殊工艺-<层名>.svg/.dxf”分色图、拼版图与方案交互预览（无三维折叠结构）。
- 默认输出目录：工作区 pack/<中文方案名>/；所有交付文件均使用中文主文件名，方案名默认中文；内部计算文件不作为交付物。

## 7. 工作流
1. 用户给出参数化盒型、尺寸、数量、材料、颜色与整饰；缺省先按盒型默认值生成并列出假设。若用户上传刀版图纸，改用 pack_svg_import，提供图纸路径、材料、数量与排版方式。
2. 不确定材料或纸价时先 pack_catalog。
3. pack_scheme_generate 生成全套，检查输出中的每张出数、纸张、印刷方式、报价与风险；上传刀版方案检查刀模预检报告的结论与预检发现。
4. 需要改拼版/数量/报价时分别调用 pack_imposition_replan / pack_quote；需要重出图时用 pack_2d_export / pack_3d_export。
5. 交付时一次展示 <中文方案名>.pack、方案说明书.md、方案报告.html、刀模展开图.dxf、拼版图.svg、开纸图.svg、包装盒.stl 或 包装盒.obj、物料清单.csv、报价单.md 与工艺路线.csv（参数化方案）；上传刀版方案另附 刀模预检报告.md 与“特殊工艺-<层名>”工艺分色图；说明估算边界。

## 8. 能力边界
- 不做结构强度/堆码/边压/耐破仿真，也不做运输包装测试；瓦楞 ECT/耐破仅作为材料参数展示。
- 不做印刷色彩管理/打样/墨量精确计算，不含专色墨调配、G7/ISO 12647 认证与合同签样。
- 不做模切刀模的桥位/弹片/清废结构设计，不做糊盒机参数与粘胶量仿真。
- 上传只支持常规矢量刀版，文字需转曲、图片需转为矢量；特殊工艺图层按名称与颜色识别，需印前复核。
- 二维拼版做轮廓级重叠/越界自检，但不替代机台咬口、刀模、纸张与打样验证。
- 纸盒按铰链折叠，袋型按封口与折褶约束生成曲面，均为运动学示意，没有纸张材料非线性、回弹、压痕恢复与碰撞检测。
- 不支持异形盒、天地盖、抽屉盒、自动底、锁底、飞机盒与书刊装订；这些需要独立结构库或人工设计。
- 报价按参考费率估算，不含模具/刀模修改、打样费、专色墨费、加急费与运输保险；以供应商正式报价为准。
`

const ROLL_PROPERTIES = {
  webWidthMm: { type: 'number', description: '指定卷宽 mm，省略自动选卷。' },
  repeatMm: { type: 'number', description: '印刷版周 mm，必须为走料步距的整数倍。' },
}

const STYLE_PROPERTIES = {
  ...ROLL_PROPERTIES,
  printSurface: { type: 'string', enum: ['surface', 'reverse'], description: '卷材表印或里印。复合袋默认里印，标签只支持表印。' },
  sealMm: { type: 'number', description: '袋型侧封或背封单侧宽度 mm。' },
  endSealMm: { type: 'number', description: '袋口及横封宽度 mm。' },
  tearNotchMm: { type: 'number', description: '侧封袋易撕口距袋口 mm，0 关闭。' },
  zipperOffsetMm: { type: 'number', description: '拉链袋拉链中心距袋口 mm。' },
  cornerRadiusMm: { type: 'number', description: '卡片或矩形标签圆角半径 mm。' },
  pressColors: { type: 'integer', description: '印厂可用色组数，超过即阻断。' },
  maxPressWidthMm: { type: 'number', description: '实际机台最大进料幅宽 mm，预检用。' },
  minBleedMm: { type: 'number', description: '印厂最小出血 mm，预检用。' },
  style: { type: 'string', enum: STYLES.map(item => item.id), description: '包装或印品结构编号；默认取包装印刷工程设置中的默认产品结构（反向插口盒）。' },
  lengthMm: { type: 'number', description: '盒长、袋面宽或印品宽 mm；省略取盒型默认值。默认按外尺寸处理，sizeBasis=inside 时按内尺寸加纸厚换算。' },
  widthMm: { type: 'number', description: '盒宽、袋子展开褶深或平面印品成品高度 mm。' },
  depthMm: { type: 'number', description: '盒高或袋高 mm，平面印品省略；省略取盒型默认值。默认外尺寸。' },
  sizeBasis: { type: 'string', enum: ['outside', 'inside'], description: '尺寸基准：outside（默认，外尺寸）或 inside（内尺寸，按纸厚加回两侧纸厚后生成刀模与三维模型）。' },
  material: { type: 'string', description: '材料 id，如 SBS-350、FBB-300、CCNB-350、CORR-B、CORR-BC；必须与盒型家族匹配。' },
  quantity: { type: 'number', description: '成品订单量（件），默认 5000（折叠盒）/2000（瓦楞箱）。' },
  colors: { type: 'number', description: '印刷色数（含 CMYK 工艺色），折叠盒默认 4、瓦楞默认 1；范围 0–8。' },
  spotColors: { type: 'array', items: { type: 'string' }, description: '专色名称数组，如 PANTONE 185 C、PANTONE 877 C；最多 6 个。' },
  printMethod: { type: 'string', enum: ['auto', ...Object.keys(PRINT_METHODS)], description: '印刷方式；auto 按订单量/材料/纸张自动选择。' },
  printSides: { type: 'number', enum: [1, 2], description: '印刷面数，默认 1，瓦楞与卷材固定单面。' },
  finishings: { type: 'array', items: { type: 'string', enum: FINISHINGS.map(item => item.id) }, description: '表面整饰 id 数组；按材料家族过滤。' },
  region: { type: 'string', description: '地区费率 id：shenzhen/dongguan/suzhou/ningbo/qingdao/chengdu/chongqing/other。' },
  bleedMm: { type: 'number', description: '出血 mm，默认 3/5（折叠盒/瓦楞），范围 1–10。' },
  safeMm: { type: 'number', description: '安全线 mm，默认 5，范围 2–20。' },
  gapMm: { type: 'number', description: '拼版间距 mm，默认 3/4，范围 1–20。' },
  marginMm: { type: 'number', description: '拼版四周留边 mm，默认 8，范围 3–30。' },
  gripMm: { type: 'number', description: '咬口 mm，默认 10/12，范围 5–30。' },
  allowRotate: { type: 'boolean', description: '拼版时是否允许盒型旋转 90°（可能牺牲纹向），默认 false。' },
  sheetParent: { type: 'string', description: '指定开纸 parent id（dadou/zhengdu/tedu/sra3/corr-1200/corr-1400/corr-1600），auto 为自动选择。' },
  layoutMode: { type: 'string', enum: ['auto', 'rect', 'nest'], description: '排版方式：auto 在矩形拼版与异形排样间自动选择；rect 只用矩形拼版网格；nest 按刀模实际轮廓嵌套（支持 0/90/180/270°、纹向与出血间距）。' },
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
      category: { type: 'string', enum: ['styles', 'structures', 'boards', 'sheets', 'print-methods', 'finishings', 'regions'], description: '类别；省略时返回全部类别摘要。' },
      family: { type: 'string', enum: [...new Set(STYLES.map(item => item.family))], description: '按盒型家族过滤材料/纸张/印刷方式/整饰。' },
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
  name: { type: 'string', description: '方案名与输出目录 pack/<name>/，请使用中文命名；省略时按产品类型与尺寸生成中文方案名。' },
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
      scheme: { type: 'string', description: '工作区内 .pack 方案文件路径。' },
      quantity: { type: 'number', description: '覆盖订单量。' },
      ...ROLL_PROPERTIES,
      sheetParent: { type: 'string', description: '指定开纸 parent id，auto 自动。' },
      layoutMode: { type: 'string', enum: ['auto', 'rect', 'nest'], description: '覆盖排版方式。' },
      printMethod: { type: 'string', enum: ['auto', ...Object.keys(PRINT_METHODS)], description: '覆盖印刷方式。' },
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
      scheme: { type: 'string', description: '工作区内 .pack 方案文件路径。' },
      quantity: { type: 'number', description: '覆盖订单量。' },
      region: { type: 'string', description: '覆盖地区费率 id。' },
      printMethod: { type: 'string', enum: ['auto', ...Object.keys(PRINT_METHODS)], description: '覆盖印刷方式。' },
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
      scheme: { type: 'string', description: '工作区内 .pack 方案文件路径。' },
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
      scheme: { type: 'string', description: '工作区内 .pack 方案文件路径。' },
      formats: { type: 'array', items: { type: 'string', enum: ['obj', 'stl'] }, description: '输出格式，默认 obj/stl。' },
      overwrite: { type: 'boolean', description: '是否覆盖旧模型，默认 true。' },
    },
    required: ['scheme'],
    additionalProperties: false,
  },
}

const SVG_IMPORT_DESCRIPTION = '解析工作区内的刀版图纸并生成完整包装工艺方案：识别图纸单位、画布比例、刀线、压痕、齿线、出血与烫金、局部 UV、击凸、开窗等特殊工艺图层；做闭合轮廓、开放线、极短线段、工艺越界与单位风险预检；输出刀模展开图、特殊工艺分色图（每层分别出矢量图与交换图纸）、拼版图与开纸图（可矩形或异形排样）、刀模预检报告与方案交互预览。上传刀版只提供二维展开数据，没有三维折叠结构，三维页签会提示仅支持二维；盒高参数只用于报价面积估算，不代表真实盒高。工艺图层按名称与颜色识别，正式生产前需印前与刀模工程师复核。方案名请使用中文。'

export const TOOL_SVG_IMPORT = {
  name: 'pack_svg_import',
  description: SVG_IMPORT_DESCRIPTION,
  parameters: {
    type: 'object',
    properties: {
      path: { type: 'string', description: '工作区内刀版图纸路径；支持常见矢量图形、分组变换，以及按图层名或颜色区分工艺。' },
      name: { type: 'string', description: '方案名与输出目录 pack/<name>/，请使用中文命名；省略时生成中文方案名。' },
      material: { type: 'string', description: '纸板编号；省略取包装印刷工程设置中的默认材料。' },
      quantity: { type: 'number', description: '成品数量，默认 1000。' },
      depthMm: { type: 'number', description: '仅用于报价面积估算的盒高 mm；二维刀版图纸没有真实盒高，默认按展开高度的 10% 估算并提示风险。' },
      colors: { type: 'number', description: '印刷色数，默认 4。' },
      spotColors: { type: 'array', items: { type: 'string' }, description: '专色名称。' },
      finishings: { type: 'array', items: { type: 'string' }, description: '表面整饰 id。' },
      region: { type: 'string', description: '地区费率 id。' },
      printMethod: { type: 'string', enum: ['auto', ...Object.keys(PRINT_METHODS)], description: '印刷方式。' },
      layoutMode: { type: 'string', enum: ['auto', 'rect', 'nest'], description: '排版方式；上传异形刀版建议 nest。' },
      sheetParent: { type: 'string', description: '指定开纸规格，auto 自动。' },
      bleedMm: { type: 'number', description: '出血 mm，默认 3。' },
      safeMm: { type: 'number', description: '安全线 mm，默认 5。' },
      gapMm: { type: 'number', description: '拼版间距 mm，默认 3。' },
      marginMm: { type: 'number', description: '拼版留边 mm，默认 8。' },
      gripMm: { type: 'number', description: '咬口 mm，默认 10。' },
      unitScale: { type: 'number', description: '毫米/绘图单位；图纸没有毫米宽高时用于校准实际比例。' },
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

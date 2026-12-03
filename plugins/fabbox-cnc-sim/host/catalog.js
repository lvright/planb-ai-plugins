/**
 * 品牌后处理目录、三轴铣/钻刀具库与内置模板。
 *
 * 后处理只负责三轴铣削与钻孔的代码方言；品牌清单是「可生成、可核对」的示例后处理，
 * 不冒充机床厂官方认证。刀具参数是铝合金演示值，实机必须按材料/刀具/机床重新校核。
 */

/** 三轴钻铣支持的主流品牌后处理（13 个）。 */
export const BRANDS = [
  {
    id: 'fanuc',
    label: 'FANUC 0i / 31i',
    manufacturer: 'FANUC',
    family: 'iso',
    extension: 'nc',
    programNumber: 'O0001',
    workOffset: 'G54',
    cannedCycles: ['G81', 'G83'],
    toolLengthComp: 'G43 H',
    description: 'ISO 程序头 + G43 刀长补偿 + G81/G83 固定循环；0i、31i 系列通用写法。',
    notes: ['不同版本对 M 代码与高速高精指令要求不同，量产前按机床参数确认。'],
  },
  {
    id: 'siemens',
    label: 'SINUMERIK 828D / 840D',
    manufacturer: 'Siemens',
    family: 'iso',
    extension: 'mpf',
    programNumber: '_N_PART_MPF',
    workOffset: 'G54',
    cannedCycles: ['CYCLE81', 'CYCLE83'],
    toolLengthComp: 'D',
    description: 'ISO 模式：分号注释、T.. D.. M6 换刀、CYCLE81/CYCLE83 钻孔循环。',
    notes: ['CYCLE81/CYCLE83 参数位置随软件版本变化，导入前用机床仿真软件核对。'],
  },
  {
    id: 'haas',
    label: 'Haas NGC / Classic',
    manufacturer: 'Haas',
    family: 'iso',
    extension: 'nc',
    programNumber: 'O00001',
    workOffset: 'G54',
    cannedCycles: ['G81', 'G83'],
    toolLengthComp: 'G43 H',
    description: 'Haas 风格程序头、M06 换刀、G43 H 刀长补偿与 G81/G83。',
    notes: [],
  },
  {
    id: 'mitsubishi',
    label: 'Mitsubishi M80 / M70',
    manufacturer: 'Mitsubishi Electric',
    family: 'iso',
    extension: 'nc',
    programNumber: 'O0001',
    workOffset: 'G54',
    cannedCycles: ['G81', 'G83'],
    toolLengthComp: 'G43 H',
    description: '三菱 M 系列 ISO 风格，G43 H 刀长补偿与固定循环。',
    notes: [],
  },
  {
    id: 'mazak',
    label: 'Mazak SmoothG / EIA',
    manufacturer: 'Yamazaki Mazak',
    family: 'iso',
    extension: 'maz',
    programNumber: 'O0001',
    workOffset: 'G54',
    cannedCycles: ['G81', 'G83'],
    toolLengthComp: 'G43 H',
    description: 'EIA/ISO 模式，M06 换刀与 G43 H 刀长补偿。',
    notes: ['SmoothG 的 MAZATROL 对话编程不在本插件范围内。'],
  },
  {
    id: 'okuma',
    label: 'Okuma OSP-P300',
    manufacturer: 'Okuma',
    family: 'iso',
    extension: 'min',
    programNumber: 'O0001',
    workOffset: 'G15 H1',
    cannedCycles: ['G81', 'G83'],
    toolLengthComp: 'G56 H',
    description: 'Okuma ISO 写法：G15 H1 工件坐标系、M06 换刀与固定循环。',
    notes: ['Okuma 用 G15 H.. 选择工件坐标系，不是 G54。'],
  },
  {
    id: 'brother',
    label: 'Brother Speedio',
    manufacturer: 'Brother',
    family: 'iso',
    extension: 'nc',
    programNumber: 'O0001',
    workOffset: 'G54',
    cannedCycles: ['G81', 'G83'],
    toolLengthComp: 'G43 H',
    description: 'Brother 紧凑型加工中心 ISO 写法。',
    notes: [],
  },
  {
    id: 'gsk',
    label: 'GSK 980MD（广州数控）',
    manufacturer: '广州数控 GSK',
    family: 'iso',
    extension: 'nc',
    programNumber: 'O0001',
    workOffset: 'G54',
    cannedCycles: ['G81', 'G83'],
    toolLengthComp: 'G43 H',
    description: '广数 980MD 铣床 ISO 写法，与 FANUC 风格接近。',
    notes: ['具体 M/S/T 响应按机床 PMC 配置确认。'],
  },
  {
    id: 'hnc',
    label: 'HNC-8（华中数控）',
    manufacturer: '华中数控 HNC',
    family: 'iso',
    extension: 'nc',
    programNumber: 'O0001',
    workOffset: 'G54',
    cannedCycles: ['G81', 'G83'],
    toolLengthComp: 'G43 H',
    description: '华中 8 型铣床 ISO 写法，固定循环与刀长补偿。',
    notes: [],
  },
  {
    id: 'knd',
    label: 'KND 1000M（凯恩帝）',
    manufacturer: '凯恩帝 KND',
    family: 'iso',
    extension: 'nc',
    programNumber: 'O0001',
    workOffset: 'G54',
    cannedCycles: ['G81', 'G83'],
    toolLengthComp: 'G43 H',
    description: '凯恩帝 1000M 铣床 ISO 写法，与 FANUC 风格接近。',
    notes: [],
  },
  {
    id: 'linuxcnc',
    label: 'LinuxCNC 2.9',
    manufacturer: 'LinuxCNC',
    family: 'iso',
    extension: 'ngc',
    programNumber: 'O0001',
    workOffset: 'G54',
    cannedCycles: ['G81', 'G83'],
    toolLengthComp: 'G43 H',
    description: 'LinuxCNC 开源控制器：支持 G43 刀长补偿与固定循环。',
    notes: [],
  },
  {
    id: 'grbl',
    label: 'GRBL 1.1 / 兼容固件',
    manufacturer: 'GRBL',
    family: 'iso',
    extension: 'nc',
    programNumber: '',
    workOffset: 'G54',
    cannedCycles: [],
    toolLengthComp: '',
    description: 'GRBL 无固定循环与 G43：钻孔展开为 G0/G1，适合桌面级三轴设备。',
    notes: ['GRBL 对 M6 换刀通常只当作注释；刀长需手动对刀。'],
  },
  {
    id: 'heidenhain',
    label: 'HEIDENHAIN TNC 7',
    manufacturer: 'HEIDENHAIN',
    family: 'klartext',
    extension: 'h',
    programNumber: '',
    workOffset: 'DATUM',
    cannedCycles: ['CYCL DEF 200', 'CYCL DEF 203'],
    toolLengthComp: 'TOOL CALL',
    description: 'Klartext 对话格式：BEGIN PGM、TOOL CALL、L 程序段、CYCL DEF 200/203 钻孔循环。',
    notes: ['Klartext 不是 ISO G 代码；本插件不解析导入的 Klartext 程序，只生成与检查结构。'],
  },
]

const BRAND_MAP = new Map(BRANDS.map((brand) => [brand.id, brand]))

export function listBrands() {
  return BRANDS.map((brand) => ({ ...brand, notes: [...brand.notes] }))
}

export function getBrand(id) {
  const brand = BRAND_MAP.get(String(id || '').trim().toLowerCase())
  return brand ? { ...brand, notes: [...brand.notes] } : null
}

/** 把 tool 的 brand 参数归一化为品牌列表；'all' 返回全部，字符串支持逗号分隔。 */
export function normalizeBrandSelection(input) {
  if (input === 'all' || input === true) return BRANDS.map((brand) => ({ ...brand }))
  const values = Array.isArray(input)
    ? input
    : input
      ? String(input).split(/[,，\s]+/).filter(Boolean)
      : []
  if (!values.length) return []
  const result = []
  for (const value of values) {
    const brand = getBrand(value)
    if (!brand) throw new Error('未知 CNC 品牌：' + String(value) + '。可用品牌：' + BRANDS.map((item) => item.id).join('、'))
    if (!result.some((item) => item.id === brand.id)) result.push(brand)
  }
  return result
}

/** 三轴铣/钻刀具库：直径、刃数、转速、进给为铝合金演示值。 */
export const TOOLS = {
  face50: { key: 'face50', name: 'Ø50 面铣刀', type: 'face', diameter: 50, cornerRadius: 1.2, flutes: 6, rpm: 4200, feed: 950, plungeFeed: 300, length: 70, description: '六刃面铣刀，用于顶面去量与建立 Z 基准。' },
  flat12: { key: 'flat12', name: 'Ø12 平底立铣刀', type: 'flat', diameter: 12, cornerRadius: 0, flutes: 4, rpm: 6800, feed: 820, plungeFeed: 260, length: 55, description: '四刃平底刀，用于外轮廓与台阶。' },
  flat10: { key: 'flat10', name: 'Ø10 平底立铣刀', type: 'flat', diameter: 10, cornerRadius: 0, flutes: 4, rpm: 7600, feed: 760, plungeFeed: 240, length: 50, description: '四刃平底刀，用于型腔清腔与侧壁。' },
  flat8: { key: 'flat8', name: 'Ø8 平底立铣刀', type: 'flat', diameter: 8, cornerRadius: 0, flutes: 4, rpm: 8600, feed: 700, plungeFeed: 220, length: 48, description: '四刃平底刀，用于轮廓与型腔。' },
  flat6: { key: 'flat6', name: 'Ø6 平底立铣刀', type: 'flat', diameter: 6, cornerRadius: 0, flutes: 4, rpm: 9800, feed: 620, plungeFeed: 200, length: 42, description: '四刃平底刀，用于残料清角与小孔螺旋铣。' },
  flat4: { key: 'flat4', name: 'Ø4 平底立铣刀', type: 'flat', diameter: 4, cornerRadius: 0, flutes: 4, rpm: 12000, feed: 500, plungeFeed: 160, length: 40, description: '小直径平底刀，用于小孔螺旋铣与窄槽。' },
  flat3: { key: 'flat3', name: 'Ø3 平底立铣刀', type: 'flat', diameter: 3, cornerRadius: 0, flutes: 4, rpm: 14000, feed: 400, plungeFeed: 120, length: 38, description: '最小平底刀，用于 Φ3 以上孔的螺旋铣。' },
  face20: { key: 'face20', name: 'Ø20 面铣刀', type: 'face', diameter: 20, cornerRadius: 0.8, flutes: 4, rpm: 6000, feed: 760, plungeFeed: 240, length: 55, description: '四刃面铣刀，用于小件顶面去量。' },
  flat2: { key: 'flat2', name: 'Ø2 平底立铣刀', type: 'flat', diameter: 2, cornerRadius: 0, flutes: 2, rpm: 16000, feed: 320, plungeFeed: 90, length: 40, description: '微径平底刀，用于窄槽与细轮廓。' },
  flat1: { key: 'flat1', name: 'Ø1 平底立铣刀', type: 'flat', diameter: 1, cornerRadius: 0, flutes: 2, rpm: 22000, feed: 220, plungeFeed: 60, length: 38, description: '微径平底刀，用于精细轮廓与清角。' },
  flat08: { key: 'flat08', name: 'Ø0.8 平底立铣刀', type: 'flat', diameter: 0.8, cornerRadius: 0, flutes: 2, rpm: 26000, feed: 160, plungeFeed: 45, length: 36, description: '微径平底刀，用于细窄轮廓与窄缝。' },
  flat05: { key: 'flat05', name: 'Ø0.5 平底立铣刀', type: 'flat', diameter: 0.5, cornerRadius: 0, flutes: 2, rpm: 32000, feed: 110, plungeFeed: 30, length: 34, description: '微径平底刀，用于精细轮廓。' },
  flat03: { key: 'flat03', name: 'Ø0.3 平底立铣刀', type: 'flat', diameter: 0.3, cornerRadius: 0, flutes: 2, rpm: 38000, feed: 70, plungeFeed: 18, length: 32, description: '超微径平底刀，用于 0.3 mm 级窄槽与细节。' },
  flat015: { key: 'flat015', name: 'Ø0.15 平底立铣刀', type: 'flat', diameter: 0.15, cornerRadius: 0, flutes: 2, rpm: 45000, feed: 40, plungeFeed: 10, length: 28, description: '超微径平底刀，用于 0.2 mm 以下窄槽与细节。' },
  flat01: { key: 'flat01', name: 'Ø0.1 平底立铣刀', type: 'flat', diameter: 0.1, cornerRadius: 0, flutes: 2, rpm: 48000, feed: 30, plungeFeed: 8, length: 26, description: '超微径平底刀，用于最细小特征。' },
  flat02: { key: 'flat02', name: 'Ø0.2 平底立铣刀', type: 'flat', diameter: 0.2, cornerRadius: 0, flutes: 2, rpm: 42000, feed: 50, plungeFeed: 12, length: 30, description: '超微径平底刀，用于 0.2–0.3 mm 级细密轮廓。' },
  ball6: { key: 'ball6', name: 'Ø6 球头铣刀', type: 'ball', diameter: 6, cornerRadius: 3, flutes: 2, rpm: 9600, feed: 900, plungeFeed: 350, length: 46, description: '球头刀，用于 STL 高度场曲面精加工。' },
  drill3: { key: 'drill3', name: 'Ø3 麻花钻', type: 'drill', diameter: 3, cornerRadius: 0, flutes: 2, rpm: 6000, feed: 120, plungeFeed: 120, tipAngle: 118, length: 60, description: '118° 顶角麻花钻。' },
  drill4: { key: 'drill4', name: 'Ø4 麻花钻', type: 'drill', diameter: 4, cornerRadius: 0, flutes: 2, rpm: 4800, feed: 150, plungeFeed: 150, tipAngle: 118, length: 65, description: '118° 顶角麻花钻。' },
  drill5: { key: 'drill5', name: 'Ø5 麻花钻', type: 'drill', diameter: 5, cornerRadius: 0, flutes: 2, rpm: 4200, feed: 170, plungeFeed: 170, tipAngle: 118, length: 70, description: '118° 顶角麻花钻。' },
  drill6: { key: 'drill6', name: 'Ø6 麻花钻', type: 'drill', diameter: 6, cornerRadius: 0, flutes: 2, rpm: 3600, feed: 190, plungeFeed: 190, tipAngle: 118, length: 75, description: '118° 顶角麻花钻。' },
  drill8: { key: 'drill8', name: 'Ø8 麻花钻', type: 'drill', diameter: 8, cornerRadius: 0, flutes: 2, rpm: 3200, feed: 220, plungeFeed: 220, tipAngle: 118, length: 80, description: '118° 顶角麻花钻，用于螺栓过孔。' },
  drill10: { key: 'drill10', name: 'Ø10 麻花钻', type: 'drill', diameter: 10, cornerRadius: 0, flutes: 2, rpm: 2600, feed: 240, plungeFeed: 240, tipAngle: 118, length: 85, description: '118° 顶角麻花钻。' },
  drill12: { key: 'drill12', name: 'Ø12 麻花钻', type: 'drill', diameter: 12, cornerRadius: 0, flutes: 2, rpm: 2200, feed: 260, plungeFeed: 260, tipAngle: 118, length: 90, description: '118° 顶角麻花钻。' },
}

export const DRILL_KEYS = Object.values(TOOLS).filter((tool) => tool.type === 'drill').map((tool) => tool.key)

export function getToolBase(key) {
  const tool = TOOLS[key]
  return tool ? { ...tool } : null
}

/** 内置模板特征；cam.js 负责把特征展开成刀路。 */
export const TEMPLATES = [
  {
    id: 'mounting-plate',
    label: '安装底板',
    description: '面铣、四孔钻削、矩形型腔清腔与外轮廓切断，覆盖典型 2.5D 板件工艺。',
    material: '6061-T6 铝合金',
    stock: { x: 160, y: 110, z: 20 },
    faceDepth: 1,
    thickness: 20,
    features: {
      outer: [{ type: 'roundedRect', width: 140, height: 90, radius: 12 }],
      pockets: [{ type: 'roundedRect', width: 70, height: 36, radius: 6, cx: 0, cy: 0, bottomZ: -7 }],
      holes: [
        { id: 'H1', x: -55, y: -32, diameter: 8, through: true },
        { id: 'H2', x: 55, y: -32, diameter: 8, through: true },
        { id: 'H3', x: 55, y: 32, diameter: 8, through: true },
        { id: 'H4', x: -55, y: 32, diameter: 8, through: true },
      ],
    },
  },
  {
    id: 'pocket-plate',
    label: '双型腔定位板',
    description: '面铣、六个定位孔、两个不同深度的型腔清腔与外轮廓切断。',
    material: '6061-T6 铝合金',
    stock: { x: 150, y: 120, z: 25 },
    faceDepth: 1,
    thickness: 25,
    features: {
      outer: [{ type: 'roundedRect', width: 130, height: 100, radius: 10 }],
      pockets: [
        { type: 'roundedRect', width: 44, height: 28, radius: 4, cx: -32, cy: 8, bottomZ: -9 },
        { type: 'roundedRect', width: 36, height: 24, radius: 3, cx: 30, cy: -10, bottomZ: -6 },
      ],
      holes: [
        { id: 'H1', x: -50, y: -38, diameter: 6, through: true },
        { id: 'H2', x: 0, y: -38, diameter: 6, through: true },
        { id: 'H3', x: 50, y: -38, diameter: 6, through: true },
        { id: 'H4', x: -50, y: 38, diameter: 6, through: true },
        { id: 'H5', x: 0, y: 38, diameter: 6, through: true },
        { id: 'H6', x: 50, y: 38, diameter: 6, through: true },
      ],
    },
  },
]

export function listTemplates() {
  return TEMPLATES.map((template) => ({
    id: template.id,
    label: template.label,
    description: template.description,
    material: template.material,
    stock: { ...template.stock },
    faceDepth: template.faceDepth,
    thickness: template.thickness,
    holes: template.features.holes.length,
    pockets: template.features.pockets.length,
  }))
}

export function getTemplate(id) {
  return TEMPLATES.find((template) => template.id === String(id || '').trim()) || null
}

/** 工序颜色：报告 SVG 与客户端刀路共用。 */
export const OPERATION_COLORS = {
  face: '#4f7cf0',
  contour: '#16a085',
  pocket: '#7b6cf6',
  helical: '#2b9fbe',
  drill: '#e08a1e',
  program: '#7d8a99',
  default: '#5b8def',
}

export function operationColor(kind) {
  return OPERATION_COLORS[kind] || OPERATION_COLORS.default
}

/**
 * 五金冷冲压模具方案设计：由板件分析、订单选项与标准件目录推导一套自洽的冲压模结构。
 *
 * 只做工程估算：模具类型、排样、间隙、冲裁/卸料/折弯力、压力机、模架、模板、冲头与
 * 标准件互相校核；价格优先取目录数据，目录缺项时按内置参考价兜底并在 warnings 标注。
 * 不做冲压仿真与回弹补偿，design.assumptions 写清估算口径与能力边界。
 *
 * 成形件（analysis.product.processType==='deep-draw'）在设计入口路由到 forming.js 的 buildFormingScheme；
 * 旧 flat 冲压路径保持原逻辑不变。
 */
import { fitDieBase } from './base-sizing.js'
import { buildFormingScheme, isFormingAnalysis } from './forming.js'
import { flatPatternModeLabel, flatPatternSourceLabel } from './wording.js'

const SCHEMA = 'planb-hardware-mold/design/v1'
const STEEL_DENSITY_KG_PER_MM3 = 0.00000785
const TONNAGE_KN_PER_T = 9.80665

export const DEFAULT_OPTIONS = Object.freeze({
  material: 'SECC',
  thicknessMm: 0,
  quantity: 20000,
  dieType: 'auto',
  stripMode: 'auto',
  precision: 'standard',
  region: 'shenzhen',
  machining: 'standard',
  tryoutRuns: 2,
  toleranceGrade: 'normal',
  dieLife: 'standard',
  pressTonnageT: 0,
  productType: 'auto',
  detail: 'schematic',
  build2d: true,
  build3d: true,
  buildPdf: true,
  currency: 'CNY',
})

export const SHEET_MATERIAL_IDS = ['SPCC', 'SECC', 'SGCC', 'SUS304', 'SUS430', 'AL5052', 'AL6061', 'C2680', 'C1100', 'Q235', '65Mn']

const OPTION_ENUMS = {
  dieType: ['auto', 'single', 'compound', 'progressive'],
  stripMode: ['auto', 'none', 'single-row', 'double-row'],
  precision: ['standard', 'precision', 'high'],
  machining: ['standard', 'fast'],
  toleranceGrade: ['normal', 'fine'],
  dieLife: ['standard', 'long'],
  detail: ['schematic', 'machining'],
  currency: ['CNY'],
  productType: ['auto', 'flat', 'bracket', 'enclosure', 'contact', 'spring', 'shaft', 'deep-draw', 'machined', 'plastic', 'assembly'],
}

const DIE_TYPE_LABELS = {
  single: '单工序模',
  compound: '复合模',
  progressive: '连续模',
}

const DIE_TYPE_REASONS = {
  single: '单工序模结构简单、模具费最低，适合小批量或只含单一冲裁/折弯工序的零件',
  compound: '复合模一次行程完成落料与冲孔，效率与孔位精度优于单工序模，适合中小批量平板件',
  progressive: '连续模多工位连续冲裁/折弯，适合批量大、含折弯或多工步的零件，单件成本低但对排样与送料要求高',
}

const PRECISION_LABELS = { standard: '普通级', precision: '精密级', high: '高精度' }
const TOLERANCE_LABELS = { normal: 'IT8–IT10', fine: 'IT6–IT8' }
const DIE_LIFE_LABELS = { standard: '标准寿命（约 30 万冲次）', long: '长寿命（约 100 万冲次）' }
const MACHINING_LABELS = { standard: '常规加工', fast: '加急加工' }
const THICKNESS_SOURCE_LABELS = {
  input: '调用方指定',
  drawing: '图纸解析',
  'material-default': '材料默认值（图纸未标注）',
  '3d': '三维模型解析',
}
const MATERIAL_CLASS_LABELS = {
  'carbon-steel': '碳钢',
  galvanized: '镀锌钢',
  stainless: '不锈钢',
  'high-strength-steel': '高强度钢',
  aluminum: '铝合金',
  copper: '铜合金',
  'alloy-steel': '合金钢',
  other: '其他板材',
}

const FALLBACK_MATERIALS = [
  { id: 'SPCC', name: 'SPCC 冷轧碳素钢薄板', displayName: 'SPCC 冷轧碳素钢薄板', materialClass: 'carbon-steel', densityGCm3: 7.85, shearStrengthMPa: 200, tensileStrengthMPa: 330, priceCnyPerKg: 5.8, defaultThicknessMm: 1.5, minBendRadiusFactor: 0.8, springbackDeg: 2 },
  { id: 'SECC', name: 'SECC 电镀锌钢板', displayName: 'SECC 电镀锌钢板', materialClass: 'galvanized', densityGCm3: 7.85, shearStrengthMPa: 210, tensileStrengthMPa: 340, priceCnyPerKg: 6.2, defaultThicknessMm: 1.5, minBendRadiusFactor: 0.9, springbackDeg: 2.2 },
  { id: 'SGCC', name: 'SGCC 热镀锌钢板', displayName: 'SGCC 热镀锌钢板', materialClass: 'galvanized', densityGCm3: 7.85, shearStrengthMPa: 200, tensileStrengthMPa: 325, priceCnyPerKg: 5.6, defaultThicknessMm: 1.5, minBendRadiusFactor: 0.9, springbackDeg: 2.4 },
  { id: 'SUS304', name: 'SUS304 不锈钢板', displayName: 'SUS304 不锈钢板', materialClass: 'stainless', densityGCm3: 7.93, shearStrengthMPa: 360, tensileStrengthMPa: 560, priceCnyPerKg: 24, defaultThicknessMm: 1.5, minBendRadiusFactor: 1.2, springbackDeg: 5 },
  { id: 'SUS430', name: 'SUS430 铁素体不锈钢', displayName: 'SUS430 不锈钢板', materialClass: 'stainless', densityGCm3: 7.7, shearStrengthMPa: 310, tensileStrengthMPa: 470, priceCnyPerKg: 16, defaultThicknessMm: 1.5, minBendRadiusFactor: 1.0, springbackDeg: 3.8 },
  { id: 'AL5052', name: 'AL5052 铝合金板', displayName: 'AL5052 铝合金板', materialClass: 'aluminum', densityGCm3: 2.68, shearStrengthMPa: 120, tensileStrengthMPa: 215, priceCnyPerKg: 22, defaultThicknessMm: 2, minBendRadiusFactor: 0.8, springbackDeg: 3 },
  { id: 'AL6061', name: 'AL6061 铝合金板', displayName: 'AL6061 铝合金板', materialClass: 'aluminum', densityGCm3: 2.7, shearStrengthMPa: 115, tensileStrengthMPa: 205, priceCnyPerKg: 25, defaultThicknessMm: 2, minBendRadiusFactor: 1.0, springbackDeg: 3.5 },
  { id: 'C2680', name: 'C2680 黄铜板', displayName: 'C2680 黄铜板', materialClass: 'copper', densityGCm3: 8.5, shearStrengthMPa: 200, tensileStrengthMPa: 320, priceCnyPerKg: 48, defaultThicknessMm: 1.2, minBendRadiusFactor: 0.6, springbackDeg: 2.8 },
  { id: 'C1100', name: 'C1100 紫铜板', displayName: 'C1100 紫铜板', materialClass: 'copper', densityGCm3: 8.9, shearStrengthMPa: 160, tensileStrengthMPa: 225, priceCnyPerKg: 52, defaultThicknessMm: 1.2, minBendRadiusFactor: 0.6, springbackDeg: 2.6 },
  { id: 'Q235', name: 'Q235 普通碳素钢板', displayName: 'Q235 普通碳素钢板', materialClass: 'carbon-steel', densityGCm3: 7.85, shearStrengthMPa: 220, tensileStrengthMPa: 375, priceCnyPerKg: 4.8, defaultThicknessMm: 2, minBendRadiusFactor: 0.9, springbackDeg: 2 },
  { id: '65Mn', name: '65Mn 弹簧钢板', displayName: '65Mn 弹簧钢板', materialClass: 'alloy-steel', densityGCm3: 7.85, shearStrengthMPa: 380, tensileStrengthMPa: 650, priceCnyPerKg: 8.5, defaultThicknessMm: 1.2, minBendRadiusFactor: 1.2, springbackDeg: 5 },
]

const FALLBACK_DIE_STEELS = [
  { id: 'Q235', name: 'Q235 钢板', materialClass: 'structural', priceCnyPerKg: 4.8, hardnessHRC: '供货态 120–150 HB', heatTreatment: '无', usage: '模座、垫板、非工作板' },
  { id: '45', name: '45# 钢', materialClass: 'structural', priceCnyPerKg: 7.5, hardnessHRC: '28-32（调质）', heatTreatment: '调质', usage: '模板、固定板与垫板等非工作板' },
  { id: 'Cr12', name: 'Cr12', materialClass: 'cold-work', priceCnyPerKg: 22, hardnessHRC: '58-62', heatTreatment: '淬火 + 回火', usage: '小批量、低成本刃口件' },
  { id: 'Cr12MoV', name: 'Cr12MoV', materialClass: 'cold-work', priceCnyPerKg: 28, hardnessHRC: '58-62', heatTreatment: '淬火 + 回火', usage: '普通落料/冲孔凹模、凸模' },
  { id: 'SKD11', name: 'SKD11', materialClass: 'cold-work', priceCnyPerKg: 48, hardnessHRC: '58-62', heatTreatment: '淬火 + 回火', usage: '中大批量刃口件，耐磨性优于 Cr12MoV' },
  { id: 'DC53', name: 'DC53', materialClass: 'cold-work', priceCnyPerKg: 58, hardnessHRC: '60-63', heatTreatment: '淬火 + 高温回火', usage: '长寿命、高精度刃口件' },
]

const DIE_BASE_SEEDS = [
  {
    seriesId: 'GB-T2851-1',
    seriesName: '后侧导柱模架',
    brand: 'GB/T 2851-2008',
    material: 'Q235/45#',
    guidePostDiaMm: 25,
    guidePostCount: 2,
    priceFactor: 1,
    sizes: [
      [100, 80, 140, 22, 25], [125, 100, 155, 25, 28], [160, 125, 180, 27, 30],
      [200, 160, 200, 30, 35], [250, 200, 220, 32, 38], [315, 250, 240, 35, 42],
      [400, 315, 265, 40, 48], [500, 400, 290, 45, 55], [630, 500, 320, 50, 60],
      [800, 630, 350, 60, 70], [1000, 800, 390, 65, 80],
    ],
  },
  {
    seriesId: 'GB-T2851-3',
    seriesName: '对角导柱模架',
    brand: 'GB/T 2851-2008',
    material: 'Q235/45#',
    guidePostDiaMm: 25,
    guidePostCount: 2,
    priceFactor: 1.05,
    sizes: [
      [100, 80, 140, 22, 25], [125, 100, 155, 25, 28], [160, 125, 180, 27, 30],
      [200, 160, 200, 30, 35], [250, 200, 220, 32, 38], [315, 250, 240, 35, 42],
      [400, 315, 265, 40, 48], [500, 400, 290, 45, 55], [630, 500, 320, 50, 60],
    ],
  },
  {
    seriesId: 'GB-T2851-5',
    seriesName: '中间导柱模架',
    brand: 'GB/T 2851-2008',
    material: 'Q235/45#',
    guidePostDiaMm: 25,
    guidePostCount: 2,
    priceFactor: 1.02,
    sizes: [
      [100, 80, 140, 22, 25], [125, 100, 155, 25, 28], [160, 125, 180, 27, 30],
      [200, 160, 200, 30, 35], [250, 200, 220, 32, 38], [315, 250, 240, 35, 42],
      [400, 315, 265, 40, 48], [500, 400, 290, 45, 55], [630, 500, 320, 50, 60],
      [800, 630, 350, 60, 70],
    ],
  },
  {
    seriesId: 'GB-T2852-1',
    seriesName: '四导柱模架',
    brand: '国标 GB/T 2852.1',
    material: 'Q235/45#',
    guidePostDiaMm: 30,
    guidePostCount: 4,
    priceFactor: 1.18,
    sizes: [
      [250, 200, 225, 32, 40], [315, 250, 245, 35, 45], [400, 315, 270, 40, 50],
      [500, 400, 295, 45, 55], [630, 500, 325, 50, 62], [800, 630, 360, 60, 72],
      [1000, 800, 400, 65, 82],
    ],
  },
]

const FALLBACK_STANDARD_PARTS = [
  { id: 'GP-20-140', category: 'guide-post', name: '导柱', spec: 'Φ20×140', standard: 'GB/T 2861.1', material: 'GCr15', unit: '件', unitPriceCny: 38 },
  { id: 'GP-25-180', category: 'guide-post', name: '导柱', spec: 'Φ25×180', standard: 'GB/T 2861.1', material: 'GCr15', unit: '件', unitPriceCny: 52 },
  { id: 'GP-30-220', category: 'guide-post', name: '导柱', spec: 'Φ30×220', standard: 'GB/T 2861.1', material: 'GCr15', unit: '件', unitPriceCny: 78 },
  { id: 'GP-35-260', category: 'guide-post', name: '导柱', spec: 'Φ35×260', standard: 'GB/T 2861.1', material: 'GCr15', unit: '件', unitPriceCny: 108 },
  { id: 'GP-45-320', category: 'guide-post', name: '导柱', spec: 'Φ45×320', standard: 'GB/T 2861.1', material: 'GCr15', unit: '件', unitPriceCny: 186 },
  { id: 'GB-20', category: 'guide-bushing', name: '导套', spec: 'Φ20×70', standard: 'GB/T 2861.3', material: 'GCr15', unit: '件', unitPriceCny: 30 },
  { id: 'GB-25', category: 'guide-bushing', name: '导套', spec: 'Φ25×80', standard: 'GB/T 2861.3', material: 'GCr15', unit: '件', unitPriceCny: 40 },
  { id: 'GB-30', category: 'guide-bushing', name: '导套', spec: 'Φ30×90', standard: 'GB/T 2861.3', material: 'GCr15', unit: '件', unitPriceCny: 58 },
  { id: 'GB-35', category: 'guide-bushing', name: '导套', spec: 'Φ35×100', standard: 'GB/T 2861.3', material: 'GCr15', unit: '件', unitPriceCny: 82 },
  { id: 'GB-45', category: 'guide-bushing', name: '导套', spec: 'Φ45×120', standard: 'GB/T 2861.3', material: 'GCr15', unit: '件', unitPriceCny: 140 },
  { id: 'DS-20-40', category: 'die-spring', name: '模具弹簧', spec: 'Φ20×40 蓝弹簧', standard: 'ISO 10243', material: '65Mn', unit: '件', unitPriceCny: 9 },
  { id: 'DS-25-50', category: 'die-spring', name: '模具弹簧', spec: 'Φ25×50 蓝弹簧', standard: 'ISO 10243', material: '65Mn', unit: '件', unitPriceCny: 13 },
  { id: 'DS-30-60', category: 'die-spring', name: '模具弹簧', spec: 'Φ30×60 蓝弹簧', standard: 'ISO 10243', material: '65Mn', unit: '件', unitPriceCny: 18 },
  { id: 'DS-40-80', category: 'die-spring', name: '模具弹簧', spec: 'Φ40×80 黄弹簧', standard: 'ISO 10243', material: '65Mn', unit: '件', unitPriceCny: 32 },
  { id: 'NS-32-100', category: 'nitrogen-spring', name: '氮气弹簧', spec: 'Φ32×100 行程 25', standard: 'ISO 12156', material: '组合件', unit: '件', unitPriceCny: 460 },
  { id: 'PH-6', category: 'punch-hole', name: '冲孔凸模', spec: 'Φ6×70', standard: 'GB/T 2861', material: 'SKD11', unit: '件', unitPriceCny: 52 },
  { id: 'PH-8', category: 'punch-hole', name: '冲孔凸模', spec: 'Φ8×70', standard: 'GB/T 2861', material: 'SKD11', unit: '件', unitPriceCny: 62 },
  { id: 'PH-10', category: 'punch-hole', name: '冲孔凸模', spec: 'Φ10×80', standard: 'GB/T 2861', material: 'SKD11', unit: '件', unitPriceCny: 76 },
  { id: 'PH-12', category: 'punch-hole', name: '冲孔凸模', spec: 'Φ12×80', standard: 'GB/T 2861', material: 'SKD11', unit: '件', unitPriceCny: 92 },
  { id: 'PH-16', category: 'punch-hole', name: '冲孔凸模', spec: 'Φ16×90', standard: 'GB/T 2861', material: 'SKD11', unit: '件', unitPriceCny: 118 },
  { id: 'PB-160', category: 'punch-blank', name: '落料凸模坯', spec: '160×120×60', standard: '—', material: 'Cr12MoV', unit: '件', unitPriceCny: 420 },
  { id: 'DI-160', category: 'die-insert', name: '凹模镶块', spec: '160×120×40', standard: '—', material: 'Cr12MoV', unit: '件', unitPriceCny: 360 },
  { id: 'SC-M8', category: 'screw', name: '内六角螺钉', spec: 'M8×30', standard: 'GB/T 70.1', material: '12.9 级', unit: '件', unitPriceCny: 4 },
  { id: 'SC-M10', category: 'screw', name: '内六角螺钉', spec: 'M10×35', standard: 'GB/T 70.1', material: '12.9 级', unit: '件', unitPriceCny: 6 },
  { id: 'SC-M12', category: 'screw', name: '内六角螺钉', spec: 'M12×40', standard: 'GB/T 70.1', material: '12.9 级', unit: '件', unitPriceCny: 9 },
  { id: 'DP-8', category: 'dowel-pin', name: '圆柱销', spec: 'Φ8×30', standard: 'GB/T 119.1', material: '45#', unit: '件', unitPriceCny: 6 },
  { id: 'DP-10', category: 'dowel-pin', name: '圆柱销', spec: 'Φ10×35', standard: 'GB/T 119.1', material: '45#', unit: '件', unitPriceCny: 9 },
  { id: 'SB-M8', category: 'stripper-bolt', name: '卸料螺钉', spec: 'M8×45', standard: '卸料螺钉参考规格，按供应商图纸复核', material: '45#', unit: '件', unitPriceCny: 12 },
  { id: 'SB-M10', category: 'stripper-bolt', name: '卸料螺钉', spec: 'M10×55', standard: '卸料螺钉参考规格，按供应商图纸复核', material: '45#', unit: '件', unitPriceCny: 16 },
  { id: 'LP-8', category: 'locating-pin', name: '定位销', spec: 'Φ8×20', standard: 'GB/T 2204', material: 'GCr15', unit: '件', unitPriceCny: 14 },
  { id: 'SG-160', category: 'side-guide', name: '侧导板', spec: '160×20×12', standard: '—', material: '45#', unit: '件', unitPriceCny: 148 },
  { id: 'SG-200', category: 'side-guide', name: '侧导板', spec: '200×24×14', standard: '—', material: '45#', unit: '件', unitPriceCny: 196 },
]

const FALLBACK_RULES = {
  clearance: {
    defaultFactorPct: 8,
    byMaterialClass: {
      'carbon-steel': { min: 6, max: 9, typical: 7.5 },
      galvanized: { min: 7, max: 10, typical: 8.5 },
      stainless: { min: 10, max: 12, typical: 11 },
      'high-strength-steel': { min: 9, max: 12, typical: 10.5 },
      aluminum: { min: 5, max: 7, typical: 6 },
      copper: { min: 6, max: 8, typical: 7 },
    },
    byMaterial: { 'carbon-steel': 7.5, galvanized: 8.5, stainless: 11, 'high-strength-steel': 10.5, aluminum: 6, copper: 7 },
    bendingFactor: { min: 1.05, max: 1.1 },
  },
  force: {
    shearing: { safetyFactor: 1.3 },
    stripping: { minFactor: 0.05, maxFactor: 0.08, typicalFactor: 0.06 },
    bending: { coefficient: 0.6 },
    total: { safetyFactor: 1.3, pressLoadRatio: 0.8 },
    strippingFactor: 0.06,
    bendingFactor: 0.6,
    safetyFactor: 1.3,
    pressLoadRatio: 0.8,
  },
  strip: {
    bridge: [
      { maxThicknessMm: 0.5, bridgeMm: 1, edgeMm: 1.2 },
      { maxThicknessMm: 1, bridgeMm: 1.5, edgeMm: 1.8 },
      { maxThicknessMm: 2, bridgeMm: 2, edgeMm: 2.5 },
      { maxThicknessMm: 3, bridgeMm: 2.5, edgeMm: 3 },
      { maxThicknessMm: 4, bridgeMm: 3, edgeMm: 4 },
      { maxThicknessMm: 6, bridgeMm: 4, edgeMm: 5 },
    ],
    bridgeFactor: 1.5,
    edgeFactor: 2,
    minBridgeMm: 1,
    minEdgeMm: 1.2,
    minPitchGapMm: 2,
    coilWidthsMm: [125, 150, 180, 200, 250, 300, 350, 400, 450, 500, 600, 700, 800, 1000, 1250],
    utilization: { minPct: 45, typicalPct: 65, goodPct: 75 },
  },
  base: { marginMm: 80, compoundMarginMm: 90, progressiveMarginMm: 100, complexMarginMm: 120, minHeightClearanceMm: 20, maxMarginMm: 140 },
  plates: {
    thicknessByBlank: [
      { maxBlankDimMm: 160, punchHolderMm: 20, backingPlateMm: 16, stripperPlateMm: 14, diePlateMm: 22 },
      { maxBlankDimMm: 250, punchHolderMm: 25, backingPlateMm: 20, stripperPlateMm: 16, diePlateMm: 25 },
      { maxBlankDimMm: 400, punchHolderMm: 30, backingPlateMm: 25, stripperPlateMm: 20, diePlateMm: 30 },
      { maxBlankDimMm: 630, punchHolderMm: 35, backingPlateMm: 30, stripperPlateMm: 25, diePlateMm: 35 },
      { maxBlankDimMm: 1000, punchHolderMm: 40, backingPlateMm: 35, stripperPlateMm: 28, diePlateMm: 40 },
      { maxBlankDimMm: 1600, punchHolderMm: 50, backingPlateMm: 40, stripperPlateMm: 32, diePlateMm: 45 },
    ],
    hardness: { punchHolder: '28-32 HRC', backingPlate: '调质 22-28 HRC', stripperPlate: '45-50 HRC', diePlate: '58-62 HRC', lowerShoe: '供货态', upperShoe: '供货态' },
    guidePlateMm: 16,
    sideCutterMm: 20,
    innerInsetRatio: 0.06,
    maxInnerInsetMm: 30,
  },
  dieType: {
    types: [
      { id: 'single', name: '单工序模', stationCount: 1 },
      { id: 'compound', name: '复合模（落料+冲孔）', stationCount: 1 },
      { id: 'progressive', name: '连续模（级进模）', stationCount: 0 },
    ],
    selection: [
      { id: 'progressive', minQuantity: 20000, minBends: 1, minStationCount: 3 },
      { id: 'compound', minQuantity: 5000, maxBends: 0, minHoles: 1 },
      { id: 'compound', minQuantity: 5000, maxBends: 1, minHoles: 1 },
      { id: 'single', minQuantity: 0 },
    ],
  },
  presses: [
    { tonnageT: 25, model: 'J23-25', shutHeightMm: 170, shutHeightRangeMm: [150, 190], strokeMm: 65, tableWMm: 370, tableLMm: 560 },
    { tonnageT: 40, model: 'J23-40', shutHeightMm: 220, shutHeightRangeMm: [190, 250], strokeMm: 80, tableWMm: 460, tableLMm: 700 },
    { tonnageT: 63, model: 'J23-63', shutHeightMm: 270, shutHeightRangeMm: [230, 310], strokeMm: 100, tableWMm: 560, tableLMm: 800 },
    { tonnageT: 80, model: 'J23-80', shutHeightMm: 300, shutHeightRangeMm: [260, 340], strokeMm: 110, tableWMm: 620, tableLMm: 900 },
    { tonnageT: 100, model: 'J23-100', shutHeightMm: 320, shutHeightRangeMm: [280, 360], strokeMm: 120, tableWMm: 700, tableLMm: 1000 },
    { tonnageT: 125, model: 'J21-125', shutHeightMm: 350, shutHeightRangeMm: [300, 400], strokeMm: 130, tableWMm: 760, tableLMm: 1100 },
    { tonnageT: 160, model: 'J21-160', shutHeightMm: 400, shutHeightRangeMm: [340, 460], strokeMm: 150, tableWMm: 850, tableLMm: 1250 },
    { tonnageT: 200, model: 'J21-200', shutHeightMm: 450, shutHeightRangeMm: [380, 520], strokeMm: 160, tableWMm: 950, tableLMm: 1400 },
    { tonnageT: 250, model: 'J21-250', shutHeightMm: 500, shutHeightRangeMm: [420, 580], strokeMm: 180, tableWMm: 1050, tableLMm: 1500 },
    { tonnageT: 315, model: 'J21-315', shutHeightMm: 550, shutHeightRangeMm: [460, 640], strokeMm: 200, tableWMm: 1150, tableLMm: 1650 },
    { tonnageT: 400, model: 'J21-400', shutHeightMm: 620, shutHeightRangeMm: [520, 720], strokeMm: 220, tableWMm: 1300, tableLMm: 1800 },
  ],
  pressSelection: { tonnageSeriesT: [25, 40, 63, 80, 100, 125, 160, 200, 250, 315, 400], tableClearanceMm: 40 },
  pressTableMarginMm: 40,
  pressShutHeightReserveMm: 5,
  tryout: { firstRunHours: 6, extraRunHours: 3 },
  dieSteelSelection: [],
  dieLife: {
    standard: { id: 'standard', label: '标准寿命（约 30 万冲次）', strokes: 300000, shots: 300000, steelBias: 'Cr12MoV' },
    long: { id: 'long', label: '长寿命（约 100 万冲次）', strokes: 1000000, shots: 1000000, steelBias: 'SKD11/DC53' },
  },
  tolerance: { normal: 'IT8–IT10', fine: 'IT6–IT8' },
}

const FALLBACK_REGION_SEEDS = [
  { id: 'shenzhen', name: '深圳', factor: 1.15, overheadPct: 12, profitPct: 18, taxPct: 13, riskPct: 4, note: '珠三角精密模具集中区，人工与试模成本偏高' },
  { id: 'dongguan', name: '东莞', factor: 1, overheadPct: 11, profitPct: 17, taxPct: 13, riskPct: 4, note: '模具加工配套齐全，中小模具报价竞争充分' },
  { id: 'suzhou', name: '苏州', factor: 1.12, overheadPct: 12, profitPct: 18, taxPct: 13, riskPct: 4, note: '长三角精密模具与外资配套集中，精度要求偏高' },
  { id: 'ningbo', name: '宁波', factor: 1, overheadPct: 11, profitPct: 16, taxPct: 13, riskPct: 4, note: '家电与汽配模具为主，大件模架配套成熟' },
  { id: 'qingdao', name: '青岛', factor: 0.92, overheadPct: 10, profitPct: 15, taxPct: 13, riskPct: 4, note: '北方家电模具基地，人工成本较低' },
  { id: 'chengdu', name: '成都', factor: 0.9, overheadPct: 10, profitPct: 15, taxPct: 13, riskPct: 4.5, note: '西南制造配套，交期与物流需预留' },
  { id: 'chongqing', name: '重庆', factor: 0.9, overheadPct: 10, profitPct: 15, taxPct: 13, riskPct: 4.5, note: '汽配冲压集中，厚板与结构件较多' },
  { id: 'other', name: '其他地区', factor: 1, overheadPct: 11, profitPct: 16, taxPct: 13, riskPct: 4.5, note: '未指定地区，按全国平均费率估算' },
]

let cachedFallbackDieBases = null

function finite(value, fallback) {
  const parsed = Number(value)
  return Number.isFinite(parsed) ? parsed : (fallback === undefined ? 0 : fallback)
}

function round2(value) {
  return Math.round(finite(value) * 100) / 100
}

function round1(value) {
  return Math.round(finite(value) * 10) / 10
}

function clamp(value, min, max) {
  return Math.min(max, Math.max(min, value))
}

function text(value) {
  return String(value === undefined || value === null ? '' : value).trim()
}

function pickNumber(source, keys, fallback) {
  const target = source && typeof source === 'object' ? source : {}
  for (const key of keys) {
    const value = Number(target[key])
    if (Number.isFinite(value)) return value
  }
  return fallback
}

function pickText(source, keys, fallback) {
  const target = source && typeof source === 'object' ? source : {}
  for (const key of keys) {
    const value = target[key]
    if (value !== undefined && value !== null && String(value).trim() !== '') return String(value).trim()
  }
  return fallback
}

function uniqueWarnings(list) {
  const seen = new Set()
  const out = []
  for (const item of Array.isArray(list) ? list : []) {
    const value = text(item)
    if (!value || seen.has(value)) continue
    seen.add(value)
    out.push(value)
  }
  return out
}

function buildFallbackDieBases() {
  if (cachedFallbackDieBases) return cachedFallbackDieBases
  const entries = []
  for (const series of DIE_BASE_SEEDS) {
    for (const size of series.sizes) {
      const wMm = size[0]
      const lMm = size[1]
      const hMm = size[2]
      const upperShoeMm = size[3]
      const lowerShoeMm = size[4]
      const weightKg = round1(wMm * lMm * hMm * STEEL_DENSITY_KG_PER_MM3 * 1.32)
      const priceCny = round2(weightKg * 18.2 * series.priceFactor + 100)
      entries.push({
        seriesId: series.seriesId,
        seriesName: series.seriesName,
        brand: series.brand,
        material: series.material,
        code: wMm + '×' + lMm,
        wMm,
        lMm,
        hMm,
        upperShoeMm,
        lowerShoeMm,
        guidePostDiaMm: series.guidePostDiaMm,
        guidePostCount: series.guidePostCount,
        weightKg,
        priceCny,
        matched: true,
      })
    }
  }
  cachedFallbackDieBases = entries
  return entries
}

function buildFallbackRegions() {
  const regions = []
  for (const seed of FALLBACK_REGION_SEEDS) {
    const f = seed.factor
    regions.push({
      id: seed.id,
      name: seed.name,
      laborCnyPerHour: Math.round(105 * f),
      machines: {
        designCnyPerHour: Math.round(135 * f),
        cncCnyPerHour: Math.round(105 * f),
        millCnyPerHour: Math.round(78 * f),
        grinderCnyPerHour: Math.round(72 * f),
        wireCutCnyPerHour: Math.round(82 * f),
        edmCnyPerHour: Math.round(88 * f),
        drillCnyPerHour: Math.round(58 * f),
        fitterCnyPerHour: Math.round(98 * f),
        tryoutCnyPerHour: Math.round(240 * f),
        inspectionCnyPerHour: Math.round(70 * f),
        heatTreatmentCnyPerHour: Math.round(85 * f),
        heatTreatmentCnyPerKg: round2(17.5 * f),
      },
      overheadPct: seed.overheadPct,
      profitPct: seed.profitPct,
      taxPct: seed.taxPct,
      riskPct: seed.riskPct,
      note: seed.note,
      matched: true,
    })
  }
  return regions
}

function createFallbackApi() {
  const dieBases = buildFallbackDieBases()
  const regions = buildFallbackRegions()
  const findMaterial = (idOrName) => {
    const key = text(idOrName).toUpperCase()
    if (!key) return null
    return FALLBACK_MATERIALS.find((item) => item.id.toUpperCase() === key)
      || FALLBACK_MATERIALS.find((item) => item.name.toUpperCase() === key || item.displayName.toUpperCase() === key)
      || null
  }
  const normalizeMaterial = (item, requested) => {
    if (!item) return null
    return {
      ...item,
      materialClass: item.materialClass || 'other',
      matched: true,
      requested: requested || item.id,
    }
  }
  const findPartById = (id) => FALLBACK_STANDARD_PARTS.find((item) => item.id === id) || null
  return {
    fallback: true,
    loadCatalog() {
      return {
        materials: { sheets: FALLBACK_MATERIALS, dieSteels: FALLBACK_DIE_STEELS },
        dieBases: { series: DIE_BASE_SEEDS },
        standardParts: { items: FALLBACK_STANDARD_PARTS },
        stampRules: FALLBACK_RULES,
        rates: { regions: FALLBACK_REGION_SEEDS },
        processes: null,
      }
    },
    getSheetMaterial(idOrName) {
      const item = findMaterial(idOrName)
      if (!item) return { ...FALLBACK_MATERIALS[1], id: text(idOrName) || 'SECC', matched: false, requested: text(idOrName) }
      return normalizeMaterial(item, idOrName)
    },
    listSheetMaterials() {
      return FALLBACK_MATERIALS.map((item) => ({ ...item, matched: true }))
    },
    getDieSteel(id) {
      const key = text(id).toUpperCase()
      const item = FALLBACK_DIE_STEELS.find((entry) => entry.name.toUpperCase() === key || entry.id.toUpperCase() === key)
      if (!item) return { ...FALLBACK_DIE_STEELS[0], id: text(id) || 'Cr12MoV', matched: false, requested: text(id) }
      return { ...item, matched: true }
    },
    selectDieSteel(query) {
      const target = query && typeof query === 'object' ? query : {}
      const purpose = text(target.purpose)
      const longLife = target.dieLife === 'long'
      const precision = text(target.precision)
      const materialClass = text(target.materialClass)
      const hard = materialClass === 'stainless' || materialClass === 'high-strength-steel'
      const byId = (id) => FALLBACK_DIE_STEELS.find((entry) => entry.id === id) || FALLBACK_DIE_STEELS[0]
      if (purpose === 'shoe') return { ...byId('Q235'), matched: true }
      if (purpose === 'plate' || purpose === 'stripper' || purpose === 'guide') return { ...byId('45'), matched: true }
      if (purpose === 'bending') return { ...byId(precision === 'high' ? 'SKD11' : 'Cr12MoV'), matched: true }
      if (longLife || precision === 'high' || hard) return { ...byId(precision === 'high' ? 'DC53' : 'SKD11'), matched: true }
      if (finite(target.quantity, 0) >= 100000 || precision === 'precision') return { ...byId('SKD11'), matched: true }
      return { ...byId('Cr12MoV'), matched: true }
    },
    listDieBases() {
      return buildFallbackDieBases()
    },
    selectDieBase(query) {
      const target = query && typeof query === 'object' ? query : {}
      const reqW = Math.max(finite(target.blankWMm, 0), finite(target.requiredWMm, 0))
      const reqL = Math.max(finite(target.blankLMm, 0), finite(target.requiredLMm, 0))
      const entries = buildFallbackDieBases()
      const fits = entries.filter((entry) => (entry.wMm >= reqW && entry.lMm >= reqL) || (entry.wMm >= reqL && entry.lMm >= reqW))
      const sorted = fits.slice().sort((a, b) => a.wMm * a.lMm - b.wMm * b.lMm)
      const entry = sorted[0] || entries[entries.length - 1] || null
      return { entry, warnings: [] }
    },
    listPartCategories() {
      const map = new Map()
      for (const item of FALLBACK_STANDARD_PARTS) {
        const found = map.get(item.category)
        if (found) found.count += 1
        else map.set(item.category, { id: item.category, name: item.category, count: 1 })
      }
      return Array.from(map.values())
    },
    findParts(category, query) {
      const target = query && typeof query === 'object' ? query : {}
      const keyword = text(target.keyword).toLowerCase()
      const diameter = finite(target.diameterMm, 0)
      let list = FALLBACK_STANDARD_PARTS.filter((item) => item.category === category)
      if (keyword) list = list.filter((item) => (item.name + item.spec + item.standard).toLowerCase().includes(keyword))
      if (diameter > 0) {
        const parseDia = (item) => {
          const match = /Φ\s*([0-9.]+)/.exec(item.spec)
          return match ? Number(match[1]) : 0
        }
        list = list.slice().sort((a, b) => Math.abs(parseDia(a) - diameter) - Math.abs(parseDia(b) - diameter))
      }
      const limit = Math.max(1, Math.min(80, finite(target.limit, 20)))
      return list.slice(0, limit).map((item) => ({ ...item, matched: true }))
    },
    getPart(id) {
      const item = findPartById(text(id))
      return item ? { ...item, matched: true } : { id: text(id), matched: false }
    },
    getRates(region) {
      const key = text(region).toLowerCase()
      const found = regions.find((item) => item.id === key)
      if (found) return { ...found, requestedRegion: text(region) }
      return { ...regions[regions.length - 1], requestedRegion: text(region), matched: false }
    },
    listRegions() {
      return regions.map((item) => ({ id: item.id, name: item.name }))
    },
    getProcessTemplate() {
      return null
    },
    getProcessStep() {
      return null
    },
    getStampRules() {
      return FALLBACK_RULES
    },
    getProcessFitRules() {
      return {}
    },
  }
}

function resolveCatalog(catalog) {
  if (catalog && typeof catalog === 'object' && !Array.isArray(catalog)) {
    if (typeof catalog.getSheetMaterial === 'function' || typeof catalog.getRates === 'function' || typeof catalog.loadCatalog === 'function') return catalog
  }
  return createFallbackApi()
}

function deepMergeRules(target, patch) {
  if (!patch || typeof patch !== 'object' || Array.isArray(patch)) return target
  for (const key of Object.keys(patch)) {
    const value = patch[key]
    if (value === undefined) continue
    if (value && typeof value === 'object' && !Array.isArray(value) && target[key] && typeof target[key] === 'object' && !Array.isArray(target[key])) {
      deepMergeRules(target[key], value)
    } else {
      target[key] = value
    }
  }
  return target
}

function normalizeRules(raw) {
  const base = raw && typeof raw === 'object' ? raw : {}
  const rules = JSON.parse(JSON.stringify(FALLBACK_RULES))
  deepMergeRules(rules, base)
  const presses = Array.isArray(rules.presses) && rules.presses.length ? rules.presses : FALLBACK_RULES.presses
  rules.presses = presses.map((item) => {
    const range = Array.isArray(item.shutHeightRangeMm) ? item.shutHeightRangeMm : []
    const shutHeightMm = pickNumber(item, ['shutHeightMm', 'shutHeight', 'closedHeightMm'], 0)
    const minShut = Number.isFinite(Number(range[0])) ? Number(range[0]) : shutHeightMm
    const maxShut = Number.isFinite(Number(range[1])) ? Number(range[1]) : shutHeightMm
    return {
      tonnageT: pickNumber(item, ['tonnageT', 'tonnage', 't'], 0),
      model: pickText(item, ['model', 'code', 'name'], ''),
      shutHeightMm,
      shutHeightMinMm: minShut,
      shutHeightMaxMm: maxShut,
      strokeMm: pickNumber(item, ['strokeMm', 'stroke'], 0),
      tableWMm: pickNumber(item, ['tableWMm', 'tableW', 'tableWidthMm'], 0),
      tableLMm: pickNumber(item, ['tableLMm', 'tableL', 'tableLengthMm'], 0),
    }
  }).filter((item) => item.tonnageT > 0)
  if (!rules.presses.length) rules.presses = JSON.parse(JSON.stringify(FALLBACK_RULES.presses))
  if (!Array.isArray(rules.strip.coilWidthsMm) || !rules.strip.coilWidthsMm.length) rules.strip.coilWidthsMm = FALLBACK_RULES.strip.coilWidthsMm.slice()
  if (!Array.isArray(rules.strip.bridge) || !rules.strip.bridge.length) rules.strip.bridge = FALLBACK_RULES.strip.bridge.slice()
  if (!Array.isArray(rules.plates.thicknessByBlank) || !rules.plates.thicknessByBlank.length) rules.plates.thicknessByBlank = FALLBACK_RULES.plates.thicknessByBlank.slice()
  return rules
}

function resolveRules(api, warnings) {
  let raw = null
  try {
    raw = typeof api.getStampRules === 'function' ? api.getStampRules() : null
  } catch (error) {
    raw = null
  }
  if (!raw || typeof raw !== 'object') {
    if (Array.isArray(warnings)) warnings.push('冲压规则数据不可用，已按内置经验规则估算')
    return normalizeRules(null)
  }
  return normalizeRules(raw)
}

function resolveMaterial(api, options, analysis, warnings) {
  const requested = text(options.material) || text(analysis && analysis.product && analysis.product.materialHint) || 'SECC'
  let raw = null
  try {
    raw = typeof api.getSheetMaterial === 'function' ? api.getSheetMaterial(requested) : null
  } catch (error) {
    raw = null
  }
  if (!raw || typeof raw !== 'object') {
    const fallback = FALLBACK_MATERIALS.find((item) => item.id.toUpperCase() === requested.toUpperCase()) || FALLBACK_MATERIALS[1]
    warnings.push('板材目录不可用，材料 ' + requested + ' 按内置参考参数估算')
    return { ...fallback, materialClass: fallback.materialClass || 'other', matched: false, requested, fallbackUsed: true }
  }
  const materialClass = pickText(raw, ['materialClass', 'class', 'category'], 'other')
  return {
    id: text(raw.id) || requested,
    name: text(raw.name) || requested,
    displayName: text(raw.displayName) || text(raw.name) || requested,
    materialClass,
    materialClassLabel: MATERIAL_CLASS_LABELS[materialClass] || materialClass,
    densityGCm3: pickNumber(raw, ['densityGCm3', 'densityGPerCm3', 'density'], 7.85),
    shearStrengthMPa: pickNumber(raw, ['shearStrengthMPa', 'shearStrength', 'shearMpa'], 250),
    tensileStrengthMPa: pickNumber(raw, ['tensileStrengthMPa', 'tensileStrength', 'tensileMpa', 'tensileStrengthMpa'], 335),
    clearancePct: pickNumber(raw, ['clearancePct', 'clearanceFactorPct', 'clearance'], 7.5),
    priceCnyPerKg: pickNumber(raw, ['priceCnyPerKg', 'pricePerKg', 'priceCny'], 5.8),
    defaultThicknessMm: pickNumber(raw, ['defaultThicknessMm', 'defaultThickness', 'thicknessMm'], 1.5),
    minBendRadiusFactor: pickNumber(raw, ['minBendRadiusFactor', 'minBendRadiusRatio'], 0.8),
    springbackDeg: pickNumber(raw, ['springbackDeg', 'springback'], 2.5),
    matched: raw.matched !== false,
    requested,
  }
}

function resolveThickness(analysis, options, material, warnings) {
  const product = analysis && analysis.product ? analysis.product : {}
  const candidate = finite(options.thicknessMm, 0)
  if (candidate > 0) return { thicknessMm: round2(candidate), thicknessSource: 'input' }
  const fromProduct = finite(product.thicknessMm, 0)
  if (fromProduct > 0) {
    const source = ['input', 'drawing', 'material-default', '3d'].includes(text(product.thicknessSource)) ? text(product.thicknessSource) : 'drawing'
    return { thicknessMm: round2(fromProduct), thicknessSource: source }
  }
  const fallback = finite(material.defaultThicknessMm, 1.5)
  warnings.push('图纸未解析到板厚，已按 ' + material.name + ' 默认板厚 ' + fallback + ' mm 估算（材料默认值），请确认')
  return { thicknessMm: round2(fallback), thicknessSource: 'material-default' }
}

function normalizeOutline(raw) {
  if (!Array.isArray(raw) || raw.length < 3) return []
  const points = []
  for (const item of raw) {
    if (Array.isArray(item) && item.length >= 2) {
      const x = Number(item[0])
      const y = Number(item[1])
      if (Number.isFinite(x) && Number.isFinite(y)) points.push([round2(x), round2(y)])
    } else if (item && typeof item === 'object') {
      const x = Number(item.x !== undefined ? item.x : item.xMm)
      const y = Number(item.y !== undefined ? item.y : item.yMm)
      if (Number.isFinite(x) && Number.isFinite(y)) points.push([round2(x), round2(y)])
    }
  }
  return points.length >= 3 ? points : []
}

function outlineBounds(outline) {
  if (!Array.isArray(outline) || outline.length === 0) return { minX: 0, minY: 0, maxX: 0, maxY: 0, widthMm: 0, heightMm: 0 }
  let minX = Infinity
  let minY = Infinity
  let maxX = -Infinity
  let maxY = -Infinity
  for (const point of outline) {
    minX = Math.min(minX, point[0])
    minY = Math.min(minY, point[1])
    maxX = Math.max(maxX, point[0])
    maxY = Math.max(maxY, point[1])
  }
  return { minX, minY, maxX, maxY, widthMm: round2(maxX - minX), heightMm: round2(maxY - minY) }
}

function outlineArea(outline) {
  if (!Array.isArray(outline) || outline.length < 3) return 0
  let sum = 0
  for (let index = 0; index < outline.length; index += 1) {
    const current = outline[index]
    const next = outline[(index + 1) % outline.length]
    sum += current[0] * next[1] - next[0] * current[1]
  }
  return Math.abs(sum) / 2
}

function outlinePerimeter(outline) {
  if (!Array.isArray(outline) || outline.length < 2) return 0
  let sum = 0
  for (let index = 0; index < outline.length; index += 1) {
    const current = outline[index]
    const next = outline[(index + 1) % outline.length]
    const dx = next[0] - current[0]
    const dy = next[1] - current[1]
    sum += Math.sqrt(dx * dx + dy * dy)
  }
  return sum
}

function normalizeHoles(raw) {
  const holes = []
  for (const item of Array.isArray(raw) ? raw : []) {
    if (!item || typeof item !== 'object') continue
    const diameterMm = pickNumber(item, ['diameterMm', 'diameter', 'diaMm', 'd'], 0)
    if (diameterMm <= 0) continue
    holes.push({
      id: text(item.id) || 'H' + (holes.length + 1),
      diameterMm: round2(diameterMm),
      xMm: round2(pickNumber(item, ['xMm', 'x'], 0)),
      yMm: round2(pickNumber(item, ['yMm', 'y'], 0)),
      depthMm: round2(pickNumber(item, ['depthMm', 'depth'], 0)),
      through: item.through !== false,
      mode: text(item.mode) || 'z',
      kind: text(item.kind) || 'round',
    })
  }
  return holes
}

function normalizeOpenings(raw, thicknessMm) {
  const openings = []
  for (const item of Array.isArray(raw) ? raw : []) {
    if (!item || typeof item !== 'object') continue
    const shape = ['circle', 'rect', 'slot', 'rounded-rect', 'polygon'].includes(String(item.shape || item.kind))
      ? String(item.shape || item.kind)
      : 'polygon'
    const diameterMm = pickNumber(item, ['diameterMm', 'diameter'], 0)
    const points = Array.isArray(item.pointsMm)
      ? item.pointsMm.filter((point) => Array.isArray(point) && point.length >= 2).map((point) => [round2(point[0]), round2(point[1])])
      : []
    const widthMm = pickNumber(item, ['widthMm', 'width'], diameterMm)
    const heightMm = pickNumber(item, ['heightMm', 'height'], diameterMm)
    const areaMm2 = pickNumber(item, ['areaMm2', 'area'], shape === 'circle' ? Math.PI * diameterMm * diameterMm / 4 : widthMm * heightMm)
    const perimeterMm = pickNumber(item, ['perimeterMm', 'perimeter'], shape === 'circle' ? Math.PI * diameterMm : 2 * (widthMm + heightMm))
    if (shape === 'circle' && diameterMm <= 0.2) continue
    if (shape !== 'circle' && points.length < 3) continue
    openings.push({
      id: text(item.id) || 'O' + (openings.length + 1),
      shape,
      kind: shape,
      name: text(item.name) || (shape === 'circle' ? '圆孔' : '异形开口'),
      stage: text(item.stage) || 'web',
      through: item.through !== false,
      diameterMm: round2(diameterMm),
      widthMm: round2(widthMm),
      heightMm: round2(heightMm),
      areaMm2: round2(areaMm2),
      perimeterMm: round2(perimeterMm),
      xMm: round2(pickNumber(item, ['xMm', 'x'], 0)),
      yMm: round2(pickNumber(item, ['yMm', 'y'], 0)),
      pointsMm: shape === 'circle' ? [] : points,
      depthMm: thicknessMm,
    })
  }
  return openings
}

function normalizeBends(raw, geometryHint, warnings) {
  const bends = []
  for (const item of Array.isArray(raw) ? raw : []) {
    if (!item || typeof item !== 'object') continue
    const angleDeg = pickNumber(item, ['angleDeg', 'angle'], 90)
    const radiusMm = pickNumber(item, ['radiusMm', 'radius'], 0)
    const lengthMm = pickNumber(item, ['lengthMm', 'length', 'bendLengthMm'], 0)
    bends.push({
      id: text(item.id) || 'B' + (bends.length + 1),
      angleDeg: round2(angleDeg > 0 ? angleDeg : 90),
      radiusMm: round2(radiusMm > 0 ? radiusMm : Math.max(0.5, geometryHint.thicknessMm)),
      lengthMm: round2(lengthMm > 0 ? lengthMm : Math.min(geometryHint.blankWidthMm || 1, geometryHint.blankLengthMm || 1)),
      direction: text(item.direction) || 'up',
      note: text(item.note),
      defaulted: radiusMm <= 0 || lengthMm <= 0,
    })
  }
  if (bends.some((item) => item.defaulted)) {
    warnings.push('部分折弯缺半径或折弯线长度，已按板厚与展开宽度估算，折弯模尺寸需工艺确认')
  }
  return bends
}

function openingSizeOf(opening) {
  const width = finite(opening.widthMm, 0)
  const height = finite(opening.heightMm, 0)
  if (width > 0 || height > 0) {
    return { widthMm: round1(Math.max(width, finite(opening.diameterMm, 0))), heightMm: round1(Math.max(height, finite(opening.diameterMm, 0))) }
  }
  const points = Array.isArray(opening.pointsMm) ? opening.pointsMm : []
  if (points.length >= 3) {
    const xs = points.map((point) => finite(point[0], 0))
    const ys = points.map((point) => finite(point[1], 0))
    return { widthMm: round1(Math.max(...xs) - Math.min(...xs)), heightMm: round1(Math.max(...ys) - Math.min(...ys)) }
  }
  return { widthMm: 0, heightMm: 0 }
}

const OPENING_SHAPE_LABELS = {
  circle: '圆孔',
  rect: '矩形开口',
  slot: '长槽开口',
  'rounded-rect': '圆角矩形开口',
  polygon: '异形开口',
}

function resolveGeometry(analysis, options, material, warnings) {
  const product = analysis && analysis.product && typeof analysis.product === 'object' ? analysis.product : {}
  const drawing = analysis && analysis.drawing && typeof analysis.drawing === 'object' ? analysis.drawing : null
  const source = analysis && analysis.source && typeof analysis.source === 'object' ? analysis.source : {}
  const bbox = product.bboxMm && typeof product.bboxMm === 'object' ? product.bboxMm : {}
  const thicknessInfo = resolveThickness(analysis, options, material, warnings)
  const thicknessMm = thicknessInfo.thicknessMm
  const outline = normalizeOutline(product.outline) || []
  const drawOutline = normalizeOutline(drawing && drawing.outline) || []
  const effectiveOutline = outline.length ? outline : drawOutline
  const bounds = outlineBounds(effectiveOutline)
  const bboxX = finite(bbox.x, 0)
  const bboxY = finite(bbox.y, 0)
  let blankLengthMm = pickNumber(product, ['blankLengthMm', 'lengthMm', 'flatLengthMm'], 0)
  let blankWidthMm = pickNumber(product, ['blankWidthMm', 'widthMm', 'flatWidthMm'], 0)
  if (blankLengthMm <= 0) blankLengthMm = bounds.widthMm > 0 ? bounds.widthMm : bboxX
  if (blankWidthMm <= 0) blankWidthMm = bounds.heightMm > 0 ? bounds.heightMm : bboxY
  if (blankLengthMm <= 0 || blankWidthMm <= 0) {
    warnings.push('图纸缺少板件外形尺寸，按 100×80 mm 兜底估算，必须重新分析图纸后再开模')
    blankLengthMm = blankLengthMm > 0 ? blankLengthMm : 100
    blankWidthMm = blankWidthMm > 0 ? blankWidthMm : 80
  }
  if (blankLengthMm < blankWidthMm) {
    const swap = blankLengthMm
    blankLengthMm = blankWidthMm
    blankWidthMm = swap
  }
  let flatAreaMm2 = pickNumber(product, ['flatAreaMm2', 'flatArea', 'areaMm2'], 0)
  if (flatAreaMm2 <= 0 && effectiveOutline.length >= 3) flatAreaMm2 = outlineArea(effectiveOutline)
  if (flatAreaMm2 <= 0) {
    flatAreaMm2 = round2(blankLengthMm * blankWidthMm * 0.85)
    warnings.push('图纸缺少展开面积，已按外形 85% 兜底估算')
  }
  let flatPerimeterMm = pickNumber(product, ['flatPerimeterMm', 'perimeterMm', 'flatPerimeter'], 0)
  if (flatPerimeterMm <= 0 && effectiveOutline.length >= 3) flatPerimeterMm = outlinePerimeter(effectiveOutline)
  if (flatPerimeterMm <= 0) {
    flatPerimeterMm = round2(2 * (blankLengthMm + blankWidthMm))
    warnings.push('图纸缺少展开周长，已按外形矩形周长兜底估算，冲裁力会偏保守')
  }
  const holes = normalizeHoles(product.holes || (drawing && drawing.holes))
  if (holes.length === 0 && Array.isArray(drawing && drawing.holes)) {
    for (const item of drawing.holes) {
      if (!item || typeof item !== 'object') continue
      const diameterMm = pickNumber(item, ['diameterMm', 'diameter', 'diaMm'], 0)
      if (diameterMm > 0) holes.push({ id: 'H' + (holes.length + 1), diameterMm: round2(diameterMm), xMm: round2(pickNumber(item, ['xMm', 'x'], 0)), yMm: round2(pickNumber(item, ['yMm', 'y'], 0)), depthMm: thicknessMm, through: true, mode: 'z', kind: 'round' })
    }
  }
  const openings = normalizeOpenings(product.openings, thicknessMm)
  if (openings.length === 0 && holes.length > 0) {
    for (const hole of holes) {
      openings.push({
        id: hole.id, shape: 'circle', kind: 'circle', name: '圆孔', stage: 'web', through: hole.through !== false,
        diameterMm: hole.diameterMm, widthMm: hole.diameterMm, heightMm: hole.diameterMm,
        areaMm2: round2(Math.PI * hole.diameterMm * hole.diameterMm / 4),
        perimeterMm: round2(Math.PI * hole.diameterMm), xMm: hole.xMm, yMm: hole.yMm, pointsMm: [], depthMm: thicknessMm,
      })
    }
  }
  const openingPerimeterMm = round1(openings.reduce((sum, opening) => sum + finite(opening.perimeterMm, 0), 0))
  const openingShapes = []
  for (const shape of ['circle', 'rect', 'slot', 'rounded-rect', 'polygon']) {
    const group = openings.filter((opening) => opening.shape === shape)
    if (group.length === 0) continue
    const sizes = group.map((opening) => openingSizeOf(opening))
    const widths = sizes.map((size) => size.widthMm).filter((value) => value > 0)
    const heights = sizes.map((size) => size.heightMm).filter((value) => value > 0)
    openingShapes.push({
      shape,
      name: OPENING_SHAPE_LABELS[shape] || shape,
      count: group.length,
      areaMm2: round1(group.reduce((sum, opening) => sum + finite(opening.areaMm2, 0), 0)),
      perimeterMm: round1(group.reduce((sum, opening) => sum + finite(opening.perimeterMm, 0), 0)),
      minWidthMm: widths.length ? round1(Math.min(...widths)) : 0,
      minHeightMm: heights.length ? round1(Math.min(...heights)) : 0,
    })
  }
  const profileOpenings = openings.filter((opening) => opening.shape !== 'circle')
  const circleCount = openings.filter((opening) => opening.shape === 'circle').length || holes.length
  const profileCount = profileOpenings.length
  const minProfileWidthMm = profileOpenings.reduce((min, opening) => {
    const size = openingSizeOf(opening)
    const value = Math.min(size.widthMm > 0 ? size.widthMm : Infinity, size.heightMm > 0 ? size.heightMm : Infinity)
    if (!Number.isFinite(value)) return min
    return min === 0 ? value : Math.min(min, value)
  }, 0)
  const bendsRaw = Array.isArray(product.bends) ? product.bends : []
  const bends = normalizeBends(bendsRaw, { thicknessMm, blankLengthMm, blankWidthMm }, warnings)
  const rawFlat = product.flatPattern && typeof product.flatPattern === 'object' ? product.flatPattern : null
  const bendCount = bends.length
  const flatPattern = rawFlat ? {
    source: text(rawFlat.source) || text(source.analyzer),
    mode: text(rawFlat.mode) || (bendCount > 0 ? 'bent-flat-pattern' : 'flat-view'),
    developed: rawFlat.developed === true,
    lengthMm: round1(pickNumber(rawFlat, ['lengthMm', 'length'], blankLengthMm)),
    widthMm: round1(pickNumber(rawFlat, ['widthMm', 'width'], blankWidthMm)),
    thicknessMm: round2(pickNumber(rawFlat, ['thicknessMm', 'thickness'], thicknessMm)),
    measuredThicknessMm: round2(pickNumber(rawFlat, ['measuredThicknessMm', 'measuredThickness'], thicknessMm)),
    webWidthMm: round1(pickNumber(rawFlat, ['webWidthMm', 'webWidth'], 0)),
    flangeBottomMm: round1(pickNumber(rawFlat, ['flangeBottomMm', 'flangeBottom'], 0)),
    flangeTopMm: round1(pickNumber(rawFlat, ['flangeTopMm', 'flangeTop'], 0)),
    bendCount: Math.max(0, Math.round(pickNumber(rawFlat, ['bendCount', 'bends'], bendCount))),
    note: text(rawFlat.note),
  } : {
    source: text(source.analyzer) || 'generic-drawing',
    mode: bendCount > 0 ? 'bent-flat-pattern' : 'flat-view',
    developed: false,
    lengthMm: round1(blankLengthMm),
    widthMm: round1(blankWidthMm),
    thicknessMm: round2(thicknessMm),
    measuredThicknessMm: round2(thicknessMm),
    webWidthMm: 0,
    flangeBottomMm: 0,
    flangeTopMm: 0,
    bendCount,
    note: '',
  }
  const volumeMm3 = round1(flatAreaMm2 * thicknessMm)
  const density = finite(material.densityGCm3, 7.85)
  const weightG = round1(volumeMm3 * density * 0.001)
  const declaredWeight = pickNumber(product, ['weightG', 'weight'], 0)
  if (declaredWeight > 0 && Math.abs(declaredWeight - weightG) > Math.max(5, weightG * 0.25)) {
    warnings.push('图纸重量 ' + round1(declaredWeight) + ' g 与按展开面积估算的 ' + weightG + ' g 偏差较大，展开轮廓可能不是真实展开图')
  }
  const shellBbox = { x: round1(Math.max(bboxX, blankLengthMm)), y: round1(Math.max(bboxY, blankWidthMm)), z: round1(thicknessMm) }
  return {
    name: text(product.name) || text(source.name) || text(options.name) || 'part',
    base: text(source.base) || (drawing ? '2d' : '3d'),
    thicknessMm,
    thicknessSource: thicknessInfo.thicknessSource,
    blankLengthMm: round1(blankLengthMm),
    blankWidthMm: round1(blankWidthMm),
    flatAreaMm2: round1(flatAreaMm2),
    flatPerimeterMm: round1(flatPerimeterMm),
    outline: effectiveOutline,
    holes,
    openings,
    openingCount: openings.length,
    openingPerimeterMm,
    openingShapes,
    circleCount,
    profileCount,
    profileOpenings,
    minProfileWidthMm: round1(minProfileWidthMm),
    flatPattern,
    bends,
    weightG,
    volumeMm3,
    densityGCm3: density,
    bboxMm: shellBbox,
    holeCount: openings.length,
    bendCount,
    features: product.features && typeof product.features === 'object' ? product.features : { hole: holes.length },
    materialHint: text(product.materialHint),
    solidCount: finite(product.solidCount, 1),
  }
}

function dieTypeNameOf(id, rules) {
  const types = rules.dieType && Array.isArray(rules.dieType.types) ? rules.dieType.types : []
  const found = types.find((item) => item && text(item.id) === id)
  if (found && text(found.name)) return text(found.name)
  return DIE_TYPE_LABELS[id] || id
}

function prospectiveStationCount(geometry) {
  return 1 + Math.max(0, geometry.bendCount) + 1
}

function dieTypeRuleMatches(rule, context) {
  if (!rule || typeof rule !== 'object') return false
  const quantity = context.quantity
  if (finite(rule.minQuantity, 0) > quantity) return false
  if (Number.isFinite(Number(rule.maxQuantity)) && quantity > Number(rule.maxQuantity)) return false
  const bends = context.geometry.bendCount
  if (Number.isFinite(Number(rule.minBends)) && bends < Number(rule.minBends)) return false
  if (Number.isFinite(Number(rule.maxBends)) && bends > Number(rule.maxBends)) return false
  const holes = context.geometry.holeCount
  if (Number.isFinite(Number(rule.minHoles)) && holes < Number(rule.minHoles)) return false
  if (Number.isFinite(Number(rule.maxHoles)) && holes > Number(rule.maxHoles)) return false
  if (Number.isFinite(Number(rule.minStationCount)) && prospectiveStationCount(context.geometry) < Number(rule.minStationCount)) return false
  return true
}

function chooseDieType({ options, geometry, quantity, rules, warnings }) {
  const holes = geometry.holeCount
  const bends = geometry.bendCount
  const requested = text(options.dieType) || 'auto'
  let id = ''
  const reasons = []
  if (requested !== 'auto') {
    id = requested
    reasons.push('按调用方指定模具类型 ' + dieTypeNameOf(id, rules) + ' 设计')
    if (id === 'progressive' && bends === 0 && holes === 0) warnings.push('连续模通常用于多工步零件，本件只有落料工序，建议核对模具类型')
  } else {
    const selection = rules.dieType && Array.isArray(rules.dieType.selection) ? rules.dieType.selection : []
    const found = selection.find((rule) => dieTypeRuleMatches(rule, { quantity, geometry }))
    if (found && DIE_TYPE_LABELS[text(found.id)]) {
      id = text(found.id)
      reasons.push('按模具类型选择规则：' + (text(found.reason) || text(found.note) || '批量与工序匹配'))
    } else if (bends === 0 && holes === 0) {
      id = 'single'
      reasons.push('无孔无折弯，单工序落料模成本最低')
    } else if (bends === 0) {
      id = 'compound'
      reasons.push('平板冲孔件，复合模一次行程完成落料与冲孔')
    } else {
      id = quantity >= 20000 ? 'progressive' : 'single'
      reasons.push('含折弯件，按批量在连续模与单工序模之间选择')
    }
    if (id === 'single' && holes > 0 && quantity >= 5000) {
      id = 'compound'
      reasons.push('多孔件改用复合模，避免冲孔缺项')
    }
  }
  if (id === 'compound' && bends > 0) warnings.push('复合模不含折弯工序，折弯需另开单工序折弯模；本次报价只覆盖复合模本体，折弯模另计')
  if (id === 'single' && bends > 0) warnings.push('单工序折弯模只含折弯工序，落料与冲孔需另开模具或由剪板/激光下料，本次报价只覆盖折弯模')
  if (id === 'single' && bends === 0 && holes > 0) warnings.push('单工序落料模不含冲孔，' + holes + ' 个孔需另开冲孔模或后工序加工，本次报价只覆盖落料模')
  const stripMode = text(options.stripMode) || 'auto'
  if (id !== 'progressive' && stripMode !== 'auto' && stripMode !== 'none') warnings.push('当前模具类型不使用排样，已忽略排样方式设置')
  if (id === 'progressive' && stripMode === 'none') warnings.push('连续模必须排样，已改按单排排样')
  if (id === 'progressive' && quantity < 5000) warnings.push('订单仅 ' + quantity + ' 件，连续模模具费摊销偏高，建议核对批量或改复合模')
  if (id === 'progressive' && bends > 0) reasons.push('含 ' + bends + ' 处折弯，连续模设独立折弯工位')
  return { id, name: dieTypeNameOf(id, rules), reason: reasons.join('；'), stationCount: 0 }
}

function resolveStripMode({ dieTypeId, options, quantity, geometry, warnings }) {
  if (dieTypeId !== 'progressive') return 'none'
  const requested = text(options.stripMode) || 'auto'
  if (requested === 'double-row') return 'double-row'
  if (requested === 'single-row') return 'single-row'
  if (requested === 'none') return 'single-row'
  const rectangular = geometry.outline.length > 0 && geometry.outline.length <= 6
  if (quantity >= 100000 && rectangular && geometry.blankWidthMm <= 150) return 'double-row'
  return 'single-row'
}

function standardCoilWidth(requiredMm, rules, warnings) {
  const list = Array.isArray(rules.strip.coilWidthsMm) ? rules.strip.coilWidthsMm.slice().sort((a, b) => a - b) : FALLBACK_RULES.strip.coilWidthsMm.slice()
  const required = Math.max(1, requiredMm)
  const found = list.find((item) => item >= required - 0.001)
  if (found) {
    if (found - required > 0.5) warnings.push('条宽按标准卷宽取 ' + found + ' mm（所需 ' + round1(required) + ' mm），需确认卷料规格')
    return found
  }
  const maxWidth = finite(rules.strip.maxCoilWidthMm, list[list.length - 1] || 800)
  const custom = Math.ceil(required / 50) * 50
  warnings.push('所需条宽 ' + round1(required) + ' mm 超出标准卷宽上限 ' + maxWidth + ' mm，已按定制卷宽 ' + custom + ' mm 估算')
  return custom
}

function stripAllowanceOf(thicknessMm, rules) {
  const table = Array.isArray(rules.strip.bridge) ? rules.strip.bridge : []
  const found = table
    .filter((item) => item && thicknessMm <= finite(item.maxThicknessMm, 0) + 0.001)
    .sort((a, b) => finite(a.maxThicknessMm) - finite(b.maxThicknessMm))[0]
  if (found) return { bridge: finite(found.bridgeMm, 2), edge: finite(found.edgeMm, 2.5) }
  const last = table.length ? table[table.length - 1] : null
  if (last) return { bridge: finite(last.bridgeMm, 4), edge: finite(last.edgeMm, 5) }
  return {
    bridge: Math.max(finite(rules.strip.minBridgeMm, 1), finite(rules.strip.bridgeFactor, 1.5) * thicknessMm),
    edge: Math.max(finite(rules.strip.minEdgeMm, 1.2), finite(rules.strip.edgeFactor, 2) * thicknessMm),
  }
}

function buildStripLayout({ dieTypeId, stripMode, stationCount, geometry, material, rules, warnings }) {
  const allowance = stripAllowanceOf(geometry.thicknessMm, rules)
  const bridge = round1(allowance.bridge)
  const edge = round1(allowance.edge)
  const base = {
    mode: 'none',
    widthMm: 0,
    pitchMm: 0,
    bridgeMm: 0,
    edgeMm: 0,
    rowCount: 1,
    utilizationPct: 0,
    materialWeightPer1000Kg: 0,
    coilWidthMm: 0,
    stages: [],
    note: '单工序/复合模为整体落料，不使用条料排样',
  }
  if (dieTypeId !== 'progressive') return base
  const stations = Math.max(2, Math.round(finite(stationCount, 3)))
  const orientations = [
    { feed: geometry.blankLengthMm, across: geometry.blankWidthMm, angle: 0 },
    { feed: geometry.blankWidthMm, across: geometry.blankLengthMm, angle: 90 },
  ]
  let best = null
  for (const item of orientations) {
    const pitch = round1(item.feed + bridge)
    const requiredWidth = stripMode === 'double-row' ? round1(2 * item.across + bridge + 2 * edge) : round1(item.across + 2 * edge)
    const score = standardCoilWidth(requiredWidth, rules, []) * pitch / (stripMode === 'double-row' ? 2 : 1)
    if (!best || score < best.score) {
      best = { ...item, pitch, requiredWidth, score }
    }
  }
  const widthMm = standardCoilWidth(best.requiredWidth, rules, warnings)
  const rowCount = stripMode === 'double-row' ? 2 : 1
  const pitchMm = best.pitch
  const utilizationPct = round1(clamp((geometry.flatAreaMm2 * rowCount) / (widthMm * pitchMm) * 100, 0, 100))
  const weightPer1000 = round1(widthMm * pitchMm * geometry.thicknessMm * material.densityGCm3 / (rowCount * 1000))
  const actualEdge = (widthMm - best.across * rowCount - bridge * (rowCount - 1)) / 2
  const stages = []
  for (let station = 1; station <= stations; station += 1) {
    stages.push({ seq: station, station, id: 'station-' + station, name: '工位 ' + station, advanceMm: pitchMm, note: station === 1 ? '首工位冲孔/切边' : (station === stations ? '末工位切断落料' : '折弯/成形工位') })
  }
  return {
    mode: stripMode,
    widthMm,
    pitchMm,
    bridgeMm: bridge,
    edgeMm: round2(actualEdge),
    minimumEdgeMm: edge,
    rotationDeg: best.angle,
    rowSpacingMm: rowCount > 1 ? round2(best.across + bridge) : 0,
    rowCount,
    utilizationPct,
    materialWeightPer1000Kg: weightPer1000,
    coilWidthMm: widthMm,
    requiredWidthMm: round1(best.requiredWidth),
    feedDirection: best.feed >= best.across ? '沿长边送料' : '沿短边送料',
    stationCount: stations,
    stages,
    note: '排样按可用卷宽比较用料，搭边 ' + bridge + ' mm，居中边距 ' + round2(actualEdge) + ' mm，' + (rowCount === 2 ? '双排' : '单排') + '。送料方向与轧制纹向需工艺评审。',
  }
}

function clearanceFactorOf(material, rules) {
  const explicit = finite(material.clearancePct, 0)
  if (explicit > 0) return explicit
  const clearance = rules.clearance && typeof rules.clearance === 'object' ? rules.clearance : {}
  const byMaterial = clearance.byMaterial && typeof clearance.byMaterial === 'object' ? clearance.byMaterial : {}
  if (Number.isFinite(Number(byMaterial[material.materialClass]))) return Number(byMaterial[material.materialClass])
  const byClass = clearance.byMaterialClass && typeof clearance.byMaterialClass === 'object' ? clearance.byMaterialClass[material.materialClass] : null
  if (byClass && typeof byClass === 'object') {
    const typical = Number(byClass.typical)
    if (Number.isFinite(typical)) return typical
    const min = Number(byClass.min)
    const max = Number(byClass.max)
    if (Number.isFinite(min) && Number.isFinite(max)) return round2((min + max) / 2)
  }
  return finite(clearance.defaultFactorPct, 8)
}

function bendingGapFactorOf(rules) {
  const value = rules.clearance ? rules.clearance.bendingFactor : null
  if (typeof value === 'number' && Number.isFinite(value)) return value
  if (value && typeof value === 'object') {
    const max = Number(value.max)
    if (Number.isFinite(max)) return max
    const min = Number(value.min)
    if (Number.isFinite(min)) return min
  }
  return 1.1
}

function buildClearance({ material, thicknessMm, rules }) {
  const factorPct = clearanceFactorOf(material, rules)
  const bendingFactor = bendingGapFactorOf(rules)
  const punchingMm = round2(thicknessMm * factorPct / 100)
  const bendingMm = round2(thicknessMm * bendingFactor)
  return {
    punchingMm,
    bendingMm,
    factorPct: round2(factorPct),
    bendingFactor: round2(bendingFactor),
    basis: '冲裁单边间隙 = 板厚 ' + thicknessMm + ' mm × ' + round2(factorPct) + '%；折弯间隙 = 板厚 × ' + round2(bendingFactor),
    note: '间隙值按材料类别经验区间估算，实际按试模与断面质量微调',
  }
}

function forceFactorOf(rules, flatKey, nestedKey, nestedField, fallback) {
  const flat = Number(rules.force ? rules.force[flatKey] : NaN)
  if (Number.isFinite(flat)) return flat
  const nested = rules.force && rules.force[nestedKey] ? rules.force[nestedKey] : null
  if (nested && typeof nested === 'object') {
    for (const field of nestedField) {
      const value = Number(nested[field])
      if (Number.isFinite(value)) return value
    }
  }
  return fallback
}

function buildForces({ geometry, material, thicknessMm, rules, warnings }) {
  const holePerimeterMm = Array.isArray(geometry.openings) && geometry.openings.length > 0
    ? geometry.openings.reduce((sum, opening) => sum + finite(opening.perimeterMm, 0), 0)
    : geometry.holes.reduce((sum, hole) => sum + Math.PI * hole.diameterMm, 0)
  const shearPerimeterMm = round1(geometry.flatPerimeterMm + holePerimeterMm)
  const shearStrengthMPa = finite(material.shearStrengthMPa, 250)
  const strippingFactor = forceFactorOf(rules, 'strippingFactor', 'stripping', ['typicalFactor', 'factor'], 0.06)
  const bendingCoefficient = forceFactorOf(rules, 'bendingFactor', 'bending', ['coefficient', 'factor'], 0.6)
  const safetyFactor = forceFactorOf(rules, 'safetyFactor', 'total', ['safetyFactor'], 1.3)
  const pressLoadRatio = forceFactorOf(rules, 'pressLoadRatio', 'total', ['pressLoadRatio'], 0.8)
  const shearingKn = round2(shearPerimeterMm * thicknessMm * shearStrengthMPa / 1000)
  const strippingKn = round2(shearingKn * strippingFactor)
  let bendingKn = 0
  const bendDetails = []
  for (const bend of geometry.bends) {
    const radius = Math.max(0.2, finite(bend.radiusMm, thicknessMm))
    const forceKn = round2(bendingCoefficient * finite(material.tensileStrengthMPa, 335) * bend.lengthMm * thicknessMm * thicknessMm / (radius + thicknessMm) / 1000)
    bendingKn = round2(bendingKn + forceKn)
    bendDetails.push({ id: bend.id, lengthMm: bend.lengthMm, radiusMm: radius, forceKn })
  }
  const totalKn = round2(shearingKn + strippingKn + bendingKn)
  const requiredTonnageT = round2(totalKn * safetyFactor / TONNAGE_KN_PER_T)
  const loadRatio = clamp(pressLoadRatio, 0.5, 1)
  const requiredLoadTonnageT = round2(requiredTonnageT / loadRatio)
  if (thicknessMm > 3) warnings.push('板厚 ' + thicknessMm + ' mm 已偏厚，冲裁力与间隙需按设备能力复核')
  return {
    shearingKn,
    strippingKn,
    bendingKn,
    totalKn,
    pressTonnageT: requiredTonnageT,
    pressLoadRatio: round2(loadRatio),
    requiredLoadTonnageT,
    pressSeriesT: 0,
    safetyFactor,
    strippingFactor: round2(strippingFactor),
    bendingCoefficient: round2(bendingCoefficient),
    shearPerimeterMm,
    holePerimeterMm: round1(holePerimeterMm),
    shearStrengthMPa,
    tensileStrengthMPa: finite(material.tensileStrengthMPa, 335),
    bendDetails,
    basis: '冲裁力 = 冲裁周长 × 板厚 × 抗剪强度 / 1000；卸料力 = 冲裁力 × ' + round2(strippingFactor) + '；折弯力 = ' + round2(bendingCoefficient) + ' × 抗拉强度 × 折弯线长 × 板厚² / (R + t) / 1000；总力 × ' + safetyFactor + ' 安全系数选压力机，且不超过公称力 ' + round2(loadRatio * 100) + '%',
  }
}

function collectDieBases(api) {
  let list = []
  try {
    if (typeof api.listDieBases === 'function') list = api.listDieBases()
  } catch (error) {
    list = []
  }
  if (!Array.isArray(list) || list.length === 0) {
    try {
      const data = typeof api.loadCatalog === 'function' ? api.loadCatalog() : null
      const source = data && data.dieBases ? data.dieBases : null
      if (Array.isArray(source)) list = source
      else if (source && Array.isArray(source.series)) list = source.series
      else if (source && Array.isArray(source.entries)) list = source.entries
    } catch (error) {
      list = []
    }
  }
  const entries = []
  for (const item of Array.isArray(list) ? list : []) {
    if (!item || typeof item !== 'object') continue
    if (Array.isArray(item.sizes)) {
      for (const size of item.sizes) entries.push(normalizeDieBaseEntry(size, item))
    } else {
      entries.push(normalizeDieBaseEntry(item, null))
    }
  }
  return entries.filter((entry) => entry.wMm > 0 && entry.lMm > 0)
}

function normalizeDieBaseEntry(raw, series) {
  const parent = series && typeof series === 'object' ? series : {}
  if (Array.isArray(raw)) {
    const wMm = finite(raw[0], 0)
    const lMm = finite(raw[1], 0)
    const hMm = finite(raw[2], 0) || round1(wMm * 0.9 + lMm * 0.9)
    const upperShoeMm = finite(raw[3], 0) || 27
    const lowerShoeMm = finite(raw[4], 0) || 30
    return {
      seriesId: text(parent.seriesId || parent.id) || 'GB-T2851-1',
      seriesName: text(parent.seriesName || parent.name) || '后侧导柱模架',
      brand: text(parent.brand) || 'GB/T 2851-2008',
      material: text(parent.material) || 'Q235/45#',
      code: wMm + '×' + lMm,
      wMm,
      lMm,
      hMm,
      upperShoeMm,
      lowerShoeMm,
      guidePostDiaMm: finite(parent.guidePostDiaMm || parent.guidePostDia, 0) || 25,
      guidePostCount: finite(parent.guidePostCount, 0) || 2,
      weightKg: 0,
      priceCny: 0,
      matched: true,
    }
  }
  const wMm = pickNumber(raw, ['wMm', 'w', 'widthMm'], 0)
  const lMm = pickNumber(raw, ['lMm', 'l', 'lengthMm'], 0)
  const hMm = pickNumber(raw, ['hMm', 'h', 'heightMm', 'closedHeightMm'], 0) || round1(wMm * 0.9 + lMm * 0.9)
  const source = { ...parent, ...raw }
  const entry = {
    seriesId: pickText(source, ['seriesId', 'series'], text(parent.seriesId || parent.id) || 'GB-T2851-1'),
    seriesName: pickText(source, ['seriesName', 'name'], text(parent.seriesName) || '模架'),
    brand: pickText(source, ['brand', 'standard'], text(parent.brand) || '国标'),
    material: pickText(source, ['material'], text(parent.material) || 'Q235/45#'),
    code: pickText(source, ['code', 'spec'], wMm + '×' + lMm),
    wMm,
    lMm,
    hMm,
    upperShoeMm: pickNumber(source, ['upperShoeMm', 'upperShoe', 'topPlateMm'], 0) || 27,
    lowerShoeMm: pickNumber(source, ['lowerShoeMm', 'lowerShoe', 'bottomPlateMm'], 0) || 30,
    guidePostDiaMm: pickNumber(source, ['guidePostDiaMm', 'guidePostDia', 'guideDiaMm'], 0) || finite(parent.guidePostDiaMm, 0) || 25,
    guidePostCount: pickNumber(source, ['guidePostCount', 'guideCount'], 0) || finite(parent.guidePostCount, 0) || 2,
    weightKg: pickNumber(source, ['weightKg', 'weight'], 0),
    priceCny: pickNumber(source, ['priceCny', 'price', 'unitPriceCny'], 0),
    matched: raw.matched !== false,
  }
  if (entry.weightKg <= 0) entry.weightKg = round1(entry.wMm * entry.lMm * entry.hMm * STEEL_DENSITY_KG_PER_MM3 * 1.32)
  if (entry.priceCny <= 0) entry.priceCny = round2(entry.weightKg * 20 + 140)
  return entry
}

function computeRequiredFootprint({ dieTypeId, strip, geometry, rules }) {
  const base = rules.base && typeof rules.base === 'object' ? rules.base : {}
  let marginMm = finite(base.marginMm, 80)
  if (dieTypeId === 'progressive') marginMm = Math.max(marginMm, finite(base.progressiveMarginMm, 100))
  else if (dieTypeId === 'compound') marginMm = Math.max(marginMm, finite(base.compoundMarginMm, 90))
  const stationTotal = Math.max(strip && strip.stationCount ? strip.stationCount : 1, geometry.bendCount)
  const complex = geometry.bendCount > 0 || stationTotal > 3 || geometry.thicknessMm > 2
  if (complex) marginMm = Math.max(marginMm, finite(base.complexMarginMm, marginMm + 20))
  marginMm = round1(clamp(marginMm, finite(base.marginMm, 80), finite(base.maxMarginMm, 160)))
  let requiredWMm = 0
  let requiredLMm = 0
  if (dieTypeId === 'progressive' && strip.mode !== 'none') {
    const stationCount = Math.max(2, finite(strip.stationCount, 3))
    requiredWMm = round1(strip.widthMm + 2 * marginMm)
    requiredLMm = round1(Math.max(geometry.blankLengthMm, strip.pitchMm * stationCount) + 2 * marginMm)
  } else {
    requiredWMm = round1(geometry.blankLengthMm + 2 * marginMm)
    requiredLMm = round1(geometry.blankWidthMm + 2 * marginMm)
  }
  // 单工位工作模组与排样都需容纳，旋转送料时不可挤占落料镶块空间。
  requiredWMm = Math.max(requiredWMm, round1(geometry.blankLengthMm + 2 * marginMm))
  requiredLMm = Math.max(requiredLMm, round1(geometry.blankWidthMm + 2 * marginMm))
  return { requiredWMm, requiredLMm, marginMm }
}

function pickDieBaseEntry({ api, footprint, dieTypeId, thicknessMm, quantity, warnings }) {
  let entries = collectDieBases(api)
  if (!entries.length) {
    entries = buildFallbackDieBases()
    warnings.push('模架目录不可用，已按内置国标模架尺寸估算')
  }
  const requestedW = footprint.requiredWMm
  const requestedL = footprint.requiredLMm
  const preferFourPost = dieTypeId === 'progressive' || quantity >= 100000 || Math.max(requestedW, requestedL) >= 630 || thicknessMm > 3
  const scoreSeries = (entry) => {
    let score = 0
    if (preferFourPost && entry.guidePostCount >= 4) score -= 2
    if (!preferFourPost && entry.seriesId === 'GB-T2851-1') score -= 1
    return score
  }
  const selection = fitDieBase(entries, requestedW, requestedL, scoreSeries)
  if (selection.oversized) warnings.push('排样超目录，按' + selection.entry.code + ' mm 四导柱模架估算，按面积折算参考价，须复核导柱、模板刚度及采购报价')
  if (selection.entry.rotated) warnings.push('模架转向 90° 安装，模板、导向布置与装夹尺寸已同步，须核对设备送料方向')
  return selection
}

function selectDieSteel({ api, purpose, quantity, precision, dieLife, warnings }) {
  let steel = null
  try {
    steel = typeof api.selectDieSteel === 'function' ? api.selectDieSteel({ purpose, quantity, precision, materialId: '', thicknessMm: 0, dieLife }) : null
  } catch (error) {
    steel = null
  }
  if (!steel || typeof steel !== 'object') {
    const fallbackList = FALLBACK_DIE_STEELS
    if (purpose === 'shoe') steel = fallbackList[5]
    else if (purpose === 'plate') steel = fallbackList[4]
    else if (dieLife === 'long' || precision === 'high') steel = fallbackList[2]
    else if (quantity >= 100000 || precision === 'precision') steel = fallbackList[1]
    else steel = fallbackList[0]
  }
  const matched = steel.matched !== false
  if (!matched && typeof api.getDieSteel === 'function') warnings.push('模具钢目录未匹配 ' + text(steel.requested || steel.id) + '，已按 ' + text(steel.name) + ' 参考价估算')
  return {
    id: text(steel.id) || text(steel.name) || 'Cr12MoV',
    name: text(steel.name) || text(steel.id) || 'Cr12MoV',
    priceCnyPerKg: pickNumber(steel, ['priceCnyPerKg', 'pricePerKg', 'priceCny'], 34),
    hardnessHRC: text(steel.hardnessHRC),
    heatTreatment: text(steel.heatTreatment),
    usage: text(steel.usage),
    matched,
  }
}

function plateMaterialPrice(api, steel, warnings) {
  return { id: steel.id, name: steel.name, hardnessHRC: steel.hardnessHRC, priceCnyPerKg: steel.priceCnyPerKg, steel }
}

function makePlate({ id, name, role, wMm, lMm, thicknessMm, steel, quantity, workFactor, note }) {
  const qty = Math.max(1, Math.round(finite(quantity, 1)))
  const weightKg = round1(wMm * lMm * thicknessMm * STEEL_DENSITY_KG_PER_MM3)
  const unitPriceCny = round2(weightKg * steel.priceCnyPerKg * (workFactor === undefined ? 1.15 : workFactor) + (role === 'die-plate' ? 60 : 0))
  return {
    id,
    name,
    role,
    thicknessMm: round2(thicknessMm),
    materialId: steel.id,
    materialName: steel.name,
    hardnessHRC: steel.hardnessHRC,
    wMm: round1(wMm),
    lMm: round1(lMm),
    quantity: qty,
    unit: '件',
    weightKg: round1(weightKg * qty),
    unitPriceCny,
    priceCny: round2(unitPriceCny * qty),
    note: note || '',
  }
}

function plateThicknessEntry(maxBlankSideMm, rules) {
  const table = Array.isArray(rules.plates.thicknessByBlank) ? rules.plates.thicknessByBlank : []
  const sorted = table.slice().sort((a, b) => finite(a.maxBlankDimMm) - finite(b.maxBlankDimMm))
  return sorted.find((item) => maxBlankSideMm <= finite(item.maxBlankDimMm, 0) + 0.001) || sorted[sorted.length - 1] || { diePlateMm: 25, punchHolderMm: 25, backingPlateMm: 20, stripperPlateMm: 16 }
}

function resolvePlateSteel({ api, roleId, rules, precision, quantity, dieLife, materialClass, warnings }) {
  const roles = rules.plates && Array.isArray(rules.plates.roles) ? rules.plates.roles : []
  const role = roles.find((item) => item && text(item.id) === roleId)
  const baseId = role && text(role.materialId) ? text(role.materialId) : (roleId === 'die-plate' || roleId === 'side-cutter' ? 'Cr12MoV' : 'Q235')
  const working = roleId === 'die-plate' || roleId === 'side-cutter'
  let upgradedId = ''
  if (working && (dieLife === 'long' || materialClass === 'stainless' || materialClass === 'high-strength-steel')) upgradedId = precision === 'high' ? 'DC53' : 'SKD11'
  else if (working && precision === 'high') upgradedId = 'DC53'
  const lookup = (id) => {
    let found = null
    try {
      found = typeof api.getDieSteel === 'function' ? api.getDieSteel(id) : null
    } catch (error) {
      found = null
    }
    if (found && typeof found === 'object' && found.matched !== false && finite(found.priceCnyPerKg, 0) > 0) return found
    return null
  }
  let steel = upgradedId ? lookup(upgradedId) : null
  if (!steel) steel = lookup(baseId)
  if (!steel) {
    const fallbackId = (upgradedId && FALLBACK_DIE_STEELS.find((item) => item.id === upgradedId)) ? upgradedId : baseId
    steel = FALLBACK_DIE_STEELS.find((item) => item.id === fallbackId) || FALLBACK_DIE_STEELS[0]
    warnings.push('模具钢 ' + baseId + ' 目录价缺失，已按内置参考价估算')
  }
  return {
    id: text(steel.id) || baseId,
    name: text(steel.name) || baseId,
    priceCnyPerKg: finite(steel.priceCnyPerKg, 8),
    hardnessHRC: text(steel.hardnessHRC),
    heatTreatment: steel.heatTreatment && typeof steel.heatTreatment === 'object' ? text(steel.heatTreatment.type) : text(steel.heatTreatment),
  }
}

function plateRoleName(rules, roleId, fallback) {
  const roles = rules.plates && Array.isArray(rules.plates.roles) ? rules.plates.roles : []
  const role = roles.find((item) => item && text(item.id) === roleId)
  return role && text(role.name) ? text(role.name) : fallback
}

function buildPlates({ api, entry, geometry, dieTypeId, material, options, rules, warnings }) {
  const plateInfo = plateThicknessEntry(Math.max(geometry.blankLengthMm, geometry.blankWidthMm), rules)
  const diePlateMm = round2(finite(plateInfo.diePlateMm, 25))
  const punchHolderMm = round2(finite(plateInfo.punchHolderMm, 25))
  const backingMm = round2(finite(plateInfo.backingPlateMm, 20))
  const stripperMm = round2(finite(plateInfo.stripperPlateMm, 16))
  const upperShoeMm = round2(finite(entry.upperShoeMm, 0) || 30)
  const lowerShoeMm = round2(finite(entry.lowerShoeMm, 0) || 35)
  const minSide = Math.min(entry.wMm, entry.lMm)
  const inset = clamp(round1(minSide * finite(rules.plates.innerInsetRatio, 0.06)), 8, finite(rules.plates.maxInnerInsetMm, 30))
  const innerW = round1(entry.wMm - 2 * inset)
  const innerL = round1(entry.lMm - 2 * inset)
  const workingWeightKg = round1(innerW * innerL * (diePlateMm + punchHolderMm + stripperMm + 2 * backingMm) * STEEL_DENSITY_KG_PER_MM3)
  const steelOf = (roleId) => resolvePlateSteel({ api, roleId, rules, precision: options.precision, quantity: options.quantity, dieLife: options.dieLife, materialClass: material.materialClass, warnings })
  const shoeSteel = steelOf('upper-shoe')
  const holderSteel = steelOf('punch-holder')
  const backingSteel = steelOf('backing-plate')
  const stripperSteel = steelOf('stripper-plate')
  const dieSteel = steelOf('die-plate')
  const guideSteel = steelOf('guide-plate')
  const sideSteel = steelOf('side-cutter')
  const notes = [
    '上模座与下模座随标准模架成套采购，费用计入标准件「标准模架」行，板件行只记录结构尺寸，避免重复计价',
    '工作板（凹模板/导料板/侧刃挡块）按模具钢料费 + 备料粗加工估算，精加工与热处理工时在报价单列',
    '非工作板（固定板/垫板/卸料板）按 45# 调质料费估算',
  ]
  const shapecase = (id, name, role, w, l, t, steel, unitPrice, amount, note) => ({
    id,
    name,
    role,
    thicknessMm: round2(t),
    materialId: steel.id,
    materialName: steel.name,
    hardnessHRC: steel.hardnessHRC,
    wMm: round1(w),
    lMm: round1(l),
    quantity: 1,
    unit: '件',
    weightKg: round1(w * l * t * STEEL_DENSITY_KG_PER_MM3),
    unitPriceCny: round2(unitPrice),
    priceCny: round2(amount),
    note: note || '',
    memo: amount === 0,
  })
  const upperShoe = shapecase('upper-shoe', plateRoleName(rules, 'upper-shoe', '上模座'), 'upper-shoe', entry.wMm, entry.lMm, upperShoeMm, shoeSteel, 0, 0, notes[0] + '；含导柱导套安装孔与吊装孔')
  const lowerShoe = shapecase('lower-shoe', plateRoleName(rules, 'lower-shoe', '下模座'), 'lower-shoe', entry.wMm, entry.lMm, lowerShoeMm, shoeSteel, 0, 0, notes[0] + '；含漏料孔与地脚安装孔')
  const upperBacking = makePlate({ id: 'upper-backing', name: plateRoleName(rules, 'backing-plate', '上垫板'), role: 'backing-plate', wMm: innerW, lMm: innerL, thicknessMm: backingMm, steel: backingSteel, note: '承受凸模背压，硬度略低于凸模' })
  const punchHolder = makePlate({ id: 'punch-holder', name: plateRoleName(rules, 'punch-holder', '凸模固定板'), role: 'punch-holder', wMm: innerW, lMm: innerL, thicknessMm: punchHolderMm, steel: holderSteel, note: '冲头安装孔按 H7 配合，精加工工时见工艺' })
  const stripper = makePlate({ id: 'stripper-plate', name: plateRoleName(rules, 'stripper-plate', '卸料板'), role: 'stripper-plate', wMm: innerW, lMm: innerL, thicknessMm: stripperMm, steel: stripperSteel, note: '卸料与压料，弹簧/卸料螺钉布置见标准件' })
  const diePlate = makePlate({ id: 'die-plate', name: plateRoleName(rules, 'die-plate', '凹模板'), role: 'die-plate', wMm: innerW, lMm: innerL, thicknessMm: diePlateMm, steel: dieSteel, workFactor: 1.25, note: '刃口按板件轮廓配作，热处理 HRC ' + text(dieSteel.hardnessHRC || '58-62') })
  const lowerBacking = makePlate({ id: 'lower-backing', name: plateRoleName(rules, 'backing-plate', '下垫板'), role: 'backing-plate', wMm: innerW, lMm: innerL, thicknessMm: backingMm, steel: backingSteel, note: '落料孔让位与承压' })
  const plates = [upperShoe, upperBacking, punchHolder, stripper, diePlate, lowerBacking, lowerShoe]
  if (dieTypeId === 'progressive') {
    plates.push(makePlate({ id: 'guide-plate', name: plateRoleName(rules, 'guide-plate', '导料板'), role: 'guide-plate', wMm: innerW, lMm: 20, thicknessMm: finite(rules.plates.guidePlateMm, 16), steel: guideSteel, quantity: 2, note: '两侧各一件，控制条料送进方向' }))
    plates.push(makePlate({ id: 'side-cutter', name: plateRoleName(rules, 'side-cutter', '侧刃挡块'), role: 'side-cutter', wMm: 30, lMm: 20, thicknessMm: finite(rules.plates.sideCutterMm, 20), steel: sideSteel, quantity: 2, note: '侧刃定距与挡料' }))
  }
  return {
    plates,
    workingWeightKg,
    plateThickness: { diePlateMm, punchHolderMm, backingMm, stripperMm, upperShoeMm, lowerShoeMm },
  }
}

function punchLengthMm(plateThickness, thicknessMm) {
  return round2(plateThickness.backingMm + plateThickness.diePlateMm + thicknessMm + 0.2)
}

function buildPunches({ api, geometry, dieTypeId, plateThickness, thicknessMm, material, options, rules, warnings }) {
  const steel = resolvePlateSteel({ api, roleId: 'die-plate', rules, precision: options.precision, quantity: options.quantity, dieLife: options.dieLife, materialClass: material.materialClass, warnings })
  const punches = []
  const lengthMm = punchLengthMm(plateThickness, thicknessMm)
  const holeGroups = new Map()
  for (const hole of geometry.holes) {
    const key = String(round2(hole.diameterMm))
    const found = holeGroups.get(key)
    if (found) {
      found.count += 1
      found.positions.push({ xMm: round2(hole.xMm), yMm: round2(hole.yMm) })
      found.ids.push(hole.id)
    } else {
      holeGroups.set(key, {
        diameterMm: round2(hole.diameterMm),
        count: 1,
        ids: [hole.id],
        positions: [{ xMm: round2(hole.xMm), yMm: round2(hole.yMm) }],
      })
    }
  }
  const sortedGroups = Array.from(holeGroups.values()).sort((a, b) => a.diameterMm - b.diameterMm)
  // 冲孔工位不跟随模具类型静默丢项：单工序模按多工位冲孔安排，保证每个孔位都有冲头
  const includeHolePunches = dieTypeId === 'compound' || dieTypeId === 'progressive'
    || (dieTypeId === 'single' && (geometry.openings.length > 0 || geometry.holes.length > 1))
  if (includeHolePunches) {
    for (const group of sortedGroups) {
      const unitPrice = round2(18 + group.diameterMm * 3.2 + lengthMm * 0.25)
      punches.push({
        id: 'P' + (punches.length + 1),
        name: '冲孔凸模 Φ' + group.diameterMm,
        kind: 'hole',
        diameterMm: group.diameterMm,
        lengthMm,
        quantity: group.count,
        positionsMm: group.positions,
        materialId: steel.id,
        materialName: steel.name,
        hardnessHRC: steel.hardnessHRC,
        unit: '件',
        unitPriceCny: unitPrice,
        priceCny: round2(unitPrice * group.count),
        station: 1,
        note: '冲头材料 + 粗加工参考价，精加工/热处理工时见工艺；' + group.ids.join('、'),
      })
    }
  } else if (geometry.holes.length > 0) {
    warnings.push('单工序模未安排冲孔工位，' + geometry.holes.length + ' 个孔需后工序加工或另开冲孔模，本次报价未含冲孔冲头')
  }
  const profileGroups = new Map()
  for (const opening of geometry.openings) {
    if (!opening || opening.shape === 'circle') continue
    const key = [opening.shape, round1(opening.widthMm), round1(opening.heightMm), round1(opening.areaMm2)].join('|')
    const found = profileGroups.get(key)
    if (found) {
      found.count += 1
      found.ids.push(opening.id)
      found.openings.push(opening)
    } else {
      profileGroups.set(key, { opening, count: 1, ids: [opening.id], openings: [opening] })
    }
  }
  if (includeHolePunches) {
    for (const group of Array.from(profileGroups.values()).sort((a, b) => a.opening.areaMm2 - b.opening.areaMm2)) {
      const opening = group.opening
      const areaMm2 = finite(opening.areaMm2, 1)
      const perimeterMm = finite(opening.perimeterMm, 1)
      const unitPrice = round2(40 + perimeterMm * 0.8 + areaMm2 * 0.03 + (thicknessMm > 1.5 ? 12 : 0))
      punches.push({
        id: 'P' + (punches.length + 1),
        name: '异形冲头 ' + (opening.name || opening.shape) + ' ' + round1(opening.widthMm) + '×' + round1(opening.heightMm),
        kind: 'profile',
        shape: opening.shape,
        widthMm: round1(opening.widthMm),
        heightMm: round1(opening.heightMm),
        areaMm2: round1(areaMm2),
        perimeterMm: round1(perimeterMm),
        pointsMm: Array.isArray(opening.pointsMm) ? opening.pointsMm : [],
        diameterMm: 0,
        lengthMm: round2(lengthMm),
        quantity: group.count,
        positionsMm: group.openings.map((item) => ({ xMm: round2(item.xMm), yMm: round2(item.yMm) })),
        materialId: steel.id,
        materialName: steel.name,
        hardnessHRC: steel.hardnessHRC,
        unit: '件',
        unitPriceCny: unitPrice,
        priceCny: round2(unitPrice * group.count),
        station: 1,
        note: '异形/矩形/长槽冲头，刃口按图纸内轮廓加工；' + group.ids.join('、'),
      })
    }
  }
  const pushBlankPunch = (label, note) => {
    const stockW = round1(geometry.blankLengthMm + 20)
    const stockL = round1(geometry.blankWidthMm + 20)
    const stockT = round2(plateThickness.punchHolderMm + plateThickness.stripperMm + plateThickness.springGapMm + thicknessMm + 0.2)
    const weightKg = round1(stockW * stockL * stockT * STEEL_DENSITY_KG_PER_MM3)
    const unitPrice = round2(weightKg * steel.priceCnyPerKg * 1.5 + 180)
    punches.push({
      id: 'P' + (punches.length + 1),
      name: label,
      kind: 'blank',
      diameterMm: 0,
      lengthMm: stockT,
      quantity: 1,
      materialId: steel.id,
      materialName: steel.name,
      hardnessHRC: steel.hardnessHRC,
      unit: '件',
      unitPriceCny: unitPrice,
      priceCny: unitPrice,
      station: 1,
      note,
    })
  }
  if (dieTypeId === 'compound' || (dieTypeId === 'single' && geometry.bendCount === 0)) pushBlankPunch(dieTypeId === 'compound' ? '落料凸模（复合）' : '落料凸模', '落料刃口按展开轮廓加工，材料 + 粗加工参考价')
  if (dieTypeId === 'progressive') {
    const cutoffLength = round1(geometry.blankWidthMm)
    const unitPrice = round2(260 + cutoffLength * 2.2)
    punches.push({
      id: 'P' + (punches.length + 1),
      name: '切断落料凸模',
      kind: 'cut-off',
      diameterMm: 0,
      lengthMm: round2(lengthMm + 10),
      quantity: 1,
      materialId: steel.id,
      materialName: steel.name,
      hardnessHRC: steel.hardnessHRC,
      unit: '件',
      unitPriceCny: unitPrice,
      priceCny: unitPrice,
      station: Math.max(2, finite(geometry.bendCount, 0) + 2),
      note: '末工位切断，刃口按条料宽度加工',
    })
  }
  if (dieTypeId === 'progressive' || (dieTypeId === 'single' && geometry.bendCount > 0)) {
    for (const bend of geometry.bends) {
      const unitPrice = round2(280 + bend.lengthMm * 2.4)
      punches.push({
        id: 'P' + (punches.length + 1),
        name: '折弯凸模 ' + bend.id,
        kind: 'bend',
        diameterMm: 0,
        lengthMm: round2(bend.lengthMm),
        quantity: 1,
        materialId: steel.id,
        materialName: steel.name,
        hardnessHRC: steel.hardnessHRC,
        unit: '件',
        unitPriceCny: unitPrice,
        priceCny: unitPrice,
        station: dieTypeId === 'progressive' ? 2 : 1,
        note: '折弯角度 ' + bend.angleDeg + '°、内 R' + bend.radiusMm + ' mm，含回弹补偿修磨余量',
      })
    }
  }
  return { punches, steel }
}

function buildBendsDesign({ geometry, material, thicknessMm, dieTypeId, warnings }) {
  const minRadiusFactor = finite(material.minBendRadiusFactor, 0.8)
  return geometry.bends.map((bend, index) => {
    const minRadiusMm = round2(thicknessMm * minRadiusFactor)
    const radiusOk = bend.radiusMm + 0.01 >= minRadiusMm
    const springbackDeg = round2(finite(material.springbackDeg, 2.5) * clamp(bend.angleDeg / 90, 0.5, 1.5))
    const compensationDeg = round2(springbackDeg * 0.8)
    if (!radiusOk) warnings.push('折弯 ' + bend.id + ' 内 R' + bend.radiusMm + ' mm 小于最小弯曲半径 ' + minRadiusMm + ' mm，易开裂，需工艺评审或放大 R')
    return {
      id: bend.id,
      angleDeg: bend.angleDeg,
      radiusMm: bend.radiusMm,
      lengthMm: bend.lengthMm,
      direction: bend.direction,
      station: dieTypeId === 'progressive' ? Math.min(index + 2, Math.max(2, geometry.bendCount + 1)) : 1,
      minRadiusMm,
      radiusOk,
      springbackDeg,
      compensationDeg,
      note: '回弹按 ' + material.name + ' 经验补偿 ' + compensationDeg + '°，以试模修正为准；未做回弹仿真',
    }
  })
}

function tableFits(press, entry, tableClearance) {
  const margin = finite(tableClearance, 40)
  const fitsNormal = entry.wMm + margin <= press.tableWMm && entry.lMm + margin <= press.tableLMm
  const fitsRotated = entry.lMm + margin <= press.tableWMm && entry.wMm + margin <= press.tableLMm
  return fitsNormal || fitsRotated
}

function buildPress({ requiredTonnageT, entry, closedHeightMm, options, rules, warnings }) {
  const series = Array.isArray(rules.presses) && rules.presses.length ? rules.presses : FALLBACK_RULES.presses
  const override = finite(options.pressTonnageT, 0)
  const loadRatio = clamp(finite(rules.force && rules.force.pressLoadRatio, 0.8), 0.5, 1)
  const tableClearance = finite(rules.pressSelection && rules.pressSelection.tableClearanceMm, 40)
  const shutReserve = finite(rules.pressShutHeightReserveMm, 5)
  const requiredWithLoadT = round2(requiredTonnageT / loadRatio)
  const minTonnage = Math.max(requiredWithLoadT, override > 0 ? override : 0)
  if (override > 0 && override + 0.01 < requiredWithLoadT) warnings.push('指定压力机 ' + override + ' T 小于校核所需 ' + requiredWithLoadT + ' T（含 ' + round2(loadRatio * 100) + '% 公称力利用率），已按所需吨位重新选机')
  const sorted = series.slice().sort((a, b) => a.tonnageT - b.tonnageT)
  const candidates = sorted.filter((item) => item.tonnageT + 0.01 >= minTonnage)
  const pool = candidates
  const fits = pool.filter((item) => tableFits(item, entry, tableClearance) && closedHeightMm + shutReserve <= item.shutHeightMaxMm)
  let chosen = fits[0] || pool[pool.length - 1]
  if (!fits.length) {
    const largest = sorted[sorted.length - 1]
    const tableOk = tableFits(largest, entry, tableClearance)
    const heightOk = closedHeightMm + shutReserve <= largest.shutHeightMaxMm
    if (!tableOk || !heightOk) {
      warnings.push('按冲裁/折弯力与装模高度校核，标准压力机系列无法同时满足模架台面 ' + round1(entry.wMm) + '×' + round1(entry.lMm) + ' mm 与闭合高度 ' + round1(closedHeightMm) + ' mm，需选用非标或大台面压力机')
      chosen = largest
    } else {
      chosen = largest
      warnings.push('校核所需吨位 ' + requiredWithLoadT + ' T 超出目录压力机最大档，已按最大档 ' + largest.tonnageT + ' T 估算，不得据此选机，须另行核定设备')
    }
  } else if (chosen.tonnageT > requiredWithLoadT * 2 && override <= 0) {
    const tighter = fits.find((item) => item.tonnageT <= requiredWithLoadT * 2)
    if (tighter) chosen = tighter
  }
  const tableOk = tableFits(chosen, entry, tableClearance)
  const shutMin = finite(chosen.shutHeightMinMm, chosen.shutHeightMm)
  const shutMax = finite(chosen.shutHeightMaxMm, chosen.shutHeightMm)
  const shutHeightMarginMm = round2(shutMax - closedHeightMm)
  const padMm = closedHeightMm < shutMin ? round2(shutMin - closedHeightMm + 5) : 0
  if (!tableOk) warnings.push('压力机 ' + chosen.model + ' 台面 ' + chosen.tableWMm + '×' + chosen.tableLMm + ' mm 无法容纳模架并留出装夹空间（' + tableClearance + ' mm），需确认装夹或改选大台面设备')
  if (closedHeightMm > shutMax - shutReserve) warnings.push('模具闭合高度 ' + round1(closedHeightMm) + ' mm 超过压力机 ' + chosen.model + ' 最大装模高度 ' + shutMax + ' mm，须重新选机')
  else if (padMm > 0) warnings.push('模具闭合高度 ' + round1(closedHeightMm) + ' mm 低于压力机 ' + chosen.model + ' 最小装模高度 ' + shutMin + ' mm，需加装约 ' + padMm + ' mm 垫板')
  if (override > 0 && Math.abs(override - chosen.tonnageT) > 0.01) warnings.push('指定压力机 ' + override + ' T 校核未通过（台面/装模高度/利用率），实际按 ' + chosen.tonnageT + ' T 估算')
  return {
    tonnageT: chosen.tonnageT,
    model: chosen.model,
    shutHeightMm: chosen.shutHeightMaxMm,
    shutHeightMinMm: shutMin,
    strokeMm: chosen.strokeMm,
    tableWMm: chosen.tableWMm,
    tableLMm: chosen.tableLMm,
    requiredTonnageT: round2(requiredTonnageT),
    requiredWithLoadT,
    loadRatio: round2(loadRatio),
    closingHeightMm: round2(closedHeightMm),
    shutHeightMarginMm,
    padMm,
    tableFit: tableOk,
    tableClearanceMm: tableClearance,
    rotateForTable: tableOk && (entry.wMm + tableClearance > chosen.tableWMm || entry.lMm + tableClearance > chosen.tableLMm),
    safetyFactor: finite(rules.force && rules.force.safetyFactor, 1.3),
    checkNote: '按总力 × ' + finite(rules.force && rules.force.safetyFactor, 1.3) + ' 安全系数得到所需吨位，并按公称力利用率 ≤' + round2(loadRatio * 100) + '%、台面与装模高度校核',
  }
}

function findPart(api, category, query, fallbackPicker, warnings) {
  let list = []
  try {
    list = typeof api.findParts === 'function' ? api.findParts(category, query) : []
  } catch (error) {
    list = []
  }
  if (Array.isArray(list) && list.length > 0) {
    const first = list[0]
    return {
      id: text(first.id) || category,
      category,
      name: text(first.name) || category,
      spec: text(first.spec),
      standard: text(first.standard),
      material: text(first.material),
      unit: text(first.unit) || '件',
      unitPriceCny: pickNumber(first, ['unitPriceCny', 'priceCny', 'price', 'unitPrice'], 0),
      matched: first.matched !== false,
    }
  }
  const fallback = fallbackPicker()
  if (!fallback) {
    warnings.push('标准件目录缺少类别 ' + category + '，已按 0 元占位，报价需补价')
    return { id: category, category, name: category, spec: '', standard: '', material: '', unit: '件', unitPriceCny: 0, matched: false }
  }
  warnings.push('标准件目录不可用或缺少 ' + category + '，' + fallback.name + ' 按内置参考价估算')
  return { ...fallback, matched: false }
}

function buildStandardParts({ api, entry, dieTypeId, geometry, options, rules, warnings }) {
  const parts = []
  const dieBaseSpec = [text(entry.brand), text(entry.code)].filter(Boolean).join(' ')
  parts.push({
    id: 'die-base',
    category: 'die-base',
    name: '标准模架（上下模座 + 导柱导套）',
    spec: dieBaseSpec + ' · ' + round1(entry.hMm) + ' mm',
    standard: text(entry.brand),
    material: text(entry.material),
    quantity: 1,
    unit: '套',
    unitPriceCny: round2(entry.priceCny),
    priceCny: round2(entry.priceCny),
    matched: entry.seriesId !== 'custom',
    note: '模架成套采购价（含上下模座与导柱导套）；工作板与冲头另计',
  })
  const push = (category, name, query, qty, fallbackId) => {
    const found = findPart(api, category, query, () => FALLBACK_STANDARD_PARTS.find((item) => item.id === fallbackId), warnings)
    const quantity = Math.max(1, Math.round(finite(qty, 1)))
    const unitPrice = round2(found.unitPriceCny)
    parts.push({
      id: (found.id || category) + '-' + (parts.length + 1),
      category,
      name: found.name || name,
      spec: found.spec || '',
      standard: found.standard || '',
      material: found.material || '',
      quantity,
      unit: found.unit || '件',
      unitPriceCny: unitPrice,
      priceCny: round2(unitPrice * quantity),
      matched: found.matched !== false,
      note: '',
    })
  }
  const guideDia = round2(finite(entry.guidePostDiaMm, 25))
  const guideCount = Math.max(2, Math.round(finite(entry.guidePostCount, 2)))
  push('guide-post', '导柱', { diameterMm: guideDia, limit: 6 }, guideCount, guideDia >= 35 ? 'GP-35-260' : (guideDia >= 30 ? 'GP-30-220' : (guideDia >= 25 ? 'GP-25-180' : 'GP-20-140')))
  push('guide-bushing', '导套', { diameterMm: guideDia, limit: 6 }, guideCount, guideDia >= 35 ? 'GB-35' : (guideDia >= 30 ? 'GB-30' : (guideDia >= 25 ? 'GB-25' : 'GB-20')))
  const springCount = clamp(Math.round((entry.wMm * entry.lMm) / 15000) * 2, 4, 16)
  push('die-spring', '模具弹簧', { limit: 10 }, springCount, springCount >= 8 ? 'DS-40-80' : (springCount >= 6 ? 'DS-30-60' : 'DS-25-50'))
  const screwCount = clamp(Math.round((entry.wMm + entry.lMm) / 45), 8, 24)
  push('screw', '内六角螺钉', { limit: 8 }, screwCount, 'SC-M10')
  const dowelCount = clamp(Math.round((entry.wMm + entry.lMm) / 110), 4, 10)
  push('dowel-pin', '圆柱销', { limit: 8 }, dowelCount, 'DP-8')
  if (dieTypeId === 'compound' || dieTypeId === 'progressive') push('stripper-bolt', '卸料螺钉', { limit: 6 }, 4, 'SB-M10')
  if (dieTypeId === 'progressive') {
    push('locating-pin', '定位销', { limit: 6 }, 2, 'LP-8')
    push('side-guide', '侧导板', { limit: 6 }, 2, 'SG-160')
    if (geometry.holeCount >= 4) push('nitrogen-spring', '氮气弹簧', { limit: 6 }, 2, 'NS-32-100')
  }
  if (geometry.bendCount > 0) push('die-spring', '折弯压料弹簧', { limit: 10 }, Math.max(2, geometry.bendCount * 2), 'DS-30-60')
  void options
  return parts.map((part, index) => ({ ...part, no: index + 1 }))
}

function resolveProcessPlan({ dieTypeId, geometry, warnings }) {
  const operations = []
  const companionOperations = []
  const circleCount = Math.max(0, finite(geometry.circleCount, geometry.holes.length))
  const openingCount = Math.max(0, finite(geometry.openingCount, circleCount))
  const profileCount = Math.max(0, openingCount - circleCount)
  const diameters = Array.from(new Set(geometry.holes.map((hole) => hole.diameterMm))).filter((value) => value > 0)
  const holeNote = circleCount > 0 ? circleCount + ' × 圆孔（Φ' + diameters.join('/') + '）' : '无圆孔'
  const shapeText = Array.isArray(geometry.openingShapes)
    ? geometry.openingShapes.filter((item) => item.shape !== 'circle').map((item) => item.name + ' ' + item.count).join('、')
    : ''
  const profileNote = profileCount > 0 ? '异形开口 ' + profileCount + ' 个（' + (shapeText || '矩形/长槽/异形') + '）' : ''
  const pierceNote = [holeNote, profileNote].filter(Boolean).join(' + ')
  let station = 1
  if (dieTypeId === 'progressive') {
    if (openingCount > 0) {
      // 开口多时拆分冲孔工位：圆孔与异形分开，避免单工位冲头过密与废料干涉
      const pierceStations = openingCount > 12 ? 2 : 1
      for (let index = 0; index < pierceStations; index += 1) {
        const single = pierceStations === 1
        const name = single ? '冲孔/冲开口' : (index === 0 ? '冲圆孔' : '冲异形开口')
        const note = single ? pierceNote : (index === 0 ? holeNote : (profileNote || '矩形/长槽开口'))
        operations.push({ seq: operations.length + 1, id: index === 0 ? 'pierce' : 'pierce-profile', name, station, note })
        station += 1
      }
    } else {
      operations.push({ seq: operations.length + 1, id: 'notch', name: '切边', station, note: '外形切边与导正' })
      station += 1
    }
    for (const bend of geometry.bends) {
      operations.push({ seq: operations.length + 1, id: 'bend', name: '折弯', station, note: bend.id + ' ' + bend.angleDeg + '° / R' + bend.radiusMm })
      station += 1
    }
    operations.push({ seq: operations.length + 1, id: 'cut-off', name: '切断落料', station, note: '末工位切断' })
  } else if (dieTypeId === 'compound') {
    operations.push({ seq: 1, id: 'blank', name: '落料', station: 1, note: '外轮廓落料' })
    if (openingCount > 0) operations.push({ seq: 2, id: 'pierce', name: '冲孔/冲开口', station: 1, note: pierceNote })
    for (const bend of geometry.bends) companionOperations.push({ id: 'bend', name: '折弯（另开单工序折弯模）', note: bend.id + ' ' + bend.angleDeg + '° / R' + bend.radiusMm + '，不在本复合模内' })
  } else {
    if (geometry.bendCount > 0) {
      operations.push({ seq: 1, id: 'bend', name: '折弯', station: 1, note: geometry.bendCount + ' 处折弯，单工序折弯模' })
      if (openingCount > 0) companionOperations.push({ id: 'blank-pierce', name: '落料冲孔/冲开口（另开模具或剪板/激光下料）', note: '外形与 ' + pierceNote + ' 不在折弯模内' })
      else companionOperations.push({ id: 'blank-pierce', name: '落料（另开落料模或剪板）', note: '外形不在折弯模内' })
    } else {
      operations.push({ seq: 1, id: 'blank', name: '落料', station: 1, note: '外轮廓落料，单工序落料模' })
      if (openingCount > 0) companionOperations.push({ id: 'pierce', name: '冲孔/冲开口（另开冲孔模）', note: pierceNote + ' 不在落料模内' })
    }
  }
  if (companionOperations.length) {
    warnings.push('本方案主模只覆盖 ' + operations.map((item) => item.name).join(' + ') + '；另需 ' + companionOperations.map((item) => item.name).join('、') + '，未计入本次报价，需单独核价')
  }
  return { operations, companionOperations, stationCount: Math.max(1, station) }
}

function buildDieBaseDesign({ entry, oversized, footprint, closedHeightMm, dieTypeId, rules, warnings }) {
  void rules
  void warnings
  return {
    seriesId: text(entry.seriesId) || 'GB-T2851-1',
    seriesName: text(entry.seriesName) || '后侧导柱模架',
    brand: text(entry.brand) || 'GB/T 2851-2008',
    code: text(entry.code) || (entry.wMm + '×' + entry.lMm),
    wMm: round1(entry.wMm),
    lMm: round1(entry.lMm),
    hMm: round1(entry.hMm),
    upperShoeMm: round2(entry.upperShoeMm),
    lowerShoeMm: round2(entry.lowerShoeMm),
    guidePostDiaMm: round2(entry.guidePostDiaMm),
    guidePostCount: Math.round(entry.guidePostCount),
    material: text(entry.material) || 'Q235/45#',
    weightKg: round1(entry.weightKg),
    priceCny: round2(entry.priceCny),
    closingHeightMm: round2(closedHeightMm),
    requiredWMm: round1(footprint.requiredWMm),
    requiredLMm: round1(footprint.requiredLMm),
    marginMm: footprint.marginMm,
    oversized: oversized === true,
    rotationDeg: entry.rotated ? 90 : 0,
    dieType: dieTypeId,
    purchase: true,
    note: '模架按展开外形 + 单边余量选标准档，成套采购价计入标准件；上下模座与导柱导套随模架供货，不重复计板件料费',
  }
}

function buildAssumptions({ geometry, material, thicknessSource, options, dieType, strip, press, entry, processPlan, clearance }) {
  const list = []
  const thicknessLabel = THICKNESS_SOURCE_LABELS[thicknessSource || geometry.thicknessSource] || (thicknessSource || geometry.thicknessSource)
  const flat = geometry.flatPattern && typeof geometry.flatPattern === 'object' ? geometry.flatPattern : {}
  const shapeText = Array.isArray(geometry.openingShapes) ? geometry.openingShapes.map((item) => item.name + ' ' + item.count).join('、') : ''
  list.push('板厚 ' + geometry.thicknessMm + ' mm 来源：' + thicknessLabel + (geometry.thicknessSource === 'material-default' ? '，图纸未标注板厚，需设计确认后才能开模' : ''))
  list.push('板材 ' + material.displayName + (material.matched ? '' : '（目录未匹配，按内置参考参数估算）') + '；冲裁间隙系数 ' + finite(clearance && clearance.factorPct, 8) + '%（单边间隙 ' + finite(clearance && clearance.punchingMm, 0) + ' mm），抗剪强度 ' + material.shearStrengthMPa + ' MPa')
  list.push('展开毛坯 ' + finite(flat.lengthMm || geometry.blankLengthMm, 0) + ' × ' + finite(flat.widthMm || geometry.blankWidthMm, 0) + ' × ' + finite(geometry.thicknessMm, 0) + ' mm（' + flatPatternModeLabel(flat.mode, geometry.bendCount > 0 ? 'bent-flat-pattern' : 'flat-view') + '，来源 ' + flatPatternSourceLabel(flat.source, '图纸解析') + '），展开面积 ' + finite(geometry.flatAreaMm2, 0) + ' mm²、周长 ' + finite(geometry.flatPerimeterMm, 0) + ' mm' + (flat.note ? '；' + flat.note : ''))
  list.push('开口 ' + geometry.openingCount + ' 个（圆孔 ' + geometry.circleCount + '、异形 ' + geometry.profileCount + '）：' + (shapeText || '无开口') + '；开口周长合计 ' + finite(geometry.openingPerimeterMm, 0) + ' mm，折弯 ' + geometry.bendCount + ' 处')
  if (geometry.profileCount > 0) list.push('异形开口（矩形/长槽/多边形）由异形冲头与凹模镶块线割/电火花加工，冲头刃口强度、废料排出与防跳屑需工艺评审；报价已含异形冲头料费')
  if (geometry.bendCount > 0) list.push('弯曲件展开按中面规则化展开：翼缘孔按法兰带中心映射，法兰深度方向坐标与端部小缺口/折弯让位未逐段还原，展开长度需工艺复核')
  list.push('订单量 ' + options.quantity + ' 件（' + (options.quantity >= 100000 ? '大批量' : (options.quantity >= 10000 ? '中批量' : '小批量')) + '），模具费按整套报价，单件摊销仅供报价参考')
  list.push('模具类型 ' + dieType.name + '，' + (strip.mode === 'none' ? '不排样，整体落料' : ('条宽 ' + strip.widthMm + ' mm、步距 ' + strip.pitchMm + ' mm、' + (strip.rowCount === 2 ? '双排' : '单排') + '排样')))
  list.push('精度等级 ' + (PRECISION_LABELS[options.precision] || options.precision) + '，尺寸公差带 ' + (TOLERANCE_LABELS[options.toleranceGrade] || TOLERANCE_LABELS.normal) + '（参考文本，不是经审签公差分配）')
  list.push('模具寿命档 ' + (DIE_LIFE_LABELS[options.dieLife] || DIE_LIFE_LABELS.standard) + '，订单超出寿命档时应提高钢材档或备模')
  list.push('模架 ' + [text(entry.brand), text(entry.code)].filter(Boolean).join(' ') + ' 按标准模架成套采购（含上下模座与导柱导套），费用计入 BOM 标准件「标准模架」行；工作板与冲头按自制件计料费，避免重复计价')
  list.push('压力机按冲裁/卸料/折弯力合计 × ' + press.safetyFactor + ' 安全系数选吨位，并按公称力利用率与台面/装模高度校核；实际以工厂设备参数为准')
  if (processPlan && Array.isArray(processPlan.companionOperations) && processPlan.companionOperations.length) {
    list.push('主模只覆盖 ' + processPlan.operations.map((item) => item.name).join(' + ') + '；另需 ' + processPlan.companionOperations.map((item) => item.name).join('、') + '，未计入本次报价，需单独核价')
  }
  list.push('费用口径：设计、材料（工作板与冲头料费）、标准件采购、加工装配工时、热处理、试模与管理/风险/利润/税分项计；模架为成套外购件')
  const regionLabel = (FALLBACK_REGION_SEEDS.find((item) => item.id === options.region) || {}).name || options.region
  list.push('报价地区 ' + regionLabel + '，工时按 8 小时/班折算；含税与不含税口径见报价章节')
  list.push('本方案为参数化工程估算，未做冲压仿真、材料流动/回弹补偿、模具应力与疲劳分析、GD&T 公差分配，也未取得真实试模数据')
  list.push('二维图纸与三维模型为参考图，不是经审签正式模具图；连续模排样为规则排样，不替代工艺工程师评审')
  if (strip.mode !== 'none') list.push('条宽已按标准卷宽最近档取整，实际下料规格与卷料采购需与供应商确认')
  return list
}

function buildRisks({ analysis, geometry, material, options, dieType, strip, press, entry, footprint, processPlan, rules, warnings }) {
  const risks = []
  const push = (severity, code, title, detail, suggestion) => risks.push({ severity, code, title, detail, suggestion })
  const fit = analysis && analysis.processFit && typeof analysis.processFit === 'object' ? analysis.processFit : null
  if (fit && fit.verdict === 'conditional') {
    const titles = (Array.isArray(fit.cautions) ? fit.cautions : []).map((item) => text(item && item.title)).filter(Boolean)
    push('medium', 'process-fit-conditional', '工艺可行性为有条件通过', '分析判定为有条件通过：' + (titles.length ? titles.join('；') : '存在需要评审的条件'), '按工艺注意事项完成专项评审后再开模，必要时调整材料、板厚、孔边距或模具结构')
  }
  if (processPlan && Array.isArray(processPlan.companionOperations) && processPlan.companionOperations.length) {
    push('medium', 'companion-die', '主模未覆盖全部工序', '本方案主模只覆盖 ' + processPlan.operations.map((item) => item.name).join(' + ') + '；另需 ' + processPlan.companionOperations.map((item) => item.name).join('、') + '，未计入本次报价', '补齐其余工序模具费用后再报价，或改选连续模一次成形')
  }
  if (geometry.profileCount > 0) {
    push('medium', 'profile-openings', '异形开口需要异形冲头', '识别到 ' + geometry.profileCount + ' 个异形开口（矩形/长槽/多边形），需异形冲头与凹模镶块线割/电火花加工，刃口强度、废料排出与防跳屑需评审', '按剖视图/端子口尺寸复核冲头与镶块结构，试模前做废料排出与刃口强度验证')
  }
  if (geometry.flatPattern && geometry.flatPattern.developed && geometry.bendCount > 0) {
    push('medium', 'developed-flat-pattern', '弯曲件展开为规则化展开', '图纸为弯曲件，按中面规则化展开为 ' + finite(geometry.blankLengthMm, 0) + ' × ' + finite(geometry.blankWidthMm, 0) + ' mm 毛坯；翼缘孔按法兰带中心映射，端部小缺口与折弯让位未逐段还原', '用工艺展开图复核展开长度、折弯补偿与法兰孔位，必要时按真实展开图重新分析')
  }
  if (geometry.thicknessMm > 3) {
    push('medium', 'thick-material', '板厚偏厚', '板厚 ' + geometry.thicknessMm + ' mm，冲裁力、间隙与模具强度需要按厚板重新校核', '由工艺工程师复核冲裁间隙、压料力与模板厚度，必要时改热冲或分序冲裁')
  }
  if (material.materialClass === 'stainless' || material.materialClass === 'high-strength-steel') {
    push('medium', 'hard-material', '高强/不锈钢材料', material.name + ' 加工硬化明显、回弹大，冲裁力与模具磨损高于碳钢', '刃口优先选用 SKD11/DC53，折弯增加回弹补偿与试模修磨')
  }
  if (geometry.bends.some((bend) => bend.radiusMm + 0.01 < geometry.thicknessMm * finite(material.minBendRadiusFactor, 0.8))) {
    push('medium', 'bend-radius-small', '折弯半径偏小', '部分折弯内 R 小于材料推荐最小弯曲半径，存在开裂风险', '放大折弯内 R 或改用更软材料，试模前做折弯开裂验证')
  }
  if (dieType.id === 'progressive' && dieType.stationCount >= 6) {
    push('medium', 'many-stations', '连续模工位较多', '连续模共 ' + dieType.stationCount + ' 个工位，送料同步与模具制造精度要求高', '排样与送料机构需专项评审，预留试模调整时间')
  }
  const lifeTable = rules && rules.dieLife ? rules.dieLife : FALLBACK_RULES.dieLife
  const life = lifeTable[options.dieLife] || lifeTable.standard
  const lifeShots = finite(life && (life.shots || life.strokes), 300000)
  if (options.quantity > lifeShots) {
    push('medium', 'die-life', '订单量超过模具寿命档', '订单 ' + options.quantity + ' 件超过当前寿命档约 ' + lifeShots + ' 冲次', '改选长寿命档钢材或增设备模，按实际冲次核算模具摊销')
  }
  if (press && press.tableFit === false) {
    push('high', 'press-table', '压力机台面与模架不匹配', '所选压力机台面无法容纳模架 ' + entry.code + ' 并留出装夹空间', '换用更大台面压力机或缩小模架/排样，开模前必须确认设备')
  }
  if (entry.oversized) {
    push('medium', 'base-oversize', '模架超出标准档', '展开件与排样超出标准模架最大档，按非标模架估算', '与模架供应商确认非标模架价格与交期')
  }
  if (geometry.blankLengthMm > 1000 || geometry.blankWidthMm > 1000) {
    push('high', 'oversize-part', '板件尺寸偏大', '展开尺寸 ' + geometry.blankLengthMm + '×' + geometry.blankWidthMm + ' mm 超出常规压力机与模架适用范围', '确认设备能力，分序冲裁或改用其他工艺')
  }
  if (warnings.length > 3) {
    push('low', 'data-gaps', '输入数据存在缺口', warnings.length + ' 条估算警告，主要涉及板厚/展开/材料/目录数据', '按提示逐条补齐输入或确认假设，再进入正式开模流程')
  }
  return risks
}

function verifyDesign(design, warnings) {
  const platesCny = round2(design.plates.reduce((sum, plate) => sum + finite(plate.priceCny, 0), 0))
  const punchesCny = round2(design.punches.reduce((sum, punch) => sum + finite(punch.priceCny, 0), 0))
  const partsCny = round2(design.standardParts.reduce((sum, part) => sum + finite(part.priceCny, 0), 0))
  const bom = round2(platesCny + punchesCny + partsCny)
  if (Math.abs(bom - design.bomTotalCny) > 0.01) warnings.push('BOM 分项合计 ' + bom + ' 元与物料合计 ' + design.bomTotalCny + ' 元不一致，请检查板件/冲头/标准件计价')
  const forceSum = round2(design.force.shearingKn + design.force.strippingKn + design.force.bendingKn)
  if (Math.abs(forceSum - design.force.totalKn) > 0.01) warnings.push('冲裁/卸料/折弯力分项合计与总力不一致，请检查力计算')
  if (design.strip.mode !== 'none') {
    if (!(design.strip.widthMm > 0) || !(design.strip.pitchMm > 0)) warnings.push('连续模缺少条宽/步距，排样数据不完整')
    if (design.strip.rowCount < 1) warnings.push('排样排数无效')
  }
  if (!(design.dieBase.wMm > 0) || !(design.dieBase.lMm > 0)) warnings.push('模架尺寸缺失')
  if (design.press && !(design.press.tonnageT > 0)) warnings.push('压力机吨位缺失')
  const totalHoursHint = design.plates.reduce((sum, plate) => sum + plate.weightKg, 0)
  if (totalHoursHint <= 0) warnings.push('板件重量为 0，工时与热处理费会失真')
  const profileOpenings = finite(design.part && design.part.profileCount, 0)
  const profilePunches = (Array.isArray(design.punches) ? design.punches : []).filter((punch) => text(punch.kind) === 'profile')
  if (profileOpenings > 0 && profilePunches.length === 0) warnings.push('识别到 ' + profileOpenings + ' 个异形开口，但设计中没有异形冲头，物料清单与图纸会漏项')
  const openingCount = finite(design.part && design.part.openingCount, 0)
  const circleCount = finite(design.part && design.part.circleCount, 0)
  if (openingCount > 0 && circleCount + finite(design.part && design.part.profileCount, 0) < openingCount) warnings.push('开口数量 ' + openingCount + ' 与圆孔/异形分项之和不一致，请检查展开开口识别')
  if (design.part && design.part.flatPattern && !(finite(design.part.flatPattern.lengthMm, 0) > 0)) warnings.push('展开毛坯长度缺失')
}

export function normalizeOptions(partial) {
  return normalizeOptionsDetailed(partial).options
}

function normalizeOptionsDetailed(partial) {
  const input = partial && typeof partial === 'object' && !Array.isArray(partial) ? partial : {}
  const warnings = []
  const options = { ...DEFAULT_OPTIONS }
  const material = text(input.material)
  if (material) {
    options.material = material.toUpperCase()
    if (!SHEET_MATERIAL_IDS.includes(options.material)) {
      warnings.push('材料 ' + material + ' 不在内置板材清单（' + SHEET_MATERIAL_IDS.join('/') + '）中，将按目录匹配或兜底参数估算')
    }
  }
  const numeric = [
    ['thicknessMm', 0, 20, '板厚'],
    ['quantity', 1, 100000000, '订单数量'],
    ['tryoutRuns', 0, 10, '试模轮次'],
    ['pressTonnageT', 0, 4000, '压力机吨位'],
  ]
  for (const [key, min, max, label] of numeric) {
    const value = input[key]
    if (value === undefined || value === null || value === '') continue
    const parsed = Number(value)
    if (!Number.isFinite(parsed) || parsed < min) {
      warnings.push('部分方案选项参数无效，已按默认值估算')
      continue
    }
    options[key] = key === 'quantity' || key === 'tryoutRuns' ? Math.round(clamp(parsed, min, max)) : round2(clamp(parsed, min, max))
  }
  for (const key of Object.keys(OPTION_ENUMS)) {
    const value = input[key]
    if (value === undefined || value === null || value === '') continue
    const candidate = String(value).trim()
    if (OPTION_ENUMS[key].includes(candidate)) options[key] = candidate
    else warnings.push('部分方案选项值无效，已按默认值估算')
  }
  const region = text(input.region)
  if (region) options.region = region
  for (const key of ['build2d', 'build3d', 'buildPdf']) {
    if (typeof input[key] === 'boolean') options[key] = input[key]
  }
  if (options.currency !== 'CNY') options.currency = 'CNY'
  return { options, warnings }
}

export function designSummary(design) {
  const source = design && typeof design === 'object' ? design : {}
  const part = source.part && typeof source.part === 'object' ? source.part : {}
  const dieType = source.dieType && typeof source.dieType === 'object' ? source.dieType : {}
  const base = source.dieBase && typeof source.dieBase === 'object' ? source.dieBase : {}
  const strip = source.strip && typeof source.strip === 'object' ? source.strip : {}
  const press = source.press && typeof source.press === 'object' ? source.press : {}
  const force = source.force && typeof source.force === 'object' ? source.force : {}
  const flat = part.flatPattern && typeof part.flatPattern === 'object' ? part.flatPattern : {}
  const openingCount = finite(part.openingCount, finite(part.holeCount, 0))
  const circleCount = finite(part.circleCount, finite(part.holeCount, 0))
  const profileCount = finite(part.profileCount, Math.max(0, openingCount - circleCount))
  const shapeText = Array.isArray(part.openingShapes) ? part.openingShapes.filter((item) => item.count > 0).map((item) => item.name + ' ' + item.count).join('、') : ''
  const parts = []
  if (text(part.materialName)) parts.push(text(part.materialName))
  parts.push('板厚 ' + finite(part.thicknessMm, 0) + ' mm')
  parts.push('展开毛坯 ' + finite(flat.lengthMm || part.blankLengthMm, 0) + '×' + finite(flat.widthMm || part.blankWidthMm, 0) + ' mm（' + flatPatternModeLabel(flat.mode, 'flat-view') + '）')
  if (openingCount > 0) parts.push('开口 ' + openingCount + '（圆孔 ' + circleCount + '/异形 ' + profileCount + '）')
  if (text(dieType.name)) parts.push(dieType.name + (finite(dieType.stationCount, 1) > 1 ? '（' + dieType.stationCount + ' 工位）' : ''))
  if (base.code) parts.push(text(base.brand || base.seriesName) + ' ' + base.code)
  const oneLiner = parts.filter(Boolean).join(' · ')
  const keySpecs = []
  if (part.blankLengthMm > 0) {
    keySpecs.push('展开毛坯 ' + finite(flat.lengthMm || part.blankLengthMm, 0) + ' × ' + finite(flat.widthMm || part.blankWidthMm, 0) + ' × ' + finite(part.thicknessMm, 0) + ' mm（' + flatPatternModeLabel(flat.mode, 'flat-view') + '，来源 ' + flatPatternSourceLabel(flat.source, '图纸解析') + '），展开面积 ' + finite(part.flatAreaMm2, 0) + ' mm²、周长 ' + finite(part.flatPerimeterMm, 0) + ' mm，单件 ' + finite(part.weightG, 0) + ' g')
  }
  if (finite(flat.webWidthMm, 0) > 0 || finite(flat.flangeBottomMm, 0) > 0) {
    keySpecs.push('弯曲截面：腹板 ' + finite(flat.webWidthMm, 0) + ' mm，下翼缘 ' + finite(flat.flangeBottomMm, 0) + ' mm，上翼缘 ' + finite(flat.flangeTopMm, 0) + ' mm；折弯 ' + finite(part.bendCount, 0) + ' 处')
  }
  keySpecs.push('开口 ' + openingCount + ' 个：圆孔 ' + circleCount + '、异形 ' + profileCount + (shapeText ? '（' + shapeText + '）' : '') + '；开口周长 ' + finite(part.openingPerimeterMm, 0) + ' mm' + (finite(part.minProfileWidthMm, 0) > 0 ? '，最小异形宽 ' + finite(part.minProfileWidthMm, 0) + ' mm' : ''))
  if (dieType.name) {
    keySpecs.push(dieType.name + '：' + (Array.isArray(source.processPlan && source.processPlan.operations) ? source.processPlan.operations.map((item) => item.name).join(' + ') : '工序待定') + '；' + finite(part.bendCount, 0) + ' 处折弯')
  }
  if (base.code) keySpecs.push('模架 ' + text(base.brand || base.seriesName) + ' ' + base.code + '（' + finite(base.wMm, 0) + '×' + finite(base.lMm, 0) + '×' + finite(base.hMm, 0) + ' mm），闭合高度 ' + finite(base.closingHeightMm, 0) + ' mm，导柱 Φ' + finite(base.guidePostDiaMm, 0) + '×' + finite(base.guidePostCount, 0))
  if (strip.mode === 'none') keySpecs.push('排样：无（整体落料）')
  else keySpecs.push('排样：' + (strip.rowCount === 2 ? '双排' : '单排') + '，条宽 ' + finite(strip.widthMm, 0) + ' mm、步距 ' + finite(strip.pitchMm, 0) + ' mm、搭边 ' + finite(strip.bridgeMm, 0) + '/' + finite(strip.edgeMm, 0) + ' mm，材料利用率 ' + finite(strip.utilizationPct, 0) + '%')
  keySpecs.push('冲裁间隙 ' + finite(source.clearance && source.clearance.punchingMm, 0) + ' mm（单边），冲裁力 ' + finite(force.shearingKn, 0) + ' kN、卸料力 ' + finite(force.strippingKn, 0) + ' kN、折弯力 ' + finite(force.bendingKn, 0) + ' kN')
  keySpecs.push('压力机 ' + finite(press.tonnageT, 0) + ' T（' + text(press.model || '') + '），所需吨位 ' + finite(force.pressTonnageT, 0) + ' T × 安全系数 ' + finite(force.safetyFactor, 1.3))
  const platesCount = Array.isArray(source.plates) ? source.plates.length : 0
  const punches = Array.isArray(source.punches) ? source.punches : []
  const profilePunches = punches.filter((punch) => text(punch.kind) === 'profile')
  const holePunches = punches.filter((punch) => text(punch.kind) === 'hole')
  const partsCount = Array.isArray(source.standardParts) ? source.standardParts.length : 0
  keySpecs.push('BOM：自制板件 ' + platesCount + ' 项、冲头 ' + punches.length + ' 项（圆孔 ' + holePunches.length + ' / 异形 ' + profilePunches.length + '）、外购标准件 ' + partsCount + ' 项，合计 ' + finite(source.bomTotalCny, 0) + ' 元')
  if (source.dieLife && source.dieLife.label) keySpecs.push('模具寿命：' + source.dieLife.label)
  return { oneLiner, keySpecs }
}

export function buildScheme(input) {
  const params = input && typeof input === 'object' ? input : {}
  const analysis = params.analysis && typeof params.analysis === 'object' ? params.analysis : {}
  const api = resolveCatalog(params.catalog)
  const warnings = []
  if (api.fallback) warnings.push('标准件/材料/费率目录不可用，方案按内置参考数据估算，价格需目录校正')
  const normalized = normalizeOptionsDetailed(params.options)
  for (const item of normalized.warnings) warnings.push(item)
  const options = normalized.options
  const rules = resolveRules(api, warnings)
  const material = resolveMaterial(api, options, analysis, warnings)
  if (isFormingAnalysis(analysis)) {
    const forming = buildFormingScheme(analysis, options, api, material, warnings)
    for (const warning of forming && Array.isArray(forming.warnings) ? forming.warnings : []) {
      if (!warnings.includes(warning)) warnings.push(warning)
    }
    return { design: forming.design, risks: Array.isArray(forming.risks) ? forming.risks : [], warnings: uniqueWarnings(warnings) }
  }
  const geometry = resolveGeometry(analysis, options, material, warnings)
  const quantity = Math.max(1, Math.round(options.quantity))
  const dieTypeChoice = chooseDieType({ options, geometry, quantity, rules, warnings })
  const processPlan = resolveProcessPlan({ dieTypeId: dieTypeChoice.id, geometry, warnings })
  let stripMode = resolveStripMode({ dieTypeId: dieTypeChoice.id, options, quantity, geometry, warnings })
  if (dieTypeChoice.id === 'progressive' && stripMode === 'none') stripMode = 'single-row'
  const strip = stripMode === 'none'
    ? buildStripLayout({ dieTypeId: 'compound', stripMode: 'none', stationCount: 1, geometry, material, rules, warnings })
    : buildStripLayout({ dieTypeId: 'progressive', stripMode, stationCount: processPlan.stationCount, geometry, material, rules, warnings })
  const dieType = {
    id: dieTypeChoice.id,
    name: dieTypeChoice.name,
    label: dieTypeChoice.name,
    reason: dieTypeChoice.reason,
    stationCount: processPlan.stationCount,
  }
  const clearance = buildClearance({ material, thicknessMm: geometry.thicknessMm, rules })
  const force = buildForces({ geometry, material, thicknessMm: geometry.thicknessMm, rules, warnings })
  const footprint = computeRequiredFootprint({ dieTypeId: dieType.id, strip, geometry, rules })
  const baseSelection = pickDieBaseEntry({ api, footprint, dieTypeId: dieType.id, thicknessMm: geometry.thicknessMm, quantity, warnings })
  const entry = baseSelection.entry
  const platesResult = buildPlates({ api, entry, geometry, dieTypeId: dieType.id, material, options, rules, warnings })
  const plateThickness = platesResult.plateThickness
  const solidStackMm = round2(
    plateThickness.upperShoeMm + plateThickness.backingMm + plateThickness.punchHolderMm + plateThickness.stripperMm
    + geometry.thicknessMm + plateThickness.diePlateMm + plateThickness.backingMm + plateThickness.lowerShoeMm
  )
  plateThickness.springGapMm = round2(clamp(entry.hMm - solidStackMm, 45, 68))
  const closedHeightMm = round2(solidStackMm + plateThickness.springGapMm)
  const press = buildPress({ requiredTonnageT: force.pressTonnageT, entry, closedHeightMm, options, rules, warnings })
  force.pressSeriesT = press.tonnageT
  const punchesResult = buildPunches({ api, geometry, dieTypeId: dieType.id, plateThickness, thicknessMm: geometry.thicknessMm, material, options, rules, warnings })
  const bendsDesign = buildBendsDesign({ geometry, material, thicknessMm: geometry.thicknessMm, dieTypeId: dieType.id, warnings })
  const standardParts = buildStandardParts({ api, entry, dieTypeId: dieType.id, geometry, options, rules, warnings })
  const platesCny = round2(platesResult.plates.reduce((sum, plate) => sum + finite(plate.priceCny, 0), 0))
  const punchesCny = round2(punchesResult.punches.reduce((sum, punch) => sum + finite(punch.priceCny, 0), 0))
  const standardPartsCny = round2(standardParts.reduce((sum, part) => sum + finite(part.priceCny, 0), 0))
  const bomTotalCny = round2(platesCny + punchesCny + standardPartsCny)
  const lifeTable = rules.dieLife && typeof rules.dieLife === 'object' ? rules.dieLife : FALLBACK_RULES.dieLife
  const life = lifeTable[options.dieLife] || lifeTable.standard || FALLBACK_RULES.dieLife.standard
  const lifeShots = finite(life.shots || life.strokes, 300000)
  const dieBase = buildDieBaseDesign({ entry, oversized: baseSelection.oversized, footprint, closedHeightMm, dieTypeId: dieType.id, rules, warnings })
  dieBase.springGapMm = plateThickness.springGapMm
  const design = {
    schema: SCHEMA,
    part: {
      name: geometry.name,
      materialId: material.id,
      materialName: material.displayName || material.name,
      materialClass: material.materialClass,
      materialClassLabel: material.materialClassLabel || material.materialClass,
      thicknessMm: geometry.thicknessMm,
      thicknessSource: geometry.thicknessSource,
      blankLengthMm: geometry.blankLengthMm,
      blankWidthMm: geometry.blankWidthMm,
      flatAreaMm2: geometry.flatAreaMm2,
      flatPerimeterMm: geometry.flatPerimeterMm,
      weightG: geometry.weightG,
      volumeMm3: geometry.volumeMm3,
      holeCount: geometry.circleCount || geometry.holes.length,
      circleCount: geometry.circleCount || geometry.holes.length,
      openingCount: geometry.openingCount || geometry.holes.length,
      profileCount: geometry.profileCount || 0,
      openingShapes: geometry.openingShapes || [],
      openingPerimeterMm: geometry.openingPerimeterMm || 0,
      minProfileWidthMm: geometry.minProfileWidthMm || 0,
      flatPattern: geometry.flatPattern || null,
      developed: Boolean(geometry.flatPattern && geometry.flatPattern.developed),
      bendCount: geometry.bendCount,
      bboxMm: geometry.bboxMm,
      outline: geometry.outline,
      features: geometry.features,
    },
    dieType,
    processPlan: {
      operations: processPlan.operations,
      companionOperations: processPlan.companionOperations,
      stationCount: processPlan.stationCount,
    },
    strip,
    clearance,
    force,
    dieBase,
    plates: platesResult.plates,
    punches: punchesResult.punches,
    bends: bendsDesign,
    standardParts,
    press,
    dieLife: { id: life.id || options.dieLife, label: life.label || DIE_LIFE_LABELS[options.dieLife], shots: lifeShots },
    precision: { id: options.precision, label: PRECISION_LABELS[options.precision] || options.precision, toleranceGrade: options.toleranceGrade, toleranceBand: TOLERANCE_LABELS[options.toleranceGrade] || TOLERANCE_LABELS.normal },
    material: {
      id: material.id,
      name: material.name,
      displayName: material.displayName,
      materialClass: material.materialClass,
      materialClassLabel: material.materialClassLabel || material.materialClass,
      densityGCm3: material.densityGCm3,
      shearStrengthMPa: material.shearStrengthMPa,
      tensileStrengthMPa: material.tensileStrengthMPa,
      clearancePct: clearance.factorPct,
      priceCnyPerKg: material.priceCnyPerKg,
      matched: material.matched,
    },
    bom: {
      platesCny,
      punchesCny,
      standardPartsCny,
      totalCny: bomTotalCny,
      plateCount: platesResult.plates.length,
      punchCount: punchesResult.punches.length,
      standardPartCount: standardParts.length,
    },
    bomTotalCny,
    keySpecs: [],
    summary: { oneLiner: '' },
    assumptions: [],
    warnings: [],
  }
  design.assumptions = buildAssumptions({ geometry, material, thicknessSource: geometry.thicknessSource, options, dieType, strip, press, entry, processPlan, clearance })
  verifyDesign(design, warnings)
  design.summary = designSummary(design)
  design.keySpecs = design.summary.keySpecs.slice()
  design.warnings = uniqueWarnings(warnings)
  const risks = buildRisks({ analysis, geometry, material, options, dieType, strip, press, entry, footprint, processPlan, rules, warnings: design.warnings })
  return { design, risks, warnings: design.warnings }
}

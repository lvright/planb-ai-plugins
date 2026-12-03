/**
 * 五金模具 .hmold 截图样例：脚本内自带完整方案数据，不需要先跑输入分析或方案生成。
 *
 * 优先调用插件真实 host/preview.js 的 buildPreview 组装 .hmold，使截图看到的就是运行时
 * scene 结构；宿主模块缺席或调用失败时退回本文件的同契约组装。两条路径都不读取
 * /tmp 下其它任务的 analysis/report 产物。
 */
import path from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'

const moduleDir = path.dirname(fileURLToPath(import.meta.url))
const pluginRoot = path.resolve(moduleDir, '..', '..')

export const SAMPLE_SCHEMA = 'fabbox-hardware-mold/scene/v1'
export const SAMPLE_ID = 'bracket'
export const SAMPLE_NAME = 'bracket 五金模具方案'

function number(value, fallback = 0) {
  const parsed = Number(value)
  return Number.isFinite(parsed) ? parsed : fallback
}

/** 盒体网格：返回 [x,y,z] 顶点与三角索引，坐标已是模具毫米坐标。 */
function boxMesh(center, size) {
  const [cx, cy, cz] = center
  const [sx, sy, sz] = size
  const x0 = cx - sx / 2
  const x1 = cx + sx / 2
  const y0 = cy - sy / 2
  const y1 = cy + sy / 2
  const z0 = cz - sz / 2
  const z1 = cz + sz / 2
  const vertices = [
    [x0, y0, z0], [x1, y0, z0], [x1, y1, z0], [x0, y1, z0],
    [x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1],
  ]
  const indices = [
    0, 1, 2, 0, 2, 3,
    4, 6, 5, 4, 7, 6,
    0, 4, 5, 0, 5, 1,
    1, 5, 6, 1, 6, 2,
    2, 6, 7, 2, 7, 3,
    3, 7, 4, 3, 4, 0,
  ]
  return { vertices, indices }
}

/** 竖直圆柱网格：用于导柱/导套/冲头/弹簧，segments 决定圆周细分。 */
function cylinderMesh(cx, cy, z0, z1, radius, segments = 12) {
  const vertices = []
  const indices = []
  for (let index = 0; index < segments; index += 1) {
    const angle = (Math.PI * 2 * index) / segments
    const x = cx + Math.cos(angle) * radius
    const y = cy + Math.sin(angle) * radius
    vertices.push([x, y, z0])
    vertices.push([x, y, z1])
  }
  for (let index = 0; index < segments; index += 1) {
    const next = (index + 1) % segments
    const lower = index * 2
    const upper = lower + 1
    const nextLower = next * 2
    const nextUpper = nextLower + 1
    indices.push(lower, nextLower, nextUpper, lower, nextUpper, upper)
  }
  const bottomCenter = vertices.length
  vertices.push([cx, cy, z0])
  const topCenter = vertices.length
  vertices.push([cx, cy, z1])
  for (let index = 0; index < segments; index += 1) {
    const next = (index + 1) % segments
    indices.push(bottomCenter, next * 2, index * 2)
    indices.push(topCenter, index * 2 + 1, next * 2 + 1)
  }
  return { vertices, indices }
}

/** 盒体零件：模板/条料/镶块等规则件。 */
function boxPart(id, name, category, color, center, size, explode, opacity = 1) {
  return {
    id,
    name,
    category,
    color,
    visible: true,
    opacity,
    explode: { xMm: explode[0], yMm: explode[1], zMm: explode[2] },
    mesh: boxMesh(center, size),
  }
}

function cylinderPart(id, name, category, color, cx, cy, z0, z1, radius, explode, segments = 12, opacity = 1) {
  return {
    id,
    name,
    category,
    color,
    visible: true,
    opacity,
    explode: { xMm: explode[0], yMm: explode[1], zMm: explode[2] },
    mesh: cylinderMesh(cx, cy, z0, z1, radius, segments),
  }
}

function buildParts() {
  const parts = []
  // 下模座 → 凹模板 → 卸料板 → 凸模固定板 → 垫板 → 上模座，Z 向上叠放。
  parts.push(boxPart('lower-shoe', '下模座', 'plate', '#7f8c9b', [0, 0, 17.5], [200, 160, 35], [0, 0, -150]))
  parts.push(boxPart('die-plate', '凹模板', 'die', '#5a7d8c', [0, 0, 47.5], [200, 160, 25], [0, 0, -105]))
  parts.push(boxPart('stripper', '卸料板', 'plate', '#7f8c9b', [0, 0, 68], [200, 160, 16], [0, 0, -78], 0.92))
  parts.push(boxPart('punch-fixed', '凸模固定板', 'plate', '#7f8c9b', [0, 0, 86], [200, 160, 20], [0, 0, -52]))
  parts.push(boxPart('backing', '垫板', 'plate', '#7f8c9b', [0, 0, 100], [200, 160, 8], [0, 0, -26]))
  parts.push(boxPart('upper-shoe', '上模座', 'plate', '#7f8c9b', [0, 0, 119], [200, 160, 30], [0, 0, 40]))
  parts.push(boxPart('strip', '条料', 'strip', '#d9a441', [0, 0, 60.75], [180, 95, 1.5], [0, 0, 16], 0.86))
  parts.push(boxPart('blank', '已冲裁工件', 'other', '#8d7cc0', [0, 0, 63.5], [88, 46, 1.5], [0, 0, 24], 0.8))
  // 冲头：4 个冲孔凸模 + 1 个落料凸模。
  const punchPositions = [[30, 30], [30, -30], [-30, 30], [-30, -30]]
  punchPositions.forEach(([x, y], index) => {
    parts.push(cylinderPart('punch-' + (index + 1), '冲孔凸模 Φ' + (8 + index), 'punch', '#c08a4a', x, y, 30, 96, 4 + index * 0.3, [0, 0, 120], 12))
  })
  parts.push(boxPart('punch-blank', '落料凸模', 'punch', '#c08a4a', [0, 0, 88], [178, 93, 22], [0, 0, 120]))
  // 凹模镶块：两处异形冲裁镶件。
  parts.push(boxPart('die-insert-1', '凹模镶块 A', 'die', '#5a7d8c', [55, 45, 47.5], [38, 30, 25], [44, 0, -90]))
  parts.push(boxPart('die-insert-2', '凹模镶块 B', 'die', '#5a7d8c', [-55, -45, 47.5], [38, 30, 25], [-44, 0, -90]))
  // 导向：后侧两根导柱 + 上模导套。
  parts.push(cylinderPart('guide-post-1', '导柱 Φ28', 'guide', '#9aa6b2', -82, -62, 0, 180, 14, [0, 0, 170], 16))
  parts.push(cylinderPart('guide-post-2', '导柱 Φ28', 'guide', '#9aa6b2', 82, -62, 0, 180, 14, [0, 0, 170], 16))
  parts.push(cylinderPart('guide-bush-1', '导套 Φ28', 'guide', '#9aa6b2', -82, -62, 104, 180, 21, [0, 0, 170], 16, 0.55))
  parts.push(cylinderPart('guide-bush-2', '导套 Φ28', 'guide', '#9aa6b2', 82, -62, 104, 180, 21, [0, 0, 170], 16, 0.55))
  // 弹簧与紧固件：小件在爆炸视图里最容易遮挡，透明度略降。
  const springPositions = [[-60, 58], [0, 58], [60, 58], [-60, -58], [0, -58], [60, -58]]
  springPositions.forEach(([x, y], index) => {
    parts.push(cylinderPart('spring-' + (index + 1), '卸料弹簧 ' + (index + 1), 'spring', '#a9b4bf', x, y, 60, 80, 8, [0, 0, 60], 10, 0.9))
  })
  const screwPositions = [[-90, 70], [90, 70], [-90, -70], [90, -70], [-90, 0], [90, 0], [0, 70], [0, -70]]
  screwPositions.forEach(([x, y], index) => {
    parts.push(cylinderPart('screw-' + (index + 1), '内六角螺钉 M8', 'fastener', '#7d8794', x, y, 104, 134, 4, [0, 0, 30], 8))
  })
  return parts
}

const DESIGN = {
  schema: 'fabbox-hardware-mold/design/v1',
  part: {
    name: 'bracket',
    materialId: 'SECC',
    materialName: 'SECC 电镀锌钢板',
    thicknessMm: 1.5,
    blankLengthMm: 180,
    blankWidthMm: 95,
    flatAreaMm2: 15600,
    weightG: 201.3,
    holeCount: 4,
    bendCount: 1,
  },
  dieType: {
    id: 'progressive',
    name: '连续模（落料+冲孔+折弯）',
    reason: '订单 20000 件、4 孔 1 折弯，连续模三工位可一次送料完成落料/冲孔/折弯，效率与一致性优于复合模',
    stationCount: 3,
  },
  processPlan: {
    operations: [
      { seq: 1, id: 'pierce', name: '冲孔', station: 1, note: '4 × Φ8/Φ9' },
      { seq: 2, id: 'blank', name: '落料', station: 2, note: '外轮廓落料' },
      { seq: 3, id: 'bend', name: '折弯', station: 3, note: '90° 折弯，内半径 1.5 mm' },
    ],
    stationCount: 3,
  },
  strip: {
    mode: 'single-row',
    widthMm: 100,
    pitchMm: 100,
    bridgeMm: 2.5,
    edgeMm: 2,
    rowCount: 1,
    utilizationPct: 62.5,
    materialWeightPer1000Kg: 14.2,
    coilWidthMm: 100,
    stages: [
      { station: 1, id: 'pierce', name: '冲孔', note: '4 孔' },
      { station: 2, id: 'blank', name: '落料', note: '外形' },
      { station: 3, id: 'bend', name: '折弯', note: '90°' },
    ],
  },
  clearance: { punchingMm: 0.09, bendingMm: 0.075, factorPct: 6, basis: 't × 材料间隙系数 6%' },
  force: {
    shearingKn: 310,
    strippingKn: 22,
    bendingKn: 25,
    totalKn: 357,
    pressTonnageT: 63,
    pressSeriesT: 63,
    safetyFactor: 1.3,
  },
  dieBase: {
    seriesId: 'GB-T2851-3',
    seriesName: '后侧导柱模架',
    brand: '国标 GB/T 2851.3',
    code: '200×160',
    wMm: 200,
    lMm: 160,
    hMm: 200,
    upperShoeMm: 30,
    lowerShoeMm: 35,
    guidePostDiaMm: 28,
    guidePostCount: 2,
    material: 'Q235/45#',
    weightKg: 63,
    priceCny: 1280,
  },
  plates: [
    { id: 'upper-shoe', name: '上模座', role: 'upper-shoe', thicknessMm: 30, materialId: 'Q235', materialName: 'Q235 钢板', hardnessHRC: '', wMm: 200, lMm: 160, weightKg: 28.4, priceCny: 360 },
    { id: 'backing', name: '垫板', role: 'backing', thicknessMm: 8, materialId: '45', materialName: '45# 钢板', hardnessHRC: 'HRC 45-50', wMm: 200, lMm: 160, weightKg: 7.6, priceCny: 180 },
    { id: 'punch-fixed', name: '凸模固定板', role: 'punch-fixed', thicknessMm: 20, materialId: '45', materialName: '45# 钢板', hardnessHRC: '', wMm: 200, lMm: 160, weightKg: 18.9, priceCny: 320 },
    { id: 'stripper', name: '卸料板', role: 'stripper', thicknessMm: 16, materialId: '45', materialName: '45# 钢板', hardnessHRC: '', wMm: 200, lMm: 160, weightKg: 15.1, priceCny: 280 },
    { id: 'die-plate', name: '凹模板', role: 'die-plate', thicknessMm: 25, materialId: 'Cr12MoV', materialName: 'Cr12MoV', hardnessHRC: 'HRC 58-62', wMm: 200, lMm: 160, weightKg: 23.6, priceCny: 860 },
    { id: 'lower-shoe', name: '下模座', role: 'lower-shoe', thicknessMm: 35, materialId: 'Q235', materialName: 'Q235 钢板', hardnessHRC: '', wMm: 200, lMm: 160, weightKg: 33.2, priceCny: 420 },
    { id: 'guide-plate', name: '导料板', role: 'guide-plate', thicknessMm: 12, materialId: '45', materialName: '45# 钢板', hardnessHRC: '', wMm: 200, lMm: 160, weightKg: 11.3, priceCny: 260 },
    { id: 'side-stop', name: '侧刃挡块', role: 'side-stop', thicknessMm: 16, materialId: 'Cr12MoV', materialName: 'Cr12MoV', hardnessHRC: 'HRC 58-62', wMm: 40, lMm: 30, weightKg: 1.9, priceCny: 220 },
  ],
  punches: [
    { id: 'P1', name: '冲孔凸模 Φ8', kind: 'hole', diameterMm: 8, lengthMm: 60, quantity: 2, materialId: 'SKD11', materialName: 'SKD11', hardnessHRC: '58-62', priceCny: 180 },
    { id: 'P2', name: '冲孔凸模 Φ9', kind: 'hole', diameterMm: 9, lengthMm: 60, quantity: 2, materialId: 'SKD11', materialName: 'SKD11', hardnessHRC: '58-62', priceCny: 200 },
    { id: 'P3', name: '落料凸模', kind: 'blank', diameterMm: 0, lengthMm: 55, quantity: 1, materialId: 'Cr12MoV', materialName: 'Cr12MoV', hardnessHRC: '58-62', priceCny: 620 },
    { id: 'P4', name: '折弯凸模', kind: 'bend', diameterMm: 0, lengthMm: 45, quantity: 1, materialId: 'Cr12MoV', materialName: 'Cr12MoV', hardnessHRC: '58-62', priceCny: 480 },
    { id: 'P5', name: '凹模镶块', kind: 'insert', diameterMm: 0, lengthMm: 25, quantity: 2, materialId: 'SKD11', materialName: 'SKD11', hardnessHRC: '58-62', priceCny: 520 },
  ],
  bends: [
    { id: 'B1', angleDeg: 90, radiusMm: 1.5, lengthMm: 95, direction: 'up', note: '回弹按经验补偿 1.5°' },
  ],
  standardParts: [
    { id: 'GP-28-180', category: 'guide-post', name: '导柱', spec: 'Φ28×180', standard: 'GB/T 2861.1', quantity: 2, unit: '件', unitPriceCny: 68, priceCny: 136 },
    { id: 'GB-28-90', category: 'guide-bushing', name: '导套', spec: 'Φ28×90', standard: 'GB/T 2861.2', quantity: 2, unit: '件', unitPriceCny: 56, priceCny: 112 },
    { id: 'DS-25-50', category: 'die-spring', name: '模具弹簧', spec: 'Φ25×50', standard: 'GB/T 2861.7', quantity: 6, unit: '件', unitPriceCny: 16, priceCny: 96 },
    { id: 'SC-M8-30', category: 'screw', name: '内六角螺钉', spec: 'M8×30', standard: 'GB/T 70.1', quantity: 8, unit: '件', unitPriceCny: 1.6, priceCny: 12.8 },
    { id: 'SC-M10-40', category: 'screw', name: '内六角螺钉', spec: 'M10×40', standard: 'GB/T 70.1', quantity: 8, unit: '件', unitPriceCny: 2.4, priceCny: 19.2 },
    { id: 'DP-8-40', category: 'dowel-pin', name: '圆柱销', spec: 'Φ8×40', standard: 'GB/T 119.1', quantity: 8, unit: '件', unitPriceCny: 3.2, priceCny: 25.6 },
    { id: 'SB-M10', category: 'stripper-bolt', name: '卸料螺钉', spec: 'M10×60', standard: 'GB/T 2861.9', quantity: 6, unit: '件', unitPriceCny: 5.5, priceCny: 33 },
    { id: 'LP-12', category: 'locating-pin', name: '定位销', spec: 'Φ12×30', standard: 'GB/T 2203', quantity: 4, unit: '件', unitPriceCny: 6.8, priceCny: 27.2 },
    { id: 'SG-12', category: 'side-guide', name: '侧向导板', spec: '12×40×80', standard: 'GB/T 2861.8', quantity: 2, unit: '件', unitPriceCny: 42, priceCny: 84 },
    { id: 'NS-50', category: 'nitrogen-spring', name: '氮气弹簧', spec: '50 kN', standard: 'ISO 11990', quantity: 2, unit: '件', unitPriceCny: 380, priceCny: 760 },
  ],
  press: { tonnageT: 63, model: 'J23-63', shutHeightMm: 260, strokeMm: 100, tableWMm: 710, tableLMm: 480 },
  keySpecs: [
    '连续模三工位：冲孔 → 落料 → 折弯，单排条料 100×100 mm 步距',
    '模架 GB/T 2851.3 200×160，装模高度 260 mm，配 J23-63 压力机',
    '冲裁单边间隙 0.09 mm（6%t）；折弯间隙 0.075 mm',
    '总冲压力 357 kN，63 T 压力机安全系数 1.30',
    '材料利用率 62.5%，每千件条料 14.2 kg',
    '交期 15 天，报价 46800 元为规则估算',
  ],
  summary: { oneLiner: 'SECC 1.5 mm · 连续模三工位 · 63 T · 15 天', keySpecs: ['连续模三工位', '单排条料 100 mm 步距'] },
  assumptions: [
    '板厚 1.5 mm 来自图纸标注，材料按 SECC 假设，需客户确认',
    '订单量 20000 件，按两班制排产估算',
    '折弯回弹按经验补偿，未做回弹仿真',
    '报价按深圳地区标准工时费率，未含产品件材料费与运费',
  ],
  warnings: [
    '2D 图纸按成形件正投影近似展开，量产前需用 3D 展开模型复核条料宽度',
    '连续模送料稳定性与侧刃挡块寿命需试模验证',
  ],
}

const PROCESS = {
  workingHoursPerDay: 8,
  totalHours: 96,
  leadTimeDays: 15,
  route: [
    { seq: 1, stage: '设计', id: 'design', name: '模具设计', workshop: '工程部', hours: 18, rateCnyPerHour: 120, amountCny: 2160, note: '结构/排样/图纸' },
    { seq: 2, stage: '备料', id: 'material', name: '备料下料', workshop: '下料车间', hours: 6, rateCnyPerHour: 80, amountCny: 480, note: '模板与条料' },
    { seq: 3, stage: '粗加工', id: 'rough-mill', name: '粗铣', workshop: '机加工', hours: 8, rateCnyPerHour: 110, amountCny: 880, note: '六面粗加工' },
    { seq: 4, stage: '粗加工', id: 'rough-grind', name: '粗磨', workshop: '机加工', hours: 5, rateCnyPerHour: 110, amountCny: 550, note: '留精加工余量' },
    { seq: 5, stage: '热处理', id: 'heat', name: '真空淬火回火', workshop: '热处理', hours: 8, rateCnyPerHour: 160, amountCny: 1280, note: 'Cr12MoV/SKD11' },
    { seq: 6, stage: '精加工', id: 'finish-grind', name: '精磨', workshop: '机加工', hours: 10, rateCnyPerHour: 140, amountCny: 1400, note: '配合面与导柱孔' },
    { seq: 7, stage: '精加工', id: 'wire-cut', name: '线切割', workshop: '线割', hours: 12, rateCnyPerHour: 150, amountCny: 1800, note: '凸模/凹模轮廓' },
    { seq: 8, stage: '电火花', id: 'edm', name: '电火花清角', workshop: '电火花', hours: 6, rateCnyPerHour: 170, amountCny: 1020, note: '凹模清角与窄槽' },
    { seq: 9, stage: '装配', id: 'assembly', name: '装配调试', workshop: '装配', hours: 9, rateCnyPerHour: 100, amountCny: 900, note: '导柱导套/卸料/送料' },
    { seq: 10, stage: '试模', id: 'tryout', name: '试模', workshop: '试模', hours: 8, rateCnyPerHour: 150, amountCny: 1200, note: '2 轮，含调机' },
    { seq: 11, stage: '试模', id: 'tune', name: '参数调整', workshop: '试模', hours: 6, rateCnyPerHour: 150, amountCny: 900, note: '回弹补偿与送料' },
    { seq: 12, stage: '验收', id: 'inspect', name: '检验验收', workshop: '品质部', hours: 4, rateCnyPerHour: 90, amountCny: 360, note: '尺寸/外观/首件报告' },
  ],
}

const COST = {
  schema: 'fabbox-hardware-mold/cost/v1',
  currency: 'CNY',
  region: 'shenzhen',
  regionName: '深圳',
  lines: [
    { id: 'line-design', group: '设计', name: '模具设计', spec: '结构/排样/图纸', qty: 1, unit: '项', unitPriceCny: 4200, amountCny: 4200, note: '含 3 工位排样' },
    { id: 'line-material', group: '材料', name: '模板与条料', spec: '45#/Cr12MoV/Q235', qty: 1, unit: '套', unitPriceCny: 6800, amountCny: 6800, note: '6 块模板 + 试模条料' },
    { id: 'line-standard', group: '标准件', name: '导柱导套/弹簧/螺钉/侧导', spec: 'GB/T 2861 系列', qty: 1, unit: '套', unitPriceCny: 5200, amountCny: 5200, note: '10 类标准件' },
    { id: 'line-machining', group: '加工', name: '铣磨线割与装配', spec: '含 12 道工序', qty: 1, unit: '项', unitPriceCny: 14800, amountCny: 14800, note: '按标准工时费率' },
    { id: 'line-heat', group: '热处理', name: '真空淬火回火', spec: '58-62 HRC', qty: 1, unit: '项', unitPriceCny: 3100, amountCny: 3100, note: '工作件与镶块' },
    { id: 'line-tryout', group: '试模', name: '试模 2 轮', spec: '含调机与首件', qty: 1, unit: '项', unitPriceCny: 3200, amountCny: 3200, note: '回弹与送料调整' },
    { id: 'line-management', group: '管理费', name: '项目管理', spec: '按直接成本 8%', qty: 1, unit: '项', unitPriceCny: 3000, amountCny: 3000, note: '' },
    { id: 'line-risk', group: '风险预留', name: '风险预留', spec: '按直接成本 4%', qty: 1, unit: '项', unitPriceCny: 1500, amountCny: 1500, note: '试模超轮次预留' },
    { id: 'line-profit', group: '利润', name: '利润', spec: '按成本 7.5%', qty: 1, unit: '项', unitPriceCny: 3200, amountCny: 3200, note: '' },
    { id: 'line-tax', group: '税金', name: '增值税', spec: '13%', qty: 1, unit: '项', unitPriceCny: 1800, amountCny: 1800, note: '按未税价计' },
  ],
  groups: [
    { id: 'design', name: '设计', amountCny: 4200, pct: 9.0 },
    { id: 'material', name: '材料', amountCny: 6800, pct: 14.5 },
    { id: 'standard-parts', name: '标准件', amountCny: 5200, pct: 11.1 },
    { id: 'machining', name: '加工', amountCny: 14800, pct: 31.6 },
    { id: 'heat-treatment', name: '热处理', amountCny: 3100, pct: 6.6 },
    { id: 'tryout', name: '试模', amountCny: 3200, pct: 6.8 },
    { id: 'management', name: '管理费', amountCny: 3000, pct: 6.4 },
    { id: 'risk-reserve', name: '风险预留', amountCny: 1500, pct: 3.2 },
    { id: 'profit', name: '利润', amountCny: 3200, pct: 6.8 },
    { id: 'tax', name: '税金', amountCny: 1800, pct: 3.8 },
  ],
  directCostCny: 37300,
  materialCny: 6800,
  standardPartsCny: 5200,
  machiningCny: 14800,
  heatTreatmentCny: 3100,
  tryoutCny: 3200,
  designCny: 4200,
  managementCny: 3000,
  riskReserveCny: 1500,
  profitCny: 3200,
  taxCny: 1800,
  totalCny: 46800,
  exTaxCny: 45000,
  perPartCny: 2.34,
  quoteNo: 'HM-20261128-8842',
  terms: {
    payment: '预付 50%，验收后付 50%',
    leadTimeDays: 15,
    validityDays: 30,
    note: '报价含两轮试模与首件报告，不含产品件材料费与运费',
  },
  sensitivity: [
    { id: 'quantity', label: '订单量 ×2', deltaPct: -7.8, totalCny: 43150, note: '管理费与设计费摊薄' },
    { id: 'precision', label: '精度提升一档', deltaPct: 9.6, totalCny: 51300, note: '增加精磨与三坐标检测' },
    { id: 'lead-time', label: '交期加急 4 天', deltaPct: 6.4, totalCny: 49800, note: '加班与外协线割' },
    { id: 'die-type', label: '连续模 → 复合模', deltaPct: -12.5, totalCny: 40950, note: '少两个工位，但产线效率下降' },
  ],
  notes: ['报价为规则估算，不构成厂商报价单；实际价格以供应商评审为准。'],
  estimateRange: {
    lowCny: 41500,
    highCny: 53000,
    confidence: 'medium',
    method: '规则区间：材料/标准件 ±8%，工时 ±12%',
    basis: ['材料与标准件按 2026 年深圳市场参考价', '加工工时按标准效率，不含夜班加价'],
  },
  drivers: [
    { id: 'die-type', label: '模具类型', impact: 'high', note: '连续模三工位比复合模多两个工位的加工与标准件成本' },
    { id: 'quantity', label: '订单量', impact: 'medium', note: '影响管理与设计费摊销比例' },
    { id: 'precision', label: '精度等级', impact: 'medium', note: '精磨与检测工时随精度等级上升' },
  ],
  assumptions: ['材料牌号与板厚按输入确认', '未包含产品件材料费', '未做回弹、模具应力与寿命仿真'],
  rfq: { schema: 'fabbox-hardware-mold/rfq/v1', title: 'bracket 连续模询价包', markdown: '## bracket 连续模询价\n\n- 板件：SECC 1.5 mm，4 孔 1 折弯\n- 模具：连续模三工位，GB/T 2851.3 200×160\n- 数量：1 套\n' },
}

function drawingFrame({ width, height, title, code, sheetScale, body }) {
  const margin = 24
  return [
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ' + width + ' ' + height + '" width="' + width + '" height="' + height + '">',
    '<rect x="0" y="0" width="' + width + '" height="' + height + '" fill="#ffffff"/>',
    '<rect x="' + margin + '" y="' + margin + '" width="' + (width - margin * 2) + '" height="' + (height - margin * 2) + '" fill="none" stroke="#1f2937" stroke-width="2"/>',
    '<text x="' + (margin + 16) + '" y="' + (margin + 34) + '" font-family="PingFang SC, sans-serif" font-size="20" fill="#111827">' + title + '</text>',
    '<text x="' + (margin + 16) + '" y="' + (margin + 56) + '" font-family="PingFang SC, sans-serif" font-size="12" fill="#4b5563">五金模具工程 · 参考示意图（非经审签正式图）</text>',
    body,
    // 标题栏固定在右下角，保持工程图习惯。
    '<g font-family="PingFang SC, sans-serif" font-size="11" fill="#111827">',
    '<rect x="' + (width - margin - 300) + '" y="' + (height - margin - 86) + '" width="300" height="86" fill="#ffffff" stroke="#1f2937" stroke-width="1.5"/>',
    '<line x1="' + (width - margin - 300) + '" y1="' + (height - margin - 56) + '" x2="' + (width - margin) + '" y2="' + (height - margin - 56) + '" stroke="#1f2937"/>',
    '<line x1="' + (width - margin - 300) + '" y1="' + (height - margin - 28) + '" x2="' + (width - margin) + '" y2="' + (height - margin - 28) + '" stroke="#1f2937"/>',
    '<line x1="' + (width - margin - 120) + '" y1="' + (height - margin - 86) + '" x2="' + (width - margin - 120) + '" y2="' + (height - margin) + '" stroke="#1f2937"/>',
    '<line x1="' + (width - margin - 120) + '" y1="' + (height - margin - 56) + '" x2="' + (width - margin) + '" y2="' + (height - margin - 56) + '" stroke="#1f2937"/>',
    '<text x="' + (width - margin - 292) + '" y="' + (height - margin - 66) + '">图名：' + title + '</text>',
    '<text x="' + (width - margin - 292) + '" y="' + (height - margin - 38) + '">图号：' + code + '</text>',
    '<text x="' + (width - margin - 292) + '" y="' + (height - margin - 10) + '">比例：' + sheetScale + '　共 4 张</text>',
    '<text x="' + (width - margin - 112) + '" y="' + (height - margin - 66) + '">材料：SECC 1.5</text>',
    '<text x="' + (width - margin - 112) + '" y="' + (height - margin - 38) + '">设计：FABBOX</text>',
    '<text x="' + (width - margin - 112) + '" y="' + (height - margin - 10) + '">2026-11-28</text>',
    '</g>',
    '</svg>',
  ].join('')
}

function buildDrawings() {
  const assemblyBody = [
    // 主剖视：板叠用横向长条表示，右侧留出导柱与工件。
    '<g stroke="#1f2937" fill="#f8fafc">',
    '<rect x="90" y="150" width="260" height="60" stroke-width="1.5"/>',
    '<rect x="90" y="212" width="260" height="34" stroke-width="1.5"/>',
    '<rect x="90" y="248" width="260" height="26" stroke-width="1.5"/>',
    '<rect x="90" y="276" width="260" height="30" stroke-width="1.5"/>',
    '<rect x="90" y="308" width="260" height="18" stroke-width="1.5"/>',
    '<rect x="90" y="328" width="260" height="48" stroke-width="1.5"/>',
    '</g>',
    '<g stroke="#b45309" stroke-width="2" fill="none">',
    '<line x1="150" y1="150" x2="150" y2="328"/>',
    '<line x1="330" y1="150" x2="330" y2="328"/>',
    '</g>',
    '<g stroke="#0f879e" stroke-width="1.5" fill="none" stroke-dasharray="6 4">',
    '<rect x="120" y="286" width="190" height="6"/>',
    '</g>',
    '<g font-family="PingFang SC, sans-serif" font-size="10" fill="#374151">',
    '<text x="356" y="164">上模座</text>',
    '<text x="356" y="238">凸模固定板</text>',
    '<text x="356" y="266">卸料板</text>',
    '<text x="356" y="296">凹模板</text>',
    '<text x="356" y="316">垫板</text>',
    '<text x="356" y="360">下模座</text>',
    '<text x="136" y="344">条料 180×95×1.5 / 步距 100</text>',
    '</g>',
    // 俯视：模架轮廓 + 导柱 + 凹模孔位。
    '<g transform="translate(520,140)">',
    '<rect x="0" y="0" width="300" height="240" fill="#ffffff" stroke="#1f2937" stroke-width="1.5"/>',
    '<rect x="30" y="30" width="240" height="180" fill="none" stroke="#6b7280" stroke-dasharray="5 4"/>',
    '<circle cx="28" cy="28" r="14" fill="#e5e7eb" stroke="#1f2937"/>',
    '<circle cx="272" cy="28" r="14" fill="#e5e7eb" stroke="#1f2937"/>',
    '<circle cx="120" cy="100" r="13" fill="none" stroke="#1f2937" stroke-width="1.6"/>',
    '<circle cx="180" cy="100" r="13" fill="none" stroke="#1f2937" stroke-width="1.6"/>',
    '<circle cx="120" cy="150" r="13" fill="none" stroke="#1f2937" stroke-width="1.6"/>',
    '<circle cx="180" cy="150" r="13" fill="none" stroke="#1f2937" stroke-width="1.6"/>',
    '<path d="M90 120 L120 120 M90 130 L120 130" stroke="#b45309" stroke-width="1.6"/>',
    '<text x="0" y="-8" font-family="PingFang SC, sans-serif" font-size="11" fill="#374151">俯视（凹模孔位）</text>',
    '</g>',
    // 明细表摘要与技术条件。
    '<g font-family="PingFang SC, sans-serif" font-size="10" fill="#111827">',
    '<text x="90" y="420">技术条件：</text>',
    '<text x="90" y="438">1. 冲裁单边间隙 0.09 mm（6%t），折弯间隙 0.075 mm；</text>',
    '<text x="90" y="456">2. 工作件淬火回火 58-62 HRC，导柱导套配合 H7/h6；</text>',
    '<text x="90" y="474">3. 装配后空运转灵活，模架平行度 ≤0.03/300；</text>',
    '<text x="90" y="492">4. 尺寸为参考值，未做回弹补偿仿真与试模数据校核。</text>',
    '<text x="600" y="420">零件明细（部分）：</text>',
    '<text x="600" y="438">上模座 / 凸模固定板 / 卸料板 / 凹模板 / 下模座</text>',
    '<text x="600" y="456">导柱 Φ28×2、导套 Φ28×2、模具弹簧 ×6</text>',
    '<text x="600" y="474">冲孔凸模 Φ8×2、Φ9×2、落料凸模、折弯凸模</text>',
    '</g>',
  ].join('')

  const stripBody = [
    '<g>',
    '<rect x="120" y="200" width="640" height="180" fill="#fff7e6" stroke="#1f2937" stroke-width="1.5"/>',
    '<rect x="160" y="200" width="560" height="180" fill="none" stroke="#6b7280" stroke-dasharray="6 4"/>',
    '<circle cx="230" cy="260" r="16" fill="#ffffff" stroke="#1f2937" stroke-width="1.6"/>',
    '<circle cx="330" cy="260" r="16" fill="#ffffff" stroke="#1f2937" stroke-width="1.6"/>',
    '<circle cx="230" cy="320" r="16" fill="#ffffff" stroke="#1f2937" stroke-width="1.6"/>',
    '<circle cx="330" cy="320" r="16" fill="#ffffff" stroke="#1f2937" stroke-width="1.6"/>',
    '<line x1="420" y1="200" x2="420" y2="380" stroke="#b45309" stroke-width="2" stroke-dasharray="8 5"/>',
    '<line x1="520" y1="200" x2="520" y2="380" stroke="#b45309" stroke-width="2" stroke-dasharray="8 5"/>',
    '<text x="430" y="192" font-family="PingFang SC, sans-serif" font-size="11" fill="#b45309">折弯线 90°</text>',
    '</g>',
    // 步距与条宽尺寸标注。
    '<g stroke="#0f879e" stroke-width="1.2" fill="none">',
    '<line x1="160" y1="420" x2="260" y2="420"/>',
    '<line x1="160" y1="414" x2="160" y2="426"/>',
    '<line x1="260" y1="414" x2="260" y2="426"/>',
    '<line x1="100" y1="200" x2="100" y2="380"/>',
    '<line x1="94" y1="200" x2="106" y2="200"/>',
    '<line x1="94" y1="380" x2="106" y2="380"/>',
    '</g>',
    '<g font-family="PingFang SC, sans-serif" font-size="11" fill="#0f879e">',
    '<text x="176" y="414">步距 100</text>',
    '<text x="40" y="296">条宽 100</text>',
    '</g>',
    '<g font-family="PingFang SC, sans-serif" font-size="11" fill="#111827">',
    '<text x="120" y="452">排样：单排，条宽 100 mm，步距 100 mm，搭边 2.5 mm，边距 2 mm</text>',
    '<text x="120" y="472">材料利用率 62.5%，每千件条料 14.2 kg，卷宽 100 mm</text>',
    '<text x="120" y="492">工位：1 冲孔 → 2 落料 → 3 折弯；送料方向 →</text>',
    '</g>',
  ].join('')

  const plateBody = [
    '<g>',
    '<rect x="140" y="140" width="420" height="300" fill="#ffffff" stroke="#1f2937" stroke-width="1.8"/>',
    '<circle cx="230" cy="230" r="22" fill="none" stroke="#1f2937" stroke-width="1.8"/>',
    '<circle cx="350" cy="230" r="22" fill="none" stroke="#1f2937" stroke-width="1.8"/>',
    '<circle cx="230" cy="350" r="22" fill="none" stroke="#1f2937" stroke-width="1.8"/>',
    '<circle cx="350" cy="350" r="22" fill="none" stroke="#1f2937" stroke-width="1.8"/>',
    '<rect x="410" y="160" width="120" height="70" fill="none" stroke="#1f2937" stroke-width="1.6"/>',
    '<circle cx="470" cy="195" r="10" fill="none" stroke="#6b7280"/>',
    '</g>',
    '<g stroke="#0f879e" stroke-width="1.2" fill="none">',
    '<line x1="140" y1="470" x2="560" y2="470"/>',
    '<line x1="140" y1="464" x2="140" y2="476"/>',
    '<line x1="560" y1="464" x2="560" y2="476"/>',
    '<line x1="600" y1="140" x2="600" y2="440"/>',
    '<line x1="594" y1="140" x2="606" y2="140"/>',
    '<line x1="594" y1="440" x2="606" y2="440"/>',
    '</g>',
    '<g font-family="PingFang SC, sans-serif" font-size="11" fill="#0f879e">',
    '<text x="320" y="464">200</text>',
    '<text x="610" y="296">160</text>',
    '</g>',
    '<g font-family="PingFang SC, sans-serif" font-size="11" fill="#111827">',
    '<text x="140" y="500">凸模固定板 / 凹模板 · 板厚 20 / 25 mm · Cr12MoV 58-62 HRC</text>',
    '<text x="620" y="170">孔位表：</text>',
    '<text x="620" y="192">Φ8 通孔 ×4，孔距 30，±0.02</text>',
    '<text x="620" y="214">Φ28 导柱孔 ×2，H7</text>',
    '<text x="620" y="236">M8 螺纹孔 ×8，深 20</text>',
    '<text x="620" y="258">镶块安装槽 120×70，配合 H7/g6</text>',
    '<text x="620" y="286">表面 Ra0.8，未注公差按 GB/T 1804-m。</text>',
    '</g>',
  ].join('')

  const detailRows = [
    ['1', '上模座', '200×160×30', 'Q235', '1', '360'],
    ['2', '凸模固定板', '200×160×20', '45#', '1', '320'],
    ['3', '凹模板', '200×160×25', 'Cr12MoV', '1', '860'],
    ['4', '卸料板', '200×160×16', '45#', '1', '280'],
    ['5', '下模座', '200×160×35', 'Q235', '1', '420'],
    ['6', '导柱', 'Φ28×180', 'SUJ2', '2', '68'],
    ['7', '导套', 'Φ28×90', 'SUJ2', '2', '56'],
    ['8', '冲孔凸模', 'Φ8×60', 'SKD11', '2', '90'],
    ['9', '落料凸模', '178×93×55', 'Cr12MoV', '1', '620'],
    ['10', '模具弹簧', 'Φ25×50', '65Mn', '6', '16'],
  ]
  const detailBody = [
    '<g font-family="PingFang SC, sans-serif" font-size="11" fill="#111827">',
    '<text x="90" y="140">零件明细（参考估算价，CNY）</text>',
    '<rect x="90" y="152" width="700" height="26" fill="#f3f4f6" stroke="#1f2937"/>',
    '<text x="100" y="169">序号</text><text x="150" y="169">名称</text><text x="330" y="169">规格</text><text x="480" y="169">材料</text><text x="580" y="169">数量</text><text x="640" y="169">单价</text>',
    ...detailRows.map((row, index) => {
      const y = 196 + index * 24
      return '<rect x="90" y="' + (y - 17) + '" width="700" height="24" fill="none" stroke="#d1d5db"/>'
        + '<text x="100" y="' + y + '">' + row[0] + '</text>'
        + '<text x="150" y="' + y + '">' + row[1] + '</text>'
        + '<text x="330" y="' + y + '">' + row[2] + '</text>'
        + '<text x="480" y="' + y + '">' + row[3] + '</text>'
        + '<text x="580" y="' + y + '">' + row[4] + '</text>'
        + '<text x="640" y="' + y + '">' + row[5] + '</text>'
    }),
    '<text x="90" y="480">技术要求：</text>',
    '<text x="90" y="500">1. 所有工作件热处理 58-62 HRC，非工作件 45# 调质；</text>',
    '<text x="90" y="518">2. 模板平面度 ≤0.02，导柱孔与导套孔同轴度 ≤Φ0.015；</text>',
    '<text x="90" y="536">3. 模具总装后空运转，导柱导套无卡滞；试模 2 轮并提交首件报告；</text>',
    '<text x="90" y="554">4. 本图为参数化示意，未做回弹补偿、模具应力与寿命仿真，不替代工艺评审。</text>',
    '</g>',
  ].join('')

  return [
    { id: '01-die-assembly', title: '模具总装图', sheetSize: 'A1', widthMm: 841, heightMm: 594, svg: drawingFrame({ width: 1120, height: 790, title: '模具总装图', code: 'HM-01', sheetScale: '1:2', body: assemblyBody }) },
    { id: '02-strip-layout', title: '排样图', sheetSize: 'A3', widthMm: 420, heightMm: 297, svg: drawingFrame({ width: 1120, height: 790, title: '排样图', code: 'HM-02', sheetScale: '1:1', body: stripBody }) },
    { id: '03-punch-die-plate', title: '凸模固定板 / 凹模板', sheetSize: 'A2', widthMm: 594, heightMm: 420, svg: drawingFrame({ width: 1120, height: 790, title: '凸模固定板 / 凹模板', code: 'HM-03', sheetScale: '1:1', body: plateBody }) },
    { id: '04-parts-detail', title: '零件明细与技术要求', sheetSize: 'A2', widthMm: 594, heightMm: 420, svg: drawingFrame({ width: 1120, height: 790, title: '零件明细与技术要求', code: 'HM-04', sheetScale: '—', body: detailBody }) },
  ]
}

const RISKS = [
  { id: 'R1', severity: 'high', title: '折弯回弹未仿真', detail: '折弯内半径 1.5 mm 等于板厚，90° 折弯回弹可能导致角度超差 ±1.5°。', suggestion: '首轮试模实测回弹角，必要时在折弯凸模加 1.5° 补偿并复核折弯间隙。' },
  { id: 'R2', severity: 'high', title: '连续模送料稳定性', detail: '三工位连续模在高速冲压下需要稳定的送料与侧刃挡块，否则孔位累计偏差。', suggestion: '试模阶段验证送料步距与侧刃挡块磨损，量产前锁定冲压速度区间。' },
  { id: 'R3', severity: 'medium', title: '孔边距接近下限', detail: 'Φ8 孔距外轮廓 9 mm，约为 6t，冲裁时孔边易塌角并产生毛刺。', suggestion: '确认毛刺方向与孔位公差要求，必要时调整排样边距或增加整修工序。' },
  { id: 'R4', severity: 'medium', title: '近似展开轮廓', detail: '2D 图纸按成形件正投影近似展开，折弯展开长度与真实展开可能有 0.5–1 mm 偏差。', suggestion: '量产前用 3D 展开模型复核条料宽度与步距，首件确认后再开正式模。' },
  { id: 'R5', severity: 'low', title: '导柱润滑与防尘', detail: '后侧导柱模架在长期高速冲压下需定期润滑，粉尘环境可能加速导柱磨损。', suggestion: '按维护手册定期加油并检查导套间隙，必要时增加防尘圈。' },
]

const PROCESS_FIT = {
  schema: 'fabbox-hardware-mold/process-fit/v1',
  verdict: 'suitable',
  summary: 'SECC 1.5 mm 折弯件，4 孔 1 折弯，展开最大边 180 mm，订单 20000 件，适合冷冲压连续模。',
  confidence: 'medium',
  material: 'SECC',
  materialClass: 'metal-sheet',
  materialDisplay: 'SECC 电镀锌钢板',
  productType: 'bracket',
  productTypeLabel: '支架/连接件',
  supportedProcess: '冷冲压模（冲裁/冲孔/折弯）',
  evidence: {
    bboxMm: [180, 95, 1.5],
    thicknessMm: 1.5,
    blankAreaCm2: 156,
    holeCount: 4,
    minHoleDiameterMm: 8,
    minHoleToEdgeMm: 9,
    bendCount: 1,
    quantity: 20000,
    precision: 'standard',
    solidCount: 1,
    sourceBase: '2d',
  },
  checks: [
    { code: 'material', level: 'ok', title: '材料匹配', detail: 'SECC 属于冷冲压用镀锌钢板，适合冲裁与折弯' },
    { code: 'thickness', level: 'ok', title: '板厚范围', detail: '1.5 mm 在 0.2–4 mm 常规冷冲压区间内' },
    { code: 'holes', level: 'ok', title: '孔与孔边距', detail: '4 个孔，最小孔径 8 mm ≥ 板厚，最小孔边距 9 mm ≥ 1.2t' },
    { code: 'bends', level: 'ok', title: '折弯数量', detail: '1 处 90° 折弯，内半径 1.5 mm，适合连续模折弯工位' },
  ],
  blockers: [],
  cautions: [
    { code: 'springback', level: 'warn', title: '折弯回弹', detail: '折弯内半径等于板厚，回弹补偿需试模确认', severity: 'medium' },
  ],
  alternatives: [],
  assumptions: ['板厚按图纸标注，材料按 SECC 假设'],
  limits: {},
}

function buildAnalysis() {
  return {
    source: { name: 'bracket', format: 'dxf', base: '2d' },
    product: {
      name: 'bracket',
      bboxMm: { x: 180, y: 95, z: 1.5 },
      volumeMm3: 23400,
      surfaceAreaMm2: 34200,
      weightG: 201.3,
      thicknessMm: 1.5,
      flatAreaMm2: 15600,
      flatPerimeterMm: 620,
      blankLengthMm: 180,
      blankWidthMm: 95,
      holes: [
        { id: 'H1', diameterMm: 8, xMm: 30, yMm: 30 },
        { id: 'H2', diameterMm: 8, xMm: 30, yMm: 65 },
        { id: 'H3', diameterMm: 9, xMm: 120, yMm: 30 },
        { id: 'H4', diameterMm: 9, xMm: 120, yMm: 65 },
      ],
      bends: [{ id: 'B1', angleDeg: 90, radiusMm: 1.5, lengthMm: 95, direction: 'up' }],
      materialHint: 'SECC',
    },
  }
}

/**
 * 补齐 BOM 展示需要的规格/标准文本：宿主 preview.js 的 bomRows 直接取 item.spec/item.standard，
 * 而 contract §4 的 plates/punches 只有尺寸字段，所以在样例输入里合成，截图里的规格列才有内容。
 */
function enrichDesign(design) {
  const clone = JSON.parse(JSON.stringify(design))
  clone.plates = clone.plates.map((plate) => {
    const size = [plate.wMm, plate.lMm, plate.thicknessMm].filter((value) => Number(value) > 0).join('×')
    return { ...plate, spec: plate.spec || size, standard: plate.standard || '自制' }
  })
  clone.punches = clone.punches.map((punch) => {
    const spec = Number(punch.diameterMm) > 0
      ? 'Φ' + punch.diameterMm + '×' + punch.lengthMm
      : String(punch.name || '')
    return { ...punch, spec: punch.spec || spec, standard: punch.standard || '自制' }
  })
  return clone
}

/** 打包宿主 buildPreview 需要的完整输入；所有数据都在本文件内，不读运行产物。 */
export function buildSampleInput() {
  return {
    id: SAMPLE_ID,
    name: SAMPLE_ID,
    detail: 'machining',
    analysis: buildAnalysis(),
    design: enrichDesign(DESIGN),
    process: PROCESS,
    cost: COST,
    parts: buildParts(),
    drawings: buildDrawings(),
    risks: RISKS,
    processFit: PROCESS_FIT,
    manufacturing: {
      detail: 'machining',
      plateCount: DESIGN.plates.length,
      holes: 36,
      punches: DESIGN.punches.length,
      partsCount: 28,
      solidCount: 28,
      interference: {
        checkedPairs: 44,
        unexpected: [],
        expectedContacts: Array.from({ length: 34 }, (_, index) => ({ a: 'plate-' + (index % 6), b: 'guide-' + (index % 2), kind: 'fit', minDistMm: 0.02 })),
        summary: '相邻件最小距离均大于配合间隙，无非预期干涉；34 对为设计预期接触。',
      },
      timings: { assemblyMs: 11800, drawingsMs: 9600 },
    },
    artifacts: [
      { id: 'hmold', label: '交互方案', path: 'hardware-mold/bracket/bracket.hmold', format: 'hmold' },
      { id: 'step', label: '模具装配 STEP', path: 'hardware-mold/bracket/3d/die-assembly.step', format: 'step' },
      { id: 'stl', label: '模具装配 STL', path: 'hardware-mold/bracket/3d/die-assembly.stl', format: 'stl' },
      { id: 'drawing-01', label: '模具总装图', path: 'hardware-mold/bracket/drawings/01-die-assembly.dxf', format: 'dxf' },
      { id: 'drawing-02', label: '排样图', path: 'hardware-mold/bracket/drawings/02-strip-layout.dxf', format: 'dxf' },
      { id: 'report', label: '方案说明书', path: 'hardware-mold/bracket/scheme.md', format: 'md' },
      { id: 'html', label: '自包含报告', path: 'hardware-mold/bracket/report.html', format: 'html' },
      { id: 'csv', label: 'BOM 明细', path: 'hardware-mold/bracket/bom.csv', format: 'csv' },
    ],
    boundaries: [
      '设计/工艺/报价是参数化工程估算，不是经审签的模具图或厂商报价单',
      '没有冲压仿真（材料流动、回弹补偿、成形极限、模具应力与疲劳）与真实试模数据',
      '连续模排样是规则排样，不替代工艺工程师评审',
      '2D 图纸 DIMENSION 为参考尺寸，未做 GD&T 公差分配',
    ],
    warnings: [
      '示例方案由截图脚本内置数据生成，用于验证预览渲染，不代表真实客户零件',
      '报价为规则估算，不构成厂商报价单',
    ],
  }
}

function quantize(raw) {
  const vertices = Array.isArray(raw && raw.vertices) ? raw.vertices : []
  const indices = Array.isArray(raw && raw.indices) ? raw.indices : []
  if (vertices.length === 0 || indices.length === 0) return null
  let maxAbs = 0
  for (const vertex of vertices) {
    for (const value of vertex) {
      const abs = Math.abs(number(value))
      if (abs > maxAbs) maxAbs = abs
    }
  }
  const scale = maxAbs > 0.5 ? Math.min(50, 32767 / maxAbs) : 50
  const positions = new Int16Array(vertices.length * 3)
  for (let index = 0; index < vertices.length; index += 1) {
    for (let axis = 0; axis < 3; axis += 1) {
      const value = Math.max(-32767, Math.min(32767, Math.round(number(vertices[index][axis]) * scale)))
      positions[index * 3 + axis] = value
    }
  }
  const widened = vertices.length > 65535
  const indexArray = widened ? new Uint32Array(indices.length) : new Uint16Array(indices.length)
  for (let index = 0; index < indices.length; index += 1) indexArray[index] = number(indices[index])
  return {
    scale: Number(scale.toFixed(4)),
    wide: widened,
    vertexCount: vertices.length,
    positions: Buffer.from(positions.buffer, positions.byteOffset, positions.byteLength).toString('base64'),
    indexCount: indices.length,
    indices: Buffer.from(indexArray.buffer, indexArray.byteOffset, indexArray.byteLength).toString('base64'),
  }
}

function fallbackBom(design) {
  const rows = []
  const push = (group, groupName, items) => {
    for (const item of Array.isArray(items) ? items : []) {
      const quantity = number(item.quantity, 1) || 1
      const unitPrice = number(item.unitPriceCny)
      rows.push({
        id: String(item.id || ''),
        group,
        groupName,
        category: String(item.category || group),
        name: String(item.name || item.id || ''),
        spec: String(item.spec || ''),
        standard: String(item.standard || ''),
        material: String(item.materialName || item.material || ''),
        quantity,
        unit: String(item.unit || '件'),
        unitPriceCny: unitPrice,
        priceCny: number(item.priceCny) || quantity * unitPrice,
        note: String(item.note || ''),
      })
    }
  }
  push('plate', '自制件', design.plates)
  push('punch', '冲头/冲裁件', design.punches)
  push('standard', '外购标准件', design.standardParts)
  return rows
}

/** 宿主 preview.js 缺席时的同契约组装；字段与 host/preview.js buildPreview 输出保持一致。 */
function fallbackScene(input) {
  const design = input.design || {}
  const analysis = input.analysis || {}
  const cost = input.cost || {}
  const process = input.process || {}
  const product = analysis.product || {}
  const part = design.part || {}
  const dieType = design.dieType || {}
  const dieBase = design.dieBase || {}
  const press = design.press || {}
  const parts = []
  for (const rawPart of Array.isArray(input.parts) ? input.parts : []) {
    const mesh = quantize(rawPart.mesh)
    if (!mesh) continue
    parts.push({
      id: String(rawPart.id || ''),
      name: String(rawPart.name || rawPart.id || '零件'),
      category: String(rawPart.category || 'other'),
      color: /^#[0-9a-fA-F]{6}$/.test(String(rawPart.color || '')) ? rawPart.color : '#7f8c9b',
      visible: rawPart.visible !== false,
      opacity: number(rawPart.opacity, 1),
      explode: {
        xMm: number(rawPart.explode && rawPart.explode.xMm),
        yMm: number(rawPart.explode && rawPart.explode.yMm),
        zMm: number(rawPart.explode && rawPart.explode.zMm),
      },
      mesh,
    })
  }
  return {
    schema: SAMPLE_SCHEMA,
    version: '1.0.0',
    id: input.id || SAMPLE_ID,
    detail: input.detail === 'machining' ? 'machining' : 'schematic',
    name: input.name || SAMPLE_NAME,
    generatedAt: new Date().toISOString(),
    summary: {
      partName: part.name || product.name || SAMPLE_ID,
      material: part.materialName || part.materialId || product.materialHint || '未指定',
      thicknessMm: number(part.thicknessMm) || number(product.thicknessMm),
      dieType: dieType.name || '待定',
      dieBase: [dieBase.brand, dieBase.code].filter(Boolean).join(' ') || '待选模架',
      stations: number(dieType.stationCount),
      pressTonnageT: number(press.tonnageT),
      leadTimeDays: number(process.leadTimeDays),
      totalCny: number(cost.totalCny),
      currency: cost.currency || 'CNY',
      headline: (design.summary && design.summary.oneLiner) || '',
    },
    product: {
      bboxMm: [number(product.bboxMm && product.bboxMm.x), number(product.bboxMm && product.bboxMm.y), number(product.bboxMm && product.bboxMm.z)],
      flatAreaCm2: number(product.flatAreaMm2) / 100,
      weightG: number(product.weightG),
      thicknessMm: number(product.thicknessMm),
      material: part.materialId || '',
      holes: Array.isArray(product.holes) ? product.holes.length : 0,
      bends: Array.isArray(product.bends) ? product.bends.length : 0,
    },
    design,
    parts,
    drawings: Array.isArray(input.drawings) ? input.drawings : [],
    bom: fallbackBom(design),
    process: Array.isArray(process.route) ? process.route : [],
    cost,
    risks: Array.isArray(input.risks) ? input.risks : [],
    assumptions: Array.isArray(design.assumptions) ? design.assumptions : [],
    boundaries: Array.isArray(input.boundaries) ? input.boundaries : [],
    warnings: Array.isArray(input.warnings) ? input.warnings : [],
    artifacts: Array.isArray(input.artifacts) ? input.artifacts : [],
    processFit: input.processFit || null,
    manufacturing: input.manufacturing || null,
  }
}

/**
 * 生成截图用 .hmold：优先真实 host/preview.js buildPreview，宿主不可用时退回内置组装。
 * 返回 { scene, text, bytes, source, warnings }。
 */
export async function buildSampleScene() {
  const input = buildSampleInput()
  const warnings = []
  const hostModule = path.join(pluginRoot, 'host', 'preview.js')
  try {
    const hostPreview = await import(pathToFileURL(hostModule).href)
    if (typeof hostPreview.buildPreview === 'function') {
      const result = hostPreview.buildPreview(input)
      if (result && result.preview && result.preview.schema === SAMPLE_SCHEMA) {
        const text = JSON.stringify(result.preview)
        return {
          scene: result.preview,
          text,
          bytes: Buffer.byteLength(text, 'utf8'),
          source: 'host/preview.js buildPreview',
          warnings: [...(result.warnings || []), ...warnings],
        }
      }
      warnings.push('host/preview.js 返回的 scene schema 不符，改用内置组装')
    } else {
      warnings.push('host/preview.js 未导出 buildPreview，改用内置组装')
    }
  } catch (error) {
    warnings.push('host/preview.js 不可用（' + (error instanceof Error ? error.message : String(error)) + '），改用内置组装')
  }
  const scene = fallbackScene(input)
  const text = JSON.stringify(scene)
  return { scene, text, bytes: Buffer.byteLength(text, 'utf8'), source: '内置同契约组装', warnings }
}

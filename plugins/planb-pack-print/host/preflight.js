import { getPrintMethod } from './catalog.js'

export function sizeText(spec) {
  if (spec.family === 'flexible') return '袋宽 ' + spec.lengthMm + ' × 袋高 ' + spec.depthMm + ' mm' + (spec.widthMm ? '，展开褶深 ' + spec.widthMm + ' mm' : '')
  if (!spec.depthMm || spec.style === 'custom-svg') return spec.lengthMm + ' × ' + spec.widthMm + ' mm'
  return [spec.lengthMm, spec.widthMm, spec.depthMm].join(' × ') + ' mm（外尺寸）'
}

export function stockText(imp) {
  const roll = imp.roll
  if (roll) return '卷宽 ' + roll.webWidthMm + ' mm，' + roll.lanes + ' 列，步距 ' + Number(roll.pitchMm.toFixed(3)) + ' mm，版周 ' + roll.repeatMm + ' mm，净长 ' + roll.netLengthM + ' m，含损耗 ' + roll.grossLengthM + ' m'
  return imp.parent.name + ' → ' + imp.printSheet.name + '，净 ' + imp.sheetsRequired + ' 张，含放数 ' + imp.grossSheets + ' 张'
}

// 规则通过只代表可送审。颜色、复合强度与设备参数仍需实物首件记录。
export function buildPreflight(spec, box, imp, printing) {
  const checks = []
  const check = (code, level, title, detail) => checks.push({ code, level, title, detail })
  const verify = (code, ok, title, detail) => check(code, ok ? 'pass' : 'block', title, detail)
  const paths = box.flat.paths
  const edges = paths.filter(p => p.kind === (spec.family === 'label' ? 'kiss' : 'cut'))
  const ends = new Map()
  for (const path of edges) {
    if (path.closed) continue
    for (const point of [path.points[0], path.points.at(-1)]) {
      const key = point.map(v => v.toFixed(3)).join(',')
      ends.set(key, (ends.get(key) || 0) + 1)
    }
  }
  const open = [...ends.values()].filter(n => n % 2).length
  verify('contour', edges.length > 0 && open === 0, '轮廓闭合', edges.length + ' 条裁切或半穿路径，未配对端点 ' + open + ' 个。')
  verify('layout', imp.layoutValidation?.ok && imp.placements.length === imp.ups, '拼版边界与重叠', imp.ups + ' 拼，' + stockText(imp) + '。')
  if (!imp.roll) verify('grain', imp.grainOk, '纹向与楞向', imp.grainNote || '确认材料纹向及进纸方向。')
  const method = getPrintMethod(printing.method)
  const colors = spec.processColors + spec.spotColors.length
  const maxColors = Math.min(method?.maxColors ?? Infinity, spec.pressColors ?? Infinity)
  verify('colors', colors <= maxColors, '每面色组', colors + ' 色，当前上限 ' + maxColors + ' 色。白墨等独立色版须计入专色。')
  if (spec.maxPressWidthMm != null) verify('press-width', imp.printSheet.widthMm <= spec.maxPressWidthMm, '机台幅宽', imp.printSheet.widthMm + ' mm，机台上限 ' + spec.maxPressWidthMm + ' mm。')
  if (spec.minBleedMm != null) verify('bleed', spec.bleedMm >= spec.minBleedMm, '印厂出血要求', spec.bleedMm + ' mm，印厂要求至少 ' + spec.minBleedMm + ' mm。')
  if (imp.roll) {
    const r = imp.roll
    verify('repeat', Math.abs(r.pitchMm * r.rows - r.repeatMm) < 0.01 && r.grossLengthM >= r.netLengthM, '版周与走料', '核对分切零位、放卷方向、接头与色标跟踪。')
  }
  if (box.customSvg) {
    const result = box.customSvg.analysis
    const verdictText = result.verdict === 'fail' ? '不通过' : result.verdict === 'ok' ? '通过' : '有条件通过'
    check('svg', result.verdict === 'fail' ? 'block' : result.verdict === 'ok' ? 'pass' : 'review', '上传刀版', '刀版预检：' + verdictText + '，详见刀模预检报告。')
  }
  if (spec.family === 'flexible') {
    verify('seal', paths.some(p => p.kind === 'seal') && paths.some(p => p.kind === 'safe'), '制袋定位', '侧封或背封 ' + spec.sealMm + ' mm，端封 ' + spec.endSealMm + ' mm。')
    check('sample', 'review', '制袋试机', '核对膜层、印面、复合熟化与迁移要求。实测热封温度、时间、压力、剥离强度、密封性及满袋跌落。')
  } else if (spec.family === 'label') {
    check('sample', 'review', '试切与贴标', '确认底纸未穿透、连续排废、剥离力、贴标方向与被贴物附着力。')
  } else if (spec.family === 'commercial') {
    check('sample', 'review', '裁切与配页', '核对正反套准、翻身方向、裁切公差及折后页序。')
  } else {
    check('sample', 'review', '结构首件', '核对刀模补偿、压痕、搭口、实际内尺寸和装载强度。')
  }
  if (printing.blank) check('blank', 'review', '白样确认', '核对材料、结构和后道首件。本单未计印版、油墨和印刷工时。')
  else check('proof', 'review', '印前签样', '核对原稿出血、安全区、分色、叠印、色彩配置、条码与批准样。记录机台、材料批次和签样人。')
  const blocked = checks.some(item => item.level === 'block')
  return { status: blocked ? 'blocked' : 'review', label: blocked ? '预检阻断' : '待签样', checks }
}

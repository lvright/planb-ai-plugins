#!/usr/bin/env node
/**
 * planb-injection-mold P1–P3 细节验收（可复用已生成加工级方案目录）：
 * 校验 machining-plan features[]、detailFeatureSummary 计数一致、BOM/装配标准件元数据、
 * report/.mold 的 detailCheck 与 fitChain（闭合高度链、H7/g6、H7/r6、H7/m6）。
 *
 * 用法：node benchmark/verify/verify-injection-mold-detail.mjs [--reuse <scheme-folder>]
 * 缺省复用 /tmp/planb-injection-mold-p1-verify/workspace/mold/p1-verify；缺 Python 几何依赖时无需重跑。
 * 只读插件产物，不写仓库；失败以非 0 退出码结束。
 */
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const here = path.dirname(fileURLToPath(import.meta.url))
const pluginRoot = path.resolve(here, '../..')
const args = process.argv.slice(2)
const reuseIndex = args.indexOf('--reuse')
const defaultFolder = path.join('/tmp', 'planb-injection-mold-p1-verify', 'workspace', 'mold', 'p1-verify')
const folder = reuseIndex >= 0 ? path.resolve(args[reuseIndex + 1] || defaultFolder) : defaultFolder
const results = []
let passed = 0
let failed = 0

function check(name, fn) {
  try {
    const detail = fn()
    passed += 1
    results.push({ name, ok: true, detail: detail === undefined ? '' : String(detail) })
    console.log('  ✓ ' + name + (detail ? '  —  ' + detail : ''))
  } catch (error) {
    failed += 1
    results.push({ name, ok: false, detail: String(error && error.message ? error.message : error) })
    console.error('  ✗ ' + name + '  —  ' + String(error && error.message ? error.message : error))
  }
}

function readJson(file) {
  if (!fs.existsSync(file)) throw new Error('缺少文件：' + file)
  return JSON.parse(fs.readFileSync(file, 'utf8'))
}

function assert(condition, message) {
  if (!condition) throw new Error(message)
}

console.log('planb-injection-mold 细节验收（P1/P2/P3）· 方案目录 ' + folder)
const report = readJson(path.join(folder, 'report.json'))
const plan = readJson(path.join(folder, '3d', 'machining-plan.json'))
const assembly = readJson(path.join(folder, '3d', 'assembly-report.json'))

check('1 · machining-plan 每块板 features[]', () => {
  const plates = (plan.layout && plan.layout.plates) || []
  assert(plates.length >= 6, '模板数 ' + plates.length + ' 过少')
  const requiredKinds = ['through', 'counterbore', 'thread', 'dowel', 'guide', 'cooling', 'ejector', 'spring', 'pocket']
  const kinds = new Set()
  let total = 0
  for (const plate of plates) {
    assert(Array.isArray(plate.features) && plate.features.length > 0, '模板 ' + plate.id + ' 缺少 features[]')
    for (const feature of plate.features) {
      assert(typeof feature.kind === 'string' && feature.kind, '特征缺 kind')
      assert(feature.positionMm && Number.isFinite(Number(feature.positionMm.xMm)), '特征 ' + feature.kind + ' 缺 positionMm')
      assert('diameterMm' in feature && 'depthMm' in feature && 'tolerance' in feature && 'fit' in feature && 'purpose' in feature && 'standard' in feature,
        '特征 ' + feature.kind + ' 缺 P2 约定字段')
      kinds.add(feature.kind)
      total += 1
    }
  }
  for (const kind of requiredKinds) assert(kinds.has(kind), '缺少特征类型 ' + kind)
  return plates.length + ' 板 / ' + total + ' 特征 / ' + [...kinds].sort().join(',')
})

check('2 · detailFeatureSummary 与 holes/counterbores/pockets 计数一致', () => {
  const summary = plan.detailFeatureSummary
  assert(summary, '缺少 detailFeatureSummary')
  assert(summary.countsMatch === true, '计数不一致：' + (summary.mismatches || []).join('；'))
  assert(Number(summary.featureCount) > 0 && Number(summary.plateCount) === ((plan.layout && plan.layout.plates) || []).length,
    'featureCount=' + summary.featureCount + ' plateCount=' + summary.plateCount)
  const stats = plan.stats || {}
  const totals = summary.totals || {}
  assert(Number(totals.holes) === Number(stats.holes), 'holes ' + totals.holes + ' ≠ stats ' + stats.holes)
  assert(Number(totals.counterbores) === Number(stats.counterbores), 'counterbores 不一致')
  assert(Number(totals.pockets) === Number(stats.pockets), 'pockets 不一致')
  return 'features ' + summary.featureCount + ' / holes ' + stats.holes + ' / counterbores ' + stats.counterbores + ' / pockets ' + stats.pockets
})

check('3 · BOM 标准件 code/spec/standard/material/hardness/fit/dataQuality', () => {
  const rows = (report.design && report.design.standardParts) || []
  assert(rows.length > 0, 'BOM 为空')
  const codeMissing = rows.filter((row) => !row.code).length
  const standardMissing = rows.filter((row) => !row.standard).length
  const qualityMissing = rows.filter((row) => !row.dataQuality).length
  assert(codeMissing === 0, codeMissing + ' 行缺 code')
  assert(standardMissing === 0, standardMissing + ' 行缺 standard')
  assert(qualityMissing === 0, qualityMissing + ' 行缺 dataQuality')
  const withGeometry = rows.filter((row) => row.geometry && typeof row.geometry === 'object' && Object.keys(row.geometry).length > 0).length
  return rows.length + ' 行 · code/标准/dataQuality 齐全 · geometry ' + withGeometry + ' 行 · fit ' + rows.filter((row) => row.fit).length + ' 行'
})

check('4 · 装配报告 standardParts 与装配件元数据', () => {
  const section = assembly.standardParts || {}
  const rows = Array.isArray(section.rows) ? section.rows : []
  assert(rows.length > 0, '装配报告缺 standardParts.rows')
  const enriched = rows.filter((row) => row.code && (row.material || row.hardness) && row.fit !== undefined).length
  assert(enriched > 0, '没有带 code/material/hardness/fit 的标准件行')
  return rows.length + ' 行，其中 ' + enriched + ' 行含 code/材料/硬度/配合'
})

check('5 · report.detailCheck ≥8 项且含配合/公差链', () => {
  const detail = report.detailCheck
  assert(detail && Array.isArray(detail.checks), '缺少 report.detailCheck')
  assert(detail.checks.length >= 8, '检查项 ' + detail.checks.length + ' < 8')
  const summary = detail.summary || {}
  assert(Number(summary.pass) + Number(summary.warn) + Number(summary.fail) === detail.checks.length, 'summary 与 checks 数量不一致')
  const fitChain = detail.fitChain || {}
  const closing = fitChain.closingHeight || {}
  assert(Number(closing.stackMm) > 0 && Number(closing.moldHeightMm) > 0, '闭合高度链缺 stack/mold 高度')
  assert(Math.abs(Number(closing.deltaMm)) <= 0.5, '闭合高度差 ' + closing.deltaMm + ' > 0.5 mm')
  const fits = (fitChain.fits || []).map((item) => item.fit)
  for (const needed of ['H7/g6', 'H7/r6', 'H7/m6']) assert(fits.includes(needed), 'fitChain 缺 ' + needed)
  const featureSummary = detail.featureSummary || {}
  assert(Number(featureSummary.featureCount) === Number(plan.detailFeatureSummary.featureCount), 'report 与 plan features 数不一致')
  return '检查 ' + detail.checks.length + ' 项（pass ' + summary.pass + ' / warn ' + summary.warn + ' / fail ' + summary.fail + '）· 闭合 ' + closing.stackMm + '=' + closing.moldHeightMm + ' mm'
})

check('6 · .mold scene.manufacturing 含 detailCheck/detailFeatureSummary', () => {
  const sceneFile = fs.existsSync(path.join(folder, 'verify-l3.mold'))
    ? path.join(folder, 'verify-l3.mold')
    : path.join(folder, 'p1-verify.mold')
  assert(fs.existsSync(sceneFile), '缺少 .mold 方案文件')
  const scene = readJson(sceneFile)
  const manufacturing = scene.manufacturing || {}
  assert(manufacturing.detailCheck && Array.isArray(manufacturing.detailCheck.checks), '.mold 缺 manufacturing.detailCheck')
  assert(manufacturing.detailCheck.checks.length >= 8, '.mold detailCheck 少于 8 项')
  assert(manufacturing.detailFeatureSummary && Number(manufacturing.detailFeatureSummary.featureCount) > 0, '.mold 缺 detailFeatureSummary')
  assert(manufacturing.detailFeatureSummary.countsMatch === true, '.mold feature 计数不一致')
  const bytes = fs.statSync(sceneFile).size
  assert(bytes < 1900 * 1024, '.mold ' + bytes + ' B 超过 1.9 MB 预览预算')
  return path.basename(sceneFile) + ' ' + Math.round(bytes / 1024) + ' KB · checks ' + manufacturing.detailCheck.checks.length + ' · features ' + manufacturing.detailFeatureSummary.featureCount
})

check('7 · 确定性：plan features 与 report/.mold 计数一致', () => {
  const planCount = plan.detailFeatureSummary.featureCount
  const reportCount = report.manufacturing && report.manufacturing.detailFeatureSummary && report.manufacturing.detailFeatureSummary.featureCount
  assert(Number(reportCount) === Number(planCount), 'report.manufacturing detailFeatureSummary ' + reportCount + ' ≠ plan ' + planCount)
  const mold = report.manufacturing && report.manufacturing.detailCheck
  assert(mold && mold.checks.length === report.detailCheck.checks.length, 'manufacturing.detailCheck 未同步')
  return 'plan/report/scene 三处 features=' + planCount + ' 一致'
})

console.log('')
const ok = failed === 0
console.log((ok ? 'planb-injection-mold 细节验收：' + passed + ' 通过 / 0 失败' : 'planb-injection-mold 细节验收：' + passed + ' 通过 / ' + failed + ' 失败'))
if (!ok) {
  console.error('失败项：' + results.filter((item) => !item.ok).map((item) => item.name).join('；'))
  process.exit(1)
}

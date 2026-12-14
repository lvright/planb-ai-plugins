#!/usr/bin/env node
/**
 * 图纸排版审计共享入口（P0）
 *
 * 调用 planb-cadquery 的 layout_audit.py，供各插件 verify-* 在生成 SVG 后统一审计。
 * 默认只输出 warning、不阻断；设置 PLANB_LAYOUT_STRICT=1 后 error 即失败（P1 起收紧门禁）。
 * 本文件只在仓库内基准验收使用，不进入插件运行时。
 */
import { spawnSync } from 'node:child_process'
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const here = path.dirname(fileURLToPath(import.meta.url))
const auditScript = path.resolve(here, '../../host/drawing/layout_audit.py')

const PYTHON_CANDIDATES = [
  process.env.PLANB_PYTHON,
  process.env.PLANB_CADQUERY_PYTHON,
  'python3',
  '/opt/anaconda3/bin/python3',
  '/opt/homebrew/bin/python3',
  '/usr/local/bin/python3',
  'python',
].filter(Boolean)

export function resolveAuditPython() {
  for (const candidate of PYTHON_CANDIDATES) {
    const result = spawnSync(candidate, ['-c', 'import sys; print(sys.version_info[0])'], { encoding: 'utf8', timeout: 15000 })
    if (result.status === 0 && String(result.stdout).trim() === '3') return candidate
  }
  return ''
}

export function collectSvgFiles(targets) {
  const files = []
  for (const target of targets || []) {
    if (!target) continue
    const resolved = path.resolve(String(target))
    if (!fs.existsSync(resolved)) continue
    if (fs.statSync(resolved).isDirectory()) {
      for (const entry of fs.readdirSync(resolved, { withFileTypes: true })) {
        if (entry.isFile() && entry.name.toLowerCase().endsWith('.svg')) files.push(path.join(resolved, entry.name))
      }
    } else if (resolved.toLowerCase().endsWith('.svg')) {
      files.push(resolved)
    }
  }
  return [...new Set(files)].sort()
}

function sumCounts(files) {
  const counts = {}
  const errorCounts = {}
  let errors = 0
  let warnings = 0
  for (const file of files) {
    errors += Number(file.errors) || 0
    warnings += Number(file.warnings) || 0
    for (const [kind, value] of Object.entries(file.counts || {})) {
      counts[kind] = (counts[kind] || 0) + Number(value)
    }
    for (const issue of file.issues || []) {
      if (issue.severity !== 'error') continue
      errorCounts[issue.kind] = (errorCounts[issue.kind] || 0) + 1
    }
  }
  return { errors, warnings, counts, errorCounts }
}

export function runLayoutAudit(python, targets, options = {}) {
  const files = collectSvgFiles(targets)
  if (files.length === 0) return { skipped: true, reason: '没有 SVG', files: [], errors: 0, warnings: 0, counts: {}, raw: null }
  const interpreter = python || resolveAuditPython()
  if (!interpreter) return { skipped: true, reason: '缺少 Python 3', files, errors: 0, warnings: 0, counts: {}, raw: null }
  const args = [auditScript, ...files, '--json', '--warn-only']
  const result = spawnSync(interpreter, args, { encoding: 'utf8', timeout: 120000, maxBuffer: 64 * 1024 * 1024 })
  if (result.error) throw new Error('排版审计启动失败：' + result.error.message)
  if (result.status !== 0) throw new Error('排版审计执行失败：' + String(result.stderr || result.stdout || '').slice(-800))
  let raw = null
  try {
    raw = JSON.parse(String(result.stdout || ''))
  } catch (error) {
    throw new Error('排版审计输出不是 JSON：' + String(result.stdout || '').slice(0, 400))
  }
  const totals = sumCounts(raw.files || [])
  const strict = process.env.PLANB_LAYOUT_STRICT === '1'
  return {
    skipped: false,
    interpreter,
    files: raw.files || [],
    errors: Number(raw.errors) || totals.errors,
    warnings: Number(raw.warnings) || totals.warnings,
    counts: totals.counts,
    raw,
    strict,
    ...(options.label ? { label: options.label } : {}),
  }
}

export function formatLayoutAudit(audit, options = {}) {
  if (!audit || audit.skipped) return '跳过（' + String((audit && audit.reason) || '无输入') + '）'
  const kindLabels = {
    'text-overlap': '文字互压',
    'text-line': '文字压线',
    'outside-frame': '越出图框',
    'small-font': '字号过小',
  }
  const kindParts = Object.entries(audit.counts)
    .filter(([, value]) => value > 0)
    .map(([kind, value]) => (kindLabels[kind] || kind) + ' ' + value)
  const head = audit.files.length + ' 张 · error ' + audit.errors + ' / warning ' + audit.warnings
    + (kindParts.length ? ' · ' + kindParts.join(' / ') : ' · 无问题')
  if (!options.details) return head
  const detailLines = []
  for (const file of audit.files) {
    if (!file.errors && !file.warnings) continue
    detailLines.push('    ' + path.basename(file.path) + '：error ' + file.errors + ' / warning ' + file.warnings)
    for (const issue of (file.issues || []).slice(0, 4)) {
      if (issue.kind === 'text-overlap') detailLines.push('      [error] ' + issue.a + ' <-> ' + issue.b + '（' + issue.areaMm2 + ' mm²）')
      else if (issue.kind === 'text-line') detailLines.push('      [' + issue.severity + '] ' + issue.text + ' 压 ' + issue.layer + ' 线（' + issue.hits + ' 段）')
      else if (issue.kind === 'outside-frame') detailLines.push('      [error] ' + issue.text + ' 越界 ' + issue.distanceMm + ' mm')
      else if (issue.kind === 'small-font') detailLines.push('      [warn] ' + issue.text + ' 字号 ' + issue.sizeMm + ' mm')
    }
  }
  return head + (detailLines.length ? '\n' + detailLines.join('\n') : '')
}

/**
 * 在 verify-* 里审计一个或多个目录，返回可放进 ✓ 行的摘要字符串
 */
export function auditDrawingFolder(python, targets, options = {}) {
  const audit = runLayoutAudit(python, targets, options)
  if (audit.skipped) {
    if (audit.reason === '没有 SVG') return '跳过（没有 SVG）'
    if (process.env.PLANB_LAYOUT_VERBOSE === '1') console.log('  · 排版审计跳过：' + audit.reason)
    return '跳过（' + audit.reason + '）'
  }
  const summary = formatLayoutAudit(audit, { details: process.env.PLANB_LAYOUT_VERBOSE === '1' })
  if (process.env.PLANB_LAYOUT_VERBOSE === '1' && summary.includes('\n')) {
    for (const line of summary.split('\n').slice(1)) console.log(line)
  }
  for (const kind of options.requireZero || []) {
    const value = Number((audit.counts || {})[kind] || 0)
    if (value > 0) {
      throw new Error('排版审计要求 ' + kind + '=0，实际 ' + value + '：' + formatLayoutAudit(audit))
    }
  }
  for (const kind of options.requireZeroErrors || []) {
    const value = Number((audit.errorCounts || {})[kind] || 0)
    if (value > 0) {
      throw new Error('排版审计要求 ' + kind + ' error=0，实际 ' + value + '：' + formatLayoutAudit(audit))
    }
  }
  if (audit.strict && audit.errors > 0) {
    throw new Error('排版审计（strict）失败：' + formatLayoutAudit(audit))
  }
  return summary
}

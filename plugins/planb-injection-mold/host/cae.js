/**
 * P2 CAE 桥接（CalculiX 热-弹性 + OpenFOAM/openInjMoldSim case 导出）。
 *
 * 网格、求解器探测、.frd/.dat 解析都在 Python 侧（mold_cae.py）完成；这里只负责
 * 解析方案目录、拼请求、超时与错误封装，并把结果整理成宿主可直接写
 * report.cae / scene.manufacturing.cae 的形状。任何失败都不抛异常，返回
 * { ok:false, error } 由调用方降级，绝不伪造仿真数值。
 */
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { spawnSync } from 'node:child_process'
import { fileURLToPath } from 'node:url'
import { childEnv, resolvePython, runPythonHelper } from './python.js'

export const CAE_SCHEMA = 'planb-mold/cae/v1'

const HELPER_NAME = 'mold_cae.py'
const DEFAULT_TIMEOUT_MS = 360000
const MIN_TIMEOUT_MS = 30000
const OPTION_DEFAULTS = {
  solver: 'both',
  run: false,
  meshSizeMm: 4,
  temperatureDropK: 180,
  gradientK: 20,
  timeoutSeconds: 300,
  overwrite: true,
}

const ARTIFACT_KINDS = new Set([
  'cae-report',
  'cae-readme',
  'calculix-deck',
  'calculix-run-script',
  'calculix-log',
  'calculix-dat',
  'calculix-frd',
  'openfoam-case',
  'openfoam-run-script',
  'openfoam-process',
  'openfoam-stl',
  'openfoam-readme',
])

let caePythonCache = null

function finiteNumber(value, fallback = 0) {
  const parsed = Number(value)
  return Number.isFinite(parsed) ? parsed : fallback
}

function clampNumber(value, low, high, fallback) {
  const parsed = finiteNumber(value, fallback)
  return Math.max(low, Math.min(high, parsed))
}

function pluginRootOf(env) {
  const configured = env && typeof env.pluginDir === 'string' ? env.pluginDir.trim() : ''
  if (configured) return path.resolve(configured)
  return path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
}

function resolveWorkspace(env) {
  const value = env && typeof env.workspacePath === 'string' ? env.workspacePath.trim() : ''
  return value ? path.resolve(value) : ''
}

function resolveDirectory(env, value) {
  if (typeof value !== 'string' || value.trim() === '') return ''
  if (path.isAbsolute(value)) return path.resolve(value)
  const workspace = resolveWorkspace(env)
  return workspace ? path.resolve(workspace, value) : path.resolve(value)
}

function sanitizeName(value, fallback = 'mold') {
  const cleaned = String(value || '')
    .trim()
    .replace(/[^\w\u4e00-\u9fa5.-]+/g, '-')
    .replace(/^[._-]+/, '')
    .slice(0, 64)
  return cleaned || fallback
}

function readJsonFile(filePath) {
  try {
    return JSON.parse(fs.readFileSync(filePath, 'utf8'))
  } catch {
    return null
  }
}

function fileExists(filePath) {
  try {
    return fs.statSync(filePath).isFile()
  } catch {
    return false
  }
}

/**
 * 探测带 gmsh 的 Python：CAE 只需要 gmsh（cadquery/OCP 是几何链，不是这里的硬依赖）
 */
function resolveCaePython(env) {
  if (caePythonCache !== null) return caePythonCache
  const configured = env && typeof env.pythonPath === 'string' ? env.pythonPath.trim() : ''
  const candidates = []
  const push = (value) => {
    if (typeof value === 'string' && value.trim() !== '' && !candidates.includes(value.trim())) candidates.push(value.trim())
  }
  push(configured)
  push(process.env.PLANB_MOLD_PYTHON)
  push(process.env.PLANB_CADQUERY_PYTHON)
  push('/opt/anaconda3/bin/python3')
  push('python3')
  push('python')
  push('/opt/homebrew/bin/python3')
  push('/usr/local/bin/python3')
  push('/usr/bin/python3')
  const detection = resolvePython({ pythonPath: configured }, env && env.logger)
  if (detection && detection.command) push(detection.command)
  for (const candidate of candidates) {
    try {
      const probe = spawnSync(candidate, ['-c', 'import gmsh'], { timeout: 20000, env: childEnv(), encoding: 'utf8', windowsHide: true })
      if (probe.status === 0) {
        caePythonCache = { command: candidate, gmsh: true }
        return caePythonCache
      }
    } catch {
      // 继续尝试下一个解释器
    }
  }
  caePythonCache = { command: '', gmsh: false }
  return caePythonCache
}

function normalizeOptions(env) {
  const raw = env && typeof env.options === 'object' && env.options !== null ? env.options : {}
  const solver = String(raw.solver || env.solver || OPTION_DEFAULTS.solver).trim().toLowerCase()
  const options = {
    solver: ['both', 'calculix', 'openfoam'].includes(solver) ? solver : OPTION_DEFAULTS.solver,
    run: raw.run !== undefined ? raw.run === true : env.run === true,
    meshSizeMm: clampNumber(raw.meshSizeMm, 2, 10, OPTION_DEFAULTS.meshSizeMm),
    temperatureDropK: clampNumber(raw.temperatureDropK, 0, 500, OPTION_DEFAULTS.temperatureDropK),
    gradientK: clampNumber(raw.gradientK, 0, 200, OPTION_DEFAULTS.gradientK),
    timeoutSeconds: Math.round(clampNumber(raw.timeoutSeconds, 10, 3600, OPTION_DEFAULTS.timeoutSeconds)),
    overwrite: raw.overwrite !== false,
  }
  if (typeof raw.material === 'string' && raw.material.trim() !== '') options.material = raw.material.trim()
  if (raw.material && typeof raw.material === 'object') options.material = raw.material
  return options
}

function resolveSchemePaths(env, report, warnings) {
  const reportPathExplicit = resolveDirectory(env, env.reportPath) || (env.reportPath && path.resolve(String(env.reportPath))) || ''
  let reportPath = reportPathExplicit
  if (reportPath && !fileExists(reportPath)) {
    warnings.push('report.json 不存在：' + reportPath)
    reportPath = ''
  }
  let schemeDir = resolveDirectory(env, env.schemeDir) || resolveDirectory(env, env.folder) || resolveDirectory(env, env.scheme)
  if (!schemeDir && reportPath) schemeDir = path.dirname(reportPath)
  if (!schemeDir && report && typeof report.name === 'string') {
    const workspace = resolveWorkspace(env)
    if (workspace) schemeDir = path.join(workspace, 'mold', sanitizeName(report.name))
  }
  if (schemeDir) {
    try {
      if (!fs.statSync(schemeDir).isDirectory()) schemeDir = ''
    } catch {
      schemeDir = ''
    }
  }
  if (!reportPath && schemeDir) {
    const candidate = path.join(schemeDir, 'report.json')
    if (fileExists(candidate)) reportPath = candidate
  }
  return { reportPath, schemeDir }
}

function emptyFiles() {
  return {
    report: null,
    readme: null,
    calculix: { deck: null, runScript: null, log: null, dat: null, frd: null, meshFile: null },
    openfoam: { caseDir: null, runScript: null, processJson: null, stl: null, readme: null },
    artifacts: [],
  }
}

function normalizeArtifacts(entries) {
  const artifacts = []
  for (const entry of Array.isArray(entries) ? entries : []) {
    if (!entry || typeof entry !== 'object') continue
    const kind = String(entry.kind || '').trim()
    const rawPath = String(entry.path || '').trim()
    if (!kind || !rawPath) continue
    if (!ARTIFACT_KINDS.has(kind)) continue
    artifacts.push({
      kind,
      label: String(entry.label || kind),
      path: path.isAbsolute(rawPath) ? rawPath : path.resolve(rawPath),
      bytes: Math.max(0, Math.round(finiteNumber(entry.bytes, 0))),
    })
  }
  return artifacts
}

function groupFiles(entries) {
  const files = emptyFiles()
  const artifacts = normalizeArtifacts(entries)
  for (const artifact of artifacts) {
    switch (artifact.kind) {
      case 'cae-report':
        files.report = artifact.path
        break
      case 'cae-readme':
        files.readme = artifact.path
        break
      case 'calculix-deck':
        files.calculix.deck = artifact.path
        files.calculix.meshFile = artifact.path
        break
      case 'calculix-run-script':
        files.calculix.runScript = artifact.path
        break
      case 'calculix-log':
        files.calculix.log = artifact.path
        break
      case 'calculix-dat':
        files.calculix.dat = artifact.path
        break
      case 'calculix-frd':
        files.calculix.frd = artifact.path
        break
      case 'openfoam-case':
        files.openfoam.caseDir = artifact.path
        break
      case 'openfoam-run-script':
        files.openfoam.runScript = artifact.path
        break
      case 'openfoam-process':
        files.openfoam.processJson = artifact.path
        break
      case 'openfoam-stl':
        files.openfoam.stl = artifact.path
        break
      case 'openfoam-readme':
        files.openfoam.readme = artifact.path
        break
      default:
        break
    }
  }
  files.artifacts = artifacts
  return files
}

function errorText(run, payload) {
  if (payload && typeof payload.error === 'string' && payload.error.trim() !== '') return payload.error.trim()
  if (run && typeof run.error === 'string' && run.error.trim() !== '') return run.error.trim()
  const stderr = String((run && run.stderr) || '').trim().split('\n').slice(-4).join(' ')
  return stderr ? stderr.slice(-500) : 'Python CAE 辅助进程没有返回结果'
}

/**
 * 运行 P2 CAE：gmsh 体网格 + CalculiX deck（可实跑）+ OpenFOAM case 导出
 *
 * env 字段：report / design / analysis / schemeDir / folder / scheme / reportPath /
 *   productStepPath / outDir / name / pythonPath / pluginDir / workspacePath / logger /
 *   options: { solver, run, meshSizeMm, temperatureDropK, gradientK, timeoutSeconds, overwrite, material } /
 *   timeoutMs
 * 返回 { ok, cae, files, warnings, error }；files 见 emptyFiles 结构，artifacts 为绝对路径数组
 */
export async function runCae(env) {
  const options = env && typeof env === 'object' ? env : {}
  const warnings = []
  const report = options.report && typeof options.report === 'object' ? options.report : null
  const { reportPath, schemeDir } = resolveSchemePaths(options, report, warnings)
  const design = options.design && typeof options.design === 'object' ? options.design : null
  if (!report && !reportPath && !design && !schemeDir) {
    return { ok: false, cae: null, files: emptyFiles(), warnings, error: '缺少模具方案：请传入 schemeDir/reportPath/report/design 之一' }
  }
  const name = sanitizeName(options.name || (report && report.name) || (schemeDir ? path.basename(schemeDir) : ''), 'mold')
  let outDir = resolveDirectory(options, options.outDir)
  if (!outDir) {
    if (schemeDir) outDir = path.join(schemeDir, 'cae')
    else {
      const workspace = resolveWorkspace(options)
      outDir = workspace ? path.join(workspace, 'mold', name, 'cae') : path.join(os.tmpdir(), 'planb-injection-mold', name, 'cae')
    }
  }
  const pluginDir = pluginRootOf(options)
  const helperPath = path.join(pluginDir, 'host', 'python', HELPER_NAME)
  if (!fs.existsSync(helperPath)) {
    return { ok: false, cae: null, files: emptyFiles(), warnings, error: '找不到 CAE Python 辅助脚本：' + helperPath }
  }
  const python = resolveCaePython(options)
  if (!python.command) {
    return {
      ok: false,
      cae: null,
      files: emptyFiles(),
      warnings,
      error: '未找到带 gmsh 的 Python 环境：请安装 gmsh（pip install gmsh）或使用 /opt/anaconda3/bin/python3，并在插件设置里指定 Python 路径',
    }
  }
  const caeOptions = normalizeOptions(options)
  const request = {
    name,
    schemeDir,
    reportPath,
    outDir,
    options: caeOptions,
  }
  if (report && !reportPath) request.report = report
  if (design) request.design = design
  if (options.analysis && typeof options.analysis === 'object') request.analysis = options.analysis
  const productStepPath = resolveDirectory(options, options.productStepPath)
  if (productStepPath && fileExists(productStepPath)) request.productStepPath = productStepPath
  const timeoutMs = Math.max(
    MIN_TIMEOUT_MS,
    Math.round(finiteNumber(options.timeoutMs, (caeOptions.timeoutSeconds + 90) * 1000)),
  )
  const run = await runPythonHelper({ helperPath, request, pythonPath: python.command, timeoutMs, logger: options.logger || null })
  const payload = run && run.payload
  if (!payload || typeof payload !== 'object') {
    const hint = run && run.code === 2
      ? 'Python 依赖缺失：需要 gmsh'
      : run && run.code === -2
        ? 'CAE 计算超时（' + Math.round(timeoutMs / 1000) + ' 秒）'
        : 'Python CAE 辅助进程失败'
    return { ok: false, cae: null, files: emptyFiles(), warnings, error: hint + '：' + errorText(run, null) }
  }
  if (payload.ok === false) {
    return {
      ok: false,
      cae: null,
      files: groupFiles(payload.files),
      warnings: Array.isArray(payload.warnings) ? payload.warnings : warnings,
      error: errorText(run, payload),
    }
  }
  const cae = payload.cae && typeof payload.cae === 'object' ? payload.cae : null
  if (!cae) {
    return { ok: false, cae: null, files: groupFiles(payload.files), warnings, error: 'Python CAE 没有返回 cae 报告' }
  }
  const resultWarnings = Array.isArray(payload.warnings) ? payload.warnings : (Array.isArray(cae.warnings) ? cae.warnings : [])
  const files = groupFiles(Array.isArray(payload.files) ? payload.files : cae.files)
  if (!files.report) {
    const candidate = path.join(outDir, 'cae-report.json')
    if (fileExists(candidate)) files.report = candidate
  }
  return {
    ok: true,
    cae,
    files,
    warnings: resultWarnings,
    error: null,
  }
}

/**
 * 抽取可安全写入 .mold / 报告卡片的紧凑摘要（<2 KB）
 * 数值缺失（未实跑/解析失败）一律返回 null，不填 0 或估算值冒充仿真结果
 */
export function summarizeCae(cae) {
  if (!cae || typeof cae !== 'object') return null
  const summary = cae.summary && typeof cae.summary === 'object' ? cae.summary : {}
  const calculix = cae.calculix && typeof cae.calculix === 'object' ? cae.calculix : {}
  const openfoam = cae.openfoam && typeof cae.openfoam === 'object' ? cae.openfoam : {}
  const results = calculix.results && typeof calculix.results === 'object' ? calculix.results : {}
  const mesh = cae.mesh && typeof cae.mesh === 'object' ? cae.mesh : {}
  const temperature = cae.temperatureRangeC && typeof cae.temperatureRangeC === 'object' ? cae.temperatureRangeC : {}
  const pickNumber = (...values) => {
    for (const value of values) {
      if (value === null || value === undefined || value === '') continue
      const parsed = Number(value)
      if (Number.isFinite(parsed)) return parsed
    }
    return null
  }
  return {
    schema: String(summary.schema || cae.schema || CAE_SCHEMA),
    status: String(summary.status || cae.status || 'unknown'),
    calculixStatus: String(summary.calculixStatus || calculix.status || ''),
    openfoamStatus: String(summary.openfoamStatus || openfoam.status || ''),
    maxDisplacementMm: pickNumber(summary.maxDisplacementMm, results.maxDisplacementMm),
    maxVonMisesMPa: pickNumber(summary.maxVonMisesMPa, results.maxVonMisesMPa),
    nodeCount: pickNumber(summary.nodeCount, mesh.nodeCount),
    elementCount: pickNumber(summary.elementCount, mesh.elementCount),
    elementType: String(summary.elementType || mesh.elementType || ''),
    meshSizeMm: pickNumber(summary.meshSizeMm, mesh.meshSizeMm),
    temperatureRangeC: {
      min: pickNumber(temperature.min),
      max: pickNumber(temperature.max),
    },
    solverFound: Boolean(summary.solverFound === true || (calculix.solver && calculix.solver.found === true)),
    solverPath: String(summary.solverPath || (calculix.solver && calculix.solver.path) || ''),
    solverVersion: String(summary.solverVersion || (calculix.solver && calculix.solver.version) || ''),
    runExecuted: summary.runExecuted === true || Boolean(calculix.run && calculix.run.executed),
    durationMs: Math.max(0, Math.round(pickNumber(summary.durationMs, calculix.run && calculix.run.durationMs) || 0)),
    openfoamSolverFound: Boolean(summary.openfoamSolverFound === true || (openfoam.solver && openfoam.solver.found === true)),
    caseDir: String(summary.caseDir || openfoam.caseDir || ''),
    materialId: String(summary.materialId || (cae.material && (cae.material.materialId || cae.material.id)) || ''),
  }
}

export { resolveCaePython }

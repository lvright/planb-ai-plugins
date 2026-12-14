/**
 * Sculta（原 Forma）接入：外部进程调用纯 Rust 无头建模引擎。
 *
 * 定位：示意 / 探索级网格建模，不进制造交付链。
 * - 二进制由用户自装（GPL-3.0，不随应用分发），解析顺序：配置 → 环境变量 → PATH → npx。
 * - 脚本写进会话工作区 sculta/<name>/，产物同目录，便于复核与重跑。
 * - 超时与输出上限都做约束，失败时原样回传 stderr，不伪造成功。
 */
import { spawn } from 'node:child_process'
import fs from 'node:fs'
import fsp from 'node:fs/promises'
import path from 'node:path'

const TOOL_MODEL = 'sculta_model'
const TOOL_SPEC = 'sculta_spec'
const TOOL_LINT = 'sculta_lint'
const NPM_PACKAGE = 'sculta-3d'
const FORMAT_EXT = { stl: '.stl', glb: '.glb', step: '.step', obj: '.obj', '3mf': '.3mf', png: '.png', svg: '.svg' }
const MAX_SCRIPT = 200000
const MAX_OUTPUT = 20000

function loggerOf(ctx) {
  return ctx && ctx.logger ? ctx.logger : { info: console.info, warn: console.warn, error: console.error }
}

function childEnv() {
  return {
    PATH: process.env.PATH || '/usr/local/bin:/opt/homebrew/bin:/usr/bin:/bin:/usr/sbin:/sbin',
    HOME: process.env.HOME || '',
    LANG: process.env.LANG || 'en_US.UTF-8',
    NO_COLOR: '1',
  }
}

function which(command) {
  const dirs = String(childEnv().PATH).split(':').filter(Boolean)
  for (const dir of dirs) {
    const candidate = path.join(dir, command)
    try {
      const stat = fs.statSync(candidate)
      if (stat.isFile() && (stat.mode & 0o111) !== 0) return candidate
    } catch {}
  }
  return ''
}

function resolveBinary(config) {
  const explicit = config && typeof config.scultaPath === 'string' ? config.scultaPath.trim() : ''
  if (explicit) return { command: explicit, prefix: [], source: 'config' }
  const env = String(process.env.PLANB_SCULTA_BIN || '').trim()
  if (env) return { command: env, prefix: [], source: 'env' }
  const found = which('sculta')
  if (found) return { command: found, prefix: [], source: 'path' }
  if ((!config || config.useNpx !== false) && which('npx')) {
    return { command: which('npx'), prefix: ['-y', NPM_PACKAGE], source: 'npx' }
  }
  return null
}

function runBinary(binary, args, input, timeoutSec) {
  return new Promise((resolve) => {
    const started = Date.now()
    let stdout = ''
    let stderr = ''
    let settled = false
    const child = spawn(binary.command, [...binary.prefix, ...args], {
      env: childEnv(),
      cwd: process.cwd(),
      stdio: ['pipe', 'pipe', 'pipe'],
    })
    const timer = setTimeout(() => {
      if (settled) return
      settled = true
      try { child.kill('SIGKILL') } catch {}
      resolve({ ok: false, timedOut: true, code: null, stdout, stderr, durationMs: Date.now() - started })
    }, Math.max(5, Number(timeoutSec) || 60) * 1000)
    child.stdout.on('data', (chunk) => { if (stdout.length < MAX_OUTPUT) stdout += chunk.toString('utf8') })
    child.stderr.on('data', (chunk) => { if (stderr.length < MAX_OUTPUT) stderr += chunk.toString('utf8') })
    child.on('error', (error) => {
      if (settled) return
      settled = true
      clearTimeout(timer)
      resolve({ ok: false, code: null, stdout, stderr: stderr + '\n' + String(error && error.message ? error.message : error), durationMs: Date.now() - started })
    })
    child.on('close', (code) => {
      if (settled) return
      settled = true
      clearTimeout(timer)
      resolve({ ok: code === 0, code, stdout, stderr, durationMs: Date.now() - started })
    })
    try {
      if (input) child.stdin.write(input)
      child.stdin.end()
    } catch {}
  })
}

function safeName(value, fallback) {
  const cleaned = String(value || '').trim().replace(/[^\p{L}\p{N}_-]+/gu, '-').replace(/^-+|-+$/g, '')
  return (cleaned || fallback).slice(0, 60)
}

function deliverable(file, label) {
  try {
    const stat = fs.statSync(file)
    const ext = path.extname(file).toLowerCase()
    return {
      id: 'sculta-' + Math.random().toString(36).slice(2, 10),
      name: path.basename(file),
      path: file,
      kind: ext === '.png' || ext === '.svg' ? 'image' : 'drawing',
      size: stat.size,
      createdAt: Date.now(),
      description: label,
    }
  } catch {
    return null
  }
}

function tail(text, limit) {
  const value = String(text || '').trim()
  return value.length > limit ? value.slice(-limit) : value
}

async function executeModel(args, ctx, config) {
  const started = Date.now()
  const script = typeof args.script === 'string' ? args.script : ''
  if (!script.trim()) {
    return { ok: false, error: '缺少 script：请传 Sculta 管道脚本（先调 ' + TOOL_SPEC + ' 取语法）', durationMs: 0 }
  }
  if (script.length > MAX_SCRIPT) {
    return { ok: false, error: 'script 过大（上限 ' + MAX_SCRIPT + ' 字符）', durationMs: 0 }
  }
  const workspace = ctx && typeof ctx.workspacePath === 'string' ? ctx.workspacePath : ''
  if (!workspace) return { ok: false, error: '缺少会话工作区', durationMs: 0 }
  const binary = resolveBinary(config)
  if (!binary) {
    return {
      ok: false,
      error: '未找到 sculta 可执行文件。安装：cargo install --path . 或使用官方 release，'
        + '然后在插件配置里填绝对路径，或设置环境变量 PLANB_SCULTA_BIN，或开启「允许回退到 npx」。',
      durationMs: Date.now() - started,
    }
  }
  const name = safeName(args.name, 'sculta-model')
  const outDir = path.join(workspace, 'sculta', name)
  await fsp.mkdir(outDir, { recursive: true })
  const scriptPath = path.join(outDir, 'model.sculta')
  await fsp.writeFile(scriptPath, script.endsWith('\n') ? script : script + '\n', 'utf8')

  const requested = Array.isArray(args.formats) && args.formats.length
    ? args.formats.map((item) => String(item).toLowerCase())
    : ['stl', 'glb', 'png']
  const formats = requested.filter((item) => FORMAT_EXT[item])
  const unit = args.unit === 'm' ? 'm' : (args.unit === 'mm' ? 'mm' : (config && config.unit === 'm' ? 'm' : 'mm'))
  const strict = args.strict !== false
  const timeoutSec = Number(config && config.timeoutSec) || 60
  const base = ['eval', '--unit', unit, ...(strict ? ['--strict'] : [])]
  const produced = []
  const logs = []

  for (const format of formats) {
    const file = path.join(outDir, 'model' + FORMAT_EXT[format])
    const argsForRun = format === 'png'
      ? ['eval', '--unit', unit, ...(strict ? ['--strict'] : []), '--render', file, scriptPath]
      : format === 'svg'
        ? ['eval', '--unit', unit, ...(strict ? ['--strict'] : []), '--draw', file, scriptPath]
        : [...base, '--out', file, scriptPath]
    const result = await runBinary(binary, argsForRun, null, timeoutSec)
    if (result.ok && fs.existsSync(file)) {
      produced.push({ format, file, bytes: fs.statSync(file).size })
    } else {
      logs.push('[' + format + '] ' + (result.timedOut ? '超时' : 'exit ' + result.code) + '\n'
        + tail(result.stderr || result.stdout, 600))
    }
  }

  const deliverables = produced.map((item) => deliverable(item.file, 'Sculta 示意模型（' + item.format + '）')).filter(Boolean)
  const ok = produced.length > 0
  const header = ok
    ? 'Sculta 已生成 ' + produced.length + ' 个文件（' + binary.source + ' 运行）：'
    : 'Sculta 执行失败（' + binary.source + '）：'
  const lines = produced.map((item) => '- ' + path.basename(item.file) + '（' + Math.round(item.bytes / 1024) + ' KB）')
  const note = '注意：Sculta 是多面体（polyhedral）内核，导出几何为示意级，不用于制造交付；'
    + '需要工程 STEP 请走 cadquery_generate / drawing_reconstruct。'
  return {
    ok,
    output: [header, ...lines, logs.length ? '\n失败明细：\n' + logs.join('\n') : '', '\n' + note].filter(Boolean).join('\n'),
    error: ok ? undefined : (logs[0] || '所有格式都未生成文件'),
    durationMs: Date.now() - started,
    deliverables,
    payload: { projectDir: outDir, scriptPath, produced, binary: binary.source, unit },
  }
}

async function executeSpec(args, ctx, config) {
  const started = Date.now()
  const binary = resolveBinary(config)
  if (!binary) return { ok: false, error: '未找到 sculta 可执行文件', durationMs: 0 }
  const result = await runBinary(binary, ['spec'], null, Number(config && config.timeoutSec) || 60)
  return {
    ok: result.ok,
    output: result.ok ? tail(result.stdout, MAX_OUTPUT) : '读取 sculta spec 失败：' + tail(result.stderr, 800),
    error: result.ok ? undefined : 'sculta spec 失败',
    durationMs: Date.now() - started,
    payload: { binary: binary.source },
  }
}

async function executeLint(args, ctx, config) {
  const started = Date.now()
  const workspace = ctx && typeof ctx.workspacePath === 'string' ? ctx.workspacePath : ''
  const file = typeof args.file === 'string' ? args.file : ''
  if (!workspace || !file) return { ok: false, error: '需要 file（工作区相对路径的 .sculta 脚本）', durationMs: 0 }
  const target = path.isAbsolute(file) ? file : path.join(workspace, file)
  if (!fs.existsSync(target)) return { ok: false, error: '文件不存在：' + target, durationMs: 0 }
  const binary = resolveBinary(config)
  if (!binary) return { ok: false, error: '未找到 sculta 可执行文件', durationMs: 0 }
  const result = await runBinary(binary, ['lint', '--json', target], null, Number(config && config.timeoutSec) || 60)
  if (!result.ok) {
    return { ok: false, output: tail(result.stdout, MAX_OUTPUT), error: 'sculta lint 失败：' + tail(result.stderr, 300), durationMs: Date.now() - started }
  }
  let report = null
  try {
    report = JSON.parse(result.stdout)
  } catch {
    return { ok: false, output: tail(result.stdout, MAX_OUTPUT), error: 'sculta lint 输出不是 JSON', durationMs: Date.now() - started }
  }
  const findings = Array.isArray(report.findings) ? report.findings : []
  const clean = report.clean === true
  return {
    ok: true,
    output: (clean ? '几何检查通过（0 条问题）' : '几何检查发现 ' + findings.length + ' 条问题')
      + (report.critique ? '\n工艺评语：' + String(report.critique) : '')
      + (findings.length ? '\n' + findings.slice(0, 12).map((item) => '- ' + JSON.stringify(item)).join('\n') : ''),
    durationMs: Date.now() - started,
    payload: report,
  }
}

export function apply(ctx) {
  const log = loggerOf(ctx)
  const disposers = []
  const push = (tool) => {
    try {
      disposers.push(ctx.tools.register(tool))
    } catch (error) {
      log.warn('[sculta] 工具注册失败：' + String(error && error.message ? error.message : error))
    }
  }
  const config = (ctx && ctx.config && typeof ctx.config === 'object') ? ctx.config : {}

  push({
    name: TOOL_MODEL,
    description: '【Sculta 示意建模】用 Sculta（原 Forma）管道语言生成示意级网格模型，导出 STL/GLB/PNG，可选 STL/STEP 等。'
      + '不是制造级：多面体内核，STEP 为面片化几何。先调 ' + TOOL_SPEC + ' 取脚本语法。'
      + '参数：script（管道脚本，必填）、name（输出目录名）、formats（默认 [stl,glb,png]，可选 step/obj/3mf/svg）、unit（mm/m）。',
    parameters: {
      type: 'object',
      properties: {
        script: { type: 'string', description: 'Sculta-Pipe 脚本，例如 box(60,40,10) | cut(cyl(10,20))' },
        name: { type: 'string', description: '输出目录名，默认 sculta-model' },
        formats: { type: 'array', items: { type: 'string', enum: ['stl', 'glb', 'step', 'obj', '3mf', 'png', 'svg'] } },
        unit: { type: 'string', enum: ['mm', 'm'] },
        strict: { type: 'boolean', description: '严格模式（默认 true）' },
      },
      required: ['script'],
      additionalProperties: false,
    },
    async execute(args = {}, runCtx) {
      try {
        return await executeModel(args, runCtx || ctx, config)
      } catch (error) {
        return { ok: false, error: String(error && error.message ? error.message : error), durationMs: 0 }
      }
    },
  })

  push({
    name: TOOL_SPEC,
    description: '【Sculta 语法】读取 Sculta 管道语言参考（sculta spec，约数百 token），建模前先调用它拿到准确语法。',
    parameters: { type: 'object', properties: {}, additionalProperties: false },
    async execute(args = {}, runCtx) {
      try {
        return await executeSpec(args, runCtx || ctx, config)
      } catch (error) {
        return { ok: false, error: String(error && error.message ? error.message : error), durationMs: 0 }
      }
    },
  })

  push({
    name: TOOL_LINT,
    description: '【Sculta 检查】对 .sculta 脚本跑 sculta lint --json，返回几何问题、接触图与工艺评语；不通过时列出 findings。',
    parameters: {
      type: 'object',
      properties: { file: { type: 'string', description: '工作区相对路径的 .sculta 脚本' } },
      required: ['file'],
      additionalProperties: false,
    },
    async execute(args = {}, runCtx) {
      try {
        return await executeLint(args, runCtx || ctx, config)
      } catch (error) {
        return { ok: false, error: String(error && error.message ? error.message : error), durationMs: 0 }
      }
    },
  })

  return () => {
    for (const dispose of disposers.splice(0)) {
      try {
        if (typeof dispose === 'function') dispose()
      } catch {}
    }
  }
}

export default { apply }

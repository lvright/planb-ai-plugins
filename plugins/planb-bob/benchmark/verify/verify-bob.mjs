#!/usr/bin/env node
/**
 * Bob 插件验收（planb-bob）：工具注册、语法参考、四格式导出与文件头、导出确定性、
 * 脚本错误回传、空脚本、交付物边界与网格检查。
 *
 * 可执行文件解析顺序：插件配置 → 环境变量 → 插件内置 → PATH（含 ~/.local/bin）。
 * 找不到 bob 时按「缺依赖」处理，退出码 2，与其它 verify-* 一致。
 *
 * 用法：node plugins/planb/planb-bob/benchmark/verify/verify-bob.mjs
 * 退出码：0 全通过；1 有失败；2 缺依赖（没有 bob 二进制）。
 */
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import crypto from 'node:crypto'
import { fileURLToPath } from 'node:url'

const HERE = path.dirname(fileURLToPath(import.meta.url))
const PLUGIN = path.resolve(HERE, '..', '..')
const ROOT = path.resolve(PLUGIN, '..', '..', '..')
const BUILD_DIR = path.join(ROOT, 'build/verify-bob')
const WORKSPACE = path.join(BUILD_DIR, 'ws')

const checks = []
const check = (label, ok, detail = '') => {
  checks.push({ label, ok: Boolean(ok), detail })
  console.log('   ' + (ok ? '✓' : '✗') + ' ' + label + (detail ? '  —  ' + detail : ''))
  return Boolean(ok)
}

function isExecutable(file) {
  try {
    const stat = fs.statSync(file)
    if (!stat.isFile()) return false
    return process.platform === 'win32' || (stat.mode & 0o111) !== 0
  } catch {
    return false
  }
}

function resolveBinary() {
  const home = process.env.PLANB_HOME || path.join(ROOT, '.planb-dsh-runtime', 'home')
  try {
    const state = JSON.parse(fs.readFileSync(path.join(home, 'planb-state.json'), 'utf8'))
    const entry = state && state.plugins ? state.plugins['global:planb-bob'] : null
    const configured = entry && entry.config ? String(entry.config.bobPath || '').trim() : ''
    if (configured && isExecutable(configured)) return configured
  } catch {}
  const explicit = String(process.env.PLANB_BOB_BIN || '').trim()
  if (explicit && isExecutable(explicit)) return explicit
  const names = process.platform === 'win32' ? ['bob.exe', 'bob.cmd', 'bob.bat', 'bob'] : ['bob']
  const dirs = [...String(process.env.PATH || '').split(path.delimiter), path.join(os.homedir(), '.local', 'bin')]
  for (const dir of dirs.filter(Boolean)) {
    for (const name of names) {
      const candidate = path.join(dir, name)
      if (isExecutable(candidate)) return candidate
    }
  }
  const platformKey = process.platform === 'darwin' ? 'darwin' : process.platform === 'win32' ? 'win32' : process.platform === 'linux' ? 'linux' : ''
  const archKey = process.arch === 'arm64' ? 'arm64' : process.arch === 'x64' ? 'x64' : ''
  if (platformKey && archKey) {
    const suffix = process.platform === 'win32' ? '.exe' : ''
    for (const name of ['bob' + suffix, 'bob-noavx' + suffix]) {
      const candidate = path.join(PLUGIN, 'native', 'bob', platformKey + '-' + archKey, name)
      if (isExecutable(candidate)) return candidate
    }
  }
  return ''
}

function md5(file) {
  return crypto.createHash('md5').update(fs.readFileSync(file)).digest('hex')
}

async function main() {
  const binary = resolveBinary()
  if (!binary) {
    console.error('SKIP：未找到可用的 bob 可执行文件（插件配置 / PLANB_BOB_BIN / 内置 / PATH 都没有）。')
    console.error('插件应自带 native/bob；若文件缺失，请重新安装 planb-bob，或从 https://github.com/bndrwe/bob 安装后设置 PLANB_BOB_BIN。')
    process.exit(2)
  }
  console.log('Bob 插件验收')
  console.log('binary: ' + binary)
  fs.rmSync(BUILD_DIR, { recursive: true, force: true })
  fs.mkdirSync(WORKSPACE, { recursive: true })

  const registered = new Map()
  const { apply } = await import(path.join(PLUGIN, 'host/index.js'))
  const ctx = {
    workspacePath: WORKSPACE,
    config: { bobPath: binary, timeoutSec: 180 },
    logger: { info() {}, warn() {}, error() {} },
    tools: { register(entry) { registered.set(entry.name, entry); return () => {} } },
  }
  const dispose = apply(ctx)
  try {
    check('注册三个工具', registered.size === 3 && ['bob_model', 'bob_spec', 'bob_inspect'].every((name) => registered.has(name)),
      [...registered.keys()].join(', '))

    try {
      const manifest = fs.readFileSync(path.join(PLUGIN, 'native', 'bob', 'SHA256SUMS'), 'utf8').trim().split('\n').filter(Boolean)
      const mismatched = []
      for (const line of manifest) {
        const [expected, relative] = line.trim().split(/\s+/)
        const actual = crypto.createHash('sha256').update(fs.readFileSync(path.join(PLUGIN, 'native', 'bob', relative))).digest('hex')
        if (actual !== expected) mismatched.push(relative)
      }
      check('内置 Bob 六平台文件齐全且哈希一致',
        manifest.length === 6 && mismatched.length === 0 && fs.existsSync(path.join(PLUGIN, 'native', 'bob', 'LICENSE')),
        manifest.length + ' 个文件' + (mismatched.length ? '，哈希不符：' + mismatched.join('、') : ''))
    } catch (error) {
      check('内置 Bob 六平台文件齐全且哈希一致', false, String(error && error.message ? error.message : error))
    }

    const spec = await registered.get('bob_spec').execute({}, ctx)
    check('bob_spec 返回语法参考', spec.ok === true && /Bob-Pipe/i.test(String(spec.output || '')) && spec.payload && spec.payload.binary === 'config',
      String(spec.output || '').slice(0, 40).replace(/\s+/g, ' '))

    const savedBobPath = ctx.config.bobPath
    const savedBobEnv = process.env.PLANB_BOB_BIN
    let bundledSpec = null
    try {
      delete process.env.PLANB_BOB_BIN
      ctx.config.bobPath = ''
      bundledSpec = await registered.get('bob_spec').execute({}, ctx)
    } finally {
      ctx.config.bobPath = savedBobPath
      if (savedBobEnv === undefined) delete process.env.PLANB_BOB_BIN
      else process.env.PLANB_BOB_BIN = savedBobEnv
    }
    check('配置留空时使用插件内置 Bob',
      Boolean(bundledSpec && bundledSpec.ok === true && bundledSpec.payload && bundledSpec.payload.binary === 'bundled'),
      bundledSpec && bundledSpec.payload ? 'binary: ' + bundledSpec.payload.binary : String(bundledSpec && bundledSpec.error || ''))

    const script = 'plate = box(0.06, 0.04, 0.01)\n  | cut(cyl(0.01, 0.02, segs=32))'
    const first = await registered.get('bob_model').execute(
      { script, name: 'verify-a', formats: ['stl', 'glb', 'obj', 'png'], preview: true }, ctx)
    check('生成 stl/glb/obj/png', first.ok === true && (first.deliverables || []).length === 4,
      (first.deliverables || []).map((item) => item.name).join(', '))
    const dirA = path.join(WORKSPACE, 'bob', 'verify-a')
    const files = ['模型.stl', '模型.glb', '模型.obj', '模型.png']
    check('四个文件都存在且非空', files.every((name) => {
      const file = path.join(dirA, name)
      return fs.existsSync(file) && fs.statSync(file).size > 512
    }), files.map((name) => {
      const file = path.join(dirA, name)
      return name + ':' + (fs.existsSync(file) ? fs.statSync(file).size : 0)
    }).join(' '))

    const glbHead = fs.existsSync(path.join(dirA, '模型.glb'))
      ? fs.readFileSync(path.join(dirA, '模型.glb')).subarray(0, 4).toString('latin1')
      : ''
    const pngHead = fs.existsSync(path.join(dirA, '模型.png'))
      ? fs.readFileSync(path.join(dirA, '模型.png')).subarray(0, 8).toString('hex')
      : ''
    check('GLB / PNG 文件头可识别', glbHead === 'glTF' && pngHead === '89504e470d0a1a0a',
      JSON.stringify(glbHead) + ' / ' + pngHead)

    const second = await registered.get('bob_model').execute(
      { script, name: 'verify-b', formats: ['stl'] }, ctx)
    const stlA = path.join(dirA, '模型.stl')
    const stlB = path.join(WORKSPACE, 'bob', 'verify-b', '模型.stl')
    check('同一脚本两次导出 STL 字节一致（确定性）',
      second.ok === true && fs.existsSync(stlB) && md5(stlA) === md5(stlB),
      md5(stlA).slice(0, 12) + ' vs ' + (fs.existsSync(stlB) ? md5(stlB).slice(0, 12) : '缺失'))

    const broken = await registered.get('bob_model').execute(
      { script: 'plate = box(0.06, 0.04\n', name: 'verify-bad', formats: ['stl'] }, ctx)
    check('错误脚本回传行列信息且不产出交付物',
      broken.ok === false && /line\s+\d+\s+col\s+\d+/i.test(String(broken.error || '')) && (broken.deliverables || []).length === 0,
      String(broken.error || '').slice(0, 80))

    const empty = await registered.get('bob_model').execute({ script: '   ' }, ctx)
    check('空脚本明确报错且不产出交付物',
      empty.ok === false && /建模内容/.test(String(empty.error || '')) && (empty.deliverables || []).length === 0,
      String(empty.error || '').slice(0, 40))

    const inside = (first.deliverables || []).every((item) => String(item.path).startsWith(WORKSPACE))
    check('交付物都落在会话工作区内', inside, WORKSPACE)

    const inspected = await registered.get('bob_inspect').execute({ file: 'bob/verify-a/模型.stl' }, ctx)
    check('bob_inspect 检查 STL 网格并返回结构化结果',
      inspected.ok === true && inspected.payload && inspected.payload.mesh
        && inspected.payload.mesh.watertight === true && inspected.payload.mesh.genus === 1,
      String(inspected.output || '').slice(0, 80))
  } finally {
    try { dispose() } catch {}
  }

  const failed = checks.filter((item) => !item.ok)
  console.log('\n结果：' + (checks.length - failed.length) + '/' + checks.length + ' 项通过')
  process.exit(failed.length ? 1 : 0)
}

main().catch((error) => {
  console.error('验收脚本异常：' + (error && error.stack ? error.stack : String(error)))
  process.exit(1)
})

#!/usr/bin/env node
/**
 * Sculta 插件验收（planb-sculta）。
 *
 * 覆盖：
 *   1) 工具注册：sculta_model / sculta_spec / sculta_inspect 三个都在；
 *   2) 语法参考：sculta_spec 能取到 Sculta-Pipe 语法文本；
 *   3) 生成链路：固定脚本导出 stl/glb/step/png，四个文件非空；
 *   4) STEP 可识别：文件头是 ISO-10303-21；
 *   5) 确定性：同一脚本跑两次，STL 字节完全一致（仓库对产物确定性的硬要求）；
 *   6) 失败分支：空脚本明确报错，不产生交付物；
 *   7) 交付物边界：所有 deliverables 都落在会话工作区内。
 *
 * 可执行文件解析顺序：PLANB_SCULTA_BIN → PATH → PLANB_HOME/planb-state.json 的插件配置。
 * 找不到 sculta 时按「缺依赖」处理，退出码 2（与其它 verify-* 一致），不判失败。
 *
 * 用法：node plugins/planb/planb-sculta/benchmark/verify/verify-sculta.mjs
 * 退出码：0 全通过；1 有失败；2 缺依赖（没有 sculta 二进制）。
 */
import fs from 'node:fs'
import path from 'node:path'
import crypto from 'node:crypto'
import { spawnSync } from 'node:child_process'
import { fileURLToPath } from 'node:url'

const HERE = path.dirname(fileURLToPath(import.meta.url))
const PLUGIN = path.resolve(HERE, '..', '..')
const ROOT = path.resolve(PLUGIN, '..', '..', '..')
const BUILD_DIR = path.join(ROOT, 'build/verify-sculta')
const WORKSPACE = path.join(BUILD_DIR, 'ws')

const checks = []
const check = (label, ok, detail = '') => {
  checks.push({ label, ok: Boolean(ok), detail })
  console.log('   ' + (ok ? '✓' : '✗') + ' ' + label + (detail ? '  —  ' + detail : ''))
  return Boolean(ok)
}

function which(command) {
  for (const dir of String(process.env.PATH || '').split(path.delimiter).filter(Boolean)) {
    const candidate = path.join(dir, command)
    try {
      const stat = fs.statSync(candidate)
      if (stat.isFile() && (stat.mode & 0o111) !== 0) return candidate
    } catch {}
  }
  return ''
}

function resolveBinary() {
  const explicit = String(process.env.PLANB_SCULTA_BIN || '').trim()
  if (explicit && fs.existsSync(explicit)) return explicit
  const onPath = which('sculta')
  if (onPath) return onPath
  const home = process.env.PLANB_HOME || path.join(ROOT, '.planb-dsh-runtime', 'home')
  try {
    const state = JSON.parse(fs.readFileSync(path.join(home, 'planb-state.json'), 'utf8'))
    const entry = state && state.plugins ? state.plugins['global:planb-sculta'] : null
    const configured = entry && entry.config ? String(entry.config.scultaPath || '').trim() : ''
    if (configured && fs.existsSync(configured)) return configured
  } catch {}
  return ''
}

function md5(file) {
  return crypto.createHash('md5').update(fs.readFileSync(file)).digest('hex')
}

async function main() {
  const binary = resolveBinary()
  if (!binary) {
    console.error('SKIP：未找到 sculta 可执行文件（PLANB_SCULTA_BIN / PATH / 插件配置都没有）。')
    console.error('安装：https://github.com/wrong-nebula/sculta/releases，或 npm i -g sculta-3d。')
    process.exit(2)
  }
  console.log('Sculta 插件验收')
  console.log('binary: ' + binary)
  fs.rmSync(BUILD_DIR, { recursive: true, force: true })
  fs.mkdirSync(WORKSPACE, { recursive: true })

  const registered = new Map()
  const { apply } = await import(path.join(PLUGIN, 'host/index.js'))
  const ctx = {
    workspacePath: WORKSPACE,
    config: { scultaPath: binary, timeoutSec: 60, unit: 'mm', useNpx: false },
    logger: { info() {}, warn() {}, error() {} },
    tools: { register(entry) { registered.set(entry.name, entry); return () => {} } },
  }
  const dispose = apply(ctx)
  try {
    check('注册三个工具', registered.size === 3 && ['sculta_model', 'sculta_spec', 'sculta_lint'].every((name) => registered.has(name)),
      [...registered.keys()].join(', '))

    const spec = await registered.get('sculta_spec').execute({}, ctx)
    // 原生 0.4.6 仍输出旧名 Forma-Pipe，WASM 包输出 Sculta-Pipe，两者都算通过
    check('sculta_spec 返回语法参考', spec.ok === true && /(sculta|forma)-pipe/i.test(String(spec.output || '')),
      String(spec.output || '').slice(0, 40))

    const script = 'plate = box(60, 40, 10) | cut(cyl(10, 20))'
    const first = await registered.get('sculta_model').execute(
      { script, name: 'verify-a', formats: ['stl', 'glb', 'step', 'png'] }, ctx)
    check('生成 stl/glb/step/png', first.ok === true && (first.deliverables || []).length === 4,
      (first.deliverables || []).map((item) => item.name).join(', '))
    const dirA = path.join(WORKSPACE, 'sculta', 'verify-a')
    const files = ['model.stl', 'model.glb', 'model.step', 'model.png']
    check('四个文件都存在且非空', files.every((name) => {
      const file = path.join(dirA, name)
      return fs.existsSync(file) && fs.statSync(file).size > 512
    }), files.map((name) => {
      const file = path.join(dirA, name)
      return name + ':' + (fs.existsSync(file) ? fs.statSync(file).size : 0)
    }).join(' '))

    const stepHead = fs.existsSync(path.join(dirA, 'model.step'))
      ? fs.readFileSync(path.join(dirA, 'model.step')).subarray(0, 32).toString('utf8')
      : ''
    check('STEP 文件头可识别', /ISO-10303-21/.test(stepHead), JSON.stringify(stepHead.slice(0, 20)))

    const second = await registered.get('sculta_model').execute(
      { script, name: 'verify-b', formats: ['stl'] }, ctx)
    const stlA = path.join(dirA, 'model.stl')
    const stlB = path.join(WORKSPACE, 'sculta', 'verify-b', 'model.stl')
    check('同一脚本两次导出 STL 字节一致（确定性）',
      second.ok === true && fs.existsSync(stlB) && md5(stlA) === md5(stlB),
      md5(stlA).slice(0, 12) + ' vs ' + (fs.existsSync(stlB) ? md5(stlB).slice(0, 12) : '缺失'))

    const empty = await registered.get('sculta_model').execute({ script: '   ' }, ctx)
    check('空脚本明确报错且不产出交付物',
      empty.ok === false && /script/i.test(String(empty.error || '')) && (empty.deliverables || []).length === 0,
      String(empty.error || '').slice(0, 40))

    const inside = (first.deliverables || []).every((item) => String(item.path).startsWith(WORKSPACE))
    check('交付物都落在会话工作区内', inside, WORKSPACE)

    const linted = await registered.get('sculta_lint').execute({ file: 'sculta/verify-a/model.sculta' }, ctx)
    check('sculta_lint 能检查脚本并返回结构化结果',
      linted.ok === true && linted.payload && typeof linted.payload.clean === 'boolean',
      String(linted.output || '').slice(0, 40).replace(/\s+/g, ' '))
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

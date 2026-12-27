/** 用实际工具生成一套注塑方案，再从零件实体和加工图独立回读。 */
import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { apply } from '../../host/index.js'
import { childEnv, resolvePython } from '../../host/python.js'

const here = path.dirname(fileURLToPath(import.meta.url))
const { command } = resolvePython()
if (!command) {
  console.error('缺少 Python 几何依赖，请安装 cadquery、OCP、ezdxf 和 numpy。')
  process.exit(2)
}

const workspace = fs.mkdtempSync(path.join(os.tmpdir(), 'planb-shell-drawings-'))
const tools = new Map()
const dispose = apply({
  dir: path.resolve(here, '../..'),
  permission: 'workspace-write',
  logger: { info() {}, warn() {}, error() {}, debug() {} },
  tools: {
    register(entry) {
      tools.set(entry.definition.name, entry)
      return () => tools.delete(entry.definition.name)
    },
  },
}, { pythonPath: command, outputSubdir: 'mold' })

function runPython(action) {
  const result = spawnSync(command, ['-B', path.join(here, 'verify-shell-drawings.py'), action, workspace], {
    env: childEnv(), encoding: 'utf8', timeout: 120000, windowsHide: true,
  })
  if (result.error) throw result.error
  assert.equal(result.status, 0, result.stderr || result.stdout)
  process.stdout.write(result.stdout)
}

try {
  runPython('fixture')
  const result = await tools.get('mold_scheme_generate').run({
    path: 'shell.step', name: 'shell', material: 'ABS', cavityCount: 1, quantity: 50000,
    gateType: 'auto', detail: 'machining', build3d: true, build2d: true, buildPdf: false,
  }, { workspacePath: workspace, permission: 'workspace-write' })
  assert.equal(result.ok, true, result.error || result.output)
  runPython('verify')
} finally {
  dispose()
  fs.rmSync(workspace, { recursive: true, force: true })
}

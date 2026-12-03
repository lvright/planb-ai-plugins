#!/usr/bin/env node
/**
 * 重打包 tscircuit 引擎（维护者用，需要网络）。
 *
 * 依赖不进入仓库：脚本在系统临时目录安装 tscircuit / @tscircuit/eval / circuit-json-to-kicad，
 * 用 esbuild 打成 CJS 单文件（resvg 原生位图依赖用惰性抛错桩替换），gzip 后写入
 * host/engine/tscircuit.bundle.cjs.gz。运行时不要求用户安装 npm 包。
 */
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { execFileSync } from 'node:child_process'
import { build } from 'esbuild'
import { fileURLToPath } from 'node:url'

const here = path.dirname(fileURLToPath(import.meta.url))
const pluginRoot = path.dirname(here)
const work = path.join(os.tmpdir(), 'fabbox-pcb-engine-build')
fs.rmSync(work, { recursive: true, force: true })
fs.mkdirSync(work, { recursive: true })

const registry = process.env.NPM_REGISTRY || 'https://registry.npmjs.org'
const install = (args) => execFileSync(process.platform === 'win32' ? 'npm.cmd' : 'npm', args, { cwd: work, stdio: 'inherit' })
fs.writeFileSync(path.join(work, 'package.json'), JSON.stringify({ name: 'engine-build', private: true }, null, 2))
install(['install', 'tscircuit', '@tscircuit/eval', 'circuit-json-to-kicad', 'polygon-clipping', '--no-audit', '--no-fund', '--registry=' + registry])

const entry = path.join(work, 'entry.mjs')
fs.writeFileSync(entry, [
  "export { runTscircuitCode } from '@tscircuit/eval'",
  "export { CircuitJsonToKicadSchConverter, CircuitJsonToKicadPcbConverter, CircuitJsonToKicadProConverter } from 'circuit-json-to-kicad'",
  '',
].join('\n'))

const resvgStub = {
  name: 'resvg-stub',
  setup(buildApi) {
    buildApi.onResolve({ filter: /^@resvg\/resvg-js$/ }, () => ({ path: 'resvg-stub', namespace: 'resvg-stub' }))
    buildApi.onLoad({ filter: /.*/, namespace: 'resvg-stub' }, () => ({
      contents: "function unavailable() { throw new Error('resvg is not available in the fabbox tscircuit engine') }\nclass Resvg { constructor() { unavailable() } render() { unavailable() } static from() { unavailable() } }\nmodule.exports = { Resvg }\n",
      loader: 'js',
    }))
  },
}

const result = await build({
  entryPoints: [entry],
  bundle: true,
  write: false,
  format: 'cjs',
  platform: 'node',
  target: ['node22'],
  minify: true,
  legalComments: 'none',
  nodePaths: [path.join(work, 'node_modules')],
  plugins: [resvgStub],
  external: ['sharp'],
})
const zlib = await import('node:zlib')
const gz = zlib.gzipSync(Buffer.from(result.outputFiles[0].text), { level: 9 })
const target = path.join(pluginRoot, 'host', 'engine', 'tscircuit.bundle.cjs.gz')
fs.mkdirSync(path.dirname(target), { recursive: true })
fs.writeFileSync(target, gz)
console.log('[pcb] engine bundle → ' + path.relative(pluginRoot, target) + '（' + (gz.length / 1024 / 1024).toFixed(2) + ' MB gzip）')

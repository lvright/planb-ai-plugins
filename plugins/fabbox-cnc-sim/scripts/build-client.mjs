#!/usr/bin/env node
/* 构建 CNC 加工报告的浏览器半部：client/client.jsx → client/index.js。
 *
 * React 保持 external，宿主 loader 在 factory(require) 中注入；Three.js 与
 * 插件源码打包成一个 classic script。esbuild 复用仓库 node_modules。
 */
import { build } from 'esbuild'
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const scriptDir = path.dirname(fileURLToPath(import.meta.url))
const dir = path.dirname(scriptDir)
const entry = path.join(dir, 'client', 'client.jsx')
const outfile = path.join(dir, 'client', 'index.js')

const result = await build({
  entryPoints: [entry],
  bundle: true,
  write: false,
  format: 'iife',
  globalName: '__CNC_ENTRY',
  target: ['es2022'],
  jsx: 'automatic',
  minify: true,
  legalComments: 'none',
  charset: 'utf8',
  external: ['react', 'react/jsx-runtime', 'react/jsx-dev-runtime'],
})

const bundled = result.outputFiles[0].text
const header = [
  '// fabbox-cnc-sim —— 浏览器半部（由 client/client.jsx 构建，请勿直接编辑）。',
  '// 构建：node plugins/fabbox/fabbox-cnc-sim/scripts/build-client.mjs',
  '// 宿主协议：window.__ModuleLoader__.load({ id, factory(require) { return { apply } } });',
  'window.__ModuleLoader__.load({',
  "  id: 'fabbox-cnc-sim',",
  '  factory: (require) => {',
  '',
].join('\n')
const footer = [
  '',
  '    return __CNC_ENTRY',
  '  },',
  '})',
  '',
].join('\n')

fs.writeFileSync(outfile, header + bundled + footer)
const size = fs.statSync(outfile).size
if (size > 2 * 1024 * 1024) {
  console.error('[cnc] client/index.js 超过宿主 2 MB 上限：' + (size / 1024 / 1024).toFixed(2) + ' MB')
  process.exit(1)
}
console.log('[cnc] client/index.js 已生成：' + path.relative(process.cwd(), outfile) + '（' + (size / 1024).toFixed(1) + ' KB）')

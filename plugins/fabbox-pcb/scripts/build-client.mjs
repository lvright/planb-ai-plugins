#!/usr/bin/env node
/* 构建 PCB 工程工作台的浏览器半部：client/client.jsx → client/index.js。
 *
 * React 保持 external，宿主 loader 在 factory(require) 中注入；
 * 其余源码（含 mock 夹具）打包成一个 classic script。
 */
import { build } from 'esbuild'
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const scriptDir = path.dirname(fileURLToPath(import.meta.url))
const dir = path.dirname(scriptDir)
const entry = path.join(dir, 'client', 'client.jsx')
const outfile = path.join(dir, 'client', 'index.js')

const entryExists = fs.existsSync(entry)
if (!entryExists) {
  console.error('[pcb] 找不到客户端入口：' + path.relative(process.cwd(), entry))
  process.exit(1)
}

const result = await build({
  entryPoints: [entry],
  bundle: true,
  write: false,
  format: 'iife',
  globalName: '__PCB_ENTRY',
  target: ['es2022'],
  jsx: 'automatic',
  minify: true,
  legalComments: 'none',
  charset: 'utf8',
  logLevel: 'warning',
  external: ['react', 'react/jsx-runtime', 'react/jsx-dev-runtime'],
})

const bundled = result.outputFiles[0].text
const header = [
  'window.__ModuleLoader__.load({',
  "  id: 'fabbox-pcb',",
  '  // 由 client/client.jsx 构建，请勿直接编辑；构建：node plugins/fabbox/fabbox-pcb/scripts/build-client.mjs',
  '  factory: (require) => {',
  '',
].join('\n')
const footer = [
  '',
  '    return __PCB_ENTRY',
  '  },',
  '})',
  '',
].join('\n')

const code = header + bundled + footer
if (!code.startsWith('window.__ModuleLoader__.load({')) {
  console.error('[pcb] 生成结果没有以 window.__ModuleLoader__.load 开头，已中止')
  process.exit(1)
}
const requiredMarkers = ['pcb-workbench', 'fabbox-pcb', "__ModuleLoader__.load", 'kinds']
for (const marker of requiredMarkers) {
  if (!code.includes(marker)) {
    console.error('[pcb] 生成结果缺少注册标记：' + marker)
    process.exit(1)
  }
}
if (!/kinds:\s*\[\s*["']pcb["']\s*\]/.test(bundled)) {
  console.error('[pcb] 生成结果没有注册 pcb 预览 kind')
  process.exit(1)
}
if (bundled.includes('sidebar.panellist') || bundled.includes('name:"main"')) {
  console.error('[pcb] 预览模式不应再注册左侧菜单或整页槽位')
  process.exit(1)
}

fs.writeFileSync(outfile, code)
const size = fs.statSync(outfile).size
if (size > 2 * 1024 * 1024) {
  console.error('[pcb] client/index.js 超过宿主 2 MB 上限：' + (size / 1024 / 1024).toFixed(2) + ' MB')
  process.exit(1)
}
if (size > 900 * 1024) {
  console.warn('[pcb] client/index.js 超过 900 KB 预算：' + (size / 1024).toFixed(1) + ' KB（Three.js 3D 视图已计入）')
}
console.log('[pcb] client/index.js 已生成：' + path.relative(process.cwd(), outfile) + '（' + (size / 1024).toFixed(1) + ' KB）')
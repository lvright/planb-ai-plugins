#!/usr/bin/env node
/* 构建 ERP 工作台的浏览器半部：client/client.jsx → client/index.js。
 *
 * React 由宿主模块加载器注入，其余源码打包成一个 classic script；
 * 产物必须保持 window.__ModuleLoader__.load 包裹，且不超过宿主 2 MB 上限。
 */
import { build, transform } from 'esbuild'
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'

const scriptDir = path.dirname(fileURLToPath(import.meta.url))
const root = path.dirname(scriptDir)
const entry = path.join(root, 'client', 'client.jsx')
const outfile = path.join(root, 'client', 'index.js')

if (!fs.existsSync(entry)) {
  console.error('[erp] 找不到客户端入口：' + entry)
  process.exit(1)
}

const result = await build({
  entryPoints: [entry],
  bundle: true,
  write: false,
  format: 'iife',
  globalName: '__ERP_ENTRY',
  target: ['es2022'],
  jsx: 'automatic',
  minify: true,
  legalComments: 'none',
  charset: 'utf8',
  logLevel: 'warning',
  external: ['react', 'react/jsx-runtime', 'react/jsx-dev-runtime'],
  loader: { '.js': 'jsx' },
})

// 样式单独输出为 client/index.css，由插件加载器以 <style> 注入；避免把上百 KB CSS 塞进 2 MB 脚本上限。
const { STYLE_TEXT } = await import(pathToFileURL(path.join(root, 'client', 'erp', 'styles.js')).href)
const cssResult = await transform(STYLE_TEXT, { loader: 'css', minify: true, target: ['es2022'] })
fs.writeFileSync(path.join(root, 'client', 'index.css'), cssResult.code)

const bundled = result.outputFiles[0].text
const header = [
  'window.__ModuleLoader__.load({',
  "  id: 'planb-erp',",
  '  // 由 client/client.jsx 构建，请勿直接编辑；构建：node plugins/planb/planb-erp/scripts/build-client.mjs',
  '  factory: (require) => {',
  '',
].join('\n')
const footer = [
  '',
  '    return __ERP_ENTRY',
  '  },',
  '})',
  '',
].join('\n')

const code = header + bundled + footer
if (!code.startsWith('window.__ModuleLoader__.load({')) {
  console.error('[erp] 生成结果没有以 window.__ModuleLoader__.load 开头，已中止')
  process.exit(1)
}
const required = ['planb-erp', 'sidebar.panellist', 'erp-root']
for (const marker of required) {
  if (!code.includes(marker)) {
    console.error('[erp] 生成结果缺少注册标记：' + marker)
    process.exit(1)
  }
}
fs.writeFileSync(outfile, code)
const size = fs.statSync(outfile).size
if (size > 2_500_000) {
  console.error('[erp] client/index.js 超过宿主 2.5 MB 上限：' + (size / 1024 / 1024).toFixed(2) + ' MB')
  process.exit(1)
}
console.log('[erp] client/index.js 已生成：' + path.relative(process.cwd(), outfile) + '（' + (size / 1024).toFixed(1) + ' KB）')

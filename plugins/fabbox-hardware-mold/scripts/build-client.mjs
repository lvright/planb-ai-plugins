#!/usr/bin/env node
/*
 * 构建五金模具方案预览的浏览器半部：client/client.jsx → client/index.js。
 *
 * UI 运行时由宿主 loader 在 factory(require) 中注入，3D 渲染库与插件源码打成一个
 * classic script；产物自注册 window.__ModuleLoader__.load({ id: 'fabbox-hardware-mold' })。
 * 构建后做语法、体积与关键标记自检，失败以非 0 退出码结束。
 */
import { build } from 'esbuild'
import { spawnSync } from 'node:child_process'
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const scriptDir = path.dirname(fileURLToPath(import.meta.url))
const pluginDir = path.dirname(scriptDir)
const entry = path.join(pluginDir, 'client', 'client.jsx')
const outfile = path.join(pluginDir, 'client', 'index.js')
const SIZE_LIMIT = 2 * 1024 * 1024

const result = await build({
  entryPoints: [entry],
  bundle: true,
  write: false,
  format: 'iife',
  globalName: '__HMOLD_ENTRY',
  target: ['es2022'],
  jsx: 'automatic',
  minify: true,
  legalComments: 'none',
  charset: 'utf8',
  external: ['react', 'react/jsx-runtime', 'react/jsx-dev-runtime'],
  logLevel: 'warning',
})

const bundled = result.outputFiles[0].text
const header = [
  '// fabbox-hardware-mold —— 浏览器半部（由 client/client.jsx 构建，请勿直接编辑）。',
  '// 构建：node plugins/fabbox/fabbox-hardware-mold/scripts/build-client.mjs',
  '// 宿主协议：window.__ModuleLoader__.load({ id, factory(require) { return { apply } } });',
  'window.__ModuleLoader__.load({',
  "  id: 'fabbox-hardware-mold',",
  '  factory: (require) => {',
  '',
].join('\n')
const footer = [
  '',
  '    return __HMOLD_ENTRY',
  '  },',
  '})',
  '',
].join('\n')

fs.writeFileSync(outfile, header + bundled + footer)
const size = fs.statSync(outfile).size
if (size > SIZE_LIMIT) {
  console.error('[hmold] client/index.js 超过宿主 2 MB 上限：' + (size / 1024 / 1024).toFixed(2) + ' MB')
  process.exit(1)
}

const syntax = spawnSync(process.execPath, ['--check', outfile], { encoding: 'utf8' })
if (syntax.status !== 0) {
  console.error('[hmold] 构建产物语法检查失败：\n' + String(syntax.stderr || ''))
  process.exit(1)
}

const text = fs.readFileSync(outfile, 'utf8')
const markers = [
  { label: 'ModuleLoader 自注册', value: '__ModuleLoader__.load' },
  { label: '插件 id', value: "id: 'fabbox-hardware-mold'" },
  { label: '预览 provider id', value: 'hardware-mold-preview' },
  { label: '预览 kind', value: 'hmold' },
  { label: '样式根类', value: 'fhmold-root' },
  { label: '样式 id', value: 'fabbox-hardware-mold-style' },
]
const missing = markers.filter((marker) => !text.includes(marker.value))
if (missing.length > 0) {
  console.error('[hmold] 构建产物缺少关键标记：' + missing.map((marker) => marker.label).join('、'))
  process.exit(1)
}

console.log('[hmold] client/index.js 已生成：' + path.relative(process.cwd(), outfile) + '（' + (size / 1024).toFixed(1) + ' KB，语法通过）')

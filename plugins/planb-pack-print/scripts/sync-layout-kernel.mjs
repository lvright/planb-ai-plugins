#!/usr/bin/env node
/**
 * 从 planb-cadquery 同步共享 JS 排版内核到本插件
 *
 * 插件按独立包分发，运行时不能保证同仓库路径；这里以 planb-cadquery 的
 * host/drawing/layout-js/index.js 为唯一来源，同步出 host/layout-kernel.js。
 */
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const here = path.dirname(fileURLToPath(import.meta.url))
const source = path.resolve(here, '../../planb-cadquery/host/drawing/layout-js/index.js')
const target = path.resolve(here, '../host/layout-kernel.js')
if (!fs.existsSync(source)) {
  console.error('缺少共享排版内核源文件：' + source)
  process.exit(1)
}
const header = '// 由 scripts/sync-layout-kernel.mjs 从 planb-cadquery 同步，请勿手改\n'
fs.writeFileSync(target, header + fs.readFileSync(source, 'utf8'))
console.log('同步共享排版内核：' + path.relative(path.resolve(here, '..'), target) + ' ← ' + path.relative(path.resolve(here, '../..'), source))

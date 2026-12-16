#!/usr/bin/env node
/**
 * 从 planb-cadquery 同步共享 JS 排版内核到本插件
 *
 * 插件独立分发时不保证仓库相对路径；把 host/layout-kernel.js 作为构建产物提交，
 * 修改共享内核后运行本脚本刷新，避免各插件各写一份容器与模板。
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

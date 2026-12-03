#!/usr/bin/env node
/* 把 @office-kit/pptx 与版式层打成一个 CJS 文件。
 *
 * 运行时插件不能依赖 node_modules（宿主同步只拷贝插件目录），所以引擎必须先
 * 构建期 bundle 进来；生成物 host/pptx/pptx.bundle.cjs 入库，运行时零依赖解析。
 */
import fs from 'node:fs'
import path from 'node:path'
import { createRequire } from 'node:module'
import { fileURLToPath } from 'node:url'

const here = path.dirname(fileURLToPath(import.meta.url))
const pluginRoot = path.resolve(here, '..')
const repoRoot = path.resolve(pluginRoot, '..', '..', '..')
const require = createRequire(path.join(repoRoot, 'package.json'))
const esbuild = require('esbuild')

const entry = path.join(pluginRoot, 'host/pptx/render.js')
const outfile = path.join(pluginRoot, 'host/pptx/pptx.bundle.cjs')

await esbuild.build({
  entryPoints: [entry],
  bundle: true,
  platform: 'node',
  format: 'cjs',
  target: 'node22',
  outfile,
  logLevel: 'info',
  legalComments: 'inline',
  banner: {
    js: '/*! Bundled by fabbox-office · includes @office-kit/pptx (MIT) and fflate (MIT). See THIRD_PARTY_NOTICES.md. */',
  },
})

const size = fs.statSync(outfile).size
console.log('built ' + path.relative(repoRoot, outfile) + ' (' + Math.round(size / 1024) + ' KB)')

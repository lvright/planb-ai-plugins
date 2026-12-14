#!/usr/bin/env node
/**
 * 同步内置的官方 eprj3 构建器：从 easyeda/easyeda-eprj3-skill 取固定提交，复制 scripts/ 与 templates/。
 *
 * 用法：
 *   node plugins/planb/planb-pcb/scripts/sync-eprj3-vendor.mjs --from <本地仓库>
 *   node plugins/planb/planb-pcb/scripts/sync-eprj3-vendor.mjs [--ref <提交>]
 *
 * 默认按 host/eprj3/vendor/UPSTREAM.json 里记录的提交拉取；同步后必须重跑 pnpm run verify:pcb。
 */
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { execFileSync } from 'node:child_process'
import { fileURLToPath } from 'node:url'

const here = path.dirname(fileURLToPath(import.meta.url))
const pluginRoot = path.resolve(here, '..')
const vendorDir = path.join(pluginRoot, 'host', 'eprj3', 'vendor')
const upstreamFile = path.join(vendorDir, 'UPSTREAM.json')
const REPOSITORY = 'https://github.com/easyeda/easyeda-eprj3-skill'

function parseArgs(argv) {
  const options = { from: '', ref: '' }
  for (let index = 0; index < argv.length; index += 1) {
    const arg = argv[index]
    if (arg === '--from') options.from = argv[++index] || ''
    else if (arg === '--ref') options.ref = argv[++index] || ''
    else if (arg === '--help' || arg === '-h') {
      console.log('用法：sync-eprj3-vendor.mjs [--from <本地仓库>] [--ref <提交>]')
      process.exit(0)
    }
  }
  return options
}

function readUpstream() {
  try {
    return JSON.parse(fs.readFileSync(upstreamFile, 'utf8'))
  } catch {
    return { name: 'easyeda-eprj3-skill', version: '', repository: REPOSITORY, commit: '' }
  }
}

function copyDir(source, target) {
  fs.mkdirSync(target, { recursive: true })
  for (const entry of fs.readdirSync(source, { withFileTypes: true })) {
    const from = path.join(source, entry.name)
    const to = path.join(target, entry.name)
    if (entry.isDirectory()) {
      if (entry.name === '.git' || entry.name === 'node_modules') continue
      copyDir(from, to)
    } else {
      fs.copyFileSync(from, to)
    }
  }
}

function main() {
  const options = parseArgs(process.argv.slice(2))
  const upstream = readUpstream()
  let source = options.from ? path.resolve(options.from) : ''
  let commit = options.ref || upstream.commit
  let cleanup = null
  if (!source) {
    if (!commit) throw new Error('没有指定来源：传 --from 本地仓库，或在 UPSTREAM.json 里记录提交后用 --ref 指定。')
    const temp = fs.mkdtempSync(path.join(os.tmpdir(), 'planb-eprj3-sync-'))
    execFileSync('git', ['clone', '--quiet', REPOSITORY, temp], { stdio: 'inherit' })
    execFileSync('git', ['-C', temp, 'checkout', '--quiet', commit], { stdio: 'inherit' })
    source = temp
    cleanup = temp
  }
  const packageFile = path.join(source, 'package.json')
  const pkg = fs.existsSync(packageFile) ? JSON.parse(fs.readFileSync(packageFile, 'utf8')) : {}
  if (!fs.existsSync(path.join(source, 'scripts', 'build.js'))) throw new Error('来源目录不像 eprj3 skill：缺少 scripts/build.js')
  if (!commit) commit = execFileSync('git', ['-C', source, 'rev-parse', 'HEAD'], { encoding: 'utf8' }).trim()

  fs.mkdirSync(vendorDir, { recursive: true })
  for (const dir of ['scripts', 'templates']) {
    fs.rmSync(path.join(vendorDir, dir), { recursive: true, force: true })
    copyDir(path.join(source, dir), path.join(vendorDir, dir))
  }
  fs.copyFileSync(path.join(source, 'LICENSE'), path.join(vendorDir, 'LICENSE'))
  if (fs.existsSync(path.join(source, 'README.md'))) fs.copyFileSync(path.join(source, 'README.md'), path.join(vendorDir, 'README.upstream.md'))
  fs.writeFileSync(path.join(vendorDir, 'scripts', 'package.json'), JSON.stringify({ name: 'easyeda-eprj3-skill-vendor', private: true, type: 'commonjs' }, null, 2) + '\n', 'utf8')
  fs.writeFileSync(upstreamFile, JSON.stringify({
    name: pkg.name || 'easyeda-eprj3-skill',
    version: pkg.version || '',
    repository: REPOSITORY,
    commit,
    vendoredAt: new Date().toISOString(),
  }, null, 2) + '\n', 'utf8')
  if (cleanup) fs.rmSync(cleanup, { recursive: true, force: true })
  console.log('已同步 eprj3 构建器：' + (pkg.version || '') + ' @ ' + commit.slice(0, 12))
  console.log('下一步：pnpm run verify:pcb（会重新跑 eprj3 读写回环与官方格式校验）')
}

main()

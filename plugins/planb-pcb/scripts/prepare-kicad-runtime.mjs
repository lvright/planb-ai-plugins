import fs from 'node:fs'
import path from 'node:path'
import process from 'node:process'
import { createHash } from 'node:crypto'
import { fileURLToPath } from 'node:url'

const pluginRoot = path.dirname(path.dirname(fileURLToPath(import.meta.url)))
const outputRoot = path.join(pluginRoot, 'native', 'kicad')

function usage() {
  console.error('用法：node scripts/prepare-kicad-runtime.mjs --source <便携运行时目录> --platform <平台-架构> --version <KiCad版本> [--output <目录>]')
  process.exitCode = 2
}

function argsOf(argv) {
  const args = {}
  for (let index = 0; index < argv.length; index += 1) {
    const item = argv[index]
    if (!item.startsWith('--')) continue
    const key = item.slice(2)
    const value = argv[index + 1]
    if (!value || value.startsWith('--')) return usage()
    args[key] = value
    index += 1
  }
  return args
}

function isDirectory(target) {
  try { return fs.statSync(target).isDirectory() } catch { return false }
}

function isFile(target) {
  try { return fs.statSync(target).isFile() } catch { return false }
}

function entryFor(root, platform) {
  const candidates = platform.startsWith('darwin-')
    ? ['kicad-cli', 'bin/kicad-cli', 'KiCad.app/Contents/MacOS/kicad-cli', 'Contents/MacOS/kicad-cli']
    : platform.startsWith('win32-')
      ? ['kicad-cli.exe', 'bin/kicad-cli.exe']
      : ['kicad-cli', 'bin/kicad-cli', 'usr/bin/kicad-cli']
  return candidates.find((relative) => isFile(path.join(root, relative))) || ''
}

function copyTree(source, target) {
  fs.mkdirSync(path.dirname(target), { recursive: true })
  fs.cpSync(source, target, { recursive: true, force: true, dereference: true, verbatimSymlinks: false })
}

function hash(file) {
  return createHash('sha256').update(fs.readFileSync(file)).digest('hex')
}

const args = argsOf(process.argv.slice(2))
if (!args.source || !args.platform || !args.version) usage()
const source = path.resolve(args.source)
if (!isDirectory(source)) throw new Error('source 不是便携运行时目录：' + source)
const entry = entryFor(source, args.platform)
if (!entry) throw new Error('便携运行时中未找到 kicad-cli，请提供完整的 KiCad 运行时目录。')
const target = path.resolve(args.output || path.join(outputRoot, args.platform))
if (target === source || target.startsWith(source + path.sep)) throw new Error('output 不能位于 source 目录内。')
fs.rmSync(target, { recursive: true, force: true })
fs.mkdirSync(target, { recursive: true })
for (const name of fs.readdirSync(source)) copyTree(path.join(source, name), path.join(target, name))
const targetEntry = path.join(target, entry)
if (!isFile(targetEntry)) throw new Error('复制后未找到 kicad-cli：' + targetEntry)
if (!args.platform.includes('-')) throw new Error('platform 必须使用 平台-架构 格式。')
const separator = args.platform.lastIndexOf('-')
const manifest = {
  schema: 'planb-pcb/kicad-runtime@1',
  version: String(args.version),
  platform: args.platform.slice(0, separator),
  arch: args.platform.slice(separator + 1),
  entry: entry.split(path.sep).join('/'),
  sha256: hash(targetEntry),
  source: 'https://github.com/KiCad/kicad-source-mirror/releases',
}
fs.writeFileSync(path.join(target, 'runtime.json'), JSON.stringify(manifest, null, 2) + '\n')
console.log('KiCad 便携运行时已准备：' + target)
console.log('kicad-cli SHA-256：' + manifest.sha256)

import fs from 'node:fs'
import fsp from 'node:fs/promises'
import os from 'node:os'
import path from 'node:path'
import { createHash } from 'node:crypto'
import { execFile } from 'node:child_process'
import { promisify } from 'node:util'
import { platformRuntimeKey, resolveKicadCli } from './kicad-runtime.js'

const execute = promisify(execFile)
const KICAD_VERSION = '10.0.9'
const PLANB_HOME = process.env.PLANB_HOME || path.join(os.homedir(), '.planb-dsh')
const DOWNLOAD_ROOT = path.join(PLANB_HOME, 'cache', 'kicad-downloads')
const INSTALL_ROOT = path.join(PLANB_HOME, 'tools', 'kicad', KICAD_VERSION, platformRuntimeKey())
const ASSETS = {
  'darwin-arm64': {
    name: 'kicad-unified-universal-10.0.9.dmg',
    url: 'https://github.com/KiCad/kicad-source-mirror/releases/download/10.0.9/kicad-unified-universal-10.0.9.dmg',
    sha256: '1d4ee0a26649559b257616255f1efbfbf4094ebd3fe493bb72cf7a5a6a8ec742',
    kind: 'dmg',
  },
  'darwin-x64': {
    name: 'kicad-unified-universal-10.0.9.dmg',
    url: 'https://github.com/KiCad/kicad-source-mirror/releases/download/10.0.9/kicad-unified-universal-10.0.9.dmg',
    sha256: '1d4ee0a26649559b257616255f1efbfbf4094ebd3fe493bb72cf7a5a6a8ec742',
    kind: 'dmg',
  },
  'win32-x64': {
    name: 'kicad-10.0.9-x86_64.exe',
    url: 'https://github.com/KiCad/kicad-source-mirror/releases/download/10.0.9/kicad-10.0.9-x86_64.exe',
    sha256: '57fbbddd41a2a5b9d12d7c650bb159033d508396088582be2e79ac9c1286130a',
    kind: 'nsis',
  },
  'win32-arm64': {
    name: 'kicad-10.0.9-arm64.exe',
    url: 'https://github.com/KiCad/kicad-source-mirror/releases/download/10.0.9/kicad-10.0.9-arm64.exe',
    sha256: 'ae0f835b605cb5c5da01bac1fd58d79e675e83139950232f50a47a15212d1d19',
    kind: 'nsis',
  },
  'linux-x64': {
    name: 'kicad-10.0.9-x86_64.AppImage.tar',
    url: 'https://github.com/KiCad/kicad-source-mirror/releases/download/10.0.9/kicad-10.0.9-x86_64.AppImage.tar',
    sha256: '3afa0791db860485b4baa4e914d4d0ae335771369d9cc7b234ad3957d0c5fa2b',
    kind: 'appimage',
  },
}

let state = { status: 'idle', available: false, source: null, version: null, message: '', receivedBytes: 0, totalBytes: 0 }
let pending = null

const snapshot = () => ({ ...state, platformKey: platformRuntimeKey(), cacheRoot: INSTALL_ROOT })
const update = (next) => { state = { ...state, ...next }; return snapshot() }
const exists = (file) => { try { return fs.statSync(file).isFile() } catch { return false } }
const directory = (dir) => { try { return fs.statSync(dir).isDirectory() } catch { return false } }

async function sha256(file) {
  const hash = createHash('sha256')
  await new Promise((resolve, reject) => {
    const stream = fs.createReadStream(file)
    stream.on('data', (chunk) => hash.update(chunk))
    stream.on('error', reject)
    stream.on('end', resolve)
  })
  return hash.digest('hex')
}

function installedCli() {
  const runtime = resolveKicadCli()
  if (!runtime) return null
  return runtime
}

async function downloadAsset(asset, target) {
  await fsp.mkdir(path.dirname(target), { recursive: true })
  const temporary = target + '.partial-' + process.pid
  // 官方安装包可能接近 1.5 GB。给连接设置上限，避免网络中断时把后台准备永久挂起。
  const controller = new AbortController()
  const timeout = setTimeout(() => controller.abort(), 30 * 60 * 1000)
  let response
  try {
    response = await fetch(asset.url, { redirect: 'follow', signal: controller.signal })
  } catch (error) {
    clearTimeout(timeout)
    if (error?.name === 'AbortError') throw new Error('KiCad 官方运行时下载超时，请检查网络后重试。')
    throw new Error('KiCad 官方运行时下载失败，请检查网络后重试。' + (error?.message ? ' ' + error.message : ''))
  }
  if (!response.ok || !response.body) {
    clearTimeout(timeout)
    throw new Error('KiCad 官方运行时下载失败（HTTP ' + response.status + '）。')
  }
  const total = Number(response.headers.get('content-length')) || 0
  update({ status: 'downloading', totalBytes: total, receivedBytes: 0, message: '正在下载 KiCad ' + KICAD_VERSION + ' 官方运行时。' })
  const output = fs.createWriteStream(temporary, { mode: 0o600 })
  let received = 0
  try {
    for await (const chunk of response.body) {
      received += chunk.length
      // 大型官方安装包通常超过 1 GB。等待 drain，避免把整个下载缓存进 Electron
      // 进程内存，同时确保校验发生在文件真正 flush 完成之后。
      if (!output.write(chunk)) await new Promise((resolve, reject) => {
        output.once('drain', resolve)
        output.once('error', reject)
      })
      update({ receivedBytes: received })
    }
    await new Promise((resolve, reject) => {
      output.once('finish', resolve)
      output.once('error', reject)
      output.end()
    })
  } catch (error) {
    clearTimeout(timeout)
    output.destroy()
    await fsp.rm(temporary, { force: true }).catch(() => {})
    throw error
  }
  clearTimeout(timeout)
  if (total && received !== total) throw new Error('KiCad 下载不完整，请重试。')
  const actual = await sha256(temporary)
  if (actual !== asset.sha256) {
    await fsp.rm(temporary, { force: true })
    throw new Error('KiCad 下载校验失败，官方文件哈希与清单不一致。')
  }
  await fsp.rename(temporary, target)
  return target
}

async function copyMacRuntime(assetFile, stage) {
  const mount = await execute('hdiutil', ['attach', '-nobrowse', '-readonly', '-plist', assetFile], { timeout: 120000 })
  const match = String(mount.stdout).match(/<key>mount-point<\/key>\s*<string>([^<]+)<\/string>/)
  if (!match) throw new Error('KiCad DMG 挂载点无法识别。')
  const mountPoint = match[1]
  try {
    const app = path.join(mountPoint, 'KiCad.app')
    if (!directory(app)) throw new Error('KiCad DMG 中没有 KiCad.app。')
    await execute('ditto', [app, path.join(stage, 'KiCad.app')], { timeout: 180000 })
    return path.join(stage, 'KiCad.app', 'Contents', 'MacOS', 'kicad-cli')
  } finally { await execute('hdiutil', ['detach', mountPoint], { timeout: 30000 }).catch(() => {}) }
}

async function installNsis(assetFile, stage) {
  await fsp.mkdir(stage, { recursive: true })
  await execute(assetFile, ['/S', '/D=' + stage], { timeout: 240000, windowsHide: true })
  const candidates = [path.join(stage, 'bin', 'kicad-cli.exe'), path.join(stage, 'kicad-cli.exe')]
  const cli = candidates.find(exists)
  if (!cli) throw new Error('KiCad 安装程序已运行，但没有找到 kicad-cli.exe。')
  return cli
}

async function installAppImage(assetFile, stage) {
  const unpack = path.join(stage, 'unpack')
  await fsp.mkdir(unpack, { recursive: true })
  await execute('tar', ['-xf', assetFile, '-C', unpack], { timeout: 180000 })
  const image = []
  const walk = async (dir) => {
    for (const entry of await fsp.readdir(dir, { withFileTypes: true })) {
      const file = path.join(dir, entry.name)
      if (entry.isDirectory()) await walk(file)
      else if (/\.AppImage$/i.test(entry.name)) image.push(file)
    }
  }
  await walk(unpack)
  if (!image.length) throw new Error('KiCad Linux 压缩包中没有 AppImage。')
  const appDir = path.join(stage, 'AppDir')
  await execute(image[0], ['--appimage-extract'], { cwd: stage, timeout: 240000 })
  const extracted = path.join(stage, 'squashfs-root')
  if (!directory(extracted)) throw new Error('KiCad AppImage 解包失败。')
  await fsp.rename(extracted, appDir)
  const candidates = [path.join(appDir, 'usr', 'bin', 'kicad-cli'), path.join(appDir, 'usr', 'local', 'bin', 'kicad-cli')]
  const cli = candidates.find(exists)
  if (!cli) throw new Error('KiCad Linux 运行时中没有 kicad-cli。')
  return cli
}

async function install(asset) {
  const stage = INSTALL_ROOT + '.partial-' + process.pid
  const assetFile = path.join(DOWNLOAD_ROOT, asset.name)
  await fsp.rm(stage, { recursive: true, force: true })
  await fsp.mkdir(stage, { recursive: true })
  try {
    if (!exists(assetFile) || await sha256(assetFile) !== asset.sha256) await downloadAsset(asset, assetFile)
    update({ status: 'installing', message: '正在准备 KiCad 命令行运行时。' })
    const cli = asset.kind === 'dmg' ? await copyMacRuntime(assetFile, stage) : asset.kind === 'nsis' ? await installNsis(assetFile, stage) : await installAppImage(assetFile, stage)
    if (!exists(cli)) throw new Error('KiCad 运行时入口不存在。')
    const relative = path.relative(stage, cli).split(path.sep).join('/')
    const manifest = { schema: 'planb-pcb/kicad-runtime@1', version: KICAD_VERSION, platform: process.platform, arch: process.arch, entry: relative, sha256: await sha256(cli), source: asset.url }
    await fsp.writeFile(path.join(stage, 'runtime.json'), JSON.stringify(manifest, null, 2) + '\n', 'utf8')
    await fsp.rm(INSTALL_ROOT, { recursive: true, force: true })
    await fsp.mkdir(path.dirname(INSTALL_ROOT), { recursive: true })
    await fsp.rename(stage, INSTALL_ROOT)
    update({ status: 'ready', available: true, source: 'cache', version: KICAD_VERSION, message: 'KiCad 命令行运行时已准备完成。' })
    return snapshot()
  } catch (error) {
    await fsp.rm(stage, { recursive: true, force: true }).catch(() => {})
    throw error
  }
}

export async function ensureKicadRuntime({ force = false } = {}) {
  const found = installedCli()
  if (found) {
    update({ status: 'ready', available: true, source: found.source || 'system', version: found.manifest?.version || null, message: 'KiCad 命令行工具可用。' })
    return snapshot()
  }
  if (process.env.PLANB_KICAD_AUTO_INSTALL === '0') return update({ status: 'unsupported', message: '自动准备 KiCad 已关闭。' })
  // 插件启用时会后台准备运行时，界面上的“准备”按钮可能同时触发请求。
  // 同一进程只允许一个下载/解包任务，避免两个任务交替替换安装目录。
  if (pending) return pending
  const asset = ASSETS[platformRuntimeKey()]
  if (!asset) return update({ status: 'unsupported', message: '当前平台没有可校验的 KiCad 官方运行时资产。' })
  pending = (async () => {
    try { return await install(asset) } catch (error) { return update({ status: 'failed', available: false, message: 'KiCad 自动准备失败。' + (error?.message || error) }) }
    finally { pending = null }
  })()
  return pending
}

export function kicadInstallInfo() { return snapshot() }

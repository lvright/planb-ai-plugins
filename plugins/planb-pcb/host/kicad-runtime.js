import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { createHash } from 'node:crypto'
import { fileURLToPath } from 'node:url'

const here = path.dirname(fileURLToPath(import.meta.url))
const pluginRoot = path.join(here, '..')
const runtimeRoot = path.join(pluginRoot, 'native', 'kicad')
const planbHome = process.env.PLANB_HOME || path.join(os.homedir(), '.planb-dsh')
const runtimeCaches = [path.join(planbHome, 'tools', 'kicad'), path.join(planbHome, 'cache', 'kicad')]
const remembered = new Map()

function platformKey() {
  return process.platform + '-' + process.arch
}

function isFile(file) {
  try { return fs.statSync(file).isFile() } catch { return false }
}

function isDirectory(dir) {
  try { return fs.statSync(dir).isDirectory() } catch { return false }
}

function readManifest(file) {
  try {
    const manifest = JSON.parse(fs.readFileSync(file, 'utf8'))
    if (!manifest || typeof manifest !== 'object' || Array.isArray(manifest)) return null
    if (manifest.schema !== 'planb-pcb/kicad-runtime@1' || typeof manifest.entry !== 'string') return null
    if (manifest.platform && manifest.platform !== process.platform) return null
    if (manifest.arch && manifest.arch !== process.arch) return null
    return manifest
  } catch {
    return null
  }
}

function manifestForRoot(root) {
  const manifestFile = path.basename(root).toLowerCase() === 'runtime.json' ? root : path.join(root, 'runtime.json')
  const manifest = readManifest(manifestFile)
  if (!manifest) return null
  const base = path.dirname(manifestFile)
  const entry = path.resolve(base, manifest.entry)
  if (!isDirectory(base) || !isFile(entry)) return null
  const relative = path.relative(base, entry)
  if (path.isAbsolute(relative) || relative.startsWith('..' + path.sep)) return null
  if (process.platform !== 'win32') {
    try { fs.accessSync(entry, fs.constants.X_OK) } catch { return null }
  }
  return { cli: entry, root: base, manifest }
}

function explicitRuntime() {
  const value = String(process.env.PLANB_KICAD_RUNTIME || '').trim()
  if (!value) return null
  const resolved = path.resolve(value)
  const result = manifestForRoot(resolved)
  if (result) return result
  const candidates = [
    path.join(resolved, 'bin', process.platform === 'win32' ? 'kicad-cli.exe' : 'kicad-cli'),
    path.join(resolved, 'Contents', 'MacOS', 'kicad-cli'),
    path.join(resolved, 'usr', 'bin', 'kicad-cli'),
    path.join(resolved, process.platform === 'win32' ? 'kicad-cli.exe' : 'kicad-cli'),
  ]
  const cli = candidates.find((file) => isFile(file))
  if (!cli) throw new Error('PLANB_KICAD_RUNTIME 未指向可用的 KiCad 便携运行时目录。请提供含 runtime.json 的目录。')
  return { cli, root: resolved, manifest: { version: 'unknown', source: 'explicit' } }
}

function bundledRuntime() {
  return manifestForRoot(path.join(runtimeRoot, platformKey()))
}

function cachedRuntime() {
  for (const runtimeCache of runtimeCaches) {
    if (!isDirectory(runtimeCache)) continue
    let versions = []
    try { versions = fs.readdirSync(runtimeCache, { withFileTypes: true }).filter((entry) => entry.isDirectory()).map((entry) => entry.name).sort().reverse() } catch { continue }
    for (const version of versions) {
      const result = manifestForRoot(path.join(runtimeCache, version, platformKey()))
      if (result) return result
    }
  }
  return null
}

function addUnique(values, value) {
  if (value && !values.includes(value)) values.push(value)
}

function runtimeResource(root, names) {
  const candidates = [
    path.join(root, 'share', 'kicad'),
    path.join(root, 'usr', 'share', 'kicad'),
    path.join(root, 'Contents', 'SharedSupport'),
    path.join(root, 'Contents', 'Resources'),
    path.join(root, 'resources'),
  ]
  return candidates.find((candidate) => isDirectory(candidate) && names.some((name) => isDirectory(path.join(candidate, name)))) || ''
}

function runtimeEnv(runtime, base) {
  const env = { ...base }
  if (!runtime?.root) return env
  const root = runtime.root
  const executableDir = path.dirname(runtime.cli)
  const resourceRoots = [
    root,
    path.join(executableDir, '..'),
    path.join(executableDir, '..', '..'),
    path.join(executableDir, '..', '..', '..'),
  ]
  const bin = path.join(root, 'bin')
  const libraryDirs = resourceRoots.flatMap((candidate) => [path.join(candidate, 'lib'), path.join(candidate, 'usr', 'lib')]).filter(isDirectory)
  const frameworksDirs = resourceRoots.map((candidate) => path.join(candidate, 'Frameworks')).filter(isDirectory)
  const pathParts = String(env.PATH || '').split(path.delimiter).filter(Boolean)
  addUnique(pathParts, bin)
  addUnique(pathParts, executableDir)
  env.PATH = pathParts.join(path.delimiter)
  if (libraryDirs.length > 0) {
    const key = process.platform === 'darwin' ? 'DYLD_LIBRARY_PATH' : process.platform === 'linux' ? 'LD_LIBRARY_PATH' : ''
    if (key) env[key] = [...libraryDirs, env[key]].filter(Boolean).join(path.delimiter)
  }
  if (process.platform === 'darwin' && frameworksDirs.length > 0) env.DYLD_FRAMEWORK_PATH = [...frameworksDirs, env.DYLD_FRAMEWORK_PATH].filter(Boolean).join(path.delimiter)
  const major = String(runtime.manifest?.version || '').match(/^(\d+)/)?.[1]
  const resource = resourceRoots.map((candidate) => runtimeResource(candidate, ['symbols', 'footprints', '3dmodels', 'templates'])).find(Boolean) || ''
  if (resource && major) {
    const vars = {
      ['KICAD' + major + '_SYMBOL_DIR']: 'symbols',
      ['KICAD' + major + '_FOOTPRINT_DIR']: 'footprints',
      ['KICAD' + major + '_3DMODEL_DIR']: '3dmodels',
      ['KICAD' + major + '_TEMPLATE_DIR']: 'templates',
    }
    for (const [key, name] of Object.entries(vars)) {
      const dir = path.join(resource, name)
      if (isDirectory(dir)) env[key] = dir
    }
  }
  return env
}

function systemRuntime() {
  const names = process.platform === 'win32' ? ['kicad-cli.exe', 'kicad-cli-nightly.exe'] : ['kicad-cli', 'kicad-cli-nightly']
  const dirs = String(process.env.PATH || '').split(path.delimiter).filter(Boolean)
  if (process.platform === 'darwin') dirs.push('/Applications/KiCad/KiCad.app/Contents/MacOS', '/Applications/KiCad.app/Contents/MacOS')
  if (process.platform === 'win32') dirs.push(path.join(process.env.ProgramFiles || 'C:\\Program Files', 'KiCad', '10.0', 'bin'), path.join(process.env.ProgramFiles || 'C:\\Program Files', 'KiCad', '9.0', 'bin'))
  if (process.platform === 'linux') dirs.push('/usr/bin', '/usr/local/bin')
  for (const dir of dirs) {
    for (const name of names) {
      const cli = path.join(dir, name)
      if (!isFile(cli)) continue
      try { if (process.platform !== 'win32') fs.accessSync(cli, fs.constants.X_OK) } catch { continue }
      let version = 'unknown'
      if (process.platform === 'darwin') {
        const plist = path.join(path.dirname(path.dirname(cli)), 'Info.plist')
        try { version = String(fs.readFileSync(plist, 'utf8').match(/<key>CFBundleShortVersionString<\/key>\s*<string>([^<]+)/)?.[1] || 'unknown') } catch {}
      }
      return { cli, root: path.dirname(cli), manifest: { version, source: 'system' }, source: 'system' }
    }
  }
  return null
}

function resolveKicadRuntime(workspace = '') {
  const explicit = explicitRuntime()
  if (explicit) return { ...explicit, source: 'explicit' }
  const bundled = bundledRuntime()
  if (bundled) return { ...bundled, source: 'bundled' }
  const cached = cachedRuntime()
  if (cached) return { ...cached, source: 'cache' }
  return systemRuntime()
}

export function resolveKicadCli(workspace = '') {
  const runtime = resolveKicadRuntime(workspace)
  if (runtime) {
    remembered.set(path.resolve(runtime.cli), runtime)
    return runtime
  }
  return null
}

export function rememberKicadCli(cli, runtime) {
  if (cli && runtime) remembered.set(path.resolve(cli), runtime)
}

export function environmentForKicadCli(cli, base) {
  const runtime = remembered.get(path.resolve(cli))
  return runtimeEnv(runtime, base)
}

export async function validateKicadCli(cli) {
  const runtime = remembered.get(path.resolve(cli))
  const expected = String(runtime?.manifest?.sha256 || '').trim().toLowerCase()
  if (!expected) return
  if (!/^[a-f0-9]{64}$/.test(expected)) throw new Error('KiCad 便携运行时的 SHA-256 清单无效，请重新准备运行时。')
  const hash = createHash('sha256')
  await new Promise((resolve, reject) => {
    const stream = fs.createReadStream(cli)
    stream.on('data', (chunk) => hash.update(chunk))
    stream.on('error', reject)
    stream.on('end', resolve)
  })
  if (hash.digest('hex') !== expected) throw new Error('KiCad 便携运行时校验失败，kicad-cli 文件可能已损坏或被替换。')
}

export function platformRuntimeKey() {
  return platformKey()
}

export function runtimePaths() {
  return { bundled: path.join(runtimeRoot, platformKey()), caches: runtimeCaches.map((root) => path.join(root, '<version>', platformKey())) }
}

export function kicadRuntimeInfo(workspace = '') {
  const runtime = resolveKicadRuntime(workspace)
  return {
    platform: process.platform,
    arch: process.arch,
    platformKey: platformKey(),
    available: Boolean(runtime),
    source: runtime?.source || null,
    version: runtime?.manifest?.version || null,
    cli: runtime?.cli || null,
    paths: runtimePaths(),
  }
}

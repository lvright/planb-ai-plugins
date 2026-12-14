#!/usr/bin/env node
/**
 * planb-injection-mold L3-A 加工级 .mold 的 Electron 截图脚本（可选验收附件）。
 *
 * 读取真实加工级方案 .mold，复用客户端预览组件与 build/mold-ui-harness 的设计令牌，
 * 在 /tmp 临时目录用 esbuild 打一个最小预览页，再驱动 Electron 截取概览、3D 分解与
 * 透明、2D 加工图、制造（加工摘要/耗时/干涉检查/机构校核卡）、BOM/工艺/报价/风险、
 * 深色主题（含 BOM/报价）与 820 px 窄屏；所有产物强制写 /tmp，不写仓库。
 *
 * 默认只接受 detail=machining 的真实 L3 方案；--allow-schematic 允许真实示意级方案，
 * 用于截取「制造」空状态与真实报价估算区间（制造数据为空时面板显示空状态）。
 *
 * 默认窗口 1440×960；制造页截图同时把 data-* 统计写入 shots.json，便于核对
 * expected/unexpected/checkedPairs 是否来自真实 .mold 而不是占位数据。
 *
 * 缺少 Electron / esbuild / 预览样式时退出码 2（跳过截图，不影响 L3 主验收），
 * 截图流程本身失败时退出码 1。
 */
import fs from 'node:fs'
import path from 'node:path'
import { spawnSync } from 'node:child_process'
import { createRequire } from 'node:module'
import { fileURLToPath } from 'node:url'

const here = path.dirname(fileURLToPath(import.meta.url))
const repoRoot = path.resolve(here, '../../../../..')
const pluginRoot = path.resolve(here, '../..')
const require = createRequire(import.meta.url)
const defaultScene = path.join('/tmp', 'planb-injection-mold-verify-l3', 'workspace', 'mold', 'verify-l3', 'verify-l3.mold')
const defaultOut = path.join('/tmp', 'planb-injection-mold-ui-shots-l3')

function parseArgs(argv) {
  const options = {
    scene: defaultScene,
    out: defaultOut,
    harness: path.join(repoRoot, 'build', 'mold-ui-harness'),
    width: 1440,
    height: 960,
    narrowWidth: 820,
    allowAnyDetail: false,
    keep: false,
  }
  for (let index = 0; index < argv.length; index += 1) {
    const token = argv[index]
    const next = argv[index + 1]
    if (token === '--scene' && next) {
      options.scene = path.resolve(next)
      index += 1
    } else if (token === '--out' && next) {
      options.out = path.resolve(next)
      index += 1
    } else if (token === '--harness' && next) {
      options.harness = path.resolve(next)
      index += 1
    } else if (token === '--width' && next) {
      options.width = Math.max(960, Number(next) || 1440)
      index += 1
    } else if (token === '--height' && next) {
      options.height = Math.max(640, Number(next) || 960)
      index += 1
    } else if (token === '--narrow-width' && next) {
      options.narrowWidth = Math.max(640, Math.min(900, Number(next) || 820))
      index += 1
    } else if (token === '--allow-schematic') {
      options.allowAnyDetail = true
    } else if (token === '--keep') {
      options.keep = true
    }
  }
  return options
}

function fail(code, message) {
  console.error('[shots-l3] ' + message)
  process.exit(code)
}

function findElectron() {
  try {
    const binary = require('electron')
    if (typeof binary === 'string' && fs.existsSync(binary)) return binary
  } catch {
    /* 未安装 Electron 时按跳过处理 */
  }
  return ''
}

function findEsbuild() {
  const candidates = [
    path.join(repoRoot, 'node_modules', '.bin', 'esbuild'),
    path.join(repoRoot, 'node_modules', 'esbuild', 'bin', 'esbuild'),
  ]
  for (const candidate of candidates) {
    if (fs.existsSync(candidate)) return candidate
  }
  return ''
}

/** 优先用 Lead 临时 harness 的设计令牌；被清理时用一组核心 token 兜底，保证截图仍可读 */
function writeTokens(file) {
  const harnessTokens = path.join(optionsHarnessTokens(), 'tokens.css')
  if (fs.existsSync(harnessTokens)) {
    fs.copyFileSync(harnessTokens, file)
    return 'harness'
  }
  const fallback = [
    ':root, .pb-theme-light {',
    '  color-scheme: light;',
    '  --bg: #f4f6fa; --surface: #ffffff; --surface-muted: #f8fafc; --sidebar: #fbfcfe;',
    '  --hover: #eef2f8; --active: #e4eaf4;',
    '  --ink: #0b1526; --ink-2: #3f4d63; --ink-3: #69788e; --ink-4: #98a6b8;',
    '  --line: #e4e9f1; --line-strong: #d2dae6;',
    '  --accent: #1f74e0; --accent-strong: #145fb8; --accent-soft: #e8f1fe; --accent-ink: #ffffff;',
    '  --amber: #c2410c; --amber-soft: #fff1e8; --danger: #c93b2f; --success: #1f7a55;',
    '  --file-doc: #1f74e0; --file-drawing: #0f879e; --file-image: #7a5af8; --file-sheet: #1f7a55; --file-code: #c2410c;',
    '  --shadow-sm: 0 1px 2px rgba(11, 21, 38, 0.05); --shadow-md: 0 12px 32px -16px rgba(11, 21, 38, 0.22);',
    '  --r-xs: 5px; --r-sm: 7px; --r-md: 9px; --r-lg: 12px; --r-xl: 16px; --r-2xl: 22px;',
    "  --font-sans: -apple-system, BlinkMacSystemFont, 'Segoe UI', 'PingFang SC', 'Hiragino Sans GB', 'Microsoft YaHei', Helvetica, Arial, sans-serif;",
    "  --font-mono: 'SF Mono', Menlo, Consolas, 'PingFang SC', monospace;",
    '}',
    '.dark, .pb-theme-dark {',
    '  color-scheme: dark;',
    '  --bg: #0a101b; --surface: #101a2a; --surface-muted: #0d1522; --sidebar: #0b111a;',
    '  --hover: #172337; --active: #1d2c44;',
    '  --ink: #edf3fb; --ink-2: #aebdd2; --ink-3: #7f90a8; --ink-4: #5b6b82;',
    '  --line: #1c2940; --line-strong: #2a3b57;',
    '  --accent: #7cb8ff; --accent-strong: #a9d0ff; --accent-soft: #132743; --accent-ink: #061120;',
    '  --amber: #ffa15c; --amber-soft: #2e1d10; --danger: #f08a7d; --success: #7ed3a3;',
    '}',
  ].join('\n')
  fs.writeFileSync(file, fallback + '\n', 'utf8')
  return 'fallback'
}

let harnessDir = ''
const optionsHarnessTokens = () => harnessDir

/** 生成最小预览页入口：真实客户端组件 + 目标 .mold，不需要宿主运行时 */
function writeEntry(file, sceneFile) {
  const previewModule = path.join(pluginRoot, 'client', 'preview.jsx')
  const styleModule = path.join(pluginRoot, 'client', 'styles.js')
  const lines = [
    "import React from 'react'",
    "import { createRoot } from 'react-dom/client'",
    'import { MoldPreview } from ' + JSON.stringify(previewModule),
    'import { STYLE } from ' + JSON.stringify(styleModule),
    "import scene from './scene.json'",
    '',
    'const style = document.createElement(' + JSON.stringify('style') + ')',
    'style.textContent = STYLE',
    'document.head.appendChild(style)',
    '',
    'const doc = {',
    '  content: JSON.stringify(scene),',
    '  name: ' + JSON.stringify(path.basename(sceneFile)) + ',',
    '  path: ' + JSON.stringify(sceneFile) + ',',
    "  kind: 'mold',",
    '}',
    '',
    'function App() {',
    "  return React.createElement('div', { style: { height: '100vh', display: 'flex', flexDirection: 'column', background: 'var(--bg)', color: 'var(--ink)' } }, React.createElement(MoldPreview, { document: doc, context: {} }))",
    '}',
    '',
    "createRoot(document.getElementById('root')).render(React.createElement(App))",
    'window.__MOLD_READY__ = true',
    "window.__selectTab = (label) => {",
    "  const button = Array.from(document.querySelectorAll('.fmold-tab')).find((item) => String(item.textContent || '').includes(label))",
    '  if (button) {',
    '    button.click()',
    '    return true',
    '  }',
    '  return false',
    '}',
    'window.__explode = (value) => {',
    '  const range = document.querySelector("input[type=range]")',
    '  if (!range) return false',
    '  const setter = Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, "value").set',
    '  setter.call(range, String(value))',
    '  range.dispatchEvent(new Event("input", { bubbles: true }))',
    '  range.dispatchEvent(new Event("change", { bubbles: true }))',
    '  return true',
    '}',
    'window.__toggleTransparent = () => {',
    '  const button = Array.from(document.querySelectorAll("button")).find((item) => item.textContent.trim() === "透明")',
    '  if (button) {',
    '    button.click()',
    '    return true',
    '  }',
    '  return false',
    '}',
    'window.__scrollTo = (selector) => {',
    '  const element = document.querySelector(selector)',
    '  if (!element) return false',
    '  element.scrollIntoView({ block: "start" })',
    '  return true',
    '}',
    'window.__scrollTop = () => {',
    '  const panel = document.querySelector(".fmold-panel")',
    '  if (!panel) return false',
    '  panel.scrollTop = 0',
    '  return true',
    '}',
  ]
  fs.writeFileSync(file, lines.join('\n') + '\n', 'utf8')
}

const MAIN_SOURCE = [
  "const { app, BrowserWindow } = require('electron')",
  "const fs = require('node:fs')",
  "const path = require('node:path')",
  '',
  'const OUT = process.env.MOLD_SHOT_OUT || __dirname',
  'const APP_DIR = process.env.MOLD_APP_DIR || __dirname',
  'const WIDTH = Number(process.env.MOLD_SHOT_WIDTH) || 1440',
  'const HEIGHT = Number(process.env.MOLD_SHOT_HEIGHT) || 960',
  'const NARROW_WIDTH = Number(process.env.MOLD_SHOT_NARROW_WIDTH) || 820',
  "app.commandLine.appendSwitch('no-sandbox')",
  "app.commandLine.appendSwitch('disable-setuid-sandbox')",
  "app.commandLine.appendSwitch('disable-dev-shm-usage')",
  '',
  'const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms))',
  '',
  'async function main() {',
  '  fs.mkdirSync(OUT, { recursive: true })',
  '  const win = new BrowserWindow({',
  '    width: WIDTH,',
  '    height: HEIGHT,',
  '    show: false,',
  "    backgroundColor: '#f4f6fa',",
  '    webPreferences: { contextIsolation: true, nodeIntegration: false },',
  '  })',
  "  await win.loadFile(path.join(APP_DIR, 'index.html'))",
  '  const run = (script) => win.webContents.executeJavaScript(script, true)',
  '  let ready = false',
  '  for (let attempt = 0; attempt < 80; attempt += 1) {',
  '    try {',
  '      ready = await run(' + JSON.stringify('Boolean(window.__MOLD_READY__)') + ')',
  '    } catch (error) {',
  '      ready = false',
  '    }',
  '    if (ready) break',
  '    await sleep(250)',
  '  }',
  "  if (!ready) throw new Error('客户端预览未就绪（window.__MOLD_READY__ 未置位）')",
  '  await sleep(2500)',
  '  const shots = []',
  '  const shot = async (name) => {',
  '    const image = await win.webContents.capturePage()',
  "    const file = path.join(OUT, name + '.png')",
  '    fs.writeFileSync(file, image.toPNG())',
  '    const size = fs.statSync(file).size',
  '    const dimensions = image.getSize()',
  '    shots.push({ name, file, size, width: dimensions.width, height: dimensions.height })',
  "    console.log('[shots-l3] ' + name + ' ' + dimensions.width + 'x' + dimensions.height + ' ' + size + ' B')",
  '  }',
  '  const infoText = await run(' + JSON.stringify('JSON.stringify({ canvas: document.querySelectorAll("canvas").length, tabs: Array.from(document.querySelectorAll(".fmold-tab")).map((item) => item.textContent.trim()), textLength: document.body.innerText.length })') + ')',
  "  console.log('[shots-l3] INFO ' + infoText)",
  '',
  "  await shot('overview')",
  '  await run(' + JSON.stringify('window.__selectTab("3D")') + ')',
  '  await sleep(1800)',
  '  const canvasInfo = await run(' + JSON.stringify('JSON.stringify({ canvas: document.querySelectorAll("canvas").length, width: (document.querySelector("canvas") || {}).width || 0, height: (document.querySelector("canvas") || {}).height || 0 })') + ')',
  "  console.log('[shots-l3] CANVAS ' + canvasInfo)",
  "  await shot('viewer-3d')",
  '  const exploded = await run(' + JSON.stringify('window.__explode(0.55)') + ')',
  '  const transparent = await run(' + JSON.stringify('window.__toggleTransparent()') + ')',
  '  await sleep(2200)',
  "  await shot('viewer-3d-exploded')",
  "  console.log('[shots-l3] exploded ' + exploded + ' transparent ' + transparent)",
  '  await run(' + JSON.stringify('window.__selectTab("2D 图纸")') + ')',
  '  await sleep(1800)',
  "  await shot('drawings-2d')",
  '  await run(' + JSON.stringify('window.__selectTab("制造")') + ')',
  '  await sleep(1400)',
  '  const mfgFacts = await run(' + JSON.stringify('JSON.stringify((function(){var p=document.querySelector(".fmold-mfg");if(!p)return null;var n=function(k){return p.getAttribute(k)};var m=document.querySelector("[data-mold-mechanism]");var mech=m?{found:true,sliderCount:Number(m.getAttribute("data-slider-count")||0),lifterCount:Number(m.getAttribute("data-lifter-count")||0),nozzleCount:Number(m.getAttribute("data-nozzle-count")||0),baffleCount:Number(m.getAttribute("data-baffle-count")||0),minClearance:m.getAttribute("data-min-clearance"),text:String(m.innerText||"").slice(0,220)}:null;return {found:true,empty:n("data-manufacturing")==="0",hasPairs:n("data-has-pairs")==="1",unexpected:Number(n("data-unexpected")||0),expected:Number(n("data-expected")||0),pairs:Number(n("data-pairs")||0),mechanism:mech,text:String(p.innerText||"").slice(0,240)}})())') + ')',
  "  console.log('[shots-l3] MFG ' + mfgFacts)",
  "  await shot('manufacturing')",
  '  const interferenceScrolled = await run(' + JSON.stringify('window.__scrollTo("[data-mold-interference]")') + ')',
  '  await sleep(600)',
  "  await shot('manufacturing-interference')",
  "  console.log('[shots-l3] interference scrolled ' + interferenceScrolled)",
  '  const mechanismScrolled = await run(' + JSON.stringify('window.__scrollTo("[data-mold-mechanism]")') + ')',
  '  await sleep(600)',
  "  await shot('manufacturing-mechanism')",
  "  console.log('[shots-l3] mechanism scrolled ' + mechanismScrolled)",
  '  const caeFacts = await run(' + JSON.stringify('JSON.stringify((function(){var el=document.querySelector("[data-cae]");if(!el)return null;var a=function(k){return el.getAttribute(k)};return {found:true,cae:a("data-cae"),status:a("data-cae-status"),calculixStatus:a("data-cae-calculix-status"),openfoamStatus:a("data-cae-openfoam-status"),maxDisp:a("data-cae-max-disp"),maxVon:a("data-cae-max-von"),nodes:a("data-cae-nodes"),elements:a("data-cae-elements"),meshMm:a("data-cae-mesh-mm"),runExecuted:a("data-cae-run-executed"),caseDir:a("data-cae-case"),text:String(el.innerText||"").slice(0,300)}})())') + ')',
  "  console.log('[shots-l3] CAE ' + caeFacts)",
  '  const caeScrolled = await run(' + JSON.stringify('window.__scrollTo("[data-cae]")') + ')',
  '  await sleep(700)',
  "  await shot('manufacturing-cae')",
  "  console.log('[shots-l3] cae scrolled ' + caeScrolled)",
  '  await run(' + JSON.stringify('window.__selectTab("BOM")') + ')',
  '  await sleep(1400)',
  "  await shot('bom')",
  '  await run(' + JSON.stringify('window.__selectTab("工艺")') + ')',
  '  await sleep(1400)',
  "  await shot('process')",
  '  await run(' + JSON.stringify('window.__selectTab("报价")') + ')',
  '  await sleep(1400)',
  "  await shot('quote')",
  '  await run(' + JSON.stringify('window.__selectTab("风险")') + ')',
  '  await sleep(1400)',
  "  await shot('risks')",
  '  const themeBefore = await run(' + JSON.stringify('getComputedStyle(document.body).backgroundColor') + ')',
  '  await run(' + JSON.stringify('document.documentElement.classList.add("dark")') + ')',
  '  await sleep(500)',
  '  const themeAfter = await run(' + JSON.stringify('getComputedStyle(document.body).backgroundColor') + ')',
  "  console.log('[shots-l3] theme ' + themeBefore + ' -> ' + themeAfter)",
  '  await run(' + JSON.stringify('window.__selectTab("概览")') + ')',
  '  await sleep(1500)',
  "  await shot('overview-dark')",
  '  await run(' + JSON.stringify('window.__selectTab("3D")') + ')',
  '  await sleep(1800)',
  "  await shot('viewer-3d-dark')",
  '  await run(' + JSON.stringify('window.__selectTab("制造")') + ')',
  '  await sleep(1500)',
  "  await shot('manufacturing-dark')",
  '  await run(' + JSON.stringify('window.__selectTab("BOM")') + ')',
  '  await sleep(900)',
  "  await shot('bom-dark')",
  '  await run(' + JSON.stringify('window.__selectTab("报价")') + ')',
  '  await sleep(900)',
  "  await shot('quote-dark')",
  '  await run(' + JSON.stringify('document.documentElement.classList.remove("dark")') + ')',
  '  await run(' + JSON.stringify('window.__selectTab("制造")') + ')',
  '  await sleep(900)',
  '  const narrowTab = await run(' + JSON.stringify('(function(){var el=document.querySelector(".fmold-tab.is-active");return el?String(el.textContent||""):""})()') + ')',
  "  console.log('[shots-l3] narrow tab ' + narrowTab)",
  '  win.setContentSize(NARROW_WIDTH, HEIGHT)',
  '  await sleep(1400)',
  '  await run(' + JSON.stringify('window.__scrollTop()') + ')',
  '  await sleep(400)',
  "  await shot('manufacturing-narrow')",
  '  const scrolled = await run(' + JSON.stringify('window.__scrollTo("[data-mold-interference]")') + ')',
  '  await sleep(700)',
  "  await shot('manufacturing-narrow-detail')",
  "  console.log('[shots-l3] narrow ' + NARROW_WIDTH + ' scrolled ' + scrolled)",
  "  fs.writeFileSync(path.join(OUT, 'shots.json'), JSON.stringify({ info: JSON.parse(infoText), canvas: JSON.parse(canvasInfo), manufacturing: mfgFacts ? JSON.parse(mfgFacts) : null, cae: caeFacts ? JSON.parse(caeFacts) : null, themeBefore, themeAfter, narrowWidth: NARROW_WIDTH, narrowTab, scrolled, shots }, null, 2), 'utf8')",
  '  app.quit()',
  '}',
  '',
  'app.whenReady().then(main).catch((error) => {',
  "  console.error('[shots-l3] ' + (error && error.stack ? error.stack : error))",
  '  app.exit(1)',
  '})',
].join('\n')

const INDEX_HTML = [
  '<!doctype html>',
  '<html lang="zh-CN">',
  '  <head>',
  '    <meta charset="utf-8" />',
  '    <title>planb-injection-mold L3 加工级预览截图</title>',
  '    <link rel="stylesheet" href="./tokens.css" />',
  '    <style>',
  '      html, body, #root { height: 100%; margin: 0; }',
  '      body { background: var(--bg); color: var(--ink); font-family: var(--font-sans); }',
  '      * { box-sizing: border-box; }',
  '    </style>',
  '  </head>',
  '  <body>',
  '    <div id="root"></div>',
  '    <script src="./app.js"></script>',
  '  </body>',
  '</html>',
].join('\n')

const options = parseArgs(process.argv.slice(2))
harnessDir = options.harness

if (!fs.existsSync(options.scene)) {
  fail(2, '找不到加工级方案文件：' + options.scene + '\n先运行 node plugins/planb/planb-injection-mold/benchmark/verify/verify-injection-mold-l3.mjs 生成，或用 --scene 指定')
}
const scene = JSON.parse(fs.readFileSync(options.scene, 'utf8'))
if (scene.detail !== 'machining' && !options.allowAnyDetail) {
  fail(2, '方案不是加工级（detail=' + String(scene.detail || '空') + '）：截图脚本只接受 detail=machining 的真实 L3 方案；'
    + '若要截取真实示意级方案的制造空状态/报价区间，加 --allow-schematic')
}
const electron = findElectron()
if (!electron) fail(2, '未安装 Electron（node_modules/electron），跳过 L3 UI 截图')
const esbuild = findEsbuild()
if (!esbuild) fail(2, '未安装 esbuild（node_modules/.bin/esbuild），跳过 L3 UI 截图')

const workDir = path.join('/tmp', 'planb-injection-mold-ui-shots-l3-work')
const bundleDir = path.join(workDir, 'bundle')
const nodeModules = path.join(repoRoot, 'node_modules')
fs.rmSync(workDir, { recursive: true, force: true })
fs.mkdirSync(bundleDir, { recursive: true })
// 入口单独放子目录：esbuild 靠软链解析 react/three，Electron 主进程目录不能有
// node_modules，否则 require('electron') 会解析到 npm 包而不是 Electron 内置模块
try {
  fs.symlinkSync(nodeModules, path.join(bundleDir, 'node_modules'), 'dir')
} catch {
  /* Windows 无软链权限时退回 NODE_PATH 解析 */
}
fs.rmSync(options.out, { recursive: true, force: true })
fs.mkdirSync(options.out, { recursive: true })

const tokensMode = writeTokens(path.join(workDir, 'tokens.css'))
fs.copyFileSync(options.scene, path.join(bundleDir, 'scene.json'))
fs.writeFileSync(path.join(workDir, 'index.html'), INDEX_HTML + '\n', 'utf8')
writeEntry(path.join(bundleDir, 'entry.jsx'), options.scene)
fs.writeFileSync(path.join(workDir, 'main.cjs'), MAIN_SOURCE + '\n', 'utf8')

console.log('[shots-l3] 方案 ' + options.scene)
console.log('[shots-l3] 预览零件 ' + (Array.isArray(scene.parts) ? scene.parts.length : 0) + ' · 内联图纸 ' + (Array.isArray(scene.drawings) ? scene.drawings.length : 0) + ' · detail ' + String(scene.detail || '') + ' · manufacturing ' + (scene.manufacturing ? '有' : '无') + ' · 设计令牌 ' + tokensMode)

const build = spawnSync(esbuild, [
  path.join(bundleDir, 'entry.jsx'),
  '--bundle',
  '--outfile=' + path.join(workDir, 'app.js'),
  '--loader:.jsx=jsx',
  '--jsx=automatic',
  '--format=iife',
  '--platform=browser',
  '--target=es2022',
  '--define:process.env.NODE_ENV="production"',
  '--log-level=warning',
], { cwd: bundleDir, encoding: 'utf8', timeout: 120000, env: { ...process.env, NODE_PATH: nodeModules } })
if (build.status !== 0) fail(1, 'esbuild 打包预览页失败：' + String(build.stderr || build.stdout || '').slice(-800))

// 从 IDE / 宿主继承的 ELECTRON_RUN_AS_NODE 会让 Electron 退化成 Node，必须摘掉
const electronEnv = { ...process.env }
delete electronEnv.ELECTRON_RUN_AS_NODE
const electronRun = spawnSync(electron, [path.join(workDir, 'main.cjs')], {
  cwd: workDir,
  encoding: 'utf8',
  timeout: 240000,
  env: {
    ...electronEnv,
    MOLD_SHOT_OUT: options.out,
    MOLD_APP_DIR: workDir,
    MOLD_SHOT_WIDTH: String(options.width),
    MOLD_SHOT_HEIGHT: String(options.height),
    MOLD_SHOT_NARROW_WIDTH: String(options.narrowWidth),
  },
})
const stdout = String(electronRun.stdout || '')
const stderr = String(electronRun.stderr || '')
if (stdout.trim()) console.log(stdout.trim())
if (stderr.trim()) console.error(stderr.trim())
if (electronRun.status !== 0) {
  console.error('[shots-l3] Electron 截图失败（退出码 ' + electronRun.status + '），工作目录保留：' + workDir)
  process.exit(1)
}

const manifestFile = path.join(options.out, 'shots.json')
if (!fs.existsSync(manifestFile)) fail(1, 'Electron 未输出截图清单：' + manifestFile)
const manifest = JSON.parse(fs.readFileSync(manifestFile, 'utf8'))
const expectedShots = [
  'overview',
  'viewer-3d',
  'viewer-3d-exploded',
  'drawings-2d',
  'manufacturing',
  'manufacturing-interference',
  'manufacturing-mechanism',
  'manufacturing-cae',
  'bom',
  'process',
  'quote',
  'risks',
  'overview-dark',
  'viewer-3d-dark',
  'manufacturing-dark',
  'bom-dark',
  'quote-dark',
  'manufacturing-narrow',
  'manufacturing-narrow-detail',
]
const missing = []
const tooSmall = []
for (const name of expectedShots) {
  const shot = (manifest.shots || []).find((item) => item.name === name)
  const file = path.join(options.out, name + '.png')
  if (!shot || !fs.existsSync(file)) {
    missing.push(name)
    continue
  }
  if (fs.statSync(file).size < 20000) tooSmall.push(name + '(' + fs.statSync(file).size + ' B)')
}
const info = manifest.info && typeof manifest.info === 'object' ? manifest.info : {}
const canvasInfo = manifest.canvas && typeof manifest.canvas === 'object' ? manifest.canvas : {}
const manufacturingFacts = manifest.manufacturing && typeof manifest.manufacturing === 'object' ? manifest.manufacturing : null
const caeFacts = manifest.cae && typeof manifest.cae === 'object' ? manifest.cae : null
const sceneCae = scene.manufacturing && typeof scene.manufacturing === 'object' && scene.manufacturing.cae && typeof scene.manufacturing.cae === 'object'
  ? scene.manufacturing.cae
  : null
const narrowWidth = Number(manifest.narrowWidth) || options.narrowWidth
const narrowTab = typeof manifest.narrowTab === 'string' ? manifest.narrowTab : ''
const themeChanged = String(manifest.themeBefore || '') !== String(manifest.themeAfter || '')
const summary = {
  schema: 'planb-mold/ui-shots/v1',
  scene: options.scene,
  sceneDetail: scene.detail,
  outputDir: options.out,
  width: options.width,
  height: options.height,
  narrowWidth,
  narrowTab,
  tokens: tokensMode,
  manufacturing: manufacturingFacts,
  mechanism: manufacturingFacts && manufacturingFacts.mechanism ? manufacturingFacts.mechanism : null,
  cae: caeFacts,
  canvasCount: Number(canvasInfo.canvas) || 0,
  canvas: canvasInfo,
  tabs: Array.isArray(info.tabs) ? info.tabs : [],
  themeChanged,
  themeBefore: manifest.themeBefore,
  themeAfter: manifest.themeAfter,
  shots: (manifest.shots || []).map((item) => ({ name: item.name, file: item.file, size: item.size })),
  generatedAt: new Date().toISOString(),
}
fs.writeFileSync(path.join(options.out, 'summary.json'), JSON.stringify(summary, null, 2), 'utf8')

let failed = false
if (missing.length > 0) {
  console.error('[shots-l3] 缺少截图：' + missing.join('、'))
  failed = true
}
if (tooSmall.length > 0) {
  console.error('[shots-l3] 截图像素内容过少：' + tooSmall.join('、'))
  failed = true
}
if (Number(canvasInfo.canvas) < 1) {
  console.error('[shots-l3] 3D 视图没有 canvas，截图可能未覆盖真实几何')
  failed = true
}
if (!manufacturingFacts || manufacturingFacts.found !== true) {
  console.error('[shots-l3] 制造页未渲染：.fmold-mfg 面板缺失')
  failed = true
}
const expectsMechanism = Boolean(scene.manufacturing && scene.manufacturing.mechanismValidation)
if (expectsMechanism && !(manufacturingFacts && manufacturingFacts.mechanism && manufacturingFacts.mechanism.found === true)) {
  console.error('[shots-l3] .mold 已内联 mechanismValidation，但制造页未渲染机构校核卡（[data-mold-mechanism]）')
  failed = true
}
if (sceneCae) {
  if (!caeFacts || caeFacts.found !== true || caeFacts.cae !== '1') {
    console.error('[shots-l3] .mold 已内联 scene.manufacturing.cae，但制造页未渲染 CAE 卡（[data-cae="1"]）')
    failed = true
  } else {
    if (String(caeFacts.status || '') !== String(sceneCae.status || '')) {
      console.error('[shots-l3] CAE 卡状态与 .mold 不一致：DOM=' + JSON.stringify(caeFacts.status) + ' .mold=' + JSON.stringify(sceneCae.status))
      failed = true
    }
    if (String(caeFacts.calculixStatus || '') !== String(sceneCae.calculixStatus || '')) {
      console.error('[shots-l3] CAE 卡 CalculiX 状态与 .mold 不一致：DOM=' + JSON.stringify(caeFacts.calculixStatus) + ' .mold=' + JSON.stringify(sceneCae.calculixStatus))
      failed = true
    }
    if (String(caeFacts.openfoamStatus || '') !== String(sceneCae.openfoamStatus || '')) {
      console.error('[shots-l3] CAE 卡 OpenFOAM 状态与 .mold 不一致：DOM=' + JSON.stringify(caeFacts.openfoamStatus) + ' .mold=' + JSON.stringify(sceneCae.openfoamStatus))
      failed = true
    }
    if (sceneCae.maxDisplacementMm !== null && sceneCae.maxDisplacementMm !== undefined && Math.abs(Number(caeFacts.maxDisp) - Number(sceneCae.maxDisplacementMm)) > 1e-6) {
      console.error('[shots-l3] CAE 卡最大位移与 .mold 不一致：DOM=' + caeFacts.maxDisp + ' .mold=' + sceneCae.maxDisplacementMm)
      failed = true
    }
    if (sceneCae.runExecuted === true && caeFacts.runExecuted !== '1') {
      console.error('[shots-l3] CAE 已实跑但卡片 data-cae-run-executed！=1')
      failed = true
    }
  }
}
if (!narrowTab.includes('制造')) {
  console.error('[shots-l3] 窄屏截图前未切到制造页签：active=' + JSON.stringify(narrowTab))
  failed = true
}
if (!themeChanged) {
  console.error('[shots-l3] 深色主题切换后背景色未变化：' + manifest.themeBefore + ' -> ' + manifest.themeAfter)
  failed = true
}
if (failed) process.exit(1)

console.log('')
console.log('planb-injection-mold L3 UI 截图：' + summary.shots.length + ' 张 · 输出 ' + options.out + ' · ' + options.width + '×' + options.height + ' · canvas ' + summary.canvasCount + ' · 主题 ' + (themeChanged ? '已切换' : '未变化'))
if (manufacturingFacts) {
  console.log('  制造页：' + (manufacturingFacts.empty
    ? '空状态（.mold 未内联 manufacturing）'
    : '预期 ' + manufacturingFacts.expected + ' / 非预期 ' + manufacturingFacts.unexpected + ' / 检查 ' + manufacturingFacts.pairs + ' 对 · 逐对明细 ' + (manufacturingFacts.hasPairs ? '有' : '无（旧方案降级）')))
  if (manufacturingFacts.mechanism) {
    console.log('  机构卡：滑块 ' + manufacturingFacts.mechanism.sliderCount + ' / 斜顶 ' + manufacturingFacts.mechanism.lifterCount
      + ' / 热喷嘴 ' + manufacturingFacts.mechanism.nozzleCount + ' / 隔水片 ' + manufacturingFacts.mechanism.baffleCount
      + ' · 最小间隙 ' + String(manufacturingFacts.mechanism.minClearance || '—') + ' mm')
  }
}
if (caeFacts) {
  console.log('  CAE 卡：' + caeFacts.status + ' · CalculiX ' + caeFacts.calculixStatus
    + ' · 节点 ' + caeFacts.nodes + ' / 单元 ' + caeFacts.elements
    + ' · 最大位移 ' + (caeFacts.maxDisp === '' ? '—' : caeFacts.maxDisp + ' mm')
    + ' · 最大应力 ' + (caeFacts.maxVon === '' ? '—' : caeFacts.maxVon + ' MPa')
    + ' · OpenFOAM ' + caeFacts.openfoamStatus + '（' + (caeFacts.caseDir || '—') + '）')
}
for (const shot of summary.shots) console.log('  · ' + shot.name + '  ' + Math.round(Number(shot.size) / 1024) + ' KB')
if (!options.keep) fs.rmSync(workDir, { recursive: true, force: true })
process.exit(0)

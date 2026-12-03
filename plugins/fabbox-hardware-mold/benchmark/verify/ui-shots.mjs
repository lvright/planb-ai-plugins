#!/usr/bin/env node
/**
 * 五金模具 .hmold 预览的 Electron 真实截图验收。
 *
 * 默认用 benchmark/fixtures/hmold-sample.mjs 生成内容完整的 .hmold（优先真实
 * host/preview.js 的 buildPreview），在 /tmp 用 esbuild 打一个只加载客户端预览组件的
 * 最小页面，再驱动 Electron 截取概览 / 3D / 2D 图纸 / BOM / 工艺 / 报价 / 风险、
 * 深色主题与窄面板；所有产物强制写 /tmp，不写仓库。
 *
 * 也可用 --scene 指定真实生成的 .hmold 复跑：node benchmark/verify/ui-shots.mjs --scene <path>。
 * 缺少 Electron / esbuild 时退出码 2（跳过截图，不伪造产物）；截图流程失败退出码 1。
 */
import fs from 'node:fs'
import path from 'node:path'
import { spawnSync } from 'node:child_process'
import { createRequire } from 'node:module'
import { fileURLToPath } from 'node:url'
import { buildSampleScene, SAMPLE_SCHEMA } from '../fixtures/hmold-sample.mjs'

const here = path.dirname(fileURLToPath(import.meta.url))
const repoRoot = path.resolve(here, '../../../../..')
const pluginRoot = path.resolve(here, '../..')
const require = createRequire(import.meta.url)
const defaultOut = path.join('/tmp', 'fabbox-hardware-mold-ui-shots')
const defaultWork = path.join('/tmp', 'fabbox-hardware-mold-ui-shots-work')

const EXPECTED_SHOTS = [
  'overview',
  'viewer-3d',
  'viewer-3d-exploded',
  'viewer-3d-wireframe',
  'drawings-2d',
  'drawings-2d-strip',
  'bom',
  'process',
  'quote',
  'quote-sensitivity',
  'risks',
  'overview-dark',
  'viewer-3d-dark',
  'drawings-2d-dark',
  'bom-dark',
  'quote-dark',
  'overview-narrow',
  'bom-narrow',
  'quote-narrow',
  'drawings-2d-narrow',
]

const REQUIRED_TABS = ['概览', '3D', '2D 图纸', 'BOM', '工艺', '报价', '风险']
const MIN_SHOT_BYTES = 15000

function parseArgs(argv) {
  const options = {
    scene: '',
    out: defaultOut,
    width: 1440,
    height: 960,
    narrowWidth: 820,
    tokens: '',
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
    } else if (token === '--width' && next) {
      options.width = Math.max(960, Number(next) || 1440)
      index += 1
    } else if (token === '--height' && next) {
      options.height = Math.max(640, Number(next) || 960)
      index += 1
    } else if (token === '--narrow-width' && next) {
      options.narrowWidth = Math.max(640, Math.min(900, Number(next) || 820))
      index += 1
    } else if (token === '--tokens' && next) {
      options.tokens = path.resolve(next)
      index += 1
    } else if (token === '--keep') {
      options.keep = true
    } else if (token === '--help' || token === '-h') {
      console.log('用法：node plugins/fabbox/fabbox-hardware-mold/benchmark/verify/ui-shots.mjs [--scene <a.hmold>] [--out <dir>] [--width 1440] [--height 960] [--narrow-width 820] [--tokens <tokens.css>] [--keep]')
      process.exit(0)
    }
  }
  return options
}

function fail(code, message) {
  console.error('[hmold-shots] ' + message)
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

/** 设计令牌优先用仓库已提取的 harness tokens；缺失时用核心 token 兜底，保证截图可读。 */
function writeTokens(target, explicitPath) {
  const candidates = [
    explicitPath,
    path.join(repoRoot, 'build', 'hardware-mold-ui-harness', 'tokens.css'),
    path.join(repoRoot, 'build', 'mold-ui-harness', 'tokens.css'),
  ].filter(Boolean)
  for (const candidate of candidates) {
    if (fs.existsSync(candidate)) {
      fs.copyFileSync(candidate, target)
      return candidate
    }
  }
  const fallback = [
    ':root, .fb-theme-light {',
    '  color-scheme: light;',
    '  --bg: #f4f6fa; --surface: #ffffff; --surface-muted: #f8fafc; --sidebar: #fbfcfe;',
    '  --hover: #eef2f8; --active: #e4eaf4;',
    '  --ink: #0b1526; --ink-2: #3f4d63; --ink-3: #69788e; --ink-4: #98a6b8;',
    '  --line: #e4e9f1; --line-strong: #d2dae6;',
    '  --accent: #2f6fed; --accent-strong: #1d55c9; --accent-soft: #ecf2ff; --accent-ink: #ffffff;',
    '  --amber: #d97706; --amber-soft: #fff6e6; --danger: #c93b2f; --danger-soft: #fdeceb; --success: #1f7a55; --success-soft: #e8f6ef;',
    '  --file-doc: #2f6fed; --file-drawing: #0f879e; --file-image: #7a5af8; --file-sheet: #1f7a55; --file-code: #b45309;',
    '  --shadow-sm: 0 1px 2px rgba(11, 21, 38, 0.05); --shadow-hover: 0 8px 24px -14px rgba(11, 21, 38, 0.2);',
    '  --shadow-md: 0 12px 32px -16px rgba(11, 21, 38, 0.22); --shadow-lg: 0 24px 56px -24px rgba(11, 21, 38, 0.28);',
    '  --r-xs: 5px; --r-sm: 7px; --r-md: 9px; --r-lg: 12px; --r-xl: 16px; --r-2xl: 22px;',
    "  --font-sans: -apple-system, BlinkMacSystemFont, 'Segoe UI', 'PingFang SC', 'Hiragino Sans GB', 'Microsoft YaHei', Helvetica, Arial, sans-serif;",
    "  --font-mono: 'SF Mono', Menlo, Consolas, 'PingFang SC', monospace;",
    '}',
    '.dark, .fb-theme-dark {',
    '  color-scheme: dark;',
    '  --bg: #0a101b; --surface: #101a2a; --surface-muted: #0d1522; --sidebar: #0b111a;',
    '  --hover: #172337; --active: #1d2c44;',
    '  --ink: #edf3fb; --ink-2: #aebdd2; --ink-3: #7f90a8; --ink-4: #5b6b82;',
    '  --line: #1c2940; --line-strong: #2a3b57;',
    '  --accent: #6f9bff; --accent-strong: #9bbaff; --accent-soft: #15244a; --accent-ink: #071120;',
    '  --amber: #f5b33f; --amber-soft: #2a2113; --danger: #f08a7d; --danger-soft: #331b18; --success: #7ed3a3; --success-soft: #12281f;',
    '}',
  ].join('\n')
  fs.writeFileSync(target, fallback + '\n', 'utf8')
  return 'fallback'
}

const INDEX_HTML = [
  '<!doctype html>',
  '<html lang="zh-CN">',
  '  <head>',
  '    <meta charset="utf-8" />',
  '    <title>fabbox-hardware-mold .hmold 预览截图</title>',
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

/** 生成最小预览页入口：真实客户端组件 + 目标 scene，不需要宿主运行时。 */
function writeEntry(file, sceneFile) {
  const previewModule = path.join(pluginRoot, 'client', 'preview.jsx')
  const styleModule = path.join(pluginRoot, 'client', 'styles.js')
  const lines = [
    "import React from 'react'",
    "import { createRoot } from 'react-dom/client'",
    'import { HardwareMoldPreview } from ' + JSON.stringify(previewModule),
    'import { STYLE } from ' + JSON.stringify(styleModule),
    "import scene from './scene.json'",
    '',
    "const style = document.createElement('style')",
    'style.textContent = STYLE',
    'document.head.appendChild(style)',
    '',
    'const doc = {',
    '  content: JSON.stringify(scene),',
    '  name: ' + JSON.stringify(path.basename(sceneFile)) + ',',
    '  path: ' + JSON.stringify(sceneFile) + ',',
    "  kind: 'hmold',",
    '}',
    '',
    'function App() {',
    "  return React.createElement('div', { style: { height: '100vh', display: 'flex', flexDirection: 'column', background: 'var(--bg)', color: 'var(--ink)' } }, React.createElement(HardwareMoldPreview, { document: doc, context: {} }))",
    '}',
    '',
    "createRoot(document.getElementById('root')).render(React.createElement(App))",
    'window.__HMOLD_READY__ = true',
    'window.__selectTab = (label) => {',
    "  const button = Array.from(document.querySelectorAll('.fhmold-tab')).find((item) => String(item.textContent || '').includes(label))",
    '  if (button) {',
    '    button.click()',
    '    return true',
    '  }',
    '  return false',
    '}',
    'window.__clickButton = (text) => {',
    '  const button = Array.from(document.querySelectorAll(".fhmold-root button")).find((item) => String(item.textContent || "").trim() === text)',
    '  if (button) {',
    '    button.click()',
    '    return true',
    '  }',
    '  return false',
    '}',
    'window.__explode = (value) => {',
    '  const range = document.querySelector(".fhmold-viewer input[type=range]")',
    '  if (!range) return false',
    '  const setter = Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, "value").set',
    '  setter.call(range, String(value))',
    '  range.dispatchEvent(new Event("input", { bubbles: true }))',
    '  range.dispatchEvent(new Event("change", { bubbles: true }))',
    '  return true',
    '}',
    'window.__selectOption = (index) => {',
    '  const select = document.querySelector(".fhmold-select")',
    '  if (!select || !select.options || !select.options[index]) return false',
    '  const setter = Object.getOwnPropertyDescriptor(window.HTMLSelectElement.prototype, "value").set',
    '  setter.call(select, select.options[index].value)',
    '  select.dispatchEvent(new Event("change", { bubbles: true }))',
    '  return true',
    '}',
    'window.__zoom = (steps) => {',
    '  const direction = Number(steps) < 0 ? "缩小图纸" : "放大图纸"',
    '  const count = Math.abs(Number(steps) || 0)',
    '  const button = Array.from(document.querySelectorAll(".fhmold-root button")).find((item) => item.getAttribute("aria-label") === direction)',
    '  if (!button) return false',
    '  for (let index = 0; index < count; index += 1) button.click()',
    '  return true',
    '}',
    'window.__zoomReset = () => {',
    '  const button = Array.from(document.querySelectorAll(".fhmold-root button")).find((item) => item.getAttribute("aria-label") === "恢复 100% 缩放")',
    '  if (!button) return false',
    '  button.click()',
    '  return true',
    '}',
    'window.__scrollTo = (selector) => {',
    '  const element = document.querySelector(selector)',
    '  if (!element) return false',
    '  element.scrollIntoView({ block: "start" })',
    '  return true',
    '}',
    'window.__scrollTop = () => {',
    '  const panel = document.querySelector(".fhmold-panel")',
    '  if (!panel) return false',
    '  panel.scrollTop = 0',
    '  return true',
    '}',
    'window.__setDark = (on) => {',
    '  document.documentElement.classList.toggle("dark", Boolean(on))',
    '  return document.documentElement.classList.contains("dark")',
    '}',
    'window.__hmoldFacts = () => {',
    '  const textList = (selector) => Array.from(document.querySelectorAll(selector)).map((item) => String(item.textContent || "").trim())',
    '  const canvas = document.querySelector(".fhmold-viewer canvas")',
    '  const fit = document.querySelector("[data-process-fit]")',
    '  const note = document.querySelector(".fhmold-drawing-note")',
    '  const activeTab = document.querySelector(".fhmold-tab.is-active")',
    '  return {',
    '    tabs: textList(".fhmold-tab"),',
    '    activeTab: activeTab ? String(activeTab.textContent || "").trim() : "",',
    '    parts: document.querySelectorAll(".fhmold-part-row").length,',
    '    bomGroups: document.querySelectorAll(".fhmold-bom-group").length,',
    '    bomRows: document.querySelectorAll(".fhmold-bom-card .fhmold-table tbody tr").length,',
    '    stageGroups: document.querySelectorAll(".fhmold-stage-group").length,',
    '    quoteGroupRows: document.querySelectorAll(".fhmold-group-row").length,',
    '    sensitivityRows: document.querySelectorAll(".fhmold-sensitivity-scroll .fhmold-table tbody tr").length,',
    '    riskCards: document.querySelectorAll(".fhmold-risk").length,',
    '    riskBadges: textList(".fhmold-risk-counts .fhmold-badge"),',
    '    drawingOptions: document.querySelectorAll(".fhmold-select option").length,',
    '    drawingSvg: document.querySelectorAll(".fhmold-drawing-sheet svg").length,',
    '    drawingNote: note ? String(note.textContent || "").trim() : "",',
    '    fitVerdict: fit ? String(fit.getAttribute("data-process-fit") || "") : "",',
    '    canvas: canvas ? { count: document.querySelectorAll(".fhmold-viewer canvas").length, width: canvas.width, height: canvas.height } : { count: 0, width: 0, height: 0 },',
    '    dark: document.documentElement.classList.contains("dark"),',
    '    theme: getComputedStyle(document.body).backgroundColor,',
    '    viewportWidth: window.innerWidth,',
    '    viewportHeight: window.innerHeight,',
    '    bodyTextLength: String(document.body.innerText || "").length,',
    '  }',
    '}',
  ]
  fs.writeFileSync(file, lines.join('\n') + '\n', 'utf8')
}

const MAIN_SOURCE = [
  "const { app, BrowserWindow } = require('electron')",
  "const fs = require('node:fs')",
  "const path = require('node:path')",
  '',
  'const OUT = process.env.HMOLD_SHOT_OUT || __dirname',
  'const APP_DIR = process.env.HMOLD_APP_DIR || __dirname',
  'const WIDTH = Number(process.env.HMOLD_SHOT_WIDTH) || 1440',
  'const HEIGHT = Number(process.env.HMOLD_SHOT_HEIGHT) || 960',
  'const NARROW_WIDTH = Number(process.env.HMOLD_SHOT_NARROW_WIDTH) || 820',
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
  '    useContentSize: true,',
  '    show: false,',
  "    backgroundColor: '#f4f6fa',",
  '    webPreferences: { contextIsolation: true, nodeIntegration: false, backgroundThrottling: false },',
  '  })',
  "  await win.loadFile(path.join(APP_DIR, 'index.html'))",
  '  const run = (script) => win.webContents.executeJavaScript(script, true)',
  '  let ready = false',
  '  for (let attempt = 0; attempt < 100; attempt += 1) {',
  '    try {',
  '      ready = await run(' + JSON.stringify('Boolean(window.__HMOLD_READY__)') + ')',
  '    } catch (error) {',
  '      ready = false',
  '    }',
  '    if (ready) break',
  '    await sleep(250)',
  '  }',
  "  if (!ready) throw new Error('客户端预览未就绪（window.__HMOLD_READY__ 未置位）')",
  '  await sleep(2600)',
  '  const shots = []',
  '  const shot = async (name) => {',
  '    const image = await win.webContents.capturePage()',
  "    const file = path.join(OUT, name + '.png')",
  '    fs.writeFileSync(file, image.toPNG())',
  '    const size = fs.statSync(file).size',
  '    const dimensions = image.getSize()',
  '    shots.push({ name: name, file: file, size: size, width: dimensions.width, height: dimensions.height })',
  "    console.log('[hmold-shots] ' + name + ' ' + dimensions.width + 'x' + dimensions.height + ' ' + size + ' B')",
  '  }',
  '  const facts = async () => JSON.parse(await run(' + JSON.stringify('JSON.stringify(window.__hmoldFacts())') + '))',
  '  const selectTab = async (label) => {',
  '    const selected = await run("window.__selectTab(" + JSON.stringify(label) + ")")',
  '    await sleep(1100)',
  '    return selected',
  '  }',
  '',
  '  const initial = await facts()',
  "  console.log('[hmold-shots] INITIAL ' + JSON.stringify(initial))",
  "  await shot('overview')",
  '',
  '  await selectTab("3D")',
  '  await sleep(900)',
  '  const threeFacts = await facts()',
  "  console.log('[hmold-shots] 3D ' + JSON.stringify(threeFacts))",
  "  await shot('viewer-3d')",
  '  const exploded = await run(' + JSON.stringify('window.__explode(0.55)') + ')',
  '  const transparent = await run(' + JSON.stringify('window.__clickButton("透明")') + ')',
  '  await sleep(2400)',
  "  await shot('viewer-3d-exploded')",
  '  await run(' + JSON.stringify('window.__clickButton("重置显示")') + ')',
  '  await sleep(700)',
  '  const wireframe = await run(' + JSON.stringify('window.__clickButton("线框")') + ')',
  '  await sleep(1200)',
  "  await shot('viewer-3d-wireframe')",
  '  await run(' + JSON.stringify('window.__clickButton("线框")') + ')',
  '  await sleep(500)',
  '',
  '  await selectTab("2D 图纸")',
  '  await sleep(500)',
  '  const zoomedOut = await run(' + JSON.stringify('window.__zoom(-1)') + ')',
  '  await sleep(200)',
  '  await run(' + JSON.stringify('window.__zoom(-1)') + ')',
  '  await sleep(200)',
  '  await run(' + JSON.stringify('window.__zoom(-1)') + ')',
  '  await sleep(600)',
  '  const drawingFacts = await facts()',
  "  await shot('drawings-2d')",
  '  const drawingSwitch = await run(' + JSON.stringify('window.__selectOption(1)') + ')',
  '  await sleep(800)',
  "  await shot('drawings-2d-strip')",
  '  await run(' + JSON.stringify('window.__zoomReset()') + ')',
  '  await sleep(400)',
  "  console.log('[hmold-shots] drawing switch ' + drawingSwitch + ' options ' + drawingFacts.drawingOptions)",
  '',
  '  await selectTab("BOM")',
  '  const bomFacts = await facts()',
  "  await shot('bom')",
  '  await selectTab("工艺")',
  '  const processFacts = await facts()',
  "  await shot('process')",
  '  await selectTab("报价")',
  '  const quoteFacts = await facts()',
  "  await shot('quote')",
  '  const scrolled = await run(' + JSON.stringify('window.__scrollTo(".fhmold-sensitivity-scroll")') + ')',
  '  await sleep(700)',
  "  await shot('quote-sensitivity')",
  '  await selectTab("风险")',
  '  const riskFacts = await facts()',
  "  await shot('risks')",
  '',
  '  const themeBefore = await run(' + JSON.stringify('getComputedStyle(document.body).backgroundColor') + ')',
  '  await run(' + JSON.stringify('window.__setDark(true)') + ')',
  '  await sleep(700)',
  '  const themeAfter = await run(' + JSON.stringify('getComputedStyle(document.body).backgroundColor') + ')',
  "  console.log('[hmold-shots] theme ' + themeBefore + ' -> ' + themeAfter)",
  '  await selectTab("概览")',
  "  await shot('overview-dark')",
  '  await selectTab("3D")',
  '  await sleep(1700)',
  '  const darkThreeFacts = await facts()',
  "  await shot('viewer-3d-dark')",
  '  await selectTab("2D 图纸")',
  '  await run(' + JSON.stringify('window.__zoom(-1)') + ')',
  '  await sleep(200)',
  '  await run(' + JSON.stringify('window.__zoom(-1)') + ')',
  '  await sleep(200)',
  '  await run(' + JSON.stringify('window.__zoom(-1)') + ')',
  '  await sleep(700)',
  "  await shot('drawings-2d-dark')",
  '  await run(' + JSON.stringify('window.__zoomReset()') + ')',
  '  await selectTab("BOM")',
  "  await shot('bom-dark')",
  '  await selectTab("报价")',
  '  const darkFacts = await facts()',
  "  await shot('quote-dark')",
  '  await run(' + JSON.stringify('window.__setDark(false)') + ')',
  '  await sleep(400)',
  '',
  '  win.setContentSize(NARROW_WIDTH, HEIGHT)',
  '  await sleep(1500)',
  '  await selectTab("概览")',
  '  const narrowScroll = await run(' + JSON.stringify('window.__scrollTop()') + ')',
  '  await sleep(500)',
  "  await shot('overview-narrow')",
  '  const narrowFacts = await facts()',
  '  await selectTab("BOM")',
  "  await shot('bom-narrow')",
  '  await selectTab("报价")',
  "  await shot('quote-narrow')",
  '  await selectTab("2D 图纸")',
  "  await shot('drawings-2d-narrow')",
  '',
  "  fs.writeFileSync(path.join(OUT, 'shots.json'), JSON.stringify({",
  '    width: WIDTH,',
  '    height: HEIGHT,',
  '    narrowWidth: NARROW_WIDTH,',
  '    initial: initial,',
  '    three: threeFacts,',
  '    darkThree: darkThreeFacts,',
  '    drawing: drawingFacts,',
  '    bom: bomFacts,',
  '    process: processFacts,',
  '    quote: quoteFacts,',
  '    risk: riskFacts,',
  '    dark: darkFacts,',
  '    narrow: narrowFacts,',
  '    themeBefore: themeBefore,',
  '    themeAfter: themeAfter,',
  '    exploded: exploded,',
  '    transparent: transparent,',
  '    wireframe: wireframe,',
  '    drawingSwitch: drawingSwitch,',
  '    zoomedOut: zoomedOut,',
  '    scrolled: scrolled,',
  '    narrowScroll: narrowScroll,',
  '    shots: shots,',
  "  }, null, 2), 'utf8')",
  '  app.quit()',
  '}',
  '',
  'app.whenReady().then(main).catch((error) => {',
  "  console.error('[hmold-shots] ' + (error && error.stack ? error.stack : error))",
  '  app.exit(1)',
  '})',
].join('\n')

const options = parseArgs(process.argv.slice(2))
const electron = findElectron()
const esbuild = findEsbuild()

let scene = null
let sceneFile = options.scene
let sceneSource = '--scene'
let sceneBytes = 0
let sceneWarnings = []

if (sceneFile) {
  if (!fs.existsSync(sceneFile)) {
    fail(2, '找不到方案文件：' + sceneFile + '\n可省略 --scene 让脚本内置生成样例，或先运行方案生成工具')
  }
  const text = fs.readFileSync(sceneFile, 'utf8')
  sceneBytes = Buffer.byteLength(text, 'utf8')
  try {
    scene = JSON.parse(text)
  } catch (error) {
    fail(1, '方案文件不是合法 JSON：' + (error instanceof Error ? error.message : String(error)))
  }
} else {
  try {
    const sample = await buildSampleScene()
    scene = sample.scene
    sceneSource = sample.source
    sceneBytes = sample.bytes
    sceneWarnings = sample.warnings
  } catch (error) {
    fail(1, '内置样例 scene 生成失败：' + (error instanceof Error ? error.stack || error.message : String(error)))
  }
}

if (!scene || scene.schema !== SAMPLE_SCHEMA) {
  fail(1, '不是五金模具 .hmold 方案：期望 schema ' + SAMPLE_SCHEMA + '，实际 ' + String(scene && scene.schema))
}
if (!electron) fail(2, '未安装 Electron（node_modules/electron），跳过 UI 截图')
if (!esbuild) fail(2, '未安装 esbuild（node_modules/.bin/esbuild），跳过 UI 截图')

const workDir = defaultWork
const bundleDir = path.join(workDir, 'bundle')
const nodeModules = path.join(repoRoot, 'node_modules')
fs.rmSync(workDir, { recursive: true, force: true })
fs.mkdirSync(bundleDir, { recursive: true })
// 入口单独放子目录：esbuild 靠软链解析 react/three，Electron 主进程目录不能有
// node_modules，否则 require('electron') 会解析到 npm 包而不是 Electron 内置模块。
try {
  fs.symlinkSync(nodeModules, path.join(bundleDir, 'node_modules'), 'dir')
} catch {
  /* Windows 无软链权限时退回 NODE_PATH 解析 */
}
fs.rmSync(options.out, { recursive: true, force: true })
fs.mkdirSync(options.out, { recursive: true })

const tokensMode = writeTokens(path.join(workDir, 'tokens.css'), options.tokens)
if (!sceneFile) sceneFile = path.join(workDir, 'sample.hmold')
fs.writeFileSync(path.join(bundleDir, 'scene.json'), JSON.stringify(scene), 'utf8')
fs.writeFileSync(path.join(workDir, 'index.html'), INDEX_HTML + '\n', 'utf8')
writeEntry(path.join(bundleDir, 'entry.jsx'), sceneFile)
fs.writeFileSync(path.join(workDir, 'main.cjs'), MAIN_SOURCE + '\n', 'utf8')

const partsCount = Array.isArray(scene.parts) ? scene.parts.length : 0
const drawingsCount = Array.isArray(scene.drawings) ? scene.drawings.length : 0
const designPlates = scene.design && Array.isArray(scene.design.plates) ? scene.design.plates.length : 0
console.log('[hmold-shots] 方案来源 ' + sceneSource + ' · ' + (sceneBytes / 1024).toFixed(1) + ' KB · detail ' + String(scene.detail || '') + ' · 零件 ' + partsCount + ' · 图纸 ' + drawingsCount + ' · 模板 ' + designPlates + ' · 设计令牌 ' + tokensMode)
if (sceneWarnings.length > 0) console.log('[hmold-shots] 样例提示 ' + sceneWarnings.join('；'))

const build = spawnSync(esbuild, [
  path.join(bundleDir, 'entry.jsx'),
  '--bundle',
  '--outfile=' + path.join(workDir, 'app.js'),
  '--loader:.jsx=jsx',
  '--jsx=automatic',
  '--format=iife',
  '--platform=browser',
  '--target=es2022',
  '--log-level=warning',
], { cwd: bundleDir, encoding: 'utf8', timeout: 180000, env: { ...process.env, NODE_PATH: nodeModules } })
if (build.status !== 0) fail(1, 'esbuild 打包预览页失败：' + String(build.stderr || build.stdout || '').slice(-1200))

// 从 IDE / 宿主继承的 ELECTRON_RUN_AS_NODE 会让 Electron 退化成 Node，必须摘掉。
const electronEnv = { ...process.env }
delete electronEnv.ELECTRON_RUN_AS_NODE
const electronRun = spawnSync(electron, [path.join(workDir, 'main.cjs')], {
  cwd: workDir,
  encoding: 'utf8',
  timeout: 300000,
  env: {
    ...electronEnv,
    HMOLD_SHOT_OUT: options.out,
    HMOLD_APP_DIR: workDir,
    HMOLD_SHOT_WIDTH: String(options.width),
    HMOLD_SHOT_HEIGHT: String(options.height),
    HMOLD_SHOT_NARROW_WIDTH: String(options.narrowWidth),
  },
})
const stdout = String(electronRun.stdout || '')
const stderr = String(electronRun.stderr || '')
if (stdout.trim()) console.log(stdout.trim())
if (stderr.trim()) console.error(stderr.trim())
if (electronRun.status !== 0) {
  console.error('[hmold-shots] Electron 截图失败（退出码 ' + electronRun.status + '），工作目录保留：' + workDir)
  process.exit(1)
}

const manifestFile = path.join(options.out, 'shots.json')
if (!fs.existsSync(manifestFile)) fail(1, 'Electron 未输出截图清单：' + manifestFile)
const manifest = JSON.parse(fs.readFileSync(manifestFile, 'utf8'))
const shotList = Array.isArray(manifest.shots) ? manifest.shots : []
const initial = manifest.initial && typeof manifest.initial === 'object' ? manifest.initial : {}
const three = manifest.three && typeof manifest.three === 'object' ? manifest.three : {}
const darkThree = manifest.darkThree && typeof manifest.darkThree === 'object' ? manifest.darkThree : {}
const drawing = manifest.drawing && typeof manifest.drawing === 'object' ? manifest.drawing : {}
const bomFacts = manifest.bom && typeof manifest.bom === 'object' ? manifest.bom : {}
const processFacts = manifest.process && typeof manifest.process === 'object' ? manifest.process : {}
const quoteFacts = manifest.quote && typeof manifest.quote === 'object' ? manifest.quote : {}
const riskFacts = manifest.risk && typeof manifest.risk === 'object' ? manifest.risk : {}
const darkFacts = manifest.dark && typeof manifest.dark === 'object' ? manifest.dark : {}
const narrowFacts = manifest.narrow && typeof manifest.narrow === 'object' ? manifest.narrow : {}
const tabs = Array.isArray(initial.tabs) ? initial.tabs : []
const sceneProcess = Array.isArray(scene.process) ? scene.process : []
const stages = Array.from(new Set(sceneProcess.map((row) => String((row && row.stage) || '加工'))))
const sceneBom = Array.isArray(scene.bom) ? scene.bom : []
const sceneCost = scene.cost && typeof scene.cost === 'object' ? scene.cost : {}
const sceneGroups = Array.isArray(sceneCost.groups) ? sceneCost.groups.length : 0
const sceneSensitivity = Array.isArray(sceneCost.sensitivity) ? sceneCost.sensitivity.length : 0
const sceneRisks = Array.isArray(scene.risks) ? scene.risks.length : 0
const fitVerdict = scene.processFit && typeof scene.processFit === 'object' ? String(scene.processFit.verdict || '') : ''

const checks = []
function check(name, ok, detail) {
  checks.push({ name: name, ok: ok, detail: detail })
  if (!ok) console.error('[hmold-shots] 校验失败：' + name + (detail ? ' — ' + detail : ''))
}

const missing = []
const tooSmall = []
for (const name of EXPECTED_SHOTS) {
  const file = path.join(options.out, name + '.png')
  const record = shotList.find((item) => item.name === name)
  if (!record || !fs.existsSync(file)) {
    missing.push(name)
    continue
  }
  if (fs.statSync(file).size < MIN_SHOT_BYTES) tooSmall.push(name + '(' + fs.statSync(file).size + ' B)')
}
check('所需截图齐全', missing.length === 0, missing.length > 0 ? '缺少 ' + missing.join('、') : '')
check('截图内容非空', tooSmall.length === 0, tooSmall.length > 0 ? '过小 ' + tooSmall.join('、') : '')
check('七个页签全部渲染', REQUIRED_TABS.every((label) => tabs.some((text) => text.includes(label))), '实际 ' + JSON.stringify(tabs))
check('3D 画布已创建', Number(three.canvas && three.canvas.count) >= 1 && Number(three.canvas && three.canvas.width) > 100, JSON.stringify(three.canvas || null))
check('3D 零件列表非空', Number(three.parts) >= Math.min(partsCount, 10), '零件行 ' + String(three.parts))
check('深色 3D 画布仍存在', Number(darkThree.canvas && darkThree.canvas.count) >= 1, JSON.stringify(darkThree.canvas || null))
check('BOM 三组齐全', Number(bomFacts.bomGroups) >= 3, '分组卡 ' + String(bomFacts.bomGroups))
check('BOM 明细行覆盖', Number(bomFacts.bomRows) >= Math.min(sceneBom.length, 20), '明细行 ' + String(bomFacts.bomRows) + ' / scene ' + sceneBom.length)
check('工艺阶段分组', Number(processFacts.stageGroups) >= Math.max(1, Math.min(stages.length, 9)), '阶段组 ' + String(processFacts.stageGroups) + ' / 期望 ' + stages.length)
check('报价分组与敏感性', Number(quoteFacts.quoteGroupRows) >= sceneGroups && Number(quoteFacts.sensitivityRows) >= Math.min(sceneSensitivity, 4), '分组行 ' + String(quoteFacts.quoteGroupRows) + ' / 敏感行 ' + String(quoteFacts.sensitivityRows))
check('风险分级卡片', Number(riskFacts.riskCards) === sceneRisks, '风险卡 ' + String(riskFacts.riskCards) + ' / scene ' + sceneRisks)
check('2D 图纸可切换', Number(drawing.drawingOptions) >= Math.min(drawingsCount, 1) && Number(drawing.drawingSvg) >= 1 && manifest.drawingSwitch === true, '选项 ' + String(drawing.drawingOptions) + ' / SVG ' + String(drawing.drawingSvg) + ' / switch ' + String(manifest.drawingSwitch))
check('工艺可行性徽标来自 scene', fitVerdict === '' || String(initial.fitVerdict || '') === fitVerdict, '期望 ' + fitVerdict + ' 实际 ' + JSON.stringify(initial.fitVerdict))
check('深色主题已切换', String(manifest.themeBefore || '') !== String(manifest.themeAfter || '') && darkFacts.dark === true, String(manifest.themeBefore) + ' -> ' + String(manifest.themeAfter))
check('窄面板生效', Number(narrowFacts.viewportWidth) > 0 && Number(narrowFacts.viewportWidth) <= options.narrowWidth + 24, 'viewport ' + String(narrowFacts.viewportWidth) + ' 期望 ≤ ' + String(options.narrowWidth + 24))

const summary = {
  schema: 'fabbox-hardware-mold/ui-shots/v1',
  sceneSource: sceneSource,
  sceneFile: sceneFile,
  sceneBytes: sceneBytes,
  sceneDetail: String(scene.detail || ''),
  sceneName: String(scene.name || ''),
  processFit: fitVerdict,
  counts: {
    parts: partsCount,
    drawings: drawingsCount,
    bom: sceneBom.length,
    process: sceneProcess.length,
    stages: stages.length,
    costGroups: sceneGroups,
    sensitivity: sceneSensitivity,
    risks: sceneRisks,
    plates: designPlates,
  },
  outputDir: options.out,
  width: options.width,
  height: options.height,
  narrowWidth: options.narrowWidth,
  tokens: tokensMode,
  tabs: tabs,
  themeChanged: String(manifest.themeBefore || '') !== String(manifest.themeAfter || ''),
  themeBefore: manifest.themeBefore,
  themeAfter: manifest.themeAfter,
  facts: { initial: initial, three: three, drawing: drawing, bom: bomFacts, process: processFacts, quote: quoteFacts, risk: riskFacts, dark: darkFacts, narrow: narrowFacts },
  checks: checks,
  shots: shotList.map((item) => ({ name: item.name, file: item.file, size: item.size, width: item.width, height: item.height })),
  warnings: sceneWarnings,
  generatedAt: new Date().toISOString(),
}
fs.writeFileSync(path.join(options.out, 'summary.json'), JSON.stringify(summary, null, 2), 'utf8')

const failed = checks.filter((item) => !item.ok)
console.log('')
console.log('五金模具 .hmold 预览截图：' + summary.shots.length + ' 张 · 输出 ' + options.out + ' · ' + options.width + '×' + options.height + ' · 窄面板 ' + options.narrowWidth + ' · 主题 ' + (summary.themeChanged ? '已切换' : '未变化') + ' · 校验 ' + (checks.length - failed.length) + '/' + checks.length)
for (const shot of summary.shots) console.log('  · ' + shot.name + '  ' + Math.round(Number(shot.size) / 1024) + ' KB  (' + shot.width + '×' + shot.height + ')')
if (failed.length > 0) {
  console.error('[hmold-shots] 失败项：' + failed.map((item) => item.name + (item.detail ? '（' + item.detail + '）' : '')).join('；'))
  process.exit(1)
}
if (!options.keep) fs.rmSync(workDir, { recursive: true, force: true })
console.log('[hmold-shots] 通过，截图清单：' + path.join(options.out, 'summary.json'))
process.exit(0)

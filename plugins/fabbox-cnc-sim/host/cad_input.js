import fs from 'node:fs'
import path from 'node:path'
import { spawn } from 'node:child_process'

const SHEET_EXTENSIONS = new Set(['.pdf', '.dwg'])
const SHEET_MARKER = 'FABBOX_CNC_SHEET_RESULT '

export function isSheetDrawing(filePath) {
  return SHEET_EXTENSIONS.has(path.extname(String(filePath || '')).toLowerCase())
}

function tokensOf(name) {
  return new Set(String(name || '')
    .toLowerCase()
    .split(/[^0-9a-z\u4e00-\u9fa5]+/)
    .filter((token) => token.length >= 2))
}

function lastChineseRun(name) {
  const matches = String(name || '').match(/[\u4e00-\u9fa5]{2,}/g)
  return matches && matches.length ? matches[matches.length - 1] : ''
}

/**
 * 同目录里找与 PDF 配套的 DWG/DXF。PDF 工序图常按零件种类（片件/轴件等）区分，
 * 文件名里的中文尾缀比图号更能区分零件，因此尾缀必须一致。
 */
export function findSiblingVectorDrawing(pdfPath) {
  const directory = path.dirname(pdfPath)
  const pdfBase = path.basename(pdfPath, path.extname(pdfPath))
  const pdfTokens = tokensOf(pdfBase)
  const pdfSuffix = lastChineseRun(pdfBase)
  let best = null
  let entries = []
  try {
    entries = fs.readdirSync(directory)
  } catch {
    return null
  }
  for (const entry of entries) {
    const extension = path.extname(entry).toLowerCase()
    if (extension !== '.dwg' && extension !== '.dxf') continue
    const candidatePath = path.join(directory, entry)
    const candidateBase = path.basename(entry, extension)
    const candidateSuffix = lastChineseRun(candidateBase)
    if (pdfSuffix && candidateSuffix && pdfSuffix !== candidateSuffix) continue
    const candidateTokens = tokensOf(candidateBase)
    let shared = 0
    for (const token of candidateTokens) if (pdfTokens.has(token)) shared += 1
    if (!pdfSuffix && shared < 2) continue
    const score = shared * 2 + (pdfSuffix && candidateSuffix === pdfSuffix ? 3 : 0)
    if (!best || score > best.score) best = { path: candidatePath, score }
  }
  return best && best.score >= 4 ? best.path : null
}

function runPython(python, helper, request, timeoutMs) {
  return new Promise((resolve, reject) => {
    const child = spawn(python, [helper, JSON.stringify(request)], {
      cwd: path.dirname(helper),
      stdio: ['ignore', 'pipe', 'pipe'],
      env: { ...process.env, PYTHONIOENCODING: 'utf-8' },
    })
    let stdout = ''
    let stderr = ''
    const timer = setTimeout(() => {
      child.kill('SIGKILL')
      reject(new Error('图纸解析超时（' + Math.round(timeoutMs / 1000) + ' 秒）。'))
    }, timeoutMs)
    child.stdout.on('data', (chunk) => { stdout += chunk.toString('utf8') })
    child.stderr.on('data', (chunk) => { stderr += chunk.toString('utf8') })
    child.on('error', (error) => {
      clearTimeout(timer)
      reject(new Error('无法启动 Python 图纸解析：' + (error instanceof Error ? error.message : String(error))))
    })
    child.on('close', (code) => {
      clearTimeout(timer)
      const markerIndex = stdout.lastIndexOf(SHEET_MARKER)
      if (markerIndex < 0) {
        reject(new Error('图纸解析没有返回结果（退出码 ' + code + '）：' + (stderr.trim().slice(-400) || '未知错误')))
        return
      }
      const line = stdout.slice(markerIndex + SHEET_MARKER.length).split('\n')[0]
      let payload = null
      try {
        payload = JSON.parse(line)
      } catch (error) {
        reject(new Error('图纸解析结果不是合法 JSON。'))
        return
      }
      if (!payload || payload.ok !== true) {
        reject(new Error((payload && payload.error) || '图纸解析失败。'))
        return
      }
      resolve(payload)
    })
  })
}

/**
 * PDF/DWG/DXF 整张图纸 -> 干净的单视图 DXF。
 * PDF 优先使用同目录配套 DWG/DXF 的几何，因为工序 PDF 常把多个视图/尺寸挤在同一视图区域。
 */
export async function prepareSheetDrawing({ sourcePath, folder, pythonPath }) {
  const extension = path.extname(sourcePath).toLowerCase()
  let geometrySource = sourcePath
  const warnings = []
  if (extension === '.pdf') {
    const sibling = findSiblingVectorDrawing(sourcePath)
    if (sibling) {
      geometrySource = sibling
      warnings.push('PDF 输入：同目录找到配套矢量图纸 ' + path.basename(sibling) + '，按该 DWG/DXF 的 2D 视图提取几何；PDF 作为工艺/尺寸参考。')
    } else {
      warnings.push('PDF 输入未找到同目录配套 DWG/DXF，PDF 自动矢量化属于实验性提取；程序下发前请对照标题栏尺寸人工复核。')
    }
  }
  const outputDir = path.join(folder, '.source')
  fs.mkdirSync(outputDir, { recursive: true })
  const helper = path.join(path.dirname(new URL(import.meta.url).pathname), 'drawing_sheet.py')
  const python = pythonPath || process.env.FABBOX_PYTHON || 'python3'
  // 12.9 MB 级 DWG + 多视图拆分在 LibreDWG/cadquery 下可能超过 2 分钟；这里放宽到 10 分钟，
  // 调用方仍有自己的工具超时。
  const payload = await runPython(python, helper, { path: geometrySource, outputDir }, 600000)
  const dxfPath = path.resolve(String(payload.dxfPath || ''))
  if (!dxfPath || !fs.existsSync(dxfPath)) throw new Error('图纸解析没有生成可用的 DXF。')
  const sheet = {
    format: extension.replace('.', ''),
    geometryFormat: payload.format || extension.replace('.', ''),
    sourceFile: payload.source || path.basename(sourcePath),
    geometryFile: path.basename(geometrySource),
    page: payload.page || null,
    viewIndex: payload.viewIndex || null,
    widthMm: payload.widthMm || null,
    heightMm: payload.heightMm || null,
    outerPoints: payload.outerPoints || 0,
    holes: payload.holes || [],
    warnings: [...warnings, ...(payload.warnings || [])],
  }
  return { dxfPath, sheet, warnings: sheet.warnings }
}

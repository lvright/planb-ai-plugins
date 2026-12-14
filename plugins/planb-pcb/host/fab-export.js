/**
 * 制造文件导出：把 circuit-json 转成 Gerber/Excellon、BOM CSV、坐标(PnP) CSV 与板级 STEP。
 *
 * 全部在宿主内用内置 tscircuit 引擎完成（MIT），不依赖 KiCad / 外部 CLI；产物写到
 * <工程目录>/fab/ 下。STEP 用于在宿主 3D CAD 查看器里看板级 3D（器件实体是简化几何）。
 */
import fs from 'node:fs'
import path from 'node:path'
import { loadEngine } from './tscircuit.js'

const MAX_CIRCUIT_BYTES = 24 * 1024 * 1024

function ensureDir(dir) {
  fs.mkdirSync(dir, { recursive: true })
  return dir
}

function writeText(dir, file, content) {
  const target = path.join(dir, file)
  fs.writeFileSync(target, typeof content === 'string' ? content : Buffer.from(content))
  return target
}

function deliverable(file, description) {
  try {
    const stat = fs.statSync(file)
    return {
      id: 'pcb-fab-' + Math.random().toString(36).slice(2, 8),
      name: path.basename(file),
      path: file,
      kind: 'other',
      size: stat.size,
      createdAt: Date.now(),
      description,
    }
  } catch {
    return null
  }
}

function safeName(value, fallback) {
  const text = String(value || '').normalize('NFKC').replace(/[^\p{L}\p{N}._-]+/gu, '-').replace(/^-+|-+$/g, '')
  return (text || fallback).slice(0, 64)
}

function readCircuitJson(projectDir) {
  const file = path.join(projectDir, 'circuit.json')
  if (!fs.existsSync(file)) {
    throw new Error('工程目录里没有 circuit.json：只有 pcb_circuit_generate 生成的工程能做 tscircuit 制造导出；KiCad 原生工程请先在 EDA 里导出制造文件。')
  }
  const stat = fs.statSync(file)
  if (stat.size > MAX_CIRCUIT_BYTES) throw new Error('circuit.json 超过 ' + (MAX_CIRCUIT_BYTES / 1024 / 1024) + ' MB，已拒绝导出。')
  try {
    const parsed = JSON.parse(fs.readFileSync(file, 'utf8'))
    if (!Array.isArray(parsed)) throw new Error('不是数组')
    return parsed
  } catch (error) {
    throw new Error('circuit.json 解析失败：' + (error && error.message ? error.message : String(error)))
  }
}

/**
 * 生成制造文件包。
 * @param {{ projectDir: string, name?: string, circuitJson?: unknown[] }} input
 * @returns {Promise<{ files: object, counts: object, dir: string }>}
 */
export async function exportFabrication(input) {
  const projectDir = path.resolve(input.projectDir)
  // STEP 只给 CAD/结构用，几何是简化盒体，和预览 3D 页签不是一回事；默认不生成，按需显式开启。
  const includeStep = input.includeStep === true
  const circuitJson = Array.isArray(input.circuitJson) ? input.circuitJson : readCircuitJson(projectDir)
  const name = safeName(input.name, path.basename(projectDir))
  const fabDir = ensureDir(path.join(projectDir, 'fab'))
  const gerberDir = ensureDir(path.join(fabDir, 'gerber'))
  const engine = await loadEngine()
  const counts = {}
  const files = {}

  // Gerber + Excellon
  const gerberFiles = engine.convertCircuitJsonToGerberFiles(circuitJson)
  const gerberPaths = []
  for (const [fileName, content] of Object.entries(gerberFiles)) {
    const target = writeText(gerberDir, fileName, content)
    gerberPaths.push(target)
  }
  counts.gerberFiles = gerberPaths.length
  files.gerber = gerberPaths

  // BOM CSV
  const bomRows = await engine.convertCircuitJsonToBomRows({ circuitJson })
  const bomCsv = engine.convertBomRowsToCsv(bomRows)
  files.bom = writeText(fabDir, name + '-bom.csv', bomCsv)
  counts.bomRows = bomRows.length

  // Pick & Place CSV
  const pnpCsv = engine.convertCircuitJsonToPickAndPlaceCsv(circuitJson)
  files.pnp = writeText(fabDir, name + '-pnp.csv', String(pnpCsv))
  counts.pnpRows = String(pnpCsv).trim() ? String(pnpCsv).trim().split('\n').length - 1 : 0

  // 板级 STEP：仅供 CAD/结构/外壳使用（简化几何，不是 3D 页签的渲染效果）
  let stepNote = ''
  if (includeStep) {
    try {
      const stepText = await engine.circuitJsonToStep(circuitJson, {})
      files.step = writeText(fabDir, name + '-board.step', String(stepText))
      counts.stepBytes = fs.statSync(files.step).size
    } catch (error) {
      stepNote = 'STEP 生成失败：' + (error && error.message ? error.message : String(error))
    }
  }

  const readme = [
    '# ' + name + ' · 制造文件包',
    '',
    '- Gerber/Excellon：fab/gerber/（' + counts.gerberFiles + ' 个文件）',
    '- BOM：' + path.basename(files.bom) + '（' + counts.bomRows + ' 行）',
    '- 坐标文件：' + path.basename(files.pnp) + '（' + counts.pnpRows + ' 个器件）',
    files.step ? '- 板级 STEP：' + path.basename(files.step) + '（CAD 用简化几何，非预览 3D）' : '',
    '',
    '来源：tscircuit / circuit-json 转换（MIT）。这些文件是原型级输出，投板前必须在 EDA/DFM 工具里复核',
    '（阻抗、叠层、孔位公差、丝印、阻焊、装配方向等），并确认厂商工艺能力。',
  ].filter(Boolean).join('\n')
  files.readme = writeText(fabDir, 'README.md', readme)
  if (stepNote) counts.stepNote = stepNote

  return { files, counts, dir: fabDir }
}

export function fabDeliverables(result) {
  const list = []
  if (result.files.step) list.push(deliverable(result.files.step, '板级 3D STEP（点击在 3D CAD 查看器打开）'))
  list.push(deliverable(result.files.bom, 'BOM CSV'))
  list.push(deliverable(result.files.pnp, '坐标（Pick & Place）CSV'))
  const firstGerber = (result.files.gerber || [])[0]
  if (firstGerber) list.push(deliverable(firstGerber, 'Gerber（共 ' + (result.counts.gerberFiles || 0) + ' 个，见 fab/gerber/）'))
  list.push(deliverable(result.files.readme, '制造包说明'))
  return list.filter(Boolean)
}

export const FAB_DEFINITION = {
  name: 'pcb_fab_export',
  description: '把 tscircuit 生成的工程导出制造文件：Gerber/Excellon、BOM CSV、坐标(PnP) CSV、板级 STEP（3D CAD 可打开），写到 <工程目录>/fab/。只对 pcb_circuit_generate 生成的工程有效（需要 circuit.json）。',
  parameters: {
    type: 'object',
    properties: {
      project: { type: 'string', description: '工程目录（或目录下任意 .kicad_pro 路径）；省略时要求工作区里只有一个带 circuit.json 的工程。' },
      name: { type: 'string', description: '可选，覆盖制造文件前缀名。' },
      step: { type: 'boolean', description: '是否同时导出板级 STEP（CAD/结构用，简化几何，和预览 3D 页签不同）；默认不导出。' },
    },
    additionalProperties: false,
  },
}

export function runFabExport(args, runCtx) {
  const started = Date.now()
  const workspace = runCtx && typeof runCtx.workspacePath === 'string' ? path.resolve(runCtx.workspacePath) : ''
  if (!workspace) throw new Error('缺少会话工作区，无法导出制造文件。')
  const raw = String((args && args.project) || '').trim()
  let projectDir = raw ? path.resolve(workspace, raw) : ''
  if (projectDir) {
    try {
      if (!fs.statSync(projectDir).isDirectory()) projectDir = path.dirname(projectDir)
    } catch (error) {
      throw new Error('找不到工程路径：' + raw)
    }
  } else {
    const pcbDir = path.join(workspace, 'pcb')
    const candidates = fs.existsSync(pcbDir)
      ? fs.readdirSync(pcbDir).map((name) => path.join(pcbDir, name)).filter((dir) => {
        try { return fs.statSync(dir).isDirectory() && fs.existsSync(path.join(dir, 'circuit.json')) } catch { return false }
      })
      : []
    if (candidates.length !== 1) {
      throw new Error(candidates.length === 0
        ? '工作区里没有可导出制造文件的工程（需要 pcb_circuit_generate 生成的 circuit.json）。'
        : '工作区有多个带 circuit.json 的工程，请在 project 参数里指定其一：' + candidates.map((dir) => path.basename(dir)).join('、'))
    }
    projectDir = candidates[0]
  }
  const result = exportFabrication({ projectDir, name: args && args.name, includeStep: Boolean(args && args.step) }).then((value) => {
    const files = fabDeliverables(value)
    const lines = [
      '## 制造文件已导出：' + path.basename(projectDir),
      '',
      '- Gerber/Excellon：' + (value.counts.gerberFiles || 0) + ' 个文件（' + path.relative(workspace, value.files.gerber ? path.dirname(value.files.gerber[0]) : value.dir) + '/）',
      '- BOM：' + (value.counts.bomRows || 0) + ' 行；坐标文件：' + (value.counts.pnpRows || 0) + ' 个器件',
      value.files.step ? '- 板级 STEP：' + path.relative(workspace, value.files.step) + '（点击可在 3D CAD 查看器打开）' : '- STEP：生成失败（' + (value.counts.stepNote || '未知错误') + '）',
      '',
      '边界：这是原型级制造输出，投板前需在 EDA/DFM 工具复核叠层、阻抗、孔位、装配与厂商工艺能力。',
    ]
    return { ok: true, output: lines.join('\n'), durationMs: Date.now() - started, deliverables: files, deliverable: files[0] }
  })
  if (!result || typeof result.then !== 'function') throw new Error('制造导出内部错误')
  return result
}

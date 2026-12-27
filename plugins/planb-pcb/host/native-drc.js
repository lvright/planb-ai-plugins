// 生成后的第二层检查：如果本机有 KiCad CLI，就跑原生 DRC，并把报告映射回统一检查项。
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { findKicadCli, invoke, schematicSources } from './fab-kicad.js'
import { drcCheckItems, drcSummary, parseKiCadDrcReport } from './drc-report.js'
import { generatedLibraryFiles } from './generated-libraries.js'

export async function runNativeDrc({ workspace, boardFile, refillBoard = false, candidate }) {
  const cli = findKicadCli(workspace)
  if (!cli) return { available: false, reason: '未找到 KiCad 命令行工具，本次只运行插件内置检查。' }
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'planb-native-drc-'))
  try {
    const originalBoard = fs.readFileSync(boardFile)
    const base = path.dirname(boardFile)
    const files = [boardFile, boardFile.replace(/\.kicad_pcb$/i, '.kicad_pro'), boardFile.replace(/\.kicad_pcb$/i, '.kicad_dru')]
    files.push(...schematicSources(boardFile))
    const copied = []
    files.push(...generatedLibraryFiles(base))
    for (const file of files) {
      if (!fs.lstatSync(file, { throwIfNoEntry: false })?.isFile()) continue
      const rel = path.relative(base, file)
      const dest = path.join(root, rel)
      fs.mkdirSync(path.dirname(dest), { recursive: true })
      fs.copyFileSync(file, dest)
      copied.push(dest)
    }
    const copiedBoard = path.join(root, path.basename(boardFile))
    if (!fs.existsSync(copiedBoard)) return { available: true, error: '没有把板文件复制到临时检查目录。' }
    // 候选铜区仅写入检查目录，调用方通过原生检查和几何回读后再决定是否采用。
    if (candidate !== undefined) fs.writeFileSync(copiedBoard, candidate)
    const version = await invoke(cli, ['version'], root)
    const major = Number(version.match(/^(\d+)\./)?.[1])
    if (!(major >= 9)) throw new Error('请使用 KiCad 9 或更新版本。')
    const reportFile = path.join(root, 'drc.json')
    const hasSchematic = copied.some((file) => file.endsWith('.kicad_sch'))
    const args = ['pcb', 'drc', '--format', 'json', '--severity-all', '--all-track-errors']
    if (hasSchematic) args.push('--schematic-parity')
    if (major >= 10) args.push('--refill-zones', '--save-board')
    args.push('--output', reportFile, copiedBoard)
    await invoke(cli, args, root)
    const report = parseKiCadDrcReport(fs.readFileSync(reportFile, 'utf8'))
    if (report.kicad_version !== version || report.source !== path.basename(boardFile) ||
        (report.included_severities && !['error', 'warning', 'exclusion'].every((level) => report.included_severities.includes(level))) ||
        (hasSchematic && !Array.isArray(report.schematic_parity))) throw new Error('原生 DRC 报告与当前工程、版本或检查范围不符。')
    let refilled = false
    if (candidate === undefined && refillBoard && major >= 10) {
      const filled = fs.readFileSync(copiedBoard)
      if (!filled.equals(originalBoard)) {
        if (!fs.readFileSync(boardFile).equals(originalBoard)) throw new Error('原生 DRC 期间板文件发生变化，未回写铺铜结果。')
        fs.writeFileSync(boardFile, filled)
        refilled = true
      }
    }
    return {
      available: true,
      parityChecked: hasSchematic,
      cli,
      version,
      report,
      summary: drcSummary(report),
      items: drcCheckItems(report, { boardFile }),
      reportText: fs.readFileSync(reportFile, 'utf8'),
      ...(candidate !== undefined && major >= 10 ? { filledText: fs.readFileSync(copiedBoard, 'utf8') } : {}),
      refilled,
    }
  } catch (error) {
    return { available: true, error: error && error.message ? error.message : String(error) }
  } finally {
    fs.rmSync(root, { recursive: true, force: true })
  }
}

// 生成后的第二层检查：如果本机有 KiCad CLI，就跑原生 DRC，并把报告映射回统一检查项。
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { findKicadCli, invoke, schematicSources } from './fab-kicad.js'
import { drcCheckItems, drcSummary, parseKiCadDrcReport } from './drc-report.js'

export async function runNativeDrc({ workspace, boardFile }) {
  const cli = findKicadCli(workspace)
  if (!cli) return { available: false, reason: '未找到 KiCad 命令行工具，本次只运行插件内置检查。' }
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'planb-native-drc-'))
  try {
    const base = path.dirname(boardFile)
    const files = [boardFile, boardFile.replace(/\.kicad_pcb$/i, '.kicad_pro'), boardFile.replace(/\.kicad_pcb$/i, '.kicad_dru')]
    try { files.push(...schematicSources(boardFile)) } catch { /* 没有原理图也可以跑板级 DRC */ }
    const copied = []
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
    const version = await invoke(cli, ['version'], root)
    const major = Number(version.match(/^(\d+)\./)?.[1])
    const reportFile = path.join(root, 'drc.json')
    const hasSchematic = copied.some((file) => file.endsWith('.kicad_sch'))
    const args = ['pcb', 'drc', '--format', 'json', '--severity-all', '--all-track-errors']
    if (hasSchematic) args.push('--schematic-parity')
    if (major >= 10) args.push('--refill-zones', '--save-board')
    args.push('--output', reportFile, copiedBoard)
    await invoke(cli, args, root)
    const report = parseKiCadDrcReport(fs.readFileSync(reportFile, 'utf8'))
    return {
      available: true,
      cli,
      version,
      report,
      summary: drcSummary(report),
      items: drcCheckItems(report, { boardFile }),
      reportText: fs.readFileSync(reportFile, 'utf8'),
    }
  } catch (error) {
    return { available: true, error: error && error.message ? error.message : String(error) }
  } finally {
    fs.rmSync(root, { recursive: true, force: true })
  }
}

// 将生成器写出的 KiCad 9 格式升级到本机 KiCad 最新格式，避免打开时出现“较旧版本创建”的警告。
import fs from 'node:fs'
import path from 'node:path'
import { findKicadCli, invoke } from './fab-kicad.js'

export async function upgradeKiCadFormats({ workspace, boardFile, schematicFile }) {
  const cli = findKicadCli(workspace)
  if (!cli) return { available: false, upgraded: [], reason: '未找到 KiCad 命令行工具，保留生成器原始格式。' }
  const result = { available: true, upgraded: [], version: '', errors: [] }
  try { result.version = await invoke(cli, ['version'], path.dirname(boardFile)) } catch { /* 版本只用于记录 */ }
  for (const [kind, file, args] of [
    ['pcb', boardFile, ['pcb', 'upgrade', '--force']],
    ['sch', schematicFile, ['sch', 'upgrade', '--force']],
  ]) {
    if (!file) continue
    const existed = fs.existsSync(file.replace(/\.kicad_(?:pcb|sch)$/i, '.kicad_prl'))
    try {
      await invoke(cli, [...args, file], path.dirname(file))
      result.upgraded.push(kind)
      if (!existed) {
        const prl = file.replace(/\.kicad_(?:pcb|sch)$/i, '.kicad_prl')
        try { fs.rmSync(prl, { force: true }) } catch { /* 本地状态文件可选 */ }
      }
    } catch (error) {
      result.errors.push(kind + '：' + (error && error.message ? error.message : String(error)))
    }
  }
  return result
}

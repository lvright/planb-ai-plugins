// 外部布局引擎适配器（Vulcan's Trials）：在副本上跑 place/route/both，比较布局指标并跑 KiCad DRC；
// 不改源板，也不自动采用候选。找不到外部二进制时返回清楚的安装/环境变量提示。
import fs from 'node:fs'
import path from 'node:path'
import { spawnSync } from 'node:child_process'
import { resolveProjectTarget, loadProjectModel } from './model.js'
import { measureLayout } from './layout-quality.js'
import { runNativeDrc } from './native-drc.js'

export const PLACEMENT_CANDIDATE_DEFINITION = {
  name: 'pcb_placement_candidate',
  description: "用 Vulcan's Trials 对现有 KiCad 板的副本跑外部布局/布线候选，比较布局指标和 KiCad 原生 DRC。不改源板；需要 PLANB_VULCAN_TRIALS 指向 vulcans-trials 可执行文件。",
  parameters: {
    type: 'object',
    properties: {
      project: { type: 'string', description: '要尝试的 KiCad 工程文件或工程目录。' },
      mode: { type: 'string', enum: ['place', 'route', 'both'], description: 'Vulcan 模式，默认 place。' },
      duration: { type: 'number', description: '自动布局秒数，默认 15。' },
      lock: { type: 'string', description: '逗号分隔的锁定位号，例如 J1,J2。连接器建议锁定在板边。' },
      name: { type: 'string', description: '候选目录名，默认自动生成。' },
    },
    required: ['project'],
    additionalProperties: false,
  },
}

export function findVulcanTrials() {
  const configured = String(process.env.PLANB_VULCAN_TRIALS || '').trim()
  if (configured && fs.existsSync(configured)) return configured
  const dirs = String(process.env.PATH || '').split(path.delimiter).filter(Boolean)
  for (const dir of dirs) {
    for (const name of ['vulcans-trials', 'vulcans-trials.exe']) {
      const candidate = path.join(dir, name)
      if (fs.existsSync(candidate)) return candidate
    }
  }
  return ''
}

function copyBoardFiles(sourceDir, destDir) {
  const keep = ['.kicad_pcb', '.kicad_sch', '.kicad_pro', '.kicad_dru']
  const copied = []
  for (const entry of fs.readdirSync(sourceDir)) {
    if (!keep.some((ext) => entry.toLowerCase().endsWith(ext))) continue
    fs.copyFileSync(path.join(sourceDir, entry), path.join(destDir, entry))
    copied.push(entry)
  }
  return copied
}

function metrics(target) {
  const model = loadProjectModel(target, {})
  const layout = measureLayout(model)
  return { layout, summary: model.checks && model.checks.summary ? model.checks.summary : null }
}

export async function runPlacementCandidate(args, runCtx) {
  const workspace = path.resolve(runCtx.workspacePath || '')
  const vulcan = findVulcanTrials()
  if (!vulcan) throw new Error("未找到 Vulcan's Trials。请设置 PLANB_VULCAN_TRIALS，或把 vulcans-trials 加入 PATH。")
  const target = resolveProjectTarget(workspace, args.project)
  const sourceDir = target.dir
  const boardFile = String(target.targetPath || '')
  if (!boardFile.toLowerCase().endsWith('.kicad_pcb')) throw new Error('布局候选目前只支持 KiCad .kicad_pcb 工程。')
  const mode = ['place', 'route', 'both'].includes(args.mode) ? args.mode : 'place'
  const duration = Math.max(1, Math.min(300, Number(args.duration) || 15))
  const label = String(args.name || ('vulcan-' + mode + '-' + new Date().toISOString().replace(/[-:.TZ]/g, '').slice(0, 14))).replace(/[\\/:*?"<>|]/g, '-')
  const outDir = path.join(workspace, 'pcb', 'placement-candidates', label)
  fs.mkdirSync(outDir, { recursive: true })
  copyBoardFiles(sourceDir, outDir)
  const candidateFile = path.join(outDir, path.basename(boardFile))
  const before = metrics(target)
  const argv = ['--headless', '-i', candidateFile, '-o', candidateFile, '-m', mode, '-d', String(duration)]
  if (args.lock) argv.push('--lock', String(args.lock))
  const started = Date.now()
  const run = spawnSync(vulcan, argv, { cwd: outDir, encoding: 'utf8', timeout: Math.max(60000, duration * 1000 + 60000), maxBuffer: 16 * 1024 * 1024 })
  if (run.error) throw new Error("Vulcan's Trials 启动失败：" + run.error.message)
  if (run.status !== 0) throw new Error("Vulcan's Trials 返回错误（exit " + run.status + '）：' + String(run.stderr || run.stdout || '').slice(-800))
  const after = metrics(resolveProjectTarget(outDir, candidateFile))
  const drc = await runNativeDrc({ workspace, boardFile: candidateFile })
  const drcSummary = drc.available ? (drc.summary || null) : null
  const stdout = String(run.stdout || '')
  const tail = stdout.split('\n').filter(Boolean).slice(-15).join('\n')
  const reportPath = path.join(outDir, '布局候选报告.md')
  const fence = String.fromCharCode(96, 96, 96)
  const lines = [
    '# 外部布局候选 · Vulcan\'s Trials', '',
    '- 源板：' + path.relative(workspace, boardFile).split(path.sep).join('/'),
    '- 候选板：' + path.relative(workspace, candidateFile).split(path.sep).join('/'),
    '- 引擎：' + vulcan,
    '- 模式：' + mode + ' / 时长 ' + duration + ' 秒' + (args.lock ? ' / 锁定 ' + args.lock : ''),
    '- 组件数量：' + (before.layout && before.layout.boxes !== undefined ? before.layout.boxes : '?'),
    '- 源板布局：利用率 ' + Number(before.layout.utilization || 0).toFixed(3) + '，最大空区 ' + Number(before.layout.largestEmptyAreaMm2 || 0).toFixed(1) + ' mm²',
    '- 候选布局：利用率 ' + Number(after.layout.utilization || 0).toFixed(3) + '，最大空区 ' + Number(after.layout.largestEmptyAreaMm2 || 0).toFixed(1) + ' mm²',
    '- 候选 KiCad DRC：' + (drcSummary ? ('违规 ' + drcSummary.violations + '，未连接 ' + drcSummary.unconnected + '，一致性差异 ' + drcSummary.parity) : (drc.available === false ? '未运行（' + drc.reason + '）' : '运行失败')),
    '- 说明：这是候选，未自动采用；源板未修改。',
    '',
    '## Vulcan 输出', '', fence + 'text', tail || '(无)', fence, '',
  ]
  if (drcSummary) lines.push(fence + 'json', JSON.stringify(drcSummary, null, 2), fence, '')
  fs.writeFileSync(reportPath, lines.join('\n'), 'utf8')
  return {
    ok: true,
    output: lines.slice(0, 10).join('\n') + '\n- 报告：' + path.relative(workspace, reportPath).split(path.sep).join('/'),
    deliverables: [{ path: reportPath, name: path.basename(reportPath), description: '外部布局候选报告' }, { path: candidateFile, name: path.basename(candidateFile), description: 'Vulcan 候选板' }],
    deliverable: reportPath,
    resultMeta: { accepted: false, candidate: true, durationSeconds: (Date.now() - started) / 1000, before: before.layout, after: after.layout, drc: drcSummary, reportPath, candidateFile },
  }
}

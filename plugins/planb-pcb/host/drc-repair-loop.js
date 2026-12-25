// DRC 自动修复循环：在候选副本上重复「列出问题 -> 尝试安全小改动 -> 复检」。
// 每次修复都必须让 DFM/铜检查警告数下降，且不能引入错误、飞线；最后重跑采用门禁。
import fs from 'node:fs'
import path from 'node:path'
import { resolveProjectTarget, loadProjectModel } from './model.js'
import { checkDfm } from './dfm-checks.js'
import { checkPcb } from './pcb-checks.js'
import { runCandidateGate } from './candidate-gate.js'

export const DRC_REPAIR_LOOP_DEFINITION = {
  name: 'pcb_drc_repair_loop',
  description: '对候选板副本跑自动 DRC 修复循环：加宽功率走线、安全移动离焊盘过近的过孔、轻移走线拐点；每次改动后复检，最后重跑采用门禁。只改副本，不改源板。',
  parameters: {
    type: 'object',
    properties: {
      candidate: { type: 'string', description: '候选板 .kicad_pcb 或候选目录。' },
      contract: { type: 'string', description: '合同 JSON 路径。' },
      baseline: { type: 'string', description: '可选：源板路径或目录；默认 workspace/pcb/<合同名>。' },
      name: { type: 'string', description: '可选：修复输出目录名。' },
      maxRounds: { type: 'number', description: '最多修复轮次，默认 6。' },
    },
    required: ['candidate', 'contract'],
    additionalProperties: false,
  },
}

function boardOf(target) {
  if (String(target.targetPath || '').toLowerCase().endsWith('.kicad_pcb')) return target.targetPath
  const entry = fs.readdirSync(target.dir).find((file) => file.toLowerCase().endsWith('.kicad_pcb'))
  if (!entry) throw new Error('目录里找不到 .kicad_pcb：' + target.dir)
  return path.join(target.dir, entry)
}

function copyBoardDir(sourceDir, destDir) {
  fs.mkdirSync(destDir, { recursive: true })
  for (const entry of fs.readdirSync(sourceDir)) {
    if (!/\.(kicad_pcb|kicad_sch|kicad_pro|kicad_dru)$/i.test(entry)) continue
    fs.copyFileSync(path.join(sourceDir, entry), path.join(destDir, entry))
  }
}

function round(value) { return Math.round(value * 10000) / 10000 }

function distancePointToLine(px, py, x1, y1, x2, y2) {
  const dx = x2 - x1
  const dy = y2 - y1
  const lengthSq = dx * dx + dy * dy
  if (!lengthSq) return Math.hypot(px - x1, py - y1)
  let t = ((px - x1) * dx + (py - y1) * dy) / lengthSq
  t = Math.max(0, Math.min(1, t))
  return Math.hypot(px - (x1 + t * dx), py - (y1 + t * dy))
}

function moveVia(model, oldX, oldY, newX, newY) {
  const eps = 0.01
  for (const item of model.pcb.items) {
    if (item.t === 'via' && Math.abs(item.x - oldX) < eps && Math.abs(item.y - oldY) < eps) { item.x = newX; item.y = newY }
    if (item.t === 'line') {
      if (Math.abs(item.x1 - oldX) < eps && Math.abs(item.y1 - oldY) < eps) { item.x1 = newX; item.y1 = newY }
      if (Math.abs(item.x2 - oldX) < eps && Math.abs(item.y2 - oldY) < eps) { item.x2 = newX; item.y2 = newY }
    }
    if (item.t === 'arc') {
      if (Math.abs(item.sx - oldX) < eps && Math.abs(item.sy - oldY) < eps) { item.sx = newX; item.sy = newY }
      if (Math.abs(item.ex - oldX) < eps && Math.abs(item.ey - oldY) < eps) { item.ex = newX; item.ey = newY }
    }
  }
}

function movePoint(model, oldX, oldY, newX, newY) {
  const eps = 0.01
  for (const item of model.pcb.items) {
    if (item.t === 'line') {
      if (Math.abs(item.x1 - oldX) < eps && Math.abs(item.y1 - oldY) < eps) { item.x1 = newX; item.y1 = newY }
      if (Math.abs(item.x2 - oldX) < eps && Math.abs(item.y2 - oldY) < eps) { item.x2 = newX; item.y2 = newY }
    }
    if (item.t === 'arc') {
      if (Math.abs(item.sx - oldX) < eps && Math.abs(item.sy - oldY) < eps) { item.sx = newX; item.sy = newY }
      if (Math.abs(item.ex - oldX) < eps && Math.abs(item.ey - oldY) < eps) { item.ex = newX; item.ey = newY }
    }
  }
}

function state(model) {
  const dfm = checkDfm(model).items
  const pcb = checkPcb(model)
  return {
    dfmWarnings: dfm.filter((item) => item.level === 'warn').length,
    dfmErrors: dfm.filter((item) => item.level === 'error').length,
    pcbErrors: pcb.summary.error,
    airwires: (pcb.airwires || []).length,
    dfm,
  }
}

function scoreState(model) {
  const s = state(model)
  return { dfmWarnings: s.dfmWarnings, dfmErrors: s.dfmErrors, pcbErrors: s.pcbErrors, airwires: s.airwires }
}

function repairPowerWidths(model, log, ops) {
  const warnings = checkDfm(model).items.filter((item) => item.rule === 'power-trace-width')
  let changed = 0
  for (const warning of warnings) {
    const match = /低于建议的\s*([0-9.]+)\s*mm/.exec(String(warning.detail || ''))
    const net = warning.location && warning.location.net
    const target = match ? Number(match[1]) : 0
    if (!net || !(target > 0)) continue
    const widths = []
    for (const trace of model.pcb.items) {
      if (trace.t !== 'line' && trace.t !== 'arc') continue
      if (String(trace.net || '') !== String(net)) continue
      if (Number(trace.width) < target - 1e-9) { widths.push(Number(trace.width)); trace.width = target; changed++ }
    }
    if (widths.length) {
      ops.push({ type: 'widen', net, target })
      log.push('加宽 ' + net + '：' + widths.length + ' 段 -> ' + target + ' mm（原最窄 ' + Math.min(...widths) + ' mm）')
    }
  }
  return changed
}

function viaCandidateFor(model, warning, radius) {
  const location = warning.location || {}
  let via = null
  let bestDist = Infinity
  for (const candidate of model.pcb.items) {
    if (candidate.t !== 'via') continue
    if (location.net && candidate.net && candidate.net !== location.net) continue
    const dist = Math.hypot(candidate.x - location.x, candidate.y - location.y)
    if (dist < bestDist) { bestDist = dist; via = candidate }
  }
  if (!via || bestDist > 2) return null
  const before = scoreState(model)
  const base = { x: via.x, y: via.y }
  let best = null
  for (let dx = -radius; dx <= radius + 1e-9; dx += 0.25) {
    for (let dy = -radius; dy <= radius + 1e-9; dy += 0.25) {
      if (!dx && !dy) continue
      const nx = round(base.x + dx); const ny = round(base.y + dy)
      moveVia(model, base.x, base.y, nx, ny)
      const s = scoreState(model)
      const ok = s.dfmErrors === 0 && s.pcbErrors === 0 && s.airwires === 0 && s.dfmWarnings < before.dfmWarnings
      if (ok && (!best || s.dfmWarnings < best.dfmWarnings || (s.dfmWarnings === best.dfmWarnings && Math.hypot(dx, dy) < Math.hypot(best.dx, best.dy)))) best = { dx, dy, nx, ny, ...s }
      moveVia(model, nx, ny, base.x, base.y)
    }
  }
  return best ? { via, base, best } : null
}

function repairViaClearance(model, log, ops) {
  let changed = 0
  for (let attempt = 0; attempt < 8; attempt++) {
    const warnings = checkDfm(model).items.filter((item) => item.rule === 'via-pad-solder-wicking' || item.rule === 'via-in-pad')
    if (!warnings.length) break
    let did = false
    for (const warning of warnings) {
      let result = viaCandidateFor(model, warning, 2)
      if (!result) result = viaCandidateFor(model, warning, 4)
      if (!result) continue
      const { via, base, best } = result
      moveVia(model, base.x, base.y, best.nx, best.ny)
      ops.push({ type: 'move', ox: base.x, oy: base.y, nx: best.nx, ny: best.ny })
      log.push('移动过孔 ' + base.x + ',' + base.y + ' -> ' + best.nx + ',' + best.ny + '（' + via.net + '）')
      changed++; did = true; break
    }
    if (!did) break
  }
  return changed
}

function repairTraceNudges(model, log, ops) {
  let changed = 0
  for (let attempt = 0; attempt < 8; attempt++) {
    const warnings = checkDfm(model).items.filter((item) => item.rule === 'trace-pad-solder-clearance')
    if (!warnings.length) break
    let did = false
    for (const warning of warnings) {
      const location = warning.location || {}
      const traces = model.pcb.items.filter((item) => item.t === 'line' && String(item.net || '') === String(location.net || ''))
      const points = []
      for (const trace of traces) {
        if (distancePointToLine(location.x, location.y, trace.x1, trace.y1, trace.x2, trace.y2) > 1.5) continue
        points.push([trace.x1, trace.y1], [trace.x2, trace.y2])
      }
      const unique = [...new Map(points.map((p) => [p.map(round).join(','), p])).values()]
      const before = scoreState(model)
      let best = null
      for (const [px, py] of unique) {
        for (let dx = -0.3; dx <= 0.301; dx += 0.1) {
          for (let dy = -0.3; dy <= 0.301; dy += 0.1) {
            if (!dx && !dy) continue
            const nx = round(px + dx); const ny = round(py + dy)
            movePoint(model, px, py, nx, ny)
            const s = scoreState(model)
            if (s.dfmErrors === 0 && s.pcbErrors === 0 && s.airwires === 0 && s.dfmWarnings < before.dfmWarnings) {
              if (!best || s.dfmWarnings < best.dfmWarnings || (s.dfmWarnings === best.dfmWarnings && Math.hypot(dx, dy) < Math.hypot(best.dx, best.dy))) best = { px, py, nx, ny, ...s }
            }
            movePoint(model, nx, ny, px, py)
          }
        }
      }
      if (best) {
        movePoint(model, best.px, best.py, best.nx, best.ny)
        ops.push({ type: 'move', ox: best.px, oy: best.py, nx: best.nx, ny: best.ny })
        log.push('轻移走线拐点 ' + best.px + ',' + best.py + ' -> ' + best.nx + ',' + best.ny)
        changed++; did = true; break
      }
    }
    if (!did) break
  }
  return changed
}

function applyTextEdits(boardText, ops) {
  const lines = boardText.split('\n')
  for (const op of ops) {
    if (op.type === 'widen') {
      for (let i = 0; i < lines.length; i++) {
        if (!/\(segment |\(arc /.test(lines[i])) continue
        if (!lines[i].includes('(net "' + op.net + '")')) continue
        lines[i] = lines[i].replace(/\(width ([0-9.]+)\)/, (match, width) => Number(width) < op.target - 1e-9 ? '(width ' + Number(op.target).toFixed(4) + ')' : match)
      }
    } else if (op.type === 'move') {
      const oldX = Number(op.ox).toFixed(4); const oldY = Number(op.oy).toFixed(4)
      const newX = Number(op.nx).toFixed(4); const newY = Number(op.ny).toFixed(4)
      for (let i = 0; i < lines.length; i++) {
        if (!/\(segment |\(via |\(arc /.test(lines[i])) continue
        if (!lines[i].includes(oldX + ' ' + oldY)) continue
        lines[i] = lines[i].split(oldX + ' ' + oldY).join(newX + ' ' + newY)
      }
    }
  }
  return lines.join('\n')
}

export async function runDrcRepairLoop(args, runCtx) {
  const workspace = path.resolve(runCtx.workspacePath || '')
  const contractPath = path.resolve(workspace, String(args.contract || ''))
  if (!fs.existsSync(contractPath)) throw new Error('合同不存在：' + args.contract)
  const contract = JSON.parse(fs.readFileSync(contractPath, 'utf8'))
  const candidateTarget = resolveProjectTarget(workspace, args.candidate)
  const candidateBoard = boardOf(candidateTarget)
  const label = String(args.name || (path.basename(candidateTarget.dir) + '-repaired')).replace(/[\\/:*?"<>|]/g, '-')
  const outDir = path.join(workspace, 'pcb', 'repair-runs', label)
  copyBoardDir(candidateTarget.dir, outDir)
  const outBoard = path.join(outDir, path.basename(candidateBoard))
  const originalText = fs.readFileSync(outBoard, 'utf8')
  const model = loadProjectModel(resolveProjectTarget(outDir, outBoard), {})
  const start = state(model)
  const initialErrors = start.dfmErrors + start.pcbErrors
  const log = ['初始：DFM 警告 ' + start.dfmWarnings + ' / 铜检查错误 ' + initialErrors + ' / 飞线 ' + start.airwires]
  const ops = []
  const maxRounds = Math.max(1, Math.min(20, Number(args.maxRounds) || 6))

  for (let roundIndex = 1; roundIndex <= maxRounds; roundIndex++) {
    const before = state(model)
    const roundLog = []
    const widenCount = repairPowerWidths(model, roundLog, ops)
    const viaCount = repairViaClearance(model, roundLog, ops)
    const traceCount = repairTraceNudges(model, roundLog, ops)
    if (!widenCount && !viaCount && !traceCount) break
    for (const line of roundLog) log.push('第 ' + roundIndex + ' 轮：' + line)
    const after = state(model)
    if (after.dfmErrors + after.pcbErrors > before.dfmErrors + before.pcbErrors) throw new Error('自动修复引入了新错误，已停止：' + log.join('；'))
  }

  const final = state(model)
  const newText = applyTextEdits(originalText, ops)
  fs.writeFileSync(outBoard, newText, 'utf8')
  const reloaded = loadProjectModel(resolveProjectTarget(outDir, outBoard), {})
  const reloadedState = state(reloaded)

  const gate = await runCandidateGate({ candidate: outDir, contract: contractPath, baseline: args.baseline }, runCtx)
  const reportPath = path.join(outDir, 'DRC自动修复循环.md')
  const lines = ['# DRC 自动修复循环', '', '- 候选：' + path.relative(workspace, candidateBoard).split(path.sep).join('/'), '- 修复后：' + path.relative(workspace, outBoard).split(path.sep).join('/'), '', '## 过程', '']
  for (const entry of log) lines.push('- ' + entry)
  lines.push('', '## 结束状态', '')
  lines.push('- DFM 警告：' + final.dfmWarnings + '；错误：' + (final.dfmErrors + final.pcbErrors) + '；飞线：' + final.airwires)
  lines.push('- 重载核对：DFM 警告 ' + reloadedState.dfmWarnings + '；错误 ' + (reloadedState.dfmErrors + reloadedState.pcbErrors))
  lines.push('- 采用门禁：' + gate.resultMeta.decision + (gate.resultMeta.reasons.length ? '（' + gate.resultMeta.reasons.join('；') + '）' : ''))
  lines.push('', '采用判定详见同目录 候选采用判定.md。')
  fs.writeFileSync(reportPath, lines.join('\n') + '\n', 'utf8')
  return {
    ok: true,
    output: lines.join('\n'),
    deliverables: [{ path: reportPath, name: path.basename(reportPath), description: 'DRC 自动修复循环报告' }, { path: outBoard, name: path.basename(outBoard), description: '修复后候选板' }],
    deliverable: reportPath,
    resultMeta: { initialWarnings: start.dfmWarnings, finalWarnings: final.dfmWarnings, errors: final.dfmErrors + final.pcbErrors, airwires: final.airwires, decision: gate.resultMeta.decision, gateMeta: gate.resultMeta, reportPath, outBoard },
  }
}

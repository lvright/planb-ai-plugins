/**
 * 「制造」页：加工计划摘要、装配/出图耗时与干涉检查。
 *
 * 只消费 decode.js 收敛后的 scene.manufacturing：零件/孔/冷却/浇口来自扁平摘要，
 * interference 为宿主内联的逐对明细；旧 .mold 没有明细时回退到计数并提示重新生成。
 * 页面不请求宿主 HTTP，也不读 3d/ 目录下的旁路文件。
 */
import React from 'react'
import {
  DETAIL_LABELS,
  formatDurationMs,
  formatMm,
  formatNumber,
  formatVolumeMm3,
} from './decode.js'

const ICONS = {
  factory: (
    <>
      <path d="M3 20V9l6 3V9l6 3V5h6v15H3Z" />
      <path d="M7 20v-4M12 20v-4M17 20v-4" />
    </>
  ),
  alert: (
    <>
      <path d="M12 3 2.8 20h18.4L12 3Z" />
      <path d="M12 9v5M12 17v.4" />
    </>
  ),
  check: <path d="M20 6 9 17l-5-5" />,
  clock: (
    <>
      <circle cx="12" cy="12" r="9" />
      <path d="M12 7v5l3.5 2" />
    </>
  ),
  sheet: (
    <>
      <rect x="4" y="3" width="16" height="18" rx="2" />
      <path d="M8 8h8M8 12h8M8 16h5" />
    </>
  ),
  cae: (
    <>
      <path d="M9 3h6M10 3v6l-5 9a2 2 0 0 0 1.7 3h10.6a2 2 0 0 0 1.7-3l-5-9V3" />
      <path d="M7.5 15h9" />
    </>
  ),
}

function Icon({ name, size = 13 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      {ICONS[name] || ICONS.alert}
    </svg>
  )
}

function SectionHead({ title, sub, side }) {
  return (
    <div className="fmold-section-head">
      <h3 className="fmold-section-title">{title}</h3>
      {sub ? <span className="fmold-section-sub">{sub}</span> : null}
      {side ? <span className="fmold-section-side">{side}</span> : null}
    </div>
  )
}

function dash(value) {
  const source = typeof value === 'string' ? value.trim() : ''
  return source === '' ? '—' : source
}

function StatCard({ label, value, sub, tone }) {
  return (
    <div className="fmold-stat">
      <span className="fmold-stat-label">{label}</span>
      <span className={'fmold-stat-value' + (tone ? ' ' + tone : '')}>{value}</span>
      {sub ? <span className="fmold-stat-sub">{sub}</span> : null}
    </div>
  )
}

function TimingBreakdown({ items }) {
  if (!items || items.length === 0) return null
  return (
    <div className="fmold-mfg-breakdown">
      {items.map((item) => (
        <span className="fmold-mfg-chip" key={item.key}>
          <span>{item.label}</span>
          <b>{formatDurationMs(item.ms)}</b>
        </span>
      ))}
    </div>
  )
}

function TimingCard({ manufacturing }) {
  const timings = manufacturing.timings
  return (
    <div className="fmold-section" style={{ marginBottom: 0 }}>
      <SectionHead title="装配与出图耗时" sub="宿主实测" />
      <div className="fmold-card fmold-card-pad">
        {timings ? (
          <div className="fmold-mfg-timing">
            <div className="fmold-mfg-timing-row">
              <span className="fmold-mfg-timing-label">3D 装配</span>
              <span className="fmold-mfg-timing-value">{formatDurationMs(timings.assemblyMs)}</span>
            </div>
            <TimingBreakdown items={timings.assemblyItems} />
            <div className="fmold-mfg-timing-row">
              <span className="fmold-mfg-timing-label">2D 出图</span>
              <span className="fmold-mfg-timing-value">{formatDurationMs(timings.drawingsMs)}</span>
            </div>
            <TimingBreakdown items={timings.drawingItems} />
            {timings.totalMs !== null ? (
              <div className="fmold-mfg-timing-total">
                <span>合计</span>
                <b>{formatDurationMs(timings.totalMs)}</b>
              </div>
            ) : null}
          </div>
        ) : (
          <div className="fmold-muted" style={{ fontSize: 11.5 }}>
            方案未内联装配/出图耗时（旧版 .mold）；重新生成 detail=machining 后可见。
          </div>
        )}
      </div>
    </div>
  )
}

function DrawingsCard({ manufacturing, scene }) {
  const drawingCount = manufacturing.drawings && manufacturing.drawings.sheets > 0
    ? manufacturing.drawings.sheets
    : scene.drawings.length
  const dimCount = manufacturing.drawings ? manufacturing.drawings.dimensionEntities : 0
  return (
    <div className="fmold-section" style={{ marginBottom: 0 }}>
      <SectionHead title="加工图" sub={drawingCount > 0 ? drawingCount + ' 张' : ''} />
      <div className="fmold-card fmold-card-pad">
        <div className="fmold-kv">
          <div className="fmold-kv-row">
            <span className="fmold-kv-label">图纸张数</span>
            <span className="fmold-kv-value">{drawingCount > 0 ? formatNumber(drawingCount, 0) + ' 张' : '—'}</span>
          </div>
          <div className="fmold-kv-row">
            <span className="fmold-kv-label">尺寸标注</span>
            <span className="fmold-kv-value">{dimCount > 0 ? formatNumber(dimCount, 0) + ' 个' : '—'}</span>
          </div>
          <div className="fmold-kv-row">
            <span className="fmold-kv-label">干涉判据</span>
            <span className="fmold-kv-value">最小距离 / 重叠体积</span>
          </div>
        </div>
        {scene.drawings.length > 0 ? (
          <div className="fmold-mfg-drawings">
            {scene.drawings.slice(0, 5).map((sheet) => (
              <span className="fmold-tag" key={sheet.id} title={sheet.sheetSize ? '图幅 ' + sheet.sheetSize : ''}>
                {sheet.title}
              </span>
            ))}
          </div>
        ) : (
          <div className="fmold-muted" style={{ fontSize: 11.5, marginTop: 6 }}>方案没有内联图纸；2D 图纸以 drawings/ 下的 DXF/SVG/PDF 为准。</div>
        )}
      </div>
    </div>
  )
}

function InterferenceBadge({ unexpected }) {
  if (unexpected > 0) {
    return (
      <span className="fmold-badge is-bad">
        <Icon name="alert" size={11} />发现 {unexpected} 处非预期干涉
      </span>
    )
  }
  return (
    <span className="fmold-badge is-ok">
      <Icon name="check" size={11} />干涉检查通过
    </span>
  )
}

function UnexpectedTable({ interference }) {
  const unexpected = interference.unexpected
  // 旧版装配报告只写 A/B 与最小距离；缺失字段显示破折号，并说明重新生成后才有完整判据。
  const sparse = unexpected.every((pair) => !pair.kind && !pair.reason && !pair.tolerance)
  return (
    <>
      <div className="fmold-table-scroll">
      <table className="fmold-table fmold-interference-table">
        <thead>
          <tr>
            <th className="is-num" style={{ width: 38 }}>序号</th>
            <th>A 零件</th>
            <th>B 零件</th>
            <th>类型</th>
            <th>原因</th>
            <th className="is-num">最小距离</th>
            <th className="is-num">重叠体积</th>
            <th className="is-num">允许偏差</th>
          </tr>
        </thead>
        <tbody>
          {unexpected.map((pair, index) => (
            <tr key={(pair.a || 'a') + '-' + (pair.b || 'b') + '-' + index}>
              <td className="is-num">{formatNumber(index + 1, 0)}</td>
              <td className="is-strong">{dash(pair.aName || pair.a)}</td>
              <td>{dash(pair.bName || pair.b)}</td>
              <td>{dash(pair.kindLabel || pair.kind)}</td>
              <td className="fmold-interference-reason" title={pair.reasonText || pair.reason}>{dash(pair.reasonText || pair.reason)}</td>
              <td className="is-num">{pair.minDistMm === null ? '—' : formatMm(pair.minDistMm, 3)}</td>
              <td className="is-num">{pair.overlapMm3 === null ? '—' : formatVolumeMm3(pair.overlapMm3)}</td>
              <td className="is-num">{dash(pair.tolerance)}</td>
            </tr>
          ))}
        </tbody>
      </table>
      </div>
      {sparse ? (
        <div className="fmold-table-empty">
          当前报告的非预期干涉只记录 A/B 零件与最小距离（旧版报告未写类型/原因/允许偏差）；重新生成 detail=machining 后可见完整判据。
        </div>
      ) : null}
    </>
  )
}

function InterferenceCard({ manufacturing, interference, unexpected, expected, pairs }) {
  const hasPairs = Boolean(interference)
  const warn = unexpected > 0
  return (
    <div className="fmold-section" data-mold-interference="1">
      <SectionHead
        title="干涉检查"
        sub={hasPairs ? '逐对最小距离 / 重叠体积' : '仅内联汇总计数'}
        side={<InterferenceBadge unexpected={unexpected} />}
      />
      <div className={'fmold-card fmold-interference' + (warn ? ' is-warn' : '')}>
        <div className="fmold-interference-summary">
          <div className="fmold-interference-count">
            <span className="fmold-interference-count-label">检查对数</span>
            <b>{formatNumber(pairs, 0)}</b>
          </div>
          <div className="fmold-interference-count">
            <span className="fmold-interference-count-label">预期接触</span>
            <b>{formatNumber(expected, 0)}</b>
          </div>
          <div className={'fmold-interference-count' + (warn ? ' is-bad' : '')}>
            <span className="fmold-interference-count-label">非预期干涉</span>
            <b>{formatNumber(unexpected, 0)}</b>
          </div>
          {interference && interference.elapsedMs !== null ? (
            <div className="fmold-interference-count">
              <span className="fmold-interference-count-label">检查耗时</span>
              <b>{formatDurationMs(interference.elapsedMs)}</b>
            </div>
          ) : null}
          {interference && interference.limitedDistancePairs !== null ? (
            <span className="fmold-mfg-chip" title="重叠体积探测有时间预算，超出预算的配合对只做最小距离检查">
              <span>仅距离检查</span><b>{formatNumber(interference.limitedDistancePairs, 0)} 对</b>
            </span>
          ) : null}
          {interference && interference.overlapProbedPairs !== null ? (
            <span className="fmold-mfg-chip">
              <span>重叠体积探测</span><b>{formatNumber(interference.overlapProbedPairs, 0)} 对</b>
            </span>
          ) : null}
        </div>

        <div className="fmold-interference-criterion">
          <span className="fmold-interference-criterion-label">判据</span>
          <span>{interference && interference.criterion ? interference.criterion : '以装配报告 interference.summary.criterion 为准；当前方案未内联判据文本。'}</span>
        </div>

        {hasPairs ? (
          unexpected > 0 ? (
            <UnexpectedTable interference={interference} />
          ) : (
            <div className="fmold-interference-ok">
              <Icon name="check" size={13} />
              <span>未发现非预期干涉：共 {formatNumber(pairs, 0)} 对检查，{formatNumber(expected, 0)} 对为预期接触。</span>
            </div>
          )
        ) : (
          <div className={'fmold-note' + (warn ? ' is-danger' : '')}>
            <Icon name={warn ? 'alert' : 'clock'} size={13} />
            <span>
              旧方案未包含 pair 明细，仅能显示干涉汇总计数（
              {formatNumber(pairs, 0)} 对 / 预期 {formatNumber(expected, 0)} / 非预期 {formatNumber(unexpected, 0)}）。
              请用 mold_scheme_generate 重新生成 detail=machining 方案后查看 A/B 零件、原因、最小距离与公差。
            </span>
          </div>
        )}

        {hasPairs && interference.skippedUnexpected > 0 ? (
          <div className="fmold-table-empty">
            有 {interference.skippedUnexpected} 条非预期记录缺少 A/B 零件名，已省略；完整数据见 3d/assembly-report.json。
          </div>
        ) : null}

        {hasPairs && unexpected > 0 && interference.expectedContacts.length > 0 ? (
          <div className="fmold-interference-expect">
            另有 {formatNumber(interference.expectedContacts.length, 0)} 对预期接触（如板叠、镶件沉台、导柱导套），未逐条展开。
          </div>
        ) : null}
      </div>
    </div>
  )
}

/** P1 机构校核卡：滑块/斜顶/热流道/冷却数量、行程、间隙与逐项校核；缺失时降级。 */
function MechanismCard({ validation }) {
  if (!validation) {
    return (
      <div className="fmold-section" data-mold-mechanism="0">
        <SectionHead title="机构校核" sub="滑块 / 斜顶 / 热流道 / 冷却" side={<span className="fmold-badge is-warn">未包含</span>} />
        <div className="fmold-card fmold-card-pad">
          <div className="fmold-note">
            <Icon name="clock" size={13} />
            <span>当前方案没有内联机构校核（示意级或旧版 .mold）。用 detail=machining 重新生成后可见滑块/斜顶/热流道/冷却及全行程间隙校核；机构几何仍以 3D/图纸为准。</span>
          </div>
        </div>
      </div>
    )
  }
  const summary = validation.summary || { pass: 0, warn: 0, fail: 0 }
  const checks = Array.isArray(validation.checks) ? validation.checks : []
  const mechanism = validation.mechanism || {}
  const statusLabel = { pass: '通过', warn: '警告', fail: '失败' }
  const statusIcon = { pass: 'check', warn: 'alert', fail: 'alert' }
  const sliderStrokes = Array.isArray(mechanism.sliderStrokeMm) ? mechanism.sliderStrokeMm : []
  const lifterStrokes = Array.isArray(mechanism.lifterStrokeMm) ? mechanism.lifterStrokeMm : []
  const minClearance = mechanism.minSliderClearanceMm
  const tone = minClearance !== null && minClearance !== undefined && minClearance < 0.5 ? 'is-bad' : undefined
  const badgeTone = summary.fail > 0 ? 'is-bad' : (summary.warn > 0 ? 'is-warn' : 'is-ok')
  return (
    <div
      className="fmold-section fmold-mechanism"
      data-mold-mechanism="1"
      data-slider-count={mechanism.sliderCount || 0}
      data-lifter-count={mechanism.lifterCount || 0}
      data-nozzle-count={mechanism.nozzleCount || 0}
      data-circuit-count={mechanism.circuitCount || 0}
      data-baffle-count={mechanism.baffleCount || 0}
      data-min-clearance={minClearance === null || minClearance === undefined ? '' : minClearance}
    >
      <SectionHead
        title="机构校核"
        sub="滑块 / 斜顶 / 热流道 / 冷却 · 行程 / 角度 / 同轴 / 间隙 / BOM"
        side={<span className={'fmold-badge ' + (summary.fail > 0 ? 'is-bad' : (summary.warn > 0 ? 'is-warn' : 'is-ok'))}>{summary.fail > 0 ? '有失败项' : (summary.warn > 0 ? '有警告项' : '全部通过')}</span>}
      />
      <div className="fmold-card fmold-validation">
        <div className="fmold-cards fmold-mfg-cards">
          <StatCard label="滑块" value={formatNumber(mechanism.sliderCount, 0) + ' 组'} sub={sliderStrokes.length > 0 ? '行程 ' + sliderStrokes.map((value) => formatNumber(value, 1)).join(' / ') + ' mm' : '未触发/无数据'} />
          <StatCard label="斜顶" value={formatNumber(mechanism.lifterCount, 0) + ' 组'} sub={lifterStrokes.length > 0 ? '行程 ' + lifterStrokes.map((value) => formatNumber(value, 1)).join(' / ') + ' mm' : '未触发/无数据'} />
          <StatCard label="斜导柱" value={formatNumber(mechanism.anglePinCount, 0) + ' 支'} sub="角度 12–20°" />
          <StatCard label="热流道" value={mechanism.hotRunner ? formatNumber(mechanism.nozzleCount, 0) + ' 喷嘴' : '冷流道'} sub={mechanism.hotRunner ? '阀针 ' + formatNumber(mechanism.valvePinCount, 0) + ' 支 · 偏心 ' + formatNumber(mechanism.minNozzleCoaxialMm, 3) + ' mm' : '未配置热喷嘴'} />
          <StatCard label="冷却机构" value={formatNumber(mechanism.circuitCount, 0) + ' 回路'} sub={'隔水片 ' + formatNumber(mechanism.baffleCount, 0) + ' · 喷泉管 ' + formatNumber(mechanism.bubblerCount, 0) + ' · 集水块 ' + formatNumber(mechanism.junctionBlockCount, 0)} />
          <StatCard label="全行程最小间隙" value={minClearance === null || minClearance === undefined ? '—' : formatNumber(minClearance, 3) + ' mm'} sub="要求 ≥ 0.5 mm" tone={tone} />
          <StatCard label="机构 BOM / 校核" value={formatNumber(checks.length, 0) + ' 项'} sub={'通过 ' + formatNumber(summary.pass, 0) + ' · 警告 ' + formatNumber(summary.warn, 0) + ' · 失败 ' + formatNumber(summary.fail, 0)} />
        </div>
        <div className="fmold-validation-summary">
          <span className="fmold-validation-chip is-ok">通过 <b>{formatNumber(summary.pass, 0)}</b></span>
          <span className="fmold-validation-chip is-warn">警告 <b>{formatNumber(summary.warn, 0)}</b></span>
          <span className="fmold-validation-chip is-bad">失败 <b>{formatNumber(summary.fail, 0)}</b></span>
          {validation.note ? <span className="fmold-validation-note">{validation.note}</span> : null}
        </div>
        {checks.length > 0 ? (
          <div className="fmold-table-scroll">
            <table className="fmold-table fmold-validation-table fmold-mechanism-table">
              <thead>
                <tr>
                  <th>检查项</th>
                  <th>状态</th>
                  <th>结果 / 依据</th>
                </tr>
              </thead>
              <tbody>
                {checks.map((check, index) => (
                  <tr key={(check.id || 'check') + '-' + index}>
                    <td className="is-strong">{check.label}</td>
                    <td>
                      <span className={'fmold-badge ' + (check.status === 'pass' ? 'is-ok' : (check.status === 'fail' ? 'is-bad' : 'is-warn'))}>
                        <Icon name={statusIcon[check.status] || 'alert'} size={10} />
                        {statusLabel[check.status] || check.status}
                      </span>
                    </td>
                    <td>{dash(check.detail)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="fmold-muted" style={{ fontSize: 11.5, padding: '8px 12px' }}>机构校核没有逐项记录；请重新生成 machining 方案。</div>
        )}
      </div>
    </div>
  )
}

/** P2 CAE 卡：CalculiX 热-弹性结果与 openInjMoldSim/OpenFOAM case 状态；无数据不渲染。 */
function CaeCard({ cae }) {
  if (!cae) return null
  const calcStatus = cae.calculixStatus || cae.status || ''
  const openfoamStatus = cae.openfoamStatus || ''
  const openfoamMissing = openfoamStatus === 'solver-missing' || cae.openfoamSolverFound !== true
  const hasResults = cae.runExecuted === true && (cae.maxDisplacementMm !== null || cae.maxVonMisesMPa !== null)
  const temperature = cae.temperatureRangeC || {}
  const tempText = temperature.min !== null && temperature.min !== undefined && temperature.max !== null && temperature.max !== undefined
    ? formatNumber(temperature.min, 0) + '–' + formatNumber(temperature.max, 0) + ' °C'
    : '—'
  const calcLabel = calcStatus === 'completed'
    ? '已实跑'
    : calcStatus === 'solver-missing'
      ? '无求解器'
      : calcStatus === 'solver-failed'
        ? '求解失败'
        : calcStatus === 'exported'
          ? '仅导出'
          : (calcStatus || '—')
  const openfoamLabel = openfoamMissing ? 'solver-missing' : (openfoamStatus === 'completed' ? '已实跑' : '仅导出')
  const process = cae.process || {}
  const material = cae.material || {}
  return (
    <div
      className="fmold-section fmold-cae"
      data-cae="1"
      data-cae-status={cae.status || ''}
      data-cae-calculix-status={calcStatus}
      data-cae-openfoam-status={openfoamStatus}
      data-cae-max-disp={cae.maxDisplacementMm === null || cae.maxDisplacementMm === undefined ? '' : cae.maxDisplacementMm}
      data-cae-max-von={cae.maxVonMisesMPa === null || cae.maxVonMisesMPa === undefined ? '' : cae.maxVonMisesMPa}
      data-cae-nodes={cae.nodeCount || 0}
      data-cae-elements={cae.elementCount || 0}
      data-cae-mesh-mm={cae.meshSizeMm === null || cae.meshSizeMm === undefined ? '' : cae.meshSizeMm}
      data-cae-run-executed={cae.runExecuted ? '1' : '0'}
      data-cae-case={cae.caseDir || ''}
    >
      <SectionHead
        title="CAE 分析（研究级）"
        sub="CalculiX 热-弹性趋势 · openInjMoldSim/OpenFOAM case"
        side={<span className={'fmold-badge ' + (hasResults ? 'is-ok' : 'is-warn')}>{hasResults ? '已解析结果' : '未实跑 / 无结果'}</span>}
      />
      <div className="fmold-card fmold-card-pad">
        <div className="fmold-cards fmold-mfg-cards">
          <StatCard
            label="CalculiX"
            value={calcLabel}
            sub={cae.solverFound ? (cae.solverPath || 'ccx') + (cae.solverVersion ? ' ' + cae.solverVersion : '') : '未探测到 ccx'}
            tone={calcStatus === 'solver-failed' ? 'is-bad' : undefined}
          />
          <StatCard
            label="网格"
            value={formatNumber(cae.nodeCount, 0) + ' 节点'}
            sub={formatNumber(cae.elementCount, 0) + ' 单元 ' + (cae.elementType || 'C3D4') + (cae.meshSizeMm !== null && cae.meshSizeMm !== undefined ? ' · ' + formatNumber(cae.meshSizeMm, 1) + ' mm' : '')}
          />
          <StatCard
            label="最大位移"
            value={hasResults && cae.maxDisplacementMm !== null && cae.maxDisplacementMm !== undefined ? formatMm(cae.maxDisplacementMm, 4) : '—'}
            sub={hasResults ? '解析自 .dat/.frd' : '未实跑 / 解析失败'}
          />
          <StatCard
            label="最大 von Mises"
            value={hasResults && cae.maxVonMisesMPa !== null && cae.maxVonMisesMPa !== undefined ? formatNumber(cae.maxVonMisesMPa, 2) + ' MPa' : '—'}
            sub="简化热-弹性趋势"
          />
          <StatCard
            label="节点温度"
            value={tempText}
            sub={process.temperatureDropK !== null && process.temperatureDropK !== undefined ? '温降 ' + formatNumber(process.temperatureDropK, 0) + ' K' : '未记录'}
          />
          <StatCard
            label="openInjMoldSim"
            value={openfoamLabel}
            sub={openfoamMissing ? '未安装，仅导出 case' : (cae.caseDir || 'case 已导出')}
            tone={openfoamStatus === 'solver-failed' ? 'is-bad' : undefined}
          />
        </div>
        {openfoamMissing ? (
          <div className="fmold-note fmold-cae-note">
            <Icon name="alert" size={13} />
            <span>未安装 openInjMoldSim/OpenFOAM：已导出 case 骨架但未实跑，不提供填充/保压/冷却仿真数值；安装求解器后可用 cae/openfoam 下的 run-openfoam.sh 运行并复核。</span>
          </div>
        ) : null}
        {!hasResults ? (
          <div className="fmold-note fmold-cae-note">
            <Icon name="clock" size={13} />
            <span>CalculiX 未产生可解析结果（run=false、未探测到 ccx 或解析失败）：卡片如实显示未实跑，不提供仿真数值。</span>
          </div>
        ) : null}
        {cae.files && cae.files.length > 0 ? (
          <div className="fmold-cae-files">
            {cae.files.slice(0, 10).map((file) => <code className="fmold-cae-file" key={file}>{file}</code>)}
          </div>
        ) : null}
        <div className="fmold-cae-boundary">
          研究级 / 非产线签核：材料 {cae.materialId || material.materialId || 'ABS'} 为目录参考值，温度场、约束与网格均为简化设置；结果仅用于趋势判断，需专业 CAE 工程师复核，不能替代 Moldflow/Moldex3D 或产线签核。
          {material.youngMPa !== null && material.youngMPa !== undefined && Number(material.youngMPa) > 0 ? ' 材料参数 E=' + formatNumber(material.youngMPa, 0) + ' MPa / ν=' + formatNumber(material.poisson, 2) + '。' : ''}
        </div>
      </div>
    </div>
  )
}

/** 制造数据缺失：示意级方案或旧版 .mold 都走这里，说明原因与下一步。 */
function ManufacturingEmpty({ scene }) {
  const schematic = scene.detail === 'schematic'
  return (
    <div className="fmold-mfg" data-mold-panel="manufacturing" data-manufacturing="0">
      <div className="fmold-empty">
        <div className="fmold-empty-icon" aria-hidden="true"><Icon name="factory" size={18} /></div>
        <div className="fmold-empty-title">方案未包含制造数据</div>
        <div className="fmold-empty-desc">
          {schematic
            ? '当前是示意级方案（detail=schematic），只含示意装配与示意图纸，没有加工计划、孔系与干涉检查。'
            : '当前 .mold 没有内联 manufacturing 摘要（旧版生成或宿主未提供）：无法展示加工计划、装配耗时与干涉检查。'}
        </div>
        <div className="fmold-empty-action">
          下一步：用 mold_scheme_generate 指定 detail=machining 重新生成方案，再打开新的 .mold 预览。
        </div>
      </div>
    </div>
  )
}

/** P0 结构校核卡：板叠/啮合/行程/弹簧/BOM。 */
function ValidationCard({ validation }) {
  if (!validation) return null
  const summary = validation.summary || { pass: 0, warn: 0, fail: 0 }
  const checks = Array.isArray(validation.checks) ? validation.checks : []
  const statusLabel = { pass: '通过', warn: '警告', fail: '失败' }
  const statusIcon = { pass: 'check', warn: 'alert', fail: 'alert' }
  return (
    <div className="fmold-section" data-mold-validation="1">
      <SectionHead
        title="结构校核"
        sub="板叠 / 配合 / 啮合 / 行程 / 弹簧 / BOM 一致性"
        side={<span className={'fmold-badge ' + (summary.fail > 0 ? 'is-bad' : (summary.warn > 0 ? 'is-warn' : 'is-ok'))}>{summary.fail > 0 ? '有失败项' : (summary.warn > 0 ? '有警告项' : '全部通过')}</span>}
      />
      <div className="fmold-card fmold-validation">
        <div className="fmold-validation-summary">
          <span className="fmold-validation-chip is-ok">通过 <b>{formatNumber(summary.pass, 0)}</b></span>
          <span className="fmold-validation-chip is-warn">警告 <b>{formatNumber(summary.warn, 0)}</b></span>
          <span className="fmold-validation-chip is-bad">失败 <b>{formatNumber(summary.fail, 0)}</b></span>
          {validation.note ? <span className="fmold-validation-note">{validation.note}</span> : null}
        </div>
        <div className="fmold-table-scroll">
          <table className="fmold-table fmold-validation-table">
            <thead>
              <tr>
                <th>检查项</th>
                <th>状态</th>
                <th>结果 / 依据</th>
              </tr>
            </thead>
            <tbody>
              {checks.map((check, index) => (
                <tr key={(check.id || 'check') + '-' + index}>
                  <td className="is-strong">{check.label}</td>
                  <td>
                    <span className={'fmold-badge ' + (check.status === 'pass' ? 'is-ok' : (check.status === 'fail' ? 'is-bad' : 'is-warn'))}>
                      <Icon name={statusIcon[check.status] || 'alert'} size={10} />
                      {statusLabel[check.status] || check.status}
                    </span>
                  </td>
                  <td>{dash(check.detail)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  )
}

export function ManufacturingPanel({ scene }) {
  const manufacturing = scene.manufacturing
  if (!manufacturing) return <ManufacturingEmpty scene={scene} />
  const detailLabel = DETAIL_LABELS[manufacturing.detail] || scene.detailLabel || DETAIL_LABELS.schematic
  const interference = manufacturing.interference
  const unexpected = interference ? interference.unexpected.length : manufacturing.unexpectedInterference
  const expected = interference ? interference.expectedContacts.length : manufacturing.expectedContacts
  const pairs = interference && interference.checkedPairs > 0 ? interference.checkedPairs : manufacturing.interferencePairs
  const cae = manufacturing.cae || null
  const hasMachining = Boolean(interference || manufacturing.validation || manufacturing.mechanismValidation
    || manufacturing.timings || manufacturing.drawings
    || manufacturing.partsCount > 0 || manufacturing.solidCount > 0 || manufacturing.holes > 0
    || manufacturing.pockets > 0 || manufacturing.counterbores > 0 || manufacturing.coolingBores > 0 || manufacturing.gates > 0)
  // 只有 CAE 数据的方案（示意级或旧版 .mold）：仍显示 CAE 卡，同时明确没有加工级几何摘要，不伪造制造数据。
  if (!hasMachining) {
    if (!cae) return <ManufacturingEmpty scene={scene} />
    return (
      <section className="fmold-mfg" data-mold-panel="manufacturing" data-manufacturing="0" data-has-pairs="0" data-unexpected="0" data-expected="0" data-pairs="0" data-cae="1">
        <div className="fmold-mfg-banner">
          <span className="fmold-badge is-accent">{detailLabel}</span>
          <span className="fmold-mfg-banner-text">本方案只包含 CAE 输入包/结果摘要，没有加工级几何数据（示意级方案或旧版 .mold）。</span>
        </div>
        <CaeCard cae={cae} />
      </section>
    )
  }
  return (
    <section
      className="fmold-mfg"
      data-mold-panel="manufacturing"
      data-manufacturing="1"
      data-has-pairs={interference ? '1' : '0'}
      data-unexpected={unexpected}
      data-expected={expected}
      data-pairs={pairs}
      data-cae={cae ? '1' : '0'}
    >
      <div className="fmold-mfg-banner">
        <span className="fmold-badge is-accent">{detailLabel}</span>
        <span className="fmold-mfg-banner-text">加工计划与干涉检查来自 3d/assembly-report.json 与 machining-plan.json 的内联摘要。</span>
        {manufacturing.summary ? <span className="fmold-mfg-banner-summary">{manufacturing.summary}</span> : null}
      </div>

      <CaeCard cae={cae} />

      <div className="fmold-cards fmold-mfg-cards">
        <StatCard label="零件数" value={formatNumber(manufacturing.partsCount, 0)} sub="逐件 STEP" />
        <StatCard label="实体数" value={formatNumber(manufacturing.solidCount, 0)} sub="装配实体" />
        <StatCard label="孔" value={formatNumber(manufacturing.holes, 0)} sub="模板孔系" />
        <StatCard label="沉头孔" value={formatNumber(manufacturing.counterbores, 0)} sub="螺钉沉头" />
        <StatCard label="开框 / 沉台" value={formatNumber(manufacturing.pockets, 0)} sub="镶件座" />
        <StatCard label="冷却钻孔" value={formatNumber(manufacturing.coolingBores, 0)} sub="水路钻孔" />
        <StatCard label="浇口" value={formatNumber(manufacturing.gates, 0)} sub="浇注切除" />
        <StatCard
          label="干涉检查"
          value={formatNumber(pairs, 0) + ' 对'}
          sub={'预期 ' + formatNumber(expected, 0) + ' · 非预期 ' + formatNumber(unexpected, 0)}
          tone={unexpected > 0 ? 'is-bad' : undefined}
        />
      </div>

      <div className="fmold-overview-cols fmold-mfg-cols">
        <TimingCard manufacturing={manufacturing} />
        <DrawingsCard manufacturing={manufacturing} scene={scene} />
      </div>

      <InterferenceCard
        manufacturing={manufacturing}
        interference={interference}
        unexpected={unexpected}
        expected={expected}
        pairs={pairs}
      />

      <ValidationCard validation={manufacturing.validation} />

      <MechanismCard validation={manufacturing.mechanismValidation} />
    </section>
  )
}

export default ManufacturingPanel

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

export function ManufacturingPanel({ scene }) {
  const manufacturing = scene.manufacturing
  if (!manufacturing) return <ManufacturingEmpty scene={scene} />
  const detailLabel = DETAIL_LABELS[manufacturing.detail] || scene.detailLabel || DETAIL_LABELS.schematic
  const interference = manufacturing.interference
  const unexpected = interference ? interference.unexpected.length : manufacturing.unexpectedInterference
  const expected = interference ? interference.expectedContacts.length : manufacturing.expectedContacts
  const pairs = interference && interference.checkedPairs > 0 ? interference.checkedPairs : manufacturing.interferencePairs
  return (
    <section
      className="fmold-mfg"
      data-mold-panel="manufacturing"
      data-manufacturing="1"
      data-has-pairs={interference ? '1' : '0'}
      data-unexpected={unexpected}
      data-expected={expected}
      data-pairs={pairs}
    >
      <div className="fmold-mfg-banner">
        <span className="fmold-badge is-accent">{detailLabel}</span>
        <span className="fmold-mfg-banner-text">加工计划与干涉检查来自 3d/assembly-report.json 与 machining-plan.json 的内联摘要。</span>
        {manufacturing.summary ? <span className="fmold-mfg-banner-summary">{manufacturing.summary}</span> : null}
      </div>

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
    </section>
  )
}

export default ManufacturingPanel

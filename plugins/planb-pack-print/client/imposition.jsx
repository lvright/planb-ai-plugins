/**
 * 拼版与开纸视图：用 SVG 绘制印刷纸、咬口、规矩线、色标与拼版单元，
 * 侧栏给出 ups、利用率、净/含放数张数、开纸刀数与候选对比。
 */
import React, { useMemo, useState } from 'react'
import { Icon } from './icons.jsx'
import { DrawingPath } from './drawing2d.jsx'
import { RollSummary } from './tables.jsx'
import { cutDirectionLabel, formatAreaM2, formatMm, formatPercent, formatSheets } from './decode.js'

function pointsOf(points) {
  if (!Array.isArray(points)) return []
  return points.filter((p) => Array.isArray(p) && p.length >= 2).map((p) => [Number(p[0]) || 0, Number(p[1]) || 0])
}

/** 把一个平面刀模点映射到拼版单元；rotation 是 90° 顺时针。 */
function rotatePlacementPoint(x, y, deg) {
  if (deg === 90) return [y, -x]
  if (deg === 180) return [-x, -y]
  if (deg === 270) return [-y, x]
  return [x, y]
}

function mapPoint(point, placement, flat) {
  const deg = Number.isFinite(Number(placement.rotationDeg)) ? Number(placement.rotationDeg) : (placement.rotated ? 90 : 0)
  const [x, y] = rotatePlacementPoint(Number(point[0]) || 0, Number(point[1]) || 0, deg)
  const minX = Number.isFinite(Number(placement.localMinX)) ? Number(placement.localMinX) : 0
  const minY = Number.isFinite(Number(placement.localMinY)) ? Number(placement.localMinY) : 0
  return [placement.xMm + x - minX, placement.yMm + y - minY]
}

function CuttingMini({ parent, printSheet, imposition }) {
  const pad = 10
  const width = 160
  const height = 120
  const innerW = width - pad * 2
  const innerH = height - pad * 2 - 12
  const sx = innerW / Math.max(1, parent.widthMm)
  const sy = innerH / Math.max(1, parent.heightMm)
  const fy = (y) => pad + (parent.heightMm - y) * sy
  return (
    <svg className="fpack-cut-mini" viewBox={'0 0 ' + width + ' ' + height} role="img" aria-label="开纸示意">
      <rect className="fpack-cut-sheet" x={pad} y={pad} width={innerW} height={innerH} />
      {Array.from({ length: printSheet.rows }).map((_, row) => Array.from({ length: printSheet.cols }).map((__, col) => {
        const x = pad + col * printSheet.widthMm * sx
        const y = fy((row + 1) * printSheet.heightMm)
        return (
          <g key={row + '-' + col}>
            <rect className="fpack-cut-piece" x={x} y={y} width={printSheet.widthMm * sx} height={printSheet.heightMm * sy} />
            <text className="fpack-cut-text" x={x + 3} y={y + 9}>{row + 1}-{col + 1}</text>
          </g>
        )
      }))}
      <text className="fpack-cut-dim" x={pad} y={height - 3}>{parent.widthMm} × {parent.heightMm} mm · 开 {printSheet.cols}×{printSheet.rows}</text>
    </svg>
  )
}

export function ImpositionView({ scene }) {
  const imp = scene.imposition
  const box = scene.box
  const flat = box.flat
  const [showDieline, setShowDieline] = useState(true)
  const [showMarks, setShowMarks] = useState(true)
  const paths = useMemo(() => (flat.paths || []).filter((path) => path.kind !== 'bleed'), [flat])
  if (!imp || !imp.printSheet || imp.ups <= 0) {
    return (
      <div className="fpack-empty">
        <div className="fpack-empty-icon"><Icon name="grid" size={18} /></div>
        <div className="fpack-empty-title">没有拼版数据</div>
        <div className="fpack-empty-desc">方案 imposition 为空。请重新运行 pack_imposition_replan，或检查印刷方式与纸张尺寸是否可用。</div>
      </div>
    )
  }
  const sheet = imp.printSheet
  const parent = imp.parent
  const roll = imp.roll
  const pad = 24
  const width = sheet.widthMm + pad * 2
  const height = sheet.heightMm + pad * 2
  const fx = (x) => pad + x
  const fy = (y) => pad + (sheet.heightMm - y)
  const candidateRows = imp.candidates || []
  return (
    <div className="fpack-imposition">
      <div className="fpack-drawing-bar">
        <div className="fpack-drawing-title"><Icon name="grid" size={14} /><span>拼版图</span><span className="fpack-muted">{sheet.name} · {imp.ups} ups · {roll ? '卷材拼版' : imp.layout === 'nest' ? '异形排样' : '矩形拼版'}</span></div>
        <div className="fpack-chips">
          <button type="button" className={'fpack-chip' + (showDieline ? ' is-on' : '')} onClick={() => setShowDieline((value) => !value)} aria-pressed={showDieline}>刀模轮廓</button>
          <button type="button" className={'fpack-chip' + (showMarks ? ' is-on' : '')} onClick={() => setShowMarks((value) => !value)} aria-pressed={showMarks}>{roll ? '分切标记' : '印刷标记'}</button>
        </div>
        {roll ? <span className="fpack-tag">沿 Y 轴走料 ↑</span> : <span className={'fpack-tag ' + (imp.grainOk ? 'is-ok' : 'is-warn')}>{imp.grainOk ? '纹向满足' : '纹向不满足'}</span>}
        <span className={'fpack-tag ' + (imp.layoutValidation && !imp.layoutValidation.ok ? 'is-danger' : 'is-ok')}>{imp.layoutValidation && !imp.layoutValidation.ok ? '自检：重叠/越界' : '自检：无重叠'}</span>
      </div>
      <div className="fpack-imposition-body">
        <div className="fpack-imposition-canvas scroll-thin">
          <svg className="fpack-svg is-sheet" viewBox={'0 0 ' + width + ' ' + height} role="img" aria-label="拼版图">
            <rect className="fpack-sheet-bg" x={pad} y={pad} width={sheet.widthMm} height={sheet.heightMm} />
            {!roll && <g>
              <rect className="fpack-grip-band" x={pad} y={fy(imp.margins.gripMm)} width={sheet.widthMm} height={imp.margins.gripMm} />
              <text className="fpack-sheet-note" x={pad + 3} y={fy(imp.margins.gripMm) + imp.margins.gripMm / 2}>咬口区 {formatMm(imp.margins.gripMm)}</text>
            </g>}
            {imp.placements.map((placement) => (
              <g key={placement.index}>
                <rect className="fpack-cell" x={fx(placement.xMm - (roll ? (imp.pieceWidthMm - flat.widthMm) / 2 : 0))}
                  y={fy(roll ? (placement.row + 1) * roll.pitchMm : placement.yMm + imp.pieceHeightMm)}
                  width={imp.pieceWidthMm} height={imp.pieceHeightMm} />
                {showDieline ? paths.map((path, index) => {
                  const pts = pointsOf(path.points)
                  if (pts.length < 2) return null
                  const screen = pts.map((point) => {
                    const [x, y] = mapPoint(point, placement, flat)
                    return (fx(x)).toFixed(2) + ' ' + (fy(y)).toFixed(2)
                  }).join(' L')
                  const closed = pts.length > 2 && Math.hypot(pts[0][0] - pts[pts.length - 1][0], pts[0][1] - pts[pts.length - 1][1]) < 0.05
                  return <DrawingPath key={index} path={path} d={'M' + screen + (path.closed || closed ? ' Z' : '')} />
                }) : null}
                <text className="fpack-cell-no" x={fx(placement.xMm) + 2} y={fy(roll ? (placement.row + 1) * roll.pitchMm : placement.yMm + imp.pieceHeightMm) + 8}>#{placement.index + 1}</text>
              </g>
            ))}
            {showMarks && roll ? (
              <g className="fpack-roll-cuts">
                {roll.slitPositionsMm.map((x, index) =>
                  <path key={index} d={'M' + fx(x) + ' ' + (pad - 8) + 'v' + (sheet.heightMm + 16)}><title>{'分切 ' + x + ' mm'}</title></path>
                )}
              </g>
            ) : showMarks ? (
              <g className="fpack-marks">
                {[[0, 0], [sheet.widthMm, 0], [0, sheet.heightMm], [sheet.widthMm, sheet.heightMm]].map(([x, y], index) => {
                  const sx = fx(x)
                  const sy = fy(y)
                  return <path key={index} d={'M' + (sx - 6) + ' ' + sy + 'h12M' + sx + ' ' + (sy - 6) + 'v12'} />
                })}
                {['#00a0df', '#e5007d', '#ffe600', '#111111', '#00a651', '#f28c00'].map((color, index) => (
                  <rect key={color} x={fx(sheet.widthMm - 48 + index * 7)} y={fy(imp.margins.gripMm / 2) - 4} width="7" height="4" fill={color} />
                ))}
              </g>
            ) : null}
            <text className="fpack-sheet-note" x={pad} y={pad + sheet.heightMm + 14}>{sheet.widthMm} × {sheet.heightMm} mm · 出血 {formatMm(scene.spec.bleedMm)} · 间距 {formatMm(scene.spec.gapMm)}</text>
          </svg>
        </div>
        <aside className="fpack-imposition-side">
          <div className="fpack-side-title">拼版结果</div>
          <div className="fpack-stat-grid is-compact">
            <div className="fpack-stat"><span className="fpack-stat-label">{roll ? '卷材' : '印刷纸'}</span><b className="fpack-stat-value">{sheet.name}</b><small>{sheet.widthMm} × {sheet.heightMm} mm</small></div>
            <div className="fpack-stat"><span className="fpack-stat-label">ups</span><b className="fpack-stat-value is-accent">{imp.ups}</b><small>{imp.layout === 'nest' ? '异形排样' : imp.cols + ' 列 × ' + imp.rows + ' 行'}</small></div>
            <div className="fpack-stat"><span className="fpack-stat-label">利用率</span><b className="fpack-stat-value">{formatPercent(imp.utilizationPct)}</b><small>{imp.rotated ? '旋转 90°' : '不旋转'}</small></div>
            <div className="fpack-stat"><span className="fpack-stat-label">{roll ? '净版周数' : '净张数'}</span><b className="fpack-stat-value">{roll ? imp.sheetsRequired + ' 周' : formatSheets(imp.sheetsRequired)}</b><small>含放数 {roll ? imp.grossSheets + ' 周' : formatSheets(imp.grossSheets)}</small></div>
          </div>
          {roll ? <RollSummary roll={roll} /> : <>
          <div className="fpack-kv">
            <div><span>开纸</span><b>{parent.name}</b></div>
            <div><span>全张尺寸</span><b>{parent.widthMm} × {parent.heightMm} mm</b></div>
            <div><span>每全张开数</span><b>{imp.piecesPerParent} 张印刷纸</b></div>
            <div><span>需全张</span><b>{formatSheets(imp.cutPlan.parentSheets)}</b></div>
            <div><span>纸面积 / 单张</span><b>{formatAreaM2(imp.sheetAreaM2)}</b></div>
            <div><span>纹向</span><b>{imp.grainOk ? '满足' : '不满足'}</b></div>
          </div>
          <div className="fpack-side-title">开纸与切纸</div>
          <div className="fpack-cut-wrap"><CuttingMini parent={parent} printSheet={sheet} imposition={imp} /></div>
          </>}
          <ul className="fpack-list is-compact">
            {(imp.cutPlan.instructions || []).map((text, index) => <li key={index}><Icon name="check" size={11} />{text}</li>)}
            {(imp.cutPlan.openingCuts || []).map((cut, index) => <li key={'c' + index}><Icon name="ruler2" size={11} />{cutDirectionLabel(cut.direction)}切 {formatMm(cut.positionMm)}：{cut.note}</li>)}
          </ul>
          {!roll && candidateRows.length > 1 ? (
            <>
              <div className="fpack-side-title">候选对比</div>
              <div className="fpack-table-wrap">
                <table className="fpack-table is-compact"><thead><tr><th>开纸</th><th className="is-num">ups</th><th className="is-num">利用率</th><th className="is-num">张数</th><th>纹向</th></tr></thead>
                  <tbody>{candidateRows.slice(0, 6).map((row) => <tr key={row.id}><td>{row.name}</td><td className="is-num">{row.ups}</td><td className="is-num">{formatPercent(row.utilizationPct)}</td><td className="is-num">{row.sheets}</td><td>{row.grainOk ? '✓' : '—'}</td></tr>)}</tbody>
                </table>
              </div>
            </>
          ) : null}
          {imp.warnings && imp.warnings.length ? <div className="fpack-note is-warn"><Icon name="alert" size={13} /><span>{imp.warnings.join('；')}</span></div> : null}
        </aside>
      </div>
    </div>
  )
}

export default ImpositionView

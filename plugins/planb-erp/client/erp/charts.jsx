/**
 * 轻量 SVG 图表：柱状、折线、环形、迷你趋势。
 *
 * 插件层不引入图表库，报表里的趋势与结构图用原生 SVG 绘制；
 * 颜色走宿主 token，宽度跟随容器，文字保持 10–11px 的报表密度。
 */
import React, { useEffect, useRef, useState } from 'react'

function useWidth(ref, fallback = 560) {
  const [width, setWidth] = useState(fallback)
  useEffect(() => {
    const node = ref.current
    if (!node) return undefined
    const update = () => setWidth(Math.max(240, Math.round(node.clientWidth || fallback)))
    update()
    if (typeof ResizeObserver === 'undefined') return undefined
    const observer = new ResizeObserver(update)
    observer.observe(node)
    return () => observer.disconnect()
  }, [ref, fallback])
  return width
}

const AXIS = 'var(--line)'
const TEXT = 'var(--ink-3)'

function niceMax(value) {
  const number = Number(value) || 0
  if (number <= 0) return 1
  const exp = Math.pow(10, Math.floor(Math.log10(number)))
  const base = number / exp
  const step = base <= 1 ? 1 : base <= 2 ? 2 : base <= 5 ? 5 : 10
  return step * exp
}

function shortNumber(value) {
  const number = Number(value) || 0
  const abs = Math.abs(number)
  if (abs >= 100000000) return (number / 100000000).toFixed(1) + '亿'
  if (abs >= 10000) return (number / 10000).toFixed(abs >= 100000 ? 0 : 1) + '万'
  return String(Math.round(number))
}

export function BarChart(props) {
  const { data = [], height = 210, color = 'var(--accent)', secondaryColor = 'var(--amber)', formatter, legend } = props || {}
  const ref = useRef(null)
  const width = useWidth(ref)
  const padding = { top: 14, right: 12, bottom: 28, left: 46 }
  const innerW = Math.max(60, width - padding.left - padding.right)
  const innerH = Math.max(60, height - padding.top - padding.bottom)
  const max = niceMax(Math.max(0, ...data.map((item) => Math.max(Number(item.value) || 0, Number(item.value2) || 0))))
  const slot = innerW / Math.max(1, data.length)
  const barW = data.some((item) => item.value2 !== undefined) ? Math.max(4, Math.min(13, slot * 0.28)) : Math.max(5, Math.min(22, slot * 0.46))
  const ticks = [0, 0.25, 0.5, 0.75, 1]
  return (
    <div ref={ref} style={{ width: '100%' }}>
      <svg className="erp-chart" viewBox={'0 0 ' + width + ' ' + height} width={width} height={height} role="img">
        {ticks.map((tick) => {
          const y = padding.top + innerH - tick * innerH
          return (
            <g key={tick}>
              <line x1={padding.left} y1={y} x2={width - padding.right} y2={y} stroke={AXIS} strokeDasharray={tick === 0 ? '' : '3 4'} />
              <text x={padding.left - 7} y={y + 3.5} textAnchor="end" fontSize="9.5" fill={TEXT}>{shortNumber(max * tick)}</text>
            </g>
          )
        })}
        {data.map((item, index) => {
          const center = padding.left + slot * index + slot / 2
          const value = Math.max(0, Number(item.value) || 0)
          const barH = max > 0 ? (value / max) * innerH : 0
          const hasSecond = item.value2 !== undefined
          const value2 = Math.max(0, Number(item.value2) || 0)
          const barH2 = max > 0 ? (value2 / max) * innerH : 0
          return (
            <g key={index}>
              <rect
                x={center - (hasSecond ? barW + 2 : barW / 2)}
                y={padding.top + innerH - barH}
                width={barW}
                height={barH}
                rx={2}
                fill={item.color || color}
                opacity="0.92"
              >
                <title>{(item.label || '') + '：' + (formatter ? formatter(value) : String(value))}</title>
              </rect>
              {hasSecond ? (
                <rect
                  x={center + 2}
                  y={padding.top + innerH - barH2}
                  width={barW}
                  height={barH2}
                  rx={2}
                  fill={item.color2 || secondaryColor}
                  opacity="0.85"
                >
                  <title>{(item.label || '') + '：' + (formatter ? formatter(value2) : String(value2))}</title>
                </rect>
              ) : null}
              <text x={center} y={height - 9} textAnchor="middle" fontSize="9.5" fill={TEXT}>{item.label}</text>
            </g>
          )
        })}
      </svg>
      {legend ? (
        <div className="erp-legend" style={{ marginTop: 4 }}>
          {legend.map((item, index) => <span key={index}><i style={{ background: item.color }} />{item.label}</span>)}
        </div>
      ) : null}
    </div>
  )
}

export function LineChart(props) {
  const { data = [], series = [{ key: 'value', label: '数值', color: 'var(--accent)' }], height = 210, formatter } = props || {}
  const ref = useRef(null)
  const width = useWidth(ref)
  const padding = { top: 14, right: 14, bottom: 28, left: 46 }
  const innerW = Math.max(60, width - padding.left - padding.right)
  const innerH = Math.max(60, height - padding.top - padding.bottom)
  const allValues = []
  for (const item of data) {
    for (const line of series) {
      allValues.push(Math.abs(Number(item[line.key]) || 0))
    }
  }
  const max = niceMax(Math.max(0, ...allValues))
  const min = 0
  const xOf = (index) => padding.left + (data.length <= 1 ? innerW / 2 : (index / (data.length - 1)) * innerW)
  const yOf = (value) => padding.top + innerH - ((Math.abs(Number(value) || 0) - min) / (max - min || 1)) * innerH
  const ticks = [0, 0.5, 1]
  return (
    <div ref={ref} style={{ width: '100%' }}>
      <svg className="erp-chart" viewBox={'0 0 ' + width + ' ' + height} width={width} height={height} role="img">
        {ticks.map((tick) => {
          const y = padding.top + innerH - tick * innerH
          return (
            <g key={tick}>
              <line x1={padding.left} y1={y} x2={width - padding.right} y2={y} stroke={AXIS} strokeDasharray={tick === 0 ? '' : '3 4'} />
              <text x={padding.left - 7} y={y + 3.5} textAnchor="end" fontSize="9.5" fill={TEXT}>{shortNumber(max * tick)}</text>
            </g>
          )
        })}
        {series.map((line) => {
          const points = data.map((item, index) => xOf(index) + ',' + yOf(item[line.key])).join(' ')
          return (
            <g key={line.key}>
              <polyline points={points} fill="none" stroke={line.color || 'var(--accent)'} strokeWidth="1.7" strokeLinejoin="round" strokeLinecap="round" />
              {data.map((item, index) => (
                <circle key={index} cx={xOf(index)} cy={yOf(item[line.key])} r="2.4" fill={line.color || 'var(--accent)'}>
                  <title>{(item.label || '') + '：' + (formatter ? formatter(item[line.key]) : String(item[line.key]))}</title>
                </circle>
              ))}
            </g>
          )
        })}
        {data.map((item, index) => (
          <text key={index} x={xOf(index)} y={height - 9} textAnchor="middle" fontSize="9.5" fill={TEXT}>{item.label}</text>
        ))}
      </svg>
      <div className="erp-legend" style={{ marginTop: 4 }}>
        {series.map((line) => <span key={line.key}><i style={{ background: line.color || 'var(--accent)' }} />{line.label}</span>)}
      </div>
    </div>
  )
}

export function Donut(props) {
  const { data = [], size = 148, thickness = 15, centerLabel, centerValue } = props || {}
  const total = data.reduce((sum, item) => sum + Math.max(0, Number(item.value) || 0), 0) || 1
  const radius = (size - thickness) / 2
  const circumference = 2 * Math.PI * radius
  let offset = 0
  return (
    <div style={{ display: 'flex', gap: 16, alignItems: 'center', flexWrap: 'wrap' }}>
      <svg width={size} height={size} viewBox={'0 0 ' + size + ' ' + size} role="img" style={{ flexShrink: 0 }}>
        <circle cx={size / 2} cy={size / 2} r={radius} fill="none" stroke="var(--surface-muted)" strokeWidth={thickness} />
        {data.map((item, index) => {
          const value = Math.max(0, Number(item.value) || 0)
          const length = (value / total) * circumference
          const dash = length + ' ' + (circumference - length)
          const element = (
            <circle
              key={index}
              cx={size / 2}
              cy={size / 2}
              r={radius}
              fill="none"
              stroke={item.color || 'var(--accent)'}
              strokeWidth={thickness}
              strokeDasharray={dash}
              strokeDashoffset={-offset}
              transform={'rotate(-90 ' + size / 2 + ' ' + size / 2 + ')'}
              strokeLinecap="butt"
            >
              <title>{(item.label || '') + '：' + (Number(item.value) || 0).toLocaleString('zh-CN')}</title>
            </circle>
          )
          offset += length
          return element
        })}
        {centerValue !== undefined ? (
          <g>
            <text x={size / 2} y={size / 2 - 2} textAnchor="middle" fontSize="16" fontWeight="600" fill="var(--ink)">{centerValue}</text>
            {centerLabel ? <text x={size / 2} y={size / 2 + 15} textAnchor="middle" fontSize="9.5" fill={TEXT}>{centerLabel}</text> : null}
          </g>
        ) : null}
      </svg>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 7, minWidth: 120, flex: 1 }}>
        {data.map((item, index) => (
          <div key={index} style={{ display: 'flex', alignItems: 'center', gap: 7, fontSize: 11 }}>
            <i style={{ width: 8, height: 8, borderRadius: 2, background: item.color || 'var(--accent)', display: 'inline-block' }} />
            <span style={{ color: 'var(--ink-2)', flex: 1, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{item.label}</span>
            <span className="erp-num" style={{ color: 'var(--ink-3)' }}>{((Number(item.value) || 0) / total * 100).toFixed(1)}%</span>
          </div>
        ))}
      </div>
    </div>
  )
}

export function Sparkline(props) {
  const { values = [], height = 34, color = 'var(--accent)', fill = true } = props || {}
  const width = 120
  const max = Math.max(...values.map((value) => Math.abs(Number(value) || 0)), 1)
  const step = values.length <= 1 ? width : width / (values.length - 1)
  const points = values.map((value, index) => (index * step) + ',' + (height - 3 - (Math.abs(Number(value) || 0) / max) * (height - 8)))
  const line = points.join(' ')
  return (
    <svg width={width} height={height} viewBox={'0 0 ' + width + ' ' + height} style={{ display: 'block', overflow: 'visible' }} aria-hidden="true">
      {fill ? <polygon points={'0,' + height + ' ' + line + ' ' + width + ',' + height} fill={color} opacity="0.1" /> : null}
      <polyline points={line} fill="none" stroke={color} strokeWidth="1.5" strokeLinejoin="round" strokeLinecap="round" />
    </svg>
  )
}

export function MiniBars(props) {
  const { rows = [], formatter } = props || {}
  const max = Math.max(1, ...rows.map((row) => Math.abs(Number(row.value) || 0)))
  return (
    <div className="erp-mini-bars">
      {rows.map((row, index) => {
        const width = Math.min(100, Math.abs(Number(row.value) || 0) / max * 100)
        const tone = row.tone === 'warn' ? 'is-warn' : row.tone === 'danger' ? 'is-danger' : row.tone === 'success' ? 'is-success' : ''
        return (
          <div className="erp-mini-bar-row" key={index}>
            <span title={row.label}>{row.label}</span>
            <span className="erp-mini-bar"><i className={tone} style={{ width: width + '%' }} /></span>
            <span>{formatter ? formatter(row.value) : row.value}</span>
          </div>
        )
      })}
    </div>
  )
}

export function TrendBadge(props) {
  const { value, suffix } = props || {}
  const number = Number(value) || 0
  const up = number >= 0
  return (
    <span style={{ display: 'inline-flex', alignItems: 'center', gap: 3, color: up ? 'var(--success)' : 'var(--danger)', fontSize: 10.5 }}>
      <svg width="9" height="9" viewBox="0 0 12 12" aria-hidden="true"><path d={up ? 'M2 8l4-4 4 4' : 'M2 4l4 4 4-4'} fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" /></svg>
      {Math.abs(number).toFixed(1)}{suffix || '%'}
    </span>
  )
}

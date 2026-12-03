/**
 * CNC 报告预览内的轻量图标集：全部内联 SVG，不额外打包图标库。
 * 线宽与圆角跟宿主图标保持一致，避免预览里出现两种视觉语言。
 */
import React from 'react'

const PATHS = {
  play: ['M8 5v14l11-7z'],
  pause: ['M7 5h4v14H7zM13 5h4v14h-4z'],
  prev: ['M18 5v14L8 12z', 'M6 5v14'],
  next: ['M6 5v14l10-7z', 'M18 5v14'],
  reset: ['M3 12a9 9 0 1 0 3-6.7', 'M3 4v5h5'],
  cube: ['m12 2 9 5v10l-9 5-9-5V7z', 'm3 7 9 5 9-5', 'M12 12v10'],
  top: ['M3 4h18v16H3z', 'M7 8h4v3H7zM13 8h4v3h-4z', 'M7 14h10'],
  side: ['M3 5h18v14H3z', 'M3 12h18', 'M9 5v14M15 5v14'],
  close: ['M6 6l12 12', 'M18 6 6 18'],
  route: ['M4 18c0-6 5-4 5-9a3 3 0 1 1 6 0c0 5 5 3 5 9', 'M4 18h.01M20 18h.01'],
  diff: ['M12 3v18', 'M5 8H3v8h2', 'M19 8h2v8h-2', 'M9 12h6'],
  target: ['M12 3v3', 'M12 18v3', 'M3 12h3', 'M18 12h3', 'M12 17a5 5 0 1 0 0-10 5 5 0 0 0 0 10z'],
  shield: ['M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z', 'm9 12 2 2 4-4'],
  bolt: ['M13 2 4 14h7l-1 8 9-12h-7z'],
  activity: ['M3 12h4l3-8 4 16 3-8h4'],
  x: ['M6 6l12 12', 'M18 6 6 18'],
  table: ['M3 4h18v16H3z', 'M3 9h18M3 14h18M9 4v16M15 4v16'],
  search: ['M11 19a8 8 0 1 0 0-16 8 8 0 0 0 0 16z', 'm21 21-4.3-4.3'],
  plus: ['M12 5v14', 'M5 12h14'],
  minus: ['M5 12h14'],
  layers: ['m12 3 9 5-9 5-9-5z', 'm3 13 9 5 9-5'],
  report: ['M6 3h9l4 4v14H6z', 'M15 3v5h4', 'M9 12h7M9 16h7'],
  check: ['M20 6 9 17l-5-5'],
  alert: ['M12 3 2 20h20L12 3z', 'M12 9v5', 'M12 17h.01'],
  info: ['M12 22a10 10 0 1 0 0-20 10 10 0 0 0 0 20z', 'M12 11v6', 'M12 7h.01'],
  refresh: ['M21 12a9 9 0 1 1-3-6.7', 'M21 4v5h-5'],
  gauge: ['M4 19a8 8 0 1 1 16 0', 'M12 19l4-6', 'M12 5v2'],
  clock: ['M12 22a10 10 0 1 0 0-20 10 10 0 0 0 0 20z', 'M12 6v6l4 2'],
  file: ['M6 3h9l4 4v14H6z', 'M15 3v5h4'],
  chip: ['M7 7h10v10H7z', 'M9 3v2M12 3v2M15 3v2M9 19v2M12 19v2M15 19v2M3 9h2M3 12h2M3 15h2M19 9h2M19 12h2M19 15h2'],
  stack: ['M4 7h16v13H4z', 'M7 4h13v13', 'M9 11h6M9 15h6'],
  ruler: ['M3 17 17 3l4 4L7 21z', 'M8 12l2 2M11 9l2 2M14 6l2 2'],
  warning: ['M12 3 2 20h20L12 3z', 'M12 9v5', 'M12 17h.01'],
  vise: ['M3 6h18v5H3z', 'M3 13h5v3H3zM16 13h5v3h-5z', 'M10 13h4v3h-4z', 'M6 19h12'],
}

export function Icon({ name = 'info', size = 14, className = '', strokeWidth = 1.8 }) {
  const paths = PATHS[name] || PATHS.info
  return (
    <svg
      className={className}
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
    >
      {paths.map((path, index) => <path key={index} d={path} />)}
    </svg>
  )
}

/** 刀具轮廓图标：面铣 / 平底 / 球头 / 钻头四种形态。 */
export function ToolIcon({ type = 'flat', size = 16 }) {
  let body
  if (type === 'face') {
    body = <><path d="M4 8h16v4H4z" /><path d="M8 4h8v4H8z" /><path d="M5 15h3v3H5zM16 15h3v3h-3z" /></>
  } else if (type === 'drill') {
    body = <><path d="M9 3h6v11H9z" /><path d="m9 14 3 6 3-6" /><path d="M12 3v17" /></>
  } else if (type === 'ball') {
    body = <><path d="M9 3h6v8H9z" /><path d="M9 11a3 3 0 1 0 6 0" /><path d="M12 3v8" /></>
  } else {
    body = <><path d="M9 3h6v12H9z" /><path d="M9 15h6" /><path d="M12 3v12" /></>
  }
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.7} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false">
      {body}
    </svg>
  )
}

export function VerdictIcon({ verdict, size = 14 }) {
  if (verdict === 'pass') return <Icon name="check" size={size} strokeWidth={2.1} />
  if (verdict === 'fail') return <Icon name="alert" size={size} strokeWidth={2} />
  if (verdict === 'deviation') return <Icon name="alert" size={size} strokeWidth={2} />
  return <Icon name="info" size={size} />
}

/**
 * 预览工作台的轻量图标集：只使用内联 SVG，不引入图标库，避免客户端 bundle 体积膨胀。
 * 所有图标 24×24、stroke 1.8，与宿主工业运营台的线性图标风格一致。
 */
import React from 'react'

const PATHS = {
  package: (<><path d="M21 8 12 3 3 8v8l9 5 9-5V8Z" /><path d="m3 8 9 5 9-5M12 13v8" /></>),
  box: (<><path d="M12 3 4 7v10l8 4 8-4V7l-8-4Z" /><path d="M4 7l8 4 8-4M12 11v10" /></>),
  cube: (<><path d="M12 3 4 7v10l8 4 8-4V7l-8-4Z" /><path d="M4 7l8 4 8-4M12 11v10" /></>),
  grid: (<><rect x="3" y="3" width="7" height="7" rx="1.5" /><rect x="14" y="3" width="7" height="7" rx="1.5" /><rect x="3" y="14" width="7" height="7" rx="1.5" /><rect x="14" y="14" width="7" height="7" rx="1.5" /></>),
  layers: (<><path d="M12 3 3 8l9 5 9-5-9-5Z" /><path d="m3 13 9 5 9-5M3 18l9 5 9-5" /></>),
  sheet: (<><rect x="4" y="3" width="16" height="18" rx="2" /><path d="M8 8h8M8 12h8M8 16h5" /></>),
  list: (<><path d="M8 6h13M8 12h13M8 18h13" /><path d="M3.5 6h.01M3.5 12h.01M3.5 18h.01" /></>),
  quote: (<><path d="M6 3h12a1 1 0 0 1 1 1v17l-3-2-2 2-2-2-2 2-2-2-3 2V4a1 1 0 0 1 1-1Z" /><path d="M9 8h6M9 12h6" /></>),
  alert: (<><path d="M12 3 2.8 20h18.4L12 3Z" /><path d="M12 9v5M12 17v.4" /></>),
  info: (<><circle cx="12" cy="12" r="9" /><path d="M12 11v6M12 7.5v.4" /></>),
  check: (<path d="M20 6 9 17l-5-5" />),
  chevron: (<path d="m9 6 6 6-6 6" />),
  play: (<path d="m8 5 11 7-11 7V5Z" />),
  pause: (<><path d="M9 5v14M15 5v14" /></>),
  reset: (<><path d="M20 11a8 8 0 1 0-2.3 6" /><path d="M20 5v6h-6" /></>),
  zoomIn: (<><circle cx="11" cy="11" r="7" /><path d="m20 20-3.5-3.5M11 8v6M8 11h6" /></>),
  zoomOut: (<><circle cx="11" cy="11" r="7" /><path d="m20 20-3.5-3.5M8 11h6" /></>),
  ruler: (<><path d="M3 17 17 3l4 4L7 21l-4-4Z" /><path d="m12 6 2 2M9 9l2 2M6 12l2 2" /></>),
  truck: (<><path d="M3 6h11v11H3zM14 10h4l3 3v4h-7z" /><circle cx="7" cy="18" r="2" /><circle cx="18" cy="18" r="2" /></>),
  palette: (<><circle cx="12" cy="12" r="9" /><circle cx="8" cy="9" r="1.2" /><circle cx="15" cy="8" r="1.2" /><circle cx="16" cy="14" r="1.2" /></>),
  clock: (<><circle cx="12" cy="12" r="9" /><path d="M12 7v5l3.5 2" /></>),
  file: (<><path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8l-5-5Z" /><path d="M14 3v5h5" /></>),
  factory: (<><path d="M3 20V9l6 3V9l6 3V5h6v15H3Z" /><path d="M7 20v-4M12 20v-4M17 20v-4" /></>),
  fold: (<><path d="M4 4h7v7H4zM13 4h7v7h-7zM4 13h7v7H4zM13 13h7v7h-7z" /><path d="m9 9 2 2M15 9l-2 2M9 15l2-2M15 15l-2-2" /></>),
  ruler2: (<><path d="M4 20 20 4M7 17l2 2M11 13l2 2M15 9l2 2" /></>),
  refresh: (<><path d="M20 11a8 8 0 1 0-2.3 6" /><path d="M20 5v6h-6" /></>),
}
export function Icon({ name, size = 14 }) {
  const path = PATHS[name] || PATHS.info
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      {path}
    </svg>
  )
}
export default Icon

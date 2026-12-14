/**
 * 工作台内联图标集：24 网格、1.8 描边，与宿主图标语言一致，不额外打包图标库。
 */

const PATHS = {
  'circuit-board': [
    'M7 4h10a3 3 0 0 1 3 3v10a3 3 0 0 1-3 3H7a3 3 0 0 1-3-3V7a3 3 0 0 1 3-3z',
    'M9 9h6v6H9z',
    'M9 2v2', 'M15 2v2', 'M9 20v2', 'M15 20v2',
    'M2 9h2', 'M2 15h2', 'M20 9h2', 'M20 15h2'
  ],
  refresh: ['M21 12a9 9 0 1 1-2.64-6.36', 'M21 3v6h-6'],
  reload: ['M20 12a8 8 0 1 1-2.34-5.66', 'M20 4v6h-6'],
  'chevron-down': ['M6 9l6 6 6-6'],
  'chevron-right': ['M9 6l6 6-6 6'],
  'chevron-up': ['M6 15l6-6 6 6'],
  search: ['M11 19a8 8 0 1 0 0-16 8 8 0 0 0 0 16z', 'M21 21l-4.3-4.3'],
  download: ['M12 3v12', 'M7 10l5 5 5-5', 'M4 20h16'],
  layers: ['M12 3l9 5-9 5-9-5z', 'M3 13l9 5 9-5'],
  chip: [
    'M7 7h10v10H7z',
    'M9 3v2', 'M12 3v2', 'M15 3v2', 'M9 19v2', 'M12 19v2', 'M15 19v2',
    'M3 9h2', 'M3 12h2', 'M3 15h2', 'M19 9h2', 'M19 12h2', 'M19 15h2'
  ],
  waypoints: [
    'M12 3a2 2 0 1 0 0 4 2 2 0 0 0 0-4',
    'M5 15a2 2 0 1 0 0 4 2 2 0 0 0 0-4',
    'M19 15a2 2 0 1 0 0 4 2 2 0 0 0 0-4',
    'M10.8 6.6 6.2 15.4',
    'M13.2 6.6 17.8 15.4'
  ],
  shield: ['M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z', 'M9 12l2 2 4-4'],
  calculator: [
    'M5 3h14v18H5z', 'M8 7h8',
    'M8 11h.01', 'M12 11h.01', 'M16 11h.01',
    'M8 15h.01', 'M12 15h.01', 'M16 15h.01',
    'M8 19h.01', 'M12 19h.01', 'M16 19h.01'
  ],
  schematic: ['M3 4h18v16H3z', 'M7 8h4v4H7z', 'M15 8h3', 'M15 12h3', 'M7 16h11'],
  wave: ['M2 12h3l3-8 4 16 3-8h7'],
  fit: ['M4 9V5h4', 'M20 9V5h-4', 'M4 15v4h4', 'M20 15v4h-4'],
  'zoom-in': ['M10.5 17a6.5 6.5 0 1 0 0-13 6.5 6.5 0 0 0 0 13z', 'M21 21l-5-5', 'M8 10.5h5', 'M10.5 8v5'],
  'zoom-out': ['M10.5 17a6.5 6.5 0 1 0 0-13 6.5 6.5 0 0 0 0 13z', 'M21 21l-5-5', 'M8 10.5h5'],
  ruler: ['M3 17 17 3l4 4L7 21z', 'M8 12l2 2', 'M11 9l2 2', 'M14 6l2 2'],
  info: ['M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18z', 'M12 11v6', 'M12 7h.01'],
  warning: ['M12 3 2 20h20L12 3z', 'M12 9v5', 'M12 17h.01'],
  'alert-circle': ['M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18z', 'M12 8v5', 'M12 16h.01'],
  check: ['M20 6 9 17l-5-5'],
  'check-circle': ['M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18z', 'M8 12l3 3 5-6'],
  folder: ['M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z'],
  file: ['M6 3h9l4 4v14H6z', 'M15 3v5h4'],
  table: ['M3 4h18v16H3z', 'M3 9h18', 'M3 14h18', 'M9 4v16', 'M15 4v16'],
  close: ['M6 6l12 12', 'M18 6 6 18'],
  eye: ['M2 12s3.5-6 10-6 10 6 10 6-3.5 6-10 6S2 12 2 12z', 'M12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6z'],
  'eye-off': [
    'M3 3l18 18',
    'M10.6 10.6a3 3 0 0 0 4.2 4.2',
    'M9.9 5.2A10.7 10.7 0 0 1 12 5c6.5 0 10 7 10 7a17 17 0 0 1-2.6 3.6',
    'M6.1 6.1A17 17 0 0 0 2 12s3.5 7 10 7a10.6 10.6 0 0 0 4-1.2'
  ],
  stack: ['M4 7h16v13H4z', 'M7 4h13v13', 'M9 11h6', 'M9 15h6'],
  crosshair: ['M12 19a7 7 0 1 0 0-14 7 7 0 0 0 0 14z', 'M12 2v4', 'M12 18v4', 'M2 12h4', 'M18 12h4'],
  clock: ['M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18z', 'M12 7v5l3 2'],
  box: ['M12 2 21 7v10l-9 5-9-5V7z', 'M3 7l9 5 9-5', 'M12 12v10'],
  plus: ['M12 5v14', 'M5 12h14'],
  minus: ['M5 12h14']
}

export function Icon(props) {
  const { name = 'info', size = 16, className = '', strokeWidth = 1.8 } = props || {}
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
      {paths.map((d, index) => <path key={index} d={d} />)}
    </svg>
  )
}

/** 侧栏入口图标：宿主导航按钮只渲染这个 16px 图标，文案由槽位 label 提供。 */
export function SidebarEntryIcon(props) {
  const size = props && typeof props.size === 'number' ? props.size : 16
  return <Icon name="circuit-board" size={size} />
}

export default Icon

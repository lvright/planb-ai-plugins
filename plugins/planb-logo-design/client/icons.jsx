/**
 * 插件自带的线性图标（currentColor，1.7 描边），不依赖外部图标库。
 */
import React from 'react'

const PATHS = {
  mark: (
    <>
      <rect x="3.5" y="3.5" width="17" height="17" rx="4" />
      <circle cx="12" cy="10.7" r="3.3" />
      <path d="M7.7 18.8 12 15.5l4.3 3.3" />
    </>
  ),
  wand: (
    <>
      <path d="m4 20 10.5-10.5" />
      <path d="m13 6 5 5" />
      <path d="M18.5 3v3M17 4.5h3M5 8V5M6.5 6.5h-3M19.5 15v2.5M18.2 16.2h2.5" />
    </>
  ),
  grid: (
    <>
      <rect x="3.5" y="3.5" width="7" height="7" rx="1.8" />
      <rect x="13.5" y="3.5" width="7" height="7" rx="1.8" />
      <rect x="3.5" y="13.5" width="7" height="7" rx="1.8" />
      <rect x="13.5" y="13.5" width="7" height="7" rx="1.8" />
    </>
  ),
  book: (
    <>
      <path d="M4 5.5A2.5 2.5 0 0 1 6.5 3H20v15.5H6.5A2.5 2.5 0 0 0 4 21V5.5Z" />
      <path d="M4 18.5A2.5 2.5 0 0 1 6.5 16H20" />
      <path d="M8.5 7.5h7M8.5 11h5" />
    </>
  ),
  search: (
    <>
      <circle cx="10.8" cy="10.8" r="6.3" />
      <path d="m15.5 15.5 4.8 4.8" />
    </>
  ),
  refresh: (
    <>
      <path d="M20 11a8 8 0 0 0-14.6-4.2L4 8.5" />
      <path d="M4 4v4.5h4.5" />
      <path d="M4 13a8 8 0 0 0 14.6 4.2L20 15.5" />
      <path d="M20 20v-4.5h-4.5" />
    </>
  ),
  external: (
    <>
      <path d="M13 4h7v7" />
      <path d="m20 4-9 9" />
      <path d="M18 14v4.5A1.5 1.5 0 0 1 16.5 20h-11A1.5 1.5 0 0 1 4 18.5v-11A1.5 1.5 0 0 1 5.5 6H10" />
    </>
  ),
  copy: (
    <>
      <rect x="8" y="8" width="11.5" height="11.5" rx="2.2" />
      <path d="M16 8V6.2A2.2 2.2 0 0 0 13.8 4H6.2A2.2 2.2 0 0 0 4 6.2v7.6A2.2 2.2 0 0 0 6.2 16H8" />
    </>
  ),
  arrowRight: (
    <>
      <path d="M4 12h15" />
      <path d="m13.5 6.5 5.5 5.5-5.5 5.5" />
    </>
  ),
  check: <path d="m4.5 12.5 5 5 10-11" />,
  alert: (
    <>
      <path d="M12 3.8 21 19.5H3L12 3.8Z" />
      <path d="M12 9.5v4.2M12 16.7h.01" />
    </>
  ),
  info: (
    <>
      <circle cx="12" cy="12" r="8.5" />
      <path d="M12 10.8v5M12 7.7h.01" />
    </>
  ),
  close: <path d="m6 6 12 12M18 6 6 18" />,
  star: <path d="m12 3.6 2.6 5.3 5.9.8-4.3 4.1 1 5.8-5.2-2.8L6.8 19.6l1-5.8L3.5 9.7l5.9-.8L12 3.6Z" />,
  eye: (
    <>
      <path d="M2.8 12s3.3-6.4 9.2-6.4S21.2 12 21.2 12s-3.3 6.4-9.2 6.4S2.8 12 2.8 12Z" />
      <circle cx="12" cy="12" r="2.7" />
    </>
  ),
  palette: (
    <>
      <path d="M12 3.5a8.5 8.5 0 0 0 0 17c1.4 0 2.2-.9 2.2-2 0-.9-.5-1.4-.5-2.2 0-1 .8-1.8 1.8-1.8h1.5a3 3 0 0 0 3-3c0-4-3.6-8-8-8Z" />
      <circle cx="7.7" cy="11.7" r=".8" />
      <circle cx="10.5" cy="7.8" r=".8" />
      <circle cx="15" cy="7.8" r=".8" />
      <circle cx="17.8" cy="11.2" r=".8" />
    </>
  ),
  layers: (
    <>
      <path d="m12 3.8 8.5 4.6L12 13 3.5 8.4 12 3.8Z" />
      <path d="m4 12.2 8 4.3 8-4.3" />
      <path d="m4 16 8 4.3 8-4.3" />
    </>
  ),
  shield: (
    <>
      <path d="M12 3.5 19 6v5.7c0 4-2.8 7-7 8.8-4.2-1.8-7-4.8-7-8.8V6l7-2.5Z" />
      <path d="m8.5 12 2.4 2.4 4.6-5" />
    </>
  ),
  folder: (
    <>
      <path d="M3.5 7.2A2.2 2.2 0 0 1 5.7 5h4l2 2.3h6.6a2.2 2.2 0 0 1 2.2 2.2v7.8a2.2 2.2 0 0 1-2.2 2.2H5.7a2.2 2.2 0 0 1-2.2-2.2V7.2Z" />
    </>
  ),
  sparkles: (
    <>
      <path d="m11 4 1.8 4.9L17.8 11l-5 2.1L11 18l-1.8-4.9L4.2 11l5-2.1L11 4Z" />
      <path d="M18.5 16v3M17 17.5h3" />
    </>
  ),
  chevronDown: <path d="m6 9.5 6 6 6-6" />,
  chevronLeft: <path d="m14.5 6-6 6 6 6" />,
  chevronRight: <path d="m9.5 6 6 6-6 6" />,
  pen: (
    <>
      <path d="m4 20 1.2-4.3L16.4 4.5a2.1 2.1 0 0 1 3 3L8.2 18.8 4 20Z" />
      <path d="m14.8 6.1 3 3" />
    </>
  ),
  logo: (
    <>
      <circle cx="12" cy="12" r="8.5" />
      <path d="M12 3.5v17M3.5 12h17" />
    </>
  ),
}

export function Icon({ name, size = 16, className = '', strokeWidth = 1.7 }) {
  const content = PATHS[name] || PATHS.logo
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
      {content}
    </svg>
  )
}

export default Icon

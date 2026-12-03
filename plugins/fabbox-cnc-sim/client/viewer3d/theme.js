/**
 * 3D 视图调色板：把预览传入的应用 token 转成 THREE.Color。
 */
import * as THREE from 'three'

function color(value, fallback) {
  return new THREE.Color(value || fallback)
}

export function createTheme(palette = {}) {
  return {
    dark: Boolean(palette.dark),
    top: color(palette.surfaceTop, '#c3cedd'),
    floor: color(palette.surfaceTop, '#c3cedd').multiplyScalar(0.94),
    wall: color(palette.side, '#8c9db0'),
    bottom: color(palette.surfaceDeep, '#6d8094'),
    residual: color(palette.residual, '#df9a3c'),
    residualStrong: color(palette.residualStrong, '#c07a12'),
    overcut: color(palette.overcut, '#cf574a'),
    match: color(palette.match, '#a9b9cb'),
    edge: color(palette.boundary, '#1c3047'),
    target: color(palette.target, '#2f6fed'),
    stock: color(palette.stock, '#94a5b8'),
    tool: color(palette.tool, '#dfe6ef'),
    rapid: color(palette.rapid, '#7d8c9d'),
    ink: color(palette.ink, '#0b1526'),
    muted: color(palette.muted, '#7d8ca0'),
    accent: color(palette.accent, '#2f6fed'),
    grid: color(palette.grid, '#e4e9f1'),
    paper: color(palette.paper, '#ffffff'),
    section: color(palette.dark ? '#46607a' : '#9fb0c2', '#9fb0c2'),
    shadow: color(palette.dark ? '#000000' : '#22303f', '#22303f'),
    shadowOpacity: palette.dark ? 0.4 : 0.18,
  }
}

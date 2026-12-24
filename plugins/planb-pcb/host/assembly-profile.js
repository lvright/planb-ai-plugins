// 装配 profile：同一套 PCB 检查按手焊/返修与机器贴装/高密度两种口径给出默认阈值。
export const ASSEMBLY_PROFILES = {
  hand: {
    key: 'hand',
    label: '手焊 / 返修',
    description: '保留较大过孔到焊盘、走线到焊盘与连接器返修空间，适合手工焊接和调试。',
    thresholds: {
      minTraceWidthMm: 0.15,
      minDrillMm: 0.2,
      minClearanceMm: 0.15,
      minViaPadClearanceMm: 0.25,
      minTracePadClearanceMm: 0.2,
      connectorReworkClearanceMm: 2,
      minAnnularRingMm: 0.1,
      minEdgeClearanceMm: 0.3,
    },
  },
  machine: {
    key: 'machine',
    label: '机器贴装 / 高密度',
    description: '按机器贴装、盖油/塞孔和 HDI 常见口径放宽；0.075 mm 孔环、0.10 mm 过孔到焊盘等，投板前仍需板厂 DFB 复核。',
    thresholds: {
      minTraceWidthMm: 0.1,
      minDrillMm: 0.2,
      minClearanceMm: 0.1,
      minViaPadClearanceMm: 0.1,
      minTracePadClearanceMm: 0.1,
      connectorReworkClearanceMm: 0.8,
      minAnnularRingMm: 0.075,
      minEdgeClearanceMm: 0.15,
    },
  },
}

export function assemblyProfileOf(value) {
  return value === 'machine' ? ASSEMBLY_PROFILES.machine : ASSEMBLY_PROFILES.hand
}

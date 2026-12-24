/**
 * 行业样板画像：从本机 17 块可解析的 KiCad demo 板统计得到，用于校准插件默认口径。
 * 这些数字是工程参考，不是标准限值；不同产品类型、装配方式和板厂能力仍需单独复核。
 */
export const INDUSTRY_PROFILE = {
  schema: 'planb-pcb/industry-profile@1',
  sampleCount: 17,
  sources: [
    'KiCad demo boards (local reference set)',
    'IPC-2221 / IPC-2222',
    'IPC-7351',
    'Espressif ESP32-S3 PCB Layout Design',
  ],
  layerCounts: { 2: 11, 4: 4, 7: 1, 8: 1 },
  boardsWithGroundZones: 15,
  boardsWithoutZones: 2,
  thicknessMm: { p10: 1.53, median: 1.6, p90: 1.6 },
  copperTraceWidthMm: { minP10: 0.13, minMedian: 0.3, medianP10: 0.15, medianMedian: 0.4318, medianP90: 0.8 },
  viaDiameterMm: { p10: 0.45, median: 0.889, p90: 1.6 },
  viaDrillMm: { p10: 0.3, median: 0.6, p90: 0.635 },
  viaAnnularRingMm: { p10: 0.1, median: 0.2445, p90: 0.5 },
  connectorEdgeGapMm: { p10: 0.308, median: 3.11, p90: 6.82 },
  referenceInsideBodyRatioMedian: 0.03125,
  boardsWithMountingHoles: 3,
  boardsWithFiducials: 1,
}

export function industryProfileSummary() {
  return {
    sampleCount: INDUSTRY_PROFILE.sampleCount,
    boardsWithGroundZones: INDUSTRY_PROFILE.boardsWithGroundZones,
    medianTraceWidthMm: INDUSTRY_PROFILE.copperTraceWidthMm.medianMedian,
    medianViaDiameterMm: INDUSTRY_PROFILE.viaDiameterMm.median,
    medianViaDrillMm: INDUSTRY_PROFILE.viaDrillMm.median,
    medianAnnularRingMm: INDUSTRY_PROFILE.viaAnnularRingMm.median,
  }
}

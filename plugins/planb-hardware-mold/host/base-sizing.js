/** 旋转模架须同步改变模板、导向和装夹校核的长宽。非标只沿用目录参考价。 */
export function fitDieBase(entries, width, length, priority) {
  const fits = []
  for (const entry of entries) {
    if (entry.wMm >= width && entry.lMm >= length) fits.push(entry)
    else if (entry.lMm >= width && entry.wMm >= length) {
      fits.push({ ...entry, wMm: entry.lMm, lMm: entry.wMm, rotated: true })
    }
  }
  if (fits.length) {
    fits.sort((a, b) => priority(a) - priority(b) || a.wMm * a.lMm - b.wMm * b.lMm)
    return { entry: fits[0], oversized: false }
  }
  const largest = entries.slice().sort((a, b) => b.wMm * b.lMm - a.wMm * a.lMm)[0]
  const wMm = Math.ceil(width / 10) * 10
  const lMm = Math.ceil(length / 10) * 10
  const scale = wMm * lMm / (largest.wMm * largest.lMm)
  return {
    oversized: true,
    entry: {
      ...largest, wMm, lMm, guidePostCount: 4, seriesId: 'custom', seriesName: '非标四导柱模架',
      code: '非标 ' + wMm + '×' + lMm, brand: '非标配作',
      weightKg: Math.round(largest.weightKg * scale), priceCny: Math.round(largest.priceCny * scale),
    },
  }
}

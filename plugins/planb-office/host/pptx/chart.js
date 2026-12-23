import { hex } from './compose.js'

export function chartSpec(chart, theme, font) {
  const { kind = 'column', categories, series, numberFormat, showValues = false } = chart || {}
  if (!['column', 'bar', 'line', 'pie', 'doughnut', 'area'].includes(kind)) throw new Error('不支持的图表类型：' + kind)
  if (!Array.isArray(categories) || !categories.length || categories.some((label) => typeof label !== 'string' || !label.trim())) {
    throw new Error('图表需要填写分类名称')
  }
  if (!Array.isArray(series) || !series.length) throw new Error('图表缺少数据系列')
  const circular = kind === 'pie' || kind === 'doughnut'
  if (circular && series.length !== 1) throw new Error('饼图和环形图只支持一个数据系列')
  const palette = chart.colors?.length ? chart.colors.map(hex) : theme.id === 'midnight'
    ? ['#86A4FF', '#FFA260', '#40CBB9', '#DEC6FF', '#F7D163', '#ED81AC']
    : [theme.accent, theme.id === 'industrial' ? '#126079' : '#DB721E', '#1D947B', '#8264BB', '#DFAC26', '#AA475A']
  const label = { font, color: theme.muted, sizePt: 12 }
  return {
    kind, categories, language: 'zh-CN',
    chartAreaFill: theme.canvas, plotAreaFill: theme.canvas,
    series: series.map((entry, i) => {
      const values = entry?.values
      if (!Array.isArray(values) || values.length !== categories.length || !values.every(Number.isFinite)) {
        throw new Error('第 ' + (i + 1) + ' 个数据系列的数值个数必须与分类相同，且都为数字')
      }
      if (circular && (values.some((n) => n < 0) || !values.some((n) => n > 0))) {
        throw new Error('占比图需要非负值，且至少一项大于零')
      }
      const color = entry.color ? hex(entry.color) : palette[i % palette.length]
      return {
        name: String(entry.name || '系列 ' + (i + 1)), values, color,
        ...(circular ? { pointColors: values.map((_, j) => palette[j % palette.length]) } : {}),
        ...(kind === 'line' ? { lineWidthEmu: 33020, markerSymbol: 'circle', markerSizePt: 6, lineColor: color, markerColor: color } : {}),
      }
    }),
    legend: { position: chart.legend === false ? null : circular ? 'r' : 'b', textStyle: label },
    ...(showValues ? { dataLabels: {
      showValue: !circular, showPercent: circular, showCategory: false, showSeriesName: false,
      ...(kind === 'line' ? { position: 't' } : {}),
      ...(kind === 'column' || kind === 'bar' ? { position: 'outEnd' } : {}),
      numberFormat: circular ? '0%' : numberFormat,
      textStyle: { ...label, color: circular && theme.id === 'midnight' ? theme.dark : theme.ink, bold: true },
    } } : {}),
    ...(circular ? { varyColors: true } : {
      valueAxisMajorGridlines: true, valueAxisMajorGridlineColor: theme.line,
      valueAxisLineHidden: true, categoryAxisLineColor: theme.line,
      valueAxisLabelStyle: label, categoryAxisLabelStyle: label, categoryAxisTickLabelPos: 'low',
      ...(numberFormat ? { valueAxis: { numberFormat } } : {}),
    }),
    ...(kind === 'column' || kind === 'bar' ? { gapWidthPct: 85 } : {}),
    ...(kind === 'doughnut' ? { holeSizePct: 62 } : {}),
  }
}

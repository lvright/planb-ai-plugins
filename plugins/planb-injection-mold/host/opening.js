// 开模只移动动模半和侧向机构，顶出及弹簧变形属于另一个阶段。
function attachment(id, plan) {
  const slide = /^slider-(\d+)(.*)$/.exec(id)
  if (slide) {
    const index = Number(slide[1]) - 1
    const slider = plan.sliders?.[index]
    if (!slider) return null
    const onCore = slider.slot?.plateId === 'core-plate'
    if (slide[2] === '-angle-pin') return [Number(!onCore)]
    const driven = /^(-insert|-screw-\d+)?$/.test(slide[2])
    return driven ? [Number(onCore), index] : [Number(onCore)]
  }
  if (/^(plate-(cavity-plate|top-clamp)$|insert-cavity$|guide-bushing-|locating-ring$|sprue-bushing$|hot-runner-|eye-bolt-)/.test(id)) return [0]
  if (/^(plate-(core-plate|bottom-clamp|ejector-plate|ejector-retainer|spacer|support-plate)$|insert-core$|product-|return-pin-|guide-pin-|ejector-pin-|support-pillar-|lifter-|spring-|dowel-pin-)/.test(id)) return [1]
  if (id.startsWith('screw-')) {
    const screw = plan.screws?.find(item => item.id === id.slice(6))
    if (screw) return [Number(!['top-clamp', 'cavity-plate'].includes(screw.fromPlateId))]
  }
  if (id === 'cooling-junction-block') return [Number(plan.cooling?.junctionBlock?.plateId === 'core-plate')]
  if (/^(water-|cooling-)/.test(id)) {
    const circuit = plan.cooling?.circuits?.find(item => id.split('-').includes(item.id))
    if (circuit) return [Number(circuit.side === 'core')]
  }
  return null
}

function sprueProfile(gating) {
  if (gating?.type !== 'direct' || gating.gates?.length !== 1 || !gating.sprueBore) return null
  const [gate] = gating.gates
  const bore = gating.sprueBore
  const extra = gating.extension
  if (gate.xMm !== 0 || gate.yMm !== 0) return null
  if (extra && (Math.abs(extra.topZmm - bore.bottomZmm) > 0.001 ||
      Math.abs(extra.topRadiusMm - bore.bottomRadiusMm) > 0.001)) return null
  const bottom = extra || bore
  if (Math.abs(bottom.bottomZmm - gate.zMm) > 0.001 || Math.abs(bottom.bottomRadiusMm * 2 - gate.widthMm) > 0.001) return null
  const rings = [[gate.zMm, gate.widthMm / 2]]
  if (extra) rings.push([extra.topZmm, extra.topRadiusMm])
  rings.push([bore.topZmm, bore.topRadiusMm])
  return rings
}

export function extractOpening(plan, assemblyReport, manifest) {
  if (!plan || !assemblyReport?.stepVerification?.valid || !Array.isArray(manifest?.parts) ||
      manifest.parts.length !== assemblyReport.partsCount) return null
  const cavities = assemblyReport.transfer?.cavities || []
  const trapped = cavities.reduce((sum, row) => sum + (row.trapped || 0), 0)
  const sliders = (plan.sliders || []).map(slider => ({
    id: slider.id,
    samples: (slider.motion?.samples || []).map(point => [point.openingMm,
      Number((point.xMm - slider.center.xMm).toFixed(5)), Number((point.yMm - slider.center.yMm).toFixed(5))]),
    review: !slider.insert?.axisVerified || slider.insert?.strokeInsufficient ||
      slider.anglePin?.driveInsufficient || slider.motion?.status !== 'clear',
  }))
  // 以实际导柱脱离行程和制品高度限定复核窗口，不推算注塑机开距。
  const travel = Math.max(plan.product?.heightMm || 0, ...sliders.map(item => item.samples.at(-1)?.[0] || 0))
  const sequenceReview = (plan.sliders || []).map(slider => slider.motion?.releaseCheck?.note).filter(Boolean).join(' ')
  return {
    travel, sliders, trapped, profiled: Boolean(plan.profiled),
    sequenceReview,
    review: !cavities.length || assemblyReport.degraded || sliders.some(row => row.review) ||
      cavities.some(row => row.trapped || row.intrusion || row.unbacked || row.unresolved) || Boolean(sequenceReview),
    rings: sprueProfile(plan.gating),
    parts: manifest.parts.map(item => [item.id, item.name, attachment(item.id, plan), item.boundsMm]),
  }
}

import assert from 'node:assert/strict'
import { auditProductIntent, normalizeProductIntent, productIntentPreflight } from '../../host/product-intent.js'

export function verifyProductIntentCases() {
  const generic = productIntentPreflight({ title: '普通控制板', components: [{ name: 'U1', type: 'chip', value: 'MCU' }] })
  assert.equal(generic.issues.length, 0, '普通板不应被佩戴产品门禁阻断')

  const ring = productIntentPreflight({
    title: '电子健康戒指，老人使用，检测心率血氧血压',
    board: { width: 37, height: 30 },
    components: [
      { name: 'U1', type: 'chip', value: 'nRF52832' },
      { name: 'U2', type: 'chip', value: 'MAX30102' },
      { name: 'SW1', type: 'pushbutton', value: 'SOS' },
      { name: 'TP1', type: 'testpoint', value: 'TP1' },
      { name: 'J1', type: 'pinheader', value: '2' },
    ],
  })
  const codes = new Set(ring.issues.map((item) => item.code))
  for (const code of ['product-board-shape', 'product-envelope-missing', 'product-button', 'product-header', 'product-testpoint', 'product-battery-missing', 'product-charging-missing', 'product-sensor-window-missing', 'product-enclosure-missing', 'product-medical-claim']) {
    assert.equal(codes.has(code), true, '应检出产品门禁：' + code)
  }

  const explicit = normalizeProductIntent({ product: { class: 'watch', boardShape: 'arc-segment', envelope: { maxWidthMm: 30, maxHeightMm: 20 }, charging: 'magnetic-pogo', humanUse: '老人' }, components: [{ name: 'U2', type: 'chip', value: 'MAX30102' }] })
  assert.equal(explicit.class, 'watch')
  assert.equal(explicit.boardShape, 'arc-segment')
  const unsupported = auditProductIntent(explicit, { product: explicit, components: [{ name: 'U2', type: 'chip', value: 'MAX30102' }] }, null)
  assert.equal(unsupported.issues.some((item) => item.code === 'product-shape-unsupported'), true, '非矩形佩戴板应明确提示当前生成器尚未支持')
  assert.equal(unsupported.warnings.some((item) => item.code === 'elderly-use-review'), true, '老人使用应留下专项复核项')
  return true
}

if (import.meta.url === `file://${process.argv[1]}`) {
  verifyProductIntentCases()
  console.log('产品形态门禁通过')
}

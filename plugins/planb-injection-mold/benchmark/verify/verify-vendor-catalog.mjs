#!/usr/bin/env node
import assert from 'node:assert/strict'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { loadVendorCatalog, findVendorPart, enrichStandardParts, summarizeVendorCatalog } from '../../host/vendor-catalog.js'

const root = fs.mkdtempSync(path.join(os.tmpdir(), 'planb-vendor-catalog-'))
const catalogDir = path.join(root, 'catalog')
fs.mkdirSync(catalogDir, { recursive: true })
fs.writeFileSync(path.join(catalogDir, 'GP-30x220.step'), 'ISO-10303-21;\nEND-ISO-10303-21;\n')
fs.writeFileSync(path.join(catalogDir, 'index.json'), JSON.stringify({
  schema: "planb-injection-mold/vendor-catalog/v1",
  name: 'test-catalog',
  supplier: 'TEST-SUPPLIER',
  entries: [
    {
      code: 'GP-30x220', name: '导柱 Φ30×220', category: 'guide', supplier: 'TEST-SUPPLIER',
      standard: 'GB/T 2861.1-2008', spec: 'Φ30×220', material: 'GCr15', hardness: 'HRC58-62',
      diameterMm: 30, lengthMm: 220, fit: 'H7/g6', step: 'GP-30x220.step',
    },
  ],
}, null, 2))
const loaded = loadVendorCatalog(path.join(catalogDir, 'index.json'))
assert.equal(loaded.loaded, true)
assert.equal(loaded.entries.length, 1)
assert.equal(loaded.entries[0].stepPath, path.join(catalogDir, 'GP-30x220.step'))
assert.equal(loaded.entries[0].stepBytes > 0, true)
const found = findVendorPart(loaded, { code: 'GP-30x220', category: 'guide', diameterMm: 30, lengthMm: 220 })
assert.equal(found.code, 'GP-30x220')
const enriched = enrichStandardParts([{ code: 'GP-30x220', name: '导柱', spec: 'Φ30×220', category: 'guide', diameterMm: 30, lengthMm: 220 }], loaded)
assert.equal(enriched.matched, 1)
assert.equal(enriched.rows[0].vendor, 'TEST-SUPPLIER')
assert.equal(enriched.rows[0].dataQuality, 'vendor')
assert.equal(enriched.rows[0].vendorStep, path.join(catalogDir, 'GP-30x220.step'))
const summary = summarizeVendorCatalog(loaded)
assert.equal(summary.entries, 1)
assert.equal(summary.withStep, 1)
const traversalDir = path.join(root, 'traversal')
fs.mkdirSync(traversalDir)
fs.writeFileSync(path.join(traversalDir, 'index.json'), JSON.stringify({
  schema: "planb-injection-mold/vendor-catalog/v1",
  entries: [{ code: 'BAD', category: 'guide', step: '../../outside.step' }],
}))
const traversal = loadVendorCatalog(path.join(traversalDir, 'index.json'))
assert.equal(traversal.entries.length, 0)
assert.equal(traversal.warnings.length, 1)
assert.match(traversal.warnings[0], /越出目录/)
fs.rmSync(root, { recursive: true, force: true })
console.log('vendor catalog 验收通过：schema/读取/匹配/元数据/path 越界拒绝')

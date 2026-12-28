import assert from 'node:assert/strict'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { buildBom, bomToCsv, duplicateSymbolRefs } from '../../host/bom.js'
import { fillFootprintsFromBoard, loadProjectModel, resolveProjectTarget } from '../../host/model.js'
import { bomCsv, bomMarkdown } from '../../host/report.js'

function groupingCases() {
  const resistor = { value: '10k', footprint: 'R_0603', libId: 'Device:R', mpn: 'A', manufacturer: 'M' }
  const symbols = [
    { ...resistor, ref: 'R10' }, { ...resistor, ref: 'R2' }, { ...resistor, ref: 'R1', dnp: true },
    { ...resistor, ref: 'R3', mpn: 'B' }, { ...resistor, ref: 'R4', supplierCode: 'C123' },
    { ...resistor, ref: 'R5', manufacturer: 'N' }, { ...resistor, ref: 'R6', tolerance: '1%' },
    { ...resistor, ref: 'R7', inBom: false }, { ...resistor, ref: 'R?' }, { ref: '#PWR01' },
  ]
  const bom = buildBom(symbols)
  assert.deepEqual(bom.totals, { lines: 6, components: 7, dnp: 1 })
  assert.deepEqual(bom.rows.find((row) => row.qty > 1).refs, ['R2', 'R10'])
  assert.deepEqual(bom.rows.find((row) => row.dnp).refs, ['R1'])
  assert.equal(buildBom(symbols, { includeDnp: false }).totals.components, 6)
  assert.equal(bom.audit.find((part) => part.ref === 'R7').included, false)
  assert.ok(bom.audit.find((part) => part.ref === 'R?').issues.length)
  assert.equal(bom.audit.some((part) => part.ref.startsWith('#')), false)
  assert.match(bomToCsv(bom.rows), /R1,1,10k,R_0603,DNP,A,M/)
  assert.doesNotMatch(bomToCsv(bom.rows), /R2 R10,2,10k,R_0603,DNP/)
  const unit = { ref: 'U1', libId: 'Amplifier:LM358', value: 'LM358', footprint: 'SOIC-8', unit: 1 }
  const units = [unit, { ...unit, unit: 2 }]
  assert.deepEqual(duplicateSymbolRefs(units), [])
  assert.equal(buildBom(units).totals.components, 1)
  for (const problem of [unit, { ...unit, unit: 2, mpn: 'B' }, { ...unit, unit: 2, dnp: true }]) {
    assert.deepEqual(duplicateSymbolRefs([unit, problem]), ['U1'])
    const conflict = buildBom([unit, problem])
    assert.equal(conflict.totals.components, 0)
    assert.match(conflict.audit[0].issues.join(), /重复/)
    assert.match(bomMarkdown({ bom: conflict }), /U1/)
  }
  const empty = [{ ref: 'R1' }]
  fillFootprintsFromBoard(empty, [{ ref: 'R1', libId: 'R_0402' }, { ref: 'R1', libId: 'R_0603' }])
  assert.ok(!empty[0].footprint)
  const boardOnly = buildBom([], { pcb: { footprints: [{ ref: 'J1', libId: 'PinHeader_1x02' }] } })
  assert.equal(boardOnly.totals.components, 0)
  assert.equal(boardOnly.audit[0].canLocate, true)
  assert.deepEqual(boardOnly.audit[0].issues, [])
}

function projectCases() {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'pcb-bom-audit-'))
  try {
    const sch = `(kicad_sch
      (lib_symbols (symbol "Device:R" (property "Footprint" "R_0603")))
      (symbol (lib_id "Device:R") (at 10 10) (dnp yes)
        (property "Reference" "R1") (property "Value" "10k")
        (property "Manufacturer Part Number" "RC-100") (property "Manufacturer" "M")
        (property "LCSC Part #" "C1234") (property "Tolerance" "1%"))
      (symbol (lib_id "Device:C") (at 20 10) (property "Reference" "C1") (property "Value" "10n"))
      (symbol (lib_id "Device:C") (at 30 10) (property "Reference" "C2") (property "Value" "10n"))
      (symbol (lib_id "Device:R") (at 40 10) (on_board no) (property "Reference" "R2") (property "Value" "10k"))
      (symbol (lib_id "Device:R") (at 50 10) (property "Reference" "R3") (property "Value" "1k"))
      (symbol (lib_id "Device:R") (at 60 10) (property "Reference" "R4") (property "Value" "1k"))) `
    const board = `(kicad_pcb
      (footprint "R_0402" (layer "B.Cu") (at 12 10) (attr smd)
        (property "Reference" "R1") (property "Value" "100k") (property "MPN" "RC-200"))
      (footprint "C_0603" (layer "F.Cu") (at 22 10) (attr smd dnp exclude_from_bom)
        (property "Reference" "C1") (property "Value" "10n") (property "MPN" "CAP-01"))
      (footprint "C_0805" (layer "F.Cu") (at 32 10) (property "Reference" "C2"))
      (footprint "C_0603" (layer "F.Cu") (at 42 10) (property "Reference" "C2"))
      (footprint "PinHeader_1x02" (layer "B.Cu") (at 11 15) (property "Reference" "J1"))
      (footprint "Fiducial" (layer "F.Cu") (at 13 15) (attr board_only) (property "Reference" "FID1"))
      (footprint "SOIC-8" (layer "F.Cu") (at 14 15) (property "Reference" "U2") (property "Value" "TJA1050")
        (pad "1" smd rect (at 1 1) (size 1 1) (layers "F.Cu"))))`
    fs.writeFileSync(path.join(dir, 'audit.kicad_sch'), sch)
    fs.writeFileSync(path.join(dir, 'audit.kicad_pcb'), board)
    const model = loadProjectModel(resolveProjectTarget(dir, dir))
    const find = (ref) => model.bom.audit.find((entry) => entry.ref === ref)
    const r1 = find('R1')
    assert.equal(r1.mpn, 'RC-100')
    assert.equal(r1.manufacturer, 'M')
    assert.equal(r1.supplierCode, 'C1234')
    assert.equal(r1.tolerance, '1%')
    assert.equal(r1.footprintSource, 'library')
    assert.equal(r1.layer, 'B.Cu')
    assert.equal(r1.canLocate, true)
    assert.match(r1.issues.join(), /100k/)
    assert.match(r1.issues.join(), /RC-200/)
    assert.match(r1.issues.join(), /R_0402/)
    assert.match(r1.issues.join(), /贴装/)
    const fp = model.pcb.footprints.find((footprint) => footprint.ref === 'R1')
    assert.equal(fp.schematicDnp, true)
    assert.equal(fp.dnp, false)
    assert.equal(find('C1').footprintSource, 'board')
    assert.equal(find('C1').mpn, 'CAP-01')
    assert.match(find('C1').issues.join(), /计入 BOM/)
    assert.match(find('C1').issues.join(), /不贴装/)
    assert.equal(find('C2').canLocate, false)
    assert.equal(find('C2').footprint, '')
    assert.match(find('C2').issues.join(), /重复/)
    assert.match(find('J1').issues.join(), /原理图缺少/)
    assert.equal(find('J1').included, false)
    assert.deepEqual(find('FID1').issues, [])
    assert.deepEqual(find('R2').issues, [])
    assert.match(find('R3').issues.join(), /PCB 缺少/)
    assert.match(find('U2').issues.join(), /8/)
    assert.match(bomCsv(model), /RC-100,M,C1234/)
    assert.match(bomMarkdown(model), /RC-200/)
    assert.doesNotMatch(bomCsv(model), /J1|FID1/)
    assert.equal(fs.readFileSync(path.join(dir, 'audit.kicad_sch'), 'utf8'), sch)
    assert.equal(fs.readFileSync(path.join(dir, 'audit.kicad_pcb'), 'utf8'), board)
  } finally {
    fs.rmSync(dir, { recursive: true, force: true })
  }
}

export function verifyBomAuditCases() {
  groupingCases()
  projectCases()
}

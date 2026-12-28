import assert from 'node:assert/strict'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import * as THREE from 'three'
import { assemblyFrame, groupAssemblyPads } from '../../client/render/assembly.js'
import { loadAssembly } from '../../client/render/assembly-step.js'
import { buildPcb3DScene } from '../../client/render/pcb3d-scene.js'
import { assemblyLibraries, assemblyModels, bindGeneratedModels, resolveAssemblyFile } from '../../host/assembly-models.js'
import { findKicadCli } from '../../host/fab-kicad.js'
import { exportFabrication } from '../../host/fab-export.js'
import { loadProjectModel, resolveProjectTarget } from '../../host/model.js'

function positioning() {
  const refs = [{ ref: 'R?' }, { ref: 'R?' }, { ref: '' }]
  const a = { ref: 'R?', footprintIndex: 1 }
  const b = { ref: '', footprintIndex: 2 }
  const grouped = groupAssemblyPads(refs, [a, b, { ref: 'R?' }, { ref: '' }])
  assert.deepEqual([...grouped], [[refs[1], [a]], [refs[2], [b]]])
  for (const angle of [0, 90, 42, -90, 180]) {
    for (const layer of ['F.Cu', 'B.Cu']) {
      const fp = { x: 34, y: 55, angle, layer }
      const pads = [{ x: 29, y: 58, w: 1, h: 2, angle: -angle, pin: '2' }, { x: 31, y: 57, w: 2, h: 1, pin: '1' }]
      const frame = assemblyFrame(fp, pads)
      for (const [i, p] of frame.pads.entries()) {
        const v = new THREE.Vector3(p.x, 0, p.z).applyAxisAngle(new THREE.Vector3(0, 1, 0), frame.yaw)
        assert.ok(Math.abs(frame.x + v.x - pads[i].x) < 1e-8)
        assert.ok(Math.abs(frame.y + frame.sign * v.z - pads[i].y) < 1e-8)
        assert.equal(p.pin, pads[i].pin)
      }
    }
  }
}

function sample() {
  function part(n, extra, side = 'F', angle = 0) {
    const x = 6 + 6 * n
    return '(footprint "tscircuit:resistor_res0603" (layer "' + side + '.Cu") (at ' + x + ' 10 ' + angle + ') ' +
      '(property "Reference" "R' + n + '" (at 0 0) (layer "' + side + '.SilkS")) (property "Value" "10k" (at 0 2) (layer "' + side + '.Fab")) ' +
      [-0.825, 0.825].map((dx, i) => '(pad "' + (i + 1) + '" smd rect (at ' + dx + ' 0 ' + angle +
        ') (size 0.8 0.95) (layers "' + side + '.Cu" "' + side + '.Mask"))').join(' ') + ' ' + extra + ')'
  }
  return ['(kicad_pcb (version 20240108) (generator pcbnew) (general (thickness 1.6))',
    '(layers (0 "F.Cu" signal) (31 "B.Cu" signal) (44 "Edge.Cuts" user))',
    '(gr_rect (start 0 0) (end 38 20) (stroke (width 0.1) (type default)) (fill no) (layer "Edge.Cuts"))',
    part(1, ''), part(2, '(model "part.step" (offset (xyz 0.25 0 0)))', 'B', 90),
    part(3, '(attr smd dnp) (model "part.step")'), part(4, '(model "absent.step")'),
    '(footprint "MountingHole" (layer "F.Cu") (at 3 3) (attr board_only exclude_from_bom exclude_from_pos_files) (property "Reference" "H1" (at 0 0) (layer "F.SilkS")) (pad "" np_thru_hole circle (at 0 0) (size 2 2) (drill 2) (layers "*.Cu" "*.Mask"))))',
  ].join('\n')
}

export async function verifyAssemblyCases() {
  positioning()
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'pcb-assembly-test-'))
  try {
    const file = path.join(dir, 'assembly.kicad_pcb')
    const text = sample()
    fs.writeFileSync(file, text)
    const model = loadProjectModel(resolveProjectTarget(dir, file))
    assert.ok(model.project.assemblyRevision)
    const bare = buildPcb3DScene(model)
    assert.equal(bare.parts.length, 3)
    const holes = new THREE.Raycaster(new THREE.Vector3(-16, 5, -7), new THREE.Vector3(0, -1, 0))
    assert.equal(holes.intersectObjects(bare.pickables).length, 0)
    bare.dispose()
    const local = path.join(dir, 'part.step')
    fs.writeFileSync(local, 'invalid')
    assert.equal(resolveAssemblyFile('https://example.org/model.step', dir, []), '')
    assert.equal(resolveAssemblyFile('../part.step', dir, []), '')
    assert.equal(resolveAssemblyFile('./part.step', dir, []), fs.realpathSync(local))
    if (process.platform !== 'win32') {
      fs.symlinkSync(local, path.join(dir, 'link.step'))
      assert.equal(resolveAssemblyFile('link.step', dir, []), '')
    }
    await assert.rejects(assemblyModels(model, 'old'), /已变化/)
    const cli = process.env.PLANB_KICAD_CLI && findKicadCli(dir)
    const library = cli && assemblyLibraries(cli).find(root => fs.existsSync(path.join(root, 'Resistor_SMD.3dshapes/R_0603_1608Metric.step')))
    if (!library) return false
    fs.copyFileSync(path.join(library, 'Resistor_SMD.3dshapes/R_0603_1608Metric.step'), local)
    const bound = bindGeneratedModels(text, model, cli)
    assert.ok(bound.includes('R_0603_1608Metric.step'))
    const preview = await assemblyModels(model, model.project.assemblyRevision)
    assert.deepEqual(preview.instances.map(p => p.source), ['library', 'board'])
    const { models, reasons } = await loadAssembly(preview)
    assert.equal(models.size, 2)
    assert.equal(reasons.size, 1)
    const scene = buildPcb3DScene(model, { models })
    assert.deepEqual(scene.parts.map(p => p.local), [true, true, false])
    assert.ok(Math.abs(scene.parts[0].bounds.min.y - 0.8) < 0.002)
    const bottom = scene.parts[1].bounds
    assert.ok(Math.abs(bottom.max.y + 0.8) < 0.002)
    assert.ok(Math.abs(bottom.getCenter(new THREE.Vector3()).z + 0.25) < 0.002)
    scene.dispose()
    assert.equal(fs.readFileSync(file, 'utf8'), text)
    fs.writeFileSync(file, bound)
    const result = await exportFabrication({ projectDir: dir, boardFile: file, engine: 'kicad', includeStep: true })
    assert.equal(result.assembly.status, 'exported', result.assembly.reason)
    assert.equal(result.assembly.count, 2)
    assert.deepEqual(result.assembly.missing, ['R4'])
    assert.ok(fs.existsSync(result.files.assembly))
    assert.equal(fs.readFileSync(file, 'utf8'), bound)
    return true
  } finally {
    fs.rmSync(dir, { recursive: true, force: true })
  }
}

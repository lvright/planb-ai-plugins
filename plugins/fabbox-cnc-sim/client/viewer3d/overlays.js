/**
 * 覆盖层：目标轮廓、刀路与刀具。
 *
 * 刀路按工序拆成独立线段批次，播放时只改 instanceCount，不重建几何；
 * 刀具按真实类型与直径建模，刀尖贴当前刀位点。
 */
import * as THREE from 'three'
import { LineSegments2 } from 'three/addons/lines/LineSegments2.js'
import { LineSegmentsGeometry } from 'three/addons/lines/LineSegmentsGeometry.js'
import { LineMaterial } from 'three/addons/lines/LineMaterial.js'

function buildCircle(cx, cy, r, z, segments = 56) {
  const points = []
  for (let index = 0; index <= segments; index += 1) {
    const angle = (index / segments) * Math.PI * 2
    points.push({ x: cx + Math.cos(angle) * r, y: cy + Math.sin(angle) * r, z })
  }
  return points
}

export class TargetView {
  constructor(job, theme) {
    this.job = job
    this.theme = theme
    this.group = new THREE.Group()
    this.group.visible = false
    this.build()
  }

  build() {
    const target = this.job.target
    if (!target || target.kind !== '2d') return
    const z = -(Number(target.faceDepth) || 1) + 0.05
    const floats = []
    const addLoop = (loop) => {
      const count = Math.floor(loop.length / 2)
      for (let index = 0; index < count; index += 1) {
        const next = (index + 1) % count
        floats.push(loop[index * 2], loop[index * 2 + 1], z, loop[next * 2], loop[next * 2 + 1], z)
      }
    }
    for (const loop of target.outerLoops) addLoop(loop)
    for (const loop of target.innerLoops) addLoop(loop)
    for (const pocket of target.pockets) addLoop(pocket.loop)
    for (const hole of target.holes) {
      const circle = buildCircle(hole.x, hole.y, hole.r, z)
      for (let index = 0; index + 1 < circle.length; index += 1) {
        const a = circle[index]
        const b = circle[index + 1]
        floats.push(a.x, a.y, a.z, b.x, b.y, b.z)
      }
    }
    if (!floats.length) return
    const dash = Math.max(0.35, Math.min(2.4, Math.max(this.job.stock.x, this.job.stock.y) / 52))
    this.material = new LineMaterial({
      color: this.theme.target.clone(),
      linewidth: 1.35,
      dashed: true,
      dashSize: dash,
      gapSize: dash * 0.65,
      transparent: true,
      opacity: 0.9,
      depthTest: true,
      depthWrite: false,
      toneMapped: false,
    })
    const geometry = new LineSegmentsGeometry()
    geometry.setPositions(floats)
    this.geometry = geometry
    this.line = new LineSegments2(geometry, this.material)
    this.line.computeLineDistances()
    this.line.renderOrder = 6
    this.group.add(this.line)
  }

  setVisible(visible) {
    this.group.visible = Boolean(visible)
  }

  setResolution(width, height) {
    if (this.material) this.material.resolution.set(width, height)
  }

  setTheme(theme) {
    this.theme = theme
    if (this.material) this.material.color.copy(theme.target)
  }

  setClipping(planes) {
    if (!this.material) return
    this.material.clippingPlanes = planes || []
    this.material.needsUpdate = true
  }

  dispose() {
    if (this.geometry) this.geometry.dispose()
    if (this.material) this.material.dispose()
  }
}

function toolShape(tool, scale = 1) {
  const type = String(tool.type || 'flat')
  const diameter = Math.max(0.2, Number(tool.diameter) || 6)
  const radius = diameter / 2
  const length = Math.max(8, Number(tool.length) || 40)
  const cornerRadius = Math.max(0, Number(tool.cornerRadius) || 0)
  const tipAngle = Math.max(30, Math.min(170, Number(tool.tipAngle) || 118))
  const group = new THREE.Group()
  // 高速钢 / 硬质合金的金属质感：刀刃亮、刀柄暗、夹持更暗，三级材质拉开层次。
  const bodyMaterial = new THREE.MeshStandardMaterial({ color: 0xe8eef6, metalness: 0.9, roughness: 0.22, envMapIntensity: 1.1 })
  const shankMaterial = new THREE.MeshStandardMaterial({ color: 0xa8b4c2, metalness: 0.85, roughness: 0.3 })
  const holderMaterial = new THREE.MeshStandardMaterial({ color: 0x5f6c7c, metalness: 0.7, roughness: 0.42 })
  const addCylinder = (topRadius, bottomRadius, height, z, material, radialSegments = 24) => {
    const mesh = new THREE.Mesh(new THREE.CylinderGeometry(topRadius, bottomRadius, height, radialSegments), material)
    mesh.rotation.x = Math.PI / 2
    mesh.position.z = z + height / 2
    mesh.castShadow = false
    group.add(mesh)
    return mesh
  }
  // 螺旋刃槽：切削段表面用若干条扭曲的深色条带近似容屑槽，
  // 视觉上是铣刀刃而不是光轴；条带随高度扭转形成螺旋感。
  const addFlutes = (fluteRadius, fluteLength, zStart, count = 3, twist = 2.2) => {
    const steps = 10
    const segmentHeight = fluteLength / steps
    for (let flute = 0; flute < count; flute += 1) {
      const startAngle = (flute / count) * Math.PI * 2
      const angleStep = (twist * Math.PI) / steps
      for (let step = 0; step < steps; step += 1) {
        const angle = startAngle + step * angleStep
        const nextAngle = startAngle + (step + 1) * angleStep
        const midAngle = (angle + nextAngle) / 2
        const geometry = new THREE.CylinderGeometry(
          fluteRadius * 1.006, fluteRadius * 1.006, segmentHeight * 1.02,
          5, 1, true, midAngle - 0.16, 0.32,
        )
        const mesh = new THREE.Mesh(geometry, holderMaterial)
        mesh.rotation.x = Math.PI / 2
        mesh.rotation.y = -angleStep / 2
        mesh.position.z = zStart + step * segmentHeight + segmentHeight / 2
        group.add(mesh)
      }
    }
  }
  // 工厂刀头总成：刀具圆柱柄 → ER 弹簧筒夹（锥套+缝）→ 锁紧螺帽（锥口+扳手平面）
  // → 刀具体 → BT30 7:24 锥（向上渐宽）→ 法兰盘 → 主轴鼻端（螺栓圈）→ 拉钉。
  // 整体按毛坯尺度缩放：root 固定在刀柄顶端连接点，asm 内部缩放，保证缩放后接口不漂移。
  const buildSpindleAssembly = (shankTopZ, shankRadiusMm) => {
    const root = new THREE.Group()
    root.position.z = shankTopZ
    const asm = new THREE.Group()
    // 接口半径先除以缩放系数，缩放后正好贴合未缩放的刀具柄部。
    const jointScale = scale > 1e-6 ? 1 / scale : 1
    const shankR = Math.max(2.5, shankRadiusMm * jointScale)
    asm.scale.setScalar(scale)
    root.add(asm)
    const colletNutMaterial = new THREE.MeshStandardMaterial({ color: 0x3a4654, metalness: 0.82, roughness: 0.34 })
    const colletMaterial = new THREE.MeshStandardMaterial({ color: 0xc8d2de, metalness: 0.88, roughness: 0.26 })
    const bodySteelMaterial = new THREE.MeshStandardMaterial({ color: 0x9aa5b2, metalness: 0.8, roughness: 0.3 })
    const darkMaterial = new THREE.MeshStandardMaterial({ color: 0x303a46, metalness: 0.8, roughness: 0.3 })
    const addPart = (mesh, z) => {
      mesh.rotation.x = Math.PI / 2
      mesh.position.z = z
      mesh.castShadow = false
      asm.add(mesh)
      return mesh
    }
    // ER 锥半角约 8°：小端贴刀柄，大端进螺帽。
    const erSmallR = shankR * 1.06
    const erLargeR = Math.max(erSmallR * 1.28, shankR + 2.2)
    const erLength = Math.max(6, shankR * 2.2)
    // 螺帽：前锥口 + 大圆柱段；刀具体同径圆柱；BT 锥向上渐宽；法兰最宽；鼻端螺栓圈。
    const nutR = erLargeR * 1.16
    const nutSkirtLen = Math.max(2.4, erLength * 0.4)
    const nutCylLen = Math.max(5, erLength * 0.62)
    const bodyLen = Math.max(4, shankR * 1.6)
    const taperSmallR = nutR * 0.98
    const taperLargeR = taperSmallR * 1.9
    const taperLen = Math.max(10, taperLargeR * 1.1)
    const flangeR = taperLargeR * 1.18
    const flangeLen = Math.max(3, flangeR * 0.22)
    const noseR = flangeR * 0.99
    const noseLen = Math.max(3, flangeR * 0.26)
    const studR = taperLargeR * 0.22
    const studLen = Math.max(5, studR * 2.8)

    let z = 0
    // ER 筒夹锥套：亮色薄锥从刀柄处伸出，锥面 4 条缝表达弹簧夹头。
    addPart(new THREE.Mesh(new THREE.CylinderGeometry(erLargeR, erSmallR, erLength, 26), colletMaterial), z + erLength / 2)
    for (let slot = 0; slot < 4; slot += 1) {
      const angle = (slot / 4) * Math.PI * 2 + 0.4
      const slotMesh = new THREE.Mesh(
        new THREE.BoxGeometry(Math.max(0.4, erSmallR * 0.12), Math.max(0.4, erSmallR * 0.12), erLength * 0.82),
        darkMaterial,
      )
      slotMesh.position.set(Math.cos(angle) * erSmallR * 0.98, Math.sin(angle) * erSmallR * 0.98, z + erLength / 2)
      slotMesh.rotation.z = angle + Math.PI / 2
      slotMesh.castShadow = false
      asm.add(slotMesh)
    }
    // 锁紧螺帽：底部 30° 锥口罩住筒夹小端，圆柱段带 6 处扳手平面。
    addPart(new THREE.Mesh(new THREE.CylinderGeometry(nutR, erLargeR * 0.86, nutSkirtLen, 26), colletNutMaterial), z + nutSkirtLen / 2)
    z += nutSkirtLen
    addPart(new THREE.Mesh(new THREE.CylinderGeometry(nutR, nutR * 0.99, nutCylLen, 26), colletNutMaterial), z + nutCylLen / 2)
    for (let flat = 0; flat < 6; flat += 1) {
      const angle = (flat / 6) * Math.PI * 2
      const flatMesh = new THREE.Mesh(
        new THREE.BoxGeometry(nutR * 0.34, nutR * 0.2, nutCylLen * 0.42),
        darkMaterial,
      )
      flatMesh.position.set(Math.cos(angle) * nutR * 0.99, Math.sin(angle) * nutR * 0.99, z + nutCylLen / 2)
      flatMesh.rotation.z = angle
      flatMesh.castShadow = false
      asm.add(flatMesh)
    }
    z += nutCylLen
    // 刀具体：螺帽之上的等径圆柱。
    addPart(new THREE.Mesh(new THREE.CylinderGeometry(nutR * 0.96, nutR * 0.96, bodyLen, 26), bodySteelMaterial), z + bodyLen / 2)
    z += bodyLen
    // BT 7:24 锥：向上渐宽，大端接法兰。
    addPart(new THREE.Mesh(new THREE.CylinderGeometry(taperLargeR, taperSmallR, taperLen, 26), bodySteelMaterial), z + taperLen / 2)
    z += taperLen
    // 法兰盘：最宽圆盘，外缘一圈 V 形环槽（深色细环）。
    addPart(new THREE.Mesh(new THREE.CylinderGeometry(flangeR, flangeR * 0.97, flangeLen, 30), bodySteelMaterial), z + flangeLen / 2)
    addPart(new THREE.Mesh(new THREE.CylinderGeometry(flangeR * 1.001, flangeR * 1.001, flangeLen * 0.3, 30, 1, true), darkMaterial), z + flangeLen * 0.36)
    z += flangeLen
    // 主轴鼻端：与法兰同径的端面盘 + 6 个螺栓头，表示主轴座。
    addPart(new THREE.Mesh(new THREE.CylinderGeometry(noseR, noseR, noseLen, 30), colletNutMaterial), z + noseLen / 2)
    for (let bolt = 0; bolt < 6; bolt += 1) {
      const angle = (bolt / 6) * Math.PI * 2 + 0.26
      const boltMesh = new THREE.Mesh(new THREE.CylinderGeometry(noseR * 0.08, noseR * 0.08, noseLen * 0.5, 8), darkMaterial)
      boltMesh.rotation.x = Math.PI / 2
      boltMesh.position.set(Math.cos(angle) * noseR * 0.8, Math.sin(angle) * noseR * 0.8, z + noseLen * 0.8)
      boltMesh.castShadow = false
      asm.add(boltMesh)
    }
    z += noseLen
    // 拉钉：从法兰中心向上伸出的细杆，插入主轴拉刀机构。
    addPart(new THREE.Mesh(new THREE.CylinderGeometry(studR, studR * 0.8, studLen, 14), darkMaterial), z + studLen / 2)
    return root
  }
  const holder = (shankTopZ, shankRadius) => buildSpindleAssembly(shankTopZ, shankRadius)
  if (type === 'drill') {
    const pointHeight = Math.max(0.3, radius / Math.tan((tipAngle * Math.PI) / 360))
    const point = new THREE.Mesh(new THREE.ConeGeometry(radius, pointHeight, 24), bodyMaterial)
    point.rotation.x = Math.PI
    point.position.z = pointHeight / 2
    point.castShadow = false
    group.add(point)
    const bodyLength = Math.max(4, Math.min(length * 0.55, 42))
    addCylinder(radius, radius, bodyLength, pointHeight, shankMaterial, 20)
    // 麻花钻的两条容屑槽沿轴向扭转，比立铣刀更陡。
    addFlutes(radius, bodyLength, pointHeight, 2, 3.4)
    const shankLength = Math.max(0.5, length - pointHeight - bodyLength)
    addCylinder(radius * 0.72, radius * 0.72, shankLength, pointHeight + bodyLength, shankMaterial, 16)
    holder(pointHeight + bodyLength + shankLength, radius * 0.72)
    return group
  }
  if (type === 'ball') {
    const ball = new THREE.Mesh(new THREE.SphereGeometry(radius, 24, 16), bodyMaterial)
    ball.position.z = radius
    ball.castShadow = false
    group.add(ball)
    const shankLength = Math.max(0.5, length - radius * 0.7)
    addCylinder(radius * 0.78, radius * 0.78, shankLength, radius * 0.7, shankMaterial, 20)
    // 球头刀刃槽只覆盖圆柱过渡段。
    addFlutes(radius * 0.78, Math.min(shankLength, length * 0.4), radius * 0.7, 2, 2.0)
    holder(radius * 0.7 + shankLength, radius * 0.78)
    return group
  }
  if (type === 'wire') {
    addCylinder(0.2, 0.2, Math.max(10, length), 0, bodyMaterial, 8)
    return group
  }
  if (type === 'face') {
    const thickness = Math.max(2, Math.min(10, diameter * 0.16))
    addCylinder(radius, radius, thickness, 0, bodyMaterial, 28)
    // 圆周刀片；面铣刀的真实切削刃在盘底外缘，用低矮的深色环带提示。
    addCylinder(radius * 0.99, radius * 0.99, 0.8, 0, holderMaterial, 28)
    // 盘面上等分的刀片座：6 个楔形凸起提示可转位刀片布局。
    const insertCount = 6
    const insertMaterial = new THREE.MeshStandardMaterial({ color: 0xf2c14e, metalness: 0.55, roughness: 0.5 })
    for (let index = 0; index < insertCount; index += 1) {
      const angle = (index / insertCount) * Math.PI * 2
      const insert = new THREE.Mesh(new THREE.BoxGeometry(radius * 0.22, radius * 0.16, thickness * 0.5), insertMaterial)
      insert.position.set(Math.cos(angle) * radius * 0.8, Math.sin(angle) * radius * 0.8, thickness * 0.72)
      insert.rotation.z = angle
      group.add(insert)
    }
    const shankLength = Math.max(2, length - thickness)
    addCylinder(radius * 0.3, radius * 0.3, shankLength, thickness, shankMaterial, 18)
    holder(thickness + shankLength, radius * 0.3)
    return group
  }
  // 平底立铣刀；cornerRadius > 0 时在刀尖补圆角环，视觉上区分牛鼻刀。
  const fluteLength = Math.max(4, Math.min(length * 0.52, 30))
  addCylinder(radius, radius, fluteLength, 0, bodyMaterial, 24)
  addFlutes(radius, fluteLength, 0, 3, 2.2)
  if (cornerRadius > 0.01) {
    const torus = new THREE.Mesh(new THREE.TorusGeometry(radius - cornerRadius, cornerRadius, 8, 24), bodyMaterial)
    torus.rotation.x = Math.PI / 2
    torus.position.z = cornerRadius
    torus.castShadow = false
    group.add(torus)
  }
  const shankLength = Math.max(0.5, length - fluteLength)
  addCylinder(radius * 0.62, radius * 0.62, shankLength, fluteLength, shankMaterial, 18)
  holder(fluteLength + shankLength, radius * 0.62)
  return group
}

export class ToolpathView {
  constructor(job, theme) {
    this.job = job
    this.theme = theme
    this.group = new THREE.Group()
    this.lines = []
    this.activeOp = null
    this.pathLength = Math.max(1, job.pathLength || 1)
    this.toolGroup = new THREE.Group()
    this.toolGroup.visible = false
    this.toolKey = ''
    // 刀具总成（含刀柄与主轴端）按毛坯短边自适应缩放：微径刀（Ø0.1）配 Ø12 刀柄会
    // 比小件毛坯还大，等比缩小后既保留工厂刀头的样子，又不会盖住零件。
    const stock = job.stock || {}
    const stockSpan = Math.max(Number(stock.x) || 40, Number(stock.y) || 40, Number(stock.z) || 10)
    this.toolAssemblyScale = THREE.MathUtils.clamp(stockSpan / 60, 0.28, 1.15)
    this.buildLines()
    this.group.add(this.toolGroup)
  }

  buildLines() {
    const byOp = new Map()
    for (const segment of this.job.segments || []) {
      // 安全高度上的快移只在视图里画成很淡的线；完全高于工件的水平快移不画，避免长竖线穿出画面。
      if (segment.rapid && segment.z0 > 1.5 && segment.z1 > 1.5) continue
      const key = segment.op + ':' + (segment.rapid ? 'r' : 'f')
      if (!byOp.has(key)) byOp.set(key, [])
      byOp.get(key).push(segment)
    }
    for (const [key, segments] of byOp) {
      const [opText, kind] = key.split(':')
      const opOrder = Number(opText)
      const op = this.job.ops.find((item) => item.order === opOrder)
      const rapid = kind === 'r'
      const floats = []
      const starts = []
      for (const segment of segments) {
        floats.push(segment.x0, segment.y0, segment.z0, segment.x1, segment.y1, segment.z1)
        starts.push(segment.start)
      }
      const geometry = new LineSegmentsGeometry()
      geometry.setPositions(floats)
      const material = new LineMaterial({
        color: new THREE.Color(rapid ? this.theme.rapid : (op ? op.color : '#5b8def')),
        linewidth: rapid ? 0.9 : 1.55,
        transparent: true,
        opacity: rapid ? 0.12 : 0.86,
        depthTest: true,
        depthWrite: false,
        toneMapped: false,
      })
      const line = new LineSegments2(geometry, material)
      line.renderOrder = 3
      this.group.add(line)
      this.lines.push({ line, geometry, material, starts, op: opOrder, rapid, baseOpacity: material.opacity })
    }
  }

  setResolution(width, height) {
    for (const entry of this.lines) entry.material.resolution.set(width, height)
  }

  setVisible(visible) {
    this.group.visible = Boolean(visible)
  }

  setTheme(theme) {
    this.theme = theme
    for (const entry of this.lines) {
      if (entry.rapid) entry.material.color.copy(theme.rapid)
      else {
        const op = this.job.ops.find((item) => item.order === entry.op)
        entry.material.color.set(op ? op.color : '#5b8def')
      }
    }
  }

  setActiveOp(opOrder) {
    this.activeOp = opOrder === null || opOrder === undefined ? null : Number(opOrder)
    for (const entry of this.lines) {
      const active = this.activeOp === null || entry.op === this.activeOp
      entry.material.opacity = entry.baseOpacity * (active ? 1 : 0.24)
    }
  }

  _upperBound(starts, value) {
    let low = 0
    let high = starts.length
    while (low < high) {
      const mid = (low + high) >> 1
      if (starts[mid] <= value) low = mid + 1
      else high = mid
    }
    return low
  }

  setProgress(progress) {
    const cutoff = Math.max(0, Math.min(1, progress)) * this.pathLength
    for (const entry of this.lines) {
      const count = this._upperBound(entry.starts, cutoff)
      entry.geometry.instanceCount = Math.max(0, count)
      entry.line.visible = count > 0
    }
    this.updateTool(progress)
  }

  updateTool(progress) {
    const segments = this.job.segments || []
    if (!segments.length) return
    const cutoff = Math.max(0, Math.min(1, progress)) * this.pathLength
    let segment = segments[segments.length - 1]
    for (const item of segments) {
      if (item.start <= cutoff && cutoff <= item.end) {
        segment = item
        break
      }
    }
    const span = Math.max(1e-6, segment.end - segment.start)
    const ratio = Math.max(0, Math.min(1, (cutoff - segment.start) / span))
    const x = segment.x0 + (segment.x1 - segment.x0) * ratio
    const y = segment.y0 + (segment.y1 - segment.y0) * ratio
    const z = segment.z0 + (segment.z1 - segment.z0) * ratio
    const op = this.job.ops.find((item) => item.order === segment.op)
    const tool = (this.job.tools || []).find((item) => String(item.id) === String(segment.tool || (op && op.tool)))
      || { type: 'flat', diameter: 6, length: 40 }
    const key = [tool.type, tool.diameter, tool.length, tool.cornerRadius, tool.tipAngle].join('|')
    if (key !== this.toolKey) this.configureTool(tool)
    this.toolGroup.position.set(x, y, z)
    // 刀尖对准轨迹点：toolShape 以刀尖为 z=0 向上建模，姿态保持 Z 向上。
    this.toolGroup.visible = progress < 0.999
  }

  configureTool(tool) {
    for (const child of [...this.toolGroup.children]) {
      this.toolGroup.remove(child)
      child.traverse((object) => {
        if (object.geometry) object.geometry.dispose()
        if (object.material) object.material.dispose()
      })
    }
    this.toolKey = [tool.type, tool.diameter, tool.length, tool.cornerRadius, tool.tipAngle].join('|')
    this.toolGroup.add(toolShape(tool, this.toolAssemblyScale))
  }

  maxAssemblyTopZ() {
    // 刀尖贴着轨迹点移动，取景只需覆盖「最高轨迹点 + 装配伸出高度」。
    // 装配高度在构造时对每把刀具各建一次形状测得，避免播放中途主轴端才被裁出画面。
    const stockSpan = Math.max(Number(this.job.stock && this.job.stock.z) || 10, 10)
    let highest = -Infinity
    for (const segment of this.job.segments || []) {
      if (segment.z0 > highest) highest = segment.z0
      if (segment.z1 > highest) highest = segment.z1
    }
    if (!Number.isFinite(highest)) highest = stockSpan * 0.35
    let topLocal = 0
    for (const tool of this.job.tools || []) {
      const shape = toolShape(tool, this.toolAssemblyScale)
      shape.updateWorldMatrix(true, true)
      const box = new THREE.Box3().setFromObject(shape)
      if (Number.isFinite(box.max.z) && box.max.z > topLocal) topLocal = box.max.z
      shape.traverse((object) => {
        if (object.geometry) object.geometry.dispose()
        if (object.material) object.material.dispose()
      })
    }
    if (!(topLocal > 0)) topLocal = stockSpan * 0.9
    return highest + topLocal
  }

  dispose() {
    for (const entry of this.lines) {
      entry.geometry.dispose()
      entry.material.dispose()
    }
    this.toolGroup.traverse((object) => {
      if (object.geometry) object.geometry.dispose()
      if (object.material) object.material.dispose()
    })
  }
}

/**
 * 零件实体图层：v3 实体网格、硬边特征线、偏差热图与残料补片。
 *
 * 顶面/型腔底面用同一套偏差纹理着色：纹理来自宿主场数据，与报告同源。
 * 侧壁与底面不参与比较，只表现材质与阴影。
 */
import * as THREE from 'three'
import { LineSegments2 } from 'three/addons/lines/LineSegments2.js'
import { LineSegmentsGeometry } from 'three/addons/lines/LineSegmentsGeometry.js'
import { LineMaterial } from 'three/addons/lines/LineMaterial.js'

const MATERIAL_INDEX = { top: 0, floor: 1, wall: 2, bottom: 3, residual: 4 }

// 点是否在二维闭环内；target 的环是 x/y 交替的扁平数组。
function pointInRing(x, y, ring) {
  let inside = false
  const count = Math.floor(ring.length / 2)
  for (let i = 0, j = count - 1; i < count; j = i++) {
    const xi = ring[i * 2]
    const yi = ring[i * 2 + 1]
    const xj = ring[j * 2]
    const yj = ring[j * 2 + 1]
    if ((yi > y) !== (yj > y) && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) inside = !inside
  }
  return inside
}

// 残料补片落在孔/槽/型腔这类“顶面没有材料”的区域时，真实面模式仍要显示；
// 落在顶面上的残料由真实面本身表达，不能重复叠加。
function inVoidArea(x, y, target) {
  if (!target || target.kind !== '2d') return false
  for (const loop of target.innerLoops || []) if (loop && loop.length >= 6 && pointInRing(x, y, loop)) return true
  for (const hole of target.holes || []) {
    if (Number.isFinite(hole.x) && Number.isFinite(hole.y) && Number.isFinite(hole.r) && Math.hypot(x - hole.x, y - hole.y) <= hole.r) return true
  }
  for (const pocket of target.pockets || []) {
    const ring = pocket.loop || pocket.ring || pocket.outer || pocket.contour
    if (ring && ring.length >= 6 && pointInRing(x, y, ring)) return true
    if (Number.isFinite(pocket.x) && Number.isFinite(pocket.y) && Number.isFinite(pocket.r) && Math.hypot(x - pocket.x, y - pocket.y) <= pocket.r) return true
  }
  return false
}
const DEVIATION_RANGE = 4

function deviationTexture(field) {
  if (!field) return null
  const count = field.cols * field.rows
  const data = new Uint8Array(count)
  for (let index = 0; index < count; index += 1) {
    const value = field.diff[index]
    const boundary = field.boundary && field.boundary[index]
    const encoded = !boundary && Number.isFinite(value) ? (Math.max(-DEVIATION_RANGE, Math.min(DEVIATION_RANGE, value)) / DEVIATION_RANGE + 1) / 2 : 0.5
    data[index] = Math.max(0, Math.min(255, Math.round(encoded * 255)))
  }
  const texture = new THREE.DataTexture(data, field.cols, field.rows, THREE.RedFormat, THREE.UnsignedByteType)
  texture.minFilter = THREE.LinearFilter
  texture.magFilter = THREE.LinearFilter
  texture.wrapS = THREE.ClampToEdgeWrapping
  texture.wrapT = THREE.ClampToEdgeWrapping
  texture.needsUpdate = true
  return texture
}

function surfaceMaterial(theme, field, tolerance, baseColor, options = {}) {
  // 顶面/型腔底用 Lambert 漫反射：大平面不会出现 PBR 高光/环境反射形成的条纹。
  const material = new THREE.MeshLambertMaterial({
    color: baseColor.clone ? baseColor.clone() : baseColor,
    side: options.side || THREE.FrontSide,
  })
  // 顶面不读取场景环境贴图：大平面反射 RoomEnvironment 的亮面会形成斜向条纹。
  material.envMapIntensity = 0
  material.clipShadows = true
  if (!field) return material
  const texture = deviationTexture(field)
  const uniforms = {
    uDeviation: { value: texture },
    uRect: { value: new THREE.Vector4(field.x0, field.y0, field.x1 - field.x0, field.y1 - field.y0) },
    uCompare: { value: 0 },
    uRange: { value: DEVIATION_RANGE },
    uTolerance: { value: Math.max(0.02, tolerance || 0.3) },
    uResidual: { value: theme.residual.clone() },
    uOvercut: { value: theme.overcut.clone() },
  }
  material.userData.uniforms = uniforms
  material.userData.deviationTexture = texture
  material.onBeforeCompile = (shader) => {
    shader.uniforms.uDeviation = uniforms.uDeviation
    shader.uniforms.uRect = uniforms.uRect
    shader.uniforms.uCompare = uniforms.uCompare
    shader.uniforms.uRange = uniforms.uRange
    shader.uniforms.uTolerance = uniforms.uTolerance
    shader.uniforms.uResidual = uniforms.uResidual
    shader.uniforms.uOvercut = uniforms.uOvercut
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vCncWorld;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvCncWorld = (modelMatrix * vec4(transformed, 1.0)).xyz;')
    shader.fragmentShader = shader.fragmentShader
      .replace(
        '#include <common>',
        '#include <common>\nvarying vec3 vCncWorld;\nuniform sampler2D uDeviation;\nuniform vec4 uRect;\nuniform float uCompare;\nuniform float uRange;\nuniform float uTolerance;\nuniform vec3 uResidual;\nuniform vec3 uOvercut;',
      )
      .replace(
        '#include <color_fragment>',
        '#include <color_fragment>\nif (uCompare > 0.5) {\n  vec2 cncUv = (vCncWorld.xy - uRect.xy) / max(uRect.zw, vec2(1e-6));\n  float encoded = texture2D(uDeviation, clamp(cncUv, 0.0, 1.0)).r;\n  float deviation = (encoded * 2.0 - 1.0) * uRange;\n  float weight = smoothstep(uTolerance, uTolerance * 2.5, abs(deviation));\n  vec3 tint = deviation > 0.0 ? uResidual : uOvercut;\n  diffuseColor.rgb = mix(diffuseColor.rgb, tint, weight * 0.92);\n}',
      )
    material.userData.shader = shader
  }
  return material
}

export class PartView {
  constructor(job, theme) {
    this.job = job
    this.theme = theme
    this.group = new THREE.Group()
    this.materials = []
    this.compare = false
    this.clippingPlanes = []
    this.build(job, theme)
  }

  build(job, theme) {
    const mesh = job.mesh
    if (!mesh || !mesh.positions || !mesh.indices) throw new Error('报告缺少实体网格，无法渲染 3D 成型。')
    const geometry = new THREE.BufferGeometry()
    geometry.setAttribute('position', new THREE.BufferAttribute(mesh.positions, 3))
    geometry.setIndex(new THREE.BufferAttribute(mesh.indices, 1))
    for (const group of mesh.groups) {
      const index = MATERIAL_INDEX[group.name]
      if (index === undefined || !group.count) continue
      geometry.addGroup(group.start * 3, group.count * 3, index)
    }
    // 修正顶面/型腔底的单片反向三角形：共享顶点的法线会被一片反面平均歪，平面出现大片明暗带。
    const indexArray = geometry.getIndex().array
    const positions = mesh.positions
    for (const group of mesh.groups) {
      if (group.name !== 'top' && group.name !== 'floor') continue
      for (let cursor = group.start * 3; cursor + 2 < (group.start + group.count) * 3; cursor += 3) {
        const ia = indexArray[cursor]
        const ib = indexArray[cursor + 1]
        const ic = indexArray[cursor + 2]
        const ux = positions[ib * 3] - positions[ia * 3]
        const uy = positions[ib * 3 + 1] - positions[ia * 3 + 1]
        const vx = positions[ic * 3] - positions[ia * 3]
        const vy = positions[ic * 3 + 1] - positions[ia * 3 + 1]
        if (ux * vy - uy * vx < 0) {
          indexArray[cursor + 1] = ic
          indexArray[cursor + 2] = ib
        }
      }
    }
    geometry.getIndex().needsUpdate = true
    geometry.computeVertexNormals()
    this.geometry = geometry
    // 残料补片是叠加在名义实体上的诊断几何，剖切封盖只使用主实体，避免模板被补片边界干扰。
    const mainNames = new Set(['top', 'floor', 'wall', 'bottom'])
    if (mesh.groups.some((group) => group.name === 'residual')) {
      const mainIndices = []
      for (const group of mesh.groups) {
        if (!mainNames.has(group.name)) continue
        for (let cursor = group.start * 3; cursor < (group.start + group.count) * 3; cursor += 1) mainIndices.push(mesh.indices[cursor])
      }
      this.stencilGeometry = new THREE.BufferGeometry()
      this.stencilGeometry.setAttribute('position', geometry.getAttribute('position'))
      this.stencilGeometry.setIndex(new THREE.BufferAttribute(new Uint32Array(mainIndices), 1))
    } else {
      this.stencilGeometry = null
    }

    const tolerance = job.compare && Number.isFinite(job.compare.tolerance) ? job.compare.tolerance : 0.3
    const top = surfaceMaterial(theme, job.field, tolerance, theme.top)
    const floor = surfaceMaterial(theme, job.field, tolerance, theme.floor)
    const wall = new THREE.MeshStandardMaterial({ color: theme.wall, metalness: 0.32, roughness: 0.46, flatShading: true, envMapIntensity: 0.9 })
    const bottom = new THREE.MeshStandardMaterial({ color: theme.bottom, metalness: 0.2, roughness: 0.62, flatShading: true, side: THREE.FrontSide })
    const residual = new THREE.MeshStandardMaterial({ color: theme.residual, metalness: 0.18, roughness: 0.52, flatShading: true, side: THREE.DoubleSide })
    this.materials = [top, floor, wall, bottom, residual]
    this.topMaterial = top
    this.floorMaterial = floor
    this.wallMaterial = wall
    this.bottomMaterial = bottom
    this.residualMaterial = residual
    for (const material of this.materials) material.clipShadows = true

    this.mesh = new THREE.Mesh(geometry, this.materials)
    this.mesh.castShadow = true
    // 水平顶面不接收自阴影：平面+阴影贴图会在顶面产生大面积自阴影条纹。
    this.mesh.receiveShadow = false
    this.mesh.renderOrder = 1
    this.group.add(this.mesh)

    if (mesh.edges && mesh.edges.length >= 6) {
      const edgeGeometry = new LineSegmentsGeometry()
      edgeGeometry.setPositions(Array.from(mesh.edges))
      this.edgeMaterial = new LineMaterial({
        color: theme.edge.clone(),
        linewidth: 1.45,
        transparent: true,
        opacity: 0.72,
        depthTest: true,
        depthWrite: false,
        toneMapped: false,
      })
      this.edges = new LineSegments2(edgeGeometry, this.edgeMaterial)
      this.edges.renderOrder = 5
      this.group.add(this.edges)
    }
  }

  setResolution(width, height) {
    if (this.edgeMaterial) this.edgeMaterial.resolution.set(width, height)
  }

  /** 按结果场生成真实成型顶面：名义实体保留侧壁/底面，顶面用 4 分加密 + 场高度替换。 */
  buildMachined() {
    if (this.machinedBuilt) return
    this.machinedBuilt = true
    const job = this.job
    const mesh = job.mesh
    const field = job.field
    const topGroup = mesh.groups.find((group) => group.name === 'top')
    if (!topGroup || !topGroup.count) return
    const bottomZ = -job.stock.z
    const sampleHeight = (x, y, fallback) => {
      if (!field) return fallback
      const cellX = Math.max(0, Math.min(field.cols - 1, Math.round(((x - field.x0) / Math.max(1e-9, field.x1 - field.x0)) * (field.cols - 1))))
      const cellY = Math.max(0, Math.min(field.rows - 1, Math.round(((y - field.y0) / Math.max(1e-9, field.y1 - field.y0)) * (field.rows - 1))))
      if (field.boundary && field.boundary[cellX + cellY * field.cols]) return fallback
      const fx = ((x - field.x0) / Math.max(1e-9, field.x1 - field.x0)) * (field.cols - 1)
      const fy = ((y - field.y0) / Math.max(1e-9, field.y1 - field.y0)) * (field.rows - 1)
      const x0 = Math.max(0, Math.min(field.cols - 1, Math.floor(fx)))
      const y0 = Math.max(0, Math.min(field.rows - 1, Math.floor(fy)))
      const x1 = Math.min(field.cols - 1, x0 + 1)
      const y1 = Math.min(field.rows - 1, y0 + 1)
      const tx = fx - x0
      const ty = fy - y0
      const values = field.height
      const v00 = values[x0 + y0 * field.cols]
      const v10 = values[x1 + y0 * field.cols]
      const v01 = values[x0 + y1 * field.cols]
      const v11 = values[x1 + y1 * field.cols]
      if (![v00, v10, v01, v11].every(Number.isFinite)) return fallback
      const value = (v00 * (1 - tx) + v10 * tx) * (1 - ty) + (v01 * (1 - tx) + v11 * tx) * ty
      // 2D 图纸顶面排除孔/型腔所在的深区，避免加强细分点采到孔底形成深坑。
      if (job.target && job.target.kind === '2d' && value < -Math.max(0, Number(job.target.faceDepth) || 0) - 1.5) return fallback
      return Math.max(bottomZ, Math.min(0, value))
    }
    // 目标约 4 万面：4 分一次面数 ×4，边界子分点仍落在线段上，视觉上与侧壁共边。
    const levels = Math.max(1, Math.min(7, Math.floor(Math.log(42000 / Math.max(1, topGroup.count)) / Math.log(4))))
    const baseIndices = mesh.indices
    const basePositions = mesh.positions
    const triangleCount = topGroup.count
    let triangles = []
    for (let index = 0; index < triangleCount; index += 1) {
      const offset = (topGroup.start + index) * 3
      const a = baseIndices[offset]
      const b = baseIndices[offset + 1]
      const c = baseIndices[offset + 2]
      const ux = basePositions[b * 3] - basePositions[a * 3]
      const uy = basePositions[b * 3 + 1] - basePositions[a * 3 + 1]
      const vx = basePositions[c * 3] - basePositions[a * 3]
      const vy = basePositions[c * 3 + 1] - basePositions[a * 3 + 1]
      triangles.push(ux * vy - uy * vx < 0 ? [a, c, b] : [a, b, c])
    }
    const points = []
    const basePoint = new Map()
    const pointOfBase = (sourceIndex) => {
      const existing = basePoint.get(sourceIndex)
      if (existing !== undefined) return existing
      const x = basePositions[sourceIndex * 3]
      const y = basePositions[sourceIndex * 3 + 1]
      const z = basePositions[sourceIndex * 3 + 2]
      const index = points.length / 3
      points.push(x, y, sampleHeight(x, y, z))
      basePoint.set(sourceIndex, index)
      return index
    }
    let current = triangles.map(([a, b, c]) => [pointOfBase(a), pointOfBase(b), pointOfBase(c)])
    for (let level = 0; level < levels; level += 1) {
      const midCache = new Map()
      const midpoint = (ai, bi) => {
        const key = ai < bi ? ai + ':' + bi : bi + ':' + ai
        const existing = midCache.get(key)
        if (existing !== undefined) return existing
        const ax = points[ai * 3]
        const ay = points[ai * 3 + 1]
        const az = points[ai * 3 + 2]
        const bx = points[bi * 3]
        const by = points[bi * 3 + 1]
        const bz = points[bi * 3 + 2]
        const x = (ax + bx) / 2
        const y = (ay + by) / 2
        const index = points.length / 3
        points.push(x, y, sampleHeight(x, y, (az + bz) / 2))
        midCache.set(key, index)
        return index
      }
      const next = []
      for (const [a, b, c] of current) {
        const ab = midpoint(a, b)
        const bc = midpoint(b, c)
        const ca = midpoint(c, a)
        next.push([a, ab, ca], [ab, b, bc], [ca, bc, c], [ab, bc, ca])
      }
      current = next
    }
    const indices = []
    for (const [a, b, c] of current) indices.push(a, b, c)
    const geometry = new THREE.BufferGeometry()
    geometry.setAttribute('position', new THREE.BufferAttribute(new Float32Array(points), 3))
    geometry.setIndex(new THREE.BufferAttribute(new Uint32Array(indices), 1))
    geometry.computeVertexNormals()
    this.machinedGeometry = geometry
    this.machinedMesh = new THREE.Mesh(geometry, this.topMaterial)
    this.machinedMesh.castShadow = false
    this.machinedMesh.receiveShadow = false
    this.machinedMesh.renderOrder = 1
    this.machinedMesh.visible = false
    this.group.add(this.machinedMesh)

    // 侧壁/型腔底/底面沿用名义实体，只去掉顶面与残料补片。
    const bodyGeometry = new THREE.BufferGeometry()
    bodyGeometry.setAttribute('position', this.geometry.getAttribute('position'))
    bodyGeometry.setAttribute('normal', this.geometry.getAttribute('normal'))
    bodyGeometry.setIndex(this.geometry.getIndex())
    const bodyMap = { floor: 0, wall: 1, bottom: 2 }
    for (const group of mesh.groups) {
      const materialIndex = bodyMap[group.name]
      if (materialIndex === undefined || !group.count) continue
      bodyGeometry.addGroup(group.start * 3, group.count * 3, materialIndex)
    }
    this.bodyGeometry = bodyGeometry
    this.bodyMesh = new THREE.Mesh(bodyGeometry, [this.floorMaterial, this.wallMaterial, this.bottomMaterial])
    this.bodyMesh.castShadow = true
    this.bodyMesh.receiveShadow = true
    this.bodyMesh.renderOrder = 1
    this.bodyMesh.visible = false
    this.group.add(this.bodyMesh)

    // 真实面只覆盖材料顶面；孔/槽/型腔里的残料补片单独保留，否则 A2 会把这些残料“吃掉”。
    const residualGroup = mesh.groups.find((group) => group.name === 'residual')
    if (residualGroup && residualGroup.count && job.target && job.target.kind === '2d') {
      const positions = mesh.positions
      const indices = mesh.indices
      const voidPositions = []
      const voidIndices = []
      const remap = new Map()
      const vertexOf = (source) => {
        const existing = remap.get(source)
        if (existing !== undefined) return existing
        const index = voidPositions.length / 3
        voidPositions.push(positions[source * 3], positions[source * 3 + 1], positions[source * 3 + 2])
        remap.set(source, index)
        return index
      }
      for (let triangle = residualGroup.start; triangle < residualGroup.start + residualGroup.count; triangle += 1) {
        const offset = triangle * 3
        const ia = indices[offset]
        const ib = indices[offset + 1]
        const ic = indices[offset + 2]
        const cx = (positions[ia * 3] + positions[ib * 3] + positions[ic * 3]) / 3
        const cy = (positions[ia * 3 + 1] + positions[ib * 3 + 1] + positions[ic * 3 + 1]) / 3
        if (!inVoidArea(cx, cy, job.target)) continue
        voidIndices.push(vertexOf(ia), vertexOf(ib), vertexOf(ic))
      }
      if (voidIndices.length) {
        const voidGeometry = new THREE.BufferGeometry()
        voidGeometry.setAttribute('position', new THREE.Float32BufferAttribute(voidPositions, 3))
        voidGeometry.setIndex(new THREE.BufferAttribute(new Uint32Array(voidIndices), 1))
        voidGeometry.computeVertexNormals()
        this.voidResidualGeometry = voidGeometry
        this.voidResidualMesh = new THREE.Mesh(voidGeometry, this.residualMaterial)
        this.voidResidualMesh.castShadow = false
        this.voidResidualMesh.receiveShadow = true
        this.voidResidualMesh.renderOrder = 1
        this.voidResidualMesh.visible = false
        this.group.add(this.voidResidualMesh)
      }
    }
  }

  setMachinedSurface(enabled) {
    this.machined = Boolean(enabled)
    if (this.machined) this.buildMachined()
    const machinedReady = this.machined && this.machinedMesh && this.bodyMesh
    if (this.mesh) this.mesh.visible = !machinedReady
    if (this.machinedMesh) this.machinedMesh.visible = Boolean(machinedReady)
    if (this.bodyMesh) this.bodyMesh.visible = Boolean(machinedReady)
    if (this.voidResidualMesh) this.voidResidualMesh.visible = Boolean(machinedReady)
  }

  get pickables() {
    if (this.machined && this.machinedMesh && this.bodyMesh) {
      const list = [this.machinedMesh, this.bodyMesh]
      if (this.voidResidualMesh) list.push(this.voidResidualMesh)
      return list
    }
    return [this.mesh]
  }

  setCompare(enabled) {
    this.compare = Boolean(enabled)
    for (const material of this.materials) {
      const uniforms = material.userData && material.userData.uniforms
      if (uniforms) uniforms.uCompare.value = this.compare ? 1 : 0
    }
  }

  setTheme(theme) {
    this.theme = theme
    this.materials[0].color.copy(theme.top)
    this.materials[1].color.copy(theme.floor)
    this.materials[2].color.copy(theme.wall)
    this.materials[3].color.copy(theme.bottom)
    this.materials[4].color.copy(theme.residual)
    for (const material of this.materials) {
      const uniforms = material.userData && material.userData.uniforms
      if (!uniforms) continue
      uniforms.uResidual.value.copy(theme.residual)
      uniforms.uOvercut.value.copy(theme.overcut)
    }
    if (this.edgeMaterial) this.edgeMaterial.color.copy(theme.edge)
  }

  setClipping(planes) {
    this.clippingPlanes = planes || []
    for (const material of this.materials) {
      material.clippingPlanes = this.clippingPlanes
      material.clipShadows = true
      material.needsUpdate = true
    }
    if (this.edgeMaterial) {
      this.edgeMaterial.clippingPlanes = this.clippingPlanes
      this.edgeMaterial.needsUpdate = true
    }
  }

  get pickable() {
    return this.mesh
  }

  dispose() {
    if (this.stencilGeometry) this.stencilGeometry.dispose()
    if (this.machinedGeometry) this.machinedGeometry.dispose()
    if (this.bodyGeometry) this.bodyGeometry.dispose()
    if (this.voidResidualGeometry) this.voidResidualGeometry.dispose()
    if (this.geometry) this.geometry.dispose()
    if (this.edges) {
      this.edges.geometry.dispose()
      this.edgeMaterial.dispose()
    }
    for (const material of this.materials) {
      if (material.userData && material.userData.deviationTexture) material.userData.deviationTexture.dispose()
      material.dispose()
    }
  }
}

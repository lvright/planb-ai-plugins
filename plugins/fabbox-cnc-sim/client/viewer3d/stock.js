/**
 * 毛坯与逐刀去除图层。
 *
 * 毛坯是半透明盒体 + 线框；播放时用场数据生成一张可位移的顶面：
 * 每个顶点带最终高度与切削时间，顶点着色器按 uTime 把未切顶点留在 z=0、
 * 已切顶点落到最终高度，因此播放不需要每帧重建几何。
 */
import * as THREE from 'three'

function buildProgressGeometry(field, bottomZ) {
  const { cols, rows, x0, x1, y0, y1, mask, height, time } = field
  const dx = (x1 - x0) / Math.max(1, cols - 1)
  const dy = (y1 - y0) / Math.max(1, rows - 1)
  // 播放面覆盖整块毛坯：先看到整块料被面铣/轮廓逐步去除，而不是只显示零件投影。
  const included = (ix, iy) => {
    if (ix < 0 || iy < 0 || ix + 1 >= cols || iy + 1 >= rows) return false
    return Number.isFinite(height[ix + iy * cols])
      && Number.isFinite(height[ix + 1 + iy * cols])
      && Number.isFinite(height[ix + 1 + (iy + 1) * cols])
      && Number.isFinite(height[ix + (iy + 1) * cols])
  }
  const cells = []
  for (let iy = 0; iy + 1 < rows; iy += 1) {
    for (let ix = 0; ix + 1 < cols; ix += 1) if (included(ix, iy)) cells.push({ ix, iy })
  }
  if (!cells.length) return null
  const cornerIndex = new Map()
  const positions = []
  const finalZ = []
  const cutTime = []
  const indices = []
  function corner(ix, iy) {
    const key = ix + ':' + iy
    const existing = cornerIndex.get(key)
    if (existing !== undefined) return existing
    const index = positions.length / 3
    positions.push(x0 + ix * dx, y0 + iy * dy, 0)
    const value = height[ix + iy * cols]
    finalZ.push(Number.isFinite(value) ? value : 0)
    cutTime.push(Math.max(0, Math.min(1, time[ix + iy * cols] || 0)))
    cornerIndex.set(key, index)
    return index
  }
  for (const cell of cells) {
    const { ix, iy } = cell
    const a = corner(ix, iy)
    const b = corner(ix + 1, iy)
    const c = corner(ix + 1, iy + 1)
    const d = corner(ix, iy + 1)
    indices.push(a, b, c, a, c, d)
  }
  const wallPositions = []
  const wallFinalZ = []
  const wallTime = []
  const wallIndices = []
  function wallVertex(x, y, z, final, stamp) {
    const index = wallPositions.length / 3
    wallPositions.push(x, y, z)
    wallFinalZ.push(final)
    wallTime.push(stamp)
    return index
  }
  const isCell = (ix, iy) => ix >= 0 && iy >= 0 && ix + 1 < cols && iy + 1 < rows && included(ix, iy)
  for (const cell of cells) {
    const { ix, iy } = cell
    const edges = []
    if (!isCell(ix - 1, iy)) edges.push([[ix, iy], [ix, iy + 1]])
    if (!isCell(ix + 1, iy)) edges.push([[ix + 1, iy], [ix + 1, iy + 1]])
    if (!isCell(ix, iy - 1)) edges.push([[ix, iy], [ix + 1, iy]])
    if (!isCell(ix, iy + 1)) edges.push([[ix, iy + 1], [ix + 1, iy + 1]])
    for (const [[ax, ay], [bx, by]] of edges) {
      const ah = height[ax + ay * cols]
      const bh = height[bx + by * cols]
      const at = time[ax + ay * cols]
      const bt = time[bx + by * cols]
      const axw = x0 + ax * dx
      const ayw = y0 + ay * dy
      const bxw = x0 + bx * dx
      const byw = y0 + by * dy
      const aTop = wallVertex(axw, ayw, 0, Number.isFinite(ah) ? ah : 0, Math.max(0, Math.min(1, at || 0)))
      const bTop = wallVertex(bxw, byw, 0, Number.isFinite(bh) ? bh : 0, Math.max(0, Math.min(1, bt || 0)))
      const aBottom = wallVertex(axw, ayw, bottomZ, bottomZ, 0)
      const bBottom = wallVertex(bxw, byw, bottomZ, bottomZ, 0)
      wallIndices.push(aTop, aBottom, bBottom, aTop, bBottom, bTop)
    }
  }
  const positionArray = new Float32Array(positions.length + wallPositions.length)
  positionArray.set(positions, 0)
  positionArray.set(wallPositions, positions.length)
  const finalArray = new Float32Array(finalZ.length + wallFinalZ.length)
  finalArray.set(finalZ, 0)
  finalArray.set(wallFinalZ, finalZ.length)
  const timeArray = new Float32Array(cutTime.length + wallTime.length)
  timeArray.set(cutTime, 0)
  timeArray.set(wallTime, cutTime.length)
  const indexArray = new Uint32Array(indices.length + wallIndices.length)
  indexArray.set(indices, 0)
  const offset = positions.length / 3
  for (let index = 0; index < wallIndices.length; index += 1) indexArray[indices.length + index] = wallIndices[index] + offset
  const geometry = new THREE.BufferGeometry()
  geometry.setAttribute('position', new THREE.BufferAttribute(positionArray, 3))
  geometry.setAttribute('aFinalZ', new THREE.BufferAttribute(finalArray, 1))
  geometry.setAttribute('aTime', new THREE.BufferAttribute(timeArray, 1))
  geometry.setIndex(new THREE.BufferAttribute(indexArray, 1))
  geometry.computeVertexNormals()
  return geometry
}

export class StockView {
  constructor(job, theme) {
    this.job = job
    this.theme = theme
    this.group = new THREE.Group()
    this.progress = 1
    this.finalView = true
    this.clippingPlanes = []
    this.buildBox(job, theme)
    this.buildProgress(job, theme)
    this.applyVisibility()
  }

  buildBox(job, theme) {
    const stock = job.stock
    this.boxGroup = new THREE.Group()
    const geometry = new THREE.BoxGeometry(stock.x, stock.y, stock.z)
    this.boxMaterial = new THREE.MeshStandardMaterial({
      color: theme.stock.clone(),
      transparent: true,
      opacity: 0.05,
      depthWrite: false,
      metalness: 0.15,
      roughness: 0.85,
      side: THREE.BackSide,
    })
    this.box = new THREE.Mesh(geometry, this.boxMaterial)
    this.box.position.set(0, 0, -stock.z / 2)
    this.box.renderOrder = 0
    this.boxGroup.add(this.box)
    const edges = new THREE.LineSegments(
      new THREE.EdgesGeometry(geometry),
      new THREE.LineBasicMaterial({ color: theme.stock.clone(), transparent: true, opacity: 0.32, depthWrite: false }),
    )
    edges.position.copy(this.box.position)
    this.boxGroup.add(edges)
    this.boxEdges = edges
    this.group.add(this.boxGroup)
  }

  buildProgress(job, theme) {
    this.progressGroup = new THREE.Group()
    const field = job.field
    if (!field) return
    const bottomZ = -job.stock.z
    const geometry = buildProgressGeometry(field, bottomZ)
    if (!geometry) return
    this.progressMaterial = new THREE.MeshStandardMaterial({
      color: theme.top.clone(),
      metalness: 0.28,
      roughness: 0.48,
      flatShading: true,
      envMapIntensity: 0.8,
      side: THREE.DoubleSide,
    })
    this.progressGeometry = geometry
    this.progressMaterial.onBeforeCompile = (shader) => {
      shader.uniforms.uCutTime = { value: this.progress }
      shader.vertexShader = shader.vertexShader
        .replace(
          '#include <common>',
          '#include <common>\nattribute float aFinalZ;\nattribute float aTime;\nuniform float uCutTime;',
        )
        .replace(
          '#include <begin_vertex>',
          '#include <begin_vertex>\nfloat cncCut = step(aTime, uCutTime);\ntransformed.z = mix(0.0, aFinalZ, cncCut);',
        )
      this.progressMaterial.userData.shader = shader
    }
    this.progressMesh = new THREE.Mesh(geometry, this.progressMaterial)
    this.progressMesh.receiveShadow = true
    this.progressMesh.renderOrder = 2
    this.progressGroup.add(this.progressMesh)
    this.group.add(this.progressGroup)
  }

  setProgress(value) {
    this.progress = Math.max(0, Math.min(1, value))
    const shader = this.progressMaterial && this.progressMaterial.userData.shader
    if (shader) shader.uniforms.uCutTime.value = this.progress
    this.applyVisibility()
  }

  setFinalView(value) {
    this.finalView = Boolean(value)
    this.applyVisibility()
  }

  applyVisibility() {
    const playing = this.progress < 0.999
    if (this.progressGroup) this.progressGroup.visible = Boolean(this.progressMaterial) && playing
    if (this.boxGroup) this.boxGroup.visible = playing || !this.finalView
  }

  setTheme(theme) {
    this.theme = theme
    if (this.boxMaterial) this.boxMaterial.color.copy(theme.stock)
    if (this.boxEdges) this.boxEdges.material.color.copy(theme.stock)
    if (this.progressMaterial) this.progressMaterial.color.copy(theme.top)
  }

  setClipping(planes) {
    this.clippingPlanes = planes || []
    if (this.boxMaterial) this.boxMaterial.clippingPlanes = this.clippingPlanes
    if (this.progressMaterial) this.progressMaterial.clippingPlanes = this.clippingPlanes
  }

  dispose() {
    if (this.progressGeometry) this.progressGeometry.dispose()
    if (this.progressMaterial) this.progressMaterial.dispose()
    if (this.box) {
      this.box.geometry.dispose()
      this.boxMaterial.dispose()
    }
    if (this.boxEdges) {
      this.boxEdges.geometry.dispose()
      this.boxEdges.material.dispose()
    }
  }
}

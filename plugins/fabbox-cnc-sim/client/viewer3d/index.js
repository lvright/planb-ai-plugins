/**
 * CNC 结果 3D 视图（v3）：实体零件、特征边、毛坯与逐刀去除、目标轮廓、刀路与刀具，
 * 以及剖切与两点测量。只读作业 JSON，不解析 G 代码。
 *
 * 与旧实现的关键区别：几何来自宿主生成的 v3 实体网格，不再把高度场网格当渲染网格；
 * 播放通过顶点着色器位移完成，不再每帧重建几何。
 */
import * as THREE from 'three'
import { ViewerScene } from './scene.js'
import { createTheme } from './theme.js'
import { PartView } from './part.js'
import { StockView } from './stock.js'
import { TargetView, ToolpathView } from './overlays.js'
import { SectionView } from './section.js'
import { MeasureView } from './measure.js'
import { FixtureView } from './fixture.js'

export class CncViewer3D {
  constructor(container, job, palette, options = {}) {
    if (!container) throw new Error('3D 容器不存在')
    this.container = container
    this.job = job
    this.options = options
    this.turningMode = job && job.process === 'turning' && Boolean(job.turning)
    this.theme = createTheme(palette)
    this.scene = new ViewerScene(container)
    this.scene.setTheme(this.theme)
    this.sectionState = { enabled: false, axis: 'x', position: 0.5 }
    this.measureEnabled = false
    this.progress = 1
    this.finalView = true
    this.disposed = false

    if (this.turningMode) {
      this.buildTurning()
    } else {
      this.buildMilling()
    }
    this.scene.onResize(({ width, height }) => this.setResolution(width, height))
    this.scene.resize()
    this.scene.invalidate()
  }

  buildMilling() {
    const job = this.job
    if (!job.mesh) throw new Error('报告缺少实体网格（result.mesh），请重新生成 v3 报告。')
    this.part = new PartView(job, this.theme)
    this.scene.scene.add(this.part.group)
    this.stock = new StockView(job, this.theme)
    this.scene.scene.add(this.stock.group)
    this.target = new TargetView(job, this.theme)
    this.scene.scene.add(this.target.group)
    this.toolpath = new ToolpathView(job, this.theme)
    this.scene.scene.add(this.toolpath.group)
    // 装夹层放在刀路之下：不参与剖切与测量，只提供机台语境。
    this.fixture = new FixtureView(job, this.theme)
    this.scene.scene.add(this.fixture.group)
    // 刀头总成（ER 刀柄 + 主轴端）向上伸出零件之外，取景时按装配真实顶端抬高 bbox，
    // 否则相机只对零件取景会把主轴鼻端裁出画面。
    const frameBounds = { ...(job.mesh.bbox || fallbackBounds(job)) }
    const assemblyTopZ = this.toolpath.maxAssemblyTopZ()
    if (Number.isFinite(assemblyTopZ) && frameBounds.maxZ < assemblyTopZ + 4) {
      frameBounds.maxZ = assemblyTopZ + 4
    }
    this.scene.setBounds(frameBounds, job.stock)
    this.section = new SectionView({
      scene: this.scene.scene,
      part: this.part,
      stock: this.stock,
      target: this.target,
      theme: this.theme,
      bounds: this.scene.bounds,
      renderer: this.scene.renderer,
    })
    this.measure = new MeasureView({
      scene: this.scene.scene,
      container: this.container,
      camera: this.scene.camera,
      part: this.part,
      radius: this.scene.bounds.focusRadius || this.scene.bounds.radius,
      getSection: () => this.sectionState,
      theme: this.theme,
      onChange: (state) => {
        if (typeof this.options.onMeasure === 'function') this.options.onMeasure(state)
      },
    })
    this.scene.onFrame(() => this.measure && this.measure.update())
    this.section.plane = this.section.plane || new THREE.Plane()
    this.sectionState.plane = this.section.plane
    this.bindPointer()
    this.setResolution(this.scene.renderer.domElement.clientWidth, this.scene.renderer.domElement.clientHeight)
    this.setProgress(1)
    this.setPathsVisible(true)
    this.setTargetVisible(false)
    this.setCompareMode(false)
    this.setFinalView(true)
    this.scene.updateShadows()
  }

  buildTurning() {
    const turning = this.job.turning
    const geometry = new THREE.BufferGeometry()
    geometry.setAttribute('position', new THREE.BufferAttribute(turning.positions, 3))
    if (turning.normals && turning.normals.length === turning.positions.length) {
      geometry.setAttribute('normal', new THREE.BufferAttribute(turning.normals, 3))
    }
    geometry.setIndex(new THREE.BufferAttribute(turning.indices, 1))
    if (!geometry.getAttribute('normal')) geometry.computeVertexNormals()
    this.turningGeometry = geometry
    this.turningMaterial = new THREE.MeshStandardMaterial({
      color: this.theme.top.clone(),
      metalness: 0.42,
      roughness: 0.38,
      envMapIntensity: 0.9,
    })
    this.turningMesh = new THREE.Mesh(geometry, this.turningMaterial)
    this.turningMesh.castShadow = true
    this.turningMesh.receiveShadow = true
    this.scene.scene.add(this.turningMesh)
    const edges = new THREE.LineSegments(
      new THREE.EdgesGeometry(geometry, 26),
      new THREE.LineBasicMaterial({ color: this.theme.edge.clone(), transparent: true, opacity: 0.6 }),
    )
    this.turningEdges = edges
    this.scene.scene.add(edges)
    const box = new THREE.Box3().setFromBufferAttribute(geometry.getAttribute('position'))
    const stock = this.job.stock && this.job.stock.turning
      ? { x: this.job.stock.turning.radius * 2, y: this.job.stock.turning.radius * 2, z: this.job.stock.turning.length }
      : { x: 20, y: 20, z: 60 }
    this.scene.setBounds({
      minX: box.min.x,
      maxX: box.max.x,
      minY: box.min.y,
      maxY: box.max.y,
      minZ: box.min.z,
      maxZ: box.max.z,
    }, stock)
    this.setProgress(1)
  }

  setResolution(width, height) {
    if (!width || !height) return
    if (this.part) this.part.setResolution(width, height)
    if (this.target) this.target.setResolution(width, height)
    if (this.toolpath) this.toolpath.setResolution(width, height)
    if (this.measure) this.measure.setResolution(width, height)
  }

  bindPointer() {
    const canvas = this.scene.renderer.domElement
    this.pointerHandler = (event) => {
      if (!this.measureEnabled || !this.measure) return
      if (event.button !== 0) return
      this.measure.pick(event)
      this.scene.invalidate()
    }
    canvas.addEventListener('pointerdown', this.pointerHandler)
  }

  setTheme(palette) {
    this.theme = createTheme(palette)
    this.scene.setTheme(this.theme)
    if (this.part) this.part.setTheme(this.theme)
    if (this.stock) this.stock.setTheme(this.theme)
    if (this.target) this.target.setTheme(this.theme)
    if (this.toolpath) this.toolpath.setTheme(this.theme)
    if (this.fixture) this.fixture.setTheme(this.theme)
    if (this.section) this.section.setTheme(this.theme)
    if (this.measure) this.measure.setTheme(this.theme)
    if (this.turningMaterial) this.turningMaterial.color.copy(this.theme.top)
    if (this.turningEdges) this.turningEdges.material.color.copy(this.theme.edge)
    this.scene.invalidate()
  }

  setFixtureVisible(visible) {
    if (this.fixture) this.fixture.setVisible(visible)
    this.scene.updateShadows()
    this.scene.invalidate()
  }

  setPathsVisible(visible) {
    if (this.toolpath) this.toolpath.setVisible(visible)
    this.scene.invalidate()
  }

  setTargetVisible(visible) {
    if (this.target) this.target.setVisible(visible)
    this.scene.invalidate()
  }

  setCompareMode(enabled) {
    if (this.part) this.part.setCompare(enabled)
    this.scene.invalidate()
  }

  setMachinedSurface(enabled) {
    if (this.part) this.part.setMachinedSurface(enabled)
    this.scene.updateShadows()
    this.scene.invalidate()
  }

  setFinalView(final) {
    this.finalView = Boolean(final)
    if (this.stock) this.stock.setFinalView(this.finalView)
    this.scene.updateShadows()
    this.scene.invalidate()
  }

  setProgress(value) {
    this.progress = Math.max(0, Math.min(1, Number(value) || 0))
    const partVisible = this.progress >= 0.999
    if (this.part && this.part.group.visible !== partVisible) {
      this.part.group.visible = partVisible
      this.scene.updateShadows()
    }
    if (this.stock) this.stock.setProgress(this.progress)
    if (this.toolpath) this.toolpath.setProgress(this.progress)
    if (this.section) this.section.setPartVisible(this.progress >= 0.999)
    this.scene.invalidate()
  }

  setActiveOp(opOrder) {
    if (this.toolpath) this.toolpath.setActiveOp(opOrder)
    this.scene.invalidate()
  }

  setView(id) {
    this.scene.setView(id)
  }

  zoomBy(factor) {
    this.scene.zoomBy(factor)
  }

  resetView() {
    this.scene.resetView()
  }

  setSection(state) {
    this.sectionState = { ...this.sectionState, ...(state || {}) }
    if (this.section) {
      this.section.setState(this.sectionState)
      this.section.setPartVisible(this.progress >= 0.999)
    }
    this.scene.updateShadows()
    this.scene.invalidate()
  }

  setMeasureMode(enabled) {
    this.measureEnabled = Boolean(enabled)
    if (this.measure) this.measure.setEnabled(this.measureEnabled)
    this.scene.invalidate()
  }

  clearMeasure() {
    if (this.measure) this.measure.clear()
    this.scene.invalidate()
  }

  resize() {
    this.scene.resize()
  }

  dispose() {
    if (this.disposed) return
    this.disposed = true
    if (this.pointerHandler) this.scene.renderer.domElement.removeEventListener('pointerdown', this.pointerHandler)
    if (this.measure) this.measure.dispose()
    if (this.section) this.section.dispose()
    if (this.part) this.part.dispose()
    if (this.stock) this.stock.dispose()
    if (this.target) this.target.dispose()
    if (this.toolpath) this.toolpath.dispose()
    if (this.fixture) this.fixture.dispose()
    if (this.turningGeometry) this.turningGeometry.dispose()
    if (this.turningMaterial) this.turningMaterial.dispose()
    if (this.turningEdges) {
      this.turningEdges.geometry.dispose()
      this.turningEdges.material.dispose()
    }
    this.scene.dispose()
  }
}

function fallbackBounds(job) {
  const stock = job.stock || { x: 100, y: 100, z: 10 }
  return { minX: -stock.x / 2, maxX: stock.x / 2, minY: -stock.y / 2, maxY: stock.y / 2, minZ: -stock.z, maxZ: 0 }
}

export default CncViewer3D

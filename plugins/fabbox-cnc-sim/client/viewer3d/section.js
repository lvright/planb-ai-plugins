/**
 * 剖切视图：局部裁剪平面 + 模板缓冲封盖。
 *
 * 只有水密实体才能得到正确的剖面；实体由宿主生成，孔与型腔都是真实开口。
 * 封盖用 back/front 面写模板，再在剖面上画一块只通过模板的平面。
 */
import * as THREE from 'three'

function normalFor(axis) {
  if (axis === 'y') return new THREE.Vector3(0, 1, 0)
  if (axis === 'z') return new THREE.Vector3(0, 0, 1)
  return new THREE.Vector3(1, 0, 0)
}

export class SectionView {
  constructor(options) {
    this.scene = options.scene
    this.part = options.part
    this.stock = options.stock
    this.target = options.target || null
    this.theme = options.theme
    this.bounds = options.bounds
    this.renderer = options.renderer
    this.enabled = false
    this.partVisible = true
    this.axis = 'x'
    this.position = 0.5
    this.plane = new THREE.Plane(new THREE.Vector3(1, 0, 0), 0)
    this.group = new THREE.Group()
    this.group.visible = false
    this.scene.add(this.group)
    this.build()
  }

  build() {
    const geometry = (this.part && this.part.stencilGeometry) || (this.part && this.part.geometry)
    if (!geometry) return
    const base = {
      depthWrite: false,
      depthTest: true,
      colorWrite: false,
      stencilWrite: true,
      stencilFunc: THREE.AlwaysStencilFunc,
      clippingPlanes: [],
    }
    this.backMaterial = new THREE.MeshBasicMaterial({
      ...base,
      side: THREE.BackSide,
      stencilZPass: THREE.IncrementWrapStencilOp,
    })
    this.frontMaterial = new THREE.MeshBasicMaterial({
      ...base,
      side: THREE.FrontSide,
      stencilZPass: THREE.DecrementWrapStencilOp,
    })
    this.backMesh = new THREE.Mesh(geometry, this.backMaterial)
    this.frontMesh = new THREE.Mesh(geometry, this.frontMaterial)
    this.backMesh.renderOrder = 10
    this.frontMesh.renderOrder = 10
    this.group.add(this.backMesh, this.frontMesh)

    const size = Math.max(10, (this.bounds && this.bounds.radius ? this.bounds.radius : 100) * 4)
    this.capMaterial = new THREE.MeshStandardMaterial({
      color: this.theme ? this.theme.section.clone() : new THREE.Color('#9fb0c2'),
      metalness: 0.08,
      roughness: 0.72,
      side: THREE.DoubleSide,
      stencilWrite: true,
      stencilFunc: THREE.NotEqualStencilFunc,
      stencilFail: THREE.ReplaceStencilOp,
      stencilZFail: THREE.ReplaceStencilOp,
      stencilZPass: THREE.ReplaceStencilOp,
      depthWrite: false,
      clippingPlanes: [],
    })
    this.cap = new THREE.Mesh(new THREE.PlaneGeometry(size, size), this.capMaterial)
    this.cap.renderOrder = 11
    this.group.add(this.cap)
  }

  setState(state = {}) {
    if (state.enabled !== undefined) this.enabled = Boolean(state.enabled)
    if (state.axis) this.axis = state.axis
    if (state.position !== undefined) this.position = Math.max(0, Math.min(1, Number(state.position) || 0))
    this.apply()
  }

  setPartVisible(visible) {
    this.partVisible = visible !== false
    this.apply()
  }

  setBounds(bounds) {
    this.bounds = bounds
    if (this.cap) {
      const size = Math.max(10, (bounds && bounds.radius ? bounds.radius : 100) * 4)
      this.cap.geometry.dispose()
      this.cap.geometry = new THREE.PlaneGeometry(size, size)
    }
    this.apply()
  }

  apply() {
    if (!this.enabled || !this.bounds) {
      this.group.visible = false
      if (this.part) this.part.setClipping([])
      if (this.stock) this.stock.setClipping([])
      if (this.target) this.target.setClipping([])
      return
    }
    const normal = normalFor(this.axis)
    const min = this.bounds.min
    const max = this.bounds.max
    const from = this.axis === 'x' ? min.x : this.axis === 'y' ? min.y : min.z
    const to = this.axis === 'x' ? max.x : this.axis === 'y' ? max.y : max.z
    const target = from + (to - from) * this.position
    this.plane.set(normal, -target)
    this.group.visible = this.partVisible
    this.backMaterial.clippingPlanes = [this.plane]
    this.frontMaterial.clippingPlanes = [this.plane]
    if (this.part) this.part.setClipping([this.plane])
    if (this.stock) this.stock.setClipping([this.plane])
    if (this.target) this.target.setClipping([this.plane])
    const point = new THREE.Vector3()
    if (this.axis === 'x') point.set(target, (min.y + max.y) / 2, (min.z + max.z) / 2)
    else if (this.axis === 'y') point.set((min.x + max.x) / 2, target, (min.z + max.z) / 2)
    else point.set((min.x + max.x) / 2, (min.y + max.y) / 2, target)
    this.cap.position.copy(point)
    this.cap.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), normal)
  }

  setTheme(theme) {
    this.theme = theme
    if (this.capMaterial) this.capMaterial.color.copy(theme.section)
  }

  dispose() {
    if (this.cap) {
      this.cap.geometry.dispose()
      this.capMaterial.dispose()
    }
    this.backMaterial.dispose()
    this.frontMaterial.dispose()
    this.group.clear()
  }
}

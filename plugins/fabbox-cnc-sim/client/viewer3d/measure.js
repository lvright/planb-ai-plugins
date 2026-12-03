/**
 * 三点拾取与距离测量：射线打到实体表面，可吸附到最近顶点，
 * 两点连线上方用 HTML 标签显示总距离与 X/Y/Z 分量。
 */
import * as THREE from 'three'
import { LineSegments2 } from 'three/addons/lines/LineSegments2.js'
import { LineSegmentsGeometry } from 'three/addons/lines/LineSegmentsGeometry.js'
import { LineMaterial } from 'three/addons/lines/LineMaterial.js'

function format(value) {
  return Number(value).toFixed(2)
}

export class MeasureView {
  constructor(options) {
    this.container = options.container
    this.camera = options.camera
    this.part = options.part
    this.radius = Number(options.radius) || 50
    this.getSection = options.getSection || (() => null)
    this.onChange = options.onChange || (() => {})
    this.theme = options.theme
    this.enabled = false
    this.points = []
    this.group = new THREE.Group()
    this.group.visible = false
    options.scene.add(this.group)
    this.raycaster = new THREE.Raycaster()
    this.markers = []
    this.buildLabel()
  }

  buildLabel() {
    this.label = document.createElement('div')
    this.label.className = 'fcnc-measure-label'
    this.label.style.display = 'none'
    this.container.appendChild(this.label)
  }

  setEnabled(enabled) {
    this.enabled = Boolean(enabled)
    if (!this.enabled) this.clear()
    if (this.container) this.container.style.cursor = this.enabled ? 'crosshair' : ''
  }

  setTheme(theme) {
    this.theme = theme
    if (this.material) this.material.color.copy(theme.accent)
  }

  setResolution(width, height) {
    if (this.material) this.material.resolution.set(width, height)
  }

  _canvasRect() {
    const canvas = this.container && this.container.querySelector('canvas')
    return canvas ? canvas.getBoundingClientRect() : null
  }

  _nearestVertex(point, ndc, object) {
    const source = object || this.part.mesh
    const positions = source && source.geometry && source.geometry.getAttribute('position')
    if (!positions) return point
    const rect = this._canvasRect()
    if (!rect) return point
    const vector = new THREE.Vector3()
    let best = null
    let bestDistance = 9
    for (let index = 0; index < positions.count; index += 1) {
      vector.fromBufferAttribute(positions, index).applyMatrix4(source.matrixWorld).project(this.camera)
      const x = (vector.x * 0.5 + 0.5) * rect.width
      const y = (-vector.y * 0.5 + 0.5) * rect.height
      const distance = Math.hypot(x - ndc.localX, y - ndc.localY)
      if (distance < bestDistance) {
        bestDistance = distance
        best = new THREE.Vector3().fromBufferAttribute(positions, index).applyMatrix4(source.matrixWorld)
      }
    }
    return best || point
  }

  pick(event) {
    if (!this.enabled || !this.part) return
    const rect = this._canvasRect()
    if (!rect) return
    const localX = event.clientX - rect.left
    const localY = event.clientY - rect.top
    const pointer = new THREE.Vector2((localX / rect.width) * 2 - 1, -(localY / rect.height) * 2 + 1)
    this.raycaster.setFromCamera(pointer, this.camera)
    const pickables = this.part.pickables || [this.part.pickable]
    const hits = this.raycaster.intersectObjects(pickables, false)
    if (!hits.length) return
    const hit = hits[0]
    const section = this.getSection()
    if (section && section.enabled && section.plane && section.plane.distanceToPoint(hit.point) < 0) return
    const point = this._nearestVertex(hit.point.clone(), { localX, localY }, hit.object)
    this.addPoint(point)
  }

  addPoint(point) {
    if (this.points.length >= 2) this.clear(false)
    this.points.push(point.clone())
    this.group.visible = true
    const marker = new THREE.Mesh(
      new THREE.SphereGeometry(Math.max(0.08, this.radius * 0.011), 16, 12),
      new THREE.MeshBasicMaterial({ color: this.theme ? this.theme.accent : new THREE.Color('#2f6fed'), depthTest: false }),
    )
    marker.renderOrder = 30
    marker.position.copy(point)
    this.group.add(marker)
    this.markers.push(marker)
    if (this.points.length === 2) this.finish()
  }

  finish() {
    const [a, b] = this.points
    const distance = a.distanceTo(b)
    const floats = [a.x, a.y, a.z, b.x, b.y, b.z]
    const geometry = new LineSegmentsGeometry()
    geometry.setPositions(floats)
    this.material = new LineMaterial({
      color: this.theme ? this.theme.accent.clone() : new THREE.Color('#2f6fed'),
      linewidth: 1.6,
      transparent: true,
      opacity: 0.95,
      depthTest: false,
      toneMapped: false,
    })
    this.line = new LineSegments2(geometry, this.material)
    this.line.renderOrder = 31
    this.group.add(this.line)
    this.label.textContent = format(distance) + ' mm\nΔX ' + format(Math.abs(b.x - a.x)) + ' · ΔY ' + format(Math.abs(b.y - a.y)) + ' · ΔZ ' + format(Math.abs(b.z - a.z))
    this.label.style.display = 'block'
    this.onChange({
      points: [
        { x: a.x, y: a.y, z: a.z },
        { x: b.x, y: b.y, z: b.z },
      ],
      distance,
      dx: Math.abs(b.x - a.x),
      dy: Math.abs(b.y - a.y),
      dz: Math.abs(b.z - a.z),
    })
    this.update()
  }

  update() {
    if (this.points.length < 2 || !this.label) return
    const [a, b] = this.points
    const middle = a.clone().add(b).multiplyScalar(0.5).project(this.camera)
    const rect = this._canvasRect()
    if (!rect) return
    const x = (middle.x * 0.5 + 0.5) * rect.width
    const y = (-middle.y * 0.5 + 0.5) * rect.height
    this.label.style.transform = 'translate(-50%, -140%) translate(' + x.toFixed(1) + 'px,' + y.toFixed(1) + 'px)'
  }

  clear(notify = true) {
    this.points = []
    for (const marker of this.markers) {
      this.group.remove(marker)
      marker.geometry.dispose()
      marker.material.dispose()
    }
    this.markers = []
    if (this.line) {
      this.group.remove(this.line)
      this.line.geometry.dispose()
      this.material.dispose()
      this.line = null
      this.material = null
    }
    this.group.visible = false
    if (this.label) this.label.style.display = 'none'
    if (notify) this.onChange(null)
  }

  dispose() {
    this.clear(false)
    if (this.label && this.label.parentNode) this.label.parentNode.removeChild(this.label)
  }
}

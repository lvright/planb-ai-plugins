/**
 * 机床装夹场景：工作台底座 + 机用虎钳夹持毛坯。
 *
 * 尺寸全部从 job.stock 推导：台面比毛坯大一圈、钳口贴毛坯两侧面，
 * 保证不同作业（大件 / 微结构）下都不与毛坯穿模、不出画。
 * 只做视觉层：不参与去料计算，也不在测量拾取范围内。
 */
import * as THREE from 'three'

export class FixtureView {
  constructor(job, theme) {
    this.job = job
    this.theme = theme
    this.group = new THREE.Group()
    this.group.visible = true
    this.disposables = []
    this.build(job, theme)
  }

  build(job, theme) {
    const stock = job.stock || {}
    const sx = Math.max(6, Number(stock.x) || 40)
    const sy = Math.max(6, Number(stock.y) || 40)
    const sz = Math.max(2, Number(stock.z) || 12)

    // 铸铁灰底色从主题 stock 派生偏暗，避免硬编码与深浅主题失衡。
    const base = theme.stock.clone().multiplyScalar(0.55)
    const jawColor = theme.stock.clone().multiplyScalar(0.72)
    const steelColor = new THREE.Color(theme.dark ? '#8a94a3' : '#6f7a88')
    const tableMaterial = new THREE.MeshStandardMaterial({ color: base, metalness: 0.5, roughness: 0.62 })
    const jawMaterial = new THREE.MeshStandardMaterial({ color: jawColor, metalness: 0.72, roughness: 0.4 })
    const steelMaterial = new THREE.MeshStandardMaterial({ color: steelColor, metalness: 0.82, roughness: 0.32 })
    this.materials = [tableMaterial, jawMaterial, steelMaterial]

    const track = (mesh) => {
      this.group.add(mesh)
      this.disposables.push(mesh.geometry)
      mesh.castShadow = true
      mesh.receiveShadow = true
      return mesh
    }

    // 工作台：厚板 + 底部空腔；空腔用倒角视觉近似（下沉的箱体），台面标定 T 形槽走向。
    const tableTop = Math.max(3, Math.min(14, sy * 0.32))
    const tableX = sx * 2.1
    const tableY = sy * 2.4
    const tableZ = tableTop
    const table = track(new THREE.Mesh(new THREE.BoxGeometry(tableX, tableY, tableZ), tableMaterial))
    // 台面顶面与毛坯底面共面（毛坯 z 中心在 0、底面在 -sz/2）。
    table.position.set(0, 0, -sz / 2 - tableZ / 2)

    // 台面 T 形槽：沿 X 向的三条浅槽，用深色窄条表达，不真实开槽。
    const slotCount = 3
    const slotWidth = Math.max(0.8, tableX * 0.012)
    const slotMaterial = new THREE.MeshStandardMaterial({
      color: base.clone().multiplyScalar(0.4),
      metalness: 0.4,
      roughness: 0.8,
    })
    this.materials.push(slotMaterial)
    for (let index = 0; index < slotCount; index += 1) {
      const offset = (index - (slotCount - 1) / 2) * (tableY * 0.26)
      const slot = track(new THREE.Mesh(new THREE.BoxGeometry(tableX * 0.985, slotWidth, 0.6), slotMaterial))
      slot.position.set(0, offset, -sz / 2 - 0.28)
      slot.castShadow = false
    }

    // 虎钳参数：钳口高度取毛坯高的 2/3，钳口宽（Y 向）随毛坯放大。
    const jawHeight = Math.max(2, sz * 0.66)
    const jawDepth = Math.max(4, sx * 0.16)
    const jawThickness = Math.max(2.5, sx * 0.09)
    const jawGap = 0.04 * Math.max(sx, sy)
    const fixedX = sx / 2 + jawGap + jawThickness / 2
    const jawY = Math.max(jawDepth * 0.9, sy * 0.34)

    // 钳口块：底部基座 + 立起的夹持面，夹持面贴毛坯侧面。
    const buildJaw = (sign, movable) => {
      const jaw = new THREE.Group()
      const body = new THREE.Mesh(new THREE.BoxGeometry(jawThickness, jawY, jawHeight), jawMaterial)
      body.position.z = -sz / 2 + jawHeight / 2
      body.castShadow = true
      body.receiveShadow = true
      jaw.add(body)
      this.disposables.push(body.geometry)
      // 钳口底座延伸出台面，形成虎钳基座轮廓。
      const basePlate = new THREE.Mesh(new THREE.BoxGeometry(jawThickness * 1.25, jawY * 1.15, Math.max(2, jawHeight * 0.22)), jawMaterial)
      basePlate.position.z = -sz / 2 - Math.max(2, jawHeight * 0.22) / 2 + 0.2
      basePlate.castShadow = true
      jaw.add(basePlate)
      this.disposables.push(basePlate.geometry)
      // 夹持面贴一道淬火钢垫口（亮色薄片），提高辨识度。
      const pad = new THREE.Mesh(new THREE.BoxGeometry(0.5, jawY * 0.92, jawHeight * 0.8), steelMaterial)
      pad.position.set(-sign * (jawThickness / 2 + 0.25), 0, -sz / 2 + jawHeight * 0.5)
      jaw.add(pad)
      this.disposables.push(pad.geometry)
      jaw.position.set(sign * fixedX, 0, 0)
      this.group.add(jaw)
      return jaw
    }
    this.fixedJaw = buildJaw(1, false)
    this.movableJaw = buildJaw(-1, true)

    // 活动钳口侧加一根丝杠（沿 X 圆柱），表达进给机构。
    const screwRadius = Math.max(0.6, jawThickness * 0.14)
    const screwLength = fixedX * 0.62
    const screw = track(new THREE.Mesh(new THREE.CylinderGeometry(screwRadius, screwRadius, screwLength, 14), steelMaterial))
    screw.rotation.z = Math.PI / 2
    screw.position.set(-fixedX - screwLength / 2 + screwRadius, 0, -sz / 2 + jawHeight * 0.35)

    // 定位挡块：毛坯后侧两角，指示毛坯在台面的安装基准。
    const stopSize = Math.max(1.6, Math.min(jawThickness * 0.7, 4))
    for (const sign of [-1, 1]) {
      const stop = track(new THREE.Mesh(new THREE.BoxGeometry(stopSize, stopSize, stopSize * 1.1), steelMaterial))
      stop.position.set(sign * (sx / 2 - stopSize * 0.6), sy / 2 + stopSize * 0.55, -sz / 2 + stopSize * 0.55)
    }
  }

  setVisible(visible) {
    this.group.visible = Boolean(visible)
  }

  setTheme(theme) {
    this.theme = theme
    if (!this.materials) return
    this.materials[0].color.copy(theme.stock.clone().multiplyScalar(0.55))
    this.materials[1].color.copy(theme.stock.clone().multiplyScalar(0.72))
    this.materials[2].color.set(theme.dark ? '#8a94a3' : '#6f7a88')
    if (this.materials[3]) this.materials[3].color.copy(theme.stock.clone().multiplyScalar(0.4))
  }

  dispose() {
    for (const geometry of this.disposables) geometry.dispose()
    for (const material of this.materials || []) material.dispose()
    this.group.clear()
  }
}

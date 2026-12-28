// 只解析本机转换器返回的自包含实体，不解析工程中的外部网址。
import * as THREE from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'

function template(node) {
  const buckets = new Map()
  node.updateWorldMatrix(true, true)
  node.traverse(child => {
    if (!child.isMesh) return
    const geometry = child.geometry.clone()
    geometry.applyMatrix4(child.matrixWorld)
    // 转换坐标是米，临时板上表面在 1.6 mm 板厚加 0.015 mm 铜层处。
    geometry.scale(1000, 1000, 1000)
    geometry.translate(0, -1.615, 0)
    const material = child.material
    if (!buckets.has(material)) buckets.set(material, [])
    buckets.get(material).push(geometry)
  })
  const result = new THREE.Group()
  for (const [material, shapes] of buckets) {
    const geometry = shapes.length > 1 ? mergeGeometries(shapes) : shapes[0]
    if (!geometry) return null
    const style = material.clone()
    // CAD 单色材质没有金属度信息，默认全金属会让塑封和丝印几乎全黑。
    const finish = style.color.getHexString()
    const metal = ['d2d1c7', 'dbbc7e', 'b0a998'].includes(finish)
    style.metalness = metal ? 0.83 : 0.1
    style.roughness = metal ? 0.29 : 0.5
    result.add(new THREE.Mesh(geometry, style))
  }
  const box = new THREE.Box3().setFromObject(result)
  if (box.isEmpty() || ![...box.min, ...box.max].every(n => Number.isFinite(n) && Math.abs(n) < 1000)) return null
  return result
}

export async function loadAssembly({ binary, instances, missing }) {
  const models = new Map()
  const reasons = new Map((missing || []).map(item => [item.index, item.reason]))
  if (!binary || !instances?.length) return { models, reasons }
  const bytes = Uint8Array.from(atob(binary), c => c.charCodeAt(0))
  const gltf = await new GLTFLoader().parseAsync(bytes.buffer, '')
  const templates = new Map()
  for (const { index, names, source } of instances) {
    const group = new THREE.Group()
    group.userData.source = source
    for (const name of names) {
      if (!templates.has(name)) {
        const node = gltf.scene.getObjectByName(name)
        templates.set(name, node ? template(node) : null)
      }
      const shape = templates.get(name)
      if (shape) group.add(shape.clone())
    }
    if (group.children.length && group.children.length === names.length) models.set(index, group)
    else reasons.set(index, '实体转换不完整，已保留估算外形')
  }
  return { models, reasons }
}

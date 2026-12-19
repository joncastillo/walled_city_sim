import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'

// Draw call savers for scenery that never moves.

// Props that make their own materials (rubbish piles make one per piece) cannot merge. Point equal plain materials at one.
export function shareMaterials(group: T.Object3D) {
  const seen = new Map<string, T.Material>()
  group.traverse(o => {
    if (!(o instanceof T.Mesh) || Array.isArray(o.material)) return
    const m = o.material as T.MeshStandardMaterial
    if (m.onBeforeCompile !== T.Material.prototype.onBeforeCompile) return
    const maps = [m.map, m.normalMap, m.roughnessMap, m.bumpMap, m.alphaMap, m.emissiveMap, m.lightMap, m.aoMap].map(t => t?.uuid ?? '')
    const key = [m.type, m.color?.getHex(), m.emissive?.getHex(), m.emissiveIntensity, m.roughness, m.metalness, m.transparent, m.opacity, m.alphaTest, m.side, m.vertexColors, m.flatShading, m.depthWrite, m.polygonOffsetFactor, ...maps].join()
    const first = seen.get(key)
    if (first) o.material = first
    else seen.set(key, m)
  })
}

// Merge still meshes that share a material. Skinned, instanced, hidden and multi-material meshes are left alone.
export function settle(group: T.Group) {
  group.updateMatrixWorld(true)
  const back = group.matrixWorld.clone().invert(), buckets = new Map<string, { mesh: T.Mesh, local: T.Matrix4 }[]>()
  group.traverse(o => {
    if (!(o instanceof T.Mesh) || o instanceof T.InstancedMesh || o instanceof T.SkinnedMesh || Array.isArray(o.material) || o.children.length) return
    for (let p: T.Object3D | null = o; p && p !== group; p = p.parent) if (!p.visible) return
    const local = back.clone().multiply(o.matrixWorld)
    // A mirrored transform would turn the faces inside out once baked.
    if (local.determinant() < 0 || Object.keys(o.geometry.morphAttributes).length || o.geometry.drawRange.count !== Infinity) return
    const key = [o.material.uuid, o.castShadow, o.receiveShadow, o.renderOrder, !!o.geometry.index, Object.keys(o.geometry.attributes).sort()].join()
    const list = buckets.get(key) ?? []
    list.push({ mesh: o, local })
    buckets.set(key, list)
  })
  for (const list of buckets.values()) {
    if (list.length < 2) continue
    const parts = list.map(({ mesh, local }) => mesh.geometry.clone().applyMatrix4(local)), geo = mergeGeometries(parts)
    parts.forEach(p => p.dispose())
    if (!geo) continue
    const first = list[0].mesh, merged = new T.Mesh(geo, first.material)
    merged.castShadow = first.castShadow; merged.receiveShadow = first.receiveShadow; merged.renderOrder = first.renderOrder
    group.add(merged)
    list.forEach(({ mesh }) => mesh.removeFromParent())
  }
}

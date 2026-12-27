import { mergeSubjects, sourceParts } from '../../../../../engine/tag'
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
    if (Object.keys(o.geometry.morphAttributes).length || o.geometry.drawRange.count !== Infinity) return
    const key = [o.material.uuid, o.castShadow, o.receiveShadow, o.renderOrder, Object.keys(o.geometry.attributes).sort()].join()
    const list = buckets.get(key) ?? []
    list.push({ mesh: o, local })
    buckets.set(key, list)
  })
  for (const list of buckets.values()) {
    if (list.length < 2) continue
    const parts = list.map(({ mesh, local }) => bake(mesh.geometry, local)), geo = mergeGeometries(parts)
    if (!geo) { parts.forEach(p => p.dispose()); continue }
    const first = list[0].mesh, merged = new T.Mesh(geo, first.material)
    mergeSubjects(merged, parts, list.map(({mesh, local}) => sourceParts(mesh, local)))
    parts.forEach(p => p.dispose())
    merged.castShadow = first.castShadow; merged.receiveShadow = first.receiveShadow; merged.renderOrder = first.renderOrder
    group.add(merged)
    list.forEach(({ mesh }) => mesh.removeFromParent())
  }
}

// A copy of the geometry moved by the matrix, always indexed. A mirrored move turns the faces inside out, so wind them back.
function bake(source: T.BufferGeometry, matrix: T.Matrix4) {
  const g = source.clone().applyMatrix4(matrix)
  if (!g.index) g.setIndex(Array.from({ length: g.attributes.position.count }, (_, i) => i))
  if (matrix.determinant() < 0) {
    const index = g.index!
    for (let i = 0; i < index.count; i += 3) {
      const b = index.getX(i + 1)
      index.setX(i + 1, index.getX(i + 2))
      index.setX(i + 2, b)
    }
    const tangent = g.attributes.tangent
    if (tangent) for (let i = 0; i < tangent.count; i++) tangent.setW(i, -tangent.getW(i))
  }
  return g
}

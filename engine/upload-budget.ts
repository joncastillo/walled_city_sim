import * as T from 'three'
import { drawingRoot } from './entities.ts'

// A head, eyes, hair and clothes may use different shaders and appear far apart in a size-sorted list.
// Draw the visible parts of each person together. A waiting shader holds back just that person.
function groupDraws(pending: T.Mesh[], ready: T.Mesh[]) {
  const able = ready.length === pending.length ? null : new Set(ready)
  const actors = new Map<T.Object3D, T.Mesh[]>(), waiting = new Set<T.Object3D>()
  for (const mesh of pending) {
    const owner = drawingRoot(mesh)
    if (!owner) continue
    if (able && !able.has(mesh)) waiting.add(owner)
    const group = actors.get(owner)
    if (group) group.push(mesh)
    else actors.set(owner, [mesh])
  }
  if (!actors.size && !able) return
  const groups = new Map<T.Mesh, number>()
  let n = 0
  const later: T.Mesh[] = []
  for (const mesh of pending.slice()) {
    const owner = drawingRoot(mesh)
    if (owner) {
      const group = actors.get(owner)!
      if (mesh !== group[0]) continue
      if (waiting.has(owner)) later.push(...group)
      else {
        groups.set(mesh, group.length)
        for (const part of group) pending[n++] = part
      }
    } else if (able && !able.has(mesh)) later.push(mesh)
    else pending[n++] = mesh
  }
  for (const mesh of later) pending[n++] = mesh
  return { groups, end: pending.length - later.length }
}

// Estimate first uploads, not total GPU memory. Charge shared maps and geometry once. A single
// large object can use the frame to itself. Only charge for objects which actually get through.
export function uploadBudget() {
  const geometry = new WeakSet<T.BufferGeometry>(), textures = new WeakSet<T.Texture>()
  const shapes = new Set<T.BufferGeometry>(), maps = new Set<T.Texture>()
  function cost(mesh: T.Mesh) {
    const g = mesh.geometry
    let bytes = 0
    if (!geometry.has(g) && !shapes.has(g)) {
      bytes += g.index?.array.byteLength ?? 0
      for (const a of Object.values(g.attributes)) bytes += a.array.byteLength
      shapes.add(g)
    }
    for (const material of Array.isArray(mesh.material) ? mesh.material : [mesh.material]) {
      for (const map of Object.values(material)) {
        if (!(map instanceof T.Texture) || textures.has(map) || maps.has(map) || map.isRenderTargetTexture) continue
        const image = map.image
        if (!image?.width || !image.height) continue
        maps.add(map)
        bytes += image.width * image.height * 4 * (map.generateMipmaps ? 4/3 : 1)
      }
    }
    return bytes
  }
  return (pending: T.Mesh[], count: number, limit: number, ready = pending) => {
    if (!count || !ready.length) return 0
    const plan = groupDraws(pending, ready)
    const end = plan?.end ?? pending.length
    let bytes = 0, accepted = 0
    while (accepted < end && accepted < count) {
      const next = accepted + (plan?.groups.get(pending[accepted]) ?? 1)
      if (accepted && next > count) break
      for (let i = accepted; i < next; i++) bytes += cost(pending[i])
      if (accepted && bytes > limit) break
      for (const g of shapes) geometry.add(g)
      for (const map of maps) textures.add(map)
      shapes.clear()
      maps.clear()
      accepted = next
    }
    shapes.clear()
    maps.clear()
    return accepted
  }
}

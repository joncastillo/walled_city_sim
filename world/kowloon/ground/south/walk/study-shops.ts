import * as T from 'three'
import { studies, type Shop } from '../../../studies/shops'
import { batch } from '../../../../../engine/objects'
import { lightGraphics } from '../../../../../engine/quality'
import { releaseBatches } from '../../../../../engine/release-geometry'
import { street } from './plan'
import { glowInColour } from '../../../../../materials/glow-in-colour'
import { studyBays } from './study-bays'

// The studies use different origins. Fit the masonry to each opening, keeping
// the signed offset of the centre from the model origin. Tenancies are inferred.
const [tobacco] = studyBays.north, [rice, packing] = studyBays.south, sign = studyBays.east
const centre = (b: typeof rice) => (b.west + b.east) / 2
const signScale = (sign.south - sign.north) / 5.4
const packingScale = (packing.east - packing.west) / 2.39
type Spot = { study: string, x: number, z: number, yaw: number, scale?: number }
export const spots: Spot[] = [
  { study: 'tobacco', x: centre(tobacco), z: street.north, yaw: 0, scale: (tobacco.east - tobacco.west) / 2.84 },
  { study: 'redSign', x: street.east, z: sign.north + 2.35 * signScale, scale: signScale, yaw: -Math.PI / 2 },
  { study: 'rice', x: centre(rice), z: street.south, yaw: Math.PI },
  // The front edge is at local z +.70 and the right jamb at local x +.82.
  { study: 'packing', x: packing.west + .82 * packingScale, z: street.south + .7, yaw: Math.PI, scale: packingScale },
]

// The bake merges by material, so each mesh gets one material and the same set of attributes as its neighbours.
// Triangles go on sharing their corners. Writing every corner out made these shops 105 MB of a phone's page.
function plain(root: T.Object3D) {
  const meshes: T.Mesh[] = []
  root.traverse(o => {
    for (let p: T.Object3D | null = o; p; p = p.parent) if (p.userData.live) return
    if (o instanceof T.Mesh) meshes.push(o)
  })
  for (const mesh of meshes) {
    // A model without normals is meant to be faceted, which needs its own corners for each triangle.
    const faceted = mesh.geometry.index && !mesh.geometry.attributes.normal
    const whole = faceted ? mesh.geometry.toNonIndexed() : mesh.geometry, index = whole.index
    if (!whole.attributes.normal) whole.computeVertexNormals()
    const part = (start: number, count: number, material: T.Material) => {
      const out = new T.BufferGeometry()
      // The corners this part uses, in the order it first uses them.
      const place = new Map<number, number>(), order = new Uint32Array(count)
      for (let i = 0; i < count; i++) {
        const corner = index ? index.getX(start + i) : start + i
        if (!place.has(corner)) place.set(corner, place.size)
        order[i] = place.get(corner)!
      }
      const corners = [...place.keys()]
      const take = (name: string, size: number) => {
        const values = new Float32Array(corners.length * size), from = whole.getAttribute(name)
        if (from) corners.forEach((corner, i) => { for (let k = 0; k < size; k++) values[i * size + k] = from.getComponent(corner, k) })
        out.setAttribute(name, new T.BufferAttribute(values, size))
      }
      take('position', 3); take('normal', 3); take('uv', 2)
      if (material.vertexColors) take('color', 3)
      out.setIndex(new T.BufferAttribute(order, 1))
      return out
    }
    const many = Array.isArray(mesh.material) ? mesh.material : null
    const all = (index ?? whole.attributes.position).count
    if (!many) {
      mesh.geometry = part(0, all, mesh.material as T.Material)
      continue
    }
    const pieces = whole.groups.map(g => new T.Mesh(part(g.start, Math.min(g.count, all - g.start), many[g.materialIndex ?? 0]), many[g.materialIndex ?? 0]))
    mesh.material = pieces[0].material
    mesh.geometry = pieces[0].geometry
    for (const extra of pieces.slice(1)) mesh.add(extra)
  }
}

// A phone builds and packs one shop before it starts the next, as it closed the page with all four in hand.
export async function studyShops(low: boolean) {
  if (!lightGraphics) return fitted(spots, low)
  const out = new T.Group()
  await studyShopsInto(out, low)
  return out
}

// Builds the shops one after another into a group that may already be in the scene, with a rest after each.
export async function studyShopsInto(out: T.Group, low: boolean, rest = 0) {
  for (const spot of spots) {
    const one = await fitted([spot], low)
    releaseBatches(one)
    // The game fits pictures to the phone once, before play. What comes later is fitted here.
    out.userData.fit?.(one)
    out.add(one)
    await new Promise(resolve => setTimeout(resolve, rest))
  }
}

async function fitted(some: Spot[], low: boolean) {
  const built = await Promise.all(some.map(async spot => ({ spot, shop: await studies[spot.study].build() as Shop })))
  const root = new T.Group(), lamps: T.PointLight[] = []
  for (const { spot, shop: { group } } of built) {
    group.position.set(spot.x, 0, spot.z)
    group.rotation.y = spot.yaw
    group.scale.x = spot.scale ?? 1
    root.add(group)
    group.updateMatrixWorld(true)
    const lights: T.PointLight[] = [], keep = new Set<T.Object3D>(), empty: T.Object3D[] = []
    group.traverse(o => {
      if (o instanceof T.PointLight) return void lights.push(o)
      if (!(o instanceof T.SkinnedMesh || o instanceof T.InstancedMesh)) return
      // People and heaps of small pieces stay out of the bake.
      let top: T.Object3D = o
      if (o instanceof T.SkinnedMesh) while (top.parent && top.parent !== group) top = top.parent
      keep.add(top)
    })
    for (const o of keep) o.userData.live = true
    // Every lamp costs each lit surface in the game, so a shop keeps only its strongest, and none on phones.
    lights.sort((a, b) => b.intensity - a.intensity)
    for (const [i, lamp] of lights.entries()) {
      if (i || low) { empty.push(lamp); continue }
      lamp.intensity *= 1.5
      lamps.push(lamp)
    }
    for (const lamp of empty) lamp.removeFromParent()
  }
  for (const lamp of lamps) root.attach(lamp)
  plain(root)
  // The study's own lamps did the lifting; without them its surfaces carry some of their own colour.
  root.traverse(o => {
    const m = (o as T.Mesh).material as T.MeshStandardMaterial | undefined
    if (!m?.isMeshStandardMaterial || m.transparent || m.emissive.getHex() || (o as T.SkinnedMesh).isSkinnedMesh) return
    m.emissive = m.color.clone()
    m.emissiveMap = m.map
    m.emissiveIntensity = low ? .3 : .08
    // Heaps coloured piece by piece glow in their own colours, not white.
    if (m.vertexColors || (o as T.InstancedMesh).instanceColor) glowInColour(m)
  })
  const out = new T.Group()
  for (const lamp of lamps) out.add(lamp)
  batch(root, false)
  out.add(root)
  return out
}

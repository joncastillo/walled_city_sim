import * as T from 'three'
import { mergeStatic, batchCopy } from './static-batch'
import { bakedParts, identity, keepsParts, storedParts } from './entities'
import { docOf, docParts, sourceParts, mergeSubjects } from './tag'
import { tier } from './quality'
import { free } from './free-memory'

// Builders for plain shapes: paint, glowing paint, boxes, rods, wires and lamps. 'batch' runs a builder and
// merges the still meshes it made into a few, one for each material, so a room of boxes costs few draws.
export type XYZ = [number, number, number]
const paints = new Map<string, T.Material>()
// Shared wear for every plain color. materials/painted.ts supplies the picture.
export const grime = new T.Texture()
const wear = .8
export function paint(color: string) {
  if (!paints.has(color)) paints.set(color, new T.MeshLambertMaterial({ color, map: grime }))
  return paints.get(color)!
}
// An unlit bulb, tube or lit pane. It goes dull in daylight (engine/lighting/lamps.ts).
export const glow = (color: string, intensity = 1) =>
  new T.MeshBasicMaterial({ color: new T.Color(color).multiplyScalar(intensity), userData: { lamp: true } })

type Finish = string | T.Material
function mesh(parent: T.Object3D, geometry: T.BufferGeometry, finish: Finish, pos: XYZ) {
  const m = new T.Mesh(geometry, typeof finish === 'string' ? paint(finish) : finish)
  parent.add(m)
  m.position.set(...pos)
  return m
}
export function box(p: T.Object3D, position: XYZ, size: XYZ, material: Finish) {
  const geometry = new T.BoxGeometry(...size)
  const tile = grain(material)
  if (tile) alongGrain(geometry, position, size, tile)
  return mesh(p, geometry, material, position)
}
const grain = (finish: Finish): number => typeof finish === 'string' ? wear : finish.userData.grain
// Wrap a round length at true scale, with its streaks along the run.
function aroundGrain(geometry: T.BufferGeometry, radius: number, length: number, tile: number, tube = false) {
  const { uv } = geometry.attributes
  const turns = Math.max(1, Math.round(2 * Math.PI * radius / tile * 4)) / 4, shift = Math.abs(Math.sin(length * 97 + radius * 31))
  for (let i = 0; i < uv.count; i++) {
    const along = uv.getComponent(i, tube ? 0 : 1), around = uv.getComponent(i, tube ? 1 : 0)
    uv.setXY(i, along * length / tile + shift, around * turns + shift * 3)
  }
}
// Lay a tile of the given width in metres along each face's longer side.
function alongGrain(geometry: T.BoxGeometry, at: XYZ, size: XYZ, tile: number) {
  const { position, normal, uv } = geometry.attributes
  const shift = Math.abs(Math.sin(at[0] * 7 + at[1] * 13 + at[2] * 29))
  for (let i = 0; i < uv.count; i++) {
    // A box face has exactly two tangent axes. Keep the lower index first on a tie.
    const a = Math.abs(normal.getX(i)) > .5 ? 1 : 0
    const b = Math.abs(normal.getZ(i)) > .5 ? 1 : 2
    const longer = size[a] >= size[b]
    uv.setXY(i, position.getComponent(i, longer ? a : b) / tile + shift,
      position.getComponent(i, longer ? b : a) / tile + shift * 3)
  }
}
export function rod(p: T.Object3D, from: XYZ, to: XYZ, radius: number, material: Finish, sides = 10) {
  const a = new T.Vector3(...from),
    b = new T.Vector3(...to)
  // On phones thin rods get fewer sides and no end caps.
  const low = tier === 'low'
  const geo = new T.CylinderGeometry(radius, radius, a.distanceTo(b), low ? Math.min(sides, 6) : sides, 1, low)
  if (grain(material)) aroundGrain(geo, radius, a.distanceTo(b), grain(material))
  const m = mesh(p, geo, material, a.clone().lerp(b, 0.5).toArray())
  m.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), b.sub(a).normalize())
  return m
}
export function wire(p: T.Object3D, points: XYZ[], radius = 0.012, color: Finish = '#201e1a') {
  const path = new T.CatmullRomCurve3(points.map((v) => new T.Vector3(...v)))
  const low = tier === 'low'
  const geometry = new T.TubeGeometry(path, points.length * (low ? 3 : 6), radius, low ? 4 : 6)
  if (grain(color)) aroundGrain(geometry, radius, path.getLength(), grain(color), true)
  return mesh(p, geometry, color, [0, 0, 0])
}
export function light(p: T.Object3D, pos: XYZ, color: string, power: number, range: number) {
  const l = new T.PointLight(color, power, range, 1.65)
  p.add(l)
  l.position.set(...pos)
  return l
}
export function random(seed: number) {
  return () => (seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 4294967296
}

// A see-through twin of a material, made once. Parts whose colours carry a fourth number (how clear each point is)
// are drawn with it: lace, knits and frayed edges, which the owner asked for on 2026-12-25.
const sheerTwins = new WeakMap<T.Material, T.Material>()
function seeThrough(mat: T.Material) {
  let twin = sheerTwins.get(mat)
  if (!twin) {
    twin = mat.clone()
    twin.transparent = true
    twin.alphaTest ||= .02      // a wholly clear spot hides nothing behind it
    sheerTwins.set(mat, twin)
  }
  return twin
}

// Pieces built at different times can still belong to one draw. Each input
// here is a completed, privately owned batch in the same coordinate system.
// Rejoin only the repeated cells, without transforming their vertices again.
export function stagedBatches() {
  const cells = new Map<string, T.Mesh[]>()
  return {
    add(key: string, mesh: T.Mesh) {
      const cell = cells.get(key)
      if (cell) cell.push(mesh)
      else cells.set(key, [mesh])
    },
    *finish() {
      for (const cell of cells.values()) {
        if (cell.length < 2) continue
        const first = cell[0]
        const shapes = cell.map(m => m.geometry)
        first.geometry = mergeStatic(shapes)
        mergeSubjects(first, shapes, cell.map(m => docParts(m) ?? {}))
        if (keepsParts()) first.userData.parts = cell.flatMap(storedParts)
        for (let i = 1; i < cell.length; i++) cell[i].removeFromParent()
        for (const shape of shapes) {
          shape.dispose()
          free(shape.index?.array)
          for (const attribute of Object.values(shape.attributes)) free(attribute.array)
        }
        cell.length = 0
        yield
      }
      cells.clear()
    },
  }
}

// Only pass stationary geometry. Bake local transforms and batch by material.
// The merge moves each shape itself, which spoils it for whoever copies the same shape later. Set 'copies' where more
// is still built afterwards: the merge then works on copies of its own and gives their memory back.
export function batch(group: T.Group, spatial = false, section?: (center: T.Vector3, mesh: T.Mesh) => string,
  copies = false, stages?: ReturnType<typeof stagedBatches>) {
  // The hierarchy harvest keeps every piece apart so each can be listed.
  if (import.meta.env?.DEV && (globalThis as any).__noBake) return
  type Bucket = { mat: T.Material, list: T.BufferGeometry[], docs: ReturnType<typeof sourceParts>[], parts: ReturnType<typeof bakedParts> }
  const buckets = new Map<string, Bucket>()
  const vertexPaint = new T.MeshLambertMaterial({vertexColors:true, map:grime})
  const center = new T.Vector3()
  group.updateMatrixWorld()
  // Hired workers move, and their geometry is shared with the rest of the cast, so keep them out of the bake.
  const live: T.Object3D[] = []
  function collect(parent: T.Object3D) {
    for (const child of parent.children) {
      // Merging would keep only the one base shape of an instanced mesh and lose where its copies go.
      if (child.userData.live || (child as T.InstancedMesh).isInstancedMesh) live.push(child)
      else collect(child)
    }
  }
  collect(group)
  for (const o of live) {
    if (o.userData.entity) o.userData.entity.references ??= identity(o).references
  }
  for (const o of live) { o.userData.doc ??= docOf(o); group.attach(o); group.remove(o) }
  // A shape used by several parts must be copied, or each part would move it again.
  const seen = new Set<T.BufferGeometry>(), shared = new Set<T.BufferGeometry>(), copied = new Set<T.BufferGeometry>()
  if (!copies) group.traverse((obj) => {
    if (obj instanceof T.Mesh) (seen.has(obj.geometry) ? shared : seen).add(obj.geometry)
  })
  group.traverse((obj) => {
    if (!(obj instanceof T.Mesh)) return
    const copy = copies || shared.has(obj.geometry)
    const geo: T.BufferGeometry = copy ? batchCopy(obj.geometry) : obj.geometry
    geo.applyMatrix4(obj.matrixWorld)
    if (copy && !copies) copied.add(geo)
    let mat = obj.material
    let cell = ''
    if (spatial) {
      geo.computeBoundingBox()
      geo.boundingBox!.getCenter(center)
      // Cut each area into 16 m squares so a far corner is not drawn along with the near one.
      cell = (center.z < -25 ? 'road' : center.x < -19 ? 'upper' : center.x > 9 ? 'outside' : 'lanes') +
        Math.floor(center.x / 16) + ',' + Math.floor(center.z / 16)
      if (mat instanceof T.MeshLambertMaterial && mat.map === grime && geo.attributes.uv &&
          !mat.lightMap && !mat.transparent && !mat.vertexColors &&
          mat.side === T.FrontSide && !mat.emissive.getHex() && !geo.attributes.color) {
        const colors = new Float32Array(geo.attributes.position.count*3)
        for (let i=0; i<colors.length; i+=3) mat.color.toArray(colors,i)
        geo.setAttribute('color', new T.BufferAttribute(colors,3))
        cell = Math.floor((center.x+4)/9) + ',' + Math.floor((center.y+4)/9) + ',' + Math.floor((center.z+4)/9)
        mat = vertexPaint
      }
    }
    // A part with no colours of its own would not merge with coloured parts, so paint it white.
    if ((mat as T.MeshStandardMaterial).vertexColors && !geo.attributes.color)
      geo.setAttribute('color', new T.BufferAttribute(new Float32Array(geo.attributes.position.count*3).fill(1),3))
    if (spatial && section) cell += section(center,obj)
    // Colours of four numbers cannot be joined with colours of three, so a see-through part goes into a batch of
    // its own and every other part stays solid.
    if (geo.attributes.color?.itemSize === 4) mat = mat.transparent ? mat : seeThrough(mat)
    // Shapes can be joined only when they carry the same kinds of data (colours of three or four numbers, a water
    // surface's own marks), so each mix gets a batch of its own. One odd shape must not stop the whole street.
    const kinds = Object.keys(geo.attributes).sort().map(name => name + geo.attributes[name].itemSize).join()
    // Each stretch creates the very same vertex paint with a different UUID.
    const key = (stages && mat === vertexPaint ? 'paint' : mat.uuid) + kinds + cell
    const bucket: Bucket = buckets.get(key) ?? { mat, list: [], docs: [], parts: [] }
    bucket.list.push(geo)
    for (const part of bakedParts(obj)) bucket.parts.push(part)
    bucket.docs.push(sourceParts(obj, obj.matrixWorld))
    buckets.set(key, bucket)
  })
  // Empty groups can represent whole rooms or props. Keep their identities on the batch root.
  const groups = storedParts(group)
  if (keepsParts()) group.traverse(node => {
    if (node !== group && !(node instanceof T.Mesh)) {
      groups.push(identity(node))
      for (const part of storedParts(node)) groups.push(part)
    }
  })
  if (groups.length) {
    group.userData.parts = groups
    group.userData.partsOwner = group.uuid
  }
  seen.clear()
  shared.clear()
  group.clear()
  for (const [key, {mat, list, docs, parts}] of buckets) {
    const merged = new T.Mesh(mergeStatic(list), mat)
    mergeSubjects(merged, list, docs)
    merged.userData.parts = parts
    merged.userData.partsOwner = merged.uuid
    group.add(merged)
    stages?.add((group.userData.doc ?? '') + '\n' + key, merged)
    for (const g of list) {
      g.dispose()
      // batchCopy owns only the attributes moved by applyMatrix4.
      if (copies || copied.delete(g)) {
        const { position, normal, tangent } = g.attributes
        if (position instanceof T.BufferAttribute) free(position.array)
        if (normal instanceof T.BufferAttribute) free(normal.array)
        if (tangent instanceof T.BufferAttribute) free(tangent.array)
      }
    }
    list.length = 0
  }
  if (live.length) group.add(...live)
}

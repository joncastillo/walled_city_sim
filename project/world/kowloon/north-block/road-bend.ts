import * as T from 'three'

// East of alley B the resident plan turns Tung Tau Tsuen Road about 5.6 degrees to the north: the city kerb runs
// from 2.6 m off the block's axis at the alley mouth to 8.0 m off it 55 m further east, and the far kerb, the lot
// fronts and Mei Tung House turn with it (docs-project/research/tung-tau-tsuen-road.md, "Plan overlay"). Every road-side
// module is written for a straight road, so this pass turns their finished work: long meshes are cut on the turn and
// their corners moved, and anything shorter than a bus is moved and turned whole.
export const bend = { from: 0, slope: .098 }
const angle = Math.atan(bend.slope)
// The first plots east of the alley are traced from the plan and already stand turned; the regular plots start here.
const tracedEnd = 12.3
// The regular front row reaches back this far. Its fronts turn with the road and its backs stay put.
const rowFront = 1.5, rowBack = 13.3

/** How far north the road has moved at x, in metres. */
export const bendShift = (x: number) => x > bend.from ? (x - bend.from) * bend.slope : 0

/** A road-side position as the straight modules know it, from where it is drawn. */
export const straightZ = (x: number, z: number) => z + bendShift(x)

// How much of the turn a point takes: all of it on the road, none on the traced plots or behind the front row.
function share(x: number, z: number) {
  if (x <= bend.from) return 0
  if (x < tracedEnd) return z < .7 - .116 * x - 1.2 ? 1 : 0
  return Math.min(1, Math.max(0, (rowBack - z) / (rowBack - rowFront)))
}

// Cut the triangles that cross the plane x = at and would be pulled out of shape, so a long box gets corners on the
// turn. Most meshes have none and are returned as they are. Works per material group.
function cutAt(source: T.BufferGeometry, world: T.Matrix4, at: number) {
  const index = source.index, from = source.getAttribute('position'), v = new T.Vector3()
  const corners = index ? index.count : from.count, corner = (i: number) => index ? index.getX(i) : i
  const crossing = (i: number) => {
    let west = false, pulled = false
    for (let e = 0; e < 3; e++) {
      v.fromBufferAttribute(from, corner(i + e)).applyMatrix4(world)
      if (v.x < at - .01) west = true
      else if (v.x > at + .01 && share(v.x, v.z) > 0) pulled = true
    }
    return west && pulled
  }
  let found = 0
  for (let i = 0; i < corners; i += 3) if (crossing(i)) found++
  if (!found) return source
  const flat = index ? source.toNonIndexed() : source
  if (index) return cutAt(flat, world, at)
  const names = Object.keys(flat.attributes), position = flat.getAttribute('position')
  // Each cut triangle becomes at most three.
  const room = position.count + found * 6, out = Object.fromEntries(names.map(n => [n, new Float32Array(room * flat.getAttribute(n).itemSize)]))
  let filled = 0
  const push = (i: number, j: number, t: number) => {
    for (const n of names) {
      const a = flat.getAttribute(n)
      for (let k = 0; k < a.itemSize; k++) { const p = a.getComponent(i, k); out[n][filled * a.itemSize + k] = p + (a.getComponent(j, k) - p) * t }
    }
    filled++
  }
  const side = (i: number) => v.fromBufferAttribute(position, i).applyMatrix4(world).x - at
  const groups = flat.groups.length ? flat.groups : [{ start: 0, count: position.count, materialIndex: 0 }], cut: typeof groups = []
  for (const g of groups) {
    const first = filled
    for (let i = g.start; i < g.start + g.count; i += 3) {
      if (!crossing(i)) { for (let e = 0; e < 3; e++) push(i + e, i + e, 0); continue }
      // Walk the triangle's edges, keeping each corner and adding a point where an edge crosses, then fan each side.
      const west: [number, number, number][] = [], east: [number, number, number][] = []
      for (let e = 0; e < 3; e++) {
        const a = i + e, b = i + (e + 1) % 3, sa = side(a), sb = side(b)
        if (sa <= 0) west.push([a, a, 0])
        if (sa >= 0) east.push([a, a, 0])
        if ((sa < 0 && sb > 0) || (sa > 0 && sb < 0)) { const t = sa / (sa - sb); west.push([a, b, t]); east.push([a, b, t]) }
      }
      for (const ring of [west, east]) for (let k = 1; k + 1 < ring.length; k++) for (const c of [ring[0], ring[k], ring[k + 1]]) push(...c)
    }
    cut.push({ start: first, count: filled - first, materialIndex: g.materialIndex })
  }
  const made = new T.BufferGeometry()
  for (const n of names) { const a = flat.getAttribute(n); made.setAttribute(n, new T.BufferAttribute(out[n].subarray(0, filled * a.itemSize), a.itemSize, a.normalized)) }
  if (flat.groups.length) for (const g of cut) made.addGroup(g.start, g.count, g.materialIndex)
  return made
}

const box = new T.Box3(), size = new T.Vector3(), centre = new T.Vector3(), point = new T.Vector3()
const turn = new T.Matrix4(), inverse = new T.Matrix4(), moved = new T.Matrix4()

// Move and turn a whole object about the upright through a point.
function turned(world: T.Matrix4, x: number, z: number) {
  const part = share(x, z)
  return moved.makeTranslation(x, 0, z - bendShift(x) * part).multiply(turn.makeRotationY(angle * part)).multiply(inverse.makeTranslation(-x, 0, -z)).multiply(world)
}

function bendObject(object: T.Object3D, done: Set<T.BufferGeometry>) {
  if (object instanceof T.InstancedMesh) {
    const each = new T.Matrix4(), world = new T.Matrix4(), back = object.matrixWorld.clone().invert()
    for (let i = 0; i < object.count; i++) {
      object.getMatrixAt(i, each)
      world.multiplyMatrices(object.matrixWorld, each)
      point.setFromMatrixPosition(world)
      object.setMatrixAt(i, each.multiplyMatrices(back, turned(world, point.x, point.z)))
    }
    object.instanceMatrix.needsUpdate = true
    object.computeBoundingSphere()
    return
  }
  box.setFromObject(object)
  if (box.isEmpty() || box.max.x <= bend.from) return
  box.getSize(size); box.getCenter(centre)
  if (object.userData.bendCorners && !(object instanceof T.Mesh)) {
    // Asked to stretch with the buildings beside it: its meshes have their corners moved, however short they are.
    for (const child of [...object.children]) { child.userData.bendCorners = true; bendObject(child, done) }
    return
  }
  if (size.x <= 14 && size.z <= 14 && !object.userData.bendCorners) {
    // Short enough to keep its shape: a vehicle, a stall, a person, a lamp.
    const parent = object.parent ? inverse.copy(object.parent.matrixWorld).invert().clone() : new T.Matrix4()
    parent.multiply(turned(object.matrixWorld, centre.x, centre.z)).decompose(object.position, object.quaternion, object.scale)
    object.updateMatrixWorld(true)
    return
  }
  if (!(object instanceof T.Mesh)) { for (const child of [...object.children]) bendObject(child, done); return }
  // A long mesh: kerb, pavement, a row of fronts, a length of the estate. Cut it on the turn and move its corners.
  let geometry: T.BufferGeometry = cutAt(object.geometry, object.matrixWorld, bend.from)
  if (geometry === object.geometry && done.has(geometry)) geometry = geometry.clone()
  const position = geometry.getAttribute('position'), back = inverse.copy(object.matrixWorld).invert()
  for (let i = 0; i < position.count; i++) {
    point.fromBufferAttribute(position, i).applyMatrix4(object.matrixWorld)
    point.z -= bendShift(point.x) * share(point.x, point.z)
    point.applyMatrix4(back)
    position.setXYZ(i, point.x, point.y, point.z)
  }
  position.needsUpdate = true
  geometry.computeBoundingBox(); geometry.computeBoundingSphere()
  object.geometry = geometry
  done.add(geometry)
  for (const child of [...object.children]) bendObject(child, done)
}

/** Turn the finished road-side groups, and the footprints other objects are kept clear of. */
export function bendRoad(roots: T.Object3D[], blockers: { x: number, z: number }[]) {
  const done = new Set<T.BufferGeometry>(), started = performance.now()
  for (const root of roots) {
    root.updateMatrixWorld(true)
    for (const child of [...root.children]) bendObject(child, done)
  }
  for (const b of blockers) b.z -= bendShift(b.x) * share(b.x, b.z)
  ;(globalThis as { roadBendMs?: number }).roadBendMs = Math.round(performance.now() - started)
}

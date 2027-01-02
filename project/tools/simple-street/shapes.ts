import * as T from 'three'
import { MeshoptSimplifier } from 'meshoptimizer'

// The simple shape of a finished piece: far fewer triangles, none of it more than 'error' metres from the real surface.
// Things smaller than that are left out. It is then cut into flat patches, each of which gets a picture (bake.ts).
const error = .04, facing = .85
// A wire or a railing is thinner than that, but many of them together are what the street looks like. What is at least
// 'long' metres keeps its run, within 'fine' metres.
const long = .6, fine = .012
export type Patch = {
  // The way it faces and the two directions of its picture. 'low' and 'high' are how far it goes along those.
  normal: T.Vector3, across: T.Vector3, up: T.Vector3, low: T.Vector2, high: T.Vector2
  // Where it lies along its normal.
  from: number, to: number
  points: T.Vector3[], order: number[], both: boolean
}

export function solid(material: T.Material) {
  return !material.transparent && !(material.alphaTest > 0) && !(material as T.MeshStandardMaterial).alphaMap
}

// The cubes of half a metre that triangles reach into, as names. Two things can only touch if they share one.
const cube = .5, margin = .1
export function cubesOf(list: ArrayLike<number>) {
  const out = new Set<string>(), at = (i: number) => new T.Vector3(list[i], list[i + 1], list[i + 2])
  const add = (a: T.Vector3, b: T.Vector3, c: T.Vector3) => {
    const sides = [a.distanceTo(b), b.distanceTo(c), c.distanceTo(a)], longest = Math.max(...sides)
    if (longest > cube) {
      const [p, q, r] = longest === sides[0] ? [a, b, c] : longest === sides[1] ? [b, c, a] : [c, a, b], half = p.clone().lerp(q, .5)
      add(p, half, r)
      add(half, q, r)
      return
    }
    const low = a.clone().min(b).min(c).subScalar(margin).divideScalar(cube).floor()
    const high = a.clone().max(b).max(c).addScalar(margin).divideScalar(cube).floor()
    for (let x = low.x; x <= high.x; x++) for (let y = low.y; y <= high.y; y++) for (let z = low.z; z <= high.z; z++) out.add([x, y, z].join())
  }
  for (let i = 0; i < list.length; i += 9) add(at(i), at(i + 3), at(i + 6))
  return [...out]
}

// All triangles in metres of the world, those with one side apart from those with two, and the see-through ones.
function gather(root: T.Object3D) {
  const lists = { one: [] as number[], both: [] as number[], clear: [] as number[] }, at = new T.Vector3(), place = new T.Matrix4()
  root.updateMatrixWorld(true)
  root.traverse(object => {
    const mesh = object as T.Mesh
    if (!mesh.isMesh) return
    const { index, attributes: { position } } = mesh.geometry, count = index ? index.count : position.count
    const copies = mesh instanceof T.InstancedMesh ? mesh.count : 1
    const groups = Array.isArray(mesh.material) ? mesh.geometry.groups : [{ start: 0, count, materialIndex: 0 }]
    for (const { start, count: long, materialIndex = 0 } of groups) {
      const material = [mesh.material].flat()[materialIndex]
      const list = !solid(material) ? lists.clear : material.side === T.DoubleSide ? lists.both : lists.one
      for (let n = 0; n < copies; n++) {
        place.copy(mesh.matrixWorld)
        if (mesh instanceof T.InstancedMesh) { mesh.getMatrixAt(n, place); place.premultiply(mesh.matrixWorld) }
        const turned = (material.side === T.BackSide) !== (place.determinant() < 0)
        for (let i = start; i < Math.min(count, start + long); i += 3) for (const k of turned ? [0, 2, 1] : [0, 1, 2]) {
          at.fromBufferAttribute(position, index ? index.getX(i + k) : i + k).applyMatrix4(place)
          list.push(at.x, at.y, at.z)
        }
      }
    }
  })
  return lists
}

// One corner for all that stand in the same place, to a millimetre.
function welded(list: number[]) {
  const known = new Map<string, number>(), points: number[] = [], order: number[] = []
  for (let i = 0; i < list.length; i += 3) {
    const key = Math.round(list[i] * 1000) + ',' + Math.round(list[i + 1] * 1000) + ',' + Math.round(list[i + 2] * 1000)
    let place = known.get(key)
    if (place === undefined) { known.set(key, place = known.size); points.push(list[i], list[i + 1], list[i + 2]) }
    order.push(place)
  }
  const kept: number[] = []
  for (let i = 0; i < order.length; i += 3) {
    const [a, b, c] = order.slice(i, i + 3)
    if (a !== b && b !== c && c !== a) kept.push(a, b, c)
  }
  return { points: new Float32Array(points), order: new Uint32Array(kept) }
}

export async function simpleShape(root: T.Object3D) {
  await MeshoptSimplifier.ready
  // Leaving out small things ('Prune') still counts as an experiment there.
  MeshoptSimplifier.useExperimentalFeatures = true
  const { one, both, clear } = gather(root), patches: Patch[] = []
  let before = 0, after = 0
  for (const list of [one, both]) {
    const { points, order } = welded(list)
    if (!order.length) continue
    const [body] = MeshoptSimplifier.simplify(order, points, 3, 0, error, ['ErrorAbsolute', 'Prune'])
    const wires = lostWires(points, order, body)
    const [thin] = wires.length ? MeshoptSimplifier.simplify(wires, points, 3, 0, fine, ['ErrorAbsolute']) : [wires]
    const less = new Uint32Array([...body, ...thin])
    before += order.length / 3
    after += less.length / 3
    patches.push(...cut(points, less, list === both))
  }
  return { patches, before, after, clear: cubesOf(clear) }
}

// The triangles of each long thing of which nothing is left.
function lostWires(points: Float32Array, order: Uint32Array, body: Uint32Array) {
  const group = Uint32Array.from({ length: points.length / 3 }, (_, i) => i)
  const head = (i: number) => { while (group[i] !== i) i = group[i] = group[group[i]]; return i }
  for (let i = 0; i < order.length; i += 3) for (const k of [1, 2]) group[head(order[i + k])] = head(order[i])
  const kept = new Set(Array.from(body, head)), boxes = new Map<number, T.Box3>(), at = new T.Vector3()
  for (const i of order) {
    const one = head(i)
    if (kept.has(one)) continue
    if (!boxes.has(one)) boxes.set(one, new T.Box3())
    boxes.get(one)!.expandByPoint(at.fromArray(points, i * 3))
  }
  const wires = new Set([...boxes].filter(([, box]) => box.getSize(at).length() >= long).map(([one]) => one)), out: number[] = []
  for (let i = 0; i < order.length; i += 3) if (wires.has(head(order[i]))) out.push(order[i], order[i + 1], order[i + 2])
  return new Uint32Array(out)
}

// Turned in its own plane so that its picture is as small as can be.
function turned(points: T.Vector3[], across: T.Vector3, up: T.Vector3): [T.Vector3, T.Vector3] {
  let best: [T.Vector3, T.Vector3] = [across, up], least = Infinity
  for (let turn = 0; turn < 90; turn += 5) {
    const c = Math.cos(turn * Math.PI / 180), s = Math.sin(turn * Math.PI / 180)
    const x = across.clone().multiplyScalar(c).addScaledVector(up, s), y = up.clone().multiplyScalar(c).addScaledVector(across, -s)
    const long = (way: T.Vector3) => { const all = points.map(point => point.dot(way)); return Math.max(...all) - Math.min(...all) + .05 }
    // Upright unless a turn saves a tenth.
    const size = long(x) * long(y) * (turn ? 1.1 : 1)
    if (size < least) { least = size; best = [x, y] }
  }
  return best
}

// Grows each patch over its neighbours for as long as they face about the same way.
function cut(points: Float32Array, order: Uint32Array, both: boolean): Patch[] {
  const count = order.length / 3, corner = (n: number) => new T.Vector3().fromArray(points, n * 3)
  const normals: T.Vector3[] = [], sizes: number[] = [], sides = new Map<string, number[]>()
  for (let i = 0; i < count; i++) {
    const [a, b, c] = [0, 1, 2].map(k => corner(order[i * 3 + k])), normal = b.sub(a).cross(c.sub(a)), size = normal.length()
    normals.push(normal.divideScalar(size || 1))
    sizes.push(size)
    for (let k = 0; k < 3; k++) {
      const p = order[i * 3 + k], q = order[i * 3 + (k + 1) % 3], key = Math.min(p, q) + ',' + Math.max(p, q)
      if (sides.has(key)) sides.get(key)!.push(i)
      else sides.set(key, [i])
    }
  }
  const taken = new Uint8Array(count), out: Patch[] = []
  for (const first of [...sizes.keys()].sort((a, b) => sizes[b] - sizes[a])) {
    if (taken[first] || !sizes[first]) continue
    const normal = normals[first], waiting = [first], faces: number[] = []
    taken[first] = 1
    for (let face = waiting.pop(); face !== undefined; face = waiting.pop()) {
      faces.push(face)
      for (let k = 0; k < 3; k++) {
        const p = order[face * 3 + k], q = order[face * 3 + (k + 1) % 3]
        for (const next of sides.get(Math.min(p, q) + ',' + Math.max(p, q))!)
          if (!taken[next] && normals[next].dot(normal) > facing) { taken[next] = 1; waiting.push(next) }
      }
    }
    let up = Math.abs(normal.y) > .9 ? new T.Vector3(0, 0, -1) : new T.Vector3(0, 1, 0)
    let across = up.clone().cross(normal).normalize()
    up.crossVectors(normal, across).normalize()
    ;[across, up] = turned([...new Set(faces.flatMap(face => [...order.subarray(face * 3, face * 3 + 3)]))].map(corner), across, up)
    const patch: Patch = { normal, across, up, low: new T.Vector2(Infinity, Infinity), high: new T.Vector2(-Infinity, -Infinity),
      from: Infinity, to: -Infinity, points: [], order: [], both }
    const places = new Map<number, number>()
    for (const face of faces) for (let k = 0; k < 3; k++) {
      const n = order[face * 3 + k]
      if (!places.has(n)) {
        const at = corner(n), deep = at.dot(normal), flat = new T.Vector2(at.dot(across), at.dot(up))
        places.set(n, patch.points.push(at) - 1)
        patch.low.min(flat)
        patch.high.max(flat)
        patch.from = Math.min(patch.from, deep)
        patch.to = Math.max(patch.to, deep)
      }
      patch.order.push(places.get(n)!)
    }
    out.push(patch)
  }
  return out
}

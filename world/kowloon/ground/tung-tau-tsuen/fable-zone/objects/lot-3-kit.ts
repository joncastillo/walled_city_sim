import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'

// The small building kit the Fable lots are made with. Parts are collected by finish and joined into one mesh per
// finish at the end, so a whole lot is a dozen draws. Units are metres. Every vertex carries a tint that multiplies
// the finish's painted texture, so one finish serves many colours.
export type V3 = [number, number, number]
// One colour, or [foot, head]: a gradient up the piece, used for grime at the foot and shade under a soffit.
export type Tint = string | [string, string]
// A finish is a material and the size in metres of one tile of its texture (0 keeps the geometry's own UVs).
export type Finish = { material: T.Material, tile: [number, number] }
// A cell of an atlas texture: [u0, v0, u1, v1] with v up.
export type Cell = [number, number, number, number]
type Options = { tint?: Tint, cell?: Cell, keep?: boolean }

// A repeatable run of numbers from 0 to 1. The seed is stirred first, so neighbouring seeds give unlike runs.
export function random(seed: number) {
  seed = Math.imul(seed ^ 0x9e3779b9, 0x85ebca6b) >>> 0
  seed = Math.imul(seed ^ (seed >>> 13), 0xc2b2ae35) >>> 0
  return () => (seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 4294967296
}

const lower = new T.Color(), upper = new T.Color(), point = new T.Vector3(), normal = new T.Vector3()

export class Parts {
  private lists = new Map<Finish, T.BufferGeometry[]>()
  private repeats: T.InstancedMesh[] = []
  private frame = new T.Matrix4()
  private stack: T.Matrix4[] = []

  // Everything added inside fn is moved, turned (radians about x, y, z) and scaled together.
  place(at: V3, turn: V3 | number, fn: () => void, scale: V3 | number = 1) {
    this.stack.push(this.frame.clone())
    const e = typeof turn === 'number' ? new T.Euler(0, turn, 0) : new T.Euler(...turn, 'YXZ')
    const s = typeof scale === 'number' ? new T.Vector3(scale, scale, scale) : new T.Vector3(...scale)
    this.frame.multiply(new T.Matrix4().compose(new T.Vector3(...at), new T.Quaternion().setFromEuler(e), s))
    fn()
    this.frame = this.stack.pop()!
  }

  // Add any geometry. Its UVs are laid from its place in the lot unless a cell or keep is given.
  add(finish: Finish, geometry: T.BufferGeometry, o: Options = {}) {
    const g = geometry.index ? geometry : indexed(geometry)
    g.applyMatrix4(this.frame)
    const at = g.attributes.position as T.BufferAttribute, n = g.attributes.normal as T.BufferAttribute
    if (!g.attributes.uv) g.setAttribute('uv', new T.BufferAttribute(new Float32Array(at.count * 2), 2))
    const uv = g.attributes.uv as T.BufferAttribute
    if (o.cell) {
      const [u0, v0, u1, v1] = o.cell
      for (let i = 0; i < uv.count; i++) uv.setXY(i, u0 + uv.getX(i) * (u1 - u0), v0 + uv.getY(i) * (v1 - v0))
    } else if (!o.keep && finish.tile[0]) {
      const [tu, tv] = finish.tile
      for (let i = 0; i < uv.count; i++) {
        point.fromBufferAttribute(at, i); normal.fromBufferAttribute(n, i)
        const ax = Math.abs(normal.x), ay = Math.abs(normal.y), az = Math.abs(normal.z)
        if (ay > ax && ay > az) uv.setXY(i, point.x / tu, point.z / tv)
        else if (ax > az) uv.setXY(i, point.z / tu, point.y / tv)
        else uv.setXY(i, point.x / tu, point.y / tv)
      }
    }
    // The tint, graded from the foot of the piece to its head.
    g.computeBoundingBox()
    const { min, max } = g.boundingBox!, colors = new Float32Array(at.count * 3)
    const [foot, head] = typeof o.tint === 'object' ? o.tint : [o.tint ?? '#ffffff', o.tint ?? '#ffffff']
    lower.set(foot); upper.set(head)
    for (let i = 0; i < at.count; i++) {
      const t = max.y > min.y ? (at.getY(i) - min.y) / (max.y - min.y) : 0
      colors[i * 3] = lower.r + (upper.r - lower.r) * t
      colors[i * 3 + 1] = lower.g + (upper.g - lower.g) * t
      colors[i * 3 + 2] = lower.b + (upper.b - lower.b) * t
    }
    // A shape may bring its own shading (folds in cloth): the tint multiplies it.
    const own = g.attributes.color as T.BufferAttribute | undefined
    if (own) for (let i = 0; i < at.count * 3; i++) colors[i] *= own.array[i]
    g.setAttribute('color', new T.BufferAttribute(colors, 3))
    for (const name of Object.keys(g.attributes)) if (!['position', 'normal', 'uv', 'color'].includes(name)) g.deleteAttribute(name)
    let list = this.lists.get(finish)
    if (!list) this.lists.set(finish, list = [])
    list.push(g)
  }

  // A box given by its centre and size.
  box(finish: Finish, at: V3, size: V3, o: Options = {}) {
    this.add(finish, new T.BoxGeometry(...size).translate(...at), o)
  }
  // A box given by two opposite corners: easier for walls laid out from a plan.
  span(finish: Finish, a: V3, b: V3, o: Options = {}) {
    this.box(finish, [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2], [Math.abs(b[0] - a[0]), Math.abs(b[1] - a[1]), Math.abs(b[2] - a[2])], o)
  }
  // A round bar from one point to another.
  rod(finish: Finish, from: V3, to: V3, radius: number, o: Options & { sides?: number } = {}) {
    const a = new T.Vector3(...from), b = new T.Vector3(...to), g = new T.CylinderGeometry(radius, radius, a.distanceTo(b), o.sides ?? 8)
    g.applyQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 1, 0), b.clone().sub(a).normalize()))
    g.translate(...a.lerp(b, .5).toArray())
    this.add(finish, g, o)
  }
  // A bent tube through the points given: pipes, cables, handles.
  tube(finish: Finish, points: V3[], radius: number, o: Options & { sides?: number, steps?: number, tight?: boolean } = {}) {
    const path = new T.CatmullRomCurve3(points.map(p => new T.Vector3(...p)), false, 'catmullrom', o.tight ? .05 : .5)
    this.add(finish, new T.TubeGeometry(path, o.steps ?? points.length * 5, radius, o.sides ?? 6), o)
  }
  // A turned shape about the y axis, from [radius, height] pairs.
  turned(finish: Finish, profile: [number, number][], at: V3, o: Options & { sides?: number } = {}) {
    this.add(finish, new T.LatheGeometry(profile.map(([r, y]) => new T.Vector2(r, y)), o.sides ?? 16).translate(...at), o)
  }
  // A flat card facing -z (toward the road) at the given centre, showing one atlas cell.
  card(finish: Finish, at: V3, w: number, h: number, cell: Cell, o: Options = {}) {
    this.add(finish, new T.PlaneGeometry(w, h).rotateY(Math.PI).translate(...at), { ...o, cell })
  }
  // Many copies of one shape in a single draw. Each place is a matrix in the current frame; tints are per copy.
  repeat(finish: Finish, geometry: T.BufferGeometry, places: T.Matrix4[], tints?: string[]) {
    if (!places.length) return
    const mesh = new T.InstancedMesh(geometry, finish.material, places.length), c = new T.Color()
    const white = new Float32Array(geometry.attributes.position.count * 3).fill(1)
    geometry.setAttribute('color', new T.BufferAttribute(white, 3))
    places.forEach((m, i) => {
      mesh.setMatrixAt(i, this.frame.clone().multiply(m))
      mesh.setColorAt(i, c.set(tints?.[i % tints.length] ?? '#ffffff'))
    })
    this.repeats.push(mesh)
  }

  // Join everything: one mesh per finish, plus the repeated shapes.
  build(name: string) {
    const group = new T.Group()
    group.name = name
    for (const [finish, list] of this.lists) {
      const mesh = new T.Mesh(mergeGeometries(list, false), finish.material)
      for (const g of list) g.dispose()
      group.add(mesh)
    }
    for (const mesh of this.repeats) { mesh.instanceMatrix.needsUpdate = true; group.add(mesh) }
    return group
  }
}

function indexed(g: T.BufferGeometry) {
  const n = g.attributes.position.count, index = new Uint32Array(n)
  for (let i = 0; i < n; i++) index[i] = i
  g.setIndex(new T.BufferAttribute(index, 1))
  return g
}

// A matrix for one repeated copy.
export function placed(at: V3, turn: V3 = [0, 0, 0], scale: V3 | number = 1) {
  const s = typeof scale === 'number' ? new T.Vector3(scale, scale, scale) : new T.Vector3(...scale)
  return new T.Matrix4().compose(new T.Vector3(...at), new T.Quaternion().setFromEuler(new T.Euler(...turn, 'YXZ')), s)
}

// Mix two colours: t 0 gives a, 1 gives b.
export function mix(a: string, b: string, t: number) {
  return '#' + new T.Color(a).lerp(new T.Color(b), t).getHexString()
}

// How many triangles and materials an object costs, for the budget in the brief.
export function cost(root: T.Object3D) {
  let triangles = 0
  const materials = new Set<T.Material>()
  root.traverse(o => {
    const m = o as T.InstancedMesh
    if (!m.isMesh) return
    const g = m.geometry, n = (g.index ? g.index.count : g.attributes.position.count) / 3
    triangles += n * (m.isInstancedMesh ? m.count : 1)
    materials.add(m.material as T.Material)
  })
  return { triangles: Math.round(triangles), materials: materials.size }
}

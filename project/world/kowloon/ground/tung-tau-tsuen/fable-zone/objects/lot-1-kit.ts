import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'

// The builder shared by this worker's objects (lot-1, lot-2, hung-boards). Units are metres.
// Parts gathers many shapes for one material and merges them into a single mesh. Every shape gets a vertex colour
// (a tint over the painted map) and texture coordinates at real scale, so one painted map serves many parts.

export type Tint = string | ((x: number, y: number, z: number) => T.Color)
// How a shape takes its map: tiled at world scale (default), fitted to a rectangle of an atlas, or hung from the
// shape's top edge so rain streaks start under every ledge (drip is the sideways offset, 0 to 1).
export type UV = { rect?: Rect, drip?: number, tile?: number }
export type Rect = [number, number, number, number]
export type P3 = [number, number, number]

// The streaked wall map stands for a square of wall this wide.
export const DRIP = 3.1

const colors = new Map<string, T.Color>()
export function col(hex: string) {
  let c = colors.get(hex)
  if (!c) colors.set(hex, c = new T.Color(hex))
  return c
}

export class Parts {
  private list: T.BufferGeometry[] = []
  // When set, every shape added is moved by this first: a way to tilt or turn a whole fitting.
  place: T.Matrix4 | null = null
  constructor(readonly material: T.Material, private tile = 1) {}

  // Any shape, already moved to its place.
  add(geo: T.BufferGeometry, tint: Tint = '#ffffff', uv: UV = {}) {
    if (this.place) geo.applyMatrix4(this.place)
    const at = geo.getAttribute('position'), count = at.count
    if (!geo.index) geo.setIndex([...Array(count).keys()])
    if (!geo.getAttribute('normal')) geo.computeVertexNormals()
    geo.computeBoundingBox()
    const n = geo.getAttribute('normal'), old = geo.getAttribute('uv'), top = geo.boundingBox!.max.y
    const uvs = new Float32Array(count * 2), cols = new Float32Array(count * 3), flat = typeof tint === 'string' ? col(tint) : null
    const tile = uv.tile ?? this.tile
    for (let i = 0; i < count; i++) {
      const x = at.getX(i), y = at.getY(i), z = at.getZ(i)
      const c = flat ?? (tint as (x: number, y: number, z: number) => T.Color)(x, y, z)
      cols.set([c.r, c.g, c.b], i * 3)
      if (uv.rect) {
        const [u0, v0, u1, v1] = uv.rect
        uvs.set([u0 + (old ? old.getX(i) : 0) * (u1 - u0), v0 + (old ? old.getY(i) : 0) * (v1 - v0)], i * 2)
        continue
      }
      // Pick the two axes that lie in the face.
      const ax = Math.abs(n.getX(i)), ay = Math.abs(n.getY(i)), az = Math.abs(n.getZ(i)), level = ay > ax && ay > az
      const a = level || az >= ax ? x : z, b = level ? z : y
      if (uv.drip === undefined) uvs.set([a / tile, b / tile], i * 2)
      else uvs.set([a / DRIP + uv.drip, level ? b / DRIP : 1 - (top - y) / DRIP], i * 2)
    }
    geo.setAttribute('uv', new T.BufferAttribute(uvs, 2))
    geo.setAttribute('color', new T.BufferAttribute(cols, 3))
    for (const name of Object.keys(geo.attributes)) if (!['position', 'normal', 'uv', 'color'].includes(name)) geo.deleteAttribute(name)
    this.list.push(geo)
    return this
  }

  // A box by its centre and size. seg cuts it finer so a tint function can grade across it.
  box(x: number, y: number, z: number, w: number, h: number, d: number, tint?: Tint, uv?: UV, seg: P3 = [1, 1, 1]) {
    return this.add(new T.BoxGeometry(w, h, d, ...seg).translate(x, y, z), tint, uv)
  }

  // A box by its extents, the way walls and slabs are set out.
  span(x0: number, x1: number, y0: number, y1: number, z0: number, z1: number, tint?: Tint, uv?: UV, seg?: P3) {
    return this.box((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2, x1 - x0, y1 - y0, z1 - z0, tint, uv, seg)
  }

  // A round bar or pipe between two points.
  rod(from: P3, to: P3, radius: number, tint?: Tint, sides = 8, uv?: UV) {
    const a = new T.Vector3(...from), b = new T.Vector3(...to), long = a.distanceTo(b)
    // A wire or thin rod is left open at its ends: nobody sees them, and they cost as much as its sides.
    const geo = new T.CylinderGeometry(radius, radius, long, sides, 1, radius <= .006)
    geo.applyQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 1, 0), b.clone().sub(a).normalize()))
    geo.translate((a.x + b.x) / 2, (a.y + b.y) / 2, (a.z + b.z) / 2)
    return this.add(geo, tint, uv)
  }

  // A flat picture from an atlas: w by h, centred, facing -z unless turned about y.
  face(x: number, y: number, z: number, w: number, h: number, rect: Rect, turn = 0, tint?: Tint) {
    return this.add(new T.PlaneGeometry(w, h).rotateY(Math.PI + turn).translate(x, y, z), tint, { rect })
  }

  get empty() { return !this.list.length }

  mesh(name: string) {
    const mesh = new T.Mesh(mergeGeometries(this.list)!, this.material)
    mesh.name = name
    this.list = []
    return mesh
  }
}

// Seeded random numbers, so a build is the same every time.
export function rng(seed: number) {
  return () => (seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 4294967296
}

// A tint that darkens toward the pavement (splash and grime at the foot) from a base colour.
export function footGrime(hex: string, reach = .7, depth = .5): Tint {
  const base = col(hex), out = new T.Color()
  return (_x, y) => out.copy(base).multiplyScalar(1 - depth * Math.max(0, 1 - y / reach) ** 1.6)
}

// Mix two colours; used for the many small differences between floors.
export function blend(a: string, b: string, t: number) {
  return '#' + col(a).clone().lerp(col(b), t).getHexString()
}

import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'

// Geometry kit shared by the Fable lots. Every part of a lot is added to a bin of its material, and each bin
// becomes one mesh, so a whole building front costs one draw call a material.
// Metres. A lot's front wall is on z 0 and faces -z, so "out" from the wall is -z.

// A picture inside a 1024 atlas, in canvas pixels: x, y, width, height.
export type Rect = [number, number, number, number]
export type V3 = [number, number, number]
// How a part takes its picture: a Rect picks an atlas swatch, a number tiles the whole map every that many metres.
export type Skin = Rect | number
export const ATLAS = 1024

export function seeded(seed: number) {
  return () => (seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 4294967296
}

const colour = new T.Color()
const up = new T.Vector3(0, 1, 0)

// Atlas pixels to texture coordinates, kept a few pixels inside the swatch so its neighbours do not bleed in.
function window(rect: Rect, inset = 3) {
  const [x, y, w, h] = rect
  return { u: (x + inset) / ATLAS, v: 1 - (y + h - inset) / ATLAS, w: (w - inset * 2) / ATLAS, h: (h - inset * 2) / ATLAS }
}

// Where a point of a swatch (u, v from 0 to 1, v up) lies on the atlas. For parts that set their own coordinates.
export function rectUV(rect: Rect, u: number, v: number): [number, number] {
  const at = window(rect, 2)
  return [at.u + u * at.w, at.v + v * at.h]
}

// Show the whole swatch on every face that has plain 0..1 coordinates.
function fitUV(geo: T.BufferGeometry, rect: Rect) {
  const uv = geo.attributes.uv, at = window(rect, 1)
  for (let i = 0; i < uv.count; i++) uv.setXY(i, at.u + uv.getX(i) * at.w, at.v + uv.getY(i) * at.h)
}

// Lay a swatch flat on each face at true scale (pixels a metre), from a random corner of the swatch. A part longer
// than the swatch is stretched along its length only, which reads as streaks on pipes and rails.
function swatchUV(geo: T.BufferGeometry, rect: Rect, density: number, rnd: () => number) {
  const { position, normal, uv } = geo.attributes, at = window(rect)
  const axes = [[2, 1], [0, 2], [0, 1]]
  const low = [[1e9, 1e9], [1e9, 1e9], [1e9, 1e9]], high = [[-1e9, -1e9], [-1e9, -1e9], [-1e9, -1e9]]
  const faceOf = (i: number) => {
    const n = [Math.abs(normal.getX(i)), Math.abs(normal.getY(i)), Math.abs(normal.getZ(i))]
    return n[0] > n[1] && n[0] > n[2] ? 0 : n[1] > n[2] ? 1 : 2
  }
  const point = (i: number) => [position.getX(i), position.getY(i), position.getZ(i)]
  for (let i = 0; i < uv.count; i++) {
    const f = faceOf(i), p = point(i)
    for (let k = 0; k < 2; k++) {
      low[f][k] = Math.min(low[f][k], p[axes[f][k]])
      high[f][k] = Math.max(high[f][k], p[axes[f][k]])
    }
  }
  const fit = [0, 1, 2].map(f => [0, 1].map(k => {
    const span = Math.max(high[f][k] - low[f][k], 1e-4), room = (k ? at.h : at.w) * ATLAS
    const scale = Math.min(density, room / span)
    return { scale, shift: rnd() * (room - span * scale) }
  }))
  for (let i = 0; i < uv.count; i++) {
    const f = faceOf(i), p = point(i)
    const a = (p[axes[f][0]] - low[f][0]) * fit[f][0].scale + fit[f][0].shift
    const b = (p[axes[f][1]] - low[f][1]) * fit[f][1].scale + fit[f][1].shift
    uv.setXY(i, at.u + a / ATLAS, at.v + b / ATLAS)
  }
}

// Tile the whole map over the part from its place in the lot, so adjoining wall pieces carry on the same picture.
function tileUV(geo: T.BufferGeometry, tile: number, shift: number) {
  const { position, normal, uv } = geo.attributes
  for (let i = 0; i < uv.count; i++) {
    const nx = Math.abs(normal.getX(i)), ny = Math.abs(normal.getY(i)), nz = Math.abs(normal.getZ(i))
    const x = position.getX(i), y = position.getY(i), z = position.getZ(i)
    if (ny > nx && ny > nz) uv.setXY(i, x / tile + shift, z / tile)
    else if (nx > nz) uv.setXY(i, z / tile + shift, y / tile + shift * 2)
    else uv.setXY(i, x / tile + shift, y / tile + shift * 2)
  }
}

// Wrap a swatch round a turned or drawn-out shape: girth and length in metres, pixels a metre.
function wrapUV(geo: T.BufferGeometry, rect: Rect, girth: number, length: number, alongU: boolean, density: number, rnd: () => number) {
  const uv = geo.attributes.uv, at = window(rect)
  const across = Math.min(girth * density, at.w * ATLAS), along = Math.min(length * density, at.h * ATLAS)
  const du = rnd() * (at.w * ATLAS - across), dv = rnd() * (at.h * ATLAS - along)
  for (let i = 0; i < uv.count; i++) {
    const round = alongU ? uv.getY(i) : uv.getX(i), run = alongU ? uv.getX(i) : uv.getY(i)
    // Mirror the wrap so the seam at the back does not show a jump.
    uv.setXY(i, at.u + (du + Math.abs(1 - round * 2) * across) / ATLAS, at.v + (dv + run * along) / ATLAS)
  }
}

export class Bins {
  private lists = new Map<T.Material, T.BufferGeometry[]>()
  readonly rnd: () => number
  // Pixels of atlas a metre for swatch-skinned parts.
  density = 420
  triangles = 0

  constructor(seed: number) { this.rnd = seeded(seed) }

  // File a finished geometry under its material with one tint over all of it.
  put(mat: T.Material, geometry: T.BufferGeometry, tint: string | number = '#ffffff') {
    const geo = geometry.index ? geometry.toNonIndexed() : geometry
    for (const name of Object.keys(geo.attributes)) if (name !== 'position' && name !== 'normal' && name !== 'uv') geo.deleteAttribute(name)
    const count = geo.attributes.position.count, paint = new Float32Array(count * 3)
    colour.set(tint)
    for (let i = 0; i < count; i++) colour.toArray(paint, i * 3)
    geo.setAttribute('color', new T.BufferAttribute(paint, 3))
    this.triangles += count / 3
    const list = this.lists.get(mat) ?? []
    list.push(geo)
    this.lists.set(mat, list)
  }

  // Any shape: skinned in its own frame, then turned (Euler x, y, z) and moved into place.
  shape(mat: T.Material, geo: T.BufferGeometry, skin: Skin | null, tint?: string | number, at: V3 = [0, 0, 0], turn?: V3) {
    if (Array.isArray(skin)) swatchUV(geo, skin, this.density, this.rnd)
    if (turn) geo.applyMatrix4(new T.Matrix4().makeRotationFromEuler(new T.Euler(turn[0], turn[1], turn[2], 'YXZ')))
    geo.translate(at[0], at[1], at[2])
    if (typeof skin === 'number') tileUV(geo, skin, this.rnd())
    this.put(mat, geo, tint)
  }

  box(mat: T.Material, at: V3, size: V3, skin: Skin, tint?: string | number, turn?: V3) {
    this.shape(mat, new T.BoxGeometry(size[0], size[1], size[2]), skin, tint, at, turn)
  }

  // A box between two x, y and z limits: easier than centres when parts must meet.
  slab(mat: T.Material, x0: number, x1: number, y0: number, y1: number, z0: number, z1: number, skin: Skin, tint?: string | number) {
    this.box(mat, [(x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2], [Math.abs(x1 - x0), Math.abs(y1 - y0), Math.abs(z1 - z0)], skin, tint)
  }

  // A round bar or pipe from a to b. r2 is the radius at b when it tapers.
  rod(mat: T.Material, a: V3, b: V3, r: number, rect: Rect, tint?: string | number, sides = 8, capped = false, r2 = r) {
    const from = new T.Vector3(...a), to = new T.Vector3(...b), length = from.distanceTo(to)
    const geo = new T.CylinderGeometry(r2, r, length, sides, 1, !capped)
    wrapUV(geo, rect, Math.PI * r, length, false, this.density, this.rnd)
    geo.applyQuaternion(new T.Quaternion().setFromUnitVectors(up, to.clone().sub(from).normalize()))
    const mid = from.lerp(to, .5)
    geo.translate(mid.x, mid.y, mid.z)
    this.put(mat, geo, tint)
  }

  // A cable or bent bar through the given points.
  tube(mat: T.Material, points: V3[], r: number, rect: Rect, tint?: string | number, sides = 5, steps = points.length * 4) {
    const path = new T.CatmullRomCurve3(points.map(p => new T.Vector3(...p)), false, 'centripetal')
    const geo = new T.TubeGeometry(path, steps, r, sides)
    wrapUV(geo, rect, Math.PI * r, path.getLength(), true, this.density, this.rnd)
    this.put(mat, geo, tint)
  }

  // A turned shape from a profile of [radius, height] pairs, standing at a point.
  lathe(mat: T.Material, profile: [number, number][], rect: Rect, tint?: string | number, at: V3 = [0, 0, 0], sides = 14, turn?: V3) {
    const geo = new T.LatheGeometry(profile.map(([r, y]) => new T.Vector2(r, y)), sides)
    let length = 0, wide = 0
    profile.forEach(([r, y], i) => { wide = Math.max(wide, r); if (i) length += Math.hypot(r - profile[i - 1][0], y - profile[i - 1][1]) })
    wrapUV(geo, rect, Math.PI * wide, length, false, this.density, this.rnd)
    if (turn) geo.applyMatrix4(new T.Matrix4().makeRotationFromEuler(new T.Euler(turn[0], turn[1], turn[2], 'YXZ')))
    geo.translate(at[0], at[1], at[2])
    this.put(mat, geo, tint)
  }

  // A flat picture facing -z before it is turned: the whole swatch, w by h metres, centred on the point.
  // `bend` may shape it; the card is then cut 8 across and `rows` down.
  card(mat: T.Material, rect: Rect, at: V3, w: number, h: number, tint?: string | number, turn?: V3, bend?: (geo: T.PlaneGeometry) => void, rows = 6) {
    const geo = new T.PlaneGeometry(w, h, bend ? 8 : 1, bend ? rows : 1)
    fitUV(geo, rect)
    bend?.(geo)
    geo.rotateY(Math.PI)
    if (bend) geo.computeVertexNormals()
    this.shape(mat, geo, null, tint, at, turn)
  }

  // A board with a picture on its -z face and a plain edge colour from the swatch's corner on the others.
  plate(mat: T.Material, rect: Rect, at: V3, size: V3, tint?: string | number, turn?: V3, bothFaces = false) {
    const geo = new T.BoxGeometry(size[0], size[1], size[2]), uv = geo.attributes.uv
    const face = window(rect, 1), edge = window([rect[0] + 2, rect[1] + 2, 4, 4], 0)
    // BoxGeometry lists its faces +x, -x, +y, -y, +z, -z with four corners each.
    for (let i = 0; i < uv.count; i++) {
      const shown = i >= 20 || (bothFaces && i >= 16), part = shown ? face : edge
      uv.setXY(i, part.u + uv.getX(i) * part.w, part.v + uv.getY(i) * part.h)
    }
    this.shape(mat, geo, null, tint, at, turn)
  }

  // Merge every bin into one mesh a material and hang them on the group.
  into(group: T.Group, name: string) {
    for (const [mat, list] of this.lists) {
      const mesh = new T.Mesh(mergeGeometries(list, false), mat)
      mesh.name = name + '-' + mat.name
      group.add(mesh)
      for (const geo of list) geo.dispose()
    }
    this.lists.clear()
    group.userData.triangles = Math.round(this.triangles)
    return group
  }
}

import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'

// A small builder for a tenement front. Units are metres. The street is at -z, so fronts face -z.
// It keeps the draw count low: every thin bar is one copy of a unit box in an InstancedMesh, and every
// other shape is merged into one mesh per material. Colour comes from a tint on each part, so many
// parts share one textured material.
export type XYZ = [number, number, number]
// Part of a texture: left, top, right, bottom as shares of the picture (0 to 1, top left origin).
export type Rect = [number, number, number, number]
export type Tint = string | [string, string]

const unitBox = new T.BoxGeometry(1, 1, 1)
unitBox.setAttribute('color', new T.BufferAttribute(new Float32Array(24 * 3).fill(1), 3))
const spot = new T.Object3D()

export class Kit {
  private merged = new Map<T.Material, T.BufferGeometry[]>()
  private bars = new Map<T.Material, { at: T.Matrix4, tint: T.Color }[]>()
  // Triangles so far, to hold the lot to its budget.
  triangles = 0

  // A thin straight member: a copy of the unit box. Its texture stretches along it, which suits streaked iron.
  bar(m: T.Material, x: number, y: number, z: number, w: number, h: number, d: number, tint = '#ffffff', turn?: XYZ) {
    spot.position.set(x, y, z)
    spot.rotation.set(...(turn ?? [0, 0, 0]))
    spot.scale.set(w, h, d)
    spot.updateMatrix()
    const list = this.bars.get(m) ?? []
    list.push({ at: spot.matrix.clone(), tint: new T.Color(tint) })
    this.bars.set(m, list)
    this.triangles += 12
  }

  // A bar between two points, w by d in section.
  strut(m: T.Material, a: XYZ, b: XYZ, w: number, d: number, tint = '#ffffff') {
    const from = new T.Vector3(...a), to = new T.Vector3(...b), mid = from.clone().lerp(to, .5)
    spot.position.copy(mid)
    spot.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), to.clone().sub(from).normalize())
    spot.scale.set(w, from.distanceTo(to), d)
    spot.updateMatrix()
    const list = this.bars.get(m) ?? []
    list.push({ at: spot.matrix.clone(), tint: new T.Color(tint) })
    this.bars.set(m, list)
    spot.rotation.set(0, 0, 0)
    this.triangles += 12
  }

  // Any shape, already in place. Painted with one tint, or with two that grade from its foot to its top
  // (dirt thrown up from the pavement).
  solid(m: T.Material, geo: T.BufferGeometry, tint: Tint = '#ffffff') {
    const g = geo.index ? geo : geo.toNonIndexed()
    if (!g.index) g.setIndex([...Array(g.getAttribute('position').count).keys()])
    if (!g.getAttribute('uv')) g.setAttribute('uv', new T.BufferAttribute(new Float32Array(g.getAttribute('position').count * 2), 2))
    if (!g.getAttribute('normal')) g.computeVertexNormals()
    const at = g.getAttribute('position'), n = at.count, colors = new Float32Array(n * 3)
    const [low, high] = (typeof tint === 'string' ? [tint, tint] : tint).map(t => new T.Color(t)), c = new T.Color()
    g.computeBoundingBox()
    const { min, max } = g.boundingBox!
    for (let i = 0; i < n; i++) c.lerpColors(low, high, (at.getY(i) - min.y) / Math.max(max.y - min.y, 1e-6)).toArray(colors, i * 3)
    g.setAttribute('color', new T.BufferAttribute(colors, 3))
    for (const name of Object.keys(g.attributes)) if (!['position', 'normal', 'uv', 'color'].includes(name)) g.deleteAttribute(name)
    const list = this.merged.get(m) ?? []
    list.push(g)
    this.merged.set(m, list)
    this.triangles += g.index!.count / 3
    return g
  }

  // A box whose texture lies at true scale: one repeat every `tile` metres, continuous from part to part.
  block(m: T.Material, x: number, y: number, z: number, w: number, h: number, d: number, tint: Tint = '#ffffff', tile: [number, number] = [1, 1], shift: [number, number] = [0, 0]) {
    const geo = new T.BoxGeometry(w, h, d).translate(x, y, z)
    const at = geo.getAttribute('position'), n = geo.getAttribute('normal'), uv = geo.getAttribute('uv')
    for (let i = 0; i < at.count; i++) {
      const u = Math.abs(n.getX(i)) > .5 ? at.getZ(i) : at.getX(i), v = Math.abs(n.getY(i)) > .5 ? at.getZ(i) : at.getY(i)
      uv.setXY(i, u / tile[0] + shift[0], v / tile[1] + shift[1])
    }
    return this.solid(m, geo, tint)
  }

  // A flat picture cut from a texture. It faces the street unless turned (turn 0 faces +z, PI faces -z).
  card(m: T.Material, x: number, y: number, z: number, w: number, h: number, part: Rect, turn = Math.PI, tint: Tint = '#ffffff', tilt = 0) {
    const geo = new T.PlaneGeometry(w, h), uv = geo.getAttribute('uv')
    for (let i = 0; i < uv.count; i++) uv.setXY(i, part[0] + uv.getX(i) * (part[2] - part[0]), 1 - part[3] + uv.getY(i) * (part[3] - part[1]))
    if (tilt) geo.rotateX(tilt)
    geo.rotateY(turn).translate(x, y, z)
    return this.solid(m, geo, tint)
  }

  // A round pipe or rod along a run of points, with a ball at each bend.
  pipe(m: T.Material, points: XYZ[], radius: number, tint: Tint = '#ffffff', sides = 8) {
    const up = new T.Vector3(0, 1, 0)
    for (let i = 0; i < points.length - 1; i++) {
      const a = new T.Vector3(...points[i]), b = new T.Vector3(...points[i + 1]), long = a.distanceTo(b)
      const geo = new T.CylinderGeometry(radius, radius, long, sides, 1, true)
      const uv = geo.getAttribute('uv')
      for (let j = 0; j < uv.count; j++) uv.setXY(j, uv.getX(j), uv.getY(j) * long / (radius * 8))
      geo.applyQuaternion(new T.Quaternion().setFromUnitVectors(up, b.clone().sub(a).normalize())).translate(...a.lerp(b, .5).toArray())
      this.solid(m, geo, tint)
      if (i > 0) this.solid(m, new T.SphereGeometry(radius * 1.02, sides, 5).translate(...points[i]), tint)
    }
  }

  // An upright or lying drum: tank, tin, pot, bollard cap.
  drum(m: T.Material, x: number, y: number, z: number, top: number, bottom: number, h: number, tint: Tint = '#ffffff', sides = 14, open = false) {
    return this.solid(m, new T.CylinderGeometry(top, bottom, h, sides, 1, open).translate(x, y, z), tint)
  }

  build() {
    const group = new T.Group()
    for (const [m, list] of this.merged) {
      const mesh = new T.Mesh(mergeGeometries(list, false), m)
      group.add(mesh)
    }
    for (const [m, list] of this.bars) {
      const mesh = new T.InstancedMesh(unitBox, m, list.length)
      list.forEach((bar, i) => { mesh.setMatrixAt(i, bar.at); mesh.setColorAt(i, bar.tint) })
      mesh.instanceMatrix.needsUpdate = true
      mesh.computeBoundingSphere()
      group.add(mesh)
    }
    group.userData.triangles = this.triangles
    return group
  }
}

// A cloth or sheet with folds pressed in: washing, towels, canvas. w by h, hung from its top edge at the origin.
export function drape(w: number, h: number, folds: number, deep: number, seed = 1) {
  const geo = new T.PlaneGeometry(w, h, 10, 5).translate(0, -h / 2, 0), at = geo.getAttribute('position')
  for (let i = 0; i < at.count; i++) {
    const u = at.getX(i) / w + .5, v = -at.getY(i) / h
    at.setZ(i, Math.sin(u * folds * 6.283 + seed) * deep * (.25 + v * .75) + Math.sin(u * 3.1 + v * 4 + seed * 2) * deep * .5)
    at.setX(i, at.getX(i) * (1 - v * .06 * Math.sin(seed * 5 + 1)))
  }
  geo.computeVertexNormals()
  return geo
}

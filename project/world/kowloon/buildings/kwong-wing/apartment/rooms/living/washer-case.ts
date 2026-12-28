import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { lightGraphics } from '../../../../../../../../engine/quality'

// Replace the flat centre of the front face with one pressed sheet. Follow the
// original UVs across the folds so wear stays at the foot and folded edges.
export function cabinet() {
  const shell = new RoundedBoxGeometry(.55, .66, .525, 2, .014)
  const { position, uv } = shell.attributes
  const keep = [], bounds = new T.Box2(), texture = new T.Box2()
  let front = 0
  for (let i = 0; i < position.count; i += 3) {
    const corners = [i, i + 1, i + 2]
    if (corners.every(j => position.getZ(j) > .26249)) {
      front = position.getZ(i)
      for (const j of corners) {
        bounds.expandByPoint(new T.Vector2(position.getX(j), position.getY(j)))
        texture.expandByPoint(new T.Vector2(uv.getX(j), uv.getY(j)))
      }
    } else keep.push(...corners)
  }
  shell.setIndex(keep)
  const xs = [bounds.min.x, -.242, -.238, -.23, .23, .238, .242, bounds.max.x]
  const ys = [bounds.min.y]
  for (const centre of [-.247, .093, .301]) {
    for (const offset of [-.011, -.007, -.003, .003, .007, .011]) ys.push(centre + offset)
  }
  ys.push(bounds.max.y)
  const sheet = new T.PlaneGeometry(1, 1, xs.length - 1, ys.length - 1)
  for (let i = 0; i < sheet.attributes.position.count; i++) {
    const col = i % xs.length, row = Math.floor(i / xs.length)
    const x = xs[col], y = ys[ys.length - 1 - row]
    const lift = [0, 0, .0018, .004, .004, .0018][row % 6]
    const taper = [0, 0, .5, 1, 1, .5, 0, 0][col]
    sheet.attributes.position.setXYZ(i, x, y, front + lift * taper)
    const point = bounds.getParameter(new T.Vector2(x, y), new T.Vector2())
    const u = T.MathUtils.lerp(texture.min.x, texture.max.x, point.x)
    sheet.attributes.uv.setXY(i, u, T.MathUtils.lerp(texture.min.y, texture.max.y, point.y))
  }
  sheet.computeVertexNormals()
  return mergeGeometries([shell, sheet])
}

// Keep the hose between the cabinet and the edge of the collision footprint.
export function drainHose() {
  const points = []
  // Quarter bends turn both ends square to the side panel.
  for (let i = 0; i <= 8; i++) {
    const a = i * Math.PI / 16
    points.push(new T.Vector3(.277 + .012 * Math.sin(a), .146 - .013 * Math.cos(a), .11))
  }
  points.push(new T.Vector3(.289, .19, .11), new T.Vector3(.289, .31, .09),
    new T.Vector3(.289, .52, -.115), new T.Vector3(.289, .66, -.2))
  for (let i = 8; i >= 0; i--) {
    const a = i * Math.PI / 16
    points.push(new T.Vector3(.277 + .012 * Math.sin(a), .707 + .013 * Math.cos(a), -.2))
  }
  const path = new T.CatmullRomCurve3(points)
  path.arcLengthDivisions = 800
  const count = lightGraphics ? 96 : 240
  const hose = new T.TubeGeometry(path, count, .009, 10, false)
  if (!lightGraphics) {
    const p = hose.attributes.position
    for (let i = 1; i < count; i += 2) {
      const centre = path.getPointAt(i / count)
      for (let j = 0; j <= 10; j++) {
        const k = 11 * i + j
        const v = new T.Vector3().fromBufferAttribute(p, k).lerp(centre, .13)
        p.setXYZ(k, v.x, v.y, v.z)
      }
    }
    hose.computeVertexNormals()
  }
  return hose
}

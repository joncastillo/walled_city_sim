import * as T from 'three'
import { noise } from './index'

// How a part sits on the sagging mesh, and how the frame's iron and the broken boards on it are shaped.

type Height = (x: number, z: number) => number

// Lays a piece along the slope of the mesh at (x, z), then lifts it until no part of its underside is lower than
// `up` above the mesh. A stiff thing across a hollow therefore bridges it and does not cut through the wires.
export function restOn(piece: T.Object3D, height: Height, x: number, z: number, turn: number, tip = 0, roll = 0, up = 0) {
  const e = .06
  const slope = new T.Vector3(height(x - e, z) - height(x + e, z), 2 * e, height(x, z - e) - height(x, z + e)).normalize()
  piece.position.set(0, 0, 0)
  piece.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), slope).multiply(new T.Quaternion().setFromEuler(new T.Euler(tip, turn, roll, 'YXZ')))
  // A bare transform, as used to place instances: the outline's lowest point is already at its origin.
  if (!(piece instanceof T.Mesh || piece instanceof T.Group)) {
    piece.position.set(x, height(x, z) + up, z)
    return
  }
  piece.updateMatrixWorld(true)
  let lift = -Infinity
  const v = new T.Vector3()
  piece.traverse(o => {
    if (!(o instanceof T.Mesh)) return
    const p = o.geometry.attributes.position
    for (let i = 0; i < p.count; i++) {
      v.fromBufferAttribute(p, i).applyMatrix4(o.matrixWorld)
      lift = Math.max(lift, height(x + v.x, z + v.z) - v.y)
    }
  })
  piece.position.set(x, lift + up, z)
  piece.updateMatrixWorld(true)
}

// Gives a box or a round bar one scale of texture, a quarter of a metre to the sheet, so that rust on a long
// angle iron is the same grain as on a short plate and is not drawn out into streaks.
export function metred(geo: T.BufferGeometry, offset: number, long = 0) {
  const uv = geo.attributes.uv, sheet = .25
  if (geo instanceof T.BoxGeometry) {
    const { width: w, height: h, depth: d } = geo.parameters
    const faces = [[d, h], [d, h], [w, d], [w, d], [w, h], [w, h]]
    const per = uv.count / 6
    for (let i = 0; i < uv.count; i++) {
      const [a, b] = faces[Math.floor(i / per)]
      uv.setXY(i, uv.getX(i) * a / sheet + offset * 1.7, uv.getY(i) * b / sheet + offset)
    }
  } else if (geo instanceof T.CylinderGeometry) {
    const around = Math.PI * 2 * geo.parameters.radiusTop
    for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * around / sheet, uv.getY(i) * (long || 1) / sheet + offset)
  }
  return geo
}

// A length of offcut board, snapped or split ragged at both ends and a little cupped.
export function brokenEnds(long: number, thick: number, across: number, seed: number) {
  const geo = new T.BoxGeometry(long, thick, across, 8, 1, 6)
  const p = geo.attributes.position
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), z = p.getZ(i)
    const end = Math.max(0, Math.abs(x) / long * 2 - .7) / .3
    p.setX(i, x - Math.sign(x) * end * noise(z * 140 + seed + Math.sign(x) * 9, seed * .37) * Math.min(.055, long * .14))
    p.setY(i, p.getY(i) + (z / across) ** 2 * .008)
  }
  geo.computeVertexNormals()
  return geo
}

// Stiff things do not share a place. Each claim takes circles (x, z, radius) along its length, clear of those in
// `taken` and of every earlier claim, at a spot where rubbish catches. Returns its place and turn, or null.
export function claims(wide: number, long: number, spot: () => readonly [number, number, number], r: () => number,
  taken: [number, number, number][]) {
  const claimed = [...taken]
  return (length: number, across: number) => {
    for (let k = 0; k < 30; k++) {
      const [x, z] = spot(), turn = r() * 6.3, count = Math.max(1, Math.ceil(length / across / 1.4))
      const own = Array.from({ length: count }, (_, i): [number, number, number] => {
        const along = count > 1 ? (i / (count - 1) - .5) * (length - across) : 0
        return [x + Math.cos(turn) * along, z - Math.sin(turn) * along, count > 1 ? Math.max(across / 2, length / count * .6) : length / 2]
      })
      if (own.every(([px, pz, size]) => Math.abs(px) < wide / 2 - .03 && Math.abs(pz) < long / 2 - .03 &&
        claimed.every(([qx, qz, other]) => Math.hypot(px - qx, pz - qz) > size + other))) {
        claimed.push(...own)
        return [x, z, turn] as const
      }
    }
    return null
  }
}

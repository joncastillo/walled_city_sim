import * as T from 'three'
import { random } from '../../../../../engine/objects'

// A thin vest carrier with shopping in it. The neck is at y = 0 and the bag hangs down, facing +z.
// The map wraps once round it: u = .25 is the front, v runs from the base up to the neck.
export function vestBagShape(width: number, drop: number, depth: number, seed: number) {
  const around = 96, down = 64, r = random(seed * 13)
  const phase = [r() * 6, r() * 6, r() * 6, r() * 6]
  // Things inside press out as soft corners, mostly low down.
  const lumps = Array.from({ length: 9 }, () => ({ a: r() * Math.PI * 2 - Math.PI, t: .46 + r() * .4, k: .05 + r() * .13, w: .24 + r() * .3 }))
  const positions: number[] = [], uvs: number[] = [], index: number[] = []
  const smooth = (t: number) => t * t * (3 - 2 * t)
  for (let j = 0; j <= down; j++) {
    const s = j / down
    // The last fifth of the rows turns under to make a flat, sagging base.
    const under = Math.max(0, (s - .8) / .2) * Math.PI / 2
    const t = s <= .8 ? s / .8 * .86 : .86 + .14 * Math.sin(under)
    const swell = .15 + .85 * Math.pow(smooth(Math.min(1, t / .66)), .85)
    const base = under ? Math.pow(Math.max(0, Math.cos(under)), .55) : 1
    const square = 2 + 1.1 * smooth(Math.min(1, t / .8))
    for (let i = 0; i <= around; i++) {
      const a = Math.PI - i / around * Math.PI * 2, c = Math.cos(a), n = Math.sin(a)
      const wrap = Math.atan2(n, c)
      let lump = 0
      for (const l of lumps) {
        const turn = Math.atan2(Math.sin(wrap - l.a), Math.cos(wrap - l.a))
        lump += l.k * Math.exp(-(turn * turn) / (l.w * l.w) - (t - l.t) ** 2 / .008)
      }
      // Pleats fan out from the knot, slack folds cross the belly and the film is crinkled all over.
      const pleat = .24 * (.55 - Math.abs(Math.sin(a * 5 + phase[0] + t * 2.2))) * Math.pow(1 - t, 1.3)
      const fold = .035 * Math.sin(t * 31 + Math.sin(a * 3 + phase[1]) * 2.4) * smooth(t)
      const crinkle = .018 * Math.sin(a * 17 + t * 23 + phase[2]) * Math.sin(a * 11 - t * 37 + phase[3])
      // The two bottom corners of the side gussets stick out.
      const ear = .2 * Math.exp(-((t - .87) ** 2) / .004) * Math.pow(Math.abs(c), 12)
      const k = swell * base * (1 + lump + pleat + fold + crinkle + ear)
      const x = Math.sign(c) * Math.pow(Math.abs(c), 2 / square) * k * width / 2
      const z = Math.sign(n) * Math.pow(Math.abs(n), 2 / square) * k * depth / 2
      const y = -t * drop + .012 * Math.sin(a * 2 + phase[1]) * t * t
      positions.push(x, y, z)
      uvs.push(i / around, 1 + y / drop)
    }
  }
  for (let j = 0; j < down; j++) for (let i = 0; i < around; i++) {
    const a = j * (around + 1) + i, b = a + 1, c = a + around + 1
    index.push(a, c, b, b, c, c + 1)
  }
  const geometry = new T.BufferGeometry()
  geometry.setAttribute('position', new T.Float32BufferAttribute(positions, 3))
  geometry.setAttribute('uv', new T.Float32BufferAttribute(uvs, 2))
  geometry.setIndex(index)
  geometry.computeVertexNormals()
  // Close the shading seam where the wrap meets itself.
  const normal = geometry.attributes.normal, sum = new T.Vector3()
  for (let j = 0; j <= down; j++) {
    const a = j * (around + 1), b = a + around
    sum.fromBufferAttribute(normal, a).add(new T.Vector3().fromBufferAttribute(normal, b)).normalize()
    normal.setXYZ(a, sum.x, sum.y, sum.z)
    normal.setXYZ(b, sum.x, sum.y, sum.z)
  }
  return geometry
}

// A flat strip of film along a curve, twisting as it goes: a carrier's handle.
export function filmStrip(points: [number, number, number][], width: number, twist: number) {
  const curve = new T.CatmullRomCurve3(points.map(p => new T.Vector3(...p)))
  const geometry = new T.PlaneGeometry(1, 1, 2, 24), at = geometry.attributes.position
  const side = new T.Vector3()
  for (let i = 0; i < at.count; i++) {
    const t = .5 - at.getY(i), across = at.getX(i)
    const centre = curve.getPoint(t), angle = t * twist
    side.set(Math.cos(angle), 0, Math.sin(angle)).multiplyScalar(across * width * (1 - .35 * Math.sin(t * Math.PI)))
    // The edges curl forward off the middle of the strip.
    at.setXYZ(i, centre.x + side.x, centre.y + side.y, centre.z + side.z + Math.abs(across) * width * .35)
  }
  geometry.computeVertexNormals()
  return geometry
}

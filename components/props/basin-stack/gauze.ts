// A floured gauze drawn half off a basin of dumplings: two open plies with a rolled hem all round and its back edge
// turned over. It lies on whatever is under it, bends over the basin's lip and hangs in folds round its side.
import * as T from 'three'
import { sheer } from '../../household/cloth/sheer'

export type Gauze = {
  /** Centre of the basin, and the foot it stands on. */
  x: number, y: number, z: number,
  /** Crest of the rolled lip: its radius, and its height above the foot. */
  lip: number, crest: number,
  /** The highest points under the cloth: x, height above the foot, z from the basin's centre. */
  heap: T.Vector3[],
}

// Half width across, and the back and front edges from the basin's centre, before the cloth is skewed.
const half = .15, back = -.03, front = .31, skew = .17

export function drapedGauze({ x, y, z, lip, crest, heap }: Gauze, hemMaterial: T.MeshStandardMaterial) {
  // A point of the flat cloth, u across and v from back to front, laid on the basin. `lift` is above the ply below.
  const lay = (u: number, v: number, lift: number) => {
    // Edges never quite straight.
    const s = u * (1 + .05 * Math.sin(v * 23 + 1)), t = v + .006 * Math.sin(u * 41) * (v - back) / (front - back)
    const px = s * Math.cos(skew) + t * Math.sin(skew), pz = t * Math.cos(skew) - s * Math.sin(skew)
    const out = Math.hypot(px, pz), a = Math.atan2(pz, px), crease = .0016 * Math.sin(u * 83 + v * 31) * Math.sin(v * 57 - u * 19)
    if (out <= lip) {
      // Slack between the dumplings, resting on their tops, and drawn taut up to the lip.
      let high = Math.max(.086, crest - (lip - out) * .5)
      for (const top of heap) high = Math.max(high, top.y - Math.max(0, Math.hypot(px - top.x, pz - top.z) - .018) * .55)
      return new T.Vector3(x + px, y + high + lift + Math.abs(crease), z + pz)
    }
    const down = out - lip, hang = Math.min(1, down / .06)
    // Folds only ever stand out from the basin, so the cloth cannot pass into it.
    const fold = hang * (.011 * (.5 + .5 * Math.sin(a * 23 + Math.sin(a * 7))) + .002 * (1 + Math.sin(a * 53)))
    const r = lip + .011 * (1 - Math.exp(-down / .008)) + fold + lift * hang
    return new T.Vector3(x + Math.cos(a) * r, y + crest - (down - .006 * (1 - Math.exp(-down / .006))) + lift * (1 - hang) + Math.abs(crease), z + Math.sin(a) * r)
  }
  const ply = (near: number, far: number, across: number, along: number, lift: (v: number) => number, shift: number) => {
    const geometry = new T.PlaneGeometry(1, 1, across, along)
    const at = geometry.attributes.position, uv = geometry.attributes.uv
    for (let i = 0; i < at.count; i++) {
      const u = (uv.getX(i) - .5) * half * 2, v = far + (near - far) * uv.getY(i)
      const p = lay(u, v, lift(v))
      at.setXYZ(i, p.x, p.y, p.z)
      // The weave is measured in metres of cloth.
      uv.setXY(i, u + shift, v + shift)
    }
    geometry.computeVertexNormals()
    return geometry
  }
  // Its own colour, so that marking it does not touch other gauze: food cloth takes none of the room's wear.
  const cloth = sheer('gauze', '#d9d2bd')
  cloth.userData.fresh = true
  const g = new T.Group(), turned = back + .05
  const fold = (v: number) => .0022 + .004 * Math.max(0, 1 - (v - back) / (turned - back))
  g.add(new T.Mesh(ply(back, front, 36, 44, () => 0, 0), cloth))
  g.add(new T.Mesh(ply(back, front, 36, 44, () => .0016, .011), cloth))
  g.add(new T.Mesh(ply(back, turned, 36, 8, fold, .023), cloth))

  const hem = (points: T.Vector3[], closed: boolean) =>
    g.add(new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3(points, closed), points.length * 2, .0019, 6, closed), hemMaterial))
  const run = (n: number, at: (k: number) => [number, number]) => Array.from({ length: n }, (_, i) => lay(...at(i / n), .0008))
  hem([...run(30, k => [-half + 2 * half * k, back]), ...run(40, k => [half, back + (front - back) * k]),
    ...run(30, k => [half - 2 * half * k, front]), ...run(40, k => [-half, front - (front - back) * k])], true)
  hem(Array.from({ length: 31 }, (_, i) => lay(-half + i / 30 * half * 2, turned, fold(turned))), false)
  return g
}

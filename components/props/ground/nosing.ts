import * as T from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { random } from '../../../engine/objects'

// A cast stone nosing as P22 and P38 show it: a rounded front arris and three raised ribs on a flat bed, cast
// in short lengths, chipped, polished pale where feet fall. Metres. Runs along X from -wide/2 to wide/2, the front
// arris at z = 0 facing +Z, the walking surface at y = 0. Added after bakes, so it is lit live.
// `way` is where along X the feet fall on this step; given, the ribs are also ground down there.

export function stoneNosing(wide: number, seed: number, deep = .056, way?: number) {
  const r = random(seed), parts: T.BufferGeometry[] = []
  const tone = new T.Color('#999279'), dirt = new T.Color('#332e23'), worn = new T.Color('#cdc6ad')
  // Where lumps have been knocked out: along X, how wide, how deep, and which bar took the blow (-1 the bed).
  const breaks = Array.from({ length: Math.ceil(wide * 14) }, () => ({ at: (r() - .5) * wide, half: .006 + r() * r() * .026, bite: .35 + r() * .6, on: Math.floor(r() * 4) }))
  const colour = (geo: T.BufferGeometry, x: number, z: number, shade: number, broken: (i: number) => number) => {
    const p = geo.attributes.position, out: number[] = [], c = new T.Color()
    for (let i = 0; i < p.count; i++) {
      const at = x + p.getX(i)
      const trod = Math.max(0, 1 - Math.abs(at - (way ?? -wide * .08)) / (wide * .34))
      // Speckled aggregate and long stains, worse away from the way feet go.
      const grain = Math.sin(at * 911 + p.getZ(i) * 1373 + p.getY(i) * 2111) * .09
      const stain = Math.max(0, Math.sin(at * 29 + z * 40) + Math.sin(at * 11.3 + seed)) * .28
      c.copy(tone).lerp(worn, trod * .75).lerp(dirt, Math.min(1, broken(i) * .8 + stain + (1 - trod) * .3)).multiplyScalar(shade * (1 + grain))
      out.push(c.r, c.g, c.b)
    }
    geo.setAttribute('color', new T.Float32BufferAttribute(out, 3))
  }
  // A rib is a half round bar swept along X with its ends and crown broken here and there.
  const bar = (z: number, radius: number, y: number, shade: number, which: number) => {
    for (let x = -wide / 2; x < wide / 2 - .01;) {
      const long = Math.min(wide / 2 - x, .16 + r() * .3), mid = x + long / 2
      const geo = new T.CylinderGeometry(radius, radius, long - .0025, 8, Math.max(2, Math.round(long / .012))).rotateZ(Math.PI / 2)
      const p = geo.attributes.position, lost: number[] = []
      for (let i = 0; i < p.count; i++) {
        const at = mid + p.getX(i)
        let gone = 0
        for (const k of breaks) if (k.on === which) gone = Math.max(gone, Math.min(1, (1 - Math.abs(at - k.at) / k.half) * 2.5) * k.bite)
        gone *= .75 + .25 * Math.sin(at * 1700 + i)
        lost.push(Math.max(0, gone))
        const trod = Math.max(0, 1 - Math.abs(at - (way ?? -wide * .08)) / (wide * .34))
        if (p.getY(i) > 0) p.setY(i, p.getY(i) * (1 - Math.max(0, gone)) - (way === undefined ? 0 : trod * trod * radius * .35))
      }
      geo.computeVertexNormals()
      colour(geo, mid, z, shade, i => lost[i])
      parts.push(geo.translate(mid, y + (r() - .5) * .0012, z + (r() - .5) * .0016))
      x += long
    }
  }
  // The bed the ribs are cast on, dark in the grooves between them. It stops short of the surface below.
  const far = deep * .92 + .006
  for (let x = -wide / 2; x < wide / 2 - .01;) {
    const long = Math.min(wide / 2 - x, .2 + r() * .3)
    const geo = new T.BoxGeometry(long - .002, .0015, far - .009, Math.max(2, Math.round(long / .012)), 1, 3)
    colour(geo, x + long / 2, 0, .5, () => 0)
    parts.push(geo.translate(x + long / 2, .00035, -(far + .009) / 2))
    x += long
  }
  bar(-.009, .0095, -.006, 1, 0)
  for (const [i, k] of [.45, .68, .92].entries()) bar(-deep * k, .0046, .0006, .95, i + 1)
  const g = new T.Group()
  const m = new T.Mesh(mergeGeometries(parts), new T.MeshStandardMaterial({ vertexColors: true, roughness: .5, metalness: .04 }))
  m.receiveShadow = true
  g.add(m)
  g.traverse(o => { o.userData.excludeFromBake = true })
  return g
}

import * as T from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { random } from '../../../engine/objects'

// A cast stone nosing as P22 and P38 show it: a rounded front arris and three raised ribs, laid in short
// lengths, chipped, polished pale where feet fall. Metres. Runs along X from -wide/2 to wide/2, the front
// arris at z = 0 facing +Z, the walking surface at y = 0. Added after bakes, so it is lit live.
// `way` is where along X the feet fall on this step; given, the ribs are also ground down there.

export function stoneNosing(wide: number, seed: number, deep = .056, way?: number) {
  const r = random(seed), parts: T.BufferGeometry[] = []
  const tone = new T.Color('#b3ac96'), dirt = new T.Color('#3a352a'), worn = new T.Color('#ddd6bd')
  // A rib is a half round bar swept along X with its ends and crown broken here and there.
  const bar = (z: number, radius: number, y: number, shade: number) => {
    for (let x = -wide / 2; x < wide / 2 - .01;) {
      const long = Math.min(wide / 2 - x, .16 + r() * .3)
      const geo = new T.CylinderGeometry(radius, radius, long - .003, 8, Math.max(2, Math.round(long / .02))).rotateZ(Math.PI / 2)
      const p = geo.attributes.position, colour: number[] = [], c = new T.Color()
      for (let i = 0; i < p.count; i++) {
        const at = x + long / 2 + p.getX(i)
        const chip = Math.max(0, Math.sin(at * 53 + seed + z * 90) * Math.sin(at * 17 + seed * 3) - .55) * 1.8
        const trod = Math.max(0, 1 - Math.abs(at - (way ?? -wide * .08)) / (wide * .34))
        p.setY(i, p.getY(i) * (1 - chip * (p.getY(i) > 0 ? .9 : 0)) - (way === undefined || p.getY(i) <= 0 ? 0 : trod * trod * radius * .35))
        c.copy(tone).lerp(worn, trod * .8).lerp(dirt, Math.min(1, chip + Math.max(0, Math.sin(at * 29 + z * 40)) * .3 + (1 - trod) * .25)).multiplyScalar(shade)
        colour.push(c.r, c.g, c.b)
      }
      geo.setAttribute('color', new T.Float32BufferAttribute(colour, 3))
      geo.computeVertexNormals()
      parts.push(geo.translate(x + long / 2, y + (r() - .5) * .0012, z + (r() - .5) * .0016))
      x += long
    }
  }
  bar(-.009, .0095, -.006, 1)
  for (const k of [.45, .68, .92]) bar(-deep * k, .0046, .0006, .92)
  const g = new T.Group()
  const m = new T.Mesh(mergeGeometries(parts), new T.MeshStandardMaterial({ vertexColors: true, roughness: .38, metalness: .06 }))
  m.receiveShadow = true
  g.add(m)
  g.traverse(o => { o.userData.excludeFromBake = true })
  return g
}

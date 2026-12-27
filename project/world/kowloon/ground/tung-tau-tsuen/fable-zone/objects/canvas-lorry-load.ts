import * as T from 'three'
import { carton } from '../../../../../../components/props/carton'
import { seeded } from './canvas-lorry-kit'
import { skins } from './canvas-lorry-skins'

// The load seen at the open back: rice in jute sacks stacked on the off side, cartons on the kerb side.
// What the lorry in the photograph carried cannot be seen; this load is invented.
const SACK = { long: .78, wide: .46, thick: .21 }

// One filled sack lying flat, long along x: a pillow with soft square corners, pinched thin at its sewn ends.
function sackShape() {
  const g = new T.SphereGeometry(1, 18, 12), p = g.attributes.position, uv = g.attributes.uv
  const soft = (v: number, e: number) => Math.sign(v) * Math.abs(v) ** e
  for (let i = 0; i < p.count; i++) {
    const x = soft(p.getX(i), .45), y = soft(p.getY(i), .75), z = soft(p.getZ(i), .5)
    const pinch = 1 - .55 * Math.abs(x) ** 6, lump = 1 + .05 * Math.sin(x * 7 + z * 5) * Math.cos(z * 6)
    p.setXYZ(i, x * SACK.long / 2, y * SACK.thick / 2 * pinch * lump, z * SACK.wide / 2 * (1 - .12 * Math.abs(x) ** 8))
    // The picture has one face in each half: the top takes the left, the underside the right.
    uv.setXY(i, y >= 0 ? (x * .5 + .5) * .5 : 1 - (x * .5 + .5) * .5, z * .5 + .5)
  }
  g.computeVertexNormals()
  return g
}

export function load(deckTop: number, rear: number) {
  const g = new T.Group(), r = seeded(7), s = skins()
  g.name = 'lorry-load'
  const places: T.Matrix4[] = [], m = new T.Matrix4(), q = new T.Quaternion(), e = new T.Euler()
  // Sacks in tiers, laid alternately along and across so the stack binds.
  const lay = (x: number, tier: number, z: number, yaw: number, squash = 1) => {
    e.set((r() - .5) * .1, yaw + (r() - .5) * .12, (r() - .5) * .08)
    places.push(m.compose(new T.Vector3(x, deckTop + SACK.thick * .43 + tier * SACK.thick * .84, z), q.setFromEuler(e), new T.Vector3(1, squash, 1)).clone())
  }
  // The rear rank hides the foot of the one behind it, so that one starts where it can be seen.
  for (const [rank, from, tiers] of [[rear - .46, 0, 6], [rear - 1.3, 4, 7]] as const) for (let tier = from; tier < tiers; tier++) {
    if (tier % 2) { lay(rank + .0, tier, -.5, Math.PI / 2); lay(rank - .42, tier, -.5, Math.PI / 2 + .04) }
    else { lay(rank - .08, tier, -.7, 0); lay(rank - .08, tier, -.24, 0) }
  }
  // One sack dropped on top at a slant and one stood on end against the tailgate, in front of the cartons.
  lay(rear - .5, 6, -.42, .5, .95)
  e.set(0, .2, Math.PI / 2 - .2)
  places.push(m.compose(new T.Vector3(rear - .2, deckTop + SACK.long * .47, .5), q.setFromEuler(e), new T.Vector3(1, 1, 1)).clone())
  const sacks = new T.InstancedMesh(sackShape(), s.sack, places.length)
  places.forEach((at, i) => sacks.setMatrixAt(i, at))
  sacks.name = 'lorry-sacks'
  g.add(sacks)
  // Cartons: two ranks, three and four high, not quite square to one another. Seeds avoid the strapped kind.
  let seed = 1
  for (const [x, tiers] of [[rear - .62, 3], [rear - 1.16, 4]] as const) for (const z of [.3, .72]) {
    let y = deckTop
    for (let tier = 0; tier < tiers; tier++) {
      const h = [.32, .28, .34, .26][(tier + (z > .6 ? 1 : 0)) % 4]
      while (seed % 3 === 0) seed++
      const box = carton(.5, h, .4, seed++, { tone: tier % 2, mark: (tier + (z > .6 ? 1 : 0)) % 2, dirt: 1 })
      box.position.set(x + (r() - .5) * .04, y, z + (r() - .5) * .02)
      box.rotation.y = (r() - .5) * .1
      g.add(box)
      y += h + .004
    }
  }
  return g
}

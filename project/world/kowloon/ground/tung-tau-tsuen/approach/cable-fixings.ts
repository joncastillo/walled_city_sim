import * as T from 'three'
import { box, random, rod, wire } from '../../../../../../engine/objects'
import { aged } from '../../../../../materials/oxidation'
import { gateHalfWidth as half } from '../shops/plan'

// What holds the cable run up: an arm from the wall at each high point, a strap over the bundle with its
// tape, and here and there a connection box or a coil of spare line. Placement is illustrative.
export function cableFixings(g: T.Group, length: number, seed: number) {
  const r = random(907 + seed), iron = aged('#5b4a3a'), case_ = aged('#8c8a7c')
  const tapes = ['#d8d2bf', '#1c1b19', '#8d2f22', '#2c4f7c']
  for (let k = 2; k <= 10; k += 2) {
    const z = -length * k / 12, shift = .022 * Math.sin(k * 2.6)
    box(g, [(-half - .5) / 2, 2.292, z], [half - .5, .022, .03], iron)
    box(g, [-half + .012, 2.29, z], [.024, .14, .055], iron)
    rod(g, [-half + .02, 2.17, z], [-.8, 2.285, z], .008, iron, 6)
    rod(g, [-.505, 2.29, z], [-.505, 2.43, z], .009, iron, 6)
    // The strap rides over the three layers of cable and is screwed to the arm.
    wire(g, [[-.955 + shift, 2.3, z], [-.93 + shift, 2.405, z], [-.73 + shift, 2.418, z], [-.54 + shift, 2.4, z], [-.515 + shift, 2.3, z]], .006, iron)
    for (let i = 0; i < 3; i++) {
      const x = -.9 + r() * .33 + shift
      box(g, [x, 2.35 + r() * .04, z + (r() - .5) * .09], [.03, .03 + r() * .02, .035 + r() * .03], tapes[Math.floor(r() * 4)])
    }
    if (k === 4 || k === 10) {
      box(g, [-half + .05, 2.02, z + .1], [.075, .17, .22], case_)
      box(g, [-half + .093, 2.02, z + .1], [.012, .13, .17], iron)
      for (const dz of [-.05, .03, .08]) wire(g, [[-half + .05, 2.1, z + .1 + dz], [-half + .12, 2.2, z + .1 + dz * 1.6], [-.86 + dz, 2.33, z + dz * 2]], .007, '#25221d')
    }
    if (k === 6) {
      const coil = new T.Mesh(new T.TorusGeometry(.085, .007, 5, 28), new T.MeshLambertMaterial({ color: '#1e1c19' }))
      for (let i = 0; i < 4; i++) {
        const turn = coil.clone()
        turn.position.set(-.72 + i * .006, 2.21 - i * .006, z + i * .012 - .02)
        turn.rotation.set((r() - .5) * .3, (r() - .5) * .3, 0)
        g.add(turn)
      }
    }
  }
}

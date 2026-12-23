import * as T from 'three'
import { about } from '../../../../engine/tag'
import { box, random, rod, wire } from '../../../../engine/objects'
import { aged } from '../../../../materials/oxidation'
import { reclaimed } from '../../../../materials/reclaimed'
import type { CounterKit } from '../shared/counter-plan'

// What a herb shop keeps at the front of its counter: an abacus, squares of wrapping paper with a weighed
// measure of herbs on each, and a brass mortar. Illustrative.
export function counterThings({ g }: CounterKit) {
  about(g, 'road-herbalist-counter', () => {
    const r = random(61), top = .837, frame = reclaimed(3), brass = aged('#96742f')
    const paper = new T.MeshLambertMaterial({ color: '#d8c796', side: T.DoubleSide })
    for (const z of [.74, 1.02, 1.3]) {
      const sheet = box(g, [-.87, top + .003, z], [.17, .003, .17], paper)
      sheet.rotation.y = (r() - .5) * .5
      for (let i = 0; i < 46; i++) {
        const a = r() * 6.3, d = r() ** .6 * .052
        const twig = box(g, [-.87 + Math.cos(a) * d, top + .008 + r() * .016 * (1 - d / .052), z + Math.sin(a) * d], [.006 + r() * .024, .004, .006], ['#6b4a26', '#8a6a35', '#4d3a20', '#9b7c46'][i % 4])
        twig.rotation.set(r() - .5, r() * 3, r() - .5)
      }
    }
    // The abacus lies along the counter.
    const x = -.87, z = 1.85, w = .15, long = .42
    for (const s of [-1, 1]) {
      box(g, [x + s * (w / 2), top + .016, z], [.014, .028, long], frame)
      box(g, [x, top + .016, z + s * long / 2], [w + .014, .028, .014], frame)
    }
    box(g, [x - .03, top + .022, z], [.01, .012, long], frame)
    const bead = new T.SphereGeometry(.0105, 10, 6), bone = aged('#35210f')
    for (let i = 0; i < 13; i++) {
      const bz = z - long / 2 + .025 + i * (long - .05) / 12, count = Math.floor(r() * 5)
      rod(g, [x - w / 2, top + .016, bz], [x + w / 2, top + .016, bz], .0022, brass, 5)
      for (let j = 0; j < 7; j++) {
        const at = j < 2 ? -.064 + j * .017 + (r() < .3 ? .008 : 0) : -.012 + (j - 2) * .016 + (j - 2 >= count ? .012 : 0)
        const m = new T.Mesh(bead, bone)
        m.position.set(x + at, top + .018, bz)
        m.scale.set(.75, 1, 1.25)
        g.add(m)
      }
    }
    const bowl = new T.Mesh(new T.LatheGeometry([[0, 0], [.05, 0], [.052, .012], [.04, .02], [.058, .1], [.066, .108], [.06, .112], [.052, .1], [.034, .03], [0, .026]].map(([a, b]) => new T.Vector2(a, b)), 28), brass)
    bowl.position.set(-.87, top, 2.3)
    g.add(bowl)
    wire(g, [[-.88, top + .04, 2.3], [-.855, top + .12, 2.32], [-.82, top + .17, 2.345]], .011, brass)
  })
}

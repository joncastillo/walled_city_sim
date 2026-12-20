import * as T from 'three'
import { box, random, rod, wire, type XYZ } from '../../../engine/objects'
import { aged } from '../../../materials/oxidation'

const jackets = ['#181715', '#24221d', '#38302a', '#1a2423', '#181715', '#6c665a']

// A mass of cable lying on hanger bars. The ceiling is y = 0 and the run goes from z = 0 to -length.
export function cableCanopy({ length = 4, width = .9, drop = .5, count = 110, sheets = 3, seed = 4 } = {}) {
  const g = new T.Group(), r = random(seed), steel = aged('#4c473c')
  const bars = Math.max(2, Math.round(length / 1.3) + 1), step = length / (bars - 1)
  for (let i = 0; i < bars; i++) {
    const z = -i * step
    box(g, [0, -drop, z], [width, .022, .03], steel)
    for (const side of [-1, 1]) rod(g, [side * width * .47, -drop, z], [side * width * .47, 0, z], .008, steel, 6)
  }
  for (let n = 0; n < count; n++) {
    // Each cable rests on every bar and sags, or hangs in a loop, between them.
    const x = (r() - .5) * width * .86, lift = r() * r() * drop * .55, loose = r() < .16
    const points: XYZ[] = [[x, 0, .06]]
    for (let i = 0; i < bars; i++) {
      const z = -i * step, rest = -drop + .025 + lift
      points.push([x + (r() - .5) * .06, rest, z])
      if (i < bars - 1) points.push([x + (r() - .5) * .28, rest - (loose ? .14 + r() * .3 : r() * .09), z - step * (.35 + r() * .3)])
    }
    points.push([x, 0, -length - .06])
    wire(g, points, .004 + r() ** 2 * .012, jackets[Math.floor(r() * jackets.length)])
  }
  // Stray leads run slantwise from the ceiling into the bundle.
  for (let n = 0; n < count / 3; n++) {
    const z = -r() * length, x = (r() - .5) * width, bar = -Math.round(-z / step) * step
    wire(g, [[x * 1.5, 0, z + (r() - .5)], [x, -drop * (.4 + r() * .8), (z + bar) / 2], [(r() - .5) * width * .8, -drop + .03, bar]],
      .003 + r() * .006, jackets[n % jackets.length])
  }
  // A taut trunk slants down one side, lashed to the bars.
  for (let n = 0; n < count * .7; n++) {
    const x = width * (.1 + r() * .2), y = -r() * .14
    wire(g, [[x, y - .02, .06], [x * .7, -drop * (.75 + r() * .2), -length * .35], [x * .2 + (r() - .5) * .1, -drop + .04 + r() * .08, -length * .7],
      [(r() - .5) * width * .4, -drop + .04, -length - .06]], .006 + r() * .008, jackets[n % jackets.length])
  }
  // A lashed trunk drops across the near end.
  for (let n = 0; n < count * .45; n++) {
    const dx = (r() - .5) * .14, dy = (r() - .5) * .12
    wire(g, [[-width * .5 + dx, -.02 + dy * .3, .1], [-width * .25 + dx, -drop * .4 + dy, -length * .1],
      [width * .12 + dx, -drop * .95 + dy, -length * .28], [width * .2 + dx, -drop - .05 + dy * .4, -length * .5], [width * .1 + dx, -drop, -length - .06]],
      .007 + r() * .009, jackets[n % 5])
  }
  // Scrap sheets wired up under the bundle.
  for (let i = 0; i < sheets; i++) {
    const long = .55 + r() * .5, wide = width * (.45 + r() * .3)
    // Flat offcuts of board and tin, stained and askew.
    const sheet = new T.Group()
    box(sheet, [0, 0, 0], [wide, .012, long], aged(['#a39a80', '#8f846c', '#77776c'][i % 3]))
    const x = (r() - .5) * width * .5, z = -length * (.2 + .7 * (i + r() * .5) / sheets), y = -drop - .09 - r() * .06
    sheet.position.set(x, y, z)
    sheet.rotation.set((r() - .5) * .35, (r() - .5) * .6, .25 + (r() - .5) * .5)
    g.add(sheet)
    for (const side of [-1, 1]) wire(g, [[x + side * wide * .35, y, z], [x + side * wide * .4, -drop, z]], .004, '#4b4234')
  }
  // Knotted short ends hang out of the mass.
  for (let n = 0; n < count; n++) {
    const z = -r() * length, x = (r() - .5) * width, y = -drop + r() * .18
    wire(g, [[x, y, z], [x + (r() - .5) * .16, y - r() * .16, z + (r() - .5) * .2], [x + (r() - .5) * .26, y - r() * .1, z + (r() - .5) * .3],
      [x + (r() - .5) * .2, -drop + .02, z + (r() - .5) * .2]], .0025 + r() * .004, jackets[n % jackets.length])
  }
  return g
}

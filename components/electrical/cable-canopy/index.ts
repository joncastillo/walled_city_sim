import * as T from 'three'
import { box, random, rod, wire, type XYZ } from '../../../engine/objects'
import { aged } from '../../../materials/oxidation'

const jackets = ['#201f1c', '#2a2823', '#332c26', '#1e2626', '#191817', '#625d53']

// A mass of cable lying on hanger bars. The ceiling is y = 0 and the run goes from z = 0 to -length.
export function cableCanopy({ length = 4, width = .9, drop = .5, count = 110, sheets = 3, seed = 4 } = {}) {
  const g = new T.Group(), r = random(seed), steel = aged('#4c473c')
  const bars = Math.max(2, Math.round(length / 1.3) + 1), step = length / (bars - 1)
  for (let i = 0; i < bars; i++) {
    const z = -i * step
    box(g, [0, -drop, z], [width, .022, .03], steel)
    for (const side of [-1, 1]) rod(g, [side * width * .47, -drop, z], [side * width * .47, 0, z], .008, steel, 6)
  }
  const barAt = (z: number) => -Math.round(Math.min(length, Math.max(0, -z)) / step) * step
  for (let n = 0; n < count; n++) {
    // Each cable drops in from the ceiling, rests on the bars and sags, or loops, between them.
    const x = (r() - .5) * width * .86, lift = r() * r() * drop * .55, loose = r() < .18
    const first = Math.floor(r() * r() * (bars - 1))
    const points: XYZ[] = [[x * 1.2, 0, -first * step + .1 - r() * .5]]
    for (let i = first; i < bars; i++) {
      const z = -i * step, rest = -drop + .025 + lift
      points.push([x + (r() - .5) * .08, rest, z])
      if (i < bars - 1) points.push([x + (r() - .5) * .3, rest - (loose ? .12 + r() * .28 : r() * .09), z - step * (.35 + r() * .3)])
    }
    points.push([x, 0, -length - .06])
    wire(g, points, .003 + r() ** 2 * .011, jackets[Math.floor(r() * jackets.length)])
  }
  // Two taut trunks cross from high on the left down to the bars on the right, bound at intervals.
  for (const [from, to, size, many] of [[-.5, .34, .13, count], [-.3, .46, .08, count * .45]]) {
    const path: XYZ[] = [[width * from, -.02, -.5], [width * (from * .55), -drop * .55, -length * .16],
      [width * (to * .4), -drop * .9, -length * .27], [width * to, -drop + .05, -length * .46], [width * .1, -drop + .04, -length - .06]]
    for (let n = 0; n < many; n++) {
      const dx = (r() - .5) * size, dy = (r() - .5) * size
      wire(g, path.map(([x, y, z], i): XYZ => [x + dx + (r() - .5) * .03, y + (i ? dy : dy * .2) + (r() - .5) * .03, z]), .006 + r() * .009, jackets[n % 6])
    }
    for (const [x, y, z] of path.slice(1, 4)) {
      rod(g, [x, y, z], [x, 0, z], .006, steel, 6)
      box(g, [x, y, z], [size * 1.15, size * 1.1, .03], steel)
    }
  }
  // A dense upper layer snakes between the bars, close under the slab.
  for (let n = 0; n < count * 1.6; n++) {
    const bar = barAt(-r() * length), next = Math.max(-length, bar - step), x = (r() - .5) * width, x2 = x + (r() - .5) * width * .6
    wire(g, [[x, -drop + .03, bar], [(x + x2) / 2 + (r() - .5) * .3, -drop * r() * .9, (bar + next) / 2 + (r() - .5) * .4], [x2, -drop + .03, next]],
      .002 + r() ** 2 * .008, jackets[n % 5])
  }
  // Fine pale leads catch the light across the dark mass.
  for (let n = 0; n < count * .25; n++) {
    const bar = barAt(-r() * length * .5), next = Math.max(-length, bar - step), x = (r() - .5) * width, x2 = (r() - .5) * width
    wire(g, [[x, -drop + .02, bar], [(x + x2) / 2, -drop - r() * .2, (bar + next) / 2], [x2, -drop + .02, next]], .0014 + r() * .002, '#a7a498')
  }
  // Thin torn plastic film hangs from the lowest tangle.
  const film = new T.PlaneGeometry(.2, .42, 10, 14), fv = film.attributes.position
  for (let k = 0; k < fv.count; k++) {
    const down = .5 - fv.getY(k) / .42
    fv.setX(k, fv.getX(k) * (.2 + down * (1.1 + Math.sin(down * 13) * .2)))
    fv.setZ(k, Math.sin(fv.getX(k) * 90 + down * 9) * .025)
  }
  film.computeVertexNormals()
  const plastic = new T.Mesh(film, new T.MeshStandardMaterial({ color: '#b79aa6', transparent: true, opacity: .34, roughness: .8, side: T.DoubleSide, depthWrite: false }))
  plastic.position.set(-width * .05, -drop - .26, -length * .22)
  g.add(plastic)
  wire(g, [[-width * .25, -drop, barAt(-length * .22)], [-width * .05, -drop - .05, -length * .22], [width * .2, -drop, barAt(-length * .22)]], .0035, '#4b4234')
  // A steel tube let into both walls carries the low side of the mass.
  rod(g, [-.95, -drop - .2, -length * .2], [width * .3, -drop - .2, -length * .2], .022, steel, 10)
  rod(g, [width * .3, -drop - .2, -length * .2], [width * .3, 0, -length * .2], .008, steel, 6)
  // The heaviest run swings in from high on the left and passes in front of the bars.
  for (let n = 0; n < count * .35; n++) {
    const dx = (r() - .5) * .11, dy = (r() - .5) * .1
    wire(g, [[-width * .5 + dx, -.02, -.1], [-width * .28 + dx, -drop * .5 + dy, -length * .08], [width * .08 + dx, -drop - .06 + dy, -length * .15],
      [width * .36 + dx, -drop - .09 + dy, -length * .26], [width * .3 + dx * .5, -drop + .03, barAt(-length * .45)]], .006 + r() * .01, jackets[n % 6])
  }
  for (const [x, y, z] of [[-width * .28, -drop * .5, -length * .08], [width * .36, -drop - .09, -length * .26]]) rod(g, [x, y, z], [x, 0, z], .006, steel, 6)
  // Fine tangle snarled round the bars.
  for (let n = 0; n < count * 3; n++) {
    const bar = barAt(-r() * length), x = (r() - .5) * width * .9, y = -drop + .02 + r() * r() * .3
    const points: XYZ[] = [[x, -drop + .02, bar]]
    for (let k = 0; k < 3; k++) points.push([x + (r() - .5) * .34, y + (r() - .6) * .22, bar + (r() - .5) * .7])
    points.push([x + (r() - .5) * .2, -drop + .02, bar])
    wire(g, points, .0018 + r() * .0028, jackets[n % jackets.length])
  }
  // Torn plastic and cloth caught under the trunks.
  for (const [x, z, long, color] of [[.02, -length * .16, .34, '#3a1c1f'], [.12, -length * .3, .55, '#5d5359'], [.3, -length * .5, .4, '#5c584e']] as const) {
    const cloth = new T.PlaneGeometry(.16, long, 6, 12), v = cloth.attributes.position
    for (let k = 0; k < v.count; k++) {
      const down = .5 - v.getY(k) / long
      v.setX(k, v.getX(k) * (.25 + down) + Math.sin(down * 9) * .025)
      v.setZ(k, Math.sin(v.getX(k) * 55 + down * 7) * .04)
    }
    cloth.computeVertexNormals()
    const rag = new T.Mesh(cloth, new T.MeshLambertMaterial({ color, side: T.DoubleSide }))
    rag.position.set(width * x, -drop - long / 2 + .05, z)
    g.add(rag)
    wire(g, [[width * x - .05, -drop + .02, barAt(z)], [width * x, -drop + .05, z], [width * x + .05, -drop + .02, barAt(z)]], .004, '#4b4234')
  }
  // Scrap sheets wired up to the nearest bar. The first is a long board hanging askew.
  for (let i = 0; i < sheets; i++) {
    const long = i ? .5 + r() * .45 : 1.4, wide = width * (i ? .34 + r() * .26 : .28)
    const sheet = new T.Group()
    // Creased board with its edges curling.
    const board = new T.BoxGeometry(wide, .012, long, 8, 1, 20), bv = board.attributes.position
    for (let k = 0; k < bv.count; k++) {
      const x = bv.getX(k) / wide, z = bv.getZ(k) / long
      bv.setY(k, bv.getY(k) + Math.sin(z * 19 + x * 7) * .012 + Math.sin(z * 7 - x * 11 + i) * .018 - x * x * .09)
      bv.setX(k, bv.getX(k) * (1 + Math.sin(z * 31) * .07 + Math.sin(z * 11) * .06))
    }
    board.computeVertexNormals()
    sheet.add(new T.Mesh(board, aged(['#d8ccaa', '#8f846c', '#8a8a80'][i % 3])))
    const x = i ? (r() - .5) * width * .5 : -width * .02
    const z = i ? -length * (.3 + .65 * (i + r() * .5) / sheets) : -length * .3, y = -drop - (i ? .1 : .22) - r() * .06
    sheet.position.set(x, y, z)
    sheet.rotation.set((r() - .5) * .25 - (i ? 0 : .55), (r() - .5) * .5 - (i ? 0 : .95), (i ? .3 : -.2) + (r() - .5) * .25)
    sheet.updateMatrix()
    g.add(sheet)
    for (const side of [-1, 1]) for (const end of [-1, 1]) {
      const corner = new T.Vector3(side * wide * .42, 0, end * long * .42).applyMatrix4(sheet.matrix)
      wire(g, [corner.toArray(), [corner.x * .96, -drop + .02, barAt(corner.z)]], .0035, '#8a7a5c')
    }
  }
  return g
}

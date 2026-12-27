// A deep caged balcony in dark green iron, the narrow pale grille beside it and the white-green end cage with tan
// boards, after the second balcony of the left tower in public/references/study-5.jpg. Outward is +z, x runs to the
// viewer's right, y = 0 is the storey's floor and z = 0 the wall. What the photo leaves unclear is inferred.
import * as T from 'three'
import { box, random, rod, wire } from '../../../../engine/objects'
import { aged } from '../../../materials/oxidation'
import { windowPane } from '../window-pane'
import { shirtShape } from '../../household/washing/garments'
import { cloth, solid } from '../../household/cloth/print'
import { peelTray } from '../../household/balcony-things'
import { basket } from '../../street/market-stall/stock'
import { foliage, pot } from './plants'

export function greenBalcony() {
  const g = new T.Group(), r = random(5108)
  const green = aged('#2f4a3c'), dark = aged('#26332b'), pale = aged('#8b9d8c'), white = aged('#b9c3b2')
  const west = -1.55, east = .52, mid = (west + east) / 2, wide = east - west, floor = .66, top = 2.56, out = .74

  // The room behind: a doorway standing open on the dark and a casement.
  box(g, [mid + .5, floor + .9, .008], [.74, 1.8, .012], '#0e100e')
  for (const s of [-1, 1]) box(g, [mid + .5 + s * .4, floor + .92, .024], [.06, 1.86, .044], green)
  box(g, [mid + .5, floor + 1.83, .026], [.74, .055, .046], green)
  const pane = windowPane(.74, 1.02, 3)
  pane.position.set(mid - .46, floor + 1.17, .014)
  g.add(pane)
  box(g, [mid - .46, floor + .63, .04], [.86, .05, .08], '#77756a')

  // Slab with its painted fascia, on raking angle irons that run down to the wall.
  box(g, [mid, floor - .05, out / 2 + .003], [wide, .085, out - .006], dark)
  box(g, [mid, floor - .085, out + .014], [wide + .04, .17, .026], green)
  box(g, [mid, floor - .178, out + .018], [wide + .06, .016, .04], dark)
  for (let i = 0; i <= 5; i++) {
    const x = west + .07 + i * (wide - .14) / 5
    rod(g, [x, floor - .5, .075], [x, floor - .12, out - .08], .018, green, 6)
    box(g, [x, floor - .32, .074], [.045, .42, .014], dark)
    box(g, [x, floor - .115, out / 2], [.04, .045, out - .05], green)
  }

  // The bars: posts, four rails, thin uprights on the front and both ends, and a sheet cap.
  const bar = (x: number, z: number, from: number, to: number, thick: number, m: T.Material = green) => rod(g, [x, from, z], [x, to, z], thick, m, 6)
  for (let x = west + .02; x <= east; x += .128) bar(x, out, floor, top, .0085)
  for (let i = 0; i <= 3; i++) box(g, [west + .012 + i * (wide - .024) / 3, (floor + top) / 2, out + .012], [.036, top - floor, .022], green)
  for (const y of [floor + .03, floor + .52, floor + 1.42, top]) {
    box(g, [mid, y, out + .012 + .014], [wide + .02, .03, .008], green)
    for (const x of [west, east]) box(g, [x, y, out / 2], [.022, .028, out - .02], green)
  }
  for (const x of [west, east]) for (let z = .14; z < out - .05; z += .15) bar(x, z, floor, top, .0085)
  box(g, [mid, top + .05, out / 2 + .03], [wide + .1, .016, out + .12], aged('#55655a')).rotation.x = .1

  // Washing from a pole under the cap: the pink flowered garment and the violet strip.
  rod(g, [mid - .1, 2.4, out - .2], [east - .05, 2.4, out - .2], .012, solid('#9a8254', .7), 6)
  const pink = cloth('photo-pink-print', 128, 256, (c, q) => {
    c.fillStyle = '#c8807e'; c.fillRect(0, 0, 128, 256)
    for (let i = 0; i < 170; i++) {
      c.fillStyle = ['#ecd2c4', '#8e3b44', '#d9a08c', '#6f7f5a'][i % 4]
      c.beginPath(); c.arc(q() * 128, q() * 256, 2 + q() * 5, 0, 7); c.fill()
    }
  }, .5)
  pink.side = T.DoubleSide
  const dress = new T.Mesh(shirtShape(), pink)
  dress.position.set(.06, 1.93, out - .2)
  dress.scale.set(.34, .9, 1)
  g.add(dress)
  wire(g, [[-.03, 2.34, out - .2], [.06, 2.45, out - .2], [.15, 2.34, out - .2]], .006, '#4a4a44')
  const violet = new T.MeshStandardMaterial({ color: '#6c3f86', roughness: .95, side: T.DoubleSide })
  const strip = new T.PlaneGeometry(.12, .84, 4, 12), at = strip.attributes.position
  for (let i = 0; i < at.count; i++) at.setZ(i, Math.sin(at.getX(i) * 90 + at.getY(i) * 3) * .014)
  strip.computeVertexNormals()
  const scarf = new T.Mesh(strip, violet)
  scarf.position.set(.3, 1.97, out - .19)
  g.add(scarf)

  // The bushy plant in a tub on a box, and a smaller one by the right end.
  box(g, [-.34, floor + .16, out - .27], [.36, .3, .3], solid('#6c5a3e', .9))
  pot(g, -.34, floor + .31, out - .27, .14, '#6e4a34')
  foliage(g, [-.34, floor + .8, out - .27], [.3, .32, .22], 260, 41, .1)
  pot(g, .36, floor + .002, out - .2, .085)
  foliage(g, [.36, floor + .36, out - .2], [.13, .2, .12], 70, 43, .07)

  // Household things along the floor: enamel pots, jars, bundles, a shelf of them behind.
  const tones = ['#7c5b3c', '#a4392c', '#d8d2c0', '#5d4a38', '#8c8a7e', '#b9ac88', '#46606a']
  box(g, [-1.08, floor + .52, .17], [.82, .025, .24], solid('#5a4630', .9))
  for (const x of [-1.45, -.71]) box(g, [x, floor + .26, .17], [.03, .5, .03], solid('#4a3a28', .9))
  for (const [y, z, from, to] of [[floor, .5, -1.47, -.6], [floor + .533, .17, -1.45, -.7], [floor, .2, -1.45, -.65]] as const) {
    for (let x = from; x < to - .08;) {
      const radius = .045 + r() * .05, high = .08 + r() * .2, tone = solid(tones[Math.floor(r() * tones.length)], .55)
      x += radius + .012
      if (r() < .65) {
        rod(g, [x, y, z], [x, y + high, z], radius, tone, 12)
        rod(g, [x, y + high, z], [x, y + high + .022, z], radius * .7, tone, 12)
        rod(g, [x, y + high + .022, z], [x, y + high + .045, z], .012, dark, 6)
      } else box(g, [x, y + high / 2, z], [radius * 1.9, high, radius * 1.6], tone).rotation.y = (r() - .5) * .4
      x += radius
    }
  }
  // The round cane tray stood up against the bars, and a basket hung beside it.
  const tray = peelTray(8)
  tray.rotation.x = 1.35
  tray.position.set(-.92, floor + .44, out - .12)
  g.add(tray)
  const hamper = basket(.14, .17)
  hamper.position.set(-1.3, floor + .9, out - .2)
  g.add(hamper)
  wire(g, [[-1.43, floor + 1.06, out - .2], [-1.3, floor + 1.4, out - .2], [-1.17, floor + 1.06, out - .2]], .006, dark)

  // The row of small pots with red-brown blooms, on a rail outside the bars at the foot.
  box(g, [-.28, floor - .004, out + .095], [1.5, .014, .13], green)
  for (const x of [-.95, -.28, .39]) rod(g, [x, floor - .13, out + .027], [x, floor - .012, out + .14], .008, green, 5)
  for (let i = 0; i < 11; i++) {
    const x = -.96 + i * .137 + (r() - .5) * .02
    pot(g, x, floor + .004, out + .095, .042 + r() * .008)
    foliage(g, [x, floor + .11 + r() * .03, out + .095], [.055, .04, .045], 14, 300 + i, .04)
    const bloom = solid(i % 3 ? '#8c3426' : '#a4502e', .8)
    for (let k = 0; k < 4; k++) box(g, [x + (r() - .5) * .08, floor + .13 + r() * .045, out + .095 + (r() - .5) * .05], [.022, .016, .022], bloom).rotation.set(r(), r() * 3, r())
  }

  // The narrow grille section standing further out, pale green-grey.
  const nw = .6, ne = .92, far = out + .2
  box(g, [(nw + ne) / 2, floor - .06, far / 2 + .003], [ne - nw, .06, far - .006], dark)
  for (let x = nw; x <= ne + .001; x += (ne - nw) / 3) bar(x, far, floor - .03, top + .12, .01, pale)
  for (const x of [nw, ne]) for (const z of [.3, .62]) bar(x, z, floor - .03, top + .12, .009, pale)
  for (const y of [floor + .02, floor + .55, floor + 1.1, floor + 1.65, top + .12]) {
    box(g, [(nw + ne) / 2, y, far + .014], [ne - nw + .02, .024, .01], pale)
    for (const x of [nw, ne]) box(g, [x, y, far / 2], [.018, .022, far - .02], pale)
  }
  for (const x of [nw + .03, ne - .03]) rod(g, [x, floor - .5, .075], [x, floor - .1, far - .12], .014, green, 6)

  // The end cage, a floor box lower than its neighbour, with tan boards wired inside it.
  const ew = .98, ee = 1.54, eo = .72, foot = .14, back = .27
  box(g, [(ew + ee) / 2, foot - .03, (eo + back) / 2], [ee - ew, .055, eo - back], dark)
  box(g, [(ew + ee) / 2, foot + .17, eo + .002], [ee - ew + .02, .3, .014], aged('#33513f'))
  for (let x = ew + .012; x <= ee; x += .108) bar(x, eo + .02, foot, top, .0085, white)
  for (let z = back + .1; z < eo; z += .12) bar(ew, z, foot, top, .0085, white)
  for (const y of [foot + .33, foot + .9, foot + 1.55, top]) {
    box(g, [(ew + ee) / 2, y, eo + .032], [ee - ew + .02, .028, .008], white)
    box(g, [ew, y, (eo + back) / 2], [.018, .025, eo - back], white)
  }
  for (const y of [foot - .03, top]) box(g, [ew + .04, y, back / 2 + .03], [.035, .035, back - .03], dark)
  for (const [i, x] of [1.12, 1.31, 1.46].entries()) {
    const high = .82 + [0, .14, -.07][i]
    box(g, [x, foot + .02 + high / 2, eo - .1 - i * .013], [.17, high, .016], solid(['#a98a5c', '#b89c70', '#917248'][i], .92)).rotation.z = [.03, -.02, .05][i]
  }
  return g
}

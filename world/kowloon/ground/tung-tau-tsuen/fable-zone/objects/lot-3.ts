import * as T from 'three'
import { zone } from '../plan'
import { Parts, cost, mix, random, type V3 } from './lot-3-kit'
import { cloth, iron, plastic, render, screed, wood } from './lot-3-finishes'
import { aerialLeads, barShape, blob, cells, details, dim, drip, plant, railing, risers, roofTop, soilPipe, wallWithOpenings, washingPole } from './lot-3-fittings'
import { hardwareShop, hungOut, nameBoard } from './lot-3-shop'
import { broom, buckets, FAR, stools } from './lot-3-goods'

// Lot 3: a tenement of the early 1960s, older and lower than its neighbours, ten storeys of open verandahs over a
// hardware shop. The verandahs stand 0.76 m out between the party wall fins, each with an iron railing its
// household painted and filled with plants in tins. Nothing here is copied from a record of this lot: the type is
// the open-balconied block seen at the left of public/references/study-5.jpg, and every detail is invented.
const W = zone.lotWidth, G = 3.2, S = zone.storey, FLOORS = 10, H = G + FLOORS * S, OUT = .76
const BASE = '#c9c0aa'
// Each household limewashed its own back wall.
const wallTints = ['#b9c4a8', '#cdbf9c', '#a9b7ba', '#c9ab98', '#bdb9a4', '#9fb39c', '#c8c0a0']
const railTints = ['#3f5a46', '#6a3a26', '#4a5a66', '#7a7a70', '#2f4a3a', '#8a5a34']

export function build(): T.Object3D {
  const p = new Parts(), bars: T.Matrix4[] = [], barTints: string[] = []
  hardwareShop(p, BASE)
  hungOut(p, G - .17)
  structure(p)
  for (let k = 0; k < FLOORS; k++) verandah(p, k, bars, barTints)
  nameBoard(p, G + .42, -OUT - .05)
  p.span(screed(), [.14, H, .16], [2.96, H + .012, 7.84], { tint: '#8f8b80' })
  roofTop(p, H, 31, BASE)
  // The soil pipe comes down the front of the fin, then swan-necks back under the corbel to run down the shop pier.
  soilPipe(p, .085, -OUT - .075, G - .22, H - .3, '#57534a')
  p.tube(iron(), [[.085, G - .2, -OUT - .075], [.085, G - .62, -OUT - .06], [.085, G - .82, -OUT + .08], [.085, G - 1.12, -.2], [.085, G - 1.3, -.075], [.085, G - 1.5, -.075]], .052, { tint: '#4c4840', sides: 10, steps: 18 })
  soilPipe(p, .085, -.075, 0, G - 1.45, '#57534a')
  risers(p, 2.98, -OUT + .025, G - .1, H - .5, 4, 33)
  aerialLeads(p, { z: -OUT - .035, top: H + .7, ground: G, storey: S, floors: FLOORS, seed: 907 })
  // One sagging bundle of mains cable strung across under the first slab.
  const sag: V3[] = []
  for (let i = 0; i <= 6; i++) sag.push([.17 + i * (W - .34) / 6, G - .22 - Math.sin(i / 6 * Math.PI) * .09, -OUT + .12])
  for (const d of [0, .014, -.012]) p.tube(iron(), sag.map(([x, y, zz]) => [x, y + d, zz + d] as V3), .006, { tint: '#1e1c1a', sides: 3 })
  p.repeat(iron(), barShape(), bars, barTints)
  const lot = p.build('lot-3')
  lot.userData.cost = cost(lot)
  return lot
}

// The body behind the front wall, the fins, the slab of each floor and the cornice.
function structure(p: Parts) {
  const wall = render()
  p.span(wall, [0, G - .16, .18], [W, H, 8], { tint: [dim(BASE, .8), BASE] })
  for (let k = 0; k <= FLOORS; k++) {
    const y = G + k * S, top = k === FLOORS
    // The slab: its soffit is in shade, its edge band has caught fifty years of drips.
    p.span(wall, [.004, y - .16, -OUT + .03], [W - .004, y, .18], { tint: dim(BASE, .5) })
    p.span(wall, [.002, y - .18, -OUT - .02], [W - .002, y + (top ? .06 : .012), -OUT + .03], { tint: dim(BASE, .82) })
    drip(p, .002, W - .002, y + .012, -OUT - .024, .19, k * 3 + 2)
    if (top) continue
    for (const [a, b, s] of [[.004, .16, 1], [W - .16, W - .004, 2]]) {
      p.span(wall, [a, y, -OUT + .04], [b, y + S - .16, .18], { tint: [dim(BASE, .9), dim(BASE, .66)] })
      drip(p, a, b, y + S - .16, -OUT + .036, 1.2 + (k * s % 3) * .4, k + s * 3)
    }
  }
  // Under the first slab two stepped corbels carry the verandahs off the shop piers.
  for (const x of [.1, W - .1]) {
    p.box(wall, [x, G - .3, -.3], [.192, .28, .6], { tint: dim(BASE, .7) })
    p.box(wall, [x, G - .56, -.14], [.192, .26, .28], { tint: dim(BASE, .7) })
  }
  // The cornice: three oversailing courses and a moulded parapet face, the mark of the older block.
  p.span(wall, [0, H + .06, -OUT - .06], [W, H + .14, .2], { tint: dim(BASE, .9) })
  p.span(wall, [.004, H + .14, -OUT - .02], [W - .004, H + .62, -OUT + .14], { tint: [BASE, dim(BASE, .85)] })
  p.span(wall, [0, H + .62, -OUT - .07], [W, H + .7, -OUT + .18], { tint: dim(BASE, .85) })
  for (let i = 0; i < 5; i++) p.span(wall, [.3 + i * .55, H + .22, -OUT - .035], [.6 + i * .55, H + .54, -OUT - .018], { tint: dim(BASE, .78) })
  drip(p, .004, W - .004, H + .62, -OUT - .024, .5, 0)
  p.span(screed(), [.004, H + .012, -OUT + .14], [W - .004, H + .02, .16], { tint: '#77736a' })
}

// One household's verandah: back wall, railing, and what the family keeps out there.
function verandah(p: Parts, k: number, bars: T.Matrix4[], barTints: string[]) {
  const r = random(500 + k * 37), y = G + k * S, x0 = .16, x1 = W - .16, zr = -OUT + .06
  const tint = mix(wallTints[(k * 3 + 1) % wallTints.length], '#6a6458', r() * .3), rail = railTints[(k * 5 + 2) % railTints.length]
  const at = wallWithOpenings(p, x0, x1, y, S - .16, 0, 600 + k * 13, dim(tint, .8), r() < .5 ? dim(mix(tint, '#4a6a58', .5), .7) : undefined)
  p.span(screed(), [x0, y, zr - .03], [x1, y + .008, 0], { tint: dim('#a09888', .7) })
  // Painted shade, since the lot casts none: soot under the slab above, and dirt where wall meets floor.
  drip(p, x0, x1, y + S - .16, -.006, .85, 7, '#8a8478')
  blob(p, W / 2, y + .008, -.1, x1 - x0 + .5, .5, 2)
  // The first floor's rail is hidden behind the shop's board, so it gets a plain one.
  const style = k === 0 ? 2 : (k * 2 + 1) % 3, before = bars.length
  railing(p, bars, x0, x1, y, zr, style, rail)
  // Two households closed the gap above the rail with a light grille.
  if (k === 3 || k === 7) {
    for (let i = 0; i <= 12; i++) bars.push(new T.Matrix4().makeTranslation(x0 + .02 + (x1 - x0 - .04) * i / 12, y + .96, zr).multiply(new T.Matrix4().makeScale(1, S - 1.12, 1)))
    for (const h of [1.5, 2.1]) p.span(iron(), [x0, y + h, zr - .008], [x1, y + h + .016, zr + .008], { tint: rail })
  }
  for (let i = before; i < bars.length; i++) barTints.push(rail)
  // Plants in tins: on the floor behind the bars, and on a plank shelf hung outside the rail.
  const side = at.left ? 1 : -1
  for (let i = 0; i < 2 + Math.floor(r() * 3); i++) plant(p, [W / 2 + side * (.3 + i * .36) + (r() - .5) * .1, y + .008, zr + .14 + r() * .08], .3 + r() * .35, k * 91 + i)
  if (k > 0 && r() < .75) {
    const a = .35 + r() * .7, b = a + .8 + r() * .9, sy = y + .5 + r() * .25
    p.span(wood(), [a, sy, zr - .27], [b, sy + .022, zr - .03], { tint: '#6a5a44' })
    for (const x of [a + .08, b - .08]) { p.rod(iron(), [x, sy, zr - .25], [x, sy - .22, zr], .007, { tint: '#4a3020', sides: 4 }); p.rod(iron(), [x, sy, zr - .25], [x, sy, zr], .007, { tint: '#4a3020', sides: 4 }) }
    for (let x = a + .14; x < b - .1; x += .24 + r() * .1) plant(p, [x, sy + .022, zr - .15], .28 + r() * .4, k * 57 + Math.floor(x * 10))
    drip(p, a, b, sy, zr - .272, .001, 0)
  }
  if (r() < .5) plant(p, [x0 + .2, y + .96, zr + .1], .3, k * 13 + 5)
  // Washing: a pole on outriggers in front of the rail, or a line under the ceiling inside.
  const pick = r()
  if (k > 0 && pick < .55) {
    const py = y + 1.75 + r() * .4, pz = -1.12 + r() * .06
    for (const x of [x0 + .1, x1 - .1]) p.rod(iron(), [x, py - .02, zr], [x, py - .02, pz - .04], .008, { tint: '#4a3020', sides: 4 })
    washingPole(p, [x0 - .05, py, pz], [x1 + .05, py + (r() - .5) * .08, pz], 700 + k, 5)
  } else if (pick < .9) washingPole(p, [x0, y + 2.25, -.38], [x1, y + 2.22, -.42], 720 + k, 5)
  // Household things: a stool, a bucket, a broom against the wall, a bird cage, a rolled blind, a shrine.
  const far = at.window
  if (r() < .6) stools(p, [far + .2, y + .008, -.2], ['#b8322a', '#3f6a9a', '#d8d4c8'][k % 3], 1 + k % 2)
  if (r() < .6) buckets(p, [far - .25, y + .008, -.18], ['#3f6a9a', '#b8322a', '#4a8a6a'][k % 3], 1, 1, FAR + 1)
  if (r() < .5) broom(p, [at.door + side * .55, y - .25, -.06], [-.12, 0, 0], k % 3, 800 + k)
  if (r() < .45) birdCage(p, [far + (r() - .5) * .5, y + S - .16, -.4])
  if (r() < .4) {
    // A bamboo blind rolled up under the slab edge, its cords hanging.
    p.add(wood(), new T.CylinderGeometry(.055, .055, x1 - x0 - .3, 10).rotateZ(Math.PI / 2).translate(W / 2, y + S - .26, zr + .02), { tint: ['#8a7a50', '#b0a070'] })
    for (const x of [x0 + .5, x1 - .5]) p.rod(cloth(), [x, y + S - .2, zr - .04], [x, y + S - 1.0 - r() * .3, zr - .04], .003, { tint: '#d8d0b8', sides: 4 })
  }
  if (r() < .5) p.card(details(), [at.door - side * .62, y + 1.5, -.004], .3, .24, cells.meter, { tint: '#b0aca0' })
  if (r() < .5) { p.box(wood(), [at.door - side * .6, y + 1.95, -.06], [.24, .22, .12], { tint: '#8a1f18' }); p.card(details(), [at.door - side * .6, y + 1.95, -.122], .1, .2, cells.charm) }
}

// A bamboo bird cage hung from the ceiling by a hook.
function birdCage(p: Parts, at: V3) {
  const tint = '#b89a5e'
  p.place(at, 0, () => {
    p.rod(iron(), [0, 0, 0], [0, -.22, 0], .003, { tint: '#3a3026', sides: 4 })
    for (const y of [-.24, -.4, -.56]) p.add(wood(), new T.TorusGeometry(.13, .005, 3, 10).rotateX(Math.PI / 2).translate(0, y, 0), { tint })
    for (let i = 0; i < 10; i++) { const a = i / 10 * 6.283, x = Math.cos(a) * .13, z = Math.sin(a) * .13; p.tube(wood(), [[x, -.56, z], [x, -.34, z], [x * .6, -.25, z * .6], [0, -.22, 0]], .0025, { tint, sides: 3, steps: 4 }) }
    p.add(plastic(), new T.CylinderGeometry(.13, .13, .012, 14).translate(0, -.565, 0), { tint: '#7a6a48' })
  })
}

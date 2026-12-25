import * as T from 'three'
import { zone } from '../plan'
import { blend, rng, type P3 } from './lot-1-kit'
import { aerial, cage, cooler, leanSheet, plant, stack, washing, type Set } from './lot-1-fittings'
import { GROUND } from './lot-1-upper'

// Lot 2 above the shop: every balcony has been closed in with a rendered apron and a band of small-paned steel
// windows, as on the pale blocks in the middle of Greg Girard's 1987 photograph (public/references/study-5.jpg),
// and the drains and water pipes run down the outside. Which floor had which window open, cooler or colour is not
// recorded: the mix below is invented, drawn from a seed.
const W = zone.lotWidth, S = zone.storey
const X0 = .1, X1 = 3.0, OUT = -.7, COLS = 12, ROWS = 4
const paints = ['#d3cfc0', '#bfc9b4', '#c9c0a8', '#b3bcc0', '#d0c4b4', '#aba797', '#c5cdbf']
const framePaints = ['#5f7f6a', '#c9c3ae', '#6a4a38', '#52687e', '#8b8a82', '#3f4f46']
// What a leaf shows: the dark room, a curtain, or a curtain with the lamp on.
const panes = ['pane', 'paneCurtain', 'pane', 'paneGlow']
// Where the two drains run down the front: the soil stack and, on a window post, the rainwater pipe.
const SOIL = .58, RAIN = 1.067

// One leaf of two panes, hinged on its west edge and pushed open toward the street.
function openLeaf(s: Set, x: number, y0: number, y1: number, z: number, wide: number, swing: number, paint: string, pane: string) {
  const place = new T.Matrix4().makeTranslation(x, 0, z).multiply(new T.Matrix4().makeRotationY(swing))
  const bar = (bx: number, by: number, bw: number, bh: number) => s.iron.add(new T.BoxGeometry(bw, bh, .02).translate(bx, by, 0).applyMatrix4(place), paint)
  bar(wide / 2, y0 + .011, wide, .022); bar(wide / 2, y1 - .011, wide, .022); bar(wide / 2, (y0 + y1) / 2, wide, .016)
  bar(.011, (y0 + y1) / 2, .022, y1 - y0); bar(wide - .011, (y0 + y1) / 2, .022, y1 - y0)
  for (const side of [0, Math.PI]) s.sheet.add(new T.PlaneGeometry(wide - .03, y1 - y0 - .03).rotateY(Math.PI + side).translate(wide / 2, (y0 + y1) / 2, side ? .004 : -.004).applyMatrix4(place), '#ffffff', { rect: s.rect(pane) })
  // The stay that holds it open.
  s.iron.rod([x + .02, y0 + .03, z], [x + Math.cos(swing) * wide * .6, y0 + .03, z - Math.sin(swing) * wide * .6], .004, '#3c3a36', 4)
}

function floor(s: Set, level: number, y0: number, r: () => number) {
  const paint = paints[Math.floor(r() * paints.length)], apron = blend(paint, '#8d8778', .05 + r() * .3), frame = framePaints[Math.floor(r() * framePaints.length)]
  const y1 = y0 + S, sill = y0 + .94, head = y1 - .3, zg = OUT + .05, cw = (X1 - X0) / COLS, rh = (head - sill) / ROWS
  // The wall behind, the slab, the apron with its coping, the lintel band and the two cheeks.
  s.render.span(0, W, y0, y1, 0, .2, blend(apron, '#6f6a5e', .3), { drip: r() })
  s.render.span(X0 - .03, X1 + .03, y0 - .11, y0, OUT - .02, 0, blend(apron, '#6a655c', .5), { drip: r() })
  s.render.span(X0, X1, y0, y0 + .9, OUT, OUT + .1, apron, { drip: r() })
  s.render.span(X0 - .02, X1 + .02, y0 + .9, sill, OUT - .03, OUT + .12, blend(apron, '#77726a', .4), { drip: r() })
  s.render.span(X0, X1, head, y1 - .11, OUT, OUT + .1, apron, { drip: r() })
  for (const x of [X0, X1 - .1]) s.render.span(x, x + .1, y0, y1 - .11, OUT + .1, 0, apron, { drip: r() })

  // Glazing: three leaves of four panes across, four rows high; the posts between leaves are heavier.
  const kinds = [0, 1, 2].map(() => panes[Math.floor(r() * panes.length)])
  const open = new Set<number>()
  for (let m = 0; m < 3; m++) if (r() < .45) open.add(m * 4 + Math.floor(r() * 4))
  for (let c = 0; c <= COLS; c++) {
    const post = c % 4 === 0, x = X0 + c * cw
    s.iron.box(Math.min(Math.max(x, X0 + .025), X1 - .025), (sill + head) / 2, zg, post ? .05 : .022, head - sill, post ? .04 : .022, frame)
  }
  s.sheet.face((X0 + X1) / 2, (sill + head) / 2, zg + .2, X1 - X0 - .2, head - sill, s.rect('pane'), 0, '#3a3a3a')
  for (let c = 0; c < COLS; c++) for (let row = 0; row < ROWS; row++) {
    const x = X0 + (c + .5) * cw, y = sill + (row + .5) * rh, swung = open.has(c) && (row === 1 || row === 2)
    if (!swung || row === 1) s.iron.box(x, sill + row * rh + (row ? 0 : .011), zg - .002, cw, .022, .02, frame)
    if (swung) continue
    // The panes of one leaf show one room between them: each takes its own part of the leaf's picture, so a
    // curtain or a shelf runs on from pane to pane. A few have been papered or boarded, or left bare.
    const odd = r(), kind = odd < .09 ? 'panePaper' : kinds[Math.floor(c / 4)], [u0, v0, u1, v1] = s.rect(kind)
    const part: [number, number, number, number] = odd < .09 ? [u0, v0, u1, v1] : [u0 + (u1 - u0) * (3 - c % 4) / 4, v0 + (v1 - v0) * row / ROWS, u0 + (u1 - u0) * (4 - c % 4) / 4, v0 + (v1 - v0) * (row + 1) / ROWS]
    if (odd > .97) s.plain.box(x, y, zg + .008, cw - .02, rh - .02, .006, '#8b7b5e')
    else s.sheet.face(x, y, zg + .008, cw - .02, rh - .02, part, 0, blend('#ffffff', '#b8b4a8', r() * .45))
  }
  s.iron.box((X0 + X1) / 2, head - .011, zg - .002, X1 - X0, .022, .02, frame)
  for (const c of open) openLeaf(s, X0 + c * cw + .012, sill + rh, sill + rh * 3, zg - .012, cw - .024, .7 + r() * .7, frame, kinds[Math.floor(c / 4)])

  // What each household hung on the front. The drains and water pipes keep to the west third (x under 1.1), so
  // racks and washing keep east of them. The first floor stays bare: the rainwater pipe crosses its apron.
  const fit = level ? r() : 1, top = sill + rh * 3
  if (fit < .3) {
    // A rack of flat iron built out under the windows, roofed with a sheet: plants and washing.
    cage(s, 1.25, X1 - .08, y0 + .5, y0 + 2.15, -1.08, OUT - .03, frame, .105, true)
    leanSheet(s, 1.2, X1 - .03, OUT - .03, y0 + 2.36, -1.14, y0 + 2.18, '#dbd8cd')
    washing(s, [1.35, y0 + 2.04, -.92], [X1 - .18, y0 + 2.06, -.92], r, .9)
    for (let i = 0; i < 3; i++) if (r() < .7) plant(s, 1.45 + i * .5 + r() * .15, y0 + .51, -.94, .22 + r() * .2, r)
  } else if (fit < .85) {
    // Two brackets and a pole or two for the washing.
    const far = -1.02 - r() * .12
    for (const x of [1.3, X1 - .12]) { s.iron.rod([x, top, OUT], [x, top, far], .011, frame, 5); s.iron.rod([x, top - .3, OUT], [x, top, far + .1], .008, frame, 5) }
    washing(s, [1.2, top + .02, far + .04], [X1 - .04, top + .03, far + .04], r, .9)
    if (r() < .5) washing(s, [1.24, top + .02, far + .2], [X1 - .08, top + .03, far + .2], r, .7)
  }
  if (fit >= .3 && r() < .35) cooler(s, X0 + cw * (6 + Math.floor(r() * 4)), sill + .02, zg + .1, blend('#b9b3a0', '#8a7a62', r() * .6))
  if (fit >= .3 && r() < .4) for (let i = 0; i < 2; i++) plant(s, 1.3 + r() * 1.5, sill - .005, OUT - .0, .16 + r() * .14, r)
  // The waste from this floor: out through the apron and down into the stack, on whichever side the sink stood.
  const side = r() < .5 ? -1 : 1
  if (r() < .8) run(s, [[SOIL + side * .3, y0 + .36, OUT + .02], [SOIL + side * .3, y0 + .36, OUT - .09], [SOIL + side * .03, y0 + .08, OUT - .09]], .034, '#5a564c')
  if (r() < .5) run(s, [[RAIN + .26, y0 + .24, OUT + .02], [RAIN + .26, y0 + .24, OUT - .075], [RAIN + .02, y0 + .04, OUT - .075]], .022, '#6f6c62')
}

// A run of pipe through several points, with an elbow ball at each turn.
function run(s: Set, pts: P3[], radius: number, tint: string) {
  for (let i = 1; i < pts.length; i++) {
    s.iron.rod(pts[i - 1], pts[i], radius, tint, 8)
    if (i < pts.length - 1) s.iron.add(new T.SphereGeometry(radius * 1.25, 8, 6).translate(...pts[i]), tint)
  }
}

// Everything above the shop: the floors, the block behind them, the pipes down the front and the roof edge.
export function upperFloors(s: Set, storeys: number) {
  const r = rng(2012), H = GROUND + storeys * S
  for (let i = 0; i < storeys; i++) floor(s, i, GROUND + i * S, r)
  s.render.span(0, W, GROUND, H, .2, 8, '#9d998d', { drip: .61 })

  // The soil stack and the rainwater pipe run down the front of the aprons. On the first floor each turns along
  // the apron to its own pier, drops past the slab and goes back to the wall, so the shop mouth stays clear.
  const zs = OUT - .09, zr = OUT - .073, y = GROUND + .3
  stack(s, SOIL, OUT - .005, y, H + .6, .055, '#514d44')
  run(s, [[SOIL, y, zs], [.09, y - .08, zs], [.09, GROUND - .2, zs], [.09, GROUND - .2, -.13], [.09, .1, -.13]], .055, '#514d44')
  stack(s, RAIN, OUT - .005, y + .25, H + .2, .038, '#6f6c62')
  run(s, [[RAIN, y + .25, zr], [W - .08, y + .15, zr], [W - .08, GROUND - .24, zr], [W - .08, GROUND - .24, -.11], [W - .08, .08, -.11]], .038, '#6f6c62')
  for (const x of [1.5, 2.2, 2.75]) s.iron.box(x, y + .25 - (x - RAIN) * .05, OUT - .02, .03, .1, .05, '#4a3a2c')
  for (const [x, py] of [[.09, 1.4], [.09, 2.5], [W - .08, 1.2], [W - .08, 2.4]]) s.iron.box(x, py, -.09, .16, .03, .1, '#4a3a2c')
  // Small water pipes from the tanks on the roof, each laid by a different household and turning in at its floor.
  for (let i = 0; i < 6; i++) {
    const x = .17 + i * .045, low = GROUND + (1 + i * 1.9) * S + .5 + (i % 2) * .3, tint = ['#7d7a70', '#6a5a48', '#8a8880', '#77604a', '#6f7478', '#8a7a62'][i]
    run(s, [[x, H + .4, .1], [x, H + .4, OUT - .03], [x, low, OUT - .03], [x - .06 - i * .01, low, OUT - .03], [x - .06 - i * .01, low, OUT + .05]], .011, tint)
    for (let py = low + .5; py < H; py += 1.36) s.iron.box(x, py, OUT - .02, .035, .014, .03, '#4a3a2c')
  }

  // Roof edge: a parapet with a coping, a sheet shack behind it, aerials, a pole of washing.
  s.render.span(0, W, H, H + .95, 0, .14, '#a7a295', { drip: .43 })
  s.render.span(.003, W - .003, H + .95, H + 1.0, -.04, .18, '#8f8a7e', { drip: .2 })
  s.sheet.span(.9, 2.95, H, H + 2.2, 1.3, 3.8, '#c4bfb2', { rect: s.rect('sheet') })
  leanSheet(s, .8, 3.05, 3.9, H + 2.45, 1.15, H + 2.18, '#b9b4a6')
  for (const x of [.25, 2.9]) s.iron.rod([x, H, .5], [x, H + 2.3, .5], .014, '#8b8a84', 6)
  washing(s, [.25, H + 2.2, .5], [2.9, H + 2.22, .5], r, .9)
  for (const [x, z, h, turnTo] of [[.5, 1.4, 4.4, .9], [1.9, .8, 3.1, -.2], [2.8, 4.2, 3.9, 1.7], [.4, 4.4, 2.8, .4]]) aerial(s, x, H, z, h, turnTo)
}

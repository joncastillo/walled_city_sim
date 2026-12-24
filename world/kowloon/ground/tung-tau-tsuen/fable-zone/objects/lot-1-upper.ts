import * as T from 'three'
import { zone } from '../plan'
import { blend, rng } from './lot-1-kit'
import { aerial, casement, cooler, garment, pierced, plant, stack, washing, type Set } from './lot-1-fittings'

// Lot 1 above the shop: on each floor a balcony behind a cage of flat iron on the left and a steel window on
// the right, as on the left of Greg Girard's 1987 photograph of this front (public/references/study-5.jpg).
// Which floor had which cage, cooler or colour is not recorded: the mix below is invented, drawn from a seed.
const W = zone.lotWidth, S = zone.storey
export const GROUND = 3.2
// The balcony bay and its reach over the pavement.
const B0 = .09, B1 = 2.05, OUT = -.72
// Paint put on floor by floor over the years, and the colours cage iron was given.
const paints = ['#cbc4ae', '#b4c2ac', '#c9b5a6', '#aab5bb', '#c2b796', '#a9a698', '#d1ccbd', '#9fb0a0']
const ironPaints = ['#6d8f78', '#8a4b36', '#a5a398', '#3e4c44', '#c7c0aa', '#55708a', '#70685a']

// Flat iron bars round a balcony: uprights on the face and both sides, flat rails riveted across them.
function cage(s: Set, x0: number, x1: number, y0: number, y1: number, zf: number, zb: number, paint: string, pitch = .105, floor = false) {
  const n = Math.round((x1 - x0) / pitch), m = Math.round((zb - zf) / pitch)
  for (let i = 0; i <= n; i++) s.iron.box(x0 + (x1 - x0) * i / n, (y0 + y1) / 2, zf, .026, y1 - y0, .005, paint)
  for (const x of [x0, x1]) for (let i = 1; i <= m; i++) s.iron.box(x, (y0 + y1) / 2, zf + (zb - zf) * i / m, .005, y1 - y0, .026, paint)
  const rails = Math.max(2, Math.round((y1 - y0) / .48))
  for (let i = 0; i <= rails; i++) {
    const y = y0 + .02 + (y1 - y0 - .04) * i / rails
    s.iron.box((x0 + x1) / 2, y, zf - .006, x1 - x0 + .03, .032, .006, paint)
    for (const x of [x0, x1]) s.iron.box(x + (x === x0 ? -.006 : .006), y, (zf + zb) / 2, .006, .032, zb - zf, paint)
  }
  if (floor) for (let i = 0; i <= m; i++) s.iron.box((x0 + x1) / 2, y0, zf + (zb - zf) * i / m, x1 - x0, .006, .03, paint)
}

// A sloping sheet of corrugated iron: x0 to x1, from the wall line (zb, yb) down to its outer edge (zf, yf).
function leanSheet(s: Set, x0: number, x1: number, zb: number, yb: number, zf: number, yf: number, tint = '#ffffff') {
  const long = Math.hypot(zb - zf, yb - yf)
  const geo = new T.BoxGeometry(x1 - x0, .012, long).rotateX(-Math.atan2(yb - yf, zb - zf)).translate((x0 + x1) / 2, (yb + yf) / 2, (zb + zf) / 2)
  s.sheet.add(geo, tint, { rect: s.rect('sheet') })
}

function floor(s: Set, level: number, y0: number, r: () => number, last: boolean) {
  const paint = paints[Math.floor(r() * paints.length)], wall = blend(paint, '#8d8778', .08 + r() * .3), iron = ironPaints[Math.floor(r() * ironPaints.length)]
  const y1 = y0 + S, soffit = y1 - .1, pick = [0, 1, 0, 2, 1, 3, 0, 1][Math.floor(r() * 8)]
  // The three floors beside the doctor's board keep flush cages, so the board is seen along the road.
  const style = level < 3 ? level % 2 * 2 : pick
  // The wall itself, 20 cm thick, with the balcony window and the bay window cut through it.
  const bayWin = [2.27, 2.9, y0 + .95, y0 + 2.15], backWin = [1.28, 1.86, y0 + 1.02, y0 + 2.0]
  // The wall behind the balcony is painted darker: it stands in the shade of the slab above.
  const shade = blend(wall, '#3f3b34', .42)
  pierced(s.render, 0, B1 + .13, y0, y1, 0, .2, [backWin], shade, { drip: r() })
  pierced(s.render, B1 + .13, W, y0, y1, 0, .2, [bayWin], wall, { drip: r() })
  s.render.span(B0, B1, y1 - .125, y1 - .11, OUT + .01, -.01, blend(wall, '#3f3b34', .55), { drip: r() })
  // Party piers stand a little proud and carry the pipes; the slab edge shows as a band across the front.
  s.render.span(0, B0, y0, y1, -.05, 0, wall, { drip: r() })
  s.render.span(W - .13, W, y0, y1, -.05, 0, wall, { drip: r() })
  s.render.span(B1, B1 + .13, y0, y1, -.035, 0, wall, { drip: r() })
  s.render.span(.003, W - .003, y0 - .13, y0, -.06, 0, blend(wall, '#6f6a5e', .4), { drip: r() })

  // Balcony: slab, a rendered parapet with a coping, a door and a window in the back wall.
  s.render.span(B0, B1, y0 - .11, y0, OUT, -.06, blend(wall, '#77726a', .5), { drip: r() })
  const railed = r() < .25
  if (railed) {
    // An older front: iron balusters with sheet tied behind them instead of a parapet.
    for (let x = B0 + .04; x < B1; x += .12) s.iron.box(x, y0 + .46, OUT + .02, .014, .92, .014, iron)
    s.sheet.face((B0 + B1) / 2, y0 + .45, OUT + .034, B1 - B0 - .04, .86, s.rect('sheet'), 0, blend(iron, '#c8c8c0', .5))
    s.iron.box((B0 + B1) / 2, y0 + .93, OUT + .02, B1 - B0, .03, .04, iron)
  } else {
    s.render.span(B0, B1, y0, y0 + .9, OUT, OUT + .09, paint, { drip: r() })
    s.render.span(B0 - .02, B1 + .02, y0 + .9, y0 + .94, OUT - .025, OUT + .11, blend(paint, '#77726a', .35), { drip: r() })
  }
  for (const x of [B0, B1 - .08]) s.render.span(x, x + .08, y0, y0 + .9, OUT + .09, 0, paint, { drip: r() })
  s.sheet.face(.72, y0 + .99, -.022, .74, 1.98, s.rect('door'), 0, ['#6f8a74', '#7c6248', '#8a9aa6', '#a0452f'][level % 4])
  s.plain.span(.33, 1.11, y0, y0 + 2.02, -.02, 0, '#5a5347')
  casement(s, backWin[0], backWin[1], backWin[2], backWin[3], 0, r() < .5 ? 'paneCurtain' : 'pane', iron, 2)

  const top = y0 + .94
  if (style === 0 || style === 2) {
    cage(s, B0 + .02, B1 - .02, top, soffit, OUT + .03, -.02, iron)
    if (style === 2) s.sheet.face((B0 + B1) / 2, top + .42, OUT + .045, B1 - B0 - .1, .84, s.rect('sheet'), 0, '#d8d6cc')
    washing(s, [B0 + .1, soffit - .32, OUT + .3], [B1 - .1, soffit - .3, OUT + .3], r, .7)
    if (r() < .6) washing(s, [B0 + .15, soffit - .2, OUT - .1], [B1 - .2, soffit - .22, OUT - .1], r, .85)
  } else if (style === 1) {
    // A cage built out past the parapet on angle iron, roofed with a sheet: more room for washing and plants.
    const zf = -1.14, low = y0 + .55
    cage(s, B0 + .05, B1 - .05, low, y0 + 2.2, zf, OUT, iron, .105, true)
    for (const x of [B0 + .1, B1 - .1]) s.iron.rod([x, low, zf + .02], [x, y0 - .05, OUT], .012, iron, 5)
    leanSheet(s, B0, B1, OUT + .06, y0 + 2.42, zf - .05, y0 + 2.22, '#e0ddd2')
    washing(s, [B0 + .12, y0 + 2.08, zf + .2], [B1 - .12, y0 + 2.1, zf + .2], r, .9)
    for (let i = 0; i < 3; i++) if (r() < .7) plant(s, B0 + .3 + i * .6 + r() * .2, low + .01, zf + .14, .2 + r() * .2, r)
    cage(s, B0 + .02, B1 - .02, y0 + 2.2, soffit, OUT + .03, -.02, iron)
  } else {
    // Left open: poles laid out from the parapet to a bar on two brackets.
    for (const x of [B0 + .1, B1 - .1]) s.iron.rod([x, top, OUT], [x, top + .1, OUT - .44], .012, iron, 5)
    s.iron.rod([B0, top + .1, OUT - .43], [B1, top + .1, OUT - .43], .012, iron, 5)
    washing(s, [B0 + .05, top + .13, OUT - .3], [B1 - .05, top + .14, OUT - .3], r, .9)
    washing(s, [B0 + .2, soffit - .25, OUT + .25], [B1 - .2, soffit - .25, OUT + .25], r, .6)
    for (let i = 0; i < 2; i++) plant(s, B0 + .3 + r() * 1.3, top, OUT + .05, .22 + r() * .2, r)
  }

  // The bay window: a cooler in some, a small guard of flat iron on others, a hood or sheet over a few.
  casement(s, bayWin[0], bayWin[1], bayWin[2], bayWin[3], 0, ['pane', 'paneCurtain', 'panePaper', 'paneGlow'][Math.floor(r() * 4)], blend(iron, '#8d8a80', .4))
  const fit = r()
  if (fit < .27) {
    cooler(s, 2.62, bayWin[2] + .02, 0, blend('#b9b3a0', '#8a7a62', r() * .6))
    // Board fills the rest of the leaf beside the case.
    s.plain.span(2.3, 2.34, bayWin[2] + .02, bayWin[2] + .4, .06, .08, '#8b7b5e')
  } else if (fit < .78) {
    cage(s, 2.25, 2.93, bayWin[2] - .1, bayWin[3] + .05, -.24, -.01, iron, .1, true)
    if (r() < .6) plant(s, 2.4 + r() * .35, bayWin[2] - .09, -.13, .18 + r() * .14, r)
    if (r() < .5) { garment(s, 'towel', 2.5, bayWin[3] - .1, -.25, '#d7cf9c', r); garment(s, 'shorts', 2.78, bayWin[3] - .1, -.255, '#3d4a66', r) }
  }
  if (r() < .45) leanSheet(s, 2.2, 2.97, 0, bayWin[3] + .3, -.42, bayWin[3] + .14, '#cfcabb')
  else s.render.span(2.22, 2.95, bayWin[3] + .08, bayWin[3] + .14, -.2, 0, wall, { drip: r() })
  if (last) leanSheet(s, B0 - .04, B1 + .04, 0, y1 + .3, OUT - .2, y1 - .02, '#bdb8aa')
}

// Everything above the shop: the floors, the block behind them, the pipes down the front and the roof edge.
export function upperFloors(s: Set, storeys: number) {
  const r = rng(1989), H = GROUND + storeys * S
  for (let i = 0; i < storeys; i++) floor(s, i, GROUND + i * S, r, i === storeys - 1)
  // The block behind the front wall. Its sides are blind party walls of bare cement.
  s.render.span(0, W, GROUND, H, .2, 8, '#99958a', { drip: .37 })

  // A soil stack down the east pier and three small water pipes down the middle pier, added by different hands.
  stack(s, W - .065, -.05, .12, H + .5)
  for (const [x, from, to, tint] of [[B1 + .03, 2.4, H - 3, '#7d7a70'], [B1 + .065, 2.1, H - .4, '#6a5a48'], [B1 + .1, 6, H - 8.6, '#8a8880']] as [number, number, number, string][]) {
    s.iron.rod([x, from, -.05], [x, to, -.05], .011, tint, 5)
    for (let y = from + .6; y < to; y += 1.36) s.iron.box(x, y, -.045, .04, .014, .02, '#4a3a2c')
    // Each turns into a flat through the wall at its top.
    s.iron.rod([x, to, -.05], [x + .12, to, -.05], .011, tint, 5)
  }

  // Cables slung across the front from the stack to a window or a cage, each with its own sag.
  for (let i = 0; i < 7; i++) {
    const y = GROUND + 1.2 + r() * (H - GROUND - 4), a: [number, number, number] = [W - .1, y, -.12], b: [number, number, number] = [B0 + r() * 1.2, y + (r() - .3) * 2.4, OUT - .02]
    let from = a
    for (let k = 1; k <= 8; k++) {
      const t = k / 8, to: [number, number, number] = [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t - Math.sin(t * Math.PI) * (.25 + (i % 3) * .12), a[2] + (b[2] - a[2]) * t - Math.sin(t * Math.PI) * .04]
      s.iron.rod(from, to, .006, '#26241f', 4)
      from = to
    }
  }

  // Roof edge: a parapet with a coping, a tin shed and tank behind it, and aerials.
  s.render.span(0, W, H, H + .95, 0, .14, '#a29d90', { drip: .11 })
  s.render.span(-.0, W, H + .95, H + 1.0, -.04, .18, '#8f8a7e', { drip: .5 })
  s.sheet.span(.25, 2.3, H, H + 2.1, 1.1, 3.4, '#cfcabd', { rect: s.rect('sheet') })
  leanSheet(s, .15, 2.4, 3.5, H + 2.3, .95, H + 2.08, '#c2bdb0')
  s.iron.add(new T.CylinderGeometry(.42, .42, 1.0, 14).translate(2.62, H + 1.25, 2.0), '#8f8d86')
  for (const [dx, dz] of [[-.3, -.3], [.3, -.3], [-.3, .3], [.3, .3]]) s.iron.box(2.62 + dx, H + .38, 2.0 + dz, .05, .75, .05, '#6a4a38')
  for (const [x, z, h, turn] of [[.5, .5, 3.2, .3], [1.5, .8, 4.1, 1.2], [2.7, .6, 2.6, -.4], [2.2, 3.2, 4.6, .8], [.8, 3.9, 3.6, 2]]) aerial(s, x, H, z, h, turn)
}

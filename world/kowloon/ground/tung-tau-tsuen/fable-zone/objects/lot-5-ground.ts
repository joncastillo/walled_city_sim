import { Bins, seeded, type V3 } from './lot-5-kit'
import { GLASS, HARD, RENDER_TILE, STAIN, type Surfaces } from './lot-5-surfaces'
import { cable, foldingGate, shade, stain, tinSheet } from './lot-5-parts'
import { SIGN, alarmFace, boxFront, noticeAt, signs } from './lot-5-signs'

// Lot 5 at street level: the tenement's stair entrance with its folding gate and letter boxes, and a watch
// repairer's kiosk let into the rest of the front. Layout and trade are invented (see ../plan.ts).
// From the street (looking +z) the stair is on the right, at low x.
export const GROUND = 3.2
const STAIR = { x0: .17, x1: 1.2, head: 2.42 }
const RACK = { x0: 1.2, x1: 1.84 }
const KIOSK = { x0: 1.84, x1: 2.96, deep: 1.3, sill: .98, head: 2.2 }

export function groundFloor(b: Bins, s: Surfaces, wide: number, wall: string) {
  const sign = signs(), dark = shade(wall, .5)
  // Piers and the beam over both openings, in the front wall's thickness.
  b.slab(s.render, 0, STAIR.x0, 0, GROUND, 0, .3, RENDER_TILE, wall)
  b.slab(s.render, RACK.x0, RACK.x1, 0, GROUND, 0, .3, RENDER_TILE, wall)
  b.slab(s.render, KIOSK.x1, wide, 0, GROUND, 0, .3, RENDER_TILE, wall)
  b.slab(s.render, STAIR.x0, STAIR.x1, STAIR.head + .5, GROUND, 0, .3, RENDER_TILE, wall)
  b.slab(s.render, KIOSK.x0, KIOSK.x1, KIOSK.head + .32, GROUND, 0, .3, RENDER_TILE, wall)
  // Grime at the foot of each pier and splashes up from the pavement.
  for (const [x0, x1] of [[0, STAIR.x0], [RACK.x0, RACK.x1], [KIOSK.x1, wide]]) stain(b, s, STAIN.foot, (x0 + x1) / 2, .75, x1 - x0, .75)
  stain(b, s, STAIN.streak[1], RACK.x0 + .1, GROUND - .1, .3, 1.5)
  stain(b, s, STAIN.damp, RACK.x0 + .3, 3.1, .6, 1)
  // Party walls of the ground floor, hidden once the neighbours stand against them.
  for (const x of [.004, wide - .03]) b.slab(s.render, x, x + .026, 0, GROUND, .3, 4.5, RENDER_TILE, shade(wall, .8))
  stairHall(b, s, wall, dark)
  foldingGate(b, s, STAIR.x0, STAIR.x1, .12, STAIR.head - .03, .16, 9, '#6f6a5c', -1, true)
  letterRack(b, s, sign)
  kiosk(b, s, sign, wall)
  // The building's number plate and name over the stair. Both invented.
  b.plate(sign, SIGN.lintel, [(STAIR.x0 + STAIR.x1) / 2, 3.03, -.006], [.86, .22, .012])
  b.plate(sign, SIGN.number, [RACK.x0 + .12, 2.72, -.008], [.15, .075, .012])
}

// The stair hall: a step up, a short landing, then a narrow flight straight back. Mosaic dado, bare tube, meters.
function stairHall(b: Bins, s: Surfaces, wall: string, dark: string) {
  const { x0, x1 } = STAIR, rise = .175, go = .24, landing = 1.15
  b.slab(s.hard, x0, x1, 0, .12, -.04, landing, HARD.terrazzo, '#b9b6aa')
  for (let i = 0; i < 13; i++) {
    const z = landing + i * go, y = .12 + (i + 1) * rise
    b.slab(s.hard, x0, x1, y - rise, y, z, z + go + .02, HARD.concrete, shade('#b3ada0', 1 - i * .055))
    // The worn nosing catches what light there is.
    b.slab(s.hard, x0, x1, y - .012, y + .002, z - .004, z + .03, HARD.concrete, shade('#d9d4c6', 1 - i * .06))
  }
  // Side walls: tiles to shoulder height, then limewash going dark toward the back. A sloping soffit closes the top.
  for (const [x, turn] of [[x0, -1], [x1, 1]] as const) {
    const face = x - turn * .004
    b.slab(s.render, x - .03 * (turn < 0 ? 1 : 0), x + .03 * (turn > 0 ? 1 : 0), 0, 2.95, .3, 4.4, RENDER_TILE, shade(wall, .62))
    for (let k = 0; k < 4; k++) b.card(s.hard, HARD.tile, [face, .72, .6 + k * .62], .62, 1.2, shade('#ffffff', .9 - k * .17), [0, turn * Math.PI / 2, 0])
    b.card(s.stain, STAIN.foot, [face + (turn < 0 ? .002 : -.002), .32, 1], 1.5, .5, '#ffffff', [0, turn * Math.PI / 2, 0])
  }
  b.slab(s.render, x0, x1, 2.92, 2.98, .3, 2.2, RENDER_TILE, dark)
  b.box(s.render, [(x0 + x1) / 2, 3.05, 3.3], [x1 - x0, .06, 2.9], RENDER_TILE, shade(wall, .3), [-.63, 0, 0])
  b.slab(s.render, x0, x1, 1.8, 4.6, 4.4, 4.46, RENDER_TILE, shade(wall, .22))
  // Open grille over the gate for air, in a steel frame.
  const top = STAIR.head + .5
  b.card(s.hard, HARD.mesh, [(x0 + x1) / 2, STAIR.head + .25, .13], x1 - x0, .5, '#b9b2a0')
  b.slab(s.hard, x0, x1, STAIR.head - .03, STAIR.head + .03, .05, .14, HARD.paint, '#7d7566')
  for (let x = x0 + .13; x < x1 - .05; x += .15) b.slab(s.hard, x - .007, x + .007, STAIR.head + .03, top, .09, .104, HARD.rust)
  b.card(s.stain, STAIN.shade, [(x0 + x1) / 2, top - .1, .1], x1 - x0, .2)
  // A bare fluorescent batten on the hall ceiling, its flex, and a meter board on the east wall.
  b.box(s.hard, [.68, 2.89, .9], [.07, .04, 1.24], HARD.paint, '#cfcbbd')
  b.rod(s.lamp, [.68, 2.855, .32], [.68, 2.855, 1.48], .016, HARD.paint, '#eef2e2', 8, true)
  cable(b, s, [.68, 2.9, .3], [x1 - .02, 2.2, .5], .1, 3, .005)
  b.box(s.hard, [x1 - .02, 1.75, .78], [.03, .62, .5], HARD.wood, '#7a6248')
  for (let i = 0; i < 4; i++) {
    const at: V3 = [x1 - .075, 1.9 - Math.floor(i / 2) * .3, .66 + (i % 2) * .24]
    b.box(s.hard, at, [.08, .2, .15], HARD.steel, '#3a3833')
    b.card(signs(), [SIGN.meters[0] + (i % 2) * 128, SIGN.meters[1], 128, 128], [at[0] - .042, at[1], at[2]], .14, .19, '#ffffff', [0, Math.PI / 2, 0])
    cable(b, s, [at[0], at[1] + .1, at[2]], [x1 - .03, 2.6 + i * .04, .5 + i * .05], .03, 7 + i, .004)
  }
  // Notices pasted on the wall inside the door, and more letter boxes of odd makes along the west wall.
  b.card(signs(), noticeAt(1), [x1 - .006, 1.5, .44], .2, .4, '#e8e4da', [0, Math.PI / 2, 0])
  const r = seeded(19)
  for (let i = 0; i < 5; i++) {
    const z = .5 + (i % 3) * .24, y = 1.42 + Math.floor(i / 3) * .25 + (r() - .5) * .03
    b.box(s.hard, [x0 + .045, y, z], [.09, .17 + r() * .03, .2], HARD.paint, ['#7d8f84', '#a39a80', '#8a4a3c', '#5f6f86', '#8d8d84'][i])
    b.card(signs(), boxFront(i + 3), [x0 + .092, y, z], .19, .16, '#d8d4c8', [0, -Math.PI / 2, 0])
  }
}

// The rack of letter boxes on the pier between stair and kiosk: one shared board, each box its owner's.
function letterRack(b: Bins, s: Surfaces, sign: ReturnType<typeof signs>) {
  const r = seeded(88), mid = (RACK.x0 + RACK.x1) / 2
  b.slab(s.hard, RACK.x0 + .04, RACK.x1 - .04, 1.02, 1.9, -.022, 0, HARD.wood, '#6d5844')
  for (let row = 0; row < 4; row++) for (let col = 0; col < 3; col++) {
    const i = row * 3 + col
    // One box has gone, leaving its screw holes and a clean patch.
    if (i === 7) { stain(b, s, STAIN.patch, mid + (col - 1) * .18, 1.86 - row * .21, .16, .18, '#b9a98a', -.026); continue }
    const x = mid + (col - 1) * .18 + (r() - .5) * .012, y = 1.77 - row * .21 + (r() - .5) * .012, deep = .075 + r() * .03, lean = (r() - .5) * .05
    b.box(s.hard, [x, y, -.022 - deep / 2], [.165, .19, deep], HARD.paint, ['#7d8f84', '#a39a80', '#8a4a3c', '#5f6f86', '#8d8d84', '#4f6a58', '#b9a872', '#6b6258'][i % 8], [0, 0, lean])
    b.card(sign, boxFront(i), [x, y, -.0235 - deep], .163, .188, '#ffffff', [0, 0, lean])
    // A folded paper left sticking out of two of the slots.
    if (i === 2 || i === 9) b.box(s.hard, [x + .01, y + .058, -.03 - deep], [.11, .006, .03], HARD.paint, '#e9e4d2', [.5, 0, lean])
  }
  b.card(sign, noticeAt(0), [mid - .12, 2.3, -.005], .21, .42, '#f0ece0', [0, 0, .03])
  b.card(sign, noticeAt(1), [mid + .14, 2.24, -.005], .19, .38, '#e2dccc', [0, 0, -.05])
  stain(b, s, STAIN.streak[3], mid, 1.02, .5, .9)
}

// The repairer's tools, laid out on the mat about (x, y, z) and small enough to cover with a hand: a block of
// screwdrivers, an eyeglass, tweezers, a watch in its holder with the back off, a parts tray, an oiler, a case
// knife and a brush. Invented: no record says what lay on this bench.
function benchTools(b: Bins, s: Surfaces, x: number, y: number, z: number) {
  // Screwdrivers standing in a drilled block, each with a turned head of its own colour.
  b.box(s.hard, [x - .2, y + .014, z + .08], [.11, .028, .035], HARD.wood, '#8a6a44')
  ;['#b3342c', '#2f5f8a', '#c9a84a', '#3f6a4c', '#c9c9c2'].forEach((tint, i) => {
    const dx = x - .24 + i * .02, tall = .062 - i * .004
    b.rod(s.hard, [dx, y + .026, z + .08], [dx, y + .026 + tall, z + .08], .0016, HARD.alloy, '#ffffff', 5)
    b.rod(s.hard, [dx, y + .026 + tall, z + .08], [dx, y + .05 + tall, z + .08], .0042, HARD.paint, tint, 6, true)
  })
  // The eyeglass, set down on its wide end.
  b.lathe(s.hard, [[.017, 0], [.019, .004], [.014, .03], [.012, .031], [.0, .031]], HARD.paint, '#1d1c1a', [x - .06, y, z + .06], 12)
  // Tweezers and a case knife, lying askew.
  for (const side of [-1, 1]) b.box(s.hard, [x - .1, y + .002, z - .04], [.105, .0025, .004], HARD.alloy, '#ffffff', [0, .5 + side * .035, 0])
  b.box(s.hard, [x + .4, y + .004, z + .06], [.06, .007, .014], HARD.wood, '#5a3a24', [0, -.6, 0])
  b.box(s.hard, [x + .435, y + .003, z + .084], [.04, .002, .01], HARD.alloy, '#ffffff', [0, -.6, 0])
  // A wrist watch face down in a brass holder, its back off beside it and the strap in two halves.
  b.lathe(s.hard, [[.014, 0], [.03, 0], [.03, .012], [.024, .014], [.024, .006], [.014, .006]], HARD.brass, '#ffffff', [x + .02, y, z - .02], 14)
  b.lathe(s.hard, [[0, .006], [.019, .006], [.02, .014], [.016, .016], [0, .016]], HARD.alloy, '#ffffff', [x + .02, y, z - .02], 14)
  b.lathe(s.hard, [[0, .0], [.017, .0], [.018, .003], [0, .004]], HARD.alloy, '#d8d8d0', [x + .075, y, z - .05], 12)
  for (const [dz, turn] of [[.055, .2], [-.055, -.15]]) b.box(s.hard, [x + .02 + dz * .2, y + .002, z - .02 + dz], [.016, .003, .06], HARD.wood, '#4a3020', [0, turn, 0])
  // The parts tray, on the bare bench beside the mat: pressed tin in wells, with wheels and screws in them.
  b.box(s.hard, [x + .44, y + .003, z - .07], [.13, .006, .085], HARD.alloy, '#c9c9c2')
  for (const dx of [-.065, -.0217, .0217, .065]) b.box(s.hard, [x + .44 + dx, y + .009, z - .07], [.002, .012, .085], HARD.alloy, '#c9c9c2')
  for (const dz of [-.0425, 0, .0425]) b.box(s.hard, [x + .44, y + .009, z - .07 + dz], [.13, .012, .002], HARD.alloy, '#c9c9c2')
  for (const [dx, dz, rad] of [[-.045, -.02, .008], [-.04, .022, .005], [0, -.018, .006], [.004, .02, .004], [.045, .018, .007], [.04, -.024, .003]])
    b.lathe(s.hard, [[0, 0], [rad, 0], [rad, .0015], [0, .0015]], HARD.brass, '#ffffff', [x + .44 + dx, y + .0065, z - .07 + dz], 8)
  // The oiler in its turned stand, and a soft brush for dust.
  b.lathe(s.hard, [[0, 0], [.014, 0], [.014, .008], [.006, .012], [.004, .03], [0, .03]], HARD.steel, '#8a8a84', [x - .15, y, z - .06], 10)
  b.box(s.hard, [x + .56, y + .006, z - .04], [.016, .012, .085], HARD.wood, '#b89a66', [0, .2, 0])
  b.box(s.hard, [x + .568, y + .008, z - .092], [.02, .016, .03], HARD.paint, '#2a2622', [0, .2, 0])
}

// The watch repairer's kiosk: a counter with a glazed show tray, a window over it, the bench and clocks inside,
// a roller shutter rolled up in its box, a tin awning and the name board above.
function kiosk(b: Bins, s: Surfaces, sign: ReturnType<typeof signs>, wall: string) {
  const { x0, x1, deep, sill, head } = KIOSK, mid = (x0 + x1) / 2, w = x1 - x0, inside = shade('#c9c4b0', .5)
  // The little room: side walls, back wall, ceiling, floor.
  b.slab(s.render, x0 - .02, x0, 0, head + .32, .3, deep, RENDER_TILE, inside)
  b.slab(s.render, x1, x1 + .02, 0, head + .32, .3, deep, RENDER_TILE, inside)
  b.slab(s.render, x0, x1, 0, head + .32, deep, deep + .04, RENDER_TILE, inside)
  b.slab(s.render, x0, x1, head + .3, head + .34, .02, deep, RENDER_TILE, shade(inside, .8))
  for (const [x, turn] of [[x0 + .004, -1], [x1 - .004, 1]] as const) b.card(s.stain, STAIN.shade, [x, head - .1, .7], 1.2, .9, '#ffffff', [0, turn * Math.PI / 2, 0])
  b.card(s.stain, STAIN.shade, [mid, head - .1, deep - .004], w, 1)
  // Counter: boarded front with the painted panel, a worn top, and the show tray under sloping glass.
  b.slab(s.hard, x0, x1, 0, sill - .04, .02, .1, HARD.wood, '#5d6f66')
  b.plate(sign, SIGN.counter, [mid, .6, .014], [w - .16, .36, .012])
  stain(b, s, STAIN.foot, mid, .5, w, .5, '#ffffff', .016)
  b.slab(s.hard, x0 - .0, x1, sill - .04, sill, -.2, .62, HARD.wood, '#8f7a5c')
  for (const side of [-1, 1]) b.rod(s.hard, [mid + side * (w / 2 - .08), sill - .05, -.17], [mid + side * (w / 2 - .08), sill - .42, .02], .012, HARD.rust)
  const caseBack = .12, caseTop = sill + .2
  b.card(sign, SIGN.tray, [mid, sill + .03, -.03], w - .12, .27, '#ffffff', [Math.PI / 2 - .12, 0, 0])
  b.slab(s.hard, x0 + .03, x1 - .03, sill, sill + .03, -.19, -.17, HARD.alloy)
  b.slab(s.hard, x0 + .03, x1 - .03, caseTop - .02, caseTop, caseBack - .02, caseBack, HARD.alloy)
  for (const x of [x0 + .04, x1 - .04]) {
    b.rod(s.hard, [x, sill + .03, -.18], [x, caseTop - .01, caseBack - .01], .008, HARD.alloy)
    b.slab(s.hard, x - .008, x + .008, sill, caseTop, caseBack - .02, caseBack, HARD.alloy)
  }
  // The glass itself: a faint sheet with the street's light on it.
  b.card(s.stain, STAIN.sheen, [mid, (sill + caseTop) / 2 + .012, (-.18 + caseBack) / 2], w - .09, .37, '#ffffff', [Math.PI / 2 - .6, 0, 0])
  // Window over the counter: a fixed light with straps hung in it, and an open hatch where work is handed in.
  const post = '#5d6f66'
  b.slab(s.hard, x0, x1, head - .05, head, .03, .09, HARD.paint, post)
  b.slab(s.hard, x0, x0 + .05, sill, head, .03, .09, HARD.paint, post)
  b.slab(s.hard, x1 - .05, x1, sill, head, .03, .09, HARD.paint, post)
  b.slab(s.hard, mid + .06, mid + .1, sill + .2, head, .03, .09, HARD.paint, post)
  b.slab(s.hard, mid + .1, x1 - .05, sill + .2, sill + .24, .03, .09, HARD.paint, post)
  b.plate(sign, SIGN.straps, [mid + .34, 1.78, .075], [.38, .3, .006], '#ffffff', [0, 0, .02])
  b.plate(sign, SIGN.poster, [mid + .34, 1.38, .078], [.2, .25, .004], '#e8e4d8', [0, 0, -.04])
  // Inside: bench at the back with the tool mat, a lamp, drawers, a stool; clocks and a calendar on the wall.
  b.slab(s.hard, x0, x1, .78, .82, deep - .5, deep, HARD.wood, '#7a6448')
  b.card(sign, SIGN.tools, [mid - .1, .824, deep - .25], .62, .3, '#c9c4b8', [Math.PI / 2, 0, 0])
  benchTools(b, s, mid - .1, .826, deep - .25)
  b.slab(s.hard, x1 - .4, x1 - .02, .2, .78, deep - .46, deep - .02, HARD.wood, '#6a563e')
  for (let i = 0; i < 4; i++) {
    b.slab(s.hard, x1 - .385, x1 - .035, .24 + i * .135, .36 + i * .135, deep - .472, deep - .46, HARD.wood, '#86704e')
    b.box(s.hard, [x1 - .21, .3 + i * .135, deep - .48], [.07, .014, .016], HARD.brass)
  }
  b.lathe(s.hard, [[0, .46], [.15, .46], [.16, .43], [.15, .41], [.03, .4], [.025, .03], [.13, .01], [.13, 0]], HARD.wood, '#5a4630', [mid - .2, 0, .78], 12)
  // Gooseneck bench lamp, lit.
  b.tube(s.hard, [[x0 + .14, .82, deep - .12], [x0 + .14, 1.1, deep - .14], [x0 + .2, 1.3, deep - .2], [x0 + .3, 1.28, deep - .3]], .008, HARD.alloy, '#ffffff', 5)
  b.lathe(s.hard, [[.012, .09], [.03, .08], [.075, 0]], HARD.paint, '#3f5f4c', [x0 + .31, 1.2, deep - .32], 10, [.5, 0, 0])
  b.lathe(s.lamp, [[0, .03], [.02, .022], [.026, 0], [0, -.02]], HARD.paint, '#fff2c8', [x0 + .31, 1.21, deep - .31], 8)
  const back = deep - .006
  b.lathe(s.hard, [[0, .035], [.17, .035], [.185, .02], [.185, 0]], HARD.wood, '#4a3524', [mid - .3, 1.92, back], 20, [-Math.PI / 2, 0, 0])
  b.card(sign, SIGN.clockRound, [mid - .3, 1.92, back - .037], .3, .3)
  b.box(s.hard, [mid + .12, 1.98, back - .02], [.27, .27, .04], HARD.wood, '#7a5a38')
  b.card(sign, SIGN.clockSquare, [mid + .12, 1.98, back - .042], .25, .25)
  b.plate(sign, SIGN.calendar, [mid + .4, 1.9, back - .004], [.2, .25, .006])
  b.plate(sign, SIGN.clockRound, [mid - .02, 1.5, back - .02], [.18, .18, .03], '#e9dcc0')
  // A shelf of alarm clocks waiting to be fetched, each a turned case with its face and two bells.
  b.slab(s.hard, x0 + .02, mid + .1, 1.52 - .3, 1.54 - .3, deep - .16, deep, HARD.wood, '#7a6448')
  for (let i = 0; i < 4; i++) {
    const x = x0 + .12 + i * .145, y = 1.3, tint = ['#b4423a', '#b9bbb8', '#3f6a8c', '#c9a84a'][i]
    b.lathe(s.hard, [[0, 0], [.05, 0], [.055, .012], [.055, .05], [.05, .06], [0, .06]], HARD.paint, tint, [x, y, deep - .11], 14, [-Math.PI / 2, 0, 0])
    b.card(sign, alarmFace(i), [x, y, deep - .172], .096, .096)
    for (const side of [-1, 1]) b.lathe(s.hard, [[0, .028], [.012, .024], [.02, .01], [.02, 0]], HARD.alloy, '#ffffff', [x + side * .03, y + .05, deep - .14], 8)
    for (const side of [-1, 1]) b.rod(s.hard, [x + side * .035, y - .04, deep - .14], [x + side * .045, y - .062, deep - .14], .004, HARD.alloy)
  }
  // On the counter by the hatch: the repairer's enamel mug, a transistor radio and a folded newspaper.
  b.lathe(s.hard, [[0, 0], [.036, 0], [.04, .085], [.043, .088], [.036, .085], [.033, .008], [0, .008]], HARD.paint, '#e4e2d4', [mid - .38, sill, .42], 12)
  b.tube(s.hard, [[mid - .34, sill + .07, .42], [mid - .315, sill + .06, .42], [mid - .315, sill + .03, .42], [mid - .342, sill + .02, .42]], .005, HARD.paint, '#e4e2d4', 5)
  b.box(s.hard, [mid - .18, sill + .075, .5], [.2, .13, .055], HARD.steel, '#5a5a56', [0, .25, 0])
  b.card(s.hard, HARD.louvre, [mid - .205, sill + .075, .468], .11, .1, '#8d8d86', [0, .25, 0])
  b.rod(s.hard, [mid - .1, sill + .14, .52], [mid - .02, sill + .36, .56], .0025, HARD.alloy)
  b.box(s.hard, [mid + .02, sill + .012, .36], [.3, .014, .2], HARD.paint, '#d6d0bc', [0, -.3, 0])
  b.rod(s.lamp, [x0 + .2, head + .26, .5], [x1 - .2, head + .26, .5], .015, HARD.paint, '#eef2e2', 8, true)
  b.box(s.hard, [mid, head + .285, .5], [w - .3, .03, .06], HARD.paint, '#cfcbbd')
  // Shutter rolled into its box at the head, the last slats and the bottom rail showing.
  b.slab(s.hard, x0, x1, head, head + .32, -.02, .22, HARD.galv, '#b3b1a6')
  b.slab(s.hard, x0 + .04, x1 - .04, head - .16, head, .11, .125, HARD.shutter, '#b9b8ae')
  b.slab(s.hard, x0 + .04, x1 - .04, head - .19, head - .16, .1, .135, HARD.steel, '#55534c')
  for (const x of [x0 + .02, x1 - .02]) b.slab(s.hard, x - .02, x + .02, sill, head, .1, .14, HARD.galv, '#8d8b80')
  stain(b, s, STAIN.rust[1], x0 + .3, head + .3, .24, .3, '#ffffff', -.024)
  // Awning: corrugated sheet on an angle frame, tipped to the street, with a scalloped tin valance.
  const ay = head + .5, out = .95
  tinSheet(b, s, [mid - .03, ay - .15, -out / 2], w + .14, out + .06, -.3, '#b9c2b0')
  for (const x of [x0 - .06, x1 - .01]) {
    b.rod(s.hard, [x, ay, 0], [x, ay - .29, -out], .012, HARD.rust)
    b.rod(s.hard, [x, ay - .62, 0], [x, ay - .28, -out * .9], .01, HARD.rust)
  }
  b.rod(s.hard, [x0 - .1, ay - .3, -out], [x1 + .04, ay - .3, -out], .012, HARD.rust)
  b.box(s.hard, [mid - .03, ay - .37, -out - .012], [w + .14, .13, .004], HARD.paint, '#8f3a30')
  b.card(s.stain, STAIN.shade, [mid, ay - .18, -.004], w + .2, .3)
  // The name board over the awning, on two iron stays, and the hanging board on the pier (read walking east or west).
  b.plate(sign, SIGN.board, [mid - .04, 2.95, -.06], [1.16, .29, .03], '#ffffff', [.06, 0, 0])
  b.slab(s.hard, mid - .62, mid + .54, 2.78, 2.805, -.09, -.03, HARD.wood, '#4a3a2a')
  for (const x of [mid - .45, mid + .37]) b.rod(s.hard, [x, 3.13, 0], [x, 3.08, -.06], .006, HARD.rust)
  const hx = KIOSK.x0 - .1
  b.plate(sign, SIGN.hanging, [hx, 2.86, -1.02], [.2, .68, .025], '#ffffff', [0, Math.PI / 2, 0], true)
  b.box(s.hard, [hx, 3.215, -.58], [.025, .025, 1.16], HARD.rust)
  b.rod(s.hard, [hx, 3.7, 0], [hx, 3.22, -1.05], .005, HARD.steel)
  for (const z of [-.86, -1.18]) b.rod(s.hard, [hx, 3.2, z], [hx, 3.2 - .02, z], .004, HARD.steel)
  stain(b, s, STAIN.rust[0], hx, 3.2, .22, 1)
  void wall
}

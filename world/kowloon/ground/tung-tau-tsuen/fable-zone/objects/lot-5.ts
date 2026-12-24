import * as T from 'three'
import { zone } from '../plan'
import { Bins, seeded } from './lot-5-kit'
import { GLASS, HARD, RENDER_TILE, STAIN, surfaces, type Surfaces } from './lot-5-surfaces'
import { aerialMast, branch, cable, cableDrop, cooler, grille, plant, shade, stack, stain, steelWindow, tinSheet, wallFront, washPole, washRack, waterPipes, WALL_THICK, type WindowSpec } from './lot-5-parts'
import { GROUND, groundFloor } from './lot-5-ground'

// Lot 5: a 12 storey tenement (ground floor and 11 above) of plain cement render with steel windows, built in three
// lifts as the Walled City's blocks were, each lift a different cement and paint. Pipes and aerial leads run down
// the front and a mast of television aerials stands on the roof.
// Sources: the look of the wall, windows, coolers and pole washing follows Greg Girard's 1987 view of this road
// (public/references/study-5.jpg). The window pattern, colours, shop and names are invented.
const STOREYS = 12, DEPTH = 8
// The three lifts, bottom to top, and the paint on their window frames.
const LIFTS = [{ wall: '#b0a68c', frame: '#6f7a6a' }, { wall: '#98a892', frame: '#8c8672' }, { wall: '#bda084', frame: '#5f6c78' }]

export function build() {
  const g = new T.Group(), b = new Bins(5), s = surfaces(), wide = zone.lotWidth, r = seeded(505)
  const top = GROUND + (STOREYS - 1) * zone.storey
  groundFloor(b, s, wide, shade(LIFTS[0].wall, .96))
  for (let floor = 1; floor < STOREYS; floor++) storey(b, s, floor, wide, r)
  services(b, s, wide, top)
  roof(b, s, wide, top)
  // The body behind the front: party walls, back and roof slab, a few millimetres inside the lot line.
  b.slab(s.render, .004, wide - .004, GROUND, top, WALL_THICK, DEPTH, RENDER_TILE, shade(LIFTS[1].wall, .86))
  b.slab(s.render, .004, wide - .004, 0, GROUND, 4.5, DEPTH, RENDER_TILE, shade(LIFTS[0].wall, .8))
  // Blind party walls show above lower neighbours: long streaks from the roof edge.
  for (const [x, turn] of [[0, 1], [wide, -1]] as const) for (let i = 0; i < 5; i++)
    b.card(s.stain, STAIN.streak[i % 4], [x, top - 2.6 - (i % 3) * .5, .9 + i * 1.5], 1.5, 5.2 + (i % 3), '#ffffff', [0, turn * Math.PI / 2, 0])
  // Damp and old repairs on the party walls too.
  for (const [x, turn] of [[0, 1], [wide, -1]] as const) for (let i = 0; i < 6; i++) {
    b.card(s.stain, i % 2 ? STAIN.damp : STAIN.patch, [x, top - 1.5 - i * 2.9, 1.2 + (i * 2.3) % 6], 1.6 + (i % 3) * .6, 1.4 + (i % 2), i % 2 ? '#ffffff' : '#b9b5a4', [0, turn * Math.PI / 2, 0])
  }
  return b.into(g, 'lot-5')
}

// One upper storey: the wall with its openings, the slab edge, windows and whatever the tenant has added.
function storey(b: Bins, s: Surfaces, floor: number, wide: number, r: () => number) {
  const y = GROUND + (floor - 1) * zone.storey, lift = LIFTS[Math.min(2, Math.floor((floor - 1) / 4))]
  // Now and then a flat has been repainted on its own.
  const wall = floor === 3 ? '#c2c6bc' : floor === 7 ? '#b5c0b8' : floor === 10 ? '#c9a9a0' : shade(lift.wall, .92 + r() * .12)
  const sill = y + .98, head = y + 2.2, glass = Object.values(GLASS)
  // Odd floors: a wide living room window and a small high bathroom light. Even floors: two equal windows.
  // Every third floor the right-hand opening is cut down to the floor as a door-window behind a low iron rail.
  const tall = floor % 3 === 2
  const windows: WindowSpec[] = tall
    ? [{ x0: .3, x1: 1.3, y0: sill, y1: head, lights: 2, frame: lift.frame, glass: glass[Math.floor(r() * 16)] }, { x0: 1.86, x1: 2.72, y0: y + .28, y1: head, lights: 2, frame: lift.frame, glass: glass[Math.floor(r() * 16)] }]
    : floor % 2
    ? [{ x0: .2, x1: 1.38, y0: sill, y1: head, lights: 3, frame: lift.frame, glass: glass[Math.floor(r() * 16)] }, { x0: 2.2, x1: 2.72, y0: y + 1.55, y1: head, lights: 1, frame: lift.frame, glass: GLASS.wired }]
    : [{ x0: .3, x1: 1.3, y0: sill, y1: head, lights: 2, frame: lift.frame, glass: glass[Math.floor(r() * 16)] }, { x0: 1.8, x1: 2.8, y0: sill, y1: head, lights: 2, frame: lift.frame, glass: glass[Math.floor(r() * 16)] }]
  wallFront(b, s, 0, wide, y, y + zone.storey, windows, wall)
  // The slab edge shows as a rough band; dirt gathers on it and washes down the wall below.
  b.slab(s.render, 0, wide, y - .09, y + .05, -.03, 0, RENDER_TILE, shade(wall, .8))
  stain(b, s, STAIN.tide, wide * .25 + r() * .2, y - .09, wide * .55, .4 + r() * .3)
  stain(b, s, STAIN.tide, wide * .75 - r() * .2, y - .09, wide * .5, .3 + r() * .4, '#ffffff', -.005)
  if (r() < .5) stain(b, s, STAIN.damp, r() * wide, y + 1.2 + r(), 1.2 + r(), 1.1 + r())
  if (r() < .35) stain(b, s, STAIN.patch, .4 + r() * 2.2, y + .8, .5 + r() * .5, .5 + r() * .3, shade(wall, 1.12))
  if (r() < .3) stain(b, s, STAIN.lime[floor % 2], .3 + r() * 2.5, y + zone.storey - .1, .4, 1.6)
  windows.forEach((w, i) => {
    w.seed = floor * 10 + i
    if (w.lights > 1 && r() < .55) { w.open = Math.floor(r() * w.lights); w.swing = .5 + r() * .8 }
    if (r() < .4) w.hood = r() < .5 ? 'slab' : 'sheet'
    steelWindow(b, s, w, wall)
    const mid = (w.x0 + w.x1) / 2
    if (w.lights === 1) return
    if (tall && i === 1) return guardRail(b, s, w, lift.frame)
    const pick = r()
    // A cooler in the place of one casement, a pole of washing, a rack, or nothing.
    if (pick < .28 && w.open === undefined) cooler(b, s, w.x0 + (w.x1 - w.x0) / w.lights * (.5 + Math.floor(r() * w.lights)), w.y0 + .03, floor * 7 + i, Math.min(.56, (w.x1 - w.x0) / w.lights - .04))
    else if (pick < .5) washPole(b, s, [mid + (r() - .5) * .4, w.y0 + .12, .05], 1.1 + r() * .12, 'out', floor * 3 + i, 3)
    else if (pick < .66) washRack(b, s, w.x0 - .05, w.x1 + .05, w.y0 - .16, .62, floor * 5 + i)
    else if (pick < .86 && w.open === undefined && !w.hood) grille(b, s, w, ['#5f6f62', '#7a7466', '#4f5f70'][floor % 3], floor * 9 + i)
  })
}

// A low guard across a door-window: three flat rails and uprights let into the reveal, with a pot behind it.
function guardRail(b: Bins, s: Surfaces, w: WindowSpec, tint: string) {
  for (const y of [w.y0 + .12, w.y0 + .5, w.y0 + .86]) b.slab(s.hard, w.x0 - .03, w.x1 + .03, y - .012, y + .012, -.05, -.042, HARD.paint, tint)
  for (let x = w.x0 + .02; x < w.x1; x += .118) b.slab(s.hard, x - .007, x + .007, w.y0 + .12, w.y0 + .86, -.042, -.034, y(x) ? HARD.rust : HARD.paint, tint)
  for (const x of [w.x0 - .02, w.x1 + .02]) for (const at of [w.y0 + .12, w.y0 + .86]) b.slab(s.hard, x - .012, x + .012, at - .012, at + .012, -.05, 0, HARD.rust)
  plant(b, s, [w.x0 + .2, w.y0 - .002, -.03], .9, Math.round(w.y0 * 7))
  stain(b, s, STAIN.rust[0], w.x0, w.y0 + .1, .16, .7)
  stain(b, s, STAIN.rust[1], w.x1, w.y0 + .1, .16, .9)
  function y(x: number) { return Math.round(x * 97) % 4 === 0 }
}

// Pipes and wires on the front: a soil stack, a rain pipe from the roof, aerial leads and mains from lot to lot.
function services(b: Bins, s: Surfaces, wide: number, top: number) {
  // Soil stack on the east pier and rain pipe on the west, both to the pavement clear of the shop's boards.
  const soil = 3.03, rain = .085
  stack(b, s, soil, .12, top + .1, .052, '#7d7868', 1, -.085, wide)
  stack(b, s, rain, .3, top + .9, .04, '#8a8474', 2, -.085, wide)
  for (let floor = 1; floor < STOREYS; floor += 2) branch(b, s, soil, GROUND + (floor - 1) * zone.storey + 1.3, 2.74, .03, '#7d7868')
  // The rain pipe's hopper at the roof and its shoe over the gutter; the soil pipe goes into the ground in a collar.
  b.box(s.hard, [rain, top + .95, -.09], [.17, .16, .16], HARD.galv, '#8f8d82')
  b.tube(s.hard, [[rain, .32, -.085], [rain, .2, -.085], [rain, .09, -.16], [rain, .05, -.2]], .04, HARD.rust, '#ffffff', 8)
  stain(b, s, STAIN.foot, rain, .5, .17, .5, '#8a9a70', -.006)
  b.rod(s.hard, [soil, 0, -.085], [soil, .13, -.085], .07, HARD.concrete, '#9a968a', 10, true)
  cableDrop(b, s, 1.46, top + .8, GROUND - .2, 9, 1)
  cableDrop(b, s, 1.66, top + .6, GROUND + 2, 5, 2)
  // Each flat's own water pipe from the roof tanks: a crowd of thin galvanised runs between the window bays.
  const flats: [number, number][] = []
  for (let floor = 2; floor < STOREYS; floor += 1) flats.push([GROUND + (floor - 1) * zone.storey + .35 + (floor % 3) * .12, floor % 2 ? 2.2 + (floor % 3) * .15 : .5 + (floor % 4) * .2])
  waterPipes(b, s, 1.52, top + .7, flats.filter((_, i) => i % 2 === 0), 3)
  waterPipes(b, s, 2.9, top + .5, flats.filter((_, i) => i % 2 === 1).map(([y]) => [y + .3, 2.5] as [number, number]), 4)
  // Mains and telephone lines strung across the front from neighbour to neighbour.
  const r = seeded(77)
  for (let i = 0; i < 9; i++) {
    const y = GROUND + .2 + r() * (top - GROUND - 2), fall = (r() - .5) * 1.2
    cable(b, s, [0, y, -.03 - r() * .05], [wide, y + fall, -.03 - r() * .05], .12 + r() * .3, 20 + i, .005 + r() * .003, i % 3 ? '#2a2926' : '#4a4840')
  }
  // A junction box where they meet, with its conduit.
  b.box(s.hard, [1.52, GROUND + .55, -.04], [.22, .3, .08], HARD.galv, '#8f8d82')
  b.rod(s.hard, [1.52, GROUND + .4, -.03], [1.52, 2.6, -.03], .012, HARD.galv)
  stain(b, s, STAIN.rust[0], 1.52, GROUND + .4, .26, .9)
}

// The roof edge: a parapet, a tin hut and a water tank behind it, and the aerials.
function roof(b: Bins, s: Surfaces, wide: number, top: number) {
  const wall = shade(LIFTS[2].wall, .9)
  b.slab(s.render, 0, wide, top, top + .95, 0, .14, RENDER_TILE, wall)
  b.slab(s.render, -.0, wide, top + .95, top + 1.01, -.03, .17, RENDER_TILE, shade(wall, .8))
  b.slab(s.render, 0, wide, top - .09, top + .05, -.03, 0, RENDER_TILE, shade(wall, .78))
  stain(b, s, STAIN.tide, wide / 2, top + .95, wide, .7)
  stain(b, s, STAIN.streak[0], .7, top + .95, .5, 2.6)
  stain(b, s, STAIN.streak[2], 2.3, top + .95, .6, 3.4)
  // Hut of corrugated sheet with a lean-to roof, and a riveted tank on a steel stand.
  b.slab(s.hard, .15, 1.75, top, top + 2.1, 1.2, 3.4, HARD.corrugated, '#a8ad9c')
  tinSheet(b, s, [.95, top + 2.2, 2.3], 1.9, 2.6, -.1, '#9a8f7c')
  b.slab(s.hard, .5, 1.1, top + .1, top + 1.8, 1.19, 1.196, HARD.wood, '#5f6f66')
  b.lathe(s.hard, [[0, 0], [.52, 0], [.54, .04], [.54, 1.1], [.5, 1.16], [0, 1.2]], HARD.galv, '#a3a59e', [2.4, top + .7, 1.5], 16)
  for (const [x, z] of [[2, 1.1], [2.8, 1.1], [2, 1.9], [2.8, 1.9]]) b.box(s.hard, [x, top + .35, z], [.05, .7, .05], HARD.rust)
  b.slab(s.hard, 1.95, 2.85, top + .66, top + .7, 1.05, 1.95, HARD.rust)
  // The mast of the brief: a tall guyed pole with three arrays, and two lesser aerials of other flats.
  aerialMast(b, s, [.5, top + 1.01, .09], 4.6, 1, .15)
  aerialMast(b, s, [2.75, top + 1.01, .1], 2.4, 2, -.3)
  aerialMast(b, s, [1.3, top + 2.3, 1.6], 1.9, 3, .5)
  // Pot plants on the coping.
  for (const [i, x] of [1.6, 1.86, 2.14].entries()) plant(b, s, [x, top + 1.01, .07], 1.3, 30 + i)
}

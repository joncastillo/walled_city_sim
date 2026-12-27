import * as T from 'three'
import { gloss, matte, metal, type Parts } from './double-decker-bus-kit'
import { H, HALF, LENGTH, axles, cells, liveryUV } from './double-decker-bus-paint'

// The body of the bus as it was built: flat panels on a frame of pillars, with real openings for every window and
// door. Nose toward -x, the doors on the near side (+z), since Hong Kong drives on the left. Metres.
export type Skins = { paint: T.Material, letters: T.Material, glass: T.Material }
const END = LENGTH / 2, POST = .12, WALL = HALF - .02
// Window pillars, eight a side, 1.28 m apart: seven bays on each deck.
export const pillars = Array.from({ length: 8 }, (_, i) => -4.52 + i * 1.28)
export const doors: [number, number][] = [[-4.46, -3.3], [-.62, .54]]
const ALU = '#b9bab2', RUBBER = '#151515', IRON = '#2b2a27'
const ARCH = .62, HUB = .52
const facing = (s: number): [number, number, number] => [0, s > 0 ? 0 : Math.PI, 0]

// One pane in a side wall. Each takes a different stretch of the dust picture.
function pane(k: Parts, glass: T.Material, s: number, x0: number, x1: number, y0: number, y1: number, inset = .02) {
  const z = s * (HALF - inset), shift = Math.abs(Math.sin(x0 * 12.9 + y0 * 78.2 + s)) * 3
  k.quad(glass, [x0, y0, z], [x1, y0, z], [x1, y1, z], [x0, y1, z], { cell: [shift, 0, shift + (x1 - x0) / 1.1, 1] })
}

// A side window in its aluminium frame: a fixed lower light and two sliding lights above the bar. slid is how far
// the rear slider has been pushed forward, 0 to 1.
function window(k: Parts, sk: Skins, s: number, x0: number, x1: number, y0: number, y1: number, slid: number) {
  const z = s * (HALF - .006), bar = .028, deep = .034, top = y1 - .27, mid = (x0 + x1) / 2
  const alu = { color: ALU }
  for (const y of [y0 + bar / 2, y1 - bar / 2]) k.box(metal(), mid, y, z, x1 - x0, bar, deep, alu)
  for (const x of [x0 + bar / 2, x1 - bar / 2]) k.box(metal(), x, (y0 + y1) / 2, z, bar, y1 - y0 - bar * 2, deep, alu)
  k.box(metal(), mid, top, z, x1 - x0 - bar * 2, .034, deep + .006, alu)
  pane(k, sk.glass, s, x0 + bar, x1 - bar, y0 + bar, top)
  // Sliders: the front one stays, the rear one rides inside it. Each has its own thin stile and a finger pull.
  const half = (x1 - x0) / 2 - bar, shift = slid * (half - .08)
  pane(k, sk.glass, s, x0 + bar, mid + .01, top, y1 - bar, .014)
  pane(k, sk.glass, s, mid - shift, x1 - bar - shift, top, y1 - bar, .028)
  k.box(metal(), mid, (top + y1) / 2, s * (HALF - .012), .018, y1 - top - bar, .014, alu)
  k.box(metal(), mid - shift, (top + y1) / 2, s * (HALF - .028), .018, y1 - top - bar, .012, alu)
  k.box(matte(), mid - shift + .035, (top + y1) / 2, s * (HALF - .036), .022, .05, .012, { color: RUBBER })
}

// The lower side panel between two stations, with wheel openings cut where an axle falls inside it.
function lowerPanel(k: Parts, sk: Skins, s: number, x0: number, x1: number) {
  const shape = new T.Shape(), a = Math.asin((H.skirt - HUB) / ARCH)
  shape.moveTo(x0, H.skirt)
  for (const x of axles) if (x > x0 && x < x1) {
    shape.lineTo(x - Math.cos(a) * ARCH, H.skirt)
    shape.absarc(x, HUB, ARCH, Math.PI - a, a, true)
  }
  shape.lineTo(x1, H.skirt); shape.lineTo(x1, H.sill1); shape.lineTo(x0, H.sill1)
  const g = new T.ExtrudeGeometry(shape, { depth: .04, bevelEnabled: false, curveSegments: 20 })
  k.add(g, sk.paint, { at: [0, 0, s > 0 ? HALF - .04 : -HALF], uv: liveryUV })
  // The polished beading over the skirt joint, broken at the wheel openings.
  const stops = [x0, ...axles.filter(x => x > x0 && x < x1).flatMap(x => [x - ARCH - .04, x + ARCH + .04]), x1]
  for (let i = 0; i < stops.length; i += 2)
    k.box(metal(), (stops[i] + stops[i + 1]) / 2, H.joint, s * (HALF + .004), stops[i + 1] - stops[i], .022, .012, { color: ALU })
}

// A pair of folding door leaves, glazed above a kick panel, with rubber where they meet.
function door(k: Parts, sk: Skins, x0: number, x1: number) {
  const z = HALF - .045, foot = .42, top = 2.2, mid = (x0 + x1) / 2
  k.box(sk.paint, mid, (top + H.head1) / 2, WALL, x1 - x0, H.head1 - top, .04, { uv: liveryUV })
  k.box(metal(), mid, foot - .03, HALF - .09, x1 - x0, .03, .2, { color: ALU })
  for (const [a, b] of [[x0 + .012, mid - .012], [mid + .012, x1 - .012]]) {
    const cx = (a + b) / 2, stile = .06
    for (const x of [a + stile / 2, b - stile / 2]) k.box(sk.paint, x, (foot + top) / 2, z, stile, top - foot, .034, { uv: liveryUV })
    for (const [y, h] of [[foot + .09, .18], [1.28, .12], [top - .04, .08]]) k.box(sk.paint, cx, y, z, b - a - stile * 2, h, .034, { uv: liveryUV })
    k.box(sk.paint, cx, .9, z - .008, b - a - stile * 2, .66, .014, { uv: liveryUV })
    pane(k, sk.glass, 1, a + stile, b - stile, 1.34, top - .08, .045)
    // A scuffed kick plate.
    k.box(metal(), cx, foot + .1, z + .019, b - a - .03, .16, .004, { color: '#8f908a' })
  }
  k.box(matte(), mid, (foot + top) / 2, z + .006, .03, top - foot, .04, { color: RUBBER })
  for (const x of [x0, x1]) k.box(matte(), x, (foot + top) / 2, z + .012, .016, top - foot, .05, { color: RUBBER })
}

// Louvres let into a panel: a frame and slanted slats. Faces +z or -z on a side, or +x at the back.
function louvres(k: Parts, x: number, y: number, z: number, w: number, h: number, back: boolean, s: number) {
  const n = Math.round(h / .06)
  for (let i = 0; i < n; i++) {
    const at = y - h / 2 + (i + .5) * h / n
    if (back) k.box(matte(), x, at, z, .03, .012, w, { color: '#1c1b19', turn: [0, 0, -.6] })
    else k.box(matte(), x, at, z, w, .012, .03, { color: '#1c1b19', turn: [s * .6, 0, 0] })
  }
  if (back) k.box(matte(), x - .012, y, z, .01, h + .03, w + .03, { color: '#0c0c0b' })
  else k.box(matte(), x, y, z - s * .012, w + .03, h + .03, .01, { color: '#0c0c0b' })
}

export function sides(k: Parts, sk: Skins) {
  const run = 2 * (END - POST)
  for (const s of [-1, 1]) {
    const cuts = s > 0 ? [-END + POST, ...doors.flat(), END - POST] : [-END + POST, END - POST]
    for (let i = 0; i < cuts.length; i += 2) lowerPanel(k, sk, s, cuts[i], cuts[i + 1])
    k.box(sk.paint, 0, (H.head1 + H.sill2) / 2, s * WALL, run, H.sill2 - H.head1, .04, { uv: liveryUV })
    k.box(sk.paint, 0, (H.head2 + H.cant) / 2, s * WALL, run, H.cant - H.head2, .04, { uv: liveryUV })
    k.box(metal(), 0, H.cant - .01, s * (HALF + .008), run, .03, .03, { color: ALU, round: .01 })
    for (const [y0, y1, lower] of [[H.sill1, H.head1, true], [H.sill2, H.head2, false]] as const) {
      pillars.forEach((x, i) => {
        // The end pillars run on to the corner posts.
        const from = i === 0 ? -END + POST : x - .05, to = i === 7 ? END - POST : x + .05
        k.box(sk.paint, (from + to) / 2, (y0 + y1) / 2, s * WALL, to - from, y1 - y0, .04, { uv: liveryUV })
        if (i === 7) return
        const x0 = x + .05, x1 = pillars[i + 1] - .05
        const isDoor = lower && s > 0 && (i === 0 || i === 3)
        if (lower && i === 6) {
          // The last lower bay is the engine room: a plain panel, with louvres in the skirt below it.
          k.box(sk.paint, (x0 + x1) / 2, (y0 + y1) / 2, s * WALL, x1 - x0, y1 - y0, .038, { uv: liveryUV })
          louvres(k, 3.9, 1.0, s * (HALF + .004), .8, .5, false, s)
        } else if (!isDoor) window(k, sk, s, x0, x1, y0 + .01, y1 - .01, [0, .7, 0, 0, 1, 0, .4, 0, 0, .85][(i * 3 + (lower ? 1 : 4) + (s > 0 ? 2 : 0)) % 10])
      })
    }
    // Wheel boxes: a dark liner over each wheel and a rubber lip round the opening.
    for (const x of axles) {
      k.add(new T.CylinderGeometry(ARCH, ARCH, .52, 22, 1, true, Math.PI / 2, Math.PI), matte(),
        { scale: [-1, 1, 1], turn: [Math.PI / 2, 0, 0], at: [x, HUB, s * (HALF - .28)], color: '#0e0e0d' })
      k.add(new T.TorusGeometry(ARCH, .018, 6, 28, Math.PI), matte(), { at: [x, HUB, s * (HALF + .002)], color: RUBBER })
      k.box(matte(), x + ARCH + .1, .36, s * (HALF - .19), .014, .3, .3, { color: RUBBER })
    }
    // The advert board in its frame between the decks: A toward the city pavement, B toward the estate.
    const board = s < 0 ? cells.advertA : cells.advertB, bx = -.6, by = (H.head1 + H.sill2) / 2
    k.card(sk.letters, 4.6, .6, { at: [bx, by, s * (HALF + .007)], turn: facing(s), cell: board })
    for (const y of [by - .31, by + .31]) k.box(metal(), bx, y, s * (HALF + .008), 4.66, .022, .016, { color: ALU })
    for (const x of [bx - 2.32, bx + 2.32]) k.box(metal(), x, by, s * (HALF + .008), .022, .6, .016, { color: ALU })
    // Transfers on the lower panels.
    k.card(sk.letters, s > 0 ? 1.3 : 2.2, s > 0 ? .071 : .12, { at: [s > 0 ? -1.3 : -.1, .76, s * (HALF + .003)], turn: facing(s), cell: cells.legal })
    k.card(sk.letters, 1.1, .236, { at: [s > 0 ? -1.32 : .2, 1.24, s * (HALF + .003)], turn: facing(s), cell: cells.seats })
    k.card(sk.letters, .3, .1, { at: [s > 0 ? -2.95 : -4.05, 1.33, s * (HALF + .003)], turn: facing(s), cell: cells.fleet })
    // Side lamps and the round filler cap on the off side.
    k.box(gloss(), 3.3, 1.2, s * (HALF + .008), .09, .05, .02, { color: '#c8741c', round: .01 })
    if (s < 0) k.rod(metal(), [1.5, .8, -HALF + .01], [1.5, .8, -HALF - .012], .06, { color: '#8d8e88', sides: 16 })
  }
  for (const [x0, x1] of doors) door(k, sk, x0, x1)
  // Notices over the doors and the side route blind beside the entrance.
  k.card(sk.letters, .3, .2, { at: [-3.88, 2.44, HALF + .004], cell: cells.enter })
  k.card(sk.letters, .3, .2, { at: [.82, 1.24, HALF + .004], cell: cells.exit })
  k.box(matte(), -3.3, 2.63, HALF + .003, .4, .46, .012, { color: RUBBER })
  k.card(sk.letters, .34, .38, { at: [-3.3, 2.63, HALF + .011], cell: cells.route })
  // Round corner posts close the four corners.
  const corners: [number, number, number][] = [[-1, 1, 1.5], [-1, -1, 1], [1, -1, .5], [1, 1, 0]]
  for (const [e, s, start] of corners)
    k.add(new T.CylinderGeometry(POST, POST, H.cant - H.skirt, 8, 1, true, start * Math.PI, Math.PI / 2), sk.paint,
      { at: [e * (END - POST), (H.cant + H.skirt) / 2, s * (HALF - POST)], uv: p => [.3 + p.z * .02, p.y / H.top] })
}

// The flat front: bumper, lamps, the two-piece screen, the blind box and the upper deck front windows.
export function front(k: Parts, sk: Skins) {
  const x = -END, wide = 2 * (HALF - POST), screen = 1.3
  const panel = (y0: number, y1: number, z = 0, w = wide) => k.box(sk.paint, x + .02, (y0 + y1) / 2, z, .04, y1 - y0, w, { uv: liveryUV })
  panel(H.skirt, screen); panel(H.head1, H.sill2); panel(H.head2, H.cant)
  for (const [y0, y1] of [[screen, H.head1], [H.sill2, H.head2]]) {
    const glassAt = x + .018, mid = (y0 + y1) / 2
    for (const s of [-1, 1]) {
      const z0 = s * .035, z1 = s * (HALF - POST - .01)
      k.quad(sk.glass, [glassAt, y0 + .03, z0], [glassAt, y0 + .03, z1], [glassAt, y1 - .03, z1], [glassAt, y1 - .03, z0], { cell: [s + 1.3, 0, s + 2.2, 1] })
      for (const y of [y0 + .02, y1 - .02]) k.box(metal(), x + .004, y, (z0 + z1) / 2, .03, .03, Math.abs(z1 - z0), { color: ALU })
      k.box(metal(), x + .004, mid, z1 - s * .012, .03, y1 - y0 - .06, .026, { color: ALU })
    }
    k.box(sk.paint, x + .02, mid, 0, .042, y1 - y0, .07, { uv: liveryUV })
  }
  // The blind box, glazed, with its linen behind the glass.
  const by = (H.head1 + H.sill2) / 2
  k.box(matte(), x - .002, by, 0, .02, .53, 1.74, { color: '#0b0b0a' })
  k.card(sk.letters, 1.6, .45, { at: [x - .014, by, 0], turn: [0, -Math.PI / 2, 0], cell: cells.blind })
  k.quad(sk.glass, [x - .024, by - .24, .82], [x - .024, by - .24, -.82], [x - .024, by + .24, -.82], [x - .024, by + .24, .82])
  for (const y of [by - .255, by + .255]) k.box(metal(), x - .016, y, 0, .034, .03, 1.76, { color: ALU })
  for (const z of [-.865, .865]) k.box(metal(), x - .016, by, z, .034, .54, .03, { color: ALU })
  // Twin headlamps each side, indicators, a slatted vent, the badge, the plate and the bumper.
  for (const s of [-1, 1]) {
    // Each lamp: a chrome rim, a painted fluted lens set back in it and a clear dome of glass over the lens.
    for (const z of [.72, .98]) {
      const lamp: [number, number, number] = [x + .012, .95, s * z]
      k.lathe(metal(), [[.106, 0], [.106, .034], [.1, .046], [.09, .046], [.085, .032]], { turn: [0, 0, Math.PI / 2], at: lamp, color: '#c9cac3', sides: 24 })
      k.add(new T.CircleGeometry(.086, 24), sk.letters, { turn: [0, -Math.PI / 2, 0], at: [x - .019, .95, s * z], cell: cells.lens })
      k.add(new T.SphereGeometry(.085, 16, 4, 0, Math.PI * 2, 0, Math.PI / 2), sk.glass, { scale: [1, .22, 1], turn: [0, 0, Math.PI / 2], at: [x - .021, .95, s * z] })
    }
    for (const [y, tall, wide2] of [[1.19, .075, .13], [.7, .06, .1]]) k.box(matte(), x - .002, y, s * (y > 1 ? 1.0 : 1.02), .024, tall + .016, wide2 + .016, { color: RUBBER, round: .012 })
    k.box(gloss(), x - .008, 1.19, s * 1.0, .03, .075, .13, { color: '#d17a1c', round: .012 })
    k.box(gloss(), x - .008, .7, s * 1.02, .03, .06, .1, { color: '#e4e1d2', round: .012 })
    // Mirrors on bent arms and a wiper for each half of the screen.
    k.pipe(metal(), [[x + .02, 2.22, s * (HALF - .04)], [x - .2, 2.2, s * (HALF + .12)], [x - .26, 2.06, s * (HALF + .2)]], .013, { color: '#8a8b86' })
    // The mirror head: a dished black back, a rubber lip and the glass facing back down the side of the bus.
    k.box(matte(), x - .27, 1.92, s * (HALF + .21), .035, .34, .19, { color: IRON, round: .017 })
    k.card(sk.letters, .158, .308, { at: [x - .2515, 1.92, s * (HALF + .21)], turn: [0, Math.PI / 2, 0], cell: cells.mirror })
    k.rod(metal(), [x - .262, 2.05, s * (HALF + .21)], [x - .262, 2.085, s * (HALF + .21)], .017, { color: '#8a8b86' })
    k.rod(matte(), [x - .02, screen + .04, s * .62 - .2], [x - .03, screen + .62, s * .62 + .12], .008, { color: RUBBER, sides: 5 })
    k.box(matte(), x - .03, screen + .62, s * .62 + .12, .012, .5, .016, { color: RUBBER, turn: [.25, 0, 0] })
  }
  for (let i = 0; i < 5; i++) k.box(matte(), x - .004, 1.0 + i * .045, 0, .016, .022, .62, { color: '#1c1b19' })
  k.card(sk.letters, .3, .094, { at: [x - .003, 1.24, 0], turn: [0, -Math.PI / 2, 0], cell: cells.maker })
  k.card(sk.letters, .5, .135, { at: [x - .004, .7, 0], turn: [0, -Math.PI / 2, 0], cell: cells.plateFront })
  k.card(sk.letters, .3, .1, { at: [x - .003, 1.19, -.6], turn: [0, -Math.PI / 2, 0], cell: cells.fleet })
  k.card(sk.letters, .1, .1, { at: [x + .03, screen + .13, .98], turn: [0, -Math.PI / 2, 0], cell: cells.disc })
  k.box(matte(), x - .04, .46, 0, .13, .2, 2 * HALF - .02, { color: IRON, round: .05 })
  k.box(metal(), x - .108, .47, 0, .006, .05, 2.1, { color: ALU })
}

// The back: engine cover with louvres, lamps, the rear blind, the board and the emergency window upstairs.
export function rear(k: Parts, sk: Skins) {
  const x = END, wide = 2 * (HALF - POST), turn: [number, number, number] = [0, Math.PI / 2, 0]
  const panel = (y0: number, y1: number, z = 0, w = wide) => k.box(sk.paint, x - .02, (y0 + y1) / 2, z, .04, y1 - y0, w, { uv: liveryUV })
  panel(H.skirt + .12, H.sill2); panel(H.head2, H.cant)
  for (const s of [-1, 1]) panel(H.sill2, H.head2, s * .96, wide / 2 - .79)
  // The engine door: a raised panel with its hinges, handle and louvres.
  k.box(sk.paint, x + .006, .98, 0, .02, .84, 1.9, { uv: liveryUV, round: .008 })
  louvres(k, x + .02, .98, 0, 1.5, .5, true, 1)
  for (const z of [-.8, .8]) k.box(metal(), x + .018, 1.42, z, .012, .03, .12, { color: '#77786f' })
  k.box(metal(), x + .022, .62, 0, .016, .03, .14, { color: ALU })
  // Upper deck emergency window.
  const g = x - .018
  k.quad(sk.glass, [g, H.sill2 + .03, .76], [g, H.sill2 + .03, -.76], [g, H.head2 - .03, -.76], [g, H.head2 - .03, .76], { cell: [.4, 0, 1.7, 1] })
  for (const y of [H.sill2 + .02, H.head2 - .02]) k.box(metal(), x - .004, y, 0, .03, .03, 1.56, { color: ALU })
  for (const z of [-.775, .775]) k.box(metal(), x - .004, (H.sill2 + H.head2) / 2, z, .03, H.head2 - H.sill2 - .04, .03, { color: ALU })
  k.card(sk.letters, .42, .16, { at: [x - .03, H.sill2 + .14, 0], turn, cell: cells.emergency })
  k.box(gloss(), x + .004, H.sill2 + .4, .7, .02, .1, .03, { color: '#a2281d' })
  // Blind, board, plate and badge.
  k.box(matte(), x + .003, 1.9, .7, .012, .46, .4, { color: RUBBER })
  k.card(sk.letters, .34, .38, { at: [x + .011, 1.9, .7], turn, cell: cells.route })
  k.card(sk.letters, 2.0, .4, { at: [x + .004, 2.63, 0], turn, cell: cells.rear })
  for (const y of [2.42, 2.84]) k.box(metal(), x + .006, y, 0, .014, .02, 2.04, { color: ALU })
  k.card(sk.letters, .5, .135, { at: [x + .004, 1.62, -.45], turn, cell: cells.plateRear })
  k.card(sk.letters, .3, .094, { at: [x + .004, 1.9, -.45], turn, cell: cells.maker })
  k.card(sk.letters, .3, .1, { at: [x + .004, 2.14, -.45], turn, cell: cells.fleet })
  // Lamps in a column each side: indicator, tail, stop, and a reflector below.
  for (const s of [-1, 1]) {
    ;['#c8741c', '#9c1c16', '#8a1712'].forEach((color, i) => {
      k.rod(metal(), [x - .01, 1.78 - i * .19, s * 1.0], [x + .02, 1.78 - i * .19, s * 1.0], .078, { color: '#bfc0b9', sides: 18 })
      k.add(new T.SphereGeometry(.066, 16, 5, 0, Math.PI * 2, 0, Math.PI / 2), gloss(), { scale: [1, .45, 1], turn: [0, 0, -Math.PI / 2], at: [x + .02, 1.78 - i * .19, s * 1.0], color })
    })
    k.box(gloss(), x + .008, .62, s * .98, .02, .07, .16, { color: '#8a1712', round: .01 })
  }
  k.box(matte(), x + .04, .46, 0, .13, .2, 2 * HALF - .02, { color: IRON, round: .05 })
  k.rod(metal(), [4.2, .33, -.72], [4.9, .31, -.72], .04, { color: '#3a332b', sides: 10, open: true })
}

// The roof skin: flat across the crown, rolling down to the gutter, domed at both ends.
export function roof(k: Parts, sk: Skins) {
  const nx = 44, nz = 18, rise = H.roof - H.cant, dome = .6
  // Rows crowd toward the two ends, where the dome bends fastest.
  const xs = Array.from({ length: nx + 1 }, (_, i) => {
    const t = i / nx * 2 - 1
    return END * Math.sign(t) * (1 - (1 - Math.abs(t)) ** 1.8)
  })
  const zs = Array.from({ length: nz + 1 }, (_, j) => HALF * Math.sin((j / nz * 2 - 1) * Math.PI / 2))
  const high = (x: number, z: number) => {
    const d = Math.max(0, (Math.abs(x) - (END - dome)) / dome)
    return H.cant + rise * (1 - Math.abs(z / HALF) ** 3.4) ** (1 / 3.4) * (1 - d ** 3) ** (1 / 3)
  }
  const at: number[] = [], index: number[] = []
  for (const x of xs) for (const z of zs) at.push(x, high(x, z), z)
  for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) {
    const a = i * (nz + 1) + j, b = a + nz + 1
    index.push(a, a + 1, b + 1, a, b + 1, b)
  }
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.Float32BufferAttribute(at, 3))
  g.setIndex(index)
  g.computeVertexNormals()
  k.add(g, sk.paint, { uv: p => [p.x / LENGTH + .5, (H.cant + .06 + (p.y - H.cant) * .9) / H.top] })
  // Two lifting ventilators on the crown.
  for (const x of [-2.2, 1.6]) {
    k.box(sk.paint, x, H.roof + .012, 0, .72, .05, .62, { round: .02, uv: p => [p.x / LENGTH + .5, .93 + p.z * .01] })
    k.box(matte(), x, H.roof - .006, 0, .76, .02, .66, { color: RUBBER })
  }
}

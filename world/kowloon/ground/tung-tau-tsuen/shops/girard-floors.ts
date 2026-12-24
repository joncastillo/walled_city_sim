// The upper floors seen over the name boards in public/references/study-5.jpg (Greg Girard, 1987), on the three front
// bays where road-city4-boards.ts hangs that photograph's boards. The photograph's left block is bay 9, its centre
// and right block bay 8, and its corner block and right tower bay 7. Widths follow the photograph bay by bay; which
// floor of the game each part stands on is read from its height in the print, so floors are inferred, as are the
// backs of things, fixings and colours in shadow. Entry names in the comments are the photo list's ids.
import * as T from 'three'
import { about } from '../../../../../engine/tag'
import { tier } from '../../../../../engine/quality'
import { box, rod, wire } from '../../../../../engine/objects'
import { aged } from '../../../../../materials/oxidation'
import { potPlant } from '../../../../../components/household/balcony-things'
import { awning, balcony, bars, blind, casement, grille, hung, netting, pole, render, riser, weeps } from '../../../../../components/architecture/front-floor'
import { hangingBasket, olive, planter, shrub, trailing } from '../../../../../components/architecture/front-floor/plants'
import { bayCenter, bayWidth } from './plan'

type Cell = { x: number, y: number, z: number, bay: number, level: number }
type XYZ = [number, number, number]
// Cells these parts stand on, by bay and floor: the usual cage and wall front are left off them.
export const girardCells = new Set(['9:2', '9:3', '8:4', '8:6', '7:4', '7:5', '7:6'])

// A row of pots standing on a ledge or a shelf whose top is at y.
function pots(g: T.Group, x0: number, x1: number, y: number, z: number, n: number, seed: number, scale = 1) {
  // A phone has no memory to spare for potted plants this high up.
  if (tier === 'low') return
  for (let i = 0; i < n; i++) {
    const pot = potPlant((['leafy', 'leafy', 'onions', 'aloe'] as const)[(i * 7 + seed) % 4], seed * 31 + i)
    pot.position.set(x0 + (x1 - x0) * (i + .5) / n, y, z + (i % 3 - 1) * .012)
    pot.rotation.y = i * 2.1
    pot.scale.setScalar(scale * (.82 + (i * 37 % 10) / 30))
    g.add(pot)
  }
}

// ll-* and the top of wc-*: the barred balcony, the narrow projecting cage and the two-floor brown-panelled cage.
function leftUpper(g: T.Group) {
  // ll-balcony4-cage: thin pale and dark bars, brown inside.
  g.add(balcony({ x0: -1.54, x1: .08, depth: .7, seed: 931, front: '#77706a', sill: .46, rail: '#8d8c78', top: 1.98, style: 'bars', gap: .1, screen: '#4e3626', roof: '#6c655a' }))
  bars(g, -1.49, .03, .5, 1.96, .708, .31, aged('#3a342c'), { radius: .007 })
  // ll-balcony4-pots
  box(g, [-.68, .93, .775], [.7, .025, .17], aged('#4a3c2e'))
  for (const x of [-.98, -.38]) rod(g, [x, .925, .69], [x, .925, .83], .009, aged('#4a3c2e'), 6)
  pots(g, -1.0, -.36, .943, .775, 4, 5, .8)
  // ll-side-cage: a narrow cage standing further out, an orange-brown sheet inside it.
  const green = aged('#93a08a')
  box(g, [.232, .1, .45], [.2, .05, .9], aged('#4a4238'))
  box(g, [.232, .76, .72], [.17, 1.22, .012], aged('#9a6030'))
  bars(g, .142, .322, .12, 1.98, .888, .058, green, { rails: [.7, 1.4] })
  for (const x of [.142, .322]) for (const y of [.14, .7, 1.4, 1.96]) box(g, [x, y, .445], [.02, .02, .89], green)
  g.add(awning(.13, .35, 2.13, .02, 2.02, 1.0, '#6c655a', 933))
}

// wc-cage, wc-cage-roof, wc-blue-item, bl-balcony5-slab, bl-ladder-frame, jl-pole: one tall narrow cage over two floors.
function tallCage(g: T.Group, upper: boolean) {
  const x0 = .36, x1 = 1.45, depth = .62, green = aged('#9aab92'), wood = aged('#8a5c36')
  box(g, [(x0 + x1) / 2, .06, depth / 2], [x1 - x0, .12, depth], render('#6a6458', 11))
  box(g, [(x0 + x1) / 2, .06, depth + .006], [x1 - x0 + .02, .13, .016], aged('#4a4238'))
  for (const x of [x0 + .05, x1 - .05]) {
    box(g, [x, -.03, depth * .46], [.04, .056, depth * .9], aged('#4a4238'))
    box(g, [x, -.05, .012], [.08, .1, .02], aged('#4a4238'))
  }
  // Boards nailed across the lower half, one short, and a panel higher up.
  for (let y = .15, i = 0; y < .92; y += .132, i++) box(g, [(x0 + x1) / 2 + (i % 3 - 1) * .008, y + .065, depth - .05], [x1 - x0 - .07 - (i === 4 ? .22 : 0), .124, .022], i % 3 ? wood : aged('#73482c'))
  box(g, [x0 + .34, 1.5, depth - .07], [.5, .62, .018], aged('#a0662e'))
  bars(g, x0 + .02, x1 - .02, .12, 2.34, depth - .012, .105, green, { rails: [.94, 1.82] })
  for (const x of [x0 + .02, x1 - .02]) {
    for (let k = 1; k < 4; k++) rod(g, [x, .12, depth * k / 4], [x, 2.34, depth * k / 4], .008, green, 6)
    for (const y of [.14, .94, 1.82, 2.32]) box(g, [x, y, depth / 2 - .007], [.022, .022, depth - .02], green)
  }
  weeps(g, x0, x1, -.01, .4, depth - .04, upper ? 41 : 42)
  if (!upper) return
  // wc-cage-roof: the white tube rail capping it, on short legs.
  const white = render('#d8d5c8', 15)
  for (const z of [depth - .02, .1]) rod(g, [x0 - .03, 2.43, z], [x1 + .03, 2.43, z], .022, white, 10)
  for (const x of [x0 - .01, (x0 + x1) / 2, x1 + .01]) {
    rod(g, [x, 2.43, .1], [x, 2.43, depth - .02], .016, white, 8)
    rod(g, [x, 2.34, depth - .02], [x, 2.43, depth - .02], .012, white, 6)
  }
  // wc-blue-item: a pale blue enamel basin hung by its rim inside the bars.
  const enamel = new T.MeshStandardMaterial({ color: '#9fc0cc', roughness: .25, metalness: .2 })
  const basin = new T.Mesh(new T.LatheGeometry([[0, .045], [.085, .035], [.115, 0], [.132, -.004], [.13, .008]].map(([r, y]) => new T.Vector2(r, y)), 28), enamel)
  basin.rotation.x = -Math.PI / 2
  basin.position.set(1.14, 1.3, depth - .075)
  g.add(basin)
  wire(g, [[1.14, 1.43, depth - .075], [1.145, 1.62, depth - .03], [1.14, 1.82, depth - .012]], .003, '#4a463c')
}

// bay 9, floor 2: the foot of the tall cage, the slab edge and the ladder frame (bl-*).
function leftLower(g: T.Group) {
  g.add(balcony({ x0: -1.54, x1: -.34, depth: .56, seed: 917, front: '#6f7c72', sill: .5, rail: '#8a8d80', top: 1.9, style: 'bars', screen: '#5a5548', roof: '#6c655a' }))
  tallCage(g, false)
  // bl-ladder-frame: white-painted steel rungs standing off on two arms.
  const pale = aged('#c9c5b4')
  for (const x of [-.22, .08]) {
    rod(g, [x, .5, .66], [x, 2.02, .66], .018, pale, 8)
    for (const y of [.62, 1.86]) rod(g, [x, y, .006], [x, y, .66], .012, pale, 6)
  }
  for (let y = .6; y < 2; y += .2) rod(g, [-.22, y, .66], [.08, y, .66], .012, pale, 6)
}

function left(g: T.Group, level: number) {
  if (level === 2) return leftLower(g)
  leftUpper(g)
  tallCage(g, true)
  // bl-balcony5-slab: the grey-green slab edge under this floor, proud of the cages' own.
  box(g, [-.74, .05, .735], [1.58, .1, .05], render('#7d877a', 19))
  // jl-pole: a white tube crossing in front of both, a little out of level.
  g.add(pole([-.2, .28, .98], [.92, .42, .98], .024, '#d8d4c4', { back: .71 }))
}

// bay 8, floor 4: cm-*, rm-* and gp-*.
function centre(g: T.Group) {
  // cm-sunroom2 with cm-balcony2-front: a flat cream front, white rails and a grey-green sheet behind them.
  g.add(balcony({ x0: -1.54, x1: -.5, depth: .72, seed: 841, front: '#cfc5a6', sill: 1.02, rail: '#cfccbc', top: 2.12, style: 'bars', gap: .15, screen: '#8c9a86', roof: '#7a756a' }))
  // cm-sunroom2-cloth
  g.add(hung(-1.1, 1.78, .735, .22, .34, '#e6e2d4', 3))
  rod(g, [-1.3, 1.782, .73], [-.9, 1.782, .73], .006, aged('#8a846e'), 6)
  // cm-sunroom2-rightbars: a white barred side window on the return of the bay.
  g.add(casement(-.46, -.27, 1.04, 2.0, '#cfccbc', 843, { lights: 2 }))
  bars(g, -.47, -.26, 1.0, 2.04, .11, .06, aged('#d8d5c6'), { rails: [1.5], radius: .007 })
  for (const x of [-.47, -.26]) for (const y of [1.012, 2.028]) box(g, [x, y, .055], [.016, .016, .11], aged('#d8d5c6'))
  // cm-hanging-basket
  g.add(hangingBasket(-.82, .98, .8, 1.02, .56, 845, .72))
  // gp-caged-window-lower: white bars over a tall window, a rail across its foot.
  g.add(casement(-.2, .1, .14, 2.0, '#cfccbc', 847, { lights: 2 }))
  g.add(grille(-.23, .13, .12, 2.04, .15, '#d2cfc0', false))
  rod(g, [-.23, .62, .172], [.13, .62, .172], .018, aged('#d2cfc0'), 8)
  // rm-green-balcony-mid: a green concrete base under a white slat rail; rm-window-mid in the green wall behind.
  box(g, [.56, 1.36, .006], [.82, 1.96, .01], render('#6f9484', 21))
  g.add(casement(.42, .72, 1.32, 1.98, '#d0ccba', 849, { lights: 2 }))
  g.add(balcony({ x0: .16, x1: .84, depth: .76, seed: 851, front: '#5d8a75', sill: .52, rail: '#d4d1c2', top: 1.18, style: 'slats', gap: .085 }))
  // rm-bush-left and gp-creeper: a big olive bush in a high planter, growing out from the balcony.
  g.add(planter(-.02, .5, 1.43, .5, .82, '#8a5a40', false))
  for (const x of [.04, .44]) rod(g, [x, .12, .66], [x, 1.245, .66], .014, aged('#6a5440'), 6)
  g.add(shrub([.22, 1.38, .68], [.46, .9, .3], 620, 853, olive))
  // gp-lower-leaves: trailing below the green ledge.
  // They hang from a rod held out past the roof sheet of the cage below.
  g.add(trailing(-.04, .5, .1, 1.12, .6, 855))
  rod(g, [-.06, .09, 1.04], [.52, .09, 1.04], .012, aged('#4a3c2e'), 6)
  for (const x of [-.04, .5]) rod(g, [x, .05, .006], [x, .09, 1.04], .01, aged('#4a3c2e'), 6)
  // rm-green-balcony-right: a deep green slab front with its plants above.
  g.add(balcony({ x0: .9, x1: 1.55, depth: .74, seed: 857, front: '#4f7d68', sill: .62, rail: '#7fa08c', top: 1.2, style: 'bars' }))
  // rm-bush-right: the large shrub spilling over it.
  g.add(planter(1.0, 1.5, .94, .5, .7, '#6a5a48'))
  box(g, [1.22, .637, .86], [.6, .024, .19], aged('#4a3c2e'))
  pots(g, .94, 1.5, .649, .86, 3, 9, .9)
  g.add(shrub([1.22, .92, .62], [.36, 1.0, .34], 760, 859))
  g.add(trailing(.98, 1.48, .62, .97, .42, 861, ['#3d5a2e', '#4c6a34']))
  g.add(casement(1.0, 1.45, 1.1, 2.1, '#6f8a78', 863, { open: true, lights: 2 }))
}

// bay 8, floor 6: the rb-* things at the top of the print.
function top(g: T.Group) {
  // rb-pot-shelf-top
  const shelf = aged('#5a4232')
  box(g, [-.22, 1.62, .2], [.42, .03, .38], shelf)
  for (const x of [-.4, -.04]) rod(g, [x, 1.33, .006], [x, 1.605, .34], .011, shelf, 6)
  pots(g, -.43, -.01, 1.635, .23, 3, 13, .85)
  // rb-fence-top: a pale screen of upright metal slats about 1.3 m high, on its own slab.
  g.add(balcony({ x0: -.3, x1: 1.0, depth: .62, seed: 861, front: '#8d877a', sill: .24, rail: '#cac8ba', top: 1.52, style: 'slats', gap: .09, screen: '#3b403c' }))
  g.add(casement(-1.4, -.62, .9, 2.0, '#7a7a68', 862))
  // rb-ac-top: a window air conditioner above the fence.
  const shell = aged('#cfccc0')
  box(g, [.68, 2.02, .2], [.42, .3, .38], shell)
  for (let k = 0; k < 5; k++) box(g, [.68, 1.92 + k * .048, .394], [.34, .012, .006], '#4a4c46')
  for (const x of [.52, .84]) {
    box(g, [x, 1.854, .2], [.03, .026, .4], aged('#3f342a'))
    rod(g, [x, 1.62, .006], [x, 1.842, .34], .008, aged('#3f342a'), 6)
  }
  weeps(g, .48, .9, 1.83, .26, .004, 863, 6)
  // rb-window-top-right: a white-framed window behind a white grille, rb-awning-top-right sloping over it.
  g.add(casement(1.16, 1.48, .66, 1.6, '#d4d1c4', 865, { lights: 2 }))
  g.add(grille(1.13, 1.51, .62, 1.64, .13, '#d4d1c4', false))
  g.add(awning(.84, 1.56, 2.3, .02, 1.98, .86, '#45423c', 867, true))
  // rb-top-wires: aerial rods and the leads bundled to them.
  const iron = aged('#38342c')
  for (const [x, lean, h] of [[.56, -.05, 1.05], [.63, .04, .85], [.69, -.01, 1.2]]) {
    const tip: XYZ = [x + lean, 1.25 + h, .72]
    rod(g, [x, 1.25, .63], tip, .008, iron, 6)
    for (const d of [.04, .16]) rod(g, [tip[0] - .12, tip[1] - d, tip[2]], [tip[0] + .12, tip[1] - d, tip[2]], .004, iron, 5)
    wire(g, [[tip[0], tip[1] - .2, tip[2]], [x + .04, 1.65, .7], [x, 1.3, .64]], .0035)
  }
  box(g, [.625, 1.27, .627], [.2, .04, .04], iron)
}

// bay 7, floor 4: mr-*.
function corner(g: T.Group) {
  // mr-ornate-window: grey-green scroll iron, about 1.2 by 1.4 m.
  g.add(casement(-1.46, -.42, .5, 1.6, '#6f8274', 741, { lights: 4 }))
  g.add(grille(-1.53, -.36, .4, 1.74, .17, '#7d9282'))
  // mr-upper-window and mr-upper-window-r
  g.add(casement(-1.45, -1.18, 1.95, 2.34, '#4a4a40', 743, { lights: 2 }))
  bars(g, -1.46, -1.17, 1.92, 2.36, .1, .07, aged('#3c3a34'), { radius: .007 })
  for (const x of [-1.46, -1.17]) box(g, [x, 2.14, .05], [.016, .016, .1], aged('#3c3a34'))
  g.add(casement(-1.02, -.4, 1.95, 2.34, '#d0ccbc', 745, { lights: 3 }))
  // mr-wire-mesh: diamond netting in front of a window with a half-drawn blind.
  g.add(casement(-.16, .46, .5, 1.95, '#7a7a68', 747))
  g.add(blind(-.14, .44, 1.0, 1.98, .11, '#a8a290'))
  g.add(netting(-.21, .51, .46, 2.04, .2))
  // mr-white-poles
  for (const [y, z] of [[.3, .46], [.2, .56]]) g.add(pole([-.98, y, z], [.34, y + .02, z], .02, '#dad7ca'))
  g.add(casement(.58, .94, .7, 1.9, '#6f8a78', 749, { open: true, lights: 2 }))
}

// bay 7, floor 5: ct-*.
function cornerUpper(g: T.Group) {
  // ct-door-window: a dark barred door with green-white bars; ct-patterned-grille over it; ct-fanlight over that.
  g.add(casement(-1.44, -.78, .34, 1.62, '#6f8274', 751, { lights: 2 }))
  g.add(grille(-1.48, -.74, .3, 1.66, .12, '#c4d0bc', false))
  const iron = aged('#c2beae')
  bars(g, -1.48, -.74, 1.7, 1.94, .12, .25, iron, { radius: .007 })
  for (let x = -1.48; x < -.8; x += .123) for (const s of [1, -1]) rod(g, [x, 1.82 - s * .1, .128 + s * .004], [x + .12, 1.82 + s * .1, .128 + s * .004], .0055, iron, 5)
  for (let i = 0; i < 6; i++) {
    const ring = new T.Mesh(new T.TorusGeometry(.03, .005, 5, 16), iron)
    ring.position.set(-1.42 + i * .123, 1.82, .142)
    g.add(ring)
  }
  for (const x of [-1.48, -.74]) for (const y of [1.72, 1.92]) box(g, [x, y, .06], [.016, .016, .12], iron)
  g.add(casement(-1.44, -.78, 2.03, 2.4, '#cfccbc', 753, { lights: 2 }))
  // ct-awning-low: a long thin slab of an awning, dark with a pale edge.
  box(g, [-.24, 1.96, .3], [.88, .05, .58], aged('#3f3c36'))
  box(g, [-.24, 1.96, .598], [.9, .068, .024], render('#b9b3a0', 23))
  for (const x of [-.64, .16]) rod(g, [x, 1.68, .006], [x, 1.935, .46], .012, aged('#3f3c36'), 6)
  weeps(g, -.6, .12, 1.92, .2, .002, 755, 10)
  g.add(casement(-.56, .2, .7, 1.6, '#77786a', 757))
  g.add(casement(.5, .94, .75, 1.85, '#8c5a3c', 759, { open: true }))
}

// bay 7, floor 6: the right tower's roof ledge, awning and long rail (ct-roof-ledge, rt-*).
function tower(g: T.Group) {
  // ct-roof-ledge: a dark tiled eave sloping out, its round tiles running down it.
  const slope = (x: number, t: number, lift = 0): XYZ => [x, 2.36 - .36 * t + lift, .02 + .52 * t]
  const tile = aged('#4a4844')
  const deck = box(g, [-.66, 2.18, .28], [.96, .04, .63], aged('#35332e'))
  deck.rotation.x = Math.atan2(.36, .52)
  for (let x = -1.1; x < -.2; x += .088) {
    for (let k = 0; k < 4; k++) rod(g, slope(x, k / 4, .03 + .012), slope(x, (k + 1) / 4 + .02, .03), .026, tile, 8)
    rod(g, slope(x, .99, .03), slope(x, 1.04, .028), .032, tile, 8)
  }
  box(g, [-.66, 1.955, .535], [.98, .05, .03], render('#8b8678', 13))
  for (const x of [-1.135, -.19]) rod(g, [x, 1.66, .006], [x, 1.985, .42], .014, aged('#3f3c36'), 6)
  g.add(casement(-1.0, -.34, .7, 1.66, '#6a6a5c', 761))
  // rt-awning-left: a dark corrugated sheet on struts.
  g.add(awning(-.16, .72, 1.98, .02, 1.66, .8, '#4a4640', 763, true))
  g.add(casement(-.04, .58, .5, 1.24, '#7a7a68', 765))
  // rt-diag-rail: a long white tube running up across the wall, clipped to it on stubs.
  const white = render('#d6d3c6', 15), a = new T.Vector3(.99, .2, .13), b = new T.Vector3(.77, 2.4, .13)
  rod(g, a.toArray() as XYZ, b.toArray() as XYZ, .026, white, 10)
  for (const t of [.08, .45, .82]) {
    const p = a.clone().lerp(b, t)
    rod(g, [p.x, p.y, .006], [p.x, p.y, p.z], .012, aged('#4a3f34'), 6)
    box(g, [p.x, p.y, .01], [.06, .06, .016], aged('#4a3f34'))
  }
}

// The wall fronts for the reserved cells, the poles, the rusted riser and the loose cables.
export function girardFloors(g: T.Group, cells: Cell[]) {
  const root = new T.Group()
  root.name = 'road-girard-floors'
  const cell = (bay: number, level: number) => cells.find(c => c.bay === bay && c.level === level)!
  // Set on a cell with x to the viewer's right and z out into the street.
  const on = (bay: number, level: number, build: (part: T.Group) => void) => {
    const c = cell(bay, level), part = new T.Group()
    part.position.set(c.x, c.y, c.z)
    part.rotation.y = Math.PI
    build(part)
    root.add(part)
    return part
  }
  on(9, 2, p => left(p, 2))
  on(9, 3, p => left(p, 3))
  on(8, 4, centre)
  on(8, 6, top)
  on(7, 4, corner)
  on(7, 5, cornerUpper)
  on(7, 6, tower)
  // ll-long-pole-upper and ll-long-pole-lower: two long pale poles tied across the left tower, clear of its cages.
  on(9, 4, p => p.add(pole([-1.575, .1, 1.14], [1.575, .2, 1.14], .024, '#cfc9b4')))
  on(9, 3, p => p.add(pole([-1.575, .12, 1.12], [1.575, .04, 1.12], .022, '#c2bba6')))
  // nx-rusty-shaft: up the right tower, from the fourth floor shown to under the seventh, ahead of its pipes.
  on(7, 4, p => p.add(riser(1.1, 1.52, .02, 8.0, .22, .5, 771)))
  // cables-general and cables-right: thin black runs sagging between arms at the bay edges, outside every cage.
  const edge = (bay: number, side: 1 | -1, level: number, up: number, out = 1.22): XYZ => {
    const c = cell(bay, level)
    return [c.x + side * (bayWidth / 2 - .005), c.y + up, c.z - out]
  }
  const run = (a: XYZ, b: XYZ, sag: number, thick: number) => {
    const at = (t: number): XYZ => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t - Math.sin(t * Math.PI) * sag, a[2] + (b[2] - a[2]) * t - Math.sin(t * Math.PI) * .03]
    wire(root, [0, .2, .4, .6, .8, 1].map(at), thick)
  }
  const ties = new Map<string, XYZ>()
  const runs: [number, 1 | -1, number, number, number, 1 | -1, number, number, number][] = [
    // bay, edge, floor, height; to bay, edge, floor, height; sag.
    [9, -1, 2, 2.2, 8, -1, 4, .4, .3], [9, -1, 3, 1.2, 9, 1, 2, 1.9, .42], [9, 1, 4, .9, 8, -1, 3, 1.6, .5],
    [8, 1, 3, 2.1, 8, -1, 4, 1.7, .26], [8, 1, 5, .3, 8, -1, 4, 2.2, .38], [8, 1, 6, 1.1, 8, -1, 5, .7, .55],
    [9, -1, 4, 2.0, 7, 1, 5, .5, .8], [8, -1, 6, 2.0, 9, -1, 5, 1.0, .3],
    [7, 1, 3, 2.0, 7, -1, 4, 1.9, .34], [7, 1, 5, 1.3, 7, -1, 4, .5, .48], [7, 1, 6, 1.8, 7, -1, 6, 1.0, .24],
    [7, -1, 5, 1.7, 6, -1, 4, 1.0, .52], [7, 1, 4, 2.3, 6, -1, 6, .2, .4], [7, -1, 3, 1.4, 6, -1, 3, 2.3, .28],
  ]
  for (const [i, [b0, s0, l0, u0, b1, s1, l1, u1, sag]] of runs.entries()) {
    const a = edge(b0, s0, l0, u0, 1.2 + i % 4 * .028), b = edge(b1, s1, l1, u1, 1.2 + (i + 2) % 4 * .028)
    run(a, b, sag, i % 5 ? .0055 : .009)
    for (const [bay, level, p] of [[b0, l0, a], [b1, l1, b]] as [number, number, XYZ][]) {
      ties.set(p.join(), [p[0], p[1], cell(bay, level).z])
      // A porcelain bobbin where the run is tied off.
      rod(root, [p[0], p[1] - .025, p[2]], [p[0], p[1] + .025, p[2]], .018, '#d9d5c6', 8)
    }
  }
  const arm = aged('#4a3f34')
  for (const [key, foot] of ties) {
    const p = key.split(',').map(Number) as XYZ
    rod(root, foot, [p[0], p[1] - .02, p[2]], .009, arm, 6)
    box(root, [foot[0], foot[1], foot[2] - .009], [.05, .09, .016], arm)
  }
  about(g, 'road-walled-city-block', () => { g.add(root) })
}

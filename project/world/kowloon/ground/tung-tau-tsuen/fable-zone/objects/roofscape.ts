import * as T from 'three'
import { zone } from '../plan'
import { drape, Kit, type XYZ } from './lot-7-kit'
import { cloth, iron, matte } from './lot-7-paint'
import { aerial, cable, drop, hung, type Aerial, type Ledge } from './roofscape-aerials'
import { boards, BOARDS } from './roofscape-paint'
import { bambooStack, bricks, bucket, ladder, mark, oilDrum, onRoof, pigeon, pigeonLoft, planks, screen, shack, stool, tank, tinPlant, washLine } from './roofscape-parts'

// The roofscape of the nine lots of the Fable zone: what was added to the roofs after the lots were built.
// Origin: the west front corner of lot 1 on the pavement. Lot n starts at x (n-1) * 3.1; roofs go back 8 m to +z.
// Each lot file already puts a parapet, one hut, one tank and three to five aerials on its roof. This object
// leaves those alone and builds round them: more shacks, tanks on tall frames, the aerial forest with its leads
// down the front, a pigeon loft, washing, plants in tins, ladders from roof to roof and the lumber kept up there.
// Nothing here is recorded for these lots. The kinds of thing follow the brief; every placement is invented.
// Preview: ?preview=fable&object=roofscape&view=front (or side, close, top).
const W = zone.lotWidth

// The roof slab of each lot above the pavement, the height of its front coping above that, and how far the
// coping stands out (z). The lots do not all count the ground floor the same way, and some have a screed on the
// slab, so these were measured on the built lots (a ray dropped on each roof and coping, 2026-12-24) and not
// worked out from storeys. If a lot changes its height, measure again.
const ROOFS: { y: number, cop: number, edge: number }[] = [
  { y: 33.12, cop: 1.0, edge: -.04 }, { y: 35.84, cop: 1.0, edge: -.04 }, { y: 30.412, cop: 1.0, edge: -.03 },
  { y: 38.572, cop: 1.0, edge: -.05 }, { y: 33.12, cop: 1.01, edge: -.03 }, { y: 30.4, cop: 1.02, edge: -.03 },
  { y: 33.18, cop: .89, edge: -.025 }, { y: 27.74, cop: .89, edge: -.025 }, { y: 24.96, cop: 1.01, edge: .02 },
]
// The string courses of lots 7 and 8 under their roofs: 12 cm bands, 8 cm proud, one a storey.
const BANDS: Ledge[] = [0, 1, 2, 3].map(i => [2.88 + i * zone.storey, 3.0 + i * zone.storey, .08])

// One roof to build on: the kit, the lot's west edge and its heights.
type Roof = { k: Kit, x: number, y: number, cop: number, edge: number, n: number }
type Pole = [x: number, z: number, high: number, pole: Aerial['pole'], more?: Partial<Aerial>]

// Where a roof's leads go down the front: x in the lot, how many metres, the wall's face there (z) and the
// ledges on the way. Each was chosen on the built lot as a strip of wall with no cage, sign or balcony in front.
type Down = { x: number, long: number, face?: number, ledges?: Ledge[] }

// Aerials standing just inside the front parapet and tied to it. Their leads go over the coping and gather to
// drop down the front; with no `down` they lie coiled on the roof.
function parapetAerials(r: Roof, poles: Pole[], down?: Down) {
  const top = r.y + r.cop + .075, low: XYZ | undefined = down && [r.x + down.x, r.y + .12, down.face ?? 0]
  poles.forEach(([x, z, high, pole, more], i) => {
    const lead: XYZ[] = low
      ? [[r.x + x, top - .04, z - .05], [r.x + x, top - .03, r.edge + .08], [r.x + x, top - .08, r.edge - .016], [r.x + x + (down!.x - x) * .4, r.y + r.cop * .5 - i * .03, r.edge > 0 ? r.edge - .012 : -.016], [low[0] + (i - 1) * .013, low[1] + .2, Math.min(low[2], r.edge > 0 ? 0 : -.008) - .008], [low[0] + (i - 1) * .013, low[1], low[2] - .008]]
      : [[r.x + x + .2, r.y + .02, z + .5], [r.x + x + .5, r.y + .02, z + .7], [r.x + x + .3, r.y + .03, z + .9]]
    aerial(r.k, [r.x + x, r.y + .012, z], { pole, high, lead, ...more }, r.n * 100 + i)
    mark(r.k, r.x + x, r.y, z, .24, .24, 'round')
  })
  if (low) drop(r.k, low, down!.long, Math.max(3, poles.length), r.n * 7 + 1, down!.x < W / 2 ? 1 : -1, down!.ledges)
}

// Other aerials about the roof: [x, z, height of the foot above the roof, height of the pole, kind of pole].
function aerials(r: Roof, list: [number, number, number, number, Aerial['pole'], Partial<Aerial>?][]) {
  list.forEach(([x, z, up, high, pole, more], i) => {
    aerial(r.k, [r.x + x, r.y + up + .012, z], { pole, high, guys: [[r.x + x + .8, r.y + up + .02, z + .7]], ...more }, r.n * 100 + 50 + i)
    // Only a pole that stands on the slab marks it; some stand on a deck or a shack.
    if (!up) mark(r.k, r.x + x, r.y, z, .26, .26, 'round')
  })
}

// Tins of plants along the front coping at the given x, and (for the corner lot) along a side coping at given z.
function tins(r: Roof, xs: number[], z = .07) { xs.forEach((x, i) => tinPlant(r.k, r.x + x, r.y + r.cop + .012, z + (i % 3) * .012, r.n * 31 + i)) }

// A bamboo of washing pushed out over the street from the coping, its inner end tied down on the roof.
function outPole(r: Roof, x: number, seed: number, dir: [number, number] = [0, -1], reach = 1.08) {
  const y = r.y + r.cop + .03, at: XYZ = dir[0] ? [r.x + W - .06, y, x] : [r.x + x, y, r.edge + .05]
  const inner: XYZ = [at[0] - dir[0] * .55, y - .04, at[2] - dir[1] * .55], lip: XYZ = [at[0] + dir[0] * .12, y + .008, at[2] + dir[1] * .12]
  r.k.pipe(matte(), [inner, lip], .017, ['#8f8468', '#b9a56c'], 6)
  r.k.bar(iron(), inner[0], y - .3, inner[2], .012, .55, .012, '#4a4640')
  washLine(r.k, lip, [at[0] + dir[0] * reach, y + .07, at[2] + dir[1] * reach], seed, { pole: true, fill: .95 })
}

// A washing line between two posts on the roof.
function line(r: Roof, a: [number, number], b: [number, number], high: number, seed: number) {
  for (const [x, z] of [a, b]) {
    r.k.pipe(iron(), [[r.x + x, r.y, z], [r.x + x, r.y + high + .1, z]], .018, ['#6a5444', '#8b8a84'], 6)
    mark(r.k, r.x + x, r.y, z, .22, .22, 'round')
    mark(r.k, r.x + x, r.y, z + .05, .4, .46, 'blot', '#6a3c20', 1)
  }
  washLine(r.k, [r.x + a[0], r.y + high, a[1]], [r.x + b[0], r.y + high + .03, b[1]], seed)
}

// A deck on four tall legs, to carry a tank over a hut: braced angle iron with boards across.
function platform(r: Roof, x0: number, x1: number, z0: number, z1: number, high: number) {
  const I = iron(), k = r.k, rust = '#6e4a34'
  for (const x of [x0, x1]) for (const z of [z0, z1]) k.bar(I, r.x + x, r.y + high / 2, z, .05, high, .05, rust)
  for (const z of [z0, z1]) { k.bar(I, r.x + (x0 + x1) / 2, r.y + high - .03, z, x1 - x0, .06, .05, rust); k.strut(I, [r.x + x0, r.y + high * .55, z], [r.x + x0 + .7, r.y + high - .05, z], .035, .008, rust); k.strut(I, [r.x + x1, r.y + high * .55, z], [r.x + x1 - .7, r.y + high - .05, z], .035, .008, rust) }
  for (const x of [x0, x1]) { k.bar(I, r.x + x, r.y + high - .03, (z0 + z1) / 2, .05, .06, z1 - z0, rust); k.strut(I, [r.x + x, r.y + .1, z0], [r.x + x, r.y + high * .5, z1], .008, .035, rust) }
  k.block(boards(), r.x + (x0 + x1) / 2, r.y + high + .016, (z0 + z1) / 2, x1 - x0 + .1, .032, z1 - z0 + .1, ['#6f6658', '#8c8274'], [BOARDS.wide, BOARDS.long])
}

// The nine roofs, west to east. Positions inside each are in the lot's own x.
const build9: ((r: Roof) => void)[] = [
  // Lot 1: tank on a tall frame and a store shed at the back; washing pushed out over the street.
  r => {
    parapetAerials(r, [[.14, .26, 5.2, 'bamboo'], [1.05, .24, 3.4, 'steel'], [2.25, .26, 4.5, 'bamboo', { twin: true }]], { x: .045, long: 10, face: -.06 })
    tins(r, [.36, .62, .86, 1.3, 1.56, 2.78])
    outPole(r, 1.92, 11); outPole(r, 2.5, 12)
    tank(r.k, r.x + 1.45, r.y, 5.3, { legs: 2.4, size: 1.1, round: true, seed: 1, to: [[r.x + .35, r.y + .08, 4.5], [r.x + .12, r.y + .08, 1]] })
    shack(r.k, { x0: r.x + .25, x1: r.x + 2.05, z0: 6.3, z1: 7.85, y: r.y, high: 2.05, seed: 101, timber: 'f' })
    line(r, [2.85, 3.9], [2.85, 7.5], 1.9, 13)
    bricks(r.k, r.x + .45, r.y, 4.6, 14); bambooStack(r.k, r.x + 2.45, r.y, 5.6, 2.6, Math.PI / 2, 15)
    aerials(r, [[.3, 6.0, 0, 5.0, 'steel'], [2.6, 7.7, 0, 4.2, 'bamboo']])
  },
  // Lot 2: a pressed steel tank on a deck that straddles the hut, a screen of sheet along the west edge.
  r => {
    parapetAerials(r, [[.1, .3, 3.0, 'steel', { small: true }], [1.2, .24, 4.2, 'steel', { twin: true }], [2.55, .24, 5.6, 'bamboo']], { x: 3.055, long: 12 })
    tins(r, [.5, .76, 1.5, 1.76, 2.2, 2.86])
    outPole(r, 1.0, 22)
    platform(r, .735, 3.074, 1.08, 3.98, 2.66)
    tank(r.k, r.x + 1.95, r.y + 2.69, 2.5, { legs: .3, size: 1.5, deep: 1.2, seed: 2, to: [[r.x + 3.0, r.y + 2.6, 1.2], [r.x + 3.0, r.y + .1, 1.15]] })
    oilDrum(r.k, r.x + 1.1, r.y + 2.69, 3.5, 2)
    aerials(r, [[.85, 1.2, 2.7, 3.0, 'steel'], [2.9, 3.85, 2.7, 3.8, 'bamboo']])
    screen(r.k, [r.x + .06, 3.3], [r.x + .06, .3], r.y, 1.95, 21)
    shack(r.k, { x0: r.x + 1.2, x1: r.x + 2.95, z0: 5.2, z1: 7.8, y: r.y, high: 2.1, seed: 201, door: 'west', flue: true })
    bricks(r.k, r.x + .45, r.y, 5.7, 24); stool(r.k, r.x + .7, r.y, 6.6, 1); bucket(r.k, r.x + .5, r.y, 7.2, 2)
  },
  // Lot 3: the low roof between two tall neighbours. Long bamboos to lift its aerials out of the gap.
  r => {
    parapetAerials(r, [[.9, .28, 6.2, 'bamboo'], [1.75, .28, 4.0, 'steel']])
    tins(r, [.3, .56, 1.2, 1.46, 2.1, 2.36, 2.72])
    aerials(r, [[2.78, 3.2, 0, 6.6, 'bamboo', { twin: true }], [.32, 4.1, 0, 5.2, 'steel']])
    line(r, [.32, 6.95], [2.8, 6.95], 1.9, 33)
    bambooStack(r.k, r.x + 1.4, r.y, 7.6, 2.2, 0, 34); oilDrum(r.k, r.x + .5, r.y, 6.3, 3); bucket(r.k, r.x + .7, r.y, 5.5, 3)
  },
  // Lot 4: the tallest roof. A mast of pipe with two arrays, guyed, and a store shed at the back.
  r => {
    parapetAerials(r, [[.45, .28, 5.0, 'bamboo'], [2.2, .28, 3.6, 'steel'], [2.8, .3, 7.2, 'steel', { twin: true, lean: [.05, .08], guys: [[r.x + .3, r.y + r.cop, .2], [r.x + 2.8, r.y, 3.4], [r.x + 1.2, r.y, 1.6]] }]], { x: .03, long: 13, face: -.12 })
    tins(r, [.24, .9, 1.16, 1.62, 1.88])
    outPole(r, 1.39, 41)
    shack(r.k, { x0: r.x + .62, x1: r.x + 2.8, z0: 6.4, z1: 7.8, y: r.y, high: 2.0, seed: 401, timber: 'w' })
    aerials(r, [[.3, 7.4, 0, 4.4, 'steel'], [2.9, 6.1, 0, 5.4, 'bamboo']])
    stool(r.k, r.x + .5, r.y, 5.2, 2)
  },
  // Lot 5: a shack of two storeys at the back, the upper one reached by a ladder.
  r => {
    parapetAerials(r, [[1.1, .28, 5.4, 'bamboo'], [2.22, .28, 3.2, 'steel', { small: true }]], { x: 1.52, long: 13.2, face: -.04 })
    tins(r, [.8, 1.32, 2.4])
    outPole(r, .2, 51); outPole(r, .98, 52)
    shack(r.k, { x0: r.x + .3, x1: r.x + 2.7, z0: 4.3, z1: 7.3, y: r.y, high: 2.25, drop: .15, seed: 501, timber: 'f', door: 'front' })
    for (const z of [4.7, 5.7, 6.7]) r.k.bar(matte(), r.x + 1.1, r.y + 2.4, z, 1.9, .08, .06, '#6b5a48')
    shack(r.k, { x0: r.x + .3, x1: r.x + 1.9, z0: 4.6, z1: 6.8, y: r.y + 2.44, high: 1.9, drop: .3, seed: 502, door: 'east', timber: 'e', marks: false })
    ladder(r.k, [r.x + 2.35, r.y, 3.55], [r.x + 2.35, r.y + 2.5, 4.25], [1, 0], 5)
    aerials(r, [[2.9, 3.8, 0, 6.0, 'bamboo'], [.42, 4.75, 4.36, 2.6, 'steel', { guys: [] }]])
    oilDrum(r.k, r.x + 2.72, r.y, 7.6, 5); planks(r.k, r.x + 1.4, r.y, 7.65, 2.2, 0, 53)
  },
  // Lot 6: a round tank on a tall frame, a shed, and a ladder up to the next roof.
  r => {
    parapetAerials(r, [[1.0, .28, 4.8, 'bamboo'], [1.95, .28, 3.6, 'steel']])
    tins(r, [2.15, 2.82])
    outPole(r, .72, 61); outPole(r, 2.46, 62)
    tank(r.k, r.x + .85, r.y, 4.7, { legs: 2.6, size: 1.1, round: true, seed: 6, to: [[r.x + .2, r.y + .08, 3.6], [r.x + .14, r.y + .08, 2.2]] })
    shack(r.k, { x0: r.x + 1.35, x1: r.x + 2.95, z0: 5.5, z1: 7.8, y: r.y, high: 2.2, seed: 601, door: 'west' })
    ladder(r.k, [r.x + 2.1, r.y, 4.0], [r.x + 3.07, r.y + 3.7, 4.0], [0, 1], 6)
    aerials(r, [[.3, 3.4, 0, 6.0, 'bamboo'], [1.1, 7.5, 0, 5.4, 'bamboo', { twin: true }]])
    bricks(r.k, r.x + .4, r.y, 6.4, 64)
  },
  // Lot 7: the pigeon loft, on legs at the roof edge so the birds drop straight into the air over the road.
  r => {
    pigeonLoft(r.k, r.x + .22, r.x + 1.8, .22, 1.05, r.y, 1.12, 1.2, 7)
    for (let i = 0; i < 4; i++) pigeon(r.k, r.x + .5 + i * .37, r.y + r.cop + .012, .06 + (i % 2) * .04, 2.6 + i * .5, 70 + i)
    // The fancier's signal: a long bamboo with a rag, waved to bring the flock down.
    r.k.pipe(matte(), [[r.x + 1.9, r.y, .32], [r.x + 1.96, r.y + 4.4, .2]], .02, ['#8f8468', '#b9a56c'], 6)
    r.k.solid(cloth(), drape(.5, .34, 2, .05, 7).rotateZ(-.25).translate(r.x + 2.22, r.y + 4.38, .2), '#b8392e')
    parapetAerials(r, [[2.1, .28, 4.2, 'steel'], [2.86, .28, 5.6, 'bamboo', { twin: true }]], { x: 3.055, long: 11, ledges: BANDS })
    tins(r, [2.3, 2.56])
    shack(r.k, { x0: r.x + .25, x1: r.x + 2.0, z0: 4.3, z1: 7.2, y: r.y, high: 2.3, seed: 701, flue: true, timber: 'w', door: 'east' })
    line(r, [2.62, 3.8], [2.62, 7.5], 1.9, 73)
    bucket(r.k, r.x + 2.3, r.y, 3.7, 0); stool(r.k, r.x + 2.3, r.y, 4.6, 0)
    aerials(r, [[.32, 3.8, 0, 4.6, 'steel'], [2.3, 7.55, 0, 5.0, 'bamboo']])
  },
  // Lot 8: a pressed steel tank on a frame, a boarded shed, washing out over the street.
  r => {
    parapetAerials(r, [[.24, .28, 5.0, 'bamboo'], [1.15, .28, 2.8, 'steel', { small: true }], [1.62, .28, 3.8, 'steel']], { x: .03, long: 8, ledges: BANDS })
    tins(r, [.5, .74, 2.0, 2.26, 2.52, 2.82])
    outPole(r, .95, 81); outPole(r, 1.38, 82)
    tank(r.k, r.x + 2.2, r.y, 4.8, { legs: 2.2, size: 1.2, seed: 8, to: [[r.x + 2.8, r.y + .08, 3.9], [r.x + 2.84, r.y + .08, 2.6]] })
    shack(r.k, { x0: r.x + .2, x1: r.x + 1.5, z0: 4.4, z1: 7.4, y: r.y, high: 2.2, seed: 801, door: 'east', timber: 'e' })
    bricks(r.k, r.x + 2.3, r.y, 6.6, 84); bambooStack(r.k, r.x + 2.3, r.y, 7.45, 1.2, 0, 85)
    aerials(r, [[1.75, 7.6, 0, 6.0, 'bamboo'], [2.82, 3.5, 0, 4.4, 'steel']])
  },
  // Lot 9, the corner: tins along both copings, washing out over Tung Tsing Road, a ladder up to lot 8.
  r => {
    parapetAerials(r, [[.35, .36, 4.6, 'bamboo'], [1.75, .36, 3.5, 'steel'], [2.75, .36, 5.2, 'bamboo', { twin: true }]], { x: .12, long: 1.7 })
    tins(r, [.6, .82, 1.5, 2.1, 2.36], .15)
    ;[2.2, 2.5, 3.9, 5.8, 6.1, 7.2].forEach((z, i) => tinPlant(r.k, r.x + 3.02, r.y + r.cop + .012, z, 900 + i))
    outPole(r, 4.5, 91, [1, 0], .95); outPole(r, 4.95, 92, [1, 0], .95)
    tank(r.k, r.x + 2.2, r.y, 5.6, { legs: 2.4, size: 1.0, round: true, seed: 9, to: [[r.x + 2.85, r.y + .08, 6.4]] })
    shack(r.k, { x0: r.x + .25, x1: r.x + 1.6, z0: 6.1, z1: 7.8, y: r.y, high: 2.1, seed: 901, timber: 'f' })
    ladder(r.k, [r.x + 1.0, r.y, 4.0], [r.x + .17, r.y + 3.7, 4.0], [0, 1], 9)
    aerials(r, [[2.6, 7.5, 0, 4.8, 'bamboo'], [.4, 5.3, 0, 4.0, 'steel']])
    bucket(r.k, r.x + 1.5, r.y, 4.6, 1)
  },
]

// Leads slung from a high roof to a lower one: [lot, x, height above its roof, z] at each end, and the sag.
const SLUNG: [[number, number, number, number], [number, number, number, number], number][] = [
  [[1, .1, 1.0, 1.0], [0, 1.6, 2.3, 2.2], .5], [[1, 3.0, 1.0, .9], [2, 1.3, 2.3, 2.4], .7], [[3, .1, 1.0, 1.2], [2, 2.4, 1.2, .8], 1.1],
  [[3, 3.0, 1.0, 2.2], [4, 1.0, 2.3, 2.2], .8], [[4, 3.0, 1.0, .6], [5, 2.2, 2.0, 1.6], .4], [[6, .1, .95, 2.6], [5, 2.2, 2.0, 2.4], .5],
  [[6, 3.0, .95, 3.0], [7, 1.2, 2.1, 2.2], .8], [[7, 3.0, .95, 2.4], [8, 1.2, 2.3, 2.3], .5],
]

export function build(): T.Object3D {
  const k = new Kit()
  ROOFS.forEach((roof, n) => {
    // Marks stop at the edges of this roof: the next roof is higher or lower.
    onRoof(n * W + .01, (n + 1) * W - .01, .02, 7.99)
    build9[n]({ k, x: n * W, n: n + 1, ...roof })
  })
  for (const [a, b, sag] of SLUNG) {
    const p: XYZ = [a[0] * W + a[1], ROOFS[a[0]].y + a[2], a[3]], q: XYZ = [b[0] * W + b[1], ROOFS[b[0]].y + b[2], b[3]]
    cable(k, hung(p, q, sag, 8), .0055)
    cable(k, hung([p[0], p[1], p[2] + .15], [q[0] + .2, q[1], q[2] + .3], sag * 1.4, 8), .0045)
  }
  const g = k.build()
  g.name = 'roofscape'
  return g
}

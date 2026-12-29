import * as T from 'three'
import { box, random, rod, wire } from '../../../../../../engine/objects'
import { about, tag } from '../../../../../../engine/tag'
import { tier } from '../../../../../../engine/quality'
import { canvasMap } from '../../../../../materials/canvas-map'
import { aged } from '../../../../../materials/oxidation'
import { wallFinish } from '../../../../../materials/wall-finish'
import { barredBalcony, paintedSteel } from '../../../../../components/architecture/barred-balcony'
import { enclosedBalcony } from '../../../../../components/architecture/enclosed-balcony'
import { framedWindow, type FramedWindow } from '../../../../../components/architecture/framed-window'
import { windowAircons } from '../../../../../components/household/window-aircon'
import { potPlant } from '../../../../../components/household/balcony-things'
import { plain, printed, worn } from '../../../../../components/household/cloth/print'
import { projectingBay, rackArm } from '../../../../../components/architecture/enclosed-bay'
import { shirtShape, trousersShape } from '../../../../../components/household/washing/garments'

// Seven front cells laid out as the upper floors in Greg Girard's 1987 photograph of this road
// (public/references/study-5.jpg): the dark caged balconies of the left block (bay 9), the cream centre block with
// its windows and coolers (bay 8) and the green boxed balcony of the right block (bay 7). Which bay and floor each
// thing takes is inferred: the photo's blocks are wider than the game's bays, so widths are squeezed. Each cell is
// built facing +z with x running from the photo's left to its right.
export const study5Cells = new Set(['7:2', '7:3', '8:1', '8:2', '8:3', '9:2', '9:3'])

type Cell = { x: number, y: number, z: number, bay: number, level: number }
const lettering = new URL('./textures/study5-canopy-lettering.webp', import.meta.url).href

export function study5Front(g: T.Group, cells: Cell[]) {
  const low = tier === 'low'
  const aircons = windowAircons(low)
  const builds: Record<string, (o: T.Group) => void> = {
    '9:2': o => cagedBalcony(o),
    '9:3': o => upperBalcony(o, aircons),
    '8:3': o => creamUpper(o, aircons),
    '8:2': o => creamLower(o, aircons),
    '8:1': o => shopLevel(o, aircons),
    '7:2': o => nookFloor(o),
    '7:3': o => greenBox(o),
  }
  for (const [key, build] of Object.entries(builds)) {
    const cell = cells.find(c => c.bay + ':' + c.level === key)
    if (!cell) continue
    const o = new T.Group()
    o.name = 'study5-' + key
    o.position.set(cell.x, cell.y, cell.z)
    o.rotation.y = Math.PI
    build(o)
    about(g, 'road-walled-city-block', () => { g.add(tag(o, 'road-walled-city-block')) })
  }
}

// ---- Small shared things -------------------------------------------------------------------------------------

const flats = new Map<string, T.MeshStandardMaterial>()
function flat(color: string, roughness = .85, metalness = 0) {
  const key = color + roughness + metalness
  let made = flats.get(key)
  if (!made) flats.set(key, made = new T.MeshStandardMaterial({ color, map: grime(), roughness, metalness }))
  return made
}
let soiled: T.Texture | undefined
function grime() {
  return soiled ??= canvasMap(128, 128, c => { c.fillStyle = '#efebe2'; c.fillRect(0, 0, 128, 128); worn(c, random(917), 128, 128) })
}

// A skin of render or board laid over part of the wall, a little proud of it.
function skin(o: T.Object3D, x0: number, x1: number, y0: number, y1: number, material: T.Material, z = .004) {
  box(o, [(x0 + x1) / 2, (y0 + y1) / 2, z], [x1 - x0, y1 - y0, .006], material)
}

let runs: T.Material | undefined
// Brown runs below a sill, a bracket or a cooler's drip.
function drip(o: T.Object3D, x: number, top: number, w: number, h: number, z = .0085) {
  runs ??= new T.MeshLambertMaterial({ transparent: true, depthWrite: false, map: canvasMap(128, 256, c => {
    const r = random(5119)
    for (let i = 0; i < 60; i++) {
      const x = 18 + r() * 92, long = 30 + r() * r() * 220, fade = c.createLinearGradient(0, 0, 0, long)
      fade.addColorStop(0, i % 3 ? 'rgba(52,40,26,.34)' : 'rgba(118,62,26,.4)')
      fade.addColorStop(1, 'rgba(52,40,26,0)')
      c.fillStyle = fade
      c.fillRect(x, 0, 1 + r() * r() * 9, long)
    }
  }) })
  const mesh = new T.Mesh(new T.PlaneGeometry(w, h), runs)
  mesh.position.set(x, top - h / 2, z)
  o.add(mesh)
}

function windowAt(o: T.Object3D, x: number, y: number, spec: FramedWindow, z = .006) {
  const made = framedWindow(spec)
  made.position.set(x, y, z)
  o.add(made)
  drip(o, x, y - spec.height / 2 - .13, spec.width, .5, z + .004)
}

// A window cooler on its two angle brackets; x, y is the middle of its case.
function cooler(o: T.Object3D, aircons: ReturnType<typeof windowAircons>, x: number, y: number, seed: number, wide = .72) {
  const unit = aircons(seed, 'used'), s = wide / .8
  unit.scale.set(s, s, s)
  unit.position.set(x, y, .2 * s + .014)
  o.add(unit)
  const iron = flat('#4a3426', .7, .5), h = .25 * s, d = .4 * s
  for (const side of [-1, 1]) {
    const bx = x + side * wide * .4
    box(o, [bx, y - h - .012, d / 2 + .02], [.028, .022, d], iron)
    rod(o, [bx, y - h - .28, .014], [bx, y - h - .02, d * .9], .01, iron, 6)
    box(o, [bx, y - h - .15, .012], [.035, .3, .012], iron)
  }
  drip(o, x + .08, y - h - .04, wide * .6, .8)
}

let shirt: T.BufferGeometry | undefined, trousers: T.BufferGeometry | undefined
// One pegged garment, hung from its top edge.
function garment(o: T.Object3D, x: number, top: number, z: number, w: number, h: number, color: string, kind: 'shirt' | 'trousers' = 'shirt', turn = 0) {
  shirt ??= shirtShape()
  trousers ??= trousersShape()
  const cloth = plain(color)
  const mesh = new T.Mesh(kind === 'shirt' ? shirt : trousers, cloth)
  mesh.scale.set(w, h, 1)
  mesh.position.set(x, top - h / 2, z)
  mesh.rotation.y = turn
  o.add(mesh)
  for (const s of [-.3, .3]) box(o, [x + s * w * Math.cos(turn), top, z], [.014, .045, .02], flat('#8a7450'))
}

function pots(o: T.Object3D, x0: number, x1: number, y: number, z: number, count: number, seed: number) {
  const r = random(seed)
  for (let i = 0; i < count; i++) {
    const x = x0 + (i + .5) * (x1 - x0) / count + (r() - .5) * .03
    if (tier === 'low') { box(o, [x, y + .07, z], [.13, .14, .13], flat('#8a4a30')); box(o, [x, y + .2, z], [.15, .13, .12], flat('#3f5a2e')); continue }
    const plant = potPlant((['leafy', 'leafy', 'aloe', 'onions'] as const)[Math.floor(r() * 4)], seed * 7 + i)
    plant.position.set(x, y, z)
    plant.rotation.y = r() * 6
    plant.scale.setScalar(.72 + r() * .2)
    o.add(plant)
  }
}

// ---- Left block: third floor cage and the balcony above it ---------------------------------------------------

function cagedBalcony(o: T.Group) {
  const w = 2.6, mid = -.28, d = .74
  // The dark boarded front behind the cage, with a door ajar.
  skin(o, mid - w / 2 + .03, mid + w / 2 - .03, .12, 2.42, paintedSteel('#46584c'))
  for (let x = mid - w / 2 + .12; x < mid + w / 2 - .06; x += .13) box(o, [x, 1.27, .012], [.022, 2.24, .01], flat('#1e2b25', .9))
  box(o, [-.95, 1.08, .022], [.72, 1.9, .008], flat('#0e1110', 1))
  const cage = barredBalcony({ width: w, depth: d, height: 2.3, gap: .1, paint: '#587867', roof: false, seed: 91 })
  cage.position.x = mid
  o.add(cage)
  // The plant shelf and its ten pots.
  box(o, [.18, 1.11, .45], [1.45, .03, .26], flat('#3e4a40'))
  for (const x of [-.5, .18, .86]) rod(o, [x, .122, .45], [x, 1.1, .45], .014, flat('#2e3a32', .7, .4), 6)
  pots(o, -.53, .89, 1.125, .46, 10, 311)
  // The inner railing of green slats.
  for (let x = -.3; x <= .9; x += .085) box(o, [x, .56, .61], [.034, .86, .012], paintedSteel('#86b294'))
  for (const y of [.3, .99]) box(o, [.3, y, .625], [1.24, .034, .012], paintedSteel('#6e9a80'))
  // Red-brown pots and roof tiles along the floor edge.
  const r = random(833)
  for (let x = -1.47; x < .92; x += .13) {
    const h = .08 + r() * .07
    const pot = new T.Mesh(new T.CylinderGeometry(.052, .038, h, 9), flat(['#8c3f2a', '#9a5034', '#713020'][Math.floor(r() * 3)], .9))
    pot.position.set(x, .122 + h / 2, d - .09)
    o.add(pot)
  }
  // A pale cloth over the front rail.
  garment(o, -.45, 1.08, d + .02, .24, .86, '#c4b59a', 'trousers')
  box(o, [-.45, 1.094, d], [.25, .022, .066], flat('#c4b59a', .95))
  sideCage(o, d)
  drip(o, mid, -.07, w * .9, .5, .07)
}

// The narrow cage that stands out further than its neighbour at the right end (wc-cage, ll-side-cage): pale green
// bars, orange-brown boards filling the lower part and the back above, a white tube capping it (wc-cage-roof) and a
// pale blue enamel plate hung inside (wc-blue-item). d is the main cage's depth.
function sideCage(o: T.Group, d: number) {
  const x0 = .57, x1 = 1.04, back = d + .03, front = d + .17, mid = (x0 + x1) / 2
  const green = paintedSteel('#a3c0a2'), white = flat('#d9d7cc', .5, .3), iron = flat('#4a3426', .7, .55)
  const boards = ['#7a4a2c', '#875634', '#6a3f27', '#7d5030']
  box(o, [mid, .09, (back + front) / 2 - .002], [x1 - x0 + .02, .06, front - back + .03], flat('#59645c', .75, .3))
  for (const x of [x0 + .05, x1 - .05]) rod(o, [x, -.2, .014], [x, .058, front - .03], .012, iron, 6)
  // Upright boards, each cut and faded on its own, with the gaps between them.
  const r = random(761)
  for (const [y0, y1, z] of [[.14, .86, front - .03], [1.5, 2.12, back + .012]] as const)
    for (let i = 0; i < 6; i++) {
      const top = y1 - r() * .03
      box(o, [x0 + .035 + i * .08, (y0 + top) / 2, z + r() * .004], [.074, top - y0, .014], aged(boards[Math.floor(r() * 4)]))
    }
  for (const y of [.22, .76]) box(o, [mid, y, front - .016], [x1 - x0 - .03, .028, .008], flat('#6d3a22', .85))
  for (let i = 0; i <= 7; i++) {
    const x = x0 + (x1 - x0) * i / 7
    rod(o, [x, .12, front], [x, 2.22, front], i % 7 ? .007 : .014, green, 7)
  }
  for (const x of [x0, x1]) {
    rod(o, [x, .12, back + .06], [x, 2.22, back + .06], .007, green, 7)
    for (const y of [.14, .9, 1.48, 2.2]) rod(o, [x, y, .014], [x, y, front], .009, green, 6)
  }
  for (const y of [.14, .9, 1.48, 2.2]) box(o, [mid, y, front + .009], [x1 - x0 + .02, .026, .01], green)
  // The white capping tube, a little proud on all sides.
  const top = 2.27
  rod(o, [x0 - .025, top, front + .03], [x1 + .025, top, front + .03], .022, white, 10)
  for (const x of [x0 - .01, x1 + .01]) {
    rod(o, [x, top, front + .03], [x, top + .02, .014], .018, white, 8)
    rod(o, [x, 2.2, front], [x, top, front + .03], .01, white, 6)
  }
  hangingPlate(o, mid + .02, front)
  // Stored things on the floor behind the boards' top.
  for (let i = 0; i < 3; i++) box(o, [x0 + .11 + i * .13, .12 + .48 + i % 2 * .06, back + .05], [.1, .96 + i % 2 * .12, .06],
    aged(['#6e5f46', '#4f4a3e', '#8f8a7a'][i]))
  drip(o, mid + .06, .06, x1 - x0, .3, front + .019)
}

// The pale blue item in study-5's side cage. The pressed section and chipped enamel are inferred.
function hangingPlate(o: T.Group, x: number, front: number) {
  // Follow the back out to the rolled lip, then return down the shoulder into the well.
  const section = [
    [0, -.009], [.047, -.009], [.053, -.008], [.059, -.005], [.072, .004], [.08, .007],
    [.087, .008], [.09, .008], [.092, .01], [.091, .013], [.088, .014],
    [.08, .011], [.071, .008], [.058, -.001], [.052, -.004], [.047, -.005], [0, -.005],
  ]
  const shape = new T.LatheGeometry(section.map(([r, depth]) => new T.Vector2(r, depth)), tier === 'low' ? 16 : 32)
  shape.normalizeNormals()
  const enamel = printed('study5-blue-plate', 256, 128, (c, r) => {
    c.fillStyle = '#a9c4d2'
    c.fillRect(0, 0, 256, 128)
    // Each step of the section takes eight rows. The dark border wraps around the lip.
    c.fillStyle = '#405e7b'
    c.fillRect(0, 48, 256, 32)
    worn(c, r, 256, 128, .35)
    for (let i = 0; i < 9; i++) {
      const u = 3 + r() * 250, v = 54 + r() * 20
      c.fillStyle = '#815338'
      c.beginPath()
      c.ellipse(u, v, .7 + r(), 1 + r() * 4, r() - .5, 0, Math.PI * 2)
      c.fill()
      c.fillStyle = '#302d2b'
      c.fillRect(u - .5, v - 1, 1, 2)
    }
  }, .24)
  const plate = new T.Mesh(shape, enamel)
  plate.rotation.x = Math.PI / 2
  const y = 1.2, z = front - .045
  plate.position.set(x, y, z)
  o.add(plate)
  // Keep the taut cord between the uprights and just clear of both the lip and the rail.
  rod(o, [x, y + .093, z + .01], [x, 1.466, front + .009], .002, flat('#55483a'), 6)
}

function upperBalcony(o: T.Group, aircons: ReturnType<typeof windowAircons>) {
  // Its slab, seen from the street, is the green edge over the cage below. This cell stands .24 back.
  skin(o, -1.5, .97, .12, 2.6, paintedSteel('#54685c'))
  for (const [x, w] of [[-.9, .85], [.3, .9]]) windowAt(o, x, 1.35, { width: w, height: 1.2, cols: 4, rows: 3, paint: '#6d7a6c', seed: 41 }, .012)
  const rail = barredBalcony({ width: 2.48, depth: .94, height: 1.02, gap: .11, paint: '#6c9280', roof: false, seed: 17 })
  rail.position.x = -.28
  o.add(rail)
  pots(o, -1.45, .95, .12, .82, 13, 577)
  // The iron cage carried up over the rail, its thin bars and two cross rails.
  const iron = paintedSteel('#587867'), front = .94
  for (let x = -1.5; x < .96; x += .175) rod(o, [x, 1.14, front], [x, 2.42, front], .007, iron, 6)
  for (const y of [1.78, 2.42]) box(o, [-.28, y, front + .011], [2.5, .026, .012], iron)
  for (const x of [-1.52, .96]) {
    rod(o, [x, 1.14, front], [x, 2.42, front], .014, iron, 8)
    rod(o, [x, 2.42, front], [x, 2.42, .012], .01, iron, 6)
  }
  // A plank of small pots wired along the top of the rail.
  box(o, [-.36, 1.157, front + .095], [2.2, .022, .15], flat('#3e4a40'))
  for (const x of [-1.35, -.36, .63]) rod(o, [x, .9, front + .012], [x, 1.146, front + .15], .008, iron, 5)
  pots(o, -1.42, .7, 1.17, front + .095, 11, 583)
  // Pale boards tied behind the bars toward the right.
  for (const [i, x] of [.08, .31, .55, .76].entries())
    box(o, [x, .7 + (i % 2) * .025, .905 - (i % 2) * .012], [.2 - (i % 3) * .015, .52, .008], flat(['#cfccbc', '#b9b8a8', '#d8d4c2', '#aeb0a2'][i], .9)).rotation.z = (i % 3 - 1) * .025
  // The end post stands above the cage with its knob, a pot on a bracket beside it.
  rod(o, [1.02, .1, front], [1.02, 2.5, front], .025, flat('#232b27', .6, .5), 10)
  const knob = new T.Mesh(new T.SphereGeometry(.045, 12, 9), flat('#232b27', .5, .6))
  knob.position.set(1.02, 2.53, front)
  o.add(knob)
  for (const y of [.14, 1.1]) rod(o, [1.02, y, front], [.96, y, front], .01, flat('#232b27', .6, .5), 6)
  box(o, [1.16, 1.3, front], [.22, .022, .18], flat('#4a3a2a', .9))
  rod(o, [1.02, 1.08, front], [1.2, 1.29, front], .009, flat('#4a3426', .7, .5), 5)
  pots(o, 1.1, 1.24, 1.311, front, 1, 591)
  // A rusty window cooler hung out on the cage at the left.
  const unit = aircons(47, 'used')
  unit.scale.setScalar(.72)
  unit.position.set(-1.22, 2.06, front + .165)
  o.add(unit)
  for (const x of [-1.42, -1.02]) {
    box(o, [x, 1.86, front + .15], [.026, .024, .3], flat('#4a3426', .7, .5))
    rod(o, [x, 1.62, front + .012], [x, 1.85, front + .27], .009, flat('#4a3426', .7, .5), 5)
  }
}

// ---- Centre block --------------------------------------------------------------------------------------------

const cream = () => wallFinish('exterior', 211, '#dfc397')

// The centre block's floor line: a shallow ledge on short beam ends, with the wires slung beneath it.
function ledge(o: T.Object3D, seed: number) {
  const r = random(seed), stone = wallFinish('exterior', 213, '#cdb48c')
  box(o, [-.23, .095, .14], [2.66, .07, .15], stone)
  for (let x = -1.45; x < 1.02; x += .24) box(o, [x + r() * .02, .035, .113], [.07, .06, .09], stone)
  drip(o, -.4 + r() * .3, .0, 1.5, .28, .075)
  wire(o, [[-1.55, .02 + r() * .05, .09], [-.55, -.09, .14], [.35, -.02, .11], [1.08, .06, .08]], .007, '#24221d')
}

// A bamboo or steel pole pushed out from a window on a stay, as all over this block in the photo.
function pole(o: T.Object3D, x: number, y: number, dx: number, out: number, color = '#8d7c58') {
  const iron = flat('#4a3426', .7, .5)
  rod(o, [x, y, .014], [x + dx, y + .06, out], .011, flat(color, .7), 6)
  rod(o, [x, y - .34, .014], [x + dx * .72, y + .033, out * .72], .007, iron, 5)
  box(o, [x, y - .34, .013], [.035, .07, .012], iron)
}

function creamUpper(o: T.Group, aircons: ReturnType<typeof windowAircons>) {
  skin(o, -1.58, 1.58, .11, 2.71, cream())
  ledge(o, 61)
  pole(o, -.85, 2.12, -.18, .85)
  pole(o, .72, 2.14, .2, .9, '#b4b2a8')
  // The cooler's supply and a telephone line run across the render.
  wire(o, [[-1.55, 2.46, .02], [-.6, 2.36, .024], [.5, 2.44, .02], [1.1, 2.2, .024]], .008, '#24221d')
  wire(o, [[-.93, 1.3, .03], [-.86, 1.9, .024], [-.7, 2.38, .024]], .006, '#d0ccbc')
  for (const [x, w] of [[-.9, .7], [.5, 1.0], [1.0, .5]]) drip(o, x, 2.69, w, .7, .009)
  // Window with open louvred shutters and bars.
  windowAt(o, -.02, 1.55, { width: .92, height: 1.28, cols: 2, rows: 4, paint: '#8f9683', seed: 5, bars: 8 })
  for (const s of [-1, 1]) {
    const shutter = new T.Group(), sw = .42, paint = paintedSteel('#76847a')
    shutter.position.set(-.02 + s * .53, 1.55, .085)
    shutter.rotation.y = -s * .34
    for (const e of [0, 1]) box(shutter, [s * (.018 + e * (sw - .036)), 0, 0], [.036, 1.3, .03], paint)
    for (const y of [-.632, 0, .632]) box(shutter, [s * sw / 2, y, 0], [sw - .072, .045, .028], paint)
    for (let y = -.58; y < .6; y += .062) {
      if (Math.abs(y) < .05) continue
      const slat = box(shutter, [s * sw / 2, y, 0], [sw - .072, .046, .007], paint)
      slat.rotation.x = .7
    }
    o.add(shutter)
  }
  // Two coolers, one over the other, left of the window.
  cooler(o, aircons, -1.22, 1.3, 61, .58)
  cooler(o, aircons, -1.22, .62, 17, .58)
  // The white steel arm to the right.
  const white = flat('#c9c6ba', .55, .35)
  box(o, [.98, 1.02, .41], [.034, .034, .8], white)
  rod(o, [.98, .55, .016], [.98, 1.0, .62], .014, white, 8)
  box(o, [.98, .77, .013], [.05, .62, .014], white)
  // The pale boxed guard beside the units.
  const pale = paintedSteel('#b9b7a6')
  box(o, [-.5, .45, .14], [.6, .46, .25], pale)
  for (let y = .28; y < .65; y += .06) box(o, [-.5, y, .269], [.54, .018, .008], flat('#6d6a5e', .7, .3))
  for (const x of [-.74, -.26]) rod(o, [x, .06, .014], [x, .22, .24], .011, flat('#4a3426', .7, .5), 6)
  // The rack and its tangle of rods under the window.
  const rusty = flat('#5a3e2a', .75, .55), r = random(41)
  for (const x of [-.14, .28, .72]) {
    box(o, [x, .66, .25], [.02, .02, .46], rusty)
    rod(o, [x, .28, .014], [x, .65, .42], .008, rusty, 6)
  }
  for (const z of [.14, .3, .45]) rod(o, [-.17, .678, z], [.78, .678, z], .008, rusty, 6)
  for (let i = 0; i < 9; i++) {
    const a = -.12 + r() * .8, z = .49 + i * .006
    rod(o, [a, .2 + r() * .5, z], [a + (r() - .5) * .9, .3 + r() * .45, z], .0045, flat(i % 3 ? '#4a4238' : '#8c8070', .6, .5), 5)
  }
  drip(o, .25, .5, 1.1, .4)
  garment(o, -.02, .668, .3, .24, .4, '#dedbd0')
  garment(o, .22, .668, .28, .14, .46, '#cfcdc2', 'trousers', .2)
}

function creamLower(o: T.Group, aircons: ReturnType<typeof windowAircons>) {
  skin(o, -1.58, 1.58, .11, 2.71, cream())
  ledge(o, 62)
  pole(o, -.18, .42, -.25, .72)
  garment(o, -1.27, .42, .2, .1, .2, '#d9d6cc', 'trousers')
  rod(o, [-1.48, .42, .2], [-1.06, .42, .2], .006, flat('#8a7450'), 5)
  for (const x of [-1.46, -1.08]) rod(o, [x, .42, .012], [x, .42, .2], .007, flat('#4a3426', .7, .5), 5)
  wire(o, [[-1.55, 2.5, .02], [-.3, 2.3, .03], [.62, 2.45, .02], [1.1, 2.36, .026]], .008, '#24221d')
  for (const [x, w] of [[-.2, 1.1], [.9, .6]]) drip(o, x, 2.69, w, .8, .009)
  // The cooler with the dark grille in its white frame, high on sloping angle iron.
  const white = flat('#d4d1c2', .7)
  cooler(o, aircons, -.78, 1.98, 23, .6)
  for (const s of [-1, 1]) box(o, [-.78 + s * .315, 1.98, .34], [.045, .46, .03], white)
  for (const s of [-1, 1]) box(o, [-.78, 1.98 + s * .207, .34], [.585, .046, .028], white)
  for (let y = 1.84; y < 2.15; y += .044) box(o, [-.78, y, .332], [.585, .016, .008], flat('#1d201e', .6, .3))
  const iron = flat('#6a4630', .7, .55)
  for (const x of [-1.04, -.52]) {
    rod(o, [x, 1.18, .016], [x, 1.68, .34], .012, iron, 6)
    box(o, [x, 1.19, .012], [.05, .09, .012], iron)
  }
  windowAt(o, -1.3, .82, { width: .34, height: .5, cols: 2, rows: 2, paint: '#77786a', seed: 71, bars: 3 })
  windowAt(o, -.4, .9, { width: .84, height: .96, cols: 4, rows: 3, paint: '#5f5a4c', seed: 72, bars: 6 })
  sunroom(o)
  // A small red tin notice between the windows.
  box(o, [-.01, 1.72, .017], [.17, .32, .016], flat('#8e2f26', .7, .2))
}

// The white glazed balcony built out from the right half of the centre block: a stained parapet, casement lights
// with papers behind them, an open cage at the end, a rusty basket and a white frame on the front.
function sunroom(o: T.Group) {
  // It stops short of the iron that carries the tall dentist's board at its right.
  const x = .66, depth = .46, bay = projectingBay(1.12, depth, .27, 2.66, 'glazed', 111)
  bay.position.x = x
  o.add(bay)
  const fittings = new T.Group()
  fittings.position.z = depth
  o.add(fittings)
  plantRack(fittings)
  crossedGuard(fittings)
}

// Local z starts at the parapet. Leave the stain sheet behind the mounting plates.
function plantRack(o: T.Group) {
  const iron = aged('#633f30'), rust = aged('#874c34')
  for (const x of [.3, .66]) {
    box(o, [x, .75, .011], [.046, .3, .01], iron)
    box(o, [x, .886, .132], [.022, .02, .23], iron)
    rod(o, [x, .634, .024], [x, .869, .223], .009, iron, 8)
    for (const y of [.667, .843]) rod(o, [x, y, .017], [x, y, .025], .008, rust, 6)
    drip(o, x, .599, .085, .29, .0045)
  }

  // Slats carry the pot bases. The front and back rails stand outside the slats.
  for (const z of [.078, .123, .168, .213]) {
    box(o, [.48, .903, z], [.48, .012, .037], iron)
  }
  for (const z of [.052, .239]) {
    for (const y of [.905, 1.001]) box(o, [.48, y, z], [.512, .015, .013], rust)
    for (let i = 0; i <= 8; i++) {
      box(o, [.232 + i * .062, .953, z], [.009, .079, .009], iron)
    }
  }
  for (const x of [.232, .728]) {
    for (const y of [.905, 1.001]) box(o, [x, y, .1455], [.013, .015, .172], rust)
  }
  const plants = new T.Group()
  plants.position.set(.48, .91, .1455)
  plants.scale.setScalar(.8)
  pots(plants, -.3, .3, 0, 0, 3, 67)
  o.add(plants)
}

function crossedGuard(o: T.Group) {
  const paint = aged('#d6d3c6'), iron = aged('#837561')
  for (const side of [-1, 1]) {
    const x = .96 + side * .2, y = .86 + side * .18
    for (const h of [.68, 1.04]) {
      box(o, [x, h, .011], [.047, .052, .01], iron)
      box(o, [x, h, .074], [.016, .016, .114], paint)
    }
    box(o, [x, .86, .14], [.018, .378, .016], paint)
    box(o, [.96, y, .14], [.38, .018, .016], paint)

    // One flat strap is packed out at its ends to clear the other at the crossing.
    const z = side > 0 ? .152 : .159
    const strap = box(o, [.96, .86, z], [Math.hypot(.4, .36), .013, .006], paint)
    strap.rotation.z = side * Math.atan2(.36, .4)
    for (const end of [-1, 1]) {
      const u = .96 + end * .197, h = .86 + end * side * .1773
      if (side < 0) rod(o, [u, h, .149], [u, h, .155], .005, iron, 8)
      rod(o, [u, h, z + .004], [u, h, z + .008], .004, iron, 6)
    }
  }
}

function shopLevel(o: T.Group, aircons: ReturnType<typeof windowAircons>) {
  skin(o, -1.36, .9, .11, 2.71, wallFinish('exterior', 137, '#d2b78e'))
  ledge(o, 63)
  // Grey-pink stained render behind the washing.
  skin(o, .9, 1.58, .11, 2.71, wallFinish('exterior', 138, '#cfaea6'))
  // The blue-grey painted pier at the block's edge.
  box(o, [-1.47, 1.41, .01], [.22, 2.6, .012], flat('#6d808c', .8))
  // Three tall slots.
  for (const [i, x] of [-.84, -.55, -.33].entries()) windowAt(o, x, 1.48, { width: .11, height: 1.2, cols: 1, rows: 4, paint: '#7c7a6c', seed: 80 + i, lip: .025 })
  // The dark framed window, then the white many-paned casement with one leaf open.
  windowAt(o, -.02, 1.6, { width: .3, height: 1.26, cols: 2, rows: 4, paint: '#4f4a40', seed: 85 })
  windowAt(o, .68, 1.62, { width: .8, height: .92, cols: 4, rows: 3, paint: '#ddd8c8', seed: 86, open: 1 })
  cooler(o, aircons, -.72, .6, 31, .46)
  // White washing on a line: two shirts and small trousers.
  const iron = flat('#4a3426', .7, .5), z = .3
  for (const x of [.22, 1.12]) {
    rod(o, [x, 1.0, .012], [x, 1.02, z], .009, iron, 6)
    box(o, [x, 1.0, .012], [.035, .09, .012], iron)
  }
  wire(o, [[.22, 1.02, z], [.66, .995, z], [1.12, 1.02, z]], .005, '#55483a')
  garment(o, .4, .995, z + .012, .36, .44, '#dedbd0')
  garment(o, .76, .99, z - .004, .42, .56, '#e6e3d8')
  garment(o, 1.0, .995, z + .03, .2, .42, '#d8d5ca', 'trousers', .2)
}

// ---- Right block ---------------------------------------------------------------------------------------------

// The floor under the green box: white window with sticks, two canopies and a dark recess with plants.
function nookFloor(o: T.Group) {
  skin(o, -1.58, -.2, .11, 2.4, wallFinish('exterior', 139, '#c4b59a'))
  skin(o, -.2, 1.58, .11, 2.4, wallFinish('exterior', 140, '#968472'))
  // The cream slab of the floor above; the boxed balcony stands on it.
  const slab = wallFinish('exterior', 141, '#e6cfa4')
  box(o, [-.14, 2.53, .235], [2.48, .22, .46], slab)
  drip(o, -.9, 2.42, 1.1, .45)
  const bracket = rackArm(.52, .42)
  bracket.position.set(1.36, 1.92, .012)
  o.add(bracket)
  // Clothes hung under the slab at the left.
  for (const x of [-1.0, -.56]) rod(o, [x, 2.34, .012], [x, 2.34, .33], .008, flat('#4a3426', .7, .5), 6)
  rod(o, [-1.02, 2.34, .31], [-.54, 2.34, .31], .007, flat('#9a8456'), 6)
  garment(o, -.9, 2.335, .31, .22, .36, '#3a5a86')
  garment(o, -.68, 2.335, .322, .2, .42, '#d9d6cc', 'trousers')
  windowAt(o, -1.34, 1.93, { width: .2, height: .48, cols: 1, rows: 3, paint: '#93ab97', seed: 90 })
  // Corrugated canopy edge, pale with red marks.
  const tin = paintedSteel('#bfbbaa', 1), canopy = new T.Group()
  canopy.position.set(-.92, 1.72, .012)
  canopy.rotation.x = .26
  box(canopy, [0, 0, .21], [.84, .012, .42], tin)
  for (let x = -.4; x < .42; x += .07) rod(canopy, [x, .008, 0], [x, .008, .43], .014, tin, 6)
  for (const [x, w] of [[-.24, .11], [-.05, .07], [.1, .13], [.3, .05]]) box(canopy, [x, -.022, .428], [w, .032, .006], flat('#8e3428'))
  o.add(canopy)
  // The white framed window with sticks across it.
  windowAt(o, -.92, .98, { width: .82, height: 1.0, cols: 3, rows: 3, paint: '#e0dccd', seed: 91, sticks: 3 })
  // The lower canopy edge with its faded red lettering.
  const map = new T.TextureLoader().load(lettering)
  map.colorSpace = T.SRGBColorSpace
  map.anisotropy = 4
  box(o, [-.68, .29, .33], [1.04, .018, .66], paintedSteel('#7d7a6c', 1))
  const fascia = box(o, [-.68, .17, .666], [1.04, .26, .012], paintedSteel('#a9a394'))
  const words = new T.Mesh(new T.PlaneGeometry(1.0, .25), new T.MeshStandardMaterial({ map, roughness: .75 }))
  words.position.set(fascia.position.x, fascia.position.y, .6735)
  o.add(words)
  // The recess: jambs and lintel standing out round a near black back, so it reads as deep.
  const jamb = wallFinish('exterior', 142, '#a89880')
  for (const x of [-.14, .99]) box(o, [x, 1.3, .16], [.13, 2.0, .32], jamb)
  box(o, [.425, 2.355, .16], [1.0, .11, .32], jamb)
  skin(o, -.075, .925, .3, 2.3, flat('#0f1110', 1), .011)
  // What can be made out in the dark: an inner door frame, a shelf with tins and a folded cloth.
  const dim = flat('#2a2a24', .9)
  for (const x of [.34, .86]) box(o, [x, 1.14, .018], [.045, 1.1, .01], dim)
  box(o, [.6, 1.7, .018], [.47, .045, .01], dim)
  box(o, [.3, 1.34, .05], [.5, .025, .075], dim)
  const r = random(915)
  for (let i = 0; i < 6; i++) {
    const h = .07 + r() * .1
    box(o, [.11 + i * .075, 1.353 + h / 2, .05], [.052, h, .05], flat(['#4a5a52', '#5a3a2c', '#6a6248', '#39434a'][i % 4], .6, .3))
  }
  // Upper dark timber behind the signs.
  for (let x = -.02; x < .9; x += .14) box(o, [x, 2.0, .022], [.115, .55, .014], flat('#2e241c', .9))
  box(o, [.425, .84, .17], [1.0, .035, .3], flat('#4a4236'))
  pots(o, -.05, .5, .858, .2, 4, 913)
  pots(o, .73, .92, .858, .18, 2, 914)
  // A pale bottle with a cloth over its neck, standing among the plants.
  const china = flat('#d6d2c4', .35)
  const bottle = new T.Mesh(new T.LatheGeometry([[0, 0], [.07, 0], [.085, .06], [.08, .27], [.04, .35], [.032, .44], [.042, .47], [0, .47]].map(([x, y]) => new T.Vector2(x, y)), 14), china)
  bottle.position.set(.63, .858, .2)
  o.add(bottle)
  garment(o, .63, 1.25, .295, .15, .34, '#e4e0d2', 'trousers')
  // A white smock hanging deep in the recess reads as a figure.
  garment(o, .2, 1.95, .07, .34, .66, '#b9b6aa')
}

// A length of cloth folded over a pole at y, hanging in creases on both sides of it.
function drape(o: T.Object3D, x: number, y: number, z: number, w: number, h: number, color: string, seed: number) {
  const g = new T.PlaneGeometry(w, h, 10, 10), p = g.attributes.position
  for (let i = 0; i < p.count; i++) {
    const u = p.getX(i) / w, v = .5 - p.getY(i) / h
    p.setXYZ(i, p.getX(i) * (1 - .25 * Math.sin(v * 2.6)), p.getY(i) - v * Math.abs(u) * .06,
      Math.sin(u * 17 + seed) * .018 * (.3 + v) + Math.sin(v * 9 + u * 5) * .006)
  }
  g.computeVertexNormals()
  const m = new T.Mesh(g, plain(color))
  m.position.set(x, y - h / 2 + .012, z + .022)
  o.add(m)
}

function greenBox(o: T.Group) {
  const w = 1.96, mid = .08, d = .8
  skin(o, -1.58, 1.58, .11, 2.71, wallFinish('exterior', 143, '#b4a68e'))
  skin(o, 1.14, 1.58, .11, 2.55, wallFinish('exterior', 144, '#e0c9a0'), .011)
  windowAt(o, -1.3, .92, { width: .3, height: 1.3, cols: 2, rows: 5, paint: '#b9b5a4', seed: 95, bars: 3 }, .012)
  const balcony = enclosedBalcony({ width: w, depth: d, height: 2.18, paint: '#a9c4b0', grille: .48, seed: 96 })
  balcony.position.set(mid, 0, 0)
  o.add(balcony)
  // Rust and rain have run down the apron from its rails.
  for (const [x, w] of [[-.62, .5], [.1, .7], [.74, .42]]) drip(o, mid + x, .8, w, .66, d + .047)
  // A white cloth toy tied to the grille.
  const white = flat('#d8d4c6', .95), tx = mid + w / 2 - w * .48 + .06, tz = d + .1
  rod(o, [tx, 1.55, d + .055], [tx, 1.46, tz], .0025, '#55483a', 5)
  for (const [y, rx, ry] of [[1.42, .042, .042], [1.33, .055, .07]] as const) {
    const ball = new T.Mesh(new T.SphereGeometry(1, 12, 9), white)
    ball.scale.set(rx, ry, rx * .8)
    ball.position.set(tx, y, tz)
    o.add(ball)
  }
  for (const s of [-1, 1]) rod(o, [tx + s * .025, 1.28, tz], [tx + s * .05, 1.2, tz], .012, white, 6)
  // Washing on a pole out from the box's right end: a black shirt and white things.
  const z = d + .3, iron = flat('#4a3426', .7, .5)
  for (const x of [.56, 1.02]) rod(o, [x, 1.86, d + .03], [x, 1.9, z], .01, iron, 6)
  rod(o, [.5, 1.9, z], [1.55, 1.9, z], .012, flat('#9a8456'), 8)
  garment(o, .76, 1.89, z + .02, .46, .5, '#1b1a1a')
  garment(o, .62, 1.882, z - .018, .24, .98, '#e2dfd4', 'trousers', .15)
  garment(o, 1.3, 1.89, z, .34, .82, '#dcd9ce', 'trousers', -.2)
  // A bunched blue cloth thrown over the pole, a pink patterned one, and the small yellow plate at its end.
  drape(o, 1.08, 1.9, z, .19, .3, '#6f86a0', 3)
  drape(o, 1.49, 1.9, z, .15, .5, '#c78c92', 7)
  for (let i = 0; i < 12; i++) box(o, [1.45 + (i % 3) * .04, 1.84 - Math.floor(i / 3) * .11 - (i % 2) * .03, z + .046], [.016, .02, .004], flat(i % 2 ? '#8e3a44' : '#e8d8cc', .95))
  box(o, [1.52, 1.73, z - .04], [.09, .2, .008], flat('#c9a12c', .6, .2))
  box(o, [1.52, 1.73, z - .035], [.035, .11, .002], flat('#35302a', .8))
  rod(o, [1.52, 1.9, z - .004], [1.52, 1.82, z - .038], .004, iron, 5)
  // The long diagonal drying pole, hooked at its low end. It clears the box's end before turning across its front.
  const steel = flat('#a9aca2', .45, .7)
  rod(o, [-1.5, 1.3, .014], [-1.03, .6, d + .08], .016, steel, 8)
  rod(o, [-1.03, .6, d + .08], [-.35, .3, d + .16], .016, steel, 8)
  wire(o, [[-.35, .3, d + .16], [-.29, .25, d + .19], [-.23, .26, d + .21], [-.22, .33, d + .21]], .014, '#a9aca2')
  box(o, [-1.5, 1.3, .016], [.07, .1, .014], iron)
}

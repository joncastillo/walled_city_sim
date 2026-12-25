// The finished faces of the 9/F brush workshop and the corner behind its stair: limewash gone grey with smoke and
// bristle dust over a green oil dado, a patched cement floor and the roof slab's limewashed underside, then what a
// small factory pins and screws to its walls. All of it is inferred. Positions are in room metres, x east and z
// south from each room's north-west inside corner.
import * as T from 'three'
import { box, random, rod } from '../../../../engine/objects'
import { enamelMug, flask, hungSmock } from '../../../../components/household/rest-corner'
import { canvasMap } from '../../../../materials/canvas-map'
import { outwardCasement } from '../../../../components/architecture/outward-casement'
import { windowView } from '../../../../components/architecture/window-view'
import { paint } from '../../../../components/architecture/b1-parts/paint-skin'
import { grimyGlass } from './sewing-finish'
import { opening as link } from '../../../../components/architecture/workshop-link'
import { alcove } from './rooms/alcove'
import { wholeFloor } from './rooms/whole-floor'
import { doorHead } from './rooms/module'
import { blob, crack, grain as grit, hex, level, ragged, relief, skin, slabCeiling, wallFace, type Area, type Face, type Scheme } from './flat-shell'
import { inner, stair, toilets, toiletDoor } from './plan'
import calendar from './brush-prints/calendar.webp'
import doorPaper from './brush-prints/door-paper.webp'
import notice from './brush-prints/notice.webp'
import rateBoard from './brush-prints/rate-board.webp'

const scheme: Scheme = { upper: '#c6c0a9', dado: '#567261', rail: 1.12, old: '#96a08c', render: '#877c68' }

const top = stair.south + .12, wide = wholeFloor.width, deep = wholeFloor.depth
// The washroom boxes in the workshop's own metres.
const wash = toilets.map(t => ({ west: t.west - inner.west, east: t.east - inner.west, north: t.north - top }))
const hole = (from: number, to: number, low = 0, high = doorHead): NonNullable<Face['holes']>[number] => ({ u: [from, to], h: [low, high] })
const lights = (side: 'north' | 'south' | 'east', windows: typeof wholeFloor.windows, along: (u: number) => number) =>
  windows.filter(w => w.side === side).map(w => hole(...[along(w.from), along(w.to)].sort((a, b) => a - b) as [number, number], w.sill, w.head))

const stairAt = (x: number) => x - inner.west

const faces: Face[] = [
  // North: the alcove's door wall and the stair's, one run. The makers sit along it with their backs to it.
  { from: [0, 0], to: [wide, 0], seed: 9101,
    holes: [hole(alcove.door!.from, alcove.door!.to), hole(stairAt(-2.65), stairAt(-1.75))],
    marks: [...[2.6, 3.25, 4.05, 4.75].flatMap(u => [
      { kind: 'rub' as const, u, h: .72, w: .46, t: .34 }, { kind: 'grease' as const, u: u + .04, h: 1.13, w: .24, t: .2 }]),
      { kind: 'hands', u: .6, h: 1.15, w: .34, t: .7 }, { kind: 'hands', u: 5.62, h: 1.1, w: .3, t: .8 }, { kind: 'seep', u: 3.7, h: 2.32, w: .9, t: .4 }] },
  // East: two windows onto the lane, rain in under both.
  { from: [wide, 0], to: [wide, deep], seed: 9202, holes: lights('east', wholeFloor.windows, u => u),
    marks: [{ kind: 'seep', u: .75, h: .5, w: .8, t: .7 }, { kind: 'seep', u: 3.3, h: .52, w: 1.3, t: .72 }, { kind: 'soot', u: 2.0, h: 2.34, w: .9, t: .4 },
      { kind: 'rub', u: 4.6, h: .55, w: .7, t: .5 }] },
  // South, either side of the washrooms.
  { from: [wide, deep], to: [wash[1].east, deep], seed: 9303, holes: lights('south', wholeFloor.windows, u => wide - u).filter(h => h.u[1] < wide - wash[1].east + .001),
    marks: [{ kind: 'seep', u: 1.9, h: .6, w: .9, t: .9 }, { kind: 'rub', u: .5, h: .4, w: .7, t: .4 }] },
  { from: [wash[0].west, deep], to: [0, deep], seed: 9404,
    holes: lights('south', wholeFloor.windows, u => wash[0].west - u).filter(h => h.u[0] > 0 && h.u[1] < wash[0].west),
    marks: [{ kind: 'seep', u: .25, h: .9, w: .7, t: 1.4 }, { kind: 'grease', u: 1.5, h: .7, w: .5, t: .3 }] },
  // West: the party wall, behind the second bench.
  { from: [0, deep], to: [0, 0], seed: 9505,
    marks: [{ kind: 'rub', u: 1.7, h: .68, w: 1.5, t: .3 }, { kind: 'grease', u: 1.95, h: 1.0, w: .5, t: .3 }, { kind: 'seep', u: .2, h: .45, w: .7, t: .9 },
      { kind: 'seep', u: 3.9, h: 2.3, w: 1.1, t: .5 }, { kind: 'hands', u: 4.3, h: 1.2, w: .4, t: .4 }] },
  // The washroom boxes: their fronts and their outer sides.
  ...wash.map((w, i): Face => {
    const long = w.east - w.west, from = (long - toiletDoor) / 2
    return { from: [w.east, w.north], to: [w.west, w.north], seed: 9606 + i, holes: [hole(from, from + toiletDoor)],
      marks: [{ kind: 'hands', u: from - .08, h: 1.15, w: .2, t: .6 }, { kind: 'hands', u: from + toiletDoor + .08, h: 1.05, w: .22, t: .7 },
        { kind: 'seep', u: long / 2 + (i ? .3 : -.3), h: .12, w: .7, t: .35 }] }
  }),
  { from: [wash[0].west, wash[0].north], to: [wash[0].west, deep], seed: 9708, marks: [{ kind: 'seep', u: .9, h: .3, w: .8, t: .6 }] },
  { from: [wash[1].east, deep], to: [wash[1].east, wash[1].north], seed: 9809, marks: [{ kind: 'rub', u: .6, h: .5, w: .7, t: .5 }] },
]

const corner = { width: alcove.width, depth: alcove.depth }
const cornerFaces: Face[] = [
  // The former vent in the north wall, knocked down to the slab: the way through to the next building.
  { from: [0, 0], to: [corner.width, 0], seed: 9901, holes: [hole(link.from - inner.west, link.to - inner.west, 0, link.head)],
    marks: [{ kind: 'hands', u: 1.1, h: 1.1, w: .25, t: .8 }] },
  { from: [corner.width, 0], to: [corner.width, corner.depth], seed: 9902, marks: [{ kind: 'seep', u: .5, h: 2.1, w: .8, t: .6 }] },
  { from: [corner.width, corner.depth], to: [0, corner.depth], seed: 9903,
    holes: [hole(corner.width - alcove.door!.to, corner.width - alcove.door!.from)], marks: [{ kind: 'hands', u: .65, h: 1.15, w: .25, t: .6 }] },
  { from: [0, corner.depth], to: [0, 0], seed: 9904, marks: [{ kind: 'rub', u: 1.2, h: .6, w: 1.1, t: .5 }] },
]

const area: Area = { size: [wide, deep], rects: [[0, wide, 0, wash[0].north], [0, wash[0].west, wash[0].north, deep], [wash[1].east, wide, wash[0].north, deep]] }
const cornerArea: Area = { size: [corner.width, corner.depth], rects: [[0, corner.width, 0, corner.depth]] }

// Bare cement, trowelled by hand and never painted: patched, cracked, polished grey where feet go and clogged
// round the benches with glue drips and trodden bristle.
function screed(g: T.Object3D, area: Area, seed: number, path: [number, number][], work: [number, number, number][]) {
  const [across, down] = area.size, s = 270, w = Math.round(across * s), h = Math.round(down * s), r = random(seed)
  const patches = Array.from({ length: Math.ceil(across * down / 5) }, () => ragged(r, r() * w, r() * h, (.18 + r() * .3) * s, (.12 + r() * .24) * s))
  const cracks = Array.from({ length: Math.ceil(across * down / 3) }, () => [r() * w, r() * h, 80 + r() * 320, r() * 1e6] as const)
  const map = canvasMap(w, h, c => {
    c.fillStyle = '#7b766a'
    c.fillRect(0, 0, w, h)
    for (let i = 0; i < across * down * 26; i++) blob(c, r() * w, r() * h, 20 + r() * 90, 15 + r() * 70, r() < .5 ? '#2c281f' : '#cfc9b6', .08 + r() * .1)
    // Trowel sweeps left in the set surface.
    c.lineWidth = 1.5
    for (let i = 0; i < across * down * 40; i++) {
      c.strokeStyle = r() < .5 ? '#ffffff12' : '#00000016'
      const at = r() * 7
      c.beginPath(); c.arc(r() * w, r() * h, 30 + r() * 110, at, at + .5 + r()); c.stroke()
    }
    // Later repairs in a greyer or paler mix, feathered off at their edges.
    c.save()
    c.filter = 'blur(5px)'
    for (const patch of patches) {
      c.fillStyle = r() < .5 ? '#66625660' : '#aaa4925c'
      c.fill(patch)
    }
    c.restore()
    for (const [x, y, long, k] of cracks) crack(c, random(k), x, y, long, '#211c15b0', 1.6)
    for (let p = 1; p < path.length; p++) for (let k = 0; k <= 18; k++) {
      const x = (path[p - 1][0] + (path[p][0] - path[p - 1][0]) * k / 18) * s, y = (path[p - 1][1] + (path[p][1] - path[p - 1][1]) * k / 18) * s
      blob(c, x + (r() - .5) * 50, y + (r() - .5) * 50, .3 * s, .3 * s, '#c3bca8', .1)
    }
    for (const [x, z, radius] of work) {
      for (let i = 0; i < 16; i++) blob(c, (x + (r() - .5) * radius * 1.8) * s, (z + (r() - .5) * radius) * s, radius * s * (.2 + r() * .4), radius * s * (.15 + r() * .3), '#1d160d', .2)
      // Hot glue dripped and trodden flat.
      for (let i = 0; i < 55; i++) {
        c.fillStyle = hex(r() < .5 ? '#5c3a10' : '#20150a', .35 + r() * .5)
        c.beginPath(); c.ellipse((x + (r() - .5) * radius * 2) * s, (z + (r() - .5) * radius * 1.4) * s, 1 + r() ** 3 * 9, 1 + r() ** 3 * 6, r() * 3, 0, 7); c.fill()
      }
      // Cut ends of pig bristle and sisal.
      for (let i = 0; i < 700; i++) {
        c.strokeStyle = hex(['#c6a96a', '#8a6d3c', '#2a2016', '#ddcfa6'][i % 4], .45 + r() * .5)
        c.lineWidth = .8 + r()
        const a = r() * 7, d = r() ** .7 * radius * 1.3, at = (x + Math.cos(a) * d) * s, up = (z + Math.sin(a) * d * .7) * s, turn = r() * 7
        c.beginPath(); c.moveTo(at, up); c.lineTo(at + Math.cos(turn) * (4 + r() * 12), up + Math.sin(turn) * (4 + r() * 12)); c.stroke()
      }
    }
    for (let i = 0; i < across * down * 650; i++) {
      c.fillStyle = hex(r() < .65 ? '#15100a' : '#d5ccb0', .12 + r() * .4)
      c.fillRect(r() * w, r() * h, 1 + r() * 2.5, 1 + r() * 2)
    }
    // Dirt banked where no broom reaches.
    for (const [a, b, n, f] of area.rects) for (const [x0, y0, x1, y1] of [[a, n, b, n], [a, f, b, f], [a, n, a, f], [b, n, b, f]]) {
      const long = Math.hypot(x1 - x0, y1 - y0)
      for (let v = 0; v < long; v += .08) blob(c, (x0 + (x1 - x0) * v / long) * s, (y0 + (y1 - y0) * v / long) * s, (.08 + r() * .08) * s, (.08 + r() * .08) * s, '#161008', .36)
    }
    grit(c, w, h, .22)
  })
  const bump = relief(w, h, c => {
    c.save()
    c.filter = 'blur(5px)'
    for (const patch of patches) { c.fillStyle = '#8a8a8a'; c.fill(patch) }
    c.restore()
    for (const [x, y, long, k] of cracks) crack(c, random(k), x, y, long, '#303030', 2.4)
    const again = random(seed + 3)
    for (let i = 0; i < across * down * 60; i++) blob(c, again() * w, again() * h, 4 + again() * 18, 4 + again() * 18, again() < .5 ? '#000000' : '#ffffff', .22)
    grit(c, w, h, .3)
  })
  const finish = skin(map, bump, .72)
  finish.name = 'brush-screed'
  level(g, area, .003, true, finish)
}

// Water that has stood in the slab: brown blooms built from many soft drops, ringed where each wetting dried.
const leaks = (seed: number, at: [number, number, number][]) => (c: CanvasRenderingContext2D, s: number) => {
  const r = random(seed)
  for (const [x, z, radius] of at) {
    for (let i = 0; i < 46; i++) {
      const a = r() * 7, d = Math.sqrt(r()) * radius * .75
      blob(c, (x + Math.cos(a) * d) * s, (z + Math.sin(a) * d * .7) * s, radius * s * (.12 + r() * .3), radius * s * (.1 + r() * .25), r() < .8 ? '#6b4716' : '#37270f', .13)
    }
    for (const ring of [1, .66]) for (let i = 0; i < 600 * radius; i++) {
      const a = r() * 7, d = radius * ring * (1 + Math.sin(a * 3 + x * 9) * .14 + Math.sin(a * 7 + z * 5) * .07)
      c.fillStyle = hex('#4a2c0a', .1 + r() * .3)
      c.beginPath(); c.arc((x + Math.cos(a) * d) * s, (z + Math.sin(a) * d * .7) * s, .6 + r() * 1.8, 0, 7); c.fill()
    }
  }
}

// Green gloss brushed over softwood: the grain shows through, chipped to bare wood and blackened where hands go.
function paintedTimber() {
  const r = random(9051)
  const map = canvasMap(128, 512, c => {
    c.fillStyle = '#4d6654'
    c.fillRect(0, 0, 128, 512)
    for (let i = 0; i < 700; i++) {
      c.fillStyle = r() < .5 ? '#00000018' : '#ffffff12'
      c.fillRect(r() * 128, r() * 512, 1 + r() * 2, 20 + r() * 120)
    }
    for (let i = 0; i < 60; i++) blob(c, r() * 128, r() * 512, 6 + r() * 26, 10 + r() * 50, '#14100a', .22)
    for (let i = 0; i < 34; i++) {
      c.fillStyle = r() < .6 ? '#8a7250' : '#2c2418'
      c.fill(ragged(r, r() * 128, r() * 512, 1 + r() * 5, 2 + r() * 11))
    }
  })
  return new T.MeshStandardMaterial({ map, roughness: .5 })
}

// A casing round a window: two jambs and a head proud of the face. The sill under them is upper-fittings.ts.
function casing(g: T.Object3D, face: Face, finish: T.Material) {
  const [ax, az] = face.from, [bx, bz] = face.to, long = Math.hypot(bx - ax, bz - az), x = (bx - ax) / long, z = (bz - az) / long
  const holder = new T.Group()
  holder.position.set(ax, 0, az)
  holder.rotation.y = Math.atan2(-z, x)
  for (const { u: [from, to], h: [low, high] } of face.holes ?? []) {
    for (const u of [from - .024, to + .024]) box(holder, [u, (low + high) / 2 + .032, .014], [.05, high - low, .018], finish)
    box(holder, [(from + to) / 2, high + .027, .015], [to - from + .11, .056, .02], finish)
  }
  g.add(holder)
}

// The workshop's casements, out past the window bars: green paint, sooty pressed glass, a card over a lost pane,
// and behind them the block across the way.
function casements(g: T.Object3D, face: Face, finish: T.Material, seed: number) {
  const [ax, az] = face.from, [bx, bz] = face.to, long = Math.hypot(bx - ax, bz - az), x = (bx - ax) / long, z = (bz - az) / long
  const holder = new T.Group()
  holder.position.set(ax, 0, az)
  holder.rotation.y = Math.atan2(-z, x)
  const view = windowView()
  const look = { paint: finish, glass: view.glaze(grimyGlass()), iron: new T.MeshStandardMaterial({ color: '#3b3129', roughness: .55, metalness: .5 }),
    putty: new T.MeshStandardMaterial({ color: '#6f6a55', roughness: .9 }), patch: new T.MeshStandardMaterial({ color: '#8a7350', roughness: .95 }) }
  for (const [i, { u: [from, to], h: [low, high] }] of (face.holes ?? []).entries()) {
    const made = outwardCasement(to - from, high - low, look, seed + i * 7)
    made.add(view.card(to - from, high - low))
    made.position.set((from + to) / 2, low, -.119)
    holder.add(made)
  }
  g.add(holder)
  // The painted ribs of the old pressed glass.
  paint(holder, { picture: 'windowglass', span: .5, mix: .85, mode: 'shade' }, name => name === 'sh3-glass')
}

// The washrooms' soil pipe stands in the slot between them: cast iron with a collar at each joint, rust weeping
// from the collars onto the render behind.
function soilPipe(g: T.Object3D, from: number, to: number, north: number) {
  const mid = (from + to) / 2
  wallFace(g, { from: [to, north + .14], to: [from, north + .14], seed: 9911,
    marks: [{ kind: 'seep', u: (to - from) / 2, h: .5, w: .3, t: 1 }, { kind: 'seep', u: (to - from) / 2, h: 1.7, w: .2, t: .9 }] }, scheme)
  const iron = new T.MeshStandardMaterial({ map: rusted(), roughness: .62, metalness: .35 })
  const pipe = (radius: number, y: number, high: number) => {
    const mesh = new T.Mesh(new T.CylinderGeometry(radius, radius, high, 16), iron)
    mesh.position.set(mid, y, north + .07)
    g.add(mesh)
  }
  pipe(.033, 1.26, 2.52)
  for (const y of [.09, .98, 1.87, 2.44]) {
    pipe(.042, y, .075)
    box(g, [mid, y - .06, north + .1], [to - from, .022, .06], iron)
  }
}
function rusted() {
  const r = random(9912)
  return canvasMap(128, 512, c => {
    c.fillStyle = '#3d3a35'
    c.fillRect(0, 0, 128, 512)
    for (let i = 0; i < 90; i++) blob(c, r() * 128, r() * 512, 4 + r() * 20, 8 + r() * 46, r() < .7 ? '#7a3e1c' : '#8c877a', .3)
    for (let i = 0; i < 900; i++) {
      c.fillStyle = hex(r() < .5 ? '#a85a24' : '#14110d', .2 + r() * .5)
      c.fillRect(r() * 128, r() * 512, 1 + r() * 3, 1 + r() * 4)
    }
  })
}

// Door linings in old green gloss over timber: jambs and head across the wall's thickness, an architrave on the face.
function frame(g: T.Object3D, from: number, to: number, face: number, back: number, finish: T.Material) {
  const out = Math.sign(face - back), mid = (face + back) / 2, thick = Math.abs(face - back) + .024
  for (const [x, side] of [[from, 1], [to, -1]] as const) {
    // 2 mm into the wall, clear of the face of the open leaf.
    box(g, [x + side * .01, doorHead / 2, mid], [.024, doorHead, thick], finish)
    box(g, [x - side * .02, (doorHead + .055) / 2, face + out * .016], [.055, doorHead + .055, .018], finish)
  }
  box(g, [(from + to) / 2, doorHead - .012, mid], [to - from - .048, .024, thick], finish)
  box(g, [(from + to) / 2, doorHead + .027, face + out * .017], [to - from - .014, .055, .019], finish)
}

// The washroom boxes' outer corners: the render rounded over a bead, which also closes the slot where the two
// faces meet, and below it a painted timber guard against passing crates, a few screws rusted in.
function arrises(g: T.Object3D, gloss: T.Material) {
  const render = [new T.MeshStandardMaterial({ color: '#9d9783', roughness: .93 }), new T.MeshStandardMaterial({ color: '#465a4d', roughness: .7 })]
  const screw = new T.MeshStandardMaterial({ color: '#5a3a24', roughness: .65, metalness: .5 })
  const bead = (x: number, z: number, low: number, high: number, material: T.Material) => {
    const mesh = new T.Mesh(new T.CylinderGeometry(.009, .009, high - low, 10), material)
    mesh.position.set(x, (low + high) / 2, z)
    g.add(mesh)
  }
  for (const [i, w] of wash.entries()) for (const [x, out] of [[w.west, -1], [w.east, 1]] as const) {
    bead(x + out * .001, w.north - .001, 0, scheme.rail, render[1])
    bead(x + out * .001, w.north - .001, scheme.rail, 2.515, render[0])
    // Only the two corners out in the room take a guard; the pair at the slot are out of the way.
    if ((i === 0) !== (out < 0)) continue
    box(g, [x - out * .012, .56, w.north - .0115], [.046, 1.12, .009], gloss)
    box(g, [x + out * .0115, .559, w.north + .011], [.009, 1.118, .04], gloss)
    for (const y of [.12, .56, 1.02]) {
      const head = new T.Mesh(new T.SphereGeometry(.0055, 8, 6).scale(1, 1, .5), screw)
      head.position.set(x - out * .014, y, w.north - .016)
      g.add(head)
    }
  }
}

// A printed or chalked thing flat on a wall face: 'face' as above, u along it and h up it.
function hung(g: T.Object3D, url: string, face: Face, u: number, h: number, wide: number, tall: number, tilt = 0) {
  const [ax, az] = face.from, [bx, bz] = face.to, long = Math.hypot(bx - ax, bz - az), x = (bx - ax) / long, z = (bz - az) / long
  const holder = new T.Group()
  holder.position.set(ax + x * u - z * .006, h, az + z * u + x * .006)
  holder.rotation.y = Math.atan2(-z, x)
  const map = new T.TextureLoader().load(url)
  map.colorSpace = T.SRGBColorSpace
  map.anisotropy = 4
  // The paper curls a little off the wall toward its foot.
  const sheet = new T.PlaneGeometry(wide, tall, 6, 8), at = sheet.attributes.position
  for (let i = 0; i < at.count; i++) {
    const low = .5 - at.getY(i) / tall, side = Math.abs(at.getX(i)) * 2 / wide
    at.setZ(i, .002 + .011 * low ** 2 * side ** 2)
  }
  sheet.computeVertexNormals()
  const paper = new T.Mesh(sheet, new T.MeshStandardMaterial({ map, roughness: .85, emissive: '#ffffff', emissiveMap: map, emissiveIntensity: .03 }))
  paper.rotation.z = tilt
  holder.add(paper)
  // Drawing pins, or for the paper on the lintel four dabs of paste.
  const pin = new T.MeshStandardMaterial({ color: '#9a7a3a', metalness: .7, roughness: .4 })
  if (url !== doorPaper) for (const side of [-1, 1]) {
    const head = new T.Mesh(new T.SphereGeometry(.007, 8, 6).scale(1, 1, .5), pin)
    head.position.set(side * (wide / 2 - .016), tall / 2 - .016, .005)
    paper.add(head)
  }
  g.add(holder)
}

// A porcelain fuse board high by the stair door, its conduit running up to the slab and along to the lamps.
function fuses(g: T.Object3D, x: number, y: number) {
  box(g, [x, y, .018], [.24, .2, .024], '#4a3120')
  for (const dx of [-.065, 0, .065]) {
    box(g, [x + dx, y + .004, .044], [.046, .096, .028], '#d8d4c2')
    box(g, [x + dx, y + .004, .064], [.032, .048, .014], '#c9c4b0')
    rod(g, [x + dx, y + .052, .04], [x + dx, y + .115, .014], .004, '#1f1d1a', 6)
  }
  rod(g, [x, y + .1, .016], [x, 2.5, .016], .012, '#5d5b52', 8)
  rod(g, [x, 2.49, .016], [x - 2.4, 2.49, .016], .012, '#5d5b52', 8)
  for (let dx = .1; dx < 2.4; dx += .55) box(g, [x - dx, 2.492, .016], [.03, .03, .034], '#6d6a5c')
}

export function brushSurfaces(parent: T.Object3D, floor: number) {
  const main = new T.Group()
  main.position.set(inner.west, floor, top)
  for (const face of faces) wallFace(main, face, scheme)
  screed(main, area, 9011, [[stairAt(-2.2), 0], [5.6, 1.9], [2.4, 2.3], [1.1, .1]],
    [[3.0, .95, .85], [4.5, .95, .85], [.65, 3.4, .75], [6.3, 3.6, .5]])
  // Soot gathers over the lamps and over the glue pots; the slab has leaked by the windows.
  slabCeiling(main, area, 9022, [], [[2.6, 1.1, .55], [5.2, 3.2, .55], [3.7, .8, 1.0]], leaks(9023, [[5.9, 1.0, .5], [1.2, 3.9, .7], [6.3, 4.4, .45]]))
  const [north, east, southEast, southWest, west] = faces
  const [washWest, washEast] = faces.slice(-2)
  hung(main, doorPaper, north, stairAt(-2.2), 2.24, .66, .18, .006)
  hung(main, calendar, washWest, .6, 1.46, .27, .43, -.014)
  hung(main, rateBoard, west, deep - 3.52, 1.6, .74, .48, .004)
  hung(main, notice, washEast, .62, 1.66, .26, .36, .018)
  fuses(main, 5.44, 2.02)
  const gloss = paintedTimber()
  frame(main, alcove.door!.from, alcove.door!.to, 0, -.12, gloss)
  frame(main, stairAt(-2.65), stairAt(-1.75), 0, -.12, gloss)
  for (const w of wash) {
    const mid = (w.west + w.east) / 2
    frame(main, mid - toiletDoor / 2, mid + toiletDoor / 2, w.north, w.north + .05, gloss)
  }
  for (const face of [east, southEast, southWest]) casing(main, face, gloss)
  for (const [i, face] of [east, southEast, southWest].entries()) casements(main, face, gloss, 9601 + i * 31)
  arrises(main, gloss)
  soilPipe(main, wash[0].east, wash[1].west, wash[0].north)
  // The workers' tea on the window sills.
  const stand = (thing: T.Object3D, x: number, y: number, z: number, yaw = 0) => {
    thing.position.set(x, y, z)
    thing.rotation.y = yaw
    main.add(thing)
  }
  stand(flask(), wide - .06, .932, 3.95, -1.2)
  stand(enamelMug(), wide - .055, .932, 3.74, -2.1)
  stand(enamelMug(), wide - .05, .932, 2.76, -1)
  // A work smock left on its nail beside the south-west window.
  rod(main, [.42, 1.79, deep - .004], [.42, 1.8, deep - .045], .006, '#35302a', 8)
  stand(hungSmock('#4f5a66', 17), .42, 1.77, deep - .02, Math.PI)
  parent.add(main)

  const back = new T.Group()
  back.position.set(inner.west, floor, inner.north)
  for (const face of cornerFaces) wallFace(back, face, scheme)
  screed(back, cornerArea, 9033, [[.45, 0], [1.1, 2]], [[1.6, .9, .4]])
  slabCeiling(back, cornerArea, 9044, [], [], leaks(9045, [[1.7, .5, .45]]))
  parent.add(back)
  for (const group of [main, back]) group.traverse(o => { if (o instanceof T.Mesh) { o.userData.excludeFromBake = true; o.receiveShadow = true } })
}

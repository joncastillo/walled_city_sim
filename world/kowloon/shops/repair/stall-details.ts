import { paintedMap } from '../../../../materials/painted'
import * as T from 'three'
import { box, random, rod, wire } from '../../../../engine/objects'
import { canvasMap } from '../../../../materials/canvas-map'
import { shelfTag } from '../../../../components/retail/shelf-tag'
import { contactShadow } from '../../../../components/vehicles/contact-shadow'

// Each helper dresses one part of the clock, radio and television stall, in the stall's own frame.
const steel = () => new T.MeshStandardMaterial({ color: '#a9aca4', roughness: .3, metalness: .85 })

// Drawers with cup pulls under the top, a worn front lip and a small vice clamped at the end.
export function benchFittings(g: T.Group) {
  const metal = steel()
  for (const x of [2.78, 3.98]) {
    box(g, [x, .735, -4.665], [.98, .11, .018], '#6e4a2c')
    box(g, [x, .735, -4.654], [.95, .086, .006], '#7e5834')
    rod(g, [x - .06, .735, -4.646], [x + .06, .735, -4.646], .009, metal, 10)
    shelfTagAt(g, x + .3, .735, -4.649, x < 3 ? '\u96f6\u4ef6' : '\u5de5\u5177')
  }
  box(g, [3.4, .848, -4.633], [2.4, .006, .014], '#b08a5e')
  box(g, [4.45, .875, -4.72], [.09, .06, .075], '#41504a')
  box(g, [4.45, .925, -4.7], [.1, .045, .022], '#53635c')
  box(g, [4.45, .925, -4.655], [.1, .045, .022], '#53635c')
  rod(g, [4.45, .89, -4.69], [4.45, .89, -4.59], .008, metal, 10)
  rod(g, [4.4, .89, -4.595], [4.5, .89, -4.595], .005, metal, 8)
}
function shelfTagAt(g: T.Group, x: number, y: number, z: number, name: string) {
  const slip = shelfTag(name, '\u2022', .09)
  slip.position.set(x, y, z)
  g.add(slip)
}

// The opened set's back panel lies beside it, with a soldering iron on its spring stand and spare valves.
export function openSetParts(g: T.Group) {
  const metal = steel()
  const back = box(g, [3.79, .857, -5.06], [.34, .012, .27], '#5a4030')
  back.rotation.set(0, -.3, 0)
  for (let i = 0; i < 6; i++) box(back as unknown as T.Group, [-.12 + i * .048, .0075, -.02], [.014, .002, .15], '#1b130e')
  for (let i = 0; i < 9; i++) {
    const ring = new T.Mesh(new T.TorusGeometry(.019, .0028, 5, 16), metal)
    ring.rotation.y = Math.PI / 2
    ring.position.set(3.0 + i * .012, .877, -4.76)
    g.add(ring)
  }
  wire(g, [[3.0, .852, -4.76], [3.03, .86, -4.76], [3.13, .86, -4.76], [3.14, .852, -4.76]], .004, metal)
  rod(g, [2.99, .882, -4.76], [3.14, .884, -4.76], .0055, metal, 10)
  rod(g, [3.14, .884, -4.76], [3.25, .886, -4.755], .016, '#7a2a1c', 14)
  wire(g, [[3.25, .886, -4.755], [3.33, .853, -4.72], [3.3, .852, -4.66], [3.42, .852, -4.64]], .0038, '#181614')
}

// Glass valves, resistors and a green circuit board sorted on the newspaper, and a tray of screws.
export function valvesAndBoards(g: T.Group) {
  const r = random(833), metal = steel()
  const glass = new T.MeshPhongMaterial({ color: '#cfe0e0', transparent: true, opacity: .4, depthWrite: false, shininess: 110 })
  for (let i = 0; i < 9; i++) {
    const x = 3.62 + (i % 5) * .044 + (r() - .5) * .008, z = -4.86 + Math.floor(i / 5) * .055, tall = .045 + r() * .03
    rod(g, [x, .85, z], [x, .865, z], .016, '#2a241e', 12)
    rod(g, [x, .865, z], [x, .865 + tall, z], .0145, glass, 12)
    box(g, [x, .865 + tall * .5, z], [.011, tall * .72, .004], '#6a6a66')
    const dome = new T.Mesh(new T.SphereGeometry(.0145, 10, 5, 0, 6.3, 0, Math.PI / 2), glass)
    dome.position.set(x, .865 + tall, z)
    g.add(dome)
  }
  box(g, [2.82, .855, -4.9], [.17, .006, .12], '#2f6a42')
  const tracks = new T.Mesh(new T.PlaneGeometry(.17, .12).rotateX(-Math.PI / 2), new T.MeshLambertMaterial({ map: paintedMap('circuit', 'color') }))
  tracks.position.set(2.82, .8583, -4.9)
  g.add(tracks)
  for (let i = 0; i < 34; i++) {
    const x = 2.75 + r() * .14, z = -4.945 + r() * .09
    if (i % 3) rod(g, [x, .862, z], [x + .016, .862, z], .0032, ['#b98a52', '#3a5a8a', '#a53a2a'][i % 3], 7)
    else rod(g, [x, .858, z], [x, .874, z], .0055, i % 2 ? '#c4a23a' : '#22303a', 9)
  }
  for (const [dx, dz, w, d] of [[0, -.06, .2, .006], [0, .06, .2, .006], [-.1, 0, .006, .12], [0, 0, .006, .12], [.1, 0, .006, .12]])
    box(g, [2.56 + dx, .862, -4.8 + dz], [w, .032, d], '#8a8c84')
  box(g, [2.56, .849, -4.8], [.2, .004, .12], '#73756e')
  for (let i = 0; i < 70; i++) rod(g, [2.47 + r() * .18, .854 + r() * .008, -4.85 + r() * .1], [2.48 + r() * .18, .854 + r() * .008, -4.85 + r() * .1], .0022, metal, 5)
}

// Screwdrivers with fluted handles and bright shafts, standing in a drilled block.
export function driverRack(g: T.Group) {
  const metal = steel()
  box(g, [4.2, .872, -4.86], [.27, .048, .062], '#8a6238')
  for (const [i, tone] of ['#b3271e', '#d0a02c', '#2a5c46', '#2c4a7a', '#b3271e', '#1c1a18'].entries()) {
    const x = 4.095 + i * .042, tall = .06 + (i % 3) * .016
    rod(g, [x, .896, -4.86], [x, .896 + tall, -4.86], .0035, metal, 8)
    rod(g, [x, .896 + tall, -4.86], [x, .896 + tall + .012, -4.86], .007, metal, 10)
    rod(g, [x, .908 + tall, -4.86], [x, .962 + tall, -4.86], .0125, tone, 8)
    rod(g, [x, .962 + tall, -4.86], [x, .974 + tall, -4.86], .009, tone, 8)
  }
}

// Each set in for repair carries the customer's tag on a string.
export function radioTickets(g: T.Group) {
  const r = random(97)
  const spots: [number, number, number][] = [[2.46, .41, -4.89], [2.92, .41, -4.89], [3.38, .41, -4.89], [3.84, .41, -4.89], [4.3, .41, -4.89],
    [2.5, .63, -4.94], [3.38, .63, -4.94], [3.82, .63, -4.94], [2.48, .98, -4.96]]
  for (const [i, [x, y, z]] of spots.entries()) {
    wire(g, [[x + .05, y + .01, z - .02], [x + .06, y - .02, z + .006]], .001, '#c9b990')
    const slip = shelfTag(['\u9673\u5e2b\u5976', '\u963f\u5f37', '\u674e\u751f', '\u4e09\u6a13\u9ec3', '\u5df2\u4fee\u597d'][i % 5], ['$8', '$12', '$5'][i % 3], .062, i % 4 === 3 ? '#d9a09a' : '#e8dab2')
    slip.position.set(x + .06, y - .036, z + .008)
    slip.rotation.z = (r() - .5) * .3
    g.add(slip)
  }
}

// Clocks waiting on the wall above the bench, each stopped at its own time.
export function wallClocks(g: T.Group) {
  const r = random(5151)
  for (const [i, [x, y, size]] of ([[2.45, 1.62, .13], [2.82, 1.78, .1], [3.14, 1.58, .115], [3.5, 1.82, .09], [4.3, 1.66, .14]] as const).entries()) {
    const face = canvasMap(128, 128, c => {
      c.fillStyle = '#ece5cf'; c.beginPath(); c.arc(64, 64, 62, 0, 7); c.fill()
      c.fillStyle = '#1d1a16'
      for (let k = 0; k < 12; k++) { c.save(); c.translate(64, 64); c.rotate(k * Math.PI / 6); c.fillRect(-2, -55, 4, k % 3 ? 7 : 13); c.restore() }
      for (const [a, long, wide] of [[r() * 6.3, 30, 6], [r() * 6.3, 46, 3]] as const) {
        c.save(); c.translate(64, 64); c.rotate(a); c.fillRect(-wide / 2, -long, wide, long + 8); c.restore()
      }
    })
    const z = -5.315
    rod(g, [x, y, z - .03], [x, y, z + .025], size, ['#5f3a1f', '#2c4a3a', '#8a2a20', '#b4a26a', '#3a3a38'][i], i === 0 ? 8 : 32)
    const dial = new T.Mesh(new T.CircleGeometry(size * .82, 32), new T.MeshLambertMaterial({ map: face, emissive: '#2a281f' }))
    dial.position.set(x, y, z + .027)
    g.add(dial)
    if (i % 2 === 0) {
      box(g, [x, y - size - .08, z], [size * .7, .16, .03], '#4a2c18')
      wire(g, [[x, y - size, z + .02], [x, y - size - .12, z + .022]], .0022, '#b89a52')
      rod(g, [x, y - size - .12, z + .012], [x, y - size - .12, z + .028], .022, '#b89a52', 20)
    }
  }
}

// A stitched seat on the stool, a ring brace and splayed feet.
export function stoolSeat(g: T.Group) {
  const pad = new T.Mesh(new T.SphereGeometry(.158, 28, 8, 0, 6.3, 0, Math.PI / 2), new T.MeshPhongMaterial({ color: '#8a3b26', shininess: 30 }))
  pad.scale.y = .22
  pad.position.set(3.2, .498, -4.38)
  g.add(pad)
  const piping = new T.Mesh(new T.TorusGeometry(.158, .007, 7, 40), new T.MeshLambertMaterial({ color: '#4a1c12' }))
  piping.rotation.x = Math.PI / 2
  piping.position.set(3.2, .5, -4.38)
  g.add(piping)
  const metal = steel()
  for (let i = 0; i < 3; i++) {
    const a = i / 3 * Math.PI * 2 + .4, x = 3.2 + Math.cos(a) * .17, z = -4.38 + Math.sin(a) * .17
    rod(g, [3.2, .24, -4.38], [x, .012, z], .016, metal, 10)
    rod(g, [x, 0, z], [x, .024, z], .024, '#1c1a16', 12)
  }
  box(g, [3.3, .53, -4.33], [.09, .006, .06], '#7a7466').rotation.y = .5
}

// A felt mat, the handset flex and a card of customers' numbers under the telephone.
export function telephoneCorner(g: T.Group) {
  box(g, [2.86, .848, -5.1], [.3, .006, .25], '#6a2a24')
  const slip = shelfTag('\u96fb\u8a71', '3-825 661', .12)
  slip.position.set(2.86, .835, -4.955)
  g.add(slip)
  for (let i = 0; i < 3; i++) box(g, [2.66, .852 + i * .012, -5.1], [.13, .01, .18], i % 2 ? '#2c4a5a' : '#8a2a22').rotation.y = .06 * i
  wire(g, [[2.95, .9, -5.16], [3.06, .855, -5.22], [3.14, .85, -5.28], [3.18, .6, -5.3]], .0042, '#1d1b19')
}

export type ShelvedSet = { piece: T.Group, model: number, row: number, slot: number }

// What makes a shelf of sets a repairer's stock: each stands in its own shade, its mains lead hangs over the
// lip, small sets have their aerials left out and every other one carries a job ticket. Placed in each set's
// frame, where the front is +Z and the shelf lip lies .235 in front of the middle.
export function shelfSets(g: T.Group, sets: ShelvedSet[]) {
  const r = random(6011), metal = steel()
  const flex = new T.MeshStandardMaterial({ color: '#1a1816', roughness: .55 })
  const plug = new T.MeshStandardMaterial({ color: '#d9d2bd', roughness: .5 })
  for (const { piece, model, row, slot } of sets) {
    const small = model > 1, wide = small ? .36 : .53
    const shade = contactShadow(wide + .09, .4, .0015)
    piece.add(shade)
    // Lead from the back of the case, along the board and down over the front.
    const side = (row + slot) % 2 ? 1 : -1, edge = side * (wide / 2 - .025), drop = .016 + r() * .045
    wire(piece, [[side * .1, .075, -.13], [edge * .9, .006, -.09], [edge + side * (r() - .5) * .03, .006, .05 + r() * .06],
      [edge - side * .02, .006, .238], [edge - side * .016, -drop * .6, .248], [edge - side * (.02 + r() * .03), -drop, .246]], .0042, flex)
    const last = edge - side * .03
    box(piece, [last, -drop - .011, .246], [.017, .022, .012], (row + slot) % 3 ? flex : plug)
    for (const x of [-.006, .006]) box(piece, [last + x * .65, -drop - .027, .246], [.0025, .011, .004], metal)
    if (small && slot % 2 === 0) {
      const lean = .11 + r() * .07
      for (const s of [-1, 1]) {
        rod(piece, [s * .018, .3, -.1], [s * (.018 + lean * .55), .37, -.11], .0038, metal, 8)
        rod(piece, [s * (.018 + lean * .55), .37, -.11], [s * (.018 + lean * 1.25), .43, -.12], .0024, metal, 6)
        rod(piece, [s * (.018 + lean * 1.25), .43, -.12], [s * (.018 + lean * 1.3), .434, -.121], .0055, metal, 8)
      }
    }
    if ((row * 3 + slot) % 2 === 0) {
      const x = -side * (wide * .28)
      wire(piece, [[x - .012, .05, .17], [x - .004, .004, .239], [x, -.022, .246]], .0009, '#c9b990')
      const slip = shelfTag(['\u9673\u5e2b\u5976', '\u963f\u5f37', '\u674e\u751f', '\u4e09\u6a13\u9ec3', '\u7b49\u96f6\u4ef6'][(row + slot * 2) % 5], ['$25', '$40', '$18'][slot % 3], .072, slot % 3 === 2 ? '#d9a09a' : '#e8dab2')
      slip.position.set(x, -.04, .247)
      slip.rotation.z = (r() - .5) * .35
      piece.add(slip)
    }
  }
  // Angle-iron lips under each board, on end and middle bearers.
  const iron = new T.MeshStandardMaterial({ color: '#4c473d', roughness: .6, metalness: .55 })
  for (let row = 0; row < 5; row++) {
    const y = .06 + row * .5 - .015
    box(g, [4.978, y - .022, -4.2], [.006, .018, 2.14], iron)
    for (const z of [-5.26, -4.2, -3.14]) {
      box(g, [5.22, y - .022, z], [.47, .014, .022], iron)
      wire(g, [[5.44, y - .15, z], [5.08, y - .03, z]], .006, iron)
      for (const x of [4.976, 5.4]) rod(g, [x - .004, y - .022, z], [x, y - .022, z], .006, metal, 8)
    }
  }
}

// PVC, old braided cotton flex and enamelled winding wire, shared between hanks.
const hankFinishes = new Map<string, T.MeshStandardMaterial>()
function finish(color: string, roughness: number, metalness = 0, map?: T.Texture) {
  const key = color + roughness + (map ? 'm' : '')
  let made = hankFinishes.get(key)
  if (!made) hankFinishes.set(key, made = new T.MeshStandardMaterial({ color, roughness, metalness, map }))
  return made
}
let braid: T.Texture | undefined
function braided() {
  if (braid) return braid
  braid = canvasMap(64, 32, c => {
    c.fillStyle = '#e8e2d4'
    c.fillRect(0, 0, 64, 32)
    c.strokeStyle = '#3c2f22a0'
    c.lineWidth = 2
    for (let x = -32; x < 96; x += 8) for (const lean of [32, -32]) { c.beginPath(); c.moveTo(x, 0); c.lineTo(x + lean, 32); c.stroke() }
  })
  braid.wrapS = braid.wrapT = T.RepeatWrapping
  braid.repeat.set(70, 1)
  return braid
}

// One length of flex looped over a nail: the turns gather at the top and spread where their weight hangs.
// The wall is at z = wall, facing -Z. Top of the nail at y 1.36.
export function flexHank(g: T.Group, index: number, x: number, wall: number, size: number, lay: number[]) {
  const r = random(911 + index * 37)
  const kind = index % 4, braidedFlex = index === 2 || index === 6
  const tone = ['#2c2925', '#8c2c20', '#c7bb9b', '#2f4d6b'][kind]
  const flex = braidedFlex ? finish('#b9a982', .85, 0, braided()) : finish(tone, .42)
  const thick = index === 3 || index === 7 ? .0026 : .0034
  const turns = 8 + index % 3, top = 1.356
  const long = size * (2.15 + .5 * lay[0]), lean = (lay[1] - .5) * .16
  // A point of one turn; a runs from 0 at the nail round to 2 pi back at the nail.
  const at = (turn: number, a: number, wide: number, drop: number, skew: number) => {
    const down = (1 - Math.cos(a)) / 2
    return new T.Vector3(x + Math.sin(a) * wide * (.42 + .58 * Math.sqrt(down)) + (lean + skew) * down * long,
      top - down * drop + .004 * Math.sin(a * 3 + turn) * down,
      wall - .012 - (1 - down) * (.012 + .0028 * (turn % 6)) - down * .0042 * (turn % 5) - .003 * Math.sin(a * 2 + turn * 2) * down)
  }
  const points: T.Vector3[] = []
  const shapes = Array.from({ length: turns }, () => [size * (.82 + r() * .26), long * (.87 + r() * .18), (r() - .5) * .11])
  // The loose end trails down from the nail before and after the turns.
  const tail = .06 + r() * .11
  points.push(new T.Vector3(x - .058 - lay[2] * .02, top - long * .42 - tail, wall - .016), new T.Vector3(x - .016 - lay[2] * .018, top - long * .42, wall - .024),
    new T.Vector3(x - .034, top - long * .2, wall - .033),
    new T.Vector3(x - .006, top - .008, wall - .042))
  shapes.forEach(([wide, drop, skew], turn) => {
    for (let k = 1; k <= 12; k++) points.push(at(turn, k / 12 * Math.PI * 2, wide, drop, skew))
  })
  const end = new T.Vector3(x + .02 + lay[3] * .05, top - long * (.3 + r() * .65), wall - .024)
  points.push(new T.Vector3(x + .016, top - long * .1, wall - .044), new T.Vector3(x + .048 - lay[3] * .03, top - long * .26, wall - .038), end)
  const curve = new T.CatmullRomCurve3(points, false, 'centripetal')
  g.add(new T.Mesh(new T.TubeGeometry(curve, points.length * 4, thick, 6), flex))
  // Both ends are stripped to bare copper in two cores.
  const copper = finish('#b4703a', .35, .85)
  for (const [tip, way] of [[points[0], -1], [end, 1]] as const) for (const s of [-1, 1])
    wire(g, [[tip.x, tip.y, tip.z], [tip.x + s * .005, tip.y - .012, tip.z - .002], [tip.x + s * .009 + way * .002, tip.y - .024, tip.z - .003]], .0011, copper)
  // Turns of tape cinch the bundle on each side.
  const tape = finish(index % 3 ? '#d5c6a0' : '#1d1c1b', .6)
  for (const a of [Math.PI * .62, Math.PI * 1.55]) {
    const all = shapes.map(([wide, drop, skew], turn) => at(turn, a, wide, drop, skew))
    const box3 = new T.Box3().setFromPoints(all), mid = box3.getCenter(new T.Vector3()), span = box3.getSize(new T.Vector3())
    const along = at(0, a + .05, size, long, 0).sub(at(0, a - .05, size, long, 0)).normalize()
    const band = new T.Mesh(new T.CylinderGeometry(1, 1, .017, 14, 1, true), tape)
    band.position.copy(mid)
    band.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), along)
    const across = Math.hypot(span.x * along.y, span.y * along.x) / 2 + thick
    band.scale.set(across, 1, span.z / 2 + thick)
    g.add(band)
    if (a < Math.PI && index % 2 === 0) {
      const slip = shelfTag(['\u96fb\u7dda', '\u5929\u7dda', '\u82b1\u7dda'][index % 3], ['$2', '$3', '$1'][index % 3], .056)
      slip.position.set(mid.x + .012, mid.y - .045, box3.min.z - .006)
      slip.rotation.y = Math.PI
      g.add(slip)
      wire(g, [[mid.x, mid.y, box3.min.z - .002], [mid.x + .012, mid.y - .03, box3.min.z - .005]], .0007, '#c9b990')
    }
  }
  // A bent nail driven into the wall, with the rust it has bled below.
  const rust = finish('#5a3d28', .7, .5)
  wire(g, [[x, top - .004, wall], [x, top - .002, wall - .05], [x, top + .014, wall - .056]], .0038, rust)
  const shade = contactShadow(size * 2.5, long * 1.2, 0)
  shade.rotation.x = Math.PI
  shade.position.set(x + lean * long / 2 + .012, top - long / 2 - .018, wall - .002)
  g.add(shade)
}

// The 7/F consulting room's floor: cream and grey-green squares, the ways worn across them and the old stains.
// No photograph shows this room, so all of it is inferred, placed from the furniture in rooms/clinic.
// Metres in the room's own plan: the door is in the north wall, the washroom door in the south-west corner.
import { random } from '../../../../../engine/objects'
import { quarry, type Floor } from './flat-floor'
import { blob, crack, hex, type Draw, type Point } from './flat-shell'

// Door to washroom; door to the examining table and on to the couch; the doctor's way to the desk chair.
const ways: Point[][] = [
  [[.68, 0], [.78, .8], [.66, 1.5], [.6, 2.2]],
  [[.68, 0], [1.0, .95], [1.6, 1.6], [2.3, 1.68], [2.25, 2.55]],
  [[1.0, .95], [1.65, .92], [2.2, .9]],
]
// Where metal feet have stood wet: the examining table, the couch and the two drip stands.
const feet: Point[] = [[2.04, 1.01], [2.66, 1.01], [2.04, 1.39], [2.66, 1.39], [1.56, 2.73], [3.24, 2.73], [3.06, 1.45], [2.5, 2.36]]
// Dried spills as [x, z, radius, colour]: iodine and mercurochrome by the table, grey water under the basin.
const stains: [number, number, number, string][] = [
  [2.62, 1.68, .13, '#5a2a08'], [2.38, 1.82, .05, '#5a2a08'], [1.86, 1.34, .07, '#5e1c14'], [.36, 1.82, .2, '#3a3322'],
  [1.32, 2.5, .11, '#4a3718'], [3.0, 2.3, .07, '#3a2410'],
]
// A settling crack from under the east window, and a short one off the washroom's corner.
const cracks: Point[][] = [[[3.35, 1.95], [2.75, 2.08], [2.2, 1.98], [1.7, 2.12], [1.28, 1.86]], [[1.2, 2.23], [1.45, 2.55], [1.42, 2.86]]]
// Tiles by their column and row: one lost and filled with cement, two replaced from another batch.
const filled = [5, 6], replaced: [number, number, string][] = [[2, 3, '#aca07c'], [9, 8, '#66786a']]

// Points every few centimetres along each way, with the direction walked.
function along(step: number, visit: (x: number, z: number, dx: number, dz: number) => void) {
  for (const way of ways) for (let p = 1; p < way.length; p++) {
    const [a, b] = [way[p - 1], way[p]], long = Math.hypot(b[0] - a[0], b[1] - a[1])
    for (let d = 0; d < long; d += step) visit(a[0] + (b[0] - a[0]) * d / long, a[1] + (b[1] - a[1]) * d / long, (b[0] - a[0]) / long, (b[1] - a[1]) / long)
  }
}

function trace(c: Draw, r: () => number, points: Point[], s: number, width: number, colour: string) {
  c.strokeStyle = colour
  c.lineWidth = width
  c.beginPath()
  c.moveTo(points[0][0] * s, points[0][1] * s)
  for (let p = 1; p < points.length; p++) for (let k = 1; k <= 8; k++) {
    const [a, b] = [points[p - 1], points[p]], jag = k === 8 ? 0 : .022
    c.lineTo((a[0] + (b[0] - a[0]) * k / 8 + (r() - .5) * jag) * s, (a[1] + (b[1] - a[1]) * k / 8 + (r() - .5) * jag) * s)
  }
  c.stroke()
}

// A pool's outline: round, with a few slow bulges, as liquid lies before it dries.
function pool(r: () => number, x: number, z: number, radius: number) {
  const path = new Path2D(), [a, b, turn] = [r() * 7, r() * 7, r() * 7], squash = .6 + r() * .35
  for (let i = 0; i <= 48; i++) {
    const at = i / 48 * Math.PI * 2, k = radius * (1 + .2 * Math.sin(at * 3 + a) + .1 * Math.sin(at * 7 + b) + (r() - .5) * .06)
    const px = Math.cos(at) * k, pz = Math.sin(at) * k * squash
    path.lineTo(x + px * Math.cos(turn) - pz * Math.sin(turn), z + px * Math.sin(turn) + pz * Math.cos(turn))
  }
  return path
}

function colour(c: Draw, s: number) {
  const r = random(761), t = quarry * s
  for (const [i, j, tone] of replaced) {
    c.fillStyle = hex(tone, .72)
    c.fillRect(i * t + 2, j * t + 2, t - 4, t - 4)
  }
  // Glaze ground off down the middle of each way, the loosened dirt pushed out to either side.
  along(.05, (x, z, dx, dz) => {
    blob(c, (x + (r() - .5) * .08) * s, (z + (r() - .5) * .08) * s, .2 * s, .2 * s, '#cabd9c', .048)
    for (const side of [-1, 1]) {
      const off = side * (.2 + r() * .09)
      blob(c, (x - dz * off) * s, (z + dx * off) * s, (.05 + r() * .08) * s, (.05 + r() * .08) * s, '#33250f', .07 + r() * .08)
    }
    // Grit dragged underfoot scratches along the way walked.
    for (let k = 0; k < 3; k++) {
      const off = (r() - .5) * .34, turn = Math.atan2(dz, dx) + (r() - .5) * .9, long = (.012 + r() * .05) * s
      const px = (x - dz * off) * s, py = (z + dx * off) * s
      c.strokeStyle = hex(r() < .6 ? '#3b2d1c' : '#e8ddc0', .16 + r() * .22)
      c.lineWidth = .7 + r() * .6
      c.beginPath(); c.moveTo(px, py); c.lineTo(px + Math.cos(turn) * long, py + Math.sin(turn) * long); c.stroke()
    }
  })
  // The chair pushed back from the desk and the waiting stool dragged about.
  for (const [x, z] of [[2.25, .85], [2.95, .82]]) for (let i = 0; i < 34; i++) {
    const turn = r() * 7
    c.strokeStyle = hex(r() < .7 ? '#20160c' : '#ded3b6', .18 + r() * .3)
    c.lineWidth = .8 + r()
    c.beginPath(); c.arc((x + (r() - .5) * .28) * s, (z + (r() - .5) * .2) * s, (.03 + r() * .12) * s, turn, turn + .3 + r() * .8); c.stroke()
  }
  // Each spill dried from the outside in, leaving a darker rim and the drops thrown round it.
  for (const [x, z, radius, tone] of stains) {
    const path = pool(r, x * s, z * s, radius * s)
    c.fillStyle = hex(tone, .34)
    c.fill(path)
    c.strokeStyle = hex(tone, .7)
    c.lineWidth = 1.6
    c.stroke(path)
    for (let i = 0; i < radius * 160; i++) {
      const a = r() * 7, far = radius * (1 + r() ** 2 * 1.3)
      c.fillStyle = hex(tone, .35 + r() * .4)
      c.beginPath(); c.arc((x + Math.cos(a) * far) * s, (z + Math.sin(a) * far) * s, .7 + r() ** 3 * 3, 0, 7); c.fill()
    }
  }
  // Drips carried from the table to the basin.
  for (let k = 0; k < 17; k++) {
    const u = k / 16
    c.fillStyle = hex('#5c2208', .6 - u * .35)
    c.beginPath(); c.arc((2.3 - 1.85 * u + (r() - .5) * .09) * s, (1.68 + .1 * u + (r() - .5) * .09) * s, (.003 + r() * .006) * s, 0, 7); c.fill()
  }
  for (const [x, z] of feet) {
    blob(c, x * s, z * s, .05 * s, .045 * s, '#6e3810', .34)
    const from = r() * 7
    c.strokeStyle = '#5a2a0a99'
    c.lineWidth = 2
    c.beginPath(); c.arc(x * s, z * s, .019 * s, from, from + 3 + r() * 3); c.stroke()
  }
  // The cement is grey, pitted, and stands a little short of the tiles round it.
  const [i, j] = filled
  c.fillStyle = '#726b5c'
  c.fillRect(i * t + 1, j * t + 1, t - 2, t - 2)
  for (let n = 0; n < 90; n++) blob(c, (i + r()) * t, (j + r()) * t, 2 + r() * 5, 2 + r() * 5, r() < .5 ? '#2c2619' : '#aaa390', .3)
  for (const line of cracks) trace(c, r, line, s, 1.5, '#241a0ecc')
  // Single tiles cracked corner to corner by something dropped.
  for (let n = 0; n < 7; n++) crack(c, r, (.3 + r() * 2.7) * s, (.3 + r() * 1.8) * s, .12 * s + r() * .1 * s, '#2a1f12aa', 1)
}

function gloss(c: Draw, s: number) {
  along(.06, (x, z) => blob(c, x * s, z * s, .2 * s, .2 * s, '#d4d4d4', .08))
  // Sticky residue still takes the light; the cement does not.
  for (const [x, z, radius] of stains) blob(c, x * s, z * s, radius * s, radius * s * .8, '#484848', .55)
  const t = quarry * s
  c.fillStyle = '#eeeeee'
  c.fillRect(filled[0] * t, filled[1] * t, t, t)
}

function bump(c: Draw, s: number) {
  const r = random(761), t = quarry * s
  c.fillStyle = '#5c5c5c'
  c.fillRect(filled[0] * t + 1, filled[1] * t + 1, t - 2, t - 2)
  for (const line of cracks) trace(c, r, line, s, 1.8, '#383838')
}

export const clinicFloor: Floor = {
  kind: 'tiles', seed: 751, colours: ['#bdb59a', '#87907f'],
  // The ways and spills are painted here, and tiles break as tiles, not in the ragged holes of lino.
  path: [], broken: 0, joint: 1.8, over: { colour, gloss, bump },
}

import * as T from 'three'
import { suspend } from '../../../../engine/cloth'
import { box, random, rod, type XYZ } from '../../../../engine/objects'
import { canvasMap } from '../../../materials/canvas-map'
import { weave } from '../cloth'

// A thin cotton blind sewn into a sleeve and slid on a bamboo rod, which rests in two hooks screwed to the wall.
// The origin is the middle of the rod. The cloth hangs about z = 0 and +Z is into the room.

export type WindowBlind = {
  // Half the length of the rod. Make it longer than half the window, so that both hooks find wall.
  reach?: number
  // How far the rod stands off the wall face.
  stand?: number
  // Window bars behind the cloth, as places along the rod from its middle: the daylight throws their shadows through it.
  bars?: number[]
}

const width = .69, drop = .81, middle = -.01, rodRadius = .008, sleeve = .0125
const wide = 512, tall = 600
// The strip at the top of the picture that goes round the rod.
const casing = .07

const smooth = (a: number, b: number, v: number) => {
  const t = Math.min(1, Math.max(0, (v - a) / (b - a)))
  return t * t * (3 - 2 * t)
}

// Both pictures share one layout: left to right across the cloth, top to bottom down it.
function paint(c: CanvasRenderingContext2D, lit: boolean, bars: number[]) {
  const r = random(48)
  const dye = c.createLinearGradient(0, 0, wide, tall)
  dye.addColorStop(0, lit ? '#d6cbb0' : '#b09c77')
  dye.addColorStop(.58, lit ? '#f4ead0' : '#d4c5a2')
  dye.addColorStop(1, lit ? '#cdbf9e' : '#a6906d')
  c.fillStyle = dye
  c.fillRect(0, 0, wide, tall)
  // Uneven yarn: thick and thin threads both ways.
  for (let i = 0; i < 220; i++) {
    c.fillStyle = i % 2 ? 'rgba(255,240,202,.16)' : 'rgba(92,72,48,.11)'
    if (i % 3) c.fillRect(0, r() * tall, wide, .8 + r() * 1.6)
    else c.fillRect(r() * wide, 0, .8 + r() * 1.4, tall)
  }
  for (let i = 0; i < 9000; i++) {
    c.fillStyle = i % 2 ? 'rgba(255,240,202,.24)' : 'rgba(102,83,64,.2)'
    c.fillRect(r() * wide, r() * tall, 1, 1 + r() * 5)
  }
  const blot = (x: number, y: number, size: number, inner: string, outer: string) => {
    const g = c.createRadialGradient(x, y, 0, x, y, size)
    g.addColorStop(0, inner)
    g.addColorStop(1, outer)
    c.fillStyle = g
    c.fillRect(x - size, y - size, size * 2, size * 2)
  }
  if (lit) {
    // Soft shadows of the iron bars outside.
    for (const at of bars) {
      const x = (at - middle + width / 2) / width * wide
      const g = c.createLinearGradient(x - 18, 0, x + 18, 0)
      g.addColorStop(0, 'rgba(60,46,32,0)')
      g.addColorStop(.5, 'rgba(60,46,32,.34)')
      g.addColorStop(1, 'rgba(60,46,32,0)')
      c.fillStyle = g
      c.fillRect(x - 18, 0, 36, tall)
    }
  } else {
    // Sun has bleached the middle, where the window is brightest.
    blot(wide * .55, tall * .36, wide * .5, 'rgba(238,228,200,.3)', 'rgba(238,228,200,0)')
  }
  // Rain has blown in along the foot and dried in rings with a brown edge.
  for (const [x, y, size] of [[.8, .86, 62], [.68, .93, 44], [.13, .78, 30]]) {
    c.save()
    c.translate(x * wide, y * tall)
    c.beginPath()
    for (let i = 0; i <= 40; i++) {
      const a = i / 40 * Math.PI * 2, far = size * (1 + .16 * Math.sin(a * 5 + x * 9) + .08 * Math.sin(a * 11))
      c.lineTo(Math.cos(a) * far, Math.sin(a) * far * .7)
    }
    c.fillStyle = 'rgba(132,94,48,.13)'
    c.fill()
    c.strokeStyle = 'rgba(112,74,36,.34)'
    c.lineWidth = 2.5
    c.stroke()
    c.restore()
  }
  // Mildew specks low down, and grey thumb marks on the edge it is drawn back by.
  for (let i = 0; i < 240; i++) {
    c.fillStyle = 'rgba(52,56,40,' + (.12 + r() * .26) + ')'
    c.beginPath()
    c.arc(r() * wide, tall * (1 - r() ** 3 * .3), .6 + r() * 1.7, 0, 7)
    c.fill()
  }
  for (let i = 0; i < 16; i++) blot(wide - 6 - r() * 34, tall * (.6 + r() * .22), 9 + r() * 14, 'rgba(62,48,34,.2)', 'rgba(62,48,34,0)')
  // A patch from a whiter cloth, sewn over a tear. Two layers let less light through.
  c.fillStyle = lit ? 'rgba(96,78,54,.3)' : 'rgba(214,208,190,.7)'
  c.fillRect(96, 404, 62, 52)
  const stitch = (points: number[], color: string) => {
    c.strokeStyle = color
    c.lineWidth = 1.6
    c.setLineDash([6, 4])
    c.beginPath()
    for (let i = 0; i < points.length; i += 2) c.lineTo(points[i], points[i + 1])
    c.stroke()
    c.setLineDash([])
  }
  stitch([100, 408, 154, 408, 154, 452, 100, 452, 100, 408], 'rgba(78,60,42,.65)')
  // The sleeve, both side hems and the deep foot hem are folded double.
  const fold = lit ? 'rgba(70,52,34,.34)' : 'rgba(110,88,60,.18)'
  c.fillStyle = fold
  c.fillRect(0, 0, wide, tall * casing)
  c.fillRect(0, 0, 14, tall)
  c.fillRect(wide - 14, 0, 14, tall)
  c.fillRect(0, tall - 34, wide, 34)
  for (const y of [tall * casing + 3, tall - 31, tall - 7]) stitch([0, y, wide, y], 'rgba(82,64,44,.6)')
  for (const x of [13, wide - 13]) stitch([x, 0, x, tall], 'rgba(82,64,44,.55)')
}

const made = new Map<string, T.MeshStandardMaterial>()
function cotton(bars: number[]) {
  const key = bars.join()
  let material = made.get(key)
  if (!material) {
    material = weave(new T.MeshStandardMaterial({
      map: canvasMap(wide, tall, c => paint(c, false, bars)),
      // Daylight through the thin cloth: the hems, the patch and the bars show against it.
      emissive: '#b39b70', emissiveMap: canvasMap(wide, tall, c => paint(c, true, bars)), emissiveIntensity: .2,
      side: T.DoubleSide,
    }), width, drop)
    made.set(key, material)
  }
  return material
}

// A sheet whose points come from place(u, v): u across from the left, v down from the top of the picture.
function sheet(columns: number, rows: number, top: number, bottom: number, place: (u: number, v: number) => XYZ) {
  const geometry = new T.PlaneGeometry(1, 1, columns, rows), at = geometry.attributes.position, uv = geometry.attributes.uv
  for (let i = 0; i < at.count; i++) {
    const u = uv.getX(i), v = bottom + (top - bottom) * uv.getY(i)
    at.setXYZ(i, ...place(u, v))
    uv.setY(i, 1 - v)
  }
  geometry.computeVertexNormals()
  return geometry
}

// Where the hanging part goes. Small gathers under the rod open into a few broad folds lower down.
function hang(u: number, v: number): XYZ {
  const s = (v - casing) / (1 - casing), side = u - .5
  const gathers = Math.sin(u * 61 + 1.3 * Math.sin(u * 17)) * .0045 * (1 - smooth(0, .34, s))
  const folds = Math.sin(u * 23 + .9 * Math.sin(s * 3 + u * 5)) * .019 * smooth(0, .55, s)
  const crease = .0022 * Math.sin(s * 31 + u * 9) * Math.sin(u * 13 - s * 7)
  // It hangs askew, the right side lower, and the foot scallops between the folds.
  const hem = .052 * u + .014 * Math.sin(u * 13) + .005 * Math.sin(u * 31)
  // The sides draw in a little below the sleeve, and the loose right corner curls into the room.
  const x = middle + side * width * (1 - .045 * Math.sin(Math.PI * Math.min(1, s * 1.1))) +
    s * (.026 * u - .012 * Math.sin(s * 3))
  const z = sleeve * (1 - smooth(0, .12, s)) + gathers + folds + crease + .045 * u ** 7 * s ** 4
  return [x, -sleeve * .2 - (drop * (1 - casing)) * s - hem * s ** 3, z]
}

export function windowBlind({ reach = .415, stand = .014, bars = [] }: WindowBlind = {}) {
  const g = new T.Group(), material = cotton(bars), cloth = new T.Group()

  cloth.add(new T.Mesh(sheet(72, 40, casing, 1, hang), material))
  // The sleeve goes from the front face over the top of the rod and down behind it, puckered where it is gathered.
  cloth.add(new T.Mesh(sheet(72, 10, 0, casing, (u, v) => {
    const t = v / casing, a = 1.3 * Math.PI * (1 - t)
    const pucker = sleeve + .0022 * Math.sin(u * 61 + 1.3 * Math.sin(u * 17)) * Math.sin(t * Math.PI)
    const front = smooth(.82, 1, t)
    return [middle + (u - .5) * width, Math.sin(a) * pucker * (1 - front) - sleeve * .2 * front,
      Math.cos(a) * pucker * (1 - front) + hang(u, casing)[2] * front]
  }), material))
  // The folded hems have thickness: a roll along the foot and down both sides.
  const roll = (radius: number, points: (t: number) => [number, number]) => {
    const path = new T.CatmullRomCurve3(Array.from({ length: 49 }, (_, i) => new T.Vector3(...hang(...points(i / 48)))))
    const geometry = new T.TubeGeometry(path, 48, radius, 5), uv = geometry.attributes.uv
    for (let i = 0; i < uv.count; i++) {
      const [u, v] = points(uv.getX(i))
      uv.setXY(i, .01 + u * .98, 1 - Math.min(.99, v))
    }
    cloth.add(new T.Mesh(geometry, material))
  }
  roll(.0034, t => [t, 1])
  for (const u of [0, 1]) roll(.0018, t => [u, casing + t * (1 - casing)])
  g.add(cloth)
  suspend(cloth, width, drop, .05, .003)

  const bamboo = new T.MeshStandardMaterial({ color: '#8a7040', roughness: .55 })
  const dark = new T.MeshStandardMaterial({ color: '#4a3a22', roughness: .8 })
  const iron = new T.MeshStandardMaterial({ color: '#4c4438', roughness: .6, metalness: .55 })
  rod(g, [-reach - .012, 0, 0], [reach + .012, 0, 0], rodRadius, bamboo, 12)
  // Bamboo joints, and the pale cut ends with their dark hollows.
  for (const x of [-reach * .93, reach * .9]) rod(g, [x - .003, 0, 0], [x + .003, 0, 0], rodRadius + .0012, dark, 12)
  for (const end of [-1, 1]) {
    const x = end * (reach + .012)
    rod(g, [x, 0, 0], [x + end * .0008, 0, 0], rodRadius * .5, dark, 10)
    // A plate with two screws, an arm under the rod and a lip that stops it rolling off.
    const at = end * (reach - .014), face = -stand
    box(g, [at, -.008, face + .0015], [.022, .046, .003], iron)
    for (const y of [-.025, .009]) rod(g, [at, y, face + .003], [at, y, face + .0048], .0032, dark, 8)
    rod(g, [at, -.02, face + .002], [at, -rodRadius - .0028, 0], .0028, iron, 8)
    rod(g, [at, -rodRadius - .0028, -.002], [at, -rodRadius - .0028, rodRadius + .004], .0028, iron, 8)
    rod(g, [at, -rodRadius - .0028, rodRadius + .004], [at, rodRadius * .4, rodRadius + .004], .0028, iron, 8)
  }
  return g
}

import * as T from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { random } from '../../../../engine/objects'
import { canvasMap } from '../../../materials/canvas-map'
import { desktopHigh, tier } from '../../../../engine/quality'
import { fbm, noise } from './noise'

// A patched flat roof: grey cement screed with rain ponded and dried on it, what is left of an old black tar coat,
// newer mends in cement and bitumen, cracks (some run with tar), and black silt and grit banked along the edges.
// Metres, centred, the deck at y = 0.

const smooth = T.MathUtils.smoothstep

type Mend = { x: number, z: number, a: number, b: number, turn: number, tone: number[], rough: number, high: number }

// Each mend as a share of the deck (x, z), its half size in metres, and how it was made.
const MENDS: Mend[] = [
  // Fresh cement, trowelled on: pale.
  { x: -.17, z: -.29, a: .5, b: .36, turn: .14, tone: [182, 180, 171], rough: 232, high: 26 },
  // A sheet of bitumen felt stuck over a leak: black, with a dull shine.
  { x: .24, z: .17, a: .34, b: .56, turn: -.09, tone: [47, 46, 46], rough: 150, high: 30 },
  // An older, darker cement patch, and a small one on top of the felt's corner.
  { x: -.27, z: .34, a: .42, b: .24, turn: .46, tone: [106, 103, 96], rough: 240, high: 18 },
  { x: .14, z: .29, a: .17, b: .13, turn: .3, tone: [172, 166, 153], rough: 235, high: 48 },
]

// Where the upper width of felt ends on the lower: across the sheet, p, how far down it, q.
const lapAt = (i: number) => (noise(i * .8, 3) - .5) * .045 + .06

function paint(wide: number, long: number, size: number, seed: number, tarred: number) {
  const w = size, h = Math.min(size * 2, Math.round(size * long / wide))
  const colour = new ImageData(w, h), relief = new ImageData(w, h), shine = new ImageData(w, h)
  const screed = [160, 154, 141], pale = [178, 171, 155], damp = [112, 107, 97], tar = [57, 53, 50], silt = [58, 52, 43]
  const mends = MENDS.map(m => ({ ...m, x: m.x * wide, z: m.z * long, cos: Math.cos(m.turn), sin: Math.sin(m.turn) }))
  const r = random(seed + 7)
  const blend = (c: number[], to: number[], k: number) => { for (let n = 0; n < 3; n++) c[n] += (to[n] - c[n]) * k }
  const c = [0, 0, 0]
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
    const x = (i / w - .5) * wide, z = (j / h - .5) * long, o = (j * w + i) * 4
    const ragged = fbm(x * 7, z * 7) - .5, grain = noise(x * 90, z * 90) - .5, fine = r() - .5
    const edge = Math.min(wide / 2 - Math.abs(x), long / 2 - Math.abs(z))
    let high = 118 + grain * 22 + fine * 16, rough = 236 + grain * 24
    c[0] = screed[0]; c[1] = screed[1]; c[2] = screed[2]
    // Laid in batches, so the cement is mottled from the start.
    blend(c, pale, smooth(fbm(x * 1.6 + 21, z * 1.6 + 5), .44, .66))
    // Rain stands in the hollows and dries leaving a dirty floor and a brown rim at each level it stood at.
    const pond = fbm(x * .95 + 3, z * .95 + 11) + ragged * .09
    blend(c, damp, smooth(pond, .52, .6) * .7)
    for (const [level, much] of [[.53, .75], [.585, .45]]) {
      // A tide mark is a soft smear that breaks up, not a line round the whole pool.
      const rim = Math.max(0, 1 - Math.abs(pond - level + grain * .012) / .016) * much * .8 * smooth(noise(x * 7, z * 7), .34, .72)
      blend(c, [98, 82, 60], rim)
    }
    // The old tar coat, flaked away in ragged islands down to the grain of the screed.
    const coat = fbm(x * .8 + 14, z * .62 + 2) + ragged * .22 + grain * .035
    // Its edges wear thin first, leaving tar in the pits of the screed all round each island.
    const black = Math.max(smooth(coat + fine * .02, .578, .63), smooth(coat, .52, .6) * smooth(noise(x * 55, z * 55), .6, .78) * .75) * tarred
    // Dust lies on the coat in drifts and it has crazed thin, so it is never one black.
    blend(c, tar, black * (.62 + .34 * smooth(fbm(x * 5 + 2, z * 5 + 9), .36, .6)))
    blend(c, [132, 112, 88], Math.max(0, 1 - Math.abs(coat - .574) / .018) * .3 * smooth(noise(x * 11, z * 11), .3, .7) * tarred)
    high += black * 14; rough -= black * 50
    // Mildew in clusters of small spots, thickest where water lies.
    // Read on turned and bent axes, so that the spots do not line up.
    const sx = x * .8 + z * .6 + ragged * .09, sz = z * .8 - x * .6 + grain * .02
    const spot = smooth(fbm(sx * 26 + 5, sz * 26), .57, .7) * smooth(fbm(x * 2.4 + 40, z * 2.4) + pond * .3, .62, .78)
    blend(c, [56, 56, 47], spot * .6)
    for (const m of mends) {
      const dx = x - m.x, dz = z - m.z, p = dx * m.cos + dz * m.sin, q = dz * m.cos - dx * m.sin
      if (Math.abs(p) > m.a + .16 || Math.abs(q) > m.b + .16) continue
      // A knife leaves straighter sides and tighter corners than a trowel.
      const felt = m.rough < 200
      const radius = felt ? .018 : .09
      const ex = Math.abs(p) - m.a + radius, ez = Math.abs(q) - m.b + radius
      const wander = noise(p * 6 + m.b * 50, q * 6) - .5
      const chip = felt ? 0 : smooth(noise(p * 31, q * 31) + grain * .3, .55, .85)
      const d = Math.hypot(Math.max(ex, 0), Math.max(ez, 0)) + Math.min(Math.max(ex, ez), 0) - radius +
        (felt ? wander * .018 + grain * .004 : wander * .085 + ragged * .06 + grain * .012 + chip * .022)
      if (d > .09) continue
      const inside = felt ? 1 - smooth(d, -.003, .003) : 1 - smooth(d + fine * .012, -.014, .006)
      const dust = smooth(fbm(p * 3 + 8, q * 3), .42, .7)
      // Overlapping passes of a straight float. A little paste builds up at the blade edge.
      const pass = (q + p * .055) / .125
      const band = Math.floor(pass)
      const across = pass - band
      const pull = noise(p * 4, band * 13 + 7)
      const ridge = smooth(across, .86, .98) * smooth(pull, .34, .68)
      const drag = felt ? 0 : smooth(pull, .26, .65) * (1 - dust * .65)
      const groove = drag * smooth(noise(p * 9, pass * 23), .56, .84)
      // The thin feathered edge breaks away first, exposing coarser sand.
      const worn = felt ? 0 : smooth(d, -.085, -.008) * (.35 + .65 * chip)
      const pit = smooth(grain + fine * .46, .16, .42) * (.22 + worn)
      const crease = felt ? Math.max(0, 1 - Math.abs(noise(p * 4 + 9, q * 11) - .5) / .035) * smooth(noise(p * 3, q * 3 + 4), .45, .7) : 0
      const stroke = felt ? crease * 22 + (fine > .45 ? 22 : 0) + grain * 6 :
        grain * 12 + fine * 10 + drag * 15 - groove * 21 - pit * 65 - worn * 32
      // The upper width of felt is newer by a little and still has more of its grit.
      const upper = felt && q < lapAt((p / (m.a * 1.94) + .5) * 12) - .012 ? 13 : 0
      for (let n = 0; n < 3; n++) c[n] += (m.tone[n] + upper + stroke + dust * (felt ? 24 : 12) - c[n]) * inside
      // The joint has opened in places and holds black dirt; elsewhere the two are still tight.
      const open = smooth(noise(x * 8 + m.b * 9, z * 8), .32, .68)
      const joint = Math.max(0, 1 - Math.abs(d - .005 - grain * .006) / (.004 + open * .008)) * open
      blend(c, [50, 45, 38], joint * .75)
      // Silt collects outside the repair, especially along the open stretches of the joint.
      const collar = (1 - inside) * (1 - smooth(d, .003, .038 + open * .05))
      blend(c, felt ? [30, 28, 26] : [92, 82, 66], collar * ((felt ? .32 : .16) + open * .37))
      const lip = Math.max(0, 1 - Math.abs(d + .016) / .016)
      const height = felt ? m.high + crease * 30 + lip * 14 : m.high * smooth(-d, 0, .038) + lip * (1 - chip) * 13
      const mortar = felt ? 0 : ridge * 15 - groove * 16 - pit * 36 - worn * 12
      high += inside * (height + mortar) - joint * 26
      rough += (m.rough - drag * 24 + groove * 18 + dust * (felt ? 36 : 6) - rough) * inside
      // Rain has ponded over old work and new alike.
      blend(c, [96, 86, 66], inside * smooth(pond, .5, .62) * .34)
    }
    // Silt washed to the edges, thick in the corners.
    const corner = (1 - smooth(wide / 2 - Math.abs(x), 0, .5)) * (1 - smooth(long / 2 - Math.abs(z), 0, .5))
    // It drifts: deep along one stretch of an edge, hardly any along the next.
    const reach = .07 + smooth(fbm(x * 1.3 + 31, z * 1.3 + 17), .34, .68) * .34
    const banked = smooth(1 - edge / reach + ragged * 1.3 + fine * .35 + corner * .7, .05, 1.05)
    blend(c, silt, banked * .82)
    high += banked * (20 + grain * 40); rough += (248 - rough) * banked
    const tone = 1 + grain * .13 + fine * .15
    for (let n = 0; n < 3; n++) colour.data[o + n] = c[n] * tone
    colour.data[o + 3] = 255
    relief.data.set([high, high, high, 255], o)
    shine.data.set([rough, rough, rough, 255], o)
  }

  // What is finer than a blotch is drawn with strokes, the same on colour, relief and shine.
  const px = w / wide
  const at = (x: number, z: number): [number, number] => [(x + wide / 2) * px, (z + long / 2) * px]
  // A crack: a wandering walk of short straight breaks.
  const walk = (x: number, z: number, heading: number, steps: number) => {
    const path: [number, number][] = [[x, z]]
    let turn = heading
    for (let i = 0; i < steps; i++) {
      turn += (r() - .5) * 1.1 + (heading - turn) * .35
      x += Math.cos(turn) * .045; z += Math.sin(turn) * .045
      path.push([x, z])
    }
    return path
  }
  const cracks: { path: [number, number][], width: number }[] = []
  for (let i = 0; i < 9; i++) {
    const main = walk((r() - .5) * wide, (r() - .5) * long, r() * 6.3, 8 + Math.floor(r() * 16))
    cracks.push({ path: main, width: .0022 + r() * .0018 })
    for (let k = 4; k < main.length; k += 7) cracks.push({ path: walk(...main[k], r() * 6.3, 3 + Math.floor(r() * 5)), width: .0016 })
  }
  // Two long cracks someone has run hot tar along.
  const sealed = [walk(-wide * .46, long * .04, -.12, 36), walk(wide * .08, -long * .47, 1.75, 30)]
  const dots = Array.from({ length: Math.round(wide * long * 650) }, () => ({ x: (r() - .5) * wide, z: (r() - .5) * long, s: .0018 + r() ** 4 * .0055, k: r(), turn: r() * 3 }))
  const sweeps = Array.from({ length: Math.round(wide * long * 14) }, () => ({ x: (r() - .5) * wide, z: (r() - .5) * long, turn: r() * 6.3 }))
  const drops = Array.from({ length: 14 }, () => ({ x: (r() - .5) * wide, z: (r() - .5) * long, s: .006 + r() * .012 }))

  const draw = (image: ImageData, kind: 'colour' | 'relief' | 'shine') => (g: CanvasRenderingContext2D) => {
    g.putImageData(image, 0, 0)
    g.lineCap = g.lineJoin = 'round'
    const line = (path: [number, number][], width: number, style: string) => {
      g.strokeStyle = style; g.lineWidth = Math.max(.7, width * px)
      g.beginPath(); path.forEach(([x, z], i) => i ? g.lineTo(...at(x, z)) : g.moveTo(...at(x, z))); g.stroke()
    }
    const dot = (x: number, z: number, a: number, b: number, turn: number, style: string) => {
      g.fillStyle = style; g.beginPath(); g.ellipse(...at(x, z), a * px, b * px, turn, 0, 6.3); g.fill()
    }
    // Stones of the mix showing where the face has worn off.
    for (const d of dots) {
      const style = kind === 'colour' ? (d.k < .45 ? 'rgba(58,52,44,.5)' : d.k < .72 ? 'rgba(196,188,170,.3)' : 'rgba(128,96,70,.45)') :
        kind === 'relief' ? (d.k < .45 ? 'rgba(40,40,40,.45)' : 'rgba(215,215,215,.45)') : 'rgba(205,205,205,.3)'
      dot(d.x, d.z, d.s, d.s * (.5 + d.k * .5), d.turn, style)
    }
    // Single scratches where things have been dragged and grit ground under a sole, every which way.
    if (kind !== 'shine') for (const [i, s] of sweeps.entries()) {
      const len = .012 + noise(i * 2.3, 5) * .06, bend = noise(i * 1.7, 11) - .5
      const x = s.x + Math.cos(s.turn) * len, z = s.z + Math.sin(s.turn) * len
      line([[s.x, s.z], [(s.x + x) / 2 - Math.sin(s.turn) * bend * .02, (s.z + z) / 2 + Math.cos(s.turn) * bend * .02], [x, z]], .0018,
        kind === 'relief' ? 'rgba(60,60,60,.4)' : i % 3 ? 'rgba(212,205,188,.3)' : 'rgba(66,58,46,.3)')
    }
    // The felt went on in two widths: the upper laps the lower, stuck down with a smear of bitumen.
    const felt = mends[1], lap = (p: number, q: number): [number, number] => [felt.x + p * felt.cos - q * felt.sin, felt.z + p * felt.sin + q * felt.cos]
    const seam = Array.from({ length: 13 }, (_, i) => lap((i / 12 - .5) * felt.a * 1.94, lapAt(i)))
    // The bitumen has squeezed out unevenly along the lap, and the upper sheet's edge throws a thin shade.
    for (let i = 1; i < seam.length; i++) {
      const part = seam.slice(i - 1, i + 1), ooze = .008 + noise(i * .9, 17) * .03
      if (kind === 'colour') { line(part, ooze * 1.7, 'rgba(22,20,18,.28)'); line(part, ooze, 'rgba(18,16,15,.62)') }
      if (kind === 'relief') line(part, ooze, 'rgba(185,185,185,.45)')
      if (kind === 'shine') line(part, ooze, 'rgb(112,112,112)')
    }
    const lip = seam.map(([x, z]) => [x, z - .012] as [number, number])
    if (kind === 'colour') line(lip, .003, 'rgba(8,7,6,.4)')
    if (kind === 'relief') { line(lip, .004, 'rgba(70,70,70,.5)'); line(seam.map(([x, z]) => [x, z - .009]), .011, 'rgba(180,180,180,.3)') }
    // A crack gapes and closes along its length, dies to a hair at its ends, and is silted pale in places.
    for (const [k, { path, width }] of cracks.entries()) for (let i = 1; i < path.length; i++) {
      const part = path.slice(i - 1, i + 1), end = Math.min(1, Math.min(i, path.length - i) / 4)
      const gape = width * (.25 + noise(i * .6, k * 3.7) * 1.5) * (.35 + end * .65), full = noise(i * .35 + 9, k * 1.9)
      if (kind === 'colour') {
        line(part, gape * 3.2, `rgba(84,73,56,${.08 + full * .14})`)
        line(part, gape, full > .68 ? 'rgba(118,104,80,.75)' : 'rgba(34,29,24,.88)')
      }
      if (kind === 'relief') line(part, gape * 1.4, full > .68 ? 'rgb(92,92,92)' : 'rgb(42,42,42)')
    }
    for (const path of sealed) for (let i = 1; i < path.length; i++) {
      // Poured by hand from a tin: the ribbon swells and thins, dies away at its ends and has dulled with dust.
      const part = path.slice(i - 1, i + 1), end = Math.min(1, Math.min(i, path.length - i) / 7)
      const width = (.007 + noise(i * .47, path[0][0] * 9) * .017) * (.3 + end * .7)
      const dull = Math.round(noise(i * .9 + 4, path[0][1] * 7) * 26)
      if (kind === 'colour') { line(part, width * 2.1, 'rgba(48,43,36,.22)'); line(part, width, `rgb(${40 + dull},${38 + dull},${35 + dull})`) }
      else line(part, width, kind === 'relief' ? 'rgb(166,166,166)' : 'rgb(150,150,150)')
      if (i % 11 === 5) dot(...path[i], width * 1.2, width * .7, i, kind === 'colour' ? '#302d29' : kind === 'relief' ? 'rgb(172,172,172)' : 'rgb(140,140,140)')
    }
    // Sand trodden into the soft tar.
    if (kind === 'colour') for (const path of sealed) for (const [i, [x, z]] of path.entries())
      for (let n = 0; n < 3; n++) dot(x + noise(i * 3.1, n * 7) * .03 - .015, z + noise(n * 5, i * 2.3) * .03 - .015, .0025, .002, n, 'rgba(160,150,128,.55)')
    // Bird droppings: a smeared white splash, thrown to one side, with a dark fleck in it.
    if (kind === 'colour') for (const [i, d] of drops.entries()) {
      for (let n = 0; n < 9; n++) {
        const far = n * n / 30, turn = i * 2.1 + (noise(n * 1.7, i) - .5) * 2.4, size = d.s * (.55 - n * .045) * (.6 + noise(i * 3, n * 1.3))
        dot(d.x + Math.cos(turn) * d.s * far, d.z + Math.sin(turn) * d.s * far, size, size * .55, turn, 'rgba(206,201,186,.62)')
      }
      dot(d.x + d.s * .12, d.z - d.s * .08, d.s * .17, d.s * .12, i, 'rgba(78,74,56,.75)')
    }
  }
  const map = canvasMap(w, h, draw(colour, 'colour'))
  const normal = canvasMap(w, h, g => {
    draw(relief, 'relief')(g)
    // Store slopes in texture space so relief keeps its strength as the camera approaches.
    const heights = g.getImageData(0, 0, w, h).data
    const data = relief.data
    const dx = .006 * w / (510 * wide), dz = .006 * h / (510 * long)
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
      const k = (j * w + i) * 4
      const x = i && i < w - 1 ? (heights[k - 4] - heights[k + 4]) * dx : 0
      // Canvas rows increase towards +Z, opposite to the deck's V axis.
      const y = j && j < h - 1 ? (heights[k + w * 4] - heights[k - w * 4]) * dz : 0
      const scale = 127.5 / Math.sqrt(1 + x * x + y * y)
      data[k] = 127.5 + x * scale
      data[k + 1] = 127.5 + y * scale
      data[k + 2] = 127.5 + scale
    }
    g.putImageData(relief, 0, 0)
  })
  const rough = canvasMap(w, h, draw(shine, 'shine'))
  normal.colorSpace = rough.colorSpace = T.NoColorSpace
  map.anisotropy = desktopHigh ? 8 : 4
  return { map, normal, rough }
}

// Sub-millimetre pores need finer sampling than the roof-wide maps. Only darken indirect light.
function poreMap(wide: number, long: number, seed: number) {
  const map = canvasMap(512, 512, g => {
    const r = random(seed + 71)
    const pores = g.createImageData(512, 512)
    for (let k = 0; k < pores.data.length; k += 4) {
      const shade = 255 - r() ** 5 * 108
      pores.data.set([shade, shade, shade, 255], k)
    }
    g.putImageData(pores, 0, 0)
    for (let i = 0; i < 1500; i++) {
      const size = .6 + r() ** 4 * 3
      g.fillStyle = 'rgba(24,24,24,.48)'
      g.beginPath()
      g.ellipse(r() * 512, r() * 512, size, size * (.35 + .6 * r()), r() * Math.PI, 0, 2 * Math.PI)
      g.fill()
    }
  })
  map.colorSpace = T.NoColorSpace
  map.repeat.set(wide / .29, long / .29)
  return map
}

// A broken lump of screed, brick or tar: a rough solid cut across by a few flat fractures.
function crumb(seed: number, detail: number) {
  const g = new T.IcosahedronGeometry(1, detail), at = g.attributes.position, v = new T.Vector3(), r = random(seed * 97 + 5)
  const cuts = Array.from({ length: 5 }, () => ({ n: new T.Vector3(r() - .5, r() - .5, r() - .5).normalize(), far: .42 + r() * .35 }))
  for (let i = 0; i < at.count; i++) {
    // The same corner comes up once for each face that meets there, so its push is read from where it is.
    v.fromBufferAttribute(at, i)
    v.multiplyScalar(.7 + noise(v.x * 2.9 + seed * 11, v.y * 2.3 + v.z * 4.1) * .75)
    for (const cut of cuts) { const over = v.dot(cut.n) - cut.far; if (over > 0) v.addScaledVector(cut.n, -over) }
    at.setXYZ(i, v.x, v.y, v.z)
  }
  g.computeVertexNormals()
  return g
}

// The grain of a broken face: sand, small stones and pits. Near white, so that each lump keeps its own colour.
function grainMap() {
  return canvasMap(128, 128, c => {
    const r = random(911)
    c.fillStyle = '#d6d2ca'; c.fillRect(0, 0, 128, 128)
    for (let i = 0; i < 1700; i++) {
      c.fillStyle = ['#f4f1ea', '#aaa396', '#6f685d', '#c2b29c'][Math.floor(r() * 4)]
      c.globalAlpha = .35 + r() * .5
      c.beginPath(); c.arc(r() * 128, r() * 128, .5 + r() ** 3 * 3, 0, 6.3); c.fill()
    }
  })
}

// 'tarred' weakens the black stains below 1. 'areas' limits the deck to rectangles [x0, x1, z0, z1] in the same centred metres, to leave a stair opening.
export function roofSkin(wide: number, long: number, seed = 531, areas: [number, number, number, number][] = [[-wide / 2, wide / 2, -long / 2, long / 2]], tarred = 1) {
  const all = new T.Group(), r = random(seed)
  const { map, normal, rough } = paint(wide, long, tier === 'low' ? 384 : desktopHigh ? 1280 : 1024, seed, tarred)
  // Each rectangle shows its own part of the one picture.
  const geo = mergeGeometries(areas.map(([a, b, c, d]) => {
    const part = new T.PlaneGeometry(b - a, d - c).rotateX(-Math.PI / 2).translate((a + b) / 2, 0, (c + d) / 2)
    const at = part.attributes.position, uv = part.attributes.uv
    for (let i = 0; i < uv.count; i++) uv.setXY(i, at.getX(i) / wide + .5, .5 - at.getZ(i) / long)
    return part
  }))
  const open = (x: number, z: number) => !areas.some(([a, b, c, d]) => x >= a && x <= b && z >= c && z <= d)
  const deck = new T.Mesh(geo, new T.MeshStandardMaterial({
    map, normalMap: normal, roughnessMap: rough,
    aoMap: tier === 'low' ? null : poreMap(wide, long, seed),
  }))
  deck.receiveShadow = true
  all.add(deck)
  // Loose grit and broken cement: thick in the gutters and corners, thinning fast toward the middle, in little drifts,
  // with a thin scatter of small stuff over the whole deck.
  const stones: T.BufferGeometry[] = []
  const rough3 = [1, 2, 3, 4, 5, 6, 7].map(n => crumb(n, 1)), small = [1, 2, 3, 4, 5].map(n => crumb(n + 20, 0))
  // Screed, dark tarry dirt, old mortar, and now and then red brick.
  const tones = ['#7c7364', '#4f483d', '#a39b8b', '#645b4d', '#8d8373', '#8f5c45'].map(tone => new T.Color(tone))
  const lay = (x: number, z: number, s: number, pale = 1) => {
    const shape = s > .008 ? rough3[Math.floor(r() * 7)] : small[Math.floor(r() * 5)]
    const g = shape.clone().scale(s * (.8 + r() * .7), s * (.35 + r() * .3), s * (.7 + r() * .6)).rotateY(r() * 6)
    // Rest the lowest broken corner just clear of the deck.
    g.computeBoundingBox()
    g.translate(x, .0001 - g.boundingBox!.min.y, z)
    const tone = tones[r() < .04 ? 5 : Math.floor(r() * 5)], light = (.8 + r() * .4) * pale
    // Check the whole footprint, including the corners beside a stair opening.
    const bounds = g.boundingBox!
    const { min, max } = bounds
    if (!areas.some(([a, b, c, d]) => min.x > a && max.x < b && min.z > c && max.z < d)) return
    if (stones.some(other => bounds.intersectsBox(other.boundingBox!))) return
    const colour = new Float32Array(g.attributes.position.count * 3)
    for (let i = 0; i < colour.length; i += 3) colour.set([tone.r * light, tone.g * light, tone.b * light], i)
    g.setAttribute('color', new T.BufferAttribute(colour, 3))
    stones.push(g)
  }
  let drift = 0, side = 0, along = 0
  for (let i = 0; i < (tier === 'low' ? 600 : 2200); i++) {
    if (drift-- <= 0) { drift = 4 + Math.floor(r() * 22); side = Math.floor(r() * 4); along = r() - .5 }
    const near = along + (r() - .5) * .09, off = .012 + r() ** 3 * .22, s = .0025 + r() ** 6 * .019
    const x = side < 2 ? (side ? 1 : -1) * (wide / 2 - off) : near * wide
    const z = side < 2 ? near * long : (side === 2 ? 1 : -1) * (long / 2 - off)
    if (Math.abs(x) > wide / 2 - .03 || Math.abs(z) > long / 2 - .03 || open(x, z)) continue
    lay(x, z, s)
  }
  // Out in the open it is mostly pale grit off the screed itself.
  for (let i = 0; i < (tier === 'low' ? 150 : 700); i++) {
    const x = (r() - .5) * (wide - .08), z = (r() - .5) * (long - .08)
    if (!open(x, z)) lay(x, z, .0016 + r() ** 4 * .006, 1.3)
  }
  if (stones.length) {
    const grain = grainMap()
    const heap = new T.Mesh(mergeGeometries(stones), new T.MeshStandardMaterial({ map: grain, vertexColors: true, roughness: .97 }))
    heap.castShadow = heap.receiveShadow = true
    all.add(heap)
  }
  return all
}

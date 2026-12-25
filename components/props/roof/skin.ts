import * as T from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { random } from '../../../engine/objects'
import { canvasMap } from '../../../materials/canvas-map'
import { desktopHigh, tier } from '../../../engine/quality'
import { fbm, noise } from './noise'

// A patched flat roof: grey cement screed with rain ponded and dried on it, what is left of an old black tar coat,
// newer mends in cement and bitumen, cracks (some run with tar), and black silt and grit banked along the edges.
// Metres, centred, the deck at y = 0.

const smooth = T.MathUtils.smoothstep

type Mend = { x: number, z: number, a: number, b: number, turn: number, tone: number[], rough: number, high: number }

// Each mend as a share of the deck (x, z), its half size in metres, and how it was made.
const MENDS: Mend[] = [
  // Fresh cement, trowelled on: pale.
  { x: -.17, z: -.29, a: .5, b: .36, turn: .14, tone: [172, 169, 158], rough: 232, high: 26 },
  // A sheet of bitumen felt stuck over a leak: black, with a dull shine.
  { x: .24, z: .17, a: .34, b: .56, turn: -.09, tone: [47, 46, 46], rough: 150, high: 30 },
  // An older, darker cement patch, and a small one on top of the felt's corner.
  { x: -.27, z: .34, a: .42, b: .24, turn: .46, tone: [116, 113, 105], rough: 240, high: 18 },
  { x: .14, z: .29, a: .17, b: .13, turn: .3, tone: [172, 166, 153], rough: 235, high: 48 },
]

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
      const rim = Math.max(0, 1 - Math.abs(pond - level) / .009) * much * smooth(noise(x * 3, z * 3), .2, .7)
      blend(c, [98, 82, 60], rim)
    }
    // The old tar coat, flaked away in ragged islands down to the grain of the screed.
    const coat = fbm(x * .8 + 14, z * .62 + 2) + ragged * .22 + grain * .035
    const black = smooth(coat, .584, .62) * tarred
    // Dust lies on the coat in drifts and it has crazed thin, so it is never one black.
    blend(c, tar, black * (.62 + .34 * smooth(fbm(x * 5 + 2, z * 5 + 9), .36, .6)))
    blend(c, [132, 112, 88], Math.max(0, 1 - Math.abs(coat - .583) / .014) * .45 * tarred)
    high += black * 14; rough -= black * 50
    // Mildew in clusters of small spots, thickest where water lies.
    // Read on turned and bent axes, so that the spots do not line up.
    const sx = x * .8 + z * .6 + ragged * .09, sz = z * .8 - x * .6 + grain * .02
    const spot = smooth(fbm(sx * 26 + 5, sz * 26), .57, .7) * smooth(fbm(x * 2.4 + 40, z * 2.4) + pond * .3, .62, .78)
    blend(c, [56, 56, 47], spot * .6)
    for (const m of mends) {
      const dx = x - m.x, dz = z - m.z, p = dx * m.cos + dz * m.sin, q = dz * m.cos - dx * m.sin
      // Laid by eye: the corners are rounded off and the sides wander.
      const ex = Math.abs(p) - m.a + .09, ez = Math.abs(q) - m.b + .09
      const d = Math.hypot(Math.max(ex, 0), Math.max(ez, 0)) + Math.min(Math.max(ex, ez), 0) - .09 +
        (noise(p * 6 + m.b * 50, q * 6) - .5) * .085 + ragged * .06 + grain * .012
      if (d > .05) continue
      const inside = 1 - smooth(d, -.004, .004)
      // Trowel or roller drags a little along the patch; dust settles on it unevenly.
      const drag = noise(p * 4 + m.a * 90, q * 26) - .5, dust = smooth(fbm(p * 3 + 8, q * 3), .42, .7)
      for (let n = 0; n < 3; n++) c[n] += (m.tone[n] * (1 + drag * .1 + grain * .14) + dust * 16 - c[n]) * inside
      // The joint round it has opened and holds black dirt; its own edge stands proud.
      const joint = Math.max(0, 1 - Math.abs(d - .006) / .009)
      blend(c, [50, 45, 38], joint * .82)
      high += inside * (m.high + Math.max(0, 1 - Math.abs(d + .018) / .018) * 12 + drag * 8) - joint * 26
      rough += (m.rough - rough) * inside
      // Rain has ponded over old work and new alike.
      blend(c, [96, 86, 66], inside * smooth(pond, .5, .62) * .34)
    }
    // Silt washed to the edges, thick in the corners.
    const corner = (1 - smooth(wide / 2 - Math.abs(x), 0, .5)) * (1 - smooth(long / 2 - Math.abs(z), 0, .5))
    const banked = smooth(1 - edge / .26 + ragged * 1.5 + corner * .7, .1, 1)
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
  const sweeps = Array.from({ length: 70 }, () => ({ x: (r() - .5) * wide, z: (r() - .5) * long, turn: .5 + (r() - .5) * 1.4 }))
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
    // Short scratches where a stiff broom has dragged grit, a few bristles at a time.
    if (kind === 'colour') for (const s of sweeps) for (let n = 0; n < 6; n++) {
      const x = s.x - Math.sin(s.turn) * n * .012, z = s.z + Math.cos(s.turn) * n * .012, len = .09 + (n * 37 % 7) * .012
      line([[x, z], [x + Math.cos(s.turn) * len, z + Math.sin(s.turn) * len]], .002, n % 2 ? 'rgba(70,62,50,.13)' : 'rgba(205,198,180,.13)')
    }
    // The felt went on in two widths: the upper laps the lower, stuck down with a smear of bitumen.
    const felt = mends[1], lap = (p: number, q: number): [number, number] => [felt.x + p * felt.cos - q * felt.sin, felt.z + p * felt.sin + q * felt.cos]
    const seam = Array.from({ length: 13 }, (_, i) => lap((i / 12 - .5) * felt.a * 1.94, (noise(i * .8, 3) - .5) * .045 + .06))
    if (kind === 'colour') { line(seam, .03, 'rgba(14,13,12,.5)'); line(seam.map(([x, z]) => [x, z - .017]), .004, 'rgba(150,142,128,.55)') }
    if (kind === 'relief') { line(seam, .03, 'rgba(225,225,225,.55)'); line(seam.map(([x, z]) => [x, z + .017]), .004, 'rgb(60,60,60)') }
    if (kind === 'shine') line(seam, .034, 'rgb(105,105,105)')
    for (const { path, width } of cracks) {
      if (kind === 'colour') { line(path, width * 3, 'rgba(78,68,52,.22)'); line(path, width, 'rgba(38,33,27,.82)') }
      if (kind === 'relief') line(path, width * 1.3, 'rgb(48,48,48)')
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
  const bump = canvasMap(w, h, draw(relief, 'relief'))
  const rough = canvasMap(w, h, draw(shine, 'shine'))
  bump.colorSpace = rough.colorSpace = T.NoColorSpace
  map.anisotropy = desktopHigh ? 8 : 4
  return { map, bump, rough }
}

// A broken crumb of grit: a solid of twenty faces with each corner pushed in or out.
function crumb(seed: number) {
  const g = new T.IcosahedronGeometry(1, 0), at = g.attributes.position
  for (let i = 0; i < at.count; i++) {
    // The same corner comes up once for each face that meets there, so its push is read from where it is.
    const x = at.getX(i), y = at.getY(i), z = at.getZ(i), k = .55 + noise(x * 3.7 + seed * 11, y * 3.1 + z * 5.3) * .9
    at.setXYZ(i, x * k, y * k, z * k)
  }
  g.computeVertexNormals()
  return g
}

// 'tarred' weakens the black stains below 1. 'areas' limits the deck to rectangles [x0, x1, z0, z1] in the same centred metres, to leave a stair opening.
export function roofSkin(wide: number, long: number, seed = 531, areas: [number, number, number, number][] = [[-wide / 2, wide / 2, -long / 2, long / 2]], tarred = 1) {
  const all = new T.Group(), r = random(seed)
  const { map, bump, rough } = paint(wide, long, tier === 'low' ? 384 : desktopHigh ? 1280 : 1024, seed, tarred)
  // Each rectangle shows its own part of the one picture.
  const geo = mergeGeometries(areas.map(([a, b, c, d]) => {
    const part = new T.PlaneGeometry(b - a, d - c).rotateX(-Math.PI / 2).translate((a + b) / 2, 0, (c + d) / 2)
    const at = part.attributes.position, uv = part.attributes.uv
    for (let i = 0; i < uv.count; i++) uv.setXY(i, at.getX(i) / wide + .5, .5 - at.getZ(i) / long)
    return part
  }))
  const open = (x: number, z: number) => !areas.some(([a, b, c, d]) => x >= a && x <= b && z >= c && z <= d)
  const deck = new T.Mesh(geo, new T.MeshStandardMaterial({ map, bumpMap: bump, bumpScale: 2.4, roughnessMap: rough, roughness: 1 }))
  deck.receiveShadow = true
  all.add(deck)
  // Loose grit and broken cement: thick in the gutters and corners, thinning fast toward the middle, in little drifts.
  const stones: T.BufferGeometry[][] = [[], [], []]
  const shapes = [1, 2, 3, 4, 5].map(crumb)
  let drift = 0, side = 0, along = 0
  for (let i = 0; i < (tier === 'low' ? 600 : 1900); i++) {
    if (drift-- <= 0) { drift = 4 + Math.floor(r() * 22); side = Math.floor(r() * 4); along = r() - .5 }
    const near = along + (r() - .5) * .09, off = .012 + r() ** 3 * .22, s = .003 + r() ** 5 * .02
    const x = side < 2 ? (side ? 1 : -1) * (wide / 2 - off) : near * wide
    const z = side < 2 ? near * long : (side === 2 ? 1 : -1) * (long / 2 - off)
    if (Math.abs(x) > wide / 2 - .012 || Math.abs(z) > long / 2 - .012 || open(x, z)) continue
    stones[i % 11 === 0 ? 2 : i % 2].push(shapes[i % 5].clone().scale(s * (.8 + r() * .7), s * .5, s * (.7 + r() * .6)).rotateY(r() * 6).translate(x, s * .24, z))
  }
  for (const [i, tone] of ['#3b362e', '#6a6254', '#8f887a'].entries())
    if (stones[i].length) {
      const heap = new T.Mesh(mergeGeometries(stones[i]), new T.MeshStandardMaterial({ color: tone, roughness: .97 }))
      heap.castShadow = heap.receiveShadow = true
      all.add(heap)
    }
  return all
}

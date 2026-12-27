// The two chest freezers across the front of the rice store: hollow enamel chests with sliding glass lids
// over frozen goods. P39 shows chests with glass tops here. Contents, maker's plate, price card, rounded
// cabinet, vent, thermostat, wear, puddle and flex are inferred.
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { T, box, rod, wire, drum, place, random, glass, canvasMap } from './kit'
import { print, type Ware } from './wares'
import { reclaimed } from '../../../../materials/reclaimed'
import { glossy } from '../../../../materials/shop-reflection'
import { aged } from '../../../../materials/oxidation'

// Outside size. The body stands on blocks, so it starts at FOOT.
const W = .52, D = .52, H = .5, WALL = .042, FOOT = .045, TOP = FOOT + H
// Radius of the pressed upright corners.
const ROUND = .036

const goods: Ware[] = [
  { name: '\u{96ea}\u{689d}', caption: 'ICE LOLLY', ground: '#d9e4e6', ink: '#b3261c' },
  { name: '\u{96ea}\u{7cd5}', caption: 'ICE CREAM', ground: '#e6d59c', ink: '#23508a' },
  { name: '\u{9903}\u{5b50}', caption: 'DUMPLINGS', ground: '#b9342a', ink: '#f4e6c0' },
  { name: '\u{9b5a}\u{86cb}', caption: 'FISH BALLS', ground: '#2f6a58', ink: '#efe8cc' },
]

function shell(g: T.Object3D, x: number, y: number, z: number, w: number, h: number, d: number, material: T.Material, radius = .012) {
  return place(g, new T.Mesh(new RoundedBoxGeometry(w, h, d, 3, Math.min(radius, w / 2.1, h / 2.1, d / 2.1)), material), x, y, z)
}

// A point on the chest's plan: a square with rounded corners, `inset` in from the outer face. It starts at the
// middle of the back, so the seam of the wrapped paint is out of sight, and runs left, front, right.
type Point = { x: number, z: number, nx: number, nz: number, u: number }
function outline(inset: number) {
  const hx = W / 2 - inset, hz = D / 2 - inset, r = Math.max(.006, ROUND - inset), points: Omit<Point, 'u'>[] = []
  const side = (x0: number, z0: number, x1: number, z1: number, nx: number, nz: number, steps: number) => {
    for (let i = 0; i < steps; i++) points.push({ x: x0 + (x1 - x0) * i / steps, z: z0 + (z1 - z0) * i / steps, nx, nz })
  }
  const corner = (x: number, z: number, from: number) => {
    for (let i = 0; i < 8; i++) {
      const a = from - i / 8 * Math.PI / 2, nx = Math.cos(a), nz = Math.sin(a)
      points.push({ x: x + nx * r, z: z + nz * r, nx, nz })
    }
  }
  const ex = hx - r, ez = hz - r
  side(0, -hz, -ex, -hz, 0, -1, 12)
  corner(-ex, -ez, -Math.PI / 2)
  side(-hx, -ez, -hx, ez, -1, 0, 24)
  corner(-ex, ez, -Math.PI)
  side(-ex, hz, ex, hz, 0, 1, 24)
  corner(ex, ez, -Math.PI * 1.5)
  side(hx, ez, hx, -ez, 1, 0, 24)
  corner(ex, -ez, 0)
  side(ex, -hz, 0, -hz, 0, -1, 12)
  points.push({ ...points[0] })
  let run = 0
  const along = points.map((p, i) => (run += i ? Math.hypot(p.x - points[i - 1].x, p.z - points[i - 1].z) : 0))
  return points.map((p, i): Point => ({ ...p, u: along[i] / run }))
}

// An upright wall swept round the outline. `push` moves each point out (or in, when negative).
function wall(inset: number, y0: number, y1: number, rows: number, inward = false, push: (p: Point, t: number) => number = () => 0) {
  const ring = outline(inset), position: number[] = [], uv: number[] = [], index: number[] = []
  for (let j = 0; j <= rows; j++) for (const p of ring) {
    const t = j / rows, out = push(p, t)
    position.push(p.x + p.nx * out, y0 + (y1 - y0) * t, p.z + p.nz * out)
    uv.push(p.u, t)
  }
  for (let j = 0; j < rows; j++) for (let i = 0; i < ring.length - 1; i++) {
    const a = j * ring.length + i, b = a + 1, c = a + ring.length, d = c + 1
    index.push(...inward ? [a, c, b, b, c, d] : [a, b, c, b, d, c])
  }
  const shape = new T.BufferGeometry()
  shape.setAttribute('position', new T.Float32BufferAttribute(position, 3))
  shape.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  shape.setIndex(index)
  shape.computeVertexNormals()
  return shape
}

// A flat ring following the outline, with eased edges: the rim, the gasket and the plinth.
function hoop(outer: number, inner: number, y: number, height: number, material: T.Material, ease = .0025) {
  const trace = (inset: number, path: T.Path) => {
    outline(inset).slice(0, -1).forEach((p, i) => i ? path.lineTo(p.x, -p.z) : path.moveTo(p.x, -p.z))
    path.closePath()
    return path
  }
  const face = trace(outer, new T.Shape()) as T.Shape
  face.holes.push(trace(inner, new T.Path()))
  const shape = new T.ExtrudeGeometry(face, { depth: height - ease * 2, bevelThickness: ease, bevelSize: ease, bevelOffset: -ease, bevelSegments: 2 })
  shape.rotateX(-Math.PI / 2).translate(0, y + ease, 0)
  return new T.Mesh(shape, material)
}

// Value noise that wraps across the width of the sheet.
function noise(seed: number) {
  const r = random(seed), table = Float32Array.from({ length: 4096 }, () => r())
  const at = (x: number, y: number) => table[(x & 63) + (y & 63) * 64]
  return (x: number, y: number) => {
    const i = Math.floor(x), j = Math.floor(y), fx = x - i, fy = y - j, sx = fx * fx * (3 - 2 * fx), sy = fy * fy * (3 - 2 * fy)
    const low = at(i, j) + (at(i + 1, j) - at(i, j)) * sx, high = at(i, j + 1) + (at(i + 1, j + 1) - at(i, j + 1)) * sx
    return low + (high - low) * sy
  }
}

// The painted steel all round one chest, as colour, relief and shine. About a millimetre to the pixel: yellowed
// enamel, grime off the wet floor, rust creeping up from the foot and out of knocks, its stain run below each
// knock, and black rubber scuffs from crates and shins.
function enamelled(seed: number, tone: [number, number, number]) {
  const w = 2048, h = 512, r = random(seed * 97 + 13), n = noise(seed * 31 + 5)
  const corners = outline(0).filter(p => Math.abs(p.nx * p.nz) > .45).map(p => p.u * w)
  // Knocks: most low down and about the corners.
  const chips = Array.from({ length: 34 }, (_, i) => ({
    x: i % 3 ? r() * w : corners[Math.floor(r() * corners.length)] + (r() - .5) * 30,
    y: h - 12 - r() ** 1.8 * (i % 3 ? 300 : 440), size: 3 + r() ** 3 * 17,
  }))
  const shade = new Uint8ClampedArray(w * h * 4), relief = new Uint8ClampedArray(w * h * 4), shine = new Uint8ClampedArray(w * h * 4)
  // How near each pixel lies to a knock (1 at its centre) and how much rust has washed down below one.
  const knock = new Float32Array(w * h), stain = new Float32Array(w * h)
  for (const chip of chips) {
    const long = chip.size * (5 + r() * 9)
    for (let y = Math.floor(chip.y - chip.size * 2); y < Math.min(h, chip.y + long); y++) for (let dx = -Math.ceil(chip.size * 2); dx <= chip.size * 2; dx++) {
      if (y < 0) continue
      const x = ((Math.round(chip.x) + dx) % w + w) % w, i = y * w + x, dy = y - chip.y
      knock[i] = Math.max(knock[i], 1 - Math.hypot(dx / 1.3, dy) / (chip.size * 1.6))
      if (dy > 0) stain[i] = Math.max(stain[i], Math.max(0, 1 - Math.abs(dx + (n(chip.x, y / 23) - .5) * 9) / (chip.size * .8)) * (1 - dy / long))
    }
  }
  const mix = (a: number[], b: number[], k: number) => a.map((v, j) => v + (b[j] - v) * k)
  const clamp = (v: number) => v < 0 ? 0 : v > 1 ? 1 : v
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const i = y * w + x, up = h - 1 - y, fine = n(x / 3, y / 3), mid = n(x / 16, y / 16), broad = n(x / 128, y / 96)
    const edge = Math.min(...corners.map(c => Math.abs(x - c)))
    const ragged = (mid - .5) * .9 + (fine - .5) * .55
    // Yellowing in broad patches, then grime rising from the floor and settled in runs under the rim.
    let colour = mix(tone, [176, 156, 108], clamp((broad - .42) * 1.4))
    const run = clamp((n(x / 9, 7) - .62) * 3.4) * clamp(1 - y / (90 + n(x / 30, 3) * 330)) * (.5 + n(x / 4, y / 40) * .7)
    colour = mix(colour, [112, 84, 46], run * .55)
    const grime = clamp(1 - up / (110 + n(x / 60, 1) * 120)) * (.6 + mid * .7)
    colour = mix(colour, [78, 64, 44], clamp(grime) * .8)
    // Greasy hands along the top edge.
    colour = mix(colour, [116, 100, 68], clamp(1 - y / 46) * clamp((n(x / 44, y / 22) - .35) * 2) * .6)
    colour = mix(colour, [146, 80, 32], clamp(stain[i] * (.55 + fine * .8)) * .75)
    const foot = clamp(1 - up / 96) * .95 + clamp(1 - edge / 16) * clamp(1 - up / 340) * .55
    const failed = Math.max(foot + ragged - .55, knock[i] + ragged - .62)
    let height = 128 + (fine - .5) * 5 + (n(x / 7, y / 7) - .5) * 6, gloss = 235 - grime * 150 - run * 60 - (mid - .5) * 40
    if (failed > 0) {
      const deep = clamp(failed * 3.5)
      colour = mix([150, 82, 34], mix([74, 36, 18], [40, 26, 18], clamp((fine - .4) * 3)), deep)
      height = 96 + fine * 50
      gloss = 18
    } else if (failed > -.09) {
      // The lifted lip of the paint, with its brown primer showing.
      colour = mix(colour, failed > -.035 ? [128, 96, 62] : [226, 218, 190], .75)
      height = failed > -.035 ? 112 : 158
    }
    const speck = n(x * .71, y * .73)
    if (speck > .82) colour = mix(colour, [56, 44, 30], (speck - .82) * 3 * (1.2 - up / h))
    const o = i * 4
    for (let j = 0; j < 3; j++) shade[o + j] = colour[j] * (.96 + fine * .08), relief[o + j] = height, shine[o + j] = gloss
    shade[o + 3] = relief[o + 3] = shine[o + 3] = 255
  }
  const sheet = (data: Uint8ClampedArray<ArrayBuffer>, after?: (c: CanvasRenderingContext2D) => void) => canvasMap(w, h, c => {
    c.putImageData(new ImageData(data, w, h), 0, 0)
    after?.(c)
    // Lighter graphics would shrink so long a sheet to a smear; keep enough of it to read the rust.
  }, false, 768)
  const map = sheet(shade, c => {
    const s = random(seed * 53 + 1)
    c.lineCap = 'round'
    for (let i = 0; i < 130; i++) {
      const x = s() * w, y = h - 20 - s() ** 1.6 * 330, dx = (s() - .5) * (i % 9 ? 34 : 130), dy = (s() - .5) * 9
      c.strokeStyle = i % 4 ? 'rgba(38,34,28,' + (.12 + s() * .3) + ')' : 'rgba(236,230,208,' + (.2 + s() * .3) + ')'
      c.lineWidth = i % 9 ? .7 + s() * 1.5 : 3 + s() * 5
      c.beginPath()
      c.moveTo(x, y)
      c.quadraticCurveTo(x + dx * .5, y + dy * 2, x + dx, y + dy)
      c.stroke()
    }
  })
  const bumpMap = sheet(relief), specularMap = sheet(shine)
  bumpMap.colorSpace = specularMap.colorSpace = T.NoColorSpace
  return glossy({ map, bumpMap, bumpScale: 1.4, specularMap, shininess: 55 }, .22)
}

// Shallow dents in the sheet, kept off the flat places where the vent and cards are fixed.
function dents(seed: number) {
  const r = random(seed * 211 + 9)
  const knocks = Array.from({ length: 7 }, () => ({ u: r(), t: .1 + r() * .6, size: .02 + r() * .03, deep: .002 + r() * .004 }))
  return (p: Point, t: number) => {
    if (p.nz > .5) return 0
    let out = 0
    for (const k of knocks) out -= k.deep * Math.max(0, 1 - Math.hypot((p.u - k.u) * 1.9, (t - k.t) * H) / k.size) ** 2
    return out
  }
}

// A stuck-on card: maker's plate or the price list.
function card(w: number, h: number, ground: string, ink: string, lines: string[], seed: number) {
  const map = canvasMap(256, Math.round(256 * h / w), c => {
    const r = random(seed), tall = c.canvas.height, step = tall / (lines.length + .3)
    c.fillStyle = ground
    c.fillRect(0, 0, 256, tall)
    c.strokeStyle = c.fillStyle = ink
    c.lineWidth = 6
    c.strokeRect(5, 5, 246, tall - 10)
    c.textAlign = 'center'
    c.textBaseline = 'middle'
    for (const [i, line] of lines.entries()) {
      c.font = 'bold ' + Math.round(step * .78) + 'px "KaiTi","Microsoft JhengHei",serif'
      c.fillText(line, 128, step * (i + .65), 228)
    }
    for (let i = 0; i < 500; i++) {
      c.fillStyle = i % 3 ? '#4a30161c' : '#fff6da30'
      c.fillRect(r() * 256, r() * tall, 1 + r() * 8, 1 + r() * 3)
    }
  })
  return new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshStandardMaterial({ map, roughness: .5, polygonOffset: true, polygonOffsetFactor: -2 }))
}

// Frost furred over the liner just below the rim.
let rime: T.Material | undefined
const frost = () => rime ??= new T.MeshStandardMaterial({ color: '#e4ecee', roughness: .5, emissive: '#2c3438', flatShading: false, side: T.DoubleSide })

// A soft printed bag of frozen food lying flat: a unit pillow with sealed ends and creased film.
function pouchOf(seed: number) {
  const shape = new T.BoxGeometry(1, 1, 1, 8, 2, 8), at = shape.attributes.position
  for (let i = 0; i < at.count; i++) {
    const x = at.getX(i), y = at.getY(i), z = at.getZ(i)
    const belly = (1 - (2 * x) ** 4 * .9) * (1 - (2 * z) ** 4 * .75)
    const crease = Math.sin(x * 17 + z * 13 + seed) * Math.sin(z * 21 - x * 8 + seed * 2)
    at.setXYZ(i, x * (1 - .1 * Math.max(0, 1 - (2 * z) ** 2)), y * (.1 + belly * .9) * (1 + crease * .35), z * (1 + .05 * Math.sin(x * 9 + seed)))
  }
  shape.computeVertexNormals()
  return shape
}

function contents(g: T.Object3D, seed: number) {
  const r = random(seed * 443 + 7), deep = TOP - .13
  box(g, [0, (FOOT + deep) / 2, 0], [W - WALL * 2 - .004, deep - FOOT, D - WALL * 2 - .004], '#8d9a9c')
  // Bags of food heaped two deep, each kind in its own row, then paper cups in the last row.
  for (let layer = 0; layer < 2; layer++) for (let row = 0; row < 3; row++) {
    const face = print(goods[(row + seed) % 4])
    for (let i = 0; i < 4; i++) {
      // A few have been sold off the top.
      if (layer && r() < .3) continue
      const bag = place(g, new T.Mesh(pouchOf(seed * 40 + layer * 20 + row * 4 + i), face), -.138 + i * .091 + (r() - .5) * .016, deep + .014 + layer * .037 + r() * .008, -.145 + row * .101 + (r() - .5) * .012)
      bag.scale.set(.09 + r() * .008, .03 + r() * .008, .098 + r() * .01)
      bag.rotation.set(.12 + (r() - .5) * .22, (r() - .5) * .5, (r() - .5) * .3)
    }
  }
  const side = print(goods[1], 2), lid = glossy({ color: '#d9d0b4' }, .15), ring = glossy({ color: '#b9342a' }, .2)
  for (let i = 0; i < 6; i++) {
    const y = deep + r() * .02, x = -.17 + i * .068
    drum(g, x, y, .165, .031, .055, side, lid)
    place(g, new T.Mesh(new T.TorusGeometry(.029, .0022, 5, 20), lid), x, y + .0555, .165).rotation.x = Math.PI / 2
    place(g, new T.Mesh(new T.TorusGeometry(.016, .0012, 4, 20), ring), x, y + .0556, .165).rotation.x = Math.PI / 2
  }
  // A ragged crust of rime, thick under the gasket and broken into drips below.
  place(g, new T.Mesh(wall(WALL + .007, TOP - .06, TOP - .015, 6, true, (p, t) => {
    const a = p.u * 190 + seed
    return (1 - t) * .006 + Math.max(0, Math.sin(a) * Math.sin(a * .37) + Math.sin(a * 2.3 + t * 9)) * .0025 * (1 - t)
  }), frost()), 0, 0, 0)
}

function lids(g: T.Object3D, slid: number) {
  const alloy = glossy({ color: '#9b9d96' }, .4), grip = glossy({ color: '#23231f' }, .4)
  // Two panes in their own frames. The upper one rides on a runner each side and is drawn back a little.
  for (const [x, y, d, high] of [[-.11, TOP + .014, D - .07, false], [.09 - slid, TOP + .03, D - .04, true]] as const) {
    const pane = place(g, new T.Group(), x, y, 0), w = .235
    for (const e of [-1, 1]) {
      shell(pane, e * (w / 2 - .008), 0, 0, .016, .013, d, alloy, .004)
      shell(pane, 0, 0, e * (d / 2 - .008), w - .03, .013, .016, alloy, .004)
    }
    box(pane, [0, 0, 0], [w - .03, .004, d - .03], glass())
    // A moulded pull on two screwed feet.
    const at = high ? w / 2 - .03 : -w / 2 + .03
    for (const e of [-1, 1]) shell(pane, at, .0105, e * .048, .02, .008, .022, grip, .003)
    shell(pane, at, .019, 0, .017, .011, .13, grip, .005)
    // Fingermarked frost creeping in from the frame.
    const mist = canvasMap(256, 256, c => {
      const s = random(Math.round((x + 1) * 1000))
      for (let i = 0; i < 2600; i++) {
        const t = s() * 256, inset = s() ** 3 * 58, k = i % 4
        c.fillStyle = 'rgba(230,240,242,' + (.02 + s() * .065) + ')'
        c.beginPath()
        c.arc(k < 2 ? t : k === 2 ? inset : 256 - inset, k > 1 ? t : k ? 256 - inset : inset, 1 + s() * s() * 9, 0, Math.PI * 2)
        c.fill()
      }
      // Smears where hands drag the lid along.
      c.strokeStyle = 'rgba(190,184,160,.07)'
      c.lineCap = 'round'
      for (let i = 0; i < 22; i++) {
        c.lineWidth = 4 + s() * 9
        const px = 128 + (s() - .3) * 110, py = 60 + s() * 150
        c.beginPath()
        c.moveTo(px, py)
        c.lineTo(px + 10 + s() * 30, py + (s() - .5) * 20)
        c.stroke()
      }
    })
    place(pane, new T.Mesh(new T.PlaneGeometry(w - .032, d - .032), new T.MeshStandardMaterial({ map: mist, transparent: true, depthWrite: false, roughness: .15 })), 0, .003, 0).rotation.x = -Math.PI / 2
  }
  for (const e of [-1, 1]) shell(g, .093, TOP + .0153, e * (D / 2 - .027), .29, .016, .009, alloy, .002)
}

// Cast alloy gone dull: scratches, finger grease and grit along the rim.
let worn: T.Material | undefined
function rimMetal() {
  if (worn) return worn
  const map = canvasMap(256, 256, c => {
    const r = random(8123), n = noise(417)
    for (let y = 0; y < 256; y += 2) for (let x = 0; x < 256; x += 2) {
      const tone = 150 + (n(x / 32, y / 32) - .5) * 70 + (n(x / 5, y / 5) - .5) * 26
      c.fillStyle = 'rgb(' + [tone + 4, tone + 2, tone - 10].join() + ')'
      c.fillRect(x, y, 2, 2)
    }
    for (let i = 0; i < 420; i++) {
      c.strokeStyle = i % 3 ? '#33291c70' : '#f4f2e690'
      c.lineWidth = .5 + r()
      const x = r() * 256, y = r() * 256
      c.beginPath()
      c.moveTo(x, y)
      c.lineTo(x + (r() - .5) * 26, y + (r() - .5) * 8)
      c.stroke()
    }
  })
  // The extruded rim is mapped in metres.
  map.repeat.set(3.3, 3.3)
  return worn = glossy({ map }, .4)
}

// The compressor vent: a pressed surround, a dark throat and seven enamelled blades tipped to shed water.
function vent(g: T.Object3D, enamel: T.Material) {
  const x = -.12, y = FOOT + .115, z = D / 2
  box(g, [x, y, z + .0014], [.2, .12, .0012], '#14120e')
  for (const e of [-1, 1]) {
    shell(g, x, y + e * .063, z + .0055, .232, .016, .009, enamel, .003)
    shell(g, x + e * .108, y, z + .0055, .016, .108, .009, enamel, .003)
  }
  for (let k = 0; k < 7; k++) shell(g, x, y - .045 + k * .015, z + .007, .199, .009, .003, enamel, .001).rotation.x = -.55
  const screw = aged('#7a5030')
  for (const e of [-1, 1]) for (const up of [-1, 1]) rod(g, [x + e * .108, y + up * .063, z + .01], [x + e * .108, y + up * .063, z + .0125], .0045, screw, 8)
}

// Thermostat: a numbered dial plate, a ribbed knob, and the red pilot lamp in its bezel.
function controls(g: T.Object3D) {
  const x = .155, y = FOOT + .11, z = D / 2, chrome = glossy({ color: '#b9bbb4' }, .5), black = glossy({ color: '#26241f' }, .3)
  const dial = canvasMap(128, 128, c => {
    c.fillStyle = '#b7b4a2'
    c.fillRect(0, 0, 128, 128)
    c.fillStyle = '#2a261e'
    c.font = 'bold 15px Arial,sans-serif'
    c.textAlign = 'center'
    c.textBaseline = 'middle'
    for (let i = 0; i < 7; i++) {
      const a = Math.PI * (.75 + i * .25)
      c.fillText(String(i), 64 + Math.cos(a) * 52, 64 + Math.sin(a) * 52)
    }
  })
  place(g, new T.Mesh(new T.CircleGeometry(.038, 28), new T.MeshStandardMaterial({ map: dial, roughness: .45, metalness: .3 })), x, y, z + .0016)
  rod(g, [x, y, z + .0016], [x, y, z + .007], .023, chrome, 24)
  rod(g, [x, y, z + .007], [x, y, z + .022], .018, black, 24)
  for (let i = 0; i < 18; i++) {
    const a = i / 18 * Math.PI * 2
    rod(g, [x + Math.cos(a) * .018, y + Math.sin(a) * .018, z + .008], [x + Math.cos(a) * .018, y + Math.sin(a) * .018, z + .021], .0017, black, 5)
  }
  box(g, [x, y + .009, z + .0226], [.003, .013, .0012], '#d8d4c0')
  place(g, new T.Mesh(new T.TorusGeometry(.009, .0028, 6, 18), chrome), .088, y, z + .004)
  place(g, new T.Mesh(new T.SphereGeometry(.0075, 12, 8), new T.MeshStandardMaterial({ color: '#b0281a', emissive: '#6a1206', roughness: .2 })), .088, y, z + .004)
}

// Meltwater and rust wept on to the floor beneath the drain.
function puddle(g: T.Object3D, seed: number) {
  const map = canvasMap(256, 256, c => {
    const r = random(seed * 59 + 3)
    for (let i = 0; i < 70; i++) {
      const a = r() * 6.3, far = r() ** 1.5 * 72, x = 128 + Math.cos(a) * far, y = 128 + Math.sin(a) * far * .8, size = 10 + r() * 34
      const blot = c.createRadialGradient(x, y, 0, x, y, size)
      blot.addColorStop(0, i % 6 ? 'rgba(14,12,8,.3)' : 'rgba(96,48,18,.3)')
      blot.addColorStop(.75, i % 6 ? 'rgba(14,12,8,.2)' : 'rgba(96,48,18,.2)')
      blot.addColorStop(1, 'rgba(14,12,8,0)')
      c.fillStyle = blot
      c.fillRect(x - size, y - size, size * 2, size * 2)
    }
  })
  const wet = new T.MeshStandardMaterial({ map, transparent: true, depthWrite: false, roughness: .34 })
  place(g, new T.Mesh(new T.PlaneGeometry(.46, .34).rotateX(-Math.PI / 2), wet), seed % 2 ? .08 : -.1, .001 + seed * .0006, D / 2 - .03)
}

function chest(g: T.Object3D, seed: number) {
  const enamel = enamelled(seed, seed % 2 ? [208, 204, 184] : [194, 204, 188]), alloy = rimMetal()
  const liner = glossy({ color: '#cfd8d6', side: T.DoubleSide }, .2), seal = glossy({ color: '#33332d' }, .1)
  const trim = glossy({ color: '#77756a' }, .25)
  // A pressed steel jacket round an open lined well, under a gasket and a one-piece alloy rim.
  place(g, new T.Mesh(wall(0, FOOT, TOP - .012, 28, false, dents(seed)), enamel), 0, 0, 0)
  place(g, new T.Mesh(wall(WALL, TOP - .21, TOP - .012, 1, true), liner), 0, 0, 0)
  box(g, [0, FOOT + .006, 0], [W - ROUND * 2, .008, D - ROUND * 2], '#24221c')
  g.add(hoop(.002, WALL - .001, TOP - .012, .0065, seal, .0015))
  g.add(hoop(-.007, WALL + .004, TOP - .0055, .0125, alloy, .0035))
  contents(g, seed)
  lids(g, seed % 2 ? .012 : .04)

  // A battered plinth strip stands proud of the jacket round the foot.
  g.add(hoop(-.005, .0075, FOOT - .002, .028, trim, .002))
  vent(g, enamel)
  controls(g)
  // Drain spout and cork at the foot.
  rod(g, [-.2 + seed % 2 * .36, FOOT + .035, D / 2 - .002], [-.2 + seed % 2 * .36, FOOT + .033, D / 2 + .016], .007, aged('#6a5a40'), 10)

  const screw = aged('#8a7a60')
  const plate = place(g, card(.16, .045, '#23456e', '#e8e2c8', ['\u{96ea}\u{5c71}\u{724c}\u{51b7}\u{6ac3}'], 41 + seed), -.11, FOOT + .41, D / 2 + .0014)
  for (const e of [-1, 1]) rod(g, [plate.position.x + e * .074, FOOT + .41, D / 2 + .0014], [plate.position.x + e * .074, FOOT + .41, D / 2 + .004], .0035, screw, 8)
  if (seed % 2) {
    const price = place(g, card(.15, .19, '#d8cb9e', '#8a2418', ['\u{51b7}\u{98f2}', '\u{96ea}\u{689d} \u{4e00}\u{5143}', '\u{96ea}\u{7cd5}\u{676f} \u{5169}\u{5143}', '\u{6c7d}\u{6c34} \u{5169}\u{5143}'], 77), .11, FOOT + .29, D / 2 + .0016)
    price.rotation.z = -.035
    // Held by yellowed tape across its corners.
    const tape = new T.MeshStandardMaterial({ color: '#b89a58', transparent: true, opacity: .65, depthWrite: false, roughness: .25 })
    for (const [x, y, turn] of [[-1, 1, .7], [1, 1, -.7], [-1, -1, -.65], [1, -1, .75]]) place(price, new T.Mesh(new T.PlaneGeometry(.042, .016), tape), x * .068, y * .088, .0008 + (x + 1) * .0001).rotation.z = turn
  }

  // It stands on offcuts of timber, clear of the wet floor.
  const timber = reclaimed(2)
  for (const x of [-1, 1]) for (const z of [-1, 1]) box(g, [x * (W / 2 - .05), (FOOT - .002) / 2, z * (D / 2 - .05)], [.075, FOOT - .002, .062], timber).rotation.y = x * z * .12
  puddle(g, seed)
  wire(g, [[.2, FOOT + .07, -D / 2], [.2, .04, -D / 2 - .03], [.12, .008, -D / 2 - .05], [-.04, .007, -D / 2 - .06]], .006, '#17150f')
}

// Set a little apart so the two rims never meet, and clear of the right wall's skirting.
export function riceFreezers(g: T.Object3D) {
  for (const [i, [x, z, yaw]] of [[.79, -.12, .04], [1.352, -.3, -.05]].entries()) chest(place(g, new T.Group(), x, 0, z, yaw), i + 1)
}

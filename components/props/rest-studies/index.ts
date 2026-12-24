import { weathered } from '../../../materials/painted'
import * as T from 'three'
import { suspend } from '../../../engine/cloth'
import { box, rod, wire, random, type XYZ } from '../../../engine/objects'
import { canvasMap } from '../../../materials/canvas-map'
import { scan } from '../../../materials/scans'
import { birdCage } from '../../household/bird-cage'

// Objects cut out from the rooftop photograph, the court photograph, the road front clinic board and the
// cross section drawings (P12, P30, P45, P60 to P66). Each stands with its base at the origin, facing +Z.

// Woven cloth: a base colour under warp, weft and blotches, with an optional printed motif.
function fabric(color: string, seed: number, print?: (c: CanvasRenderingContext2D, r: () => number) => void, grain = 1500) {
  const r = random(seed)
  return new T.MeshStandardMaterial({ roughness: .95, side: T.DoubleSide, map: canvasMap(256, 256, c => {
    c.fillStyle = color
    c.fillRect(0, 0, 256, 256)
    print?.(c, r)
    for (let i = 0; i < grain; i++) {
      c.fillStyle = r() < .5 ? 'rgba(0,0,0,.07)' : 'rgba(255,255,255,.07)'
      c.fillRect(r() * 256, r() * 256, r() < .5 ? 1 : 9, r() < .5 ? 9 : 1)
    }
    for (let i = 0; i < 14; i++) {
      const x = r() * 256, y = r() * 256, g = c.createRadialGradient(x, y, 2, x, y, 20 + r() * 40)
      g.addColorStop(0, 'rgba(60,40,20,.16)')
      g.addColorStop(1, 'rgba(60,40,20,0)')
      c.fillStyle = g
      c.fillRect(0, 0, 256, 256)
    }
  }) })
}
const metal = (color: string) => new T.MeshStandardMaterial({ ...scan('rusty_metal_02'), color, roughness: .8, metalness: .2 })
const concrete = (color: string) => new T.MeshStandardMaterial({ ...scan('concrete_floor_worn_001'), color, roughness: .95 })
function add(g: T.Object3D, geo: T.BufferGeometry, material: T.Material, at: XYZ) {
  const mesh = new T.Mesh(geo, material)
  mesh.position.set(...at)
  g.add(mesh)
  return mesh
}

// P12: a flat floral cushion left on the slab, soft in the middle and pinched along its seams.
export function floralCushion() {
  const g = new T.Group(), wide = .78, long = .5
  const print = fabric('#4a3734', 12, (c, r) => {
    // Sprays of leaves first, then the blooms over them.
    for (let i = 0; i < 90; i++) {
      c.fillStyle = i % 3 ? 'rgba(58,70,76,.3)' : 'rgba(128,118,118,.2)'
      c.beginPath(); c.ellipse(r() * 256, r() * 256, 9 + r() * 9, 3 + r() * 2, r() * 6, 0, 7); c.fill()
    }
    for (let i = 0; i < 9; i++) {
      const x = (i % 3) * 88 + r() * 45, y = Math.floor(i / 3) * 84 + r() * 40, size = 18 + r() * 14
      for (let k = 0; k < 7; k++) {
        const a = k / 7 * Math.PI * 2 + i
        c.fillStyle = k % 2 ? 'rgba(108,112,122,.24)' : 'rgba(58,74,86,.38)'
        c.beginPath()
        c.ellipse(x + Math.cos(a) * size * .7, y + Math.sin(a) * size * .7, size * .62, size * .3, a, 0, 7)
        c.fill()
      }
      c.fillStyle = 'rgba(48,76,70,.8)'
      c.beginPath(); c.arc(x, y, size * .3, 0, 7); c.fill()
      c.strokeStyle = 'rgba(150,146,148,.2)'
      c.lineWidth = 1.5
      for (let k = 0; k < 7; k++) {
        const a = k / 7 * Math.PI * 2 + i
        c.beginPath(); c.ellipse(x + Math.cos(a) * size * .7, y + Math.sin(a) * size * .7, size * .62, size * .3, a, 0, 7); c.stroke()
      }
    }
  }, 250)
  for (const up of [1, -1]) {
    const geo = new T.PlaneGeometry(wide, long, 24, 18).rotateX(-Math.PI / 2 * up)
    const p = geo.attributes.position
    for (let i = 0; i < p.count; i++) {
      const u = p.getX(i) / wide * 2, v = p.getZ(i) / long * 2
      const puff = Math.max(0, 1 - u ** 4) * Math.max(0, 1 - v ** 4)
      p.setXYZ(i, p.getX(i) * (1 - .07 * (1 - v * v)), .02 + (up > 0 ? .085 : -.018) * puff ** .7 + up * .006 * Math.sin(u * 7 + v * 5) * puff,
        p.getZ(i) * (1 - .08 * (1 - u * u)))
    }
    geo.computeVertexNormals()
    add(g, geo, print, [0, 0, 0])
  }
  add(g, new T.ConeGeometry(.022, .1, 10), fabric('#76777c', 13), [.12, .15, -.04]).rotation.z = -.25
  return g
}

// P30: the barred windows that ring the court, lit green from the tubes inside.
export function barredWindowBand(width = 3.6, height = 1.15) {
  const g = new T.Group(), r = random(30), iron = metal('#2c332d'), frame = concrete('#5b6154')
  const lit = canvasMap(1024, 320, c => {
    const glow = c.createRadialGradient(430, 30, 20, 430, 90, 620)
    glow.addColorStop(0, '#d8ffd4')
    glow.addColorStop(.25, '#6fae74')
    glow.addColorStop(1, '#173a24')
    c.fillStyle = glow
    c.fillRect(0, 0, 1024, 320)
    const dusk = c.createLinearGradient(560, 0, 1024, 0)
    dusk.addColorStop(0, 'rgba(4,14,8,0)')
    dusk.addColorStop(1, 'rgba(4,14,8,.6)')
    c.fillStyle = dusk
    c.fillRect(0, 0, 1024, 320)
    for (let i = 0; i < 260; i++) {
      c.fillStyle = 'rgba(10,30,14,' + r() * .24 + ')'
      c.beginPath(); c.ellipse(r() * 1024, r() * 320, 2 + r() * 14, 4 + r() * r() * 70, 0, 0, 7); c.fill()
    }
  })
  add(g, new T.PlaneGeometry(width, height), new T.MeshBasicMaterial({ map: lit, color: '#8e8e8e' }), [0, height / 2, 0])
  for (let x = -width / 2; x <= width / 2 + .001; x += width / 30) rod(g, [x, 0, .06], [x, height, .06], .009, iron, 6)
  for (const y of [.02, height * .36, height * .72, height - .02]) box(g, [0, y, .06], [width, .022, .022], iron)
  for (const x of [-width / 2, -width * .3, width * .08, width / 2]) box(g, [x, height / 2, .065], [.05, height, .03], iron)
  for (let x = -width * .47; x < -width * .31; x += .06) rod(g, [x, .1, .085], [x, height - .1, .085], .007, iron, 5)
  for (const y of [.1, height * .5, height - .1]) box(g, [-width * .39, y, .085], [width * .17, .025, .02], iron)
  box(g, [0, -.09, .09], [width + .3, .18, .24], frame)
  for (let i = 0; i < 40; i++) box(g, [(r() - .5) * width, .01 + r() * .02, .15 + r() * .06], [.04 + r() * .09, .01 + r() * .03, .03], i % 3 ? '#4a4b3c' : '#8b8a74')
  box(g, [0, height + .14, .12], [width + .3, .28, .3], frame)
  for (const s of [-1, 1]) box(g, [s * (width / 2 + .1), height / 2, .08], [.16, height, .2], frame)
  return g
}

// P45: the white painted board of a western medicine doctor, brush lettering in black.
export function doctorBoard() {
  const g = new T.Group(), r = random(45), wide = 1.6, high = .3
  const face = canvasMap(1120, 210, c => {
    c.fillStyle = '#c6c0bb'
    c.fillRect(0, 0, 1120, 210)
    c.textAlign = 'center'
    c.textBaseline = 'middle'
    c.fillStyle = c.strokeStyle = '#1d1716'
    c.lineWidth = 5
    c.lineJoin = 'round'
    c.font = 'bold 176px KaiTi, STKaiti, "Kaiti TC", DFKai-SB, MingLiU, PMingLiU, serif'
    for (const [i, letter] of [...'西醫陳詠蘭'].entries()) {
      c.save()
      c.translate(126 + i * 215 + (r() - .5) * 12, 112 + (r() - .5) * 10)
      c.rotate((r() - .5) * .12)
      c.transform(1, -.07, -.06, 1, 0, 0)
      c.fillText(letter, 0, 0)
      c.strokeText(letter, 0, 0)
      c.restore()
    }
    for (let i = 0; i < 650; i++) {
      c.fillStyle = 'rgba(198,192,187,.55)'
      c.fillRect(r() * 1120, 20 + r() * 180, 1 + r() * 7, 1 + r() * 2)
    }
    for (let i = 0; i < 700; i++) {
      c.fillStyle = 'rgba(70,55,40,' + r() * .12 + ')'
      c.fillRect(r() * 1120, r() * 210, 1 + r() * 5, 2 + r() * r() * 46)
    }
  })
  weathered(face, 'signpaint')
  box(g, [0, high / 2, -.012], [wide + .03, high + .02, .02], metal('#6d665c'))
  // A raised batten frame and the screws that hold the board to it.
  for (const e of [-1, 1]) {
    box(g, [0, high / 2 + e * (high / 2 + .008), .004], [wide + .044, .022, .022], metal('#4c3a2c'))
    box(g, [e * (wide / 2 + .011), high / 2, .004], [.022, high, .022], metal('#4c3a2c'))
    for (const s of [-1, 1]) rod(g, [e * (wide / 2 - .025), high / 2 + s * (high / 2 - .025), .001], [e * (wide / 2 - .025), high / 2 + s * (high / 2 - .025), .008], .009, '#3a332b', 8)
  }
  add(g, new T.PlaneGeometry(wide, high), new T.MeshStandardMaterial({ map: face, roughness: .7 }), [0, high / 2, 0])
  for (const x of [-.55, .55]) box(g, [x, high + .012, .004], [.05, .04, .01], metal('#777066'))
  // A folded tin rain hood over the board, and bird lime and rain runs below it.
  box(g, [0, high + .05, .035], [wide + .12, .008, .1], metal('#5d5a52')).rotation.x = .34
  box(g, [0, high + .03, .083], [wide + .12, .024, .006], metal('#4c4a44'))
  for (const x of [-.7, -.35, 0, .35, .7]) box(g, [x, high + .034, .02], [.022, .03, .05], metal('#3a332b'))
  for (const [x, long] of [[-.62, .09], [-.19, .05], [.27, .13], [.66, .07]]) box(g, [x, -.02 - long / 2, .002], [.012, long, .002], metal('#6a4a2e'))
  return g
}

// A hanging garment cut to shape, with a few soft folds. Its top edge is at the origin.
type Cut = 'shirt' | 'trousers' | 'towel' | 'shorts'
function garment(cut: Cut, wide: number, long: number, material: T.Material, seed: number) {
  const outline: Record<Cut, number[][]> = {
    shirt: [[-.28, 0], [-.5, -.06], [-.5, -.34], [-.32, -.3], [-.32, -1], [.32, -1], [.32, -.3], [.5, -.34], [.5, -.06], [.28, 0]],
    trousers: [[-.34, 0], [-.46, -1], [-.12, -1], [0, -.38], [.12, -1], [.46, -1], [.34, 0]],
    shorts: [[-.4, 0], [-.5, -1], [-.1, -1], [0, -.6], [.1, -1], [.5, -1], [.4, 0]],
    towel: [[-.5, 0], [-.48, -.97], [-.2, -1], [.1, -.95], [.47, -1], [.5, 0]],
  }
  const shape = new T.Shape(outline[cut].map(([x, y]) => new T.Vector2(x * wide, y * long)))
  // Split the triangles so the folds have something to bend.
  let points = Array.from(new T.ShapeGeometry(shape).toNonIndexed().attributes.position.array)
  for (let pass = 0; pass < 3; pass++) {
    const next: number[] = []
    for (let i = 0; i < points.length; i += 9) {
      const a = points.slice(i, i + 3), b = points.slice(i + 3, i + 6), c = points.slice(i + 6, i + 9)
      const mid = (p: number[], q: number[]) => p.map((v, k) => (v + q[k]) / 2)
      const ab = mid(a, b), bc = mid(b, c), ca = mid(c, a)
      next.push(...a, ...ab, ...ca, ...ab, ...b, ...bc, ...ca, ...bc, ...c, ...ab, ...bc, ...ca)
    }
    points = next
  }
  const uv: number[] = []
  for (let i = 0; i < points.length; i += 3) {
    const x = points[i] / wide, y = -points[i + 1] / long
    points[i + 2] = Math.sin(x * 13 + seed) * .028 * y + Math.sin(x * 31 + y * 4 + seed) * .008
    uv.push(x + .5, 1 - y)
  }
  const geo = new T.BufferGeometry()
  geo.setAttribute('position', new T.Float32BufferAttribute(points, 3))
  geo.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  geo.computeVertexNormals()
  return new T.Mesh(geo, material)
}

// P60: a wash line sagging across the gap from a low hook up to a pulley, hung close with small clothes.
export function sagLine(span = 2) {
  const g = new T.Group(), iron = metal('#4a4640')
  const at = (u: number) => u * .26 * span - .26 * u * (1 - u) * span
  const line: XYZ[] = Array.from({ length: 17 }, (_, i) => [(i / 16 - .5) * span, at(i / 16), 0])
  wire(g, line, .007, '#2b2824')
  wire(g, line.map(([x, y]) => [x, y + .035, -.015] as XYZ), .004, '#57524a')
  const hung: [Cut, number, number, string][] = [['towel', .2, .27, '#cfc9ba'], ['towel', .15, .28, '#b9bcc0'], ['towel', .2, .26, '#d8d3c6'],
    ['shirt', .22, .3, '#c9c4b8'], ['shorts', .17, .19, '#56606e'], ['shirt', .2, .25, '#a9564c'], ['shirt', .2, .28, '#dcd8ce'],
    ['trousers', .17, .42, '#6e6a62'], ['towel', .16, .36, '#c8bfa8'], ['shorts', .14, .2, '#ddd8ca'], ['towel', .1, .22, '#8f7f70'], ['shirt', .18, .24, '#c2c6c4']]
  hung.forEach(([cut, wide, long, color], i) => {
    const u = i < 9 ? .09 + i * .102 : [.345, .65, .755][i - 9], cloth = garment(cut, wide * 1.25, long * 1.42, fabric(color, 60 + i), i * 1.7)
    cloth.position.set((u - .5) * span, at(u) - .035, i < 9 ? .004 : .05)
    cloth.rotation.z = (at(u + .03) - at(u - .03)) / (.06 * span) * .35
    suspend(cloth, wide, long, .02, .015)
    g.add(cloth)
    const x0 = (u - .5) * span, y0 = at(u)
    wire(g, [[x0 - wide * .36, y0 - .035, .03], [x0, y0 + .012, .012], [x0 + wide * .36, y0 - .035, .03], [x0 - wide * .36, y0 - .035, .03]], .0045, '#2a2722')
    for (const s of [-.3, .3]) box(g, [(u - .5) * span + s * wide, at(u + s * wide / span) - .02, .01], [.014, .06, .02], '#8f7659')
  })
  for (const end of [0, 1]) {
    const x = (end - .5) * span, y = at(end)
    box(g, [x + (end ? .03 : -.03), y - .14, -.02], [.06, .6, .06], iron)
    add(g, new T.TorusGeometry(.04, .012, 8, 20), iron, [x, y, 0])
  }
  return g
}

// P61: the swing put up on a roof, two iron posts with stays, a knuckled top bar, two ropes and a board.
export function roofSwing() {
  const g = new T.Group(), iron = new T.MeshStandardMaterial({ ...scan('concrete_floor_worn_001'), color: '#8d9190', roughness: .55, metalness: .35 }), foot = concrete('#a9a496')
  const top = 1.55, half = .55
  for (const s of [-1, 1]) {
    rod(g, [s * half, 0, 0], [s * half, top, 0], .036, iron, 12)
    box(g, [s * half, .035, 0], [.26, .07, .3], foot)
    add(g, new T.SphereGeometry(.062, 14, 10), iron, [s * half, top, 0])
    rod(g, [s * half, top * .86, 0], [s * (half + .6), .03, 0], .018, iron, 8)
    box(g, [s * (half + .6), .025, 0], [.1, .05, .12], iron)
    wire(g, [[s * .17, top, 0], [s * .17, top * .62, .004], [s * .17, .47, 0]], .011, '#4d4232')
    add(g, new T.TorusGeometry(.045, .012, 8, 16), iron, [s * .17, top, 0]).rotation.y = Math.PI / 2
  }
  rod(g, [-half, top, 0], [half, top, 0], .034, iron, 12)
  box(g, [0, .45, 0], [.44, .045, .2], new T.MeshStandardMaterial({ ...scan('concrete_floor_worn_001'), color: '#8a6a44', roughness: .8 }))
  return g
}

// P62: the roof garden, shrubs on thin trunks in oil drums and troughs, with an antenna among them.
export function roofGarden() {
  const g = new T.Group(), r = random(62)
  const leaf = canvasMap(64, 64, c => {
    c.clearRect(0, 0, 64, 64)
    for (let i = 0; i < 26; i++) {
      c.fillStyle = ['#2f4a36', '#48653e', '#62804c', '#3c5c56'][i % 4]
      c.beginPath()
      c.ellipse(10 + r() * 44, 10 + r() * 44, 9, 4.5, r() * 6, 0, 7)
      c.fill()
    }
  })
  const green = new T.MeshStandardMaterial({ map: leaf, alphaTest: .4, side: T.DoubleSide, roughness: .9 })
  const card = new T.PlaneGeometry(.17, .17)
  const clump = (x: number, y: number, z: number, wide: number, high: number, count: number) => {
    for (let i = 0; i < count; i++) {
      const a = r() * 6.28, b = Math.acos(2 * r() - 1), d = Math.cbrt(r())
      const m = add(g, card, green, [x + Math.sin(b) * Math.cos(a) * d * wide, y + Math.cos(b) * d * high, z + Math.sin(b) * Math.sin(a) * d * wide])
      m.rotation.set(r() * 3, r() * 6, r() * 3)
    }
  }
  // Bushy clumps: left mid height, a tall round one, then a narrow cypress on the right.
  for (const [x, trunk, wide, high, count] of [[-1.05, .7, .27, .36, 150], [-.55, 1.2, .34, .34, 210], [.98, .72, .17, .5, 160]]) {
    wire(g, [[x, .2, 0], [x + .04, .2 + trunk * .5, .02], [x, .2 + trunk, 0]], .024, '#4a3b28')
    clump(x, .2 + trunk, 0, wide, high, count)
    rod(g, [x, 0, 0], [x, .34, 0], .17, metal('#6f8078'), 18)
  }
  for (let i = 0; i < 17; i++) {
    const x = -.9 + i * .11 + r() * .06, h = .35 + r() * .6
    wire(g, [[x, .2, .02], [x + (r() - .5) * .16, h, (r() - .5) * .1]], .008, '#4b5a35')
    clump(x, h, 0, .1, .11, 22)
  }
  box(g, [.13, .11, 0], [1.3, .22, .3], concrete('#8d8270'))
  box(g, [.75, .48, -.3], [.5, .96, .4], metal('#5f7f86'))
  box(g, [-1.0, .32, -.25], [.55, .64, .35], metal('#6d9490'))
  for (const [x, h] of [[-.2, 1.25], [.55, 1.05]]) {
    rod(g, [x, 0, -.2], [x, h, -.2], .009, metal('#55534d'), 5)
    for (let i = 0; i < 5; i++) rod(g, [x - .13, h - i * .075, -.2], [x + .13, h - i * .075 - .04, -.2], .005, '#4f4d48', 5)
  }
  for (let x = -1.3; x <= 1.3; x += .13) rod(g, [x, 0, .24], [x, .5, .24], .007, '#4a4740', 5)
  for (const y of [.3, .5]) rod(g, [-1.3, y, .24], [1.3, y, .24], .01, '#4a4740', 5)
  rod(g, [.18, 0, -.15], [.18, 1.45, -.15], .012, metal('#5c5a54'), 6)
  for (let i = 0; i < 6; i++) rod(g, [.18 - .2 + i * .012, 1.45 - i * .09, -.15], [.18 + .2 - i * .012, 1.4 - i * .09, -.15], .006, '#4f4d48', 5)
  return g
}

// P63: a parasol over a round table with two folding stools on the roof.
export function parasolTable() {
  const g = new T.Group(), iron = metal('#4c4a44')
  const canvas = fabric('#cfc6ad', 63, c => {
    for (let i = 0; i < 8; i += 2) { c.fillStyle = 'rgba(150,120,80,.18)'; c.fillRect(i * 32, 0, 32, 256) }
  })
  const top = new T.ConeGeometry(.82, .42, 8, 1, true).toNonIndexed()
  top.computeVertexNormals()
  add(g, top, canvas, [0, 1.73, 0])
  add(g, new T.CylinderGeometry(.82, .82, .075, 8, 1, true), fabric('#bdb298', 64), [0, 1.485, 0])
  for (let i = 0; i < 8; i++) {
    const a = i * Math.PI / 4, x = Math.sin(a) * .82, z = Math.cos(a) * .82
    wire(g, [[x, 1.525, z], [0, 1.945, 0]], .009, '#3c3832')
    wire(g, [[x, 1.525, z], [0, 1.3, 0]], .006, '#5a564e')
  }
  add(g, new T.SphereGeometry(.035, 10, 8), iron, [0, 1.97, 0])
  rod(g, [0, 0, 0], [0, 1.95, 0], .022, iron, 10)
  const board = new T.MeshStandardMaterial({ ...scan('concrete_floor_worn_001'), color: '#c4b191', roughness: .7 })
  add(g, new T.CylinderGeometry(.46, .46, .05, 28), board, [0, .76, 0])
  for (let i = 0; i < 3; i++) {
    const a = i * Math.PI * 2 / 3 + .5
    rod(g, [0, .36, 0], [Math.sin(a) * .34, .02, Math.cos(a) * .34], .022, iron, 8)
  }
  for (const [x, y] of [[-.09, .83], [.11, .82]]) rod(g, [x, .78, .05], [x, y + .06, .05], .033, '#8b9a9c', 12)
  for (const s of [-1, 1]) {
    const x = s * .76
    box(g, [x, .47, 0], [.34, .045, .3], board)
    for (const z of [-.13, .13]) for (const d of [-1, 1]) rod(g, [x - d * .14, .45, z], [x + d * .16, 0, z], .017, iron, 8)
  }
  for (let i = 0; i < 7; i++) add(g, new T.ConeGeometry(.24 - i * .026, .24, 9), fabric(i % 2 ? '#4f6638' : '#607a42', 80 + i, (c, r) => { for (let k = 0; k < 420; k++) { c.fillStyle = k % 2 ? 'rgba(20,40,16,.5)' : 'rgba(170,190,110,.35)'; c.fillRect(r() * 256, r() * 256, 3, 12) } }), [1.22, .3 + i * .14, -.05])
  rod(g, [1.22, 0, -.05], [1.22, .3, -.05], .03, '#4a3b28', 6)
  rod(g, [-1.05, 0, -.1], [-1.05, 1.15, -.1], .012, iron, 6)
  for (let i = 0; i < 6; i++) rod(g, [-1.22 + i * .01, 1.15 - i * .07, -.1], [-.9 - i * .01, 1.04 - i * .07, -.1], .007, iron, 5)
  return g
}

// P64: washing on two bamboo poles pushed out from a window, with a shelf of pots below. Poles run along +X.
export function bambooWash() {
  const g = new T.Group(), r = random(64)
  const cane = new T.MeshStandardMaterial({ ...scan('concrete_floor_worn_001'), color: '#b39a62', roughness: .7 })
  for (const [y, z] of [[0, .08], [-.035, -.1]]) {
    rod(g, [-.1, y, z], [1.45, y + .03, z], .017, cane, 10)
    for (let x = .12; x < 1.4; x += .27) rod(g, [x, y + .0015 + x * .019, z], [x + .012, y + .0018 + x * .019, z], .021, '#6b5a34', 10)
  }
  const hang = (cut: Cut, x: number, wide: number, long: number, color: string, seed: number) => {
    const cloth = garment(cut, wide, long, fabric(color, seed), seed)
    cloth.position.set(x, .012, .1)
    // The big sheet has its creases wired on, so it stays still.
    if (cut !== 'towel') suspend(cloth, wide, long, .02, .015)
    g.add(cloth)
  }
  hang('shorts', .16, .25, .2, '#d6d0c0', 1)
  hang('shirt', .42, .26, .34, '#cdc8ba', 2)
  // The big sheet folded over both poles.
  hang('towel', .92, .52, .74, '#d9d3c3', 3)
  const back = garment('towel', .5, .5, fabric('#cfc8b6', 4), 5)
  back.position.set(.92, -.005, -.12)
  g.add(back)
  box(g, [.92, .022, -.01], [.52, .012, .24], fabric('#d9d3c3', 3))
  const iron = metal('#4d4942')
  box(g, [.24, -.34, 0], [.62, .03, .26], iron)
  box(g, [.24, -.6, .02], [.62, .025, .22], iron)
  // Creases down the big sheet.
  for (const [x, lean] of [[.78, .02], [.92, -.015], [1.07, .03]]) wire(g, [[x, -.03, .13], [x + lean, -.32, .15], [x + lean * 2, -.68, .125]], .0035, '#b5b0a2')
  wire(g, [[-.05, -.62, 0], [.45, -.35, 0]], .012, '#3b3833')
  box(g, [-.07, -.2, 0], [.05, .9, .06], iron)
  for (let i = 0; i < 3; i++) {
    const x = .06 + i * .18
    rod(g, [x, -.2, 0], [x, -.14, 0], .024, '#4e5a56', 10)
    add(g, new T.CylinderGeometry(.07, .06, .14, 14), metal(['#c2bba8', '#8f8a7a', '#a8b0ac'][i]), [x, -.52, .02])
    add(g, new T.CylinderGeometry(.06 + r() * .02, .045, .11 + r() * .06, 14), metal(['#9a6a4a', '#7d8a84', '#b0a48a'][i]), [x, -.26, 0])
  }
  return g
}

// P66: small bird cages set out on a roof rail for the sun.
export function cageRack() {
  const g = new T.Group(), iron = metal('#3f3c36')
  for (const x of [-1.05, .42, 1.05]) {
    rod(g, [x, 0, 0], [x, 1.5, 0], .024, iron, 10)
    box(g, [x, .03, 0], [.2, .06, .26], concrete('#8f897b'))
  }
  rod(g, [-1.18, 1.45, 0], [.55, 1.45, 0], .02, iron, 10)
  rod(g, [.95, 1.12, -.1], [.95, 2.05, -.1], .012, iron, 6)
  for (let i = 0; i < 6; i++) rod(g, [.77 + i * .012, 2.05 - i * .075, -.1], [1.13 - i * .012, 1.93 - i * .075, -.1], .007, iron, 5)
  rod(g, [.42, 1.12, 0], [1.12, 1.12, 0], .014, iron, 8)
  for (const [x, y, drop, z] of [[-.9, 1.45, .06, .02], [-.62, 1.45, .12, -.03], [-.34, 1.45, .06, .03], [-.06, 1.45, .12, 0], [.22, 1.45, .07, .02],
    [-.76, 1.45, .45, -.08], [-.48, 1.45, .48, .08], [-.2, 1.45, .44, -.08], [.08, 1.45, .47, .08], [.73, 1.12, .07, 0]]) {
    const cage = birdCage(drop)
    cage.position.set(x, y, z)
    cage.rotation.y = x * 3
    g.add(cage)
  }
  return g
}

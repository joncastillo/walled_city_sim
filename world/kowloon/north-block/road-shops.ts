import * as T from 'three'
import { person, type Clothes, type PersonName } from '../../../components/characters/people'
import { random } from '../../../engine/objects'
import { canvasMap } from '../../../materials/canvas-map'
import { roadBays } from './build'
import { shopBays } from './road-plan'
import { weather } from './road-grime'

// Shop fronts dressed onto the gated bays of the road face: a board over the opening, goods set out on the pavement
// against the wall and a keeper beside them. What the road sold is recorded (a bakery with steamers and pavement tables
// in photo guide U22, a fruit stall and a Coca-Cola board at a corner in U04, a cafe counter in blue3, household goods
// in the M+ note on Girard's facade, brooms in City of Darkness p. 82). Which bay held which shop is not, so every
// name, position and keeper here is invented. Each front is built facing +z with its wall at z 0, then turned to its bay.
type Block = { x: number, z: number, hw: number, hd: number }
const FONT = '"DFKai-SB", "KaiTi", "SignBrush", serif'
const depth = 1.1 // how far the goods come out from the wall, in metres

const made = new Map<string, T.MeshStandardMaterial>()
// A worn, grained surface in one colour: no part is left a flat tone.
export function tone(color: string, rough = .8, grain = 1) {
  const key = color + rough + grain
  let m = made.get(key)
  if (!m) made.set(key, m = new T.MeshStandardMaterial({ roughness: rough, map: canvasMap(128, 128, c => {
    c.fillStyle = color; c.fillRect(0, 0, 128, 128)
    const r = random(color.charCodeAt(1) * 7 + color.charCodeAt(3))
    for (let i = 0; i < 260 * grain; i++) { c.fillStyle = r() < .5 ? 'rgba(255,250,235,.07)' : 'rgba(30,24,16,.1)'; c.fillRect(r() * 128, r() * 128, 1 + r() * 9, 1 + r() * 2) }
  }) }))
  return m
}

function lettered(w: number, h: number, ground: string, ink: string, lines: [string, number, number, number][], seed: number, extra?: (c: CanvasRenderingContext2D) => void) {
  return new T.MeshStandardMaterial({ roughness: .7, map: canvasMap(w, h, c => {
    c.fillStyle = ground; c.fillRect(0, 0, w, h)
    extra?.(c)
    c.fillStyle = ink; c.textAlign = 'center'; c.textBaseline = 'middle'
    for (const [text, size, x, y] of lines) { c.font = '900 ' + size + 'px ' + (text.charCodeAt(0) < 128 ? 'Georgia, serif' : FONT); c.fillText(text, x, y) }
    weather(c, w, h, seed, .5)
  }) })
}

export function kit(g: T.Group) {
  const add = (geo: T.BufferGeometry, m: T.Material, x: number, y: number, z: number) => { const mesh = new T.Mesh(geo, m); mesh.position.set(x, y, z); g.add(mesh); return mesh }
  const box = (m: T.Material, x: number, y: number, z: number, w: number, h: number, d: number) => add(new T.BoxGeometry(w, h, d), m, x, y, z)
  const tube = (m: T.Material, x: number, y: number, z: number, top: number, bottom: number, h: number, open = false) => add(new T.CylinderGeometry(top, bottom, h, 20, 1, open), m, x, y, z)
  // Many of one small thing (fruit, buns, tins, packets) in a single draw.
  const many = (geo: T.BufferGeometry, m: T.Material, at: [number, number, number][], squash = 1) => {
    const mesh = new T.InstancedMesh(geo, m, at.length), d = new T.Object3D()
    at.forEach(([x, y, z], i) => { d.position.set(x, y, z); d.scale.set(1, squash, 1); d.rotation.y = i * 2.4; d.updateMatrix(); mesh.setMatrixAt(i, d.matrix) })
    g.add(mesh)
    return mesh
  }
  return { add, box, tube, many }
}
type Kit = ReturnType<typeof kit>

const iron = tone('#3b3d3a', .6), wood = tone('#7c6242', .9, 2), steel = tone('#9a9d98', .35)

// The painted name board hung out over the opening on two flat iron straps, clear of the tube lamp behind it.
function board(k: Kit, w: number, ground: string, ink: string, name: string, small: string, seed: number) {
  const wide = Math.min(w, 2.6)
  k.box(lettered(768, 160, ground, ink, [[name, 104, 384, 70], [small, 26, 384, 138]], seed, c => { c.strokeStyle = ink; c.lineWidth = 6; c.strokeRect(8, 8, 752, 144) }), 0, 2.84, .66, wide, .5, .03)
  k.box(wood, 0, 2.84, .643, wide + .04, .54, .012)
  for (const s of [-1, 1]) k.box(iron, s * (wide / 2 - .2), 2.98, .37, .03, .02, .56)
}

// A sloping canvas blind on two iron stays, its lower edge well over head height.
function blind(k: Kit, w: number, a: string, b: string) {
  const cloth = new T.MeshStandardMaterial({ roughness: .95, side: T.DoubleSide, map: canvasMap(256, 64, c => {
    for (let i = 0; i < 8; i++) { c.fillStyle = i % 2 ? b : a; c.fillRect(i * 32, 0, 32, 64) }
    for (let y = 0; y < 64; y += 2) { c.fillStyle = 'rgba(30,26,18,.08)'; c.fillRect(0, y, 256, 1) }
    weather(c, 256, 64, 9, .6)
  }) })
  // Hung below the name board so the board still reads from the pavement.
  const slope = .6, sheet = k.add(new T.PlaneGeometry(w, .8), cloth, 0, 2.25, 1.06)
  sheet.rotation.x = -Math.PI / 2 + slope
  for (const s of [-1, 1]) { const stay = k.box(iron, s * (w / 2 - .03), 2.25, 1.06, .02, .02, .8); stay.rotation.x = slope }
  // A short valance hangs from the front edge, still over head height.
  k.add(new T.PlaneGeometry(w, .14), cloth, 0, 2.25 - Math.sin(slope) * .4 - .07, 1.06 + Math.cos(slope) * .4)
}

function crate(k: Kit, m: T.Material, x: number, y: number, z: number, w = .5, h = .28, d = .36) {
  k.box(m, x, y + .015, z, w, .03, d)
  for (const s of [-1, 1]) { k.box(m, x, y + h / 2, z + s * (d / 2 - .01), w, h, .02); k.box(m, x + s * (w / 2 - .01), y + h / 2, z, .02, h, d) }
}

// Round fruit heaped in a crate: three layers, each a little smaller.
function heap(x: number, y: number, z: number, w: number, d: number, size: number, seed: number) {
  const r = random(seed), at: [number, number, number][] = []
  for (let layer = 0; layer < 3; layer++) {
    const nx = Math.floor((w - layer * size) / size), nz = Math.floor((d - layer * size) / size)
    for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) at.push([x - (nx - 1) * size / 2 + i * size + (r() - .5) * .012, y + size * .5 + layer * size * .8, z - (nz - 1) * size / 2 + j * size + (r() - .5) * .012])
  }
  return at
}

function speckled(color: string, mark: string) {
  return new T.MeshStandardMaterial({ roughness: .55, map: canvasMap(64, 64, c => {
    c.fillStyle = color; c.fillRect(0, 0, 64, 64)
    const r = random(color.charCodeAt(2) + 3)
    for (let i = 0; i < 120; i++) { c.fillStyle = mark; c.fillRect(r() * 64, r() * 64, 1.5, 1.5) }
  }) })
}

function bakery(k: Kit, w: number) {
  board(k, w, '#1c1b19', '#e8c25a', '\u{5408}\u{8a18}\u{9905}\u{5bb6}', 'HOP KEE CAKE SHOP', 11)
  blind(k, w, '#e6e0cf', '#e6e0cf')
  // An oil drum stove with bamboo steamers stacked on it, one lid leaning at its foot (U22).
  const bamboo = new T.MeshStandardMaterial({ roughness: .9, map: canvasMap(256, 32, c => {
    c.fillStyle = '#b08d54'; c.fillRect(0, 0, 256, 32)
    for (let x = 0; x < 256; x += 5) { c.fillStyle = 'rgba(60,40,16,' + (.1 + (x % 3) * .06) + ')'; c.fillRect(x, 0, 1, 32) }
    c.fillStyle = 'rgba(50,34,14,.55)'; c.fillRect(0, 3, 256, 3); c.fillRect(0, 26, 256, 3)
  }) })
  const drum = tone('#4a4741', .7, 2)
  for (const [x, stack] of [[-w / 2 + .42, 3], [-w / 2 + 1.14, 2]] as const) {
    k.tube(drum, x, .09 + .36, .52, .31, .31, .72)
    for (const y of [.25, .5]) k.add(new T.TorusGeometry(.312, .012, 4, 24).rotateX(Math.PI / 2), drum, x, .09 + y, .52)
    for (let i = 0; i < stack; i++) k.tube(bamboo, x, .09 + .72 + .08 + i * .15, .52, .35, .35, .15)
    k.add(new T.SphereGeometry(.35, 20, 6, 0, 7, 0, 1.1).scale(1, .32, 1), bamboo, x, .09 + .72 + stack * .15 - .046, .52)
  }
  const lid = k.tube(bamboo, -w / 2 + .78, .09 + .33, .93, .34, .34, .05)
  lid.rotation.x = 1.25
  // A glass fronted case of buns on a cupboard papered with cigarette posters.
  const cx = w / 2 - 1.22, glass = new T.MeshStandardMaterial({ color: '#b9c9c6', roughness: .08, transparent: true, opacity: .28 })
  k.box(lettered(512, 256, '#22364f', '#e9e6da', [['MILD SEVEN', 34, 128, 90], ['MILD SEVEN', 34, 384, 90], ['\u{8f15}\u{67d4}\u{6e05}\u{6de1}', 34, 128, 180], ['\u{8f15}\u{67d4}\u{6e05}\u{6de1}', 34, 384, 180]], 13, c => { c.fillStyle = '#e9e6da'; c.fillRect(254, 0, 4, 256) }), cx, .09 + .4, .52, 1.2, .8, .52)
  k.box(steel, cx, .09 + .815, .52, 1.24, .03, .56)
  for (const y of [.83, 1.08, 1.33]) k.box(steel, cx, .09 + y, .52, 1.18, .012, .46)
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) k.box(steel, cx + sx * .59, .09 + 1.2, .52 + sz * .24, .025, .78, .025)
  k.box(steel, cx, .09 + 1.6, .52, 1.22, .025, .52)
  k.box(glass, cx, .09 + 1.2, .775, 1.16, .76, .008)
  const buns: [number, number, number][] = []
  for (const y of [.86, 1.11, 1.36]) for (let i = 0; i < 9; i++) for (let j = 0; j < 3; j++) buns.push([cx - .48 + i * .12, .09 + y + .02, .38 + j * .13])
  k.many(new T.SphereGeometry(.052, 10, 6), speckled('#c99a52', 'rgba(110,62,20,.5)'), buns, .6)
}

function fruit(k: Kit, w: number) {
  board(k, w, '#e9e4d2', '#a5231c', '\u{9806}\u{8208}\u{751f}\u{679c}', 'SHUN HING FRUIT', 21)
  blind(k, w, '#d8d2bd', '#3f6a58')
  const slat = tone('#a8885a', .9, 2), kinds: [T.Material, number][] = [[speckled('#d9781e', 'rgba(250,200,120,.5)'), .085], [speckled('#b3271f', 'rgba(240,190,120,.45)'), .075], [speckled('#c9b63c', 'rgba(120,96,30,.5)'), .1], [speckled('#7fa23c', 'rgba(60,80,20,.5)'), .08]]
  // Three rows of crates stepping up toward the wall, each showing its fruit.
  const n = Math.floor((w - .9) / .56), carton = tone('#8a6e48', 1, 3), paper = tone('#cfc8b4', 1, 4)
  for (let row = 0; row < 3; row++) for (let i = 0; i < n; i++) {
    const x = -w / 2 + .32 + i * .56, y = .09 + row * .3, z = .78 - row * .28, [skin, size] = kinds[(i + row) % kinds.length]
    if (row) k.box(carton, x, .09 + row * .15, z, .46, row * .3, .3)
    crate(k, slat, x, y, z)
    k.box(paper, x, y + .09, z, .455, .16, .315) // crumpled newsprint the fruit is bedded on
    k.many(new T.SphereGeometry(size / 2, 10, 7), skin, heap(x, y + .16, z, .44, .3, size, i * 7 + row))
  }
  // A dial scale hung from the blind's stay.
  k.box(iron, w / 2 - .12, 1.93, .95, .008, .36, .008)
  k.tube(tone('#d9d4c0', .5), w / 2 - .12, 1.7, .95, .1, .1, .05).rotation.x = Math.PI / 2
  k.tube(steel, w / 2 - .12, 1.5, .95, .13, .03, .09, true)
  for (const a of [0, 2.1, 4.2]) k.box(iron, w / 2 - .12 + Math.cos(a) * .11, 1.6, .95 + Math.sin(a) * .11, .006, .16, .006)
}

function cafe(k: Kit, w: number) {
  board(k, w, '#b3261e', '#f2ede0', 'Coca-Cola', '\u{5fe0}\u{767c}\u{51b0}\u{5ba4}   CHUNG FAT CAFE', 31)
  // The counter by the door with its black telephone, and the shelves of cigarettes behind it (blue3, March 1989).
  const top = tone('#d9d6cb', .4), front = tone('#5a3a2a', .7, 2), cx = -w / 2 + .85
  k.box(front, cx, .09 + .45, .5, 1.5, .9, .5)
  k.box(top, cx, .09 + .915, .5, 1.56, .03, .58)
  const black = tone('#161616', .35)
  k.box(black, cx - .4, .09 + .97, .5, .2, .08, .16)
  k.tube(black, cx - .4, .09 + 1.03, .5, .025, .025, .2).rotation.z = Math.PI / 2
  k.tube(tone('#c9c2ae', .5), cx - .4, .09 + 1.012, .56, .045, .045, .008)
  k.tube(tone('#c23a2a', .5), cx + .3, .09 + 1.0, .46, .04, .04, .14)
  // Cigarette shelves on the wall side, packets stacked by brand.
  const frame = tone('#4a3324', .8, 2)
  for (const y of [1.2, 1.5, 1.8, 2.1]) k.box(frame, cx, .09 + y, .16, 1.4, .025, .2)
  // The shelf sides run down to stand on the back of the counter.
  for (const s of [-1, 1]) k.box(frame, cx + s * .7, .09 + 1.53, .16, .025, 1.2, .2)
  const packs: [number, number, number][][] = [[], [], []]
  const r = random(77)
  for (const y of [1.215, 1.515, 1.815]) for (let i = 0; i < 12; i++) { const brand = Math.floor(r() * 3), high = 1 + Math.floor(r() * 4); for (let j = 0; j < high; j++) packs[brand].push([cx - .6 + i * .11, .09 + y + .014 + j * .025, .17]) }
  for (const [i, colour] of ['#e8e6dc', '#3f8a5f', '#b63a2c'].entries()) if (packs[i].length) k.many(new T.BoxGeometry(.09, .023, .056), tone(colour, .6), packs[i]).rotation.set(0, 0, 0)
  // The day's leaf on a tear-off calendar, and crates of empties stacked at the other side of the door.
  k.box(lettered(128, 256, '#f0ead8', '#1f6b3c', [['10', 96, 64, 128], ['MARCH 1989', 15, 64, 56], ['FRIDAY', 20, 64, 196]], 33, c => { c.fillStyle = '#b3261e'; c.fillRect(0, 0, 128, 38) }), cx + .9, .09 + 1.7, .07, .26, .5, .012)
  const red = lettered(256, 128, '#b3261e', '#f2ede0', [['Coca-Cola', 44, 128, 64]], 35), plain = tone('#b3261e', .7)
  for (let i = 0; i < 3; i++) {
    const y = .09 + i * .26, x = w / 2 - 1.0
    const crateBox: T.Mesh = k.box(red, x, y + .12, .55, .42, .24, .3)
    crateBox.material = [red, red, plain, plain, red, red] // lettering on the four sides only
    const caps: [number, number, number][] = []
    for (let a = 0; a < 6; a++) for (let b = 0; b < 4; b++) caps.push([x - .17 + a * .068, y + .25, .45 + b * .068])
    if (i === 2) k.many(new T.CylinderGeometry(.014, .028, .1, 8), new T.MeshStandardMaterial({ color: '#2f4a3a', roughness: .15, transparent: true, opacity: .75 }), caps)
  }
}

function grocer(k: Kit, w: number) {
  board(k, w, '#e9e4d2', '#1c1c1a', '\u{5fb7}\u{8208}\u{96dc}\u{8ca8}', 'TAK HING PROVISIONS', 41)
  // Open sacks of rice, a price card on a stick in each.
  const hessian = new T.MeshStandardMaterial({ roughness: 1, map: canvasMap(64, 64, c => { c.fillStyle = '#a18e68'; c.fillRect(0, 0, 64, 64); for (let i = 0; i < 64; i += 3) { c.fillStyle = 'rgba(60,46,24,.25)'; c.fillRect(i, 0, 1, 64); c.fillRect(0, i, 64, 1) } }) })
  const rice = speckled('#e9e5d6', 'rgba(150,140,110,.35)'), n = Math.max(2, Math.floor((w - 2.2) / .5))
  for (let i = 0; i < n; i++) {
    const x = -w / 2 + .38 + i * .5
    k.add(new T.SphereGeometry(.24, 14, 10).scale(1, 1.25, .9), hessian, x, .09 + .27, .66)
    k.tube(hessian, x, .09 + .56, .66, .2, .22, .08, true)
    k.add(new T.SphereGeometry(.19, 12, 6, 0, 7, 0, 1.2).scale(1, .3, 1), rice, x, .09 + .55, .66)
    k.box(lettered(64, 48, '#f0ead8', '#a5231c', [['$' + (2 + i) + '.' + (i * 3 % 10), 26, 32, 24]], 43 + i), x + .08, .09 + .76, .6, .12, .09, .006)
    k.box(wood, x + .08, .09 + .64, .6, .008, .16, .008)
  }
  // Stepped shelves of tins beside the sacks, cooking oil tins on the ground in front.
  const sx = w / 2 - 1.25, tins: [number, number, number][][] = [[], [], []]
  for (let step = 0; step < 3; step++) {
    k.box(wood, sx, .09 + .3 + step * .3, .62 - step * .2, 1.0, .03, .22)
    k.box(wood, sx, .09 + (.3 + step * .3) / 2, .62 - step * .2, .96, .3 + step * .3, .18)
    for (let i = 0; i < 9; i++) tins[(i + step) % 3].push([sx - .42 + i * .105, .09 + .3 + step * .3 + .07, .62 - step * .2])
  }
  for (const [i, colour] of ['#b3382a', '#d9c25a', '#3f6f9f'].entries()) k.many(new T.CylinderGeometry(.042, .042, .11, 14), lettered(128, 64, colour, '#f2ede0', [['\u{7f50}\u{982d}', 30, 64, 32]], 47 + i), tins[i])
  const oil = lettered(128, 128, '#d9b23a', '#a5231c', [['\u{82b1}\u{751f}\u{6cb9}', 34, 64, 50], ['PEANUT OIL', 14, 64, 96]], 49)
  for (const dx of [-.3, 0, .3]) k.box(oil, sx + dx, .09 + .17, .86, .24, .34, .12)
}

function hardware(k: Kit, w: number) {
  board(k, w, '#21498f', '#f2ede0', '\u{5229}\u{6c11}\u{4e94}\u{91d1}', 'LEE MAN HARDWARE', 51)
  // Brooms leaning in a drum, nested plastic buckets, enamel basins on edge, coils of rope.
  const straw = tone('#b89a52', 1, 3), cane = tone('#9a7a48', .8, 2)
  const drum = tone('#4a5a6a', .6, 2).clone()
  drum.side = T.DoubleSide
  k.tube(drum, -w / 2 + .42, .09 + .3, .5, .24, .22, .6, true)
  for (let i = 0; i < 6; i++) {
    const a = i * 1.05, lean = .1 + (i % 3) * .03, x = -w / 2 + .42 + Math.cos(a) * .1, z = .5 + Math.sin(a) * .1
    const handle = k.tube(cane, x + Math.cos(a) * lean * .75, .09 + .8, z + Math.sin(a) * lean * .75, .013, .013, 1.5)
    handle.rotation.z = -Math.cos(a) * lean; handle.rotation.x = Math.sin(a) * lean
    const head = k.add(new T.CylinderGeometry(.05, .14, .34, 10).scale(1, 1, .45), straw, x + Math.cos(a) * lean * 1.55, .09 + 1.7, z + Math.sin(a) * lean * 1.55)
    head.rotation.y = a
  }
  for (const [x, colour, count] of [[-w / 2 + 1.05, '#b3382a', 5], [-w / 2 + 1.5, '#2f5f9f', 4]] as const) {
    const plastic = tone(colour, .45)
    for (let i = 0; i < count; i++) k.tube(plastic, x, .09 + .15 + i * .07, .62, .17, .13, .28, true)
    k.add(new T.TorusGeometry(.172, .01, 6, 24).rotateX(Math.PI / 2), plastic, x, .09 + .29 + (count - 1) * .07, .62)
  }
  const enamel = lettered(128, 128, '#e6e2d4', '#a5231c', [['\u{56cd}', 60, 64, 64]], 55, c => { c.strokeStyle = '#2f5f9f'; c.lineWidth = 8; c.beginPath(); c.arc(64, 64, 58, 0, 7); c.stroke() })
  for (let i = 0; i < 4; i++) { const basin = k.tube(enamel, w / 2 - 1.15 - i * .05, .09 + .24, .3 + i * .07, .24, .16, .07); basin.rotation.x = 1.25 }
  // Coils of rope stacked flat on the paving.
  const rope = tone('#c9b98a', 1, 3)
  for (let i = 0; i < 3; i++) k.add(new T.TorusGeometry(.14 - i * .012, .035, 6, 18).rotateX(Math.PI / 2), rope, -w / 2 + 1.95, .09 + .035 + i * .068, .86)
}

// [name, maker, who keeps it, clothes, which way they are turned, right forearm raised]
const fronts: [string, (k: Kit, w: number) => void, PersonName, Clothes, number, boolean][] = [
  ['road-shop-bakery', bakery, 'keeper', { top: '#e3ded0', bottom: '#3a3a40', vest: 'trousers' }, -.5, false],
  ['road-shop-fruit', fruit, 'porter', { top: '#d9d6cc', bottom: '#4a4a3f', vest: 'shorts' }, -.9, true],
  ['road-shop-cafe', cafe, 'clerk', { top: '#d9d6cc', bottom: '#2f3138', rolled: true }, -.2, false],
  ['road-shop-grocer', grocer, 'elder', { top: '#8a8f7a', bottom: '#3a3632' }, -.7, true],
  ['road-shop-hardware', hardware, 'barber', { top: '#5f6f86', bottom: '#34343a', rolled: true }, .25, false],
]

// True when no wall, pier or pipe of the buildings stands in the strip of pavement a front will fill. Five level
// sight lines run from the pavement to the wall; a neighbour that steps forward stops one short.
const ray = new T.Raycaster()
function standsClear(scene: T.Scene, bay: (typeof roadBays)[number]) {
  const out = 2.6, toWall = new T.Vector3(-bay.nx, 0, -bay.nz)
  ray.far = out - .4 // stops short of the gate, the door and the lintel on the wall itself
  // Only solid meshes that reach into the strip are worth testing.
  const strip = new T.Box3().setFromCenterAndSize(new T.Vector3(bay.x + bay.nx * out / 2, 1, bay.z + bay.nz * out / 2), new T.Vector3(bay.w + 1, .4, out + 1))
  const near: T.Mesh[] = [], box = new T.Box3()
  scene.updateMatrixWorld(true)
  scene.traverseVisible(o => {
    if (!(o instanceof T.Mesh) || o instanceof T.InstancedMesh || o instanceof T.SkinnedMesh) return
    if (!o.geometry.boundingBox) o.geometry.computeBoundingBox()
    if (box.copy(o.geometry.boundingBox!).applyMatrix4(o.matrixWorld).intersectsBox(strip)) near.push(o)
  })
  for (const side of [-bay.w / 2 - .15, -bay.w / 2 + .35, 0, bay.w / 2 - .35, bay.w / 2 + .15]) {
    // Sideways along the wall is the outward direction turned a quarter turn.
    ray.set(new T.Vector3(bay.x + bay.nx * out - bay.nz * side, 1, bay.z + bay.nz * out + bay.nx * side), toWall)
    if (ray.intersectObjects(near, false).length) return false
  }
  return true
}

// Dress the free bays. A bay is skipped when anything already stands in front of it, so nothing is built through the
// stalls, carts, awnings and props placed before this runs. Returns what was built, for the review captures.
export function roadShops(scene: T.Scene, root: T.Group, blockers: Block[], free: (x: number) => boolean, low: boolean) {
  const group = new T.Group(), built: { name: string, x: number, z: number, w: number }[] = []
  group.name = 'road-shops'
  // The listed bays on Tung Tau Tsuen Road itself: other streets have gated bays too.
  const bays = shopBays.map(x => roadBays.find(b => Math.abs(b.x - x) < 1 && Math.abs(b.z) < 3 && b.nz < -.9 && b.w >= 2.6))
  // Every gated bay on the road that could take a shop, for choosing shopBays after the lots change: [x, width, clear].
  ;(globalThis as { roadBaysOpen?: [number, number, boolean][] }).roadBaysOpen = roadBays.filter(b => Math.abs(b.z) < 3 && b.nz < -.9 && b.w >= 2.6)
    .map(b => [+b.x.toFixed(1), +b.w.toFixed(1), free(b.x) && !blockers.some(k => Math.abs(k.x - b.x) < k.hw + b.w / 2 + .15 && Math.abs(k.z - (b.z + b.nz * (depth / 2 + .05))) < k.hd + depth / 2 + .1)])
  let next = 0
  for (const bay of bays) {
    const trade = next++
    if (!bay || !free(bay.x) || (low && trade > 1)) continue
    const space = { x: bay.x, z: bay.z + bay.nz * (depth / 2 + .05), hw: bay.w / 2, hd: depth / 2 + .05 }
    if (blockers.some(b => Math.abs(b.x - space.x) < b.hw + space.hw + .15 && Math.abs(b.z - space.z) < b.hd + space.hd + .05)) continue
    if (!standsClear(scene, bay)) continue
    const [name, make, who, clothes, turn, raised] = fronts[trade], front = new T.Group()
    make(kit(front), bay.w)
    // The keeper stands at the open end of the display, turned a little toward the goods.
    const keeper = person(who, clothes)
    keeper.model.position.set(bay.w / 2 - .28, .09, .6)
    keeper.model.rotation.y = Math.PI + turn
    keeper.bones.elbowL.rotation.x = .25
    if (raised) { keeper.bones.armR.rotation.x = .45; keeper.bones.elbowR.rotation.x = 1.35 } else keeper.bones.elbowR.rotation.x = .15
    front.add(keeper.model)
    front.position.set(bay.x, 0, bay.z)
    front.rotation.y = bay.yaw
    front.name = name
    group.add(front)
    front.updateMatrixWorld(true)
    keeper.update(0, .5)
    blockers.push(space)
    built.push({ name, x: bay.x, z: bay.z, w: bay.w })
  }
  root.add(group)
  // Read by the review capture to aim its cameras.
  ;(globalThis as { roadShopsBuilt?: typeof built }).roadShopsBuilt = built
  return built
}

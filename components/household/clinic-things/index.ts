// The clinic's own furniture. Evidence: the herb drawer cabinet, couch drape and wall chart of the private
// reference batch (modern or undated photos), and the white fittings of the dentist's surgery (U10). Each piece
// has its back to -Z and stands on y 0, like the shared furniture.
import * as T from 'three'
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'

type V3 = [number, number, number]
const flat = new Map<string, T.MeshStandardMaterial>()
const skin = (color: string, roughness = .7, metalness = 0) => {
  const key = color + roughness + metalness
  if (!flat.has(key)) flat.set(key, new T.MeshStandardMaterial({ color, roughness, metalness }))
  return flat.get(key)!
}
const steel = () => skin('#a9aca6', .32, .7), brass = () => skin('#a9853f', .35, .75)
const linen = () => skin('#d5d0c0', .92), teal = () => skin('#5f8f8a', .9), enamel = () => skin('#d6d3c4', .35)
const glass = () => flat.get('glass') ?? (flat.set('glass', new T.MeshStandardMaterial({ color: '#b9cbc4', roughness: .08, transparent: true, opacity: .22, depthWrite: false })), flat.get('glass')!)

let lacquered: T.Material | undefined
// Old red-brown lacquer over wood: a grain of long streaks, darkened and rubbed pale in patches.
function lacquer() {
  if (lacquered) return lacquered
  const size = 128, data = new Uint8Array(size * size * 4)
  for (let j = 0; j < size; j++) for (let i = 0; i < size; i++) {
    const u = i / size * Math.PI * 2, v = j / size * Math.PI * 2
    const grain = .5 + .25 * Math.sin(u * 23 + 3 * Math.sin(v * 2 + Math.sin(u * 5))) + .25 * Math.sin(u * 61 + v * 3)
    const cloud = .5 + .5 * Math.sin(u * 2 + 2 * Math.sin(v * 3)) * Math.sin(v * 2 + Math.sin(u * 4))
    const rub = Math.max(0, Math.sin(u * 3 + 1) * Math.sin(v * 5 + 2 * u) - .55)
    const color = [66 + 32 * grain - 20 * cloud + 80 * rub, 32 + 18 * grain - 10 * cloud + 58 * rub, 21 + 9 * grain - 6 * cloud + 36 * rub]
    data.set([...color.map(c => Math.min(255, Math.max(0, c))), 255], (j * size + i) * 4)
  }
  const map = new T.DataTexture(data, size, size)
  map.colorSpace = T.SRGBColorSpace
  map.wrapS = map.wrapT = T.RepeatWrapping
  map.magFilter = T.LinearFilter
  map.minFilter = T.LinearMipmapLinearFilter
  map.generateMipmaps = map.needsUpdate = true
  return lacquered = new T.MeshStandardMaterial({ map, roughness: .36 })
}

function piece() {
  const g = new T.Group()
  const add = (geometry: T.BufferGeometry, finish: T.Material, at: V3) => {
    const mesh = new T.Mesh(geometry, finish)
    mesh.position.set(...at)
    mesh.castShadow = mesh.receiveShadow = true
    g.add(mesh)
    return mesh
  }
  const box = (at: V3, size: V3, finish: T.Material, round = 0) =>
    add(round ? new RoundedBoxGeometry(...size, 2, round) : new T.BoxGeometry(...size), finish, at)
  const drum = (at: V3, radius: number, height: number, finish: T.Material, top = radius, sides = 12) =>
    add(new T.CylinderGeometry(top, radius, height, sides), finish, at)
  const rod = (from: V3, to: V3, radius: number, finish: T.Material) => {
    const a = new T.Vector3(...from), along = new T.Vector3(...to).sub(a)
    const mesh = drum([0, 0, 0], radius, along.length(), finish, radius, 6)
    mesh.position.copy(a).addScaledVector(along, .5)
    mesh.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), along.normalize())
  }
  return { g, add, box, drum, rod }
}

// A lettered picture on a flat panel. Without a canvas (the building check) it stays plain paper.
function lettered(key: string, width: number, height: number, plain: string, draw: (c: CanvasRenderingContext2D) => void) {
  if (typeof document === 'undefined') return skin(plain, .85)
  if (!flat.has(key)) {
    const canvas = document.createElement('canvas')
    canvas.width = width; canvas.height = height
    const c = canvas.getContext('2d')!
    c.fillStyle = plain; c.fillRect(0, 0, width, height)
    draw(c)
    // Age spots, so no paper is clean.
    for (let i = 0; i < width * height / 500; i++) {
      c.fillStyle = 'rgba(110,80,40,' + (.04 + (i % 7) * .012) + ')'
      c.fillRect((i * 97.3) % width, (i * 57.7) % height, 1 + i % 3, 1 + i % 2)
    }
    const map = new T.CanvasTexture(canvas)
    map.colorSpace = T.SRGBColorSpace
    map.anisotropy = 4
    flat.set(key, new T.MeshStandardMaterial({ map, roughness: .85 }))
  }
  return flat.get(key)!
}
const herbs = ['當歸', '黃芪', '甘草', '白朮', '川芎', '茯苓', '熟地', '白芍', '黨參', '杜仲', '桂枝', '陳皮', '半夏', '柴胡', '牛膝', '紅花', '丹參', '防風', '薄荷', '枸杞']
const label = (name: string) => lettered('herb' + name, 64, 128, '#d8c9a0', c => {
  c.fillStyle = '#231a12'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = 'bold 46px serif'
  ;[...name].forEach((ch, i) => c.fillText(ch, 32, 36 + i * 56))
})

// Smooth pseudo-random bumps, the same on every build.
const bump = (a: number, b: number) => Math.sin(a * 12.9 + 3 * Math.sin(b * 7.1)) * .6 + Math.sin(b * 23.7 + a * 17.3) * .4

// A sheet 'wide' along the couch and 'long' across it, lying flat to 'half' from the middle and hanging over both
// sides, crumpled, with a ragged hem and ragged ends.
function drape(wide: number, long: number, half: number, top: number) {
  const nx = 44, nz = 64, geometry = new T.PlaneGeometry(1, 1, nx, nz), at = geometry.attributes.position
  for (let j = 0; j <= nz; j++) for (let i = 0; i <= nx; i++) {
    const k = j * (nx + 1) + i, s = i / nx - .5, t = j / nz - .5
    let x = s * wide, z = t * long
    if (i === 0 || i === nx) x += .024 * bump(j * .9, i) + .016 * bump(j * 2.7, i + 3)
    if (j === 0 || j === nz) z += Math.sign(t) * (.05 * bump(i * .37, j) + .02 * bump(i * 2.3, j + 5))
    const over = Math.max(0, Math.abs(z) - half)
    // Sharp ridges where the paper has been folded and sat on.
    const ridge = (v: number) => Math.pow(1 - Math.abs(Math.sin(v)), 6)
    const crease = ridge(x * 17 + z * 6 + bump(x, z)) * .008 + ridge(z * 23 - x * 9 + 2 * bump(z, x)) * .006 + ridge((x + z) * 41) * .002
    const y = top + (over ? -over * .96 : 0) + crease
    const side = Math.sign(z) * (half + Math.min(over, .02) + .006 + .012 * bump(x * 9, over * 11) * Math.min(1, over * 14))
    at.setXYZ(k, x, y, over ? side : z)
  }
  // The plane's own winding faces down once it lies flat, so the sheet is drawn from both sides.
  geometry.computeVertexNormals()
  return geometry
}

// A hand towel rolled along the couch's width, its end showing the spiral.
function towel() {
  const geometry = new T.CylinderGeometry(.068, .068, .44, 40, 24), at = geometry.attributes.position
  for (let k = 0; k < at.count; k++) {
    const x = at.getX(k), y = at.getY(k), z = at.getZ(k), r = Math.hypot(x, z), turn = Math.atan2(z, x)
    if (!r) continue
    const flap = turn > .4 && turn < 2.9 ? .004 : 0
    const grow = 1 + (.05 * bump(turn * 3, y * 40) + .03 * bump(turn * 11, y * 90) + flap / r)
    at.setXYZ(k, x * grow, y, z * grow * .92)
  }
  geometry.computeVertexNormals()
  geometry.rotateX(Math.PI / 2)
  return geometry
}
let made: Record<string, T.MeshStandardMaterial> = {}
// Thin crepe paper, faded blue-green, and terry pile: both speckled, with old stains.
function speckled(key: string, base: number[], stain: number[], spread: number, roughness: number, bumpScale: number) {
  if (made[key]) return made[key]
  const size = 128, data = new Uint8Array(size * size * 4)
  for (let j = 0; j < size; j++) for (let i = 0; i < size; i++) {
    const u = i / size * Math.PI * 2, v = j / size * Math.PI * 2
    const grain = ((Math.sin(i * 127.1 + j * 311.7) * 43758.5453) % 1 + 1) % 1
    const mark = Math.max(0, Math.sin(u * 2 + 2 * Math.sin(v * 3)) * Math.sin(v * 3 + Math.sin(u * 2)) - .55) * 1.6
    data.set([...base.map((c, n) => Math.min(255, Math.max(0, c + (grain - .5) * spread + (stain[n] - c) * mark))), 255], (j * size + i) * 4)
  }
  const map = new T.DataTexture(data, size, size)
  map.colorSpace = T.SRGBColorSpace
  map.wrapS = map.wrapT = T.RepeatWrapping
  map.magFilter = T.LinearFilter
  map.minFilter = T.LinearMipmapLinearFilter
  map.generateMipmaps = map.needsUpdate = true
  return made[key] = new T.MeshStandardMaterial({ map, bumpMap: map, bumpScale, roughness, side: T.DoubleSide })
}
const paper = () => speckled('paper', [128, 184, 182], [116, 158, 148], 6, .72, .15)
const terry = () => speckled('terry', [216, 212, 198], [170, 150, 112], 56, .98, 2.5)

function couch() {
  const { g, add, box, rod, drum } = piece()
  const wood = lacquer()
  for (const x of [-.82, .82]) for (const z of [-.3, .3]) box([x, .31, z], [.065, .62, .065], wood, .008)
  for (const z of [-.3, .3]) { box([0, .59, z], [1.71, .08, .045], wood, .006); box([0, .17, z], [1.6, .04, .03], wood, .004) }
  for (const x of [-.82, .82]) { box([x, .59, 0], [.045, .08, .56], wood, .006); box([x, .17, 0], [.03, .04, .56], wood, .004) }
  box([0, .665, 0], [1.76, .085, .69], skin('#5a3a2c', .5), .03)
  box([0, .72, 0], [1.78, .035, .71], linen(), .014)
  // The sheet hangs in loose folds down both long sides.
  for (const z of [-.36, .36]) for (let i = 0; i < 17; i++) {
    const drop = .15 + .045 * Math.sin(i * 2.1 + z * 9) + .02 * Math.sin(i * 5.3)
    const fold = box([-.848 + i * .106, .737 - drop / 2, z + .008 * Math.sin(i * 1.7)], [.112, drop, .012], linen(), .005)
    fold.rotation.y = .12 * Math.sin(i * 2.6)
  }
  box([-.66, .785, 0], [.33, .09, .48], skin('#e4dfcf', .95), .04)
  // A creased paper drape with torn edges, and a rolled white terry towel.
  add(drape(.78, 1.12, .37, .748), paper(), [.4, 0, 0])
  add(towel(), terry(), [.74, .815, 0])
  // A spittoon basin on the floor under the head end.
  drum([-.5, .06, .05], .13, .12, enamel(), .17, 20)
  drum([-.5, .123, .05], .174, .012, skin('#2f4a72', .35), .174, 20)
  for (const x of [-.82, .82]) rod([x, .17, -.3], [x, .59, .3], .008, wood)
  return g
}

// Black lacquer rubbed through to brown at the edges and where hands go.
function blackLacquer() {
  if (made.black) return made.black
  const size = 256, data = new Uint8Array(size * size * 4)
  for (let j = 0; j < size; j++) for (let i = 0; i < size; i++) {
    const u = i / size * Math.PI * 2, v = j / size * Math.PI * 2
    const grain = Math.sin(u * 41 + 3 * Math.sin(v * 2 + Math.sin(u * 5)))
    const rub = Math.max(0, Math.sin(u * 2 + 3 * Math.sin(v * 3 + Math.sin(u))) * Math.sin(v * 3 + 2 * Math.sin(u * 2 + v)) - .6) * 1.8
    const speck = ((Math.sin(i * 12.9898 + j * 78.233) * 43758.5453) % 1 + 1) % 1
    const wear = rub * (speck > .4 ? 1 : .35)
    data.set([27 + 3 * grain + 40 * wear, 21 + 2 * grain + 20 * wear, 18 + grain + 9 * wear, 255], (j * size + i) * 4)
  }
  const map = new T.DataTexture(data, size, size)
  map.colorSpace = T.SRGBColorSpace
  map.wrapS = map.wrapT = T.RepeatWrapping
  map.magFilter = T.LinearFilter
  map.minFilter = T.LinearMipmapLinearFilter
  map.generateMipmaps = map.needsUpdate = true
  return made.black = new T.MeshStandardMaterial({ map, roughness: .3 })
}
// A drawer front: a gilt line round the raised panel and a herb name down each side of the pull.
const drawerFace = (key: string, wide: number, first: string, second: string) => lettered('drawer' + key, wide, 160, '#1c1511', c => {
  c.strokeStyle = 'rgba(176,138,62,.55)'; c.lineWidth = 2; c.strokeRect(12, 12, wide - 24, 136)
  // Red-brown wood where fingers have rubbed the lacquer off the lower edge and round the pull.
  for (let i = 0; i < 260; i++) {
    const edge = i % 3 > 0, x = edge ? (i * 89.7) % wide : wide / 2 + ((i * 31.3) % 70) - 35, y = edge ? (i % 2 ? 158 - (i * 7.1) % 9 : (i * 53.9) % 160) : 80 + ((i * 17.9) % 56) - 28
    c.fillStyle = 'rgba(' + (96 + i % 40) + ',' + (50 + i % 22) + ',28,' + (.12 + (i % 5) * .07) + ')'
    c.fillRect(edge && i % 2 === 0 ? (i % 4 ? 2 : wide - 9) : x, y, 3 + i % 11, 1 + i % 4)
  }
  c.fillStyle = 'rgba(184,146,78,.88)'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = '25px serif'
  ;[...first].forEach((ch, i) => c.fillText(ch, wide - 34, 58 + i * 46))
  ;[...second].forEach((ch, i) => c.fillText(ch, 34, 58 + i * 46))
})

// Four rows of four square drawers over two wide ones, on bracketed legs, as the apothecary cabinet photograph.
function herbCabinet() {
  const { g, box, drum, add } = piece()
  const wood = blackLacquer()
  box([0, .665, -.02], [.84, 1.03, .37], wood, .006)
  box([0, 1.195, -.005], [.87, .03, .41], wood, .008)
  for (const x of [-.395, .395]) for (const z of [-.175, .15]) box([x, .075, z], [.05, .15, .05], wood, .005)
  // The apron and its little brackets in the corners of the legs.
  box([0, .158, .165], [.79, .035, .02], wood, .004)
  for (const x of [-1, 1]) {
    box([x * .345, .128, .165], [.06, .032, .016], wood, .008)
    box([x * .362, .108, .165], [.03, .03, .016], wood, .008)
  }
  const ring = (x: number, y: number) => {
    drum([x, y, .186], .027, .006, brass(), .027, 8).rotation.x = Math.PI / 2
    drum([x, y, .19], .018, .006, brass(), .022, 18).rotation.x = Math.PI / 2
    drum([x, y, .195], .008, .012, brass()).rotation.x = Math.PI / 2
    add(new T.TorusGeometry(.022, .0045, 8, 20), brass(), [x, y - .022, .199]).rotation.x = -.22
  }
  for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) {
    const x = -.297 + i * .198, y = .46 + j * .198, a = herbs[(i * 5 + j) % herbs.length], b = herbs[(i * 3 + j * 7 + 9) % herbs.length]
    box([x, y, .17], [.184, .184, .014], wood, .003)
    box([x, y, .178], [.162, .162, .004], drawerFace(a + b, 160, a, b))
    ring(x, y + .012)
  }
  for (const [n, x] of [-.198, .198].entries()) {
    box([x, .275, .17], [.382, .145, .014], wood, .003)
    box([x, .275, .178], [.36, .123, .004], drawerFace('wide' + n, 400, herbs[14 + n], herbs[16 + n]))
    drum([x, .29, .189], .022, .006, brass(), .022, 18).rotation.x = Math.PI / 2
    const bail = add(new T.TorusGeometry(.046, .0042, 6, 20, Math.PI), brass(), [x, .29, .193])
    bail.rotation.z = Math.PI
    for (const s of [-1, 1]) drum([x + s * .046, .29, .186], .009, .012, brass()).rotation.x = Math.PI / 2
  }
  // Glazed jars with cloth-tied stoppers, and one tin.
  for (const [i, x] of [-.31, -.14, .03, .2].entries()) {
    const tall = .14 + (i % 2) * .04, glaze = skin(['#3f5d4e', '#6d4426', '#c9c3ae', '#31475f'][i], .25)
    drum([x, 1.21 + tall / 2, -.02], .058, tall, glaze, .066, 16)
    drum([x, 1.21 + tall + .018, -.02], .066, .036, glaze, .032, 16)
    drum([x, 1.21 + tall + .048, -.02], .034, .026, skin('#8c2f25', .9), .034, 12)
    box([x, 1.21 + tall * .55, .046], [.05, .08, .002], label(herbs[i * 4 + 2]))
  }
  box([.35, 1.29, -.03], [.11, .16, .11], skin('#8f3a2a', .4, .3), .01)
  return g
}

// A film of dust and finger marks on old glass, thickest at the foot.
function grimed() {
  if (made.grime) return made.grime
  const size = 128, data = new Uint8Array(size * size * 4)
  for (let j = 0; j < size; j++) for (let i = 0; i < size; i++) {
    const u = i / size * Math.PI * 2, v = j / size
    const smear = Math.max(0, Math.sin(u * 3 + 4 * Math.sin(v * 9 + Math.sin(u))) * Math.sin(v * 13 + u * 2))
    data.set([150, 140, 112, Math.min(255, 14 + 46 * smear + 110 * Math.max(0, .22 - v) * 4)], (j * size + i) * 4)
  }
  const map = new T.DataTexture(data, size, size)
  map.colorSpace = T.SRGBColorSpace
  map.magFilter = T.LinearFilter
  map.needsUpdate = true
  return made.grime = new T.MeshStandardMaterial({ map, transparent: true, depthWrite: false, roughness: .5 })
}

// Tall open shelving behind sliding glass, crammed unevenly with jars, bottles, tins and paper packets.
function medcab() {
  const { g, box, drum } = piece()
  const white = skin('#a89d7c', .55), chip = skin('#5c422c', .8), back = skin('#6f7262', .85)
  const low = 1.05, high = 2.18, mid = (low + high) / 2, tall = high - low
  box([0, mid, .01], [.9, tall, .012], back)
  for (const x of [-.447, .447]) box([x, mid, .1], [.026, tall + .03, .19], white, .004)
  const shelves = [low, 1.29, 1.51, 1.74, 1.96, high]
  for (const y of shelves) box([0, y, .1], [.87, .02, .188], white, .003)
  box([0, high + .025, .105], [.95, .034, .22], white, .006)
  // Paint knocked off the corners and shelf lips.
  for (let i = 0; i < 64; i++) box([-.43 + (i * .337) % .86, shelves[i % 6], .1945], [.006 + (i % 7) * .007, .006 + (i % 4) * .004, .001], chip)
  for (let i = 0; i < 44; i++) box([(i % 2 ? .447 : -.447), low + (i * .193) % tall, .1955], [.008 + (i % 3) * .006, .01 + (i % 5) * .012, .001], chip)
  const tones = ['#4a2710', '#b9b39c', '#24452f', '#5e3612', '#8f9a92', '#3d2a14', '#bcae86', '#1d3048', '#7c241a', '#8d7647', '#2a1d14']
  let n = 0
  const roll = () => { const v = Math.sin(++n * 91.7) * 43758.5453; return v - Math.floor(v) }
  for (let row = 0; row < 5; row++) {
    const floor = shelves[row] + .011, room = shelves[row + 1] - shelves[row] - .024
    for (const [depth, z] of [[0, .06], [1, .135]]) {
      let x = -.42 + roll() * .03
      while (x < .4) {
        const pick = roll(), size = .042 + roll() * .045, h = Math.min(room, .06 + roll() * .13) * (depth ? .82 : 1)
        const tone = skin(tones[Math.floor(roll() * tones.length)], pick < .3 ? .8 : .18)
        const cx = x + size / 2
        if (pick < .3) {
          // A stack of paper packets or a tin.
          let y = floor
          for (let k = 0; k < 1 + roll() * 3 && y - floor < room - .05; k++) {
            const t = .026 + roll() * .03
            const packet = box([cx, y + t / 2, z], [size * 1.15, t, .06], tone, .003)
            packet.rotation.y = (roll() - .5) * .3
            y += t + .001
          }
        } else {
          drum([cx, floor + h * .4, z], size / 2, h * .8, tone, size / 2, 14)
          drum([cx, floor + h * .84, z], size * .42, h * .08, tone, size * .24, 14)
          drum([cx, floor + h * .94, z], size * .24, h * .12, skin(pick > .65 ? '#a3281f' : '#2c2a26', .5))
          if (depth) box([cx, floor + h * .4, z + size / 2 + .001], [size * .62, h * .34, .002], label(herbs[n % herbs.length]))
        }
        x += size + .004 + (roll() > .78 ? .035 + roll() * .06 : .006)
      }
    }
  }
  // Two sliding panes, one pushed partly across, in thin wooden runners.
  for (const [x, z] of [[-.22, .187], [.13, .193]]) {
    box([x, mid, z], [.42, tall - .03, .003], glass())
    box([x, mid, z + .0022], [.42, tall - .03, .001], grimed())
    for (const s of [-.208, .208]) box([x + s, mid, z], [.008, tall - .03, .006], white)
    drum([x + .18, mid - .1, z + .005], .012, .004, chip).rotation.x = Math.PI / 2
  }
  for (const y of [low + .016, high - .016]) box([0, y, .19], [.87, .016, .016], white, .002)
  return g
}

function needleTray() {
  const { g, box, drum, rod } = piece()
  for (const x of [-.2, .2]) for (const z of [-.15, .15]) {
    rod([x, .05, z], [x, .78, z], .011, steel())
    const wheel = drum([x, .028, z], .026, .02, skin('#222120', .6))
    wheel.rotation.z = Math.PI / 2
  }
  for (const y of [.3, .77]) {
    box([0, y, 0], [.44, .012, .34], enamel(), .004)
    for (const z of [-.17, .17]) box([0, y + .016, z], [.45, .028, .008], steel(), .002)
    for (const x of [-.22, .22]) box([x, y + .016, 0], [.008, .028, .34], steel(), .002)
  }
  box([-.07, .785, .02], [.24, .012, .2], steel(), .004)
  for (let i = 0; i < 14; i++) {
    const x = -.16 + i * .013
    rod([x, .795, -.05], [x + .004, .795, .06], .0012, steel())
    rod([x, .795, .06], [x + .006, .795, .095], .0028, brass())
  }
  drum([.13, .825, -.07], .045, .095, glass(), .045, 16)
  drum([.13, .805, -.07], .038, .05, linen())
  drum([.13, .878, -.07], .048, .012, steel(), .048, 16)
  drum([.14, .835, .09], .028, .115, skin('#5b3316', .15))
  drum([.14, .903, .09], .012, .024, skin('#d8d4c6', .5))
  drum([-.1, .345, 0], .1, .07, enamel(), .12, 20)
  box([.1, .33, 0], [.14, .05, .2], linen(), .02)
  return g
}

function desk() {
  const { g, box, drum, rod } = piece()
  const wood = lacquer()
  box([0, .755, 0], [1.05, .04, .56], wood, .008)
  box([0, .779, 0], [.98, .006, .5], glass())
  for (const x of [-.49, .49]) for (const z of [-.245, .245]) box([x, .368, z], [.05, .735, .05], wood, .006)
  box([.32, .53, 0], [.3, .4, .5], wood, .006)
  box([0, .5, -.245], [.96, .42, .016], wood)
  for (let i = 0; i < 3; i++) {
    const y = .665 - i * .128
    box([.32, y, .256], [.27, .116, .012], wood, .003)
    box([.32, y, .268], [.08, .014, .014], brass(), .004)
  }
  // Pulse cushion, the case book, brush pot, abacus, thermos and tea mug.
  box([-.04, .808, .1], [.17, .05, .09], skin('#8c2f28', .9), .022)
  const book = box([-.3, .79, .07], [.22, .016, .16], skin('#e2d8bb', .9), .003)
  book.rotation.y = .14
  box([-.3, .7995, .07], [.004, .002, .155], skin('#6d5a3a', .9)).rotation.y = .14
  for (let i = 0; i < 9; i++) box([-.375 + i * .019, .7992, .06], [.002, .001, .12 - (i % 3) * .02], skin('#2a241c', .9)).rotation.y = .14
  drum([-.4, .83, -.15], .032, .1, skin('#31475f', .25))
  for (let i = 0; i < 4; i++) rod([-.4, .85, -.15], [-.43 + i * .02, .99 + (i % 2) * .02, -.17 + i * .012], .004, skin('#8a6a3c', .6))
  box([.12, .795, -.13], [.3, .022, .13], skin('#2e1a10', .4), .003)
  for (let i = 0; i < 11; i++) for (let k = 0; k < 4; k++) drum([-.006 + i * .026, .809, -.175 + k * .03], .008, .008, skin('#120c09', .3))
  drum([.42, .91, -.13], .058, .25, skin('#9a3326', .3, .2), .058, 20)
  drum([.42, 1.052, -.13], .045, .035, steel(), .03)
  drum([.3, .835, .12], .038, .095, enamel(), .042, 16)
  drum([.3, .884, .12], .044, .006, skin('#2f4a72', .35), .044, 16)
  return g
}

// The acupoint wall chart, after the photographed one: a back view, half skeleton and half channels, with ear,
// head, hand and foot insets, on browned paper in a thin metal frame.
function chart() {
  const { g, box } = piece()
  const sheetFace = lettered('chart', 640, 1000, '#d9caa2', c => {
    c.fillStyle = '#241a12'; c.font = 'bold 50px serif'; c.textAlign = 'center'; c.textBaseline = 'middle'
    ;[...'针灸穴位挂图'].forEach((ch, i) => c.fillText(ch, 140 + i * 72, 62))
    c.lineJoin = c.lineCap = 'round'
    const path = (p: number[][], color = '#3a2618', width = 4) => {
      c.strokeStyle = color; c.lineWidth = width; c.beginPath()
      p.forEach(([x, y], i) => i ? c.lineTo(x, y) : c.moveTo(x, y)); c.stroke()
    }
    const oval = (x: number, y: number, a: number, b: number, color = '#3a2618', turn = 0) => {
      c.strokeStyle = color; c.lineWidth = 3.5; c.beginPath(); c.ellipse(x, y, a, b, turn, 0, 7); c.stroke()
    }
    const dot = (x: number, y: number, color: string) => { c.fillStyle = color; c.beginPath(); c.arc(x, y, 5, 0, 7); c.fill() }
    const mid = 320
    // The outline of the body seen from behind.
    oval(mid, 160, 34, 44)
    for (const s of [-1, 1]) {
      const at = (p: number[][]) => p.map(([d, y]) => [mid + s * d, y])
      path(at([[14, 200], [20, 224], [76, 240], [98, 300], [112, 420], [132, 520], [142, 566], [130, 584], [118, 548], [112, 570], [104, 530], [86, 430], [64, 320], [58, 290], [48, 390], [58, 490], [60, 560], [52, 690], [44, 800], [44, 872], [62, 896], [22, 898], [22, 860], [18, 760], [14, 660], [4, 550], [0, 540]]))
    }
    // Muscle fibres down the right half.
    for (let y = 212; y < 880; y += 7) {
      const half = y < 300 ? 66 : y < 510 ? 46 : 40, from = y < 510 ? 8 : 18
      path([[mid + from, y + 6], [mid + from + (half - from) * .5, y], [mid + half, y - 4 + (y % 3) * 3]], 'rgba(160,74,48,.55)', 1.5)
    }
    // Skeleton down the left side.
    const bone = '#54402c'
    oval(mid - 8, 156, 24, 32, bone)
    for (let y = 196; y < 500; y += 14) oval(mid, y, 8, 5, bone)
    path([[mid, 232], [mid - 66, 248]], bone, 7)
    path([[mid - 18, 250], [mid - 54, 262], [mid - 34, 322], [mid - 18, 250]], bone)
    for (let i = 0; i < 9; i++) { c.beginPath(); c.strokeStyle = bone; c.lineWidth = 4; c.moveTo(mid - 8, 258 + i * 17); c.quadraticCurveTo(mid - 70 + i, 256 + i * 18, mid - 48 + i * 3, 290 + i * 18); c.stroke() }
    path([[mid, 492], [mid - 52, 486], [mid - 60, 522], [mid - 34, 548], [mid - 6, 526]], bone, 5)
    for (const [a, b] of [[[-74, 250], [-92, 390]], [[-92, 398], [-118, 520]], [[-84, 398], [-108, 522]], [[-42, 540], [-34, 700]], [[-36, 712], [-32, 862]], [[-46, 716], [-42, 856]]])
      path([[mid + a[0], a[1]], [mid + b[0], b[1]]], bone, 7)
    for (let k = 0; k < 4; k++) { path([[mid - 122 + k * 4, 530], [mid - 136 + k * 7, 574]], bone); path([[mid - 36 + k * 4, 866], [mid - 52 + k * 9, 894]], bone) }
    // Channels and points down the right side, in two inks, with lettered names led out to the margin.
    for (const [i, color] of ['#b4361f', '#c07a1c', '#2a5c8a'].entries()) {
      const line = [[mid + 8 + i * 12, 196], [mid + 14 + i * 18, 262], [mid + 10 + i * 14, 400], [mid + 16 + i * 12, 512], [mid + 24 + i * 9, 690], [mid + 28 + i * 6, 868]]
      if (i === 2) line.splice(2, 4, [mid + 78, 290], [mid + 96, 410], [mid + 124, 540])
      path(line, color, 3.5)
      for (let k = 0; k < line.length - 1; k++) for (let t = 0; t < 1; t += .2) {
        const x = line[k][0] + (line[k + 1][0] - line[k][0]) * t, y = line[k][1] + (line[k + 1][1] - line[k][1]) * t
        dot(x, y, color)
      }
    }
    c.fillStyle = '#2b2118'; c.font = 'bold 19px serif'
    const names = ['百會', '風池', '肩井', '大椎', '風門', '肺俞', '心俞', '膈俞', '肝俞', '脾俞', '胃俞', '腎俞', '命門', '環跳', '承扶', '委中', '承山', '崑崙']
    names.forEach((n, i) => {
      const left = i % 2, x = left ? 128 : 512, y = 150 + i * 29 + (i > 12 ? 90 : 0)
      c.fillText(n, x, y)
      path([[x + (left ? 18 : -18), y], [mid + (left ? -10 : 14), y + 26]], 'rgba(70,50,30,.6)', 2)
    })
    // Ear and side of the head at the top corners.
    oval(560, 190, 30, 50); oval(564, 186, 16, 32); oval(556, 218, 9, 12)
    for (let k = 0; k < 14; k++) dot(560 + 20 * Math.cos(k * 2.4) * (k % 3) / 2, 190 + k * 5 - 34, '#b4361f')
    oval(76, 180, 36, 42); path([[44, 190], [34, 206], [48, 212], [46, 236], [70, 238], [74, 254]])
    for (let k = 0; k < 12; k++) dot(56 + (k * 23) % 44, 152 + (k * 17) % 56, '#2a5c8a')
    // Hands and feet below.
    for (const [x, y] of [[84, 760], [556, 760]]) {
      oval(x, y + 30, 26, 32)
      for (let k = 0; k < 4; k++) path([[x - 18 + k * 12, y + 4], [x - 24 + k * 16, y - 42 + Math.abs(k - 1.5) * 9]], '#4a3624', 8)
      path([[x + 22, y + 30], [x + 46, y + 6]], '#4a3624', 8)
      for (let k = 0; k < 10; k++) dot(x - 20 + (k * 17) % 42, y + 8 + (k * 11) % 46, '#b4361f')
      oval(x, y + 140, 24, 58, '#4a3624', x < mid ? .2 : -.2)
      for (let k = 0; k < 5; k++) oval(x - 20 + k * 10, y + 76 + Math.abs(k - 1) * 4, 5, 7)
      for (let k = 0; k < 8; k++) dot(x - 14 + (k * 13) % 30, y + 108 + k * 11, '#2a5c8a')
    }
    c.fillStyle = '#2b2118'; c.font = 'bold 22px serif'
    for (let k = 0; k < 230; k++) dot(mid + ((k * 37) % 96) - 48 + (k % 2), 200 + (k * 53) % 660, k % 3 ? '#8a2a1c' : '#2a5c8a')
    c.fillStyle = '#2b2118'
    c.fillText('耳穴圖', 560, 262); c.fillText('頭部穴', 76, 280); c.fillText('手部穴位', 84, 830); c.fillText('足部穴位', 556, 978); c.fillText('背面', 320, 938)
    // Damp has crept up from the foot of the frame.
    const tide = c.createLinearGradient(0, 1000, 0, 700)
    tide.addColorStop(0, 'rgba(96,64,28,.55)'); tide.addColorStop(.45, 'rgba(120,86,40,.18)'); tide.addColorStop(1, 'rgba(120,86,40,0)')
    c.fillStyle = tide; c.fillRect(0, 700, 640, 300)
    for (let i = 0; i < 46; i++) {
      c.fillStyle = 'rgba(100,66,30,' + (.05 + (i % 5) * .025) + ')'
      c.beginPath(); c.arc((i * 241.7) % 640, (i * 397.3) % 1000, 3 + (i * 7) % 19, 0, 7); c.fill()
    }
  })
  const rail = skin('#8a8674', .42, .65)
  const pane = flat.get('pane') ?? (flat.set('pane', new T.MeshStandardMaterial({ color: '#c9c4a8', roughness: .06, transparent: true, opacity: .08, depthWrite: false })), flat.get('pane')!)
  box([0, 1.55, .019], [.53, .825, .001], pane)
  const face = box([0, 1.55, .0135], [.524, .819, .003], sheetFace)
  face.castShadow = false
  box([0, 1.55, .006], [.536, .83, .008], skin('#8d7f62', .9))
  for (const x of [-.27, .27]) box([x, 1.55, .016], [.014, .848, .016], rail, .002)
  for (const y of [1.133, 1.967]) box([0, y, .016], [.546, .014, .016], rail, .002)
  for (const s of [-1, 1]) box([s * .11, 2.04, .006], [.003, .27, .003], skin('#332e26', .8)).rotation.z = s * .9
  return g
}

export const clinicProps: Record<string, () => T.Object3D> = {
  clinicCouch: couch, herbCabinet, clinicMedcab: medcab, needleCart: needleTray, clinicDesk: desk, meridianChart: chart,
}

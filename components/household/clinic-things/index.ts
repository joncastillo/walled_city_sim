// The clinic's own furniture. Evidence: the herb drawer cabinet, couch drape and wall chart of the private
// reference batch (modern or undated photos), and the white fittings of the dentist's surgery (U10). Each piece
// has its back to -Z and stands on y 0, like the shared furniture.
import * as T from 'three'
import { b1Part } from '../../architecture/b1-parts'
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

// The apothecary cabinet is modelled in Blender (tools-project/blender/b1/herb-cabinet.py). Here are its jars, and a
// plain block where the mesh is not loaded, as in the walking check.
function herbCabinet() {
  const { g, box, drum } = piece()
  if (!b1Part(g, 'herb-cabinet')) box([0, .607, -.012], [.85, 1.214, .39], skin('#1c1411', .34))
  // Glazed jars with cloth-tied stoppers, and one tin.
  for (const [i, x] of [-.31, -.14, .03, .2].entries()) {
    const tall = .14 + (i % 2) * .04, glaze = skin(['#3f5d4e', '#6d4426', '#c9c3ae', '#31475f'][i], .25)
    drum([x, 1.214 + tall / 2, -.02], .058, tall, glaze, .066, 16)
    drum([x, 1.214 + tall + .018, -.02], .066, .036, glaze, .032, 16)
    drum([x, 1.214 + tall + .048, -.02], .034, .026, skin('#8c2f25', .9), .034, 12)
    box([x, 1.214 + tall * .55, .046], [.05, .08, .002], label(herbs[i * 4 + 2]))
  }
  box([.35, 1.294, -.03], [.11, .16, .11], skin('#8f3a2a', .4, .3), .01)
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
// The framed chart is modelled in Blender (tools-project/blender/b1/bodychart.py); a plain board stands in without it.
function chart() {
  const { g, box } = piece()
  if (!b1Part(g, 'bodychart')) box([0, 1.55, .01], [.474, .898, .02], skin('#d9caa2', .5))
  return g
}

export const clinicProps: Record<string, () => T.Object3D> = {
  clinicCouch: couch, herbCabinet, clinicMedcab: medcab, needleCart: needleTray, clinicDesk: desk, meridianChart: chart,
}

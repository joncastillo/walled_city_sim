import * as T from 'three'
import { person } from '../../../components/characters/people'
import { canvasMap } from '../../../materials/canvas-map'
import { weather } from './road-grime'
import { road } from './road-plan'
import { kit, tone } from './road-kit'

// More things copied from the two 1980s photographs of Tung Tau Tsuen Road (scene database P03 and P06).
// P03, at the east junction: the corner store with a red Coca-Cola board, a white canopy and a blue striped sheet
// hung down one side; a red and white notice on the estate railing; a yellow and black striped board by the estate
// signal. P06: white name boards hung out over the pavement, an orange flag on a long leaning pole, and cartons,
// bags and a bucket at the kerb. Sizes are judged by eye against people in the photographs. The characters on the
// boards are too small to read in the photographs: the ones here are guesses and are marked so.
type Block = { x: number, z: number, hw: number, hd: number }
const FONT = '"SignBrushEstate", "DFKai-SB", "KaiTi", serif'

function painted(w: number, h: number, seed: number, draw: (c: CanvasRenderingContext2D) => void, rough = .7) {
  return new T.MeshStandardMaterial({ roughness: rough, map: canvasMap(w, h, c => { draw(c); weather(c, w, h, seed, .5) }) })
}

// A sheet that hangs or slopes: a plane with folds pressed into it, so it never reads as a flat card.
function cloth(m: T.Material, w: number, h: number, folds: number, deep: number) {
  const geo = new T.PlaneGeometry(w, h, 24, 8), at = geo.getAttribute('position')
  for (let i = 0; i < at.count; i++) {
    const u = at.getX(i) / w + .5, v = .5 - at.getY(i) / h
    at.setZ(i, Math.sin(u * folds * Math.PI * 2) * deep * (.35 + v * .65) + Math.sin(u * 5 + v * 3) * deep * .4)
  }
  geo.computeVertexNormals()
  return new T.Mesh(geo, m)
}

// The corner store of P03, built facing +z with its wall at z 0. The right panel's shop name is a guess.
export function cornerStore(w: number) {
  const g = new T.Group(), k = kit(g), iron = tone('#3b3d3a', .6), wood = tone('#7c6242', .9, 2), red = '#b9231c'
  // The long red board: the drink's white script on the left three fifths, the shop's name on the rest.
  const split = .6, boardY = 2.86, boardH = .62
  const script = painted(1024, 256, 41, c => {
    c.fillStyle = red; c.fillRect(0, 0, 1024, 256)
    c.strokeStyle = '#f3efe4'; c.lineWidth = 7; c.strokeRect(14, 14, 996, 228)
    c.fillStyle = '#f6f2e8'; c.textAlign = 'center'; c.textBaseline = 'middle'
    c.font = 'italic 700 150px "Brush Script MT", "Segoe Script", "Snell Roundhand", "Apple Chancery", cursive'
    c.save(); c.translate(512, 124); c.transform(1, 0, -.12, 1, 0, 0); c.fillText('Coca-Cola', 0, 0)
    // The ribbon that runs back under the name from the first letter.
    c.lineWidth = 9; c.lineCap = 'round'; c.beginPath(); c.moveTo(-330, 62); c.bezierCurveTo(-180, 96, 60, 40, 250, 70); c.stroke(); c.restore()
  })
  const name = painted(512, 256, 43, c => {
    c.fillStyle = red; c.fillRect(0, 0, 512, 256)
    c.strokeStyle = '#f3efe4'; c.lineWidth = 7; c.strokeRect(14, 14, 484, 228)
    c.fillStyle = '#f6f2e8'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = '700 104px ' + FONT
    ;[...'\u{83ef}\u{5bcc}\u{58eb}\u{591a}'].forEach((sign, i) => c.fillText(sign, 76 + i * 120, 130))
  })
  const left = -w / 2 + w * split / 2, right = w / 2 - w * (1 - split) / 2
  k.box(script, left, boardY, 1.02, w * split - .02, boardH, .03).name = 'board-drink'
  k.box(name, right, boardY, 1.02, w * (1 - split) - .02, boardH, .03).name = 'board-name'
  k.box(wood, 0, boardY, 1.0, w + .06, boardH + .06, .014)
  // The frame the board and canopy hang on: two posts at the pavement edge of the goods and rails back to the wall.
  for (const s of [-1, 1]) {
    k.box(iron, s * (w / 2 - .04), 1.6, 1.0, .05, 3.2, .05)
    k.box(iron, s * (w / 2 - .04), 3.15, .5, .04, .04, 1.0)
    k.box(iron, s * (w / 2 - .04), 2.5, .5, .04, .04, 1.0)
  }
  k.box(iron, 0, 2.5, 1.0, w, .04, .04)
  // A dirty white canopy under the board, sloping out over the pavement well above head height.
  const white = painted(256, 128, 45, c => {
    c.fillStyle = '#d9d6c9'; c.fillRect(0, 0, 256, 128)
    for (let i = 0; i < 30; i++) { c.fillStyle = 'rgba(80,72,58,' + (.08 + i % 4 * .04) + ')'; c.fillRect((i * 37) % 250, 0, 2 + i % 6, 128) }
  }, .95)
  white.side = T.DoubleSide
  const canopy = cloth(white, w + .3, 1.0, 3, .035)
  canopy.position.set(0, 2.34, 1.42); canopy.rotation.x = -Math.PI / 2 + .36; canopy.name = 'canopy'
  g.add(canopy)
  for (const s of [-1, 1]) { const stay = k.box(iron, s * (w / 2 + .1), 2.34, 1.42, .02, .02, 1.0); stay.rotation.x = .36 }
  // The blue and white striped sheet let down along the west side against sun and rain, tied at its foot.
  const striped = painted(256, 256, 47, c => {
    for (let i = 0; i < 16; i++) { c.fillStyle = i % 2 ? '#d5d8d6' : '#4f6f9a'; c.fillRect(i * 16, 0, 16, 256) }
    for (let y = 0; y < 256; y += 3) { c.fillStyle = 'rgba(20,24,30,.07)'; c.fillRect(0, y, 256, 1) }
  }, .9)
  striped.side = T.DoubleSide
  const sheet = cloth(striped, 1.5, 2.05, 2.5, .07)
  sheet.position.set(-w / 2 - .07, 1.4, .78); sheet.rotation.y = Math.PI / 2; sheet.rotation.z = .05; sheet.name = 'striped-sheet'
  g.add(sheet)
  for (const z of [.1, 1.45]) k.add(new T.CylinderGeometry(.004, .004, .5, 5), tone('#b9b29a', .9), -w / 2 - .07, .2, z)
  // Goods. Soft drink crates stacked at the east end, a chest cooler, a counter of jars, and a shelf of tins behind.
  const crateRed = tone('#a8281f', .6, 2), crateYellow = tone('#c9a02c', .6, 2), glassy = new T.MeshStandardMaterial({ color: '#31402c', roughness: .2, metalness: .1 })
  const caps: [number, number, number][] = []
  for (let i = 0; i < 5; i++) {
    const x = w / 2 - .42 - (i > 2 ? .62 : 0), y = (i > 2 ? i - 3 : i) * .3, m = i % 2 ? crateYellow : crateRed
    k.box(m, x, y + .02, .55, .5, .03, .36)
    for (const s of [-1, 1]) { k.box(m, x, y + .2, .55 + s * .17, .5, .09, .02); k.box(m, x, y + .09, .55 + s * .17, .5, .06, .02); k.box(m, x + s * .24, y + .15, .55, .02, .26, .36) }
    if (i === 2 || i === 4) for (let a = 0; a < 4; a++) for (let b = 0; b < 3; b++) caps.push([x - .18 + a * .12, y + .17, .45 + b * .1])
  }
  k.many(new T.CylinderGeometry(.012, .03, .24, 8), glassy, caps)
  // The chest cooler: red enamel with the drink's name again on its front, a sliding lid of two steel leaves.
  const chest = painted(256, 128, 49, c => {
    c.fillStyle = red; c.fillRect(0, 0, 256, 128)
    c.fillStyle = '#f6f2e8'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = 'italic 700 58px "Brush Script MT", "Segoe Script", cursive'; c.fillText('Coca-Cola', 128, 60)
    c.fillStyle = 'rgba(60,20,14,.4)'; c.fillRect(0, 108, 256, 20)
  }, .4)
  k.box(chest, -.25, .43, .62, 1.0, .78, .56).name = 'cooler'
  k.box(tone('#a9aca6', .3), -.25, .835, .62, 1.02, .03, .58)
  k.box(tone('#2b2c2a', .6), -.25, .02, .62, .94, .04, .5)
  // A counter of sweet jars west of it, and the shelves of tins and packets on the wall behind.
  k.box(wood, -w / 2 + .6, .74, .5, .9, .04, .62)
  for (const x of [-w / 2 + .2, -w / 2 + 1.0]) for (const z of [.24, .76]) k.box(wood, x, .37, z, .04, .74, .04)
  const jar = new T.MeshStandardMaterial({ color: '#c9d2c4', roughness: .15, transparent: true, opacity: .55 }), lid = tone('#a8281f', .4)
  for (let i = 0; i < 4; i++) {
    const x = -w / 2 + .3 + i * .2
    k.tube(jar, x, .88, .55, .075, .075, .22)
    k.tube(tone(['#c98a3a', '#e8dcc0', '#8a4a2a', '#d9b24a'][i], .8), x, .84, .55, .068, .068, .13)
    k.tube(lid, x, 1.0, .55, .06, .06, .03)
  }
  const packets = painted(256, 128, 51, c => {
    c.fillStyle = '#4a3f33'; c.fillRect(0, 0, 256, 128)
    for (let row = 0; row < 3; row++) for (let i = 0; i < 14; i++) {
      c.fillStyle = ['#b9231c', '#e6dfc8', '#c9a02c', '#2f5d7a', '#4f7a43', '#d98a2b'][(i * 5 + row * 3) % 6]; c.fillRect(4 + i * 18, 6 + row * 42, 15, 30)
      c.fillStyle = 'rgba(255,255,255,.5)'; c.fillRect(6 + i * 18, 14 + row * 42, 11, 5)
    }
  })
  k.box(packets, -.2, 1.75, .09, w - 1.0, 1.1, .16).name = 'shelves'
  for (let row = 0; row < 4; row++) k.box(wood, -.2, 1.2 + row * .367, .13, w - .96, .025, .24)
  // Thin red carrier bags and yellow price cards hang from the front rail, as in the photograph.
  const bag = new T.MeshStandardMaterial({ color: '#c2352c', roughness: .4, side: T.DoubleSide }), card = painted(64, 96, 53, c => {
    c.fillStyle = '#e0b62e'; c.fillRect(0, 0, 64, 96); c.fillStyle = '#2a2118'; c.font = '700 30px ' + FONT; c.textAlign = 'center'
    c.fillText('\u{6c7d}', 32, 36); c.fillText('\u{6c34}', 32, 76)
  })
  for (let i = 0; i < 5; i++) {
    const x = -w / 2 + .5 + i * .52, string = k.add(new T.CylinderGeometry(.003, .003, .3, 4), iron, x, 2.33, 1.0)
    string.name = 'string-' + i
    if (i % 2) { const c = k.box(card, x, 2.03, 1.0, .2, .3, .006); c.rotation.y = (i - 2) * .12 }
    else { const b = k.add(new T.SphereGeometry(.13, 12, 8).scale(1, 1.5, .5), bag, x, 2.0, 1.0); b.rotation.y = i * .7 }
  }
  // The keeper, on a stool between cooler and crates.
  const keeper = person('keeper', { top: '#d7d3c6', bottom: '#3a3a40', vest: 'trousers', face: 'north-corner-store-keeper' })
  keeper.model.position.set(.72, .09, .34); keeper.model.rotation.y = Math.PI - .3
  keeper.bones.elbowR.rotation.x = .3; keeper.bones.elbowL.rotation.x = .18
  g.add(keeper.model)
  return { g, keeper }
}

// A white board with brushed characters, hung out over the pavement from the wall on an iron frame (P06). Text is a
// guess at boards too small to read.
export function hungBoard(lines: string[], ink: string, wide: number, high: number, seed: number) {
  const g = new T.Group(), k = kit(g), iron = tone('#3b3d3a', .6)
  const face = painted(512, Math.round(512 * high / wide), seed, c => {
    const h = Math.round(512 * high / wide)
    c.fillStyle = '#e4e0d2'; c.fillRect(0, 0, 512, h)
    c.strokeStyle = '#5a564c'; c.lineWidth = 5; c.strokeRect(4, 4, 504, h - 8)
    c.fillStyle = ink; c.textAlign = 'center'; c.textBaseline = 'middle'
    lines.forEach((text, i) => {
      const row = h / lines.length, size = Math.min(row * .78, 470 / [...text].length)
      c.font = '700 ' + size + 'px ' + FONT
      ;[...text].forEach((sign, n, all) => c.fillText(sign, 256 + (n - (all.length - 1) / 2) * (470 / all.length), row * (i + .5) + 3))
    })
    // Rain streaks down from the top frame.
    for (let i = 0; i < 14; i++) { c.fillStyle = 'rgba(70,62,50,' + (.06 + i % 4 * .03) + ')'; c.fillRect((i * 41 + seed * 7) % 506, 0, 3, 20 + (i * 53) % (h - 20)) }
  })
  // The board faces both ways along the road; its frame runs back to the wall at z 0.
  k.box(face, 0, 0, -wide / 2 - .15, .035, high, wide).name = 'face'
  k.box(iron, 0, high / 2 + .02, -wide / 2 - .08, .045, .03, wide + .16)
  k.box(iron, 0, -high / 2 - .02, -wide / 2 - .08, .045, .03, wide + .16)
  k.box(iron, 0, 0, -wide - .16, .045, high + .07, .03)
  const stay = k.box(iron, 0, high / 2 + .3, -wide / 2 - .1, .02, .02, Math.hypot(wide, .56)); stay.rotation.x = -Math.atan2(.56, wide)
  k.box(iron, 0, 0, -.01, .12, high + .2, .02)
  return g
}

// The orange flag of P06: a long bamboo pole leaning out from the shop front, a faded orange pennant at its head.
export function flagPole() {
  const g = new T.Group(), k = kit(g), lean = .62, length = 3.3
  const pole = k.add(new T.CylinderGeometry(.014, .022, length, 8), tone('#b89a5a', .7, 2), 0, 0, 0)
  pole.position.set(0, Math.cos(lean) * length / 2, -Math.sin(lean) * length / 2); pole.rotation.x = -lean
  for (let i = 1; i < 7; i++) { const node = k.add(new T.TorusGeometry(.02 - i * .0008, .004, 4, 8), tone('#8f7440', .7), 0, Math.cos(lean) * length * i / 7, -Math.sin(lean) * length * i / 7); node.rotation.x = Math.PI / 2 - lean }
  const orange = painted(128, 64, 57, c => {
    c.fillStyle = '#d9782a'; c.fillRect(0, 0, 128, 64)
    for (let i = 0; i < 20; i++) { c.fillStyle = i % 2 ? 'rgba(255,220,170,.18)' : 'rgba(90,40,10,.16)'; c.fillRect((i * 29) % 124, 0, 3, 64) }
  }, .9)
  orange.side = T.DoubleSide
  // A pennant: a triangle with a ripple, its hoist bound to the pole head.
  const geo = new T.BufferGeometry(), pts: number[] = [], uv: number[] = []
  for (let i = 0; i < 8; i++) for (const [a, b] of [[0, 0], [1, 0], [1, 1], [0, 0], [1, 1], [0, 1]]) {
    const u = (i + a) / 8, half = .17 * (1 - u), y = b ? half : -half
    pts.push(Math.sin(u * 9) * .03 * u, y - u * u * .1, -u * .5); uv.push(u, b)
  }
  geo.setAttribute('position', new T.Float32BufferAttribute(pts, 3)); geo.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); geo.computeVertexNormals()
  const flag = new T.Mesh(geo, orange)
  flag.position.set(0, Math.cos(lean) * (length - .2), -Math.sin(lean) * (length - .2)); flag.name = 'pennant'
  g.add(flag)
  // Lashed to a wall staple at its foot.
  k.box(tone('#3b3d3a', .6), 0, .5, .03, .08, .03, .05)
  return g
}

// Cartons, a tied yellow bundle, a red bag and an enamel bucket left at the kerb (P06, in front of the squatting man).
export function kerbGoods() {
  const g = new T.Group(), k = kit(g)
  const board = painted(128, 128, 59, c => {
    c.fillStyle = '#b08a56'; c.fillRect(0, 0, 128, 128)
    for (let y = 0; y < 128; y += 4) { c.fillStyle = 'rgba(70,50,24,.1)'; c.fillRect(0, y, 128, 1) }
    c.fillStyle = 'rgba(214,196,150,.8)'; c.fillRect(0, 58, 128, 12)
    c.fillStyle = '#7a2a20'; c.font = '700 22px ' + FONT; c.textAlign = 'center'; c.fillText('\u{9bae}\u{679c}', 64, 36)
  }, .9)
  for (const [x, y, z, w, h, d, turn] of [[0, .16, 0, .5, .32, .38, .1], [.5, .14, .06, .44, .28, .36, -.2], [.06, .45, .02, .42, .26, .34, -.12]]) {
    const box = k.box(board, x, y, z, w, h, d); box.rotation.y = turn
    // Flaps left open on the top one.
    if (y > .4) for (const s of [-1, 1]) { const flap = k.box(board, x + s * (w / 2 + .07), y + h / 2 + .04, z, .16, .008, d); flap.rotation.z = s * .7; flap.rotation.y = turn }
  }
  const yellow = new T.MeshStandardMaterial({ color: '#d3b13a', roughness: .6 }), bundle = k.add(new T.SphereGeometry(.2, 14, 10).scale(1.15, .62, .9), yellow, -.55, .125, .08)
  bundle.name = 'bundle'
  k.add(new T.TorusGeometry(.2, .008, 4, 16), tone('#7a6a4a', .9), -.55, .125, .08).rotation.y = Math.PI / 2
  k.add(new T.SphereGeometry(.15, 12, 8).scale(1, 1.2, .7), new T.MeshStandardMaterial({ color: '#b8322b', roughness: .4 }), -.95, .18, -.02).name = 'bag'
  k.tube(new T.MeshStandardMaterial({ color: '#d8d6c8', roughness: .35, side: T.DoubleSide }), 1.0, .15, -.05, .15, .11, .3, true).name = 'bucket'
  k.tube(tone('#8f8f86', .5), 1.0, .012, -.05, .11, .11, .02)
  return g
}

// On the estate railing in P03: a white board with red lettering, about a metre wide. Its words cannot be read.
export function railNotice() {
  const g = new T.Group(), k = kit(g)
  k.box(painted(256, 160, 61, c => {
    c.fillStyle = '#e6e1d6'; c.fillRect(0, 0, 256, 160)
    c.strokeStyle = '#a8322a'; c.lineWidth = 6; c.strokeRect(6, 6, 244, 148)
    c.fillStyle = '#a8322a'; c.textAlign = 'center'; c.font = '700 44px ' + FONT
    c.fillText('\u{8acb}\u{52ff}', 128, 62); c.fillText('\u{6a6b}\u{904e}', 128, 124)
  }), 0, .62, 0, 1.0, .62, .02).name = 'face'
  for (const s of [-1, 1]) k.box(tone('#8c918f', .5), s * .42, .62, .018, .03, .66, .012)
  return g
}

// Beside the estate signal in P03: a tall narrow board of yellow and black slanted stripes on its own short post.
export function stripedBoard() {
  const g = new T.Group(), k = kit(g)
  k.tube(tone('#3a3c3a', .5), 0, .9, 0, .03, .03, 1.8)
  k.box(painted(64, 256, 63, c => {
    c.fillStyle = '#e0b62e'; c.fillRect(0, 0, 64, 256)
    c.fillStyle = '#1d1c1a'
    for (let i = -2; i < 9; i++) { c.beginPath(); c.moveTo(0, i * 40 + 44); c.lineTo(64, i * 40); c.lineTo(64, i * 40 + 20); c.lineTo(0, i * 40 + 64); c.fill() }
  }, .5), 0, 1.75, .04, .22, .95, .02).name = 'face'
  return g
}

type Bay = { x: number, z: number, w: number, yaw: number, nx: number, nz: number }

export function roadJunctionFittings(root: T.Group, blockers: Block[], low: boolean, roadBays: Bay[]) {
  const group = new T.Group(), left: string[] = (globalThis as { roadJunctionLeftOut?: string[] }).roadJunctionLeftOut = []
  group.name = 'road-junction-fittings'
  const hits = (x: number, z: number, hw: number, hd: number) => blockers.filter(b => Math.abs(b.x - x) < b.hw + hw + .05 && Math.abs(b.z - z) < b.hd + hd + .05)
  const stand = (model: T.Object3D, name: string, x: number, z: number, hw: number, hd: number, yaw = 0, y = 0) => {
    for (let step = 0; step < 10; step++) {
      const px = x + step * .6
      if (Math.abs(px) < 3.2 || hits(px, z, hw, hd).length) continue
      blockers.push({ x: px, z, hw, hd })
      model.position.set(px, y || (z > road.kerb && z < 0 || z < road.farKerb ? .09 : 0), z)
      model.rotation.y = yaw
      model.name = name
      group.add(model)
      return true
    }
    left.push(name + ' near x ' + x)
    return false
  }
  // The corner store takes the gated bay nearest the junction signals, as it stands by them in P03.
  const bay = roadBays.find(b => Math.abs(b.x - 35.4) < 1 && Math.abs(b.z) < 3 && b.nz < -.9)
  if (bay) {
    const space = { x: bay.x, z: bay.z + bay.nz * .8, hw: bay.w / 2 + .1, hd: .8 }, inWay = hits(space.x, space.z, space.hw, space.hd)
    if (inWay.length) left.push('road-corner-store: ' + inWay.map(b => [b.x, b.z, b.hw, b.hd].map(n => +n.toFixed(1)).join(' ')).join(' | '))
    else {
      const { g, keeper } = cornerStore(bay.w)
      g.position.set(bay.x, 0, bay.z); g.rotation.y = bay.yaw; g.name = 'road-corner-store'
      group.add(g)
      g.updateMatrixWorld(true)
      keeper.update(0, .5)
      blockers.push(space)
    }
  } else left.push('road-corner-store: no bay')
  // The lot fronts stand at about z 1.3: boards hang from them over the pavement, their feet above head height.
  const wall = 1.3
  const boards: [string, string[], string, number, number, number, number][] = [
    ['road-board-bonesetter', ['\u{4e2d}\u{91ab}\u{8dcc}\u{6253}', '\u{5c08}\u{6cbb}\u{5947}\u{96e3}\u{96dc}\u{75c7}'], '#a8322a', 21.6, 3.75, 1.7, .62],
    ['road-board-dentist', ['\u{9127}\u{5a49}\u{5bb9}\u{7259}\u{79d1}'], '#1b1b1d', 19.9, 3.2, 1.5, .4],
    ['road-board-clinic', ['\u{8d99}\u{5929}\u{8056}\u{91ab}\u{52d9}\u{6240}'], '#1b1b1d', 17.2, 4.3, 1.6, .42],
  ]
  for (const [name, lines, ink, x, y, wide, high] of low ? boards.slice(0, 1) : boards) stand(hungBoard(lines, ink, wide, high, x), name, x, wall - .02, .04, .02, Math.PI, y)
  if (!low) {
    stand(flagPole(), 'road-orange-flag', 26.2, wall - .25, .05, .05, Math.PI)
    stand(kerbGoods(), 'road-kerb-goods', 26.0, road.kerb + .55, 1.25, .28)
    stand(railNotice(), 'road-rail-notice', 33.2, road.farKerb - .2, .52, .03, Math.PI)
    stand(stripedBoard(), 'road-striped-board', 37.4, road.farKerb - .55, .13, .05, Math.PI)
  }
  root.add(group)
}

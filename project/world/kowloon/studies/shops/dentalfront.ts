import * as T from 'three'
import { box, rod, place, random, canvasMap, wire, type Shop } from './kit'
import { person, rod as gripRod, HAND_SHAPES } from '../../../../components/characters/people'
import { clasp, idle, lay } from '../../../../components/characters/people/holds'
import { bucket } from './bucket'

// A dentist's front on a paved corner with a sunk washing trough, after P05. Everything is laid out from the
// photograph's own pixels: a camera 1.75 m up with the horizon at row 200 and 900 pixels of focal length.
const F = 900, H = 1.75, D = 9
type Paint = (c: CanvasRenderingContext2D, w: number, h: number, r: () => number) => void
function face(w: number, h: number, seed: number, paint: Paint, roughness = .85) {
  const map = canvasMap(w, h, c => paint(c, w, h, random(seed)))
  map.anisotropy = 8
  return new T.MeshStandardMaterial({ map, roughness, bumpMap: map, bumpScale: .4 })
}
function grime(c: CanvasRenderingContext2D, w: number, h: number, r: () => number, amount = 1) {
  for (let i = 0; i < 240 * amount; i++) {
    c.fillStyle = r() < .72 ? 'rgba(58,44,24,.08)' : 'rgba(236,226,200,.09)'
    c.beginPath()
    c.ellipse(r() * w, r() * h, 2 + r() * r() * w * .07, 2 + r() * r() * h * .07, 0, 0, Math.PI * 2)
    c.fill()
  }
  for (let i = 0; i < 30 * amount; i++) {
    c.fillStyle = 'rgba(50,36,20,.12)'
    c.fillRect(r() * w, r() * h * .7, 1 + r() * 4, 16 + r() * h * .35)
  }
  for (let i = 0; i < 1800 * amount; i++) {
    c.fillStyle = i % 2 ? 'rgba(30,22,12,.16)' : 'rgba(255,248,228,.13)'
    c.fillRect(r() * w, r() * h, 1 + r() * 2, 1 + r() * 2)
  }
}
const tone = (color: string, seed: number, amount = 1) => face(256, 256, seed, (c, w, h, r) => { c.fillStyle = color; c.fillRect(0, 0, w, h); grime(c, w, h, r, amount) })

// Photo pixels to metres at a given depth.
const X = (x: number, d = D) => (x - 512) * d / F
const Y = (y: number, d = D) => H - (y - 200) * d / F
const depthAt = (y: number, floor = 0) => F * (H - floor) / (y - 200)
// A point on the ground seen at pixel x, y.
const G = (x: number, y: number, up = 0): [number, number, number] => { const d = depthAt(y, up); return [X(x, d), up, -d] }

export function dentalFrontStudy(): Shop {
  const g = new T.Group(), r = random(505)
  const flat = (x0: number, x1: number, y0: number, y1: number, m: T.Material, d = D) =>
    place(g, new T.Mesh(new T.PlaneGeometry((x1 - x0) * d / F, (y1 - y0) * d / F), m), X((x0 + x1) / 2, d), Y((y0 + y1) / 2, d), -d)
  const solid = (x0: number, x1: number, y0: number, y1: number, m: T.Material, deep = .08, d = D) =>
    box(g, [X((x0 + x1) / 2, d), Y((y0 + y1) / 2, d), -d], [(x1 - x0) * d / F, (y1 - y0) * d / F, deep], m)
  const board = (x0: number, x1: number, y0: number, y1: number, text: string, ink: string, ground: string, seed: number, d = D - .08) => {
    const w = x1 - x0, h = y1 - y0, down = h > w
    solid(x0, x1, y0, y1, tone('#d8d4c4', seed), .05, d + .04)
    flat(x0 + 3, x1 - 3, y0 + 3, y1 - 3, face(down ? 192 : 1024, down ? 960 : 160, seed, (c, cw, ch, s) => {
      c.fillStyle = ground
      c.fillRect(0, 0, cw, ch)
      c.fillStyle = c.strokeStyle = ink
      c.textAlign = 'center'
      c.textBaseline = 'middle'
      const chars = [...text], step = (down ? ch : cw * .76) / chars.length
      c.font = '900 ' + (down ? 126 : 108) + 'px "DFKai-SB","KaiTi",serif'
      c.lineWidth = 4
      chars.forEach((t, i) => {
        const u = down ? cw / 2 : cw * .12 + step * (i + .5), v = down ? step * (i + .5) : ch / 2 + 6
        c.fillText(t, u, v); c.strokeText(t, u, v)
      })
      grime(c, cw, ch, s, .5)
    }), d - .01)
  }
  const white = tone('#d9d6c8', 11, .8)
  solid(228, 722, -40, 92, white, .06)
  board(232, 718, 12, 86, '科牙富華張', '#1c1a18', '#e4e0d2', 12)
  flat(420, 640, -6, 8, tone('#a8342a', 13), D - .06)
  solid(697, 716, 70, 86, tone('#c8c4b4', 14), .02, D - .12)
  // Piers with their upright name boards, and the walls between the openings.
  for (const [x0, x1] of [[228, 298], [662, 722]]) solid(x0, x1, 92, 378, white, .12)
  board(234, 291, 90, 366, '華富牙科', '#141210', '#e6e2d4', 15)
  board(669, 718, 93, 292, '華富牙科', '#141210', '#e6e2d4', 16)
  const mosaic = face(256, 256, 17, (c, w, h, s) => {
    c.fillStyle = '#a89488'
    c.fillRect(0, 0, w, h)
    for (let y = 0; y < h; y += 9) for (let x = 0; x < w; x += 9) { c.fillStyle = ['#d8bcb0', '#e2ccc0', '#cbaea4', '#e8dcd0'][Math.floor(s() * 4)]; c.fillRect(x, y, 7.5, 7.5) }
    grime(c, w, h, s, .6)
  }, .6)
  for (const [x0, x1, y0] of [[298, 414, 250], [538, 662, 244]]) solid(x0, x1, y0, 368, mosaic, .1)
  // The two display windows: white frames, bright shelving and dark top lights.
  const inside = (seed: number, base: string) => face(384, 384, seed, (c, w, h, s) => {
    c.fillStyle = base
    c.fillRect(0, 0, w, h)
    for (let y = h * .42; y < h; y += h * .17) {
      c.fillStyle = '#8a8c80'
      c.fillRect(0, y, w, 5)
      for (let x = 8; x < w - 20; x += 18 + s() * 24) { c.fillStyle = ['#e0dcc8', '#a8826a', '#6a7a78', '#c8b488', '#8a3a2a'][Math.floor(s() * 5)]; const a = 8 + s() * 18, b = 12 + s() * 32; c.fillRect(x, y - b, a, b) }
    }
    c.fillStyle = 'rgba(240,246,240,.3)'
    c.beginPath(); c.moveTo(w * .1, 0); c.lineTo(w * .45, 0); c.lineTo(w * .1, h * .7); c.fill()
    grime(c, w, h, s, .5)
  }, .2)
  const trim = tone('#dcd8cc', 18, .6)
  for (const [x0, x1, y0, y1, seed] of [[298, 408, 95, 248, 19], [545, 650, 101, 242, 20]]) {
    flat(x0, x1, y0, y1, inside(seed, '#b9c0b4'))
    if (seed === 19) flat(x0 + 4, x1 - 4, y0 + 2, y0 + 44, tone('#26241e', 21), D - .01)
    for (const y of [y0, y0 + 47, y0 + 53, y1]) solid(x0 - 4, x1 + 4, y - 3, y + 3, trim, .06, D - .06)
    for (const x of [x0, x1]) solid(x - 4, x + 4, y0, y1, trim, .06, D - .06)
  }
  // Lit glass: a sheen across each window pane.
  const sheenGlass = new T.MeshStandardMaterial({ color: '#dfeeea', roughness: .1, transparent: true, opacity: .22, depthWrite: false })
  for (const [x0, x1, y0, y1] of [[298, 408, 95, 248], [545, 650, 101, 242]]) flat(x0 + 5, x1 - 5, y0 + 5, y1 - 5, sheenGlass, D - .03)
  // The open door: a tiled hall, a half open leaf and a stool inside.
  flat(414, 540, 92, 370, face(256, 512, 22, (c, w, h, s) => {
    c.fillStyle = '#1c2220'
    c.fillRect(0, 0, w, h)
    c.fillStyle = '#c9cdbc'; c.fillRect(0, h * .46, w * .55, h * .4)
    c.strokeStyle = '#8a9284'; c.lineWidth = 2
    for (let x = 0; x < w * .55; x += 18) { c.beginPath(); c.moveTo(x, h * .46); c.lineTo(x, h * .86); c.stroke() }
    for (let y = h * .46; y < h * .86; y += 18) { c.beginPath(); c.moveTo(0, y); c.lineTo(w * .55, y); c.stroke() }
    c.fillStyle = '#d8dccc'; c.fillRect(0, h * .1, w * .55, h * .36)
    c.fillStyle = '#20241e'; c.fillRect(w * .06, h * .24, w * .34, h * .2)
    c.fillStyle = '#d8d4c0'; c.fillRect(w * .1, h * .26, w * .26, h * .15)
    c.fillStyle = '#4a5450'; c.fillRect(0, h * .86, w, h * .14)
    for (let i = 0; i < 3; i++) { c.fillStyle = '#f2f6e8'; c.fillRect(w * .05, h * (.08 + i * .04), w * .5, 4) }
    grime(c, w, h, s, .6)
  }, .4), D + .1)
  solid(519, 536, 96, 358, tone('#c4ccbe', 23), .05, D - .2)
  for (const [a, b] of [[[420, 296], [436, 334]], [[440, 298], [428, 334]], [[418, 298], [446, 296]]]) rod(g, [X(a[0]), Y(a[1]), -D + .14], [X(b[0]), Y(b[1]), -D + .14], .02, '#2c3430', 6)
  for (const x of [414, 541]) solid(x - 4, x + 4, 92, 372, trim, .14, D - .05)
  solid(232, 722, 366, 380, mosaic, .3, D - .16)
  solid(414, 700, 372, 378, tone('#8a9088', 24), .2, D - .3)
  // The shop to the left: dark, with bottles, a table, stools and a man sitting at it.
  flat(-40, 228, 70, 470, tone('#14120e', 25, .6), D - .3)
  flat(-40, 162, -40, 80, tone('#c4c2b0', 26), D - 2)
  board(-10, 150, -10, 66, '合勝興', '#8a2218', '#ccc8b4', 27, D - 2.05)
  flat(-40, 170, 80, 146, tone('#a8a894', 28), D - 1.9)
  for (let i = 0; i < 46; i++) {
    const x = 30 + r() * 150, shelf = [232, 300, 330][i % 3]
    rod(g, [X(x, 8), Y(shelf, 8), -8], [X(x, 8), Y(shelf - 14 - r() * 20, 8), -8], .02 + r() * .025, ['#5a3018', '#c8c4b0', '#2a4a30', '#8a7a4a'][i % 4], 7)
  }
  for (const y of [234, 302]) solid(0, 185, y, y + 5, tone('#4a3626', 29), .3, 8.1)
  const wood = tone('#4a3224', 30)
  const tableDepth = 6.4, tableLeft = 20, tableRow = 316
  solid(tableLeft, 150, tableRow, 325, wood, .5, tableDepth)
  for (const x of [40, 134]) solid(x, x + 7, 325, 440, wood, .05, 6.4)
  for (const [x, y, d] of [[2, 382, 5.6], [86, 386, 5.4]]) {
    solid(x, x + 56, y, y + 9, wood, .26, d)
    for (const e of [6, 44]) rod(g, [X(x + e, d), Y(y + 6, d), -d], [X(x + e + (e < 20 ? -8 : 8), d), 0, -d], .016, '#3a342c', 5)
  }
  const sitter = person('porter', { top: '#d8d6c8', bottom: '#2a2a30' })
  sitter.model.position.set(X(22, 6.6), -.3, -6.6)
  sitter.model.rotation.y = Math.PI * 1.22
  for (const s of ['L', 'R'] as const) { sitter.bones[`hip${s}`].rotation.x = 1.45; sitter.bones[`knee${s}`].rotation.x = -1.45 }
  sitter.bones.armR.rotation.x = .9; sitter.bones.elbowR.rotation.x = 1.3; sitter.bones.armL.rotation.x = .5
  g.add(sitter.model)
  sitter.model.updateMatrixWorld(true)
  sitter.update(0, .5)
  // Rest the heel just inside the near end. Let each pad settle separately on the wood.
  const rest = g.localToWorld(new T.Vector3(X(tableLeft, tableDepth) + .105, Y(tableRow, tableDepth), -tableDepth + .04))
  const open = { ...HAND_SHAPES.flat, spread: .07, thumb: HAND_SHAPES.flatCarry.thumb }
  lay(sitter, 'R', rest, new T.Vector3(0, 1, 0), new T.Vector3(.85, 0, .53), { shape: open })
  const wrist = sitter.bones.handR
  const topPlane = new T.Plane(new T.Vector3(0, 1, 0), -rest.y).applyMatrix4(wrist.matrixWorld.clone().invert())
  sitter.shape('R', sitter.wrap('R', point => topPlane.distanceToPoint(point), {
    from: open, most: HAND_SHAPES.rest, free: HAND_SHAPES.flatCarry,
  }))
  idle(sitter, 'L', 5)
  // The slanted post, the rolled awning and the thin iron pole.
  const post = place(g, new T.Mesh(new T.BoxGeometry(.3, 3.6, .08), tone('#c9c0ae', 31)), X(190, 7.2), Y(270, 7.2), -7.2)
  post.rotation.z = .085
    rod(g, [X(103, 4.7), Y(-20, 4.7), -4.7], [X(121, 4.7), 0, -4.7], .032, '#8d8f88', 10)
  wire(g, [[X(206, 8.6), Y(60, 8.6), -8.6], [X(214, 8.6), Y(180, 8.6), -8.6], [X(224, 8.6), Y(360, 8.6), -8.6]], .02, '#4a4a40')
  // A rolled striped awning over the next shop.
  const awning = face(256, 64, 47, (c, w, h, s) => { c.fillStyle = '#c8c4b0'; c.fillRect(0, 0, w, h); for (let x = 0; x < w; x += 20) { c.fillStyle = x % 40 ? '#5a7090' : '#a8684a'; c.fillRect(x, 0, 9, h) } grime(c, w, h, s, 1) })
  rod(g, [X(146, 6.95), Y(60, 6.95), -6.95], [X(222, 7.55), Y(128, 7.55), -7.55], .105, awning, 14)
  // To the right: a pale door, a plank, the striped tarpaulin and a stool by the trough.
  flat(722, 830, 90, 400, tone('#8fa8a0', 32), D - .1)
  solid(728, 779, 155, 392, tone('#c4bca4', 33), .06, D - .2)
  solid(783, 822, 98, 396, tone('#a8743e', 34), .08, D - .5)
  const stripes = face(512, 512, 35, (c, w, h, s) => {
    c.fillStyle = '#d6d8cc'
    c.fillRect(0, 0, w, h)
    for (let x = 6; x < w; x += 30) { c.fillStyle = '#5a7090'; c.fillRect(x, 0, 11 + s() * 3, h); c.fillRect(x + 17, 0, 3, h) }
    grime(c, w, h, s, .8)
  }, .8)
  const tarp = (x0: number, x1: number, y0: number, y1: number, d: number, sag: number, lean: number) => {
    const w = (x1 - x0) * d / F, h = (y1 - y0) * d / F, geo = new T.PlaneGeometry(w, h, 48, 24), at = geo.attributes.position
    for (let i = 0; i < at.count; i++) {
      const px = at.getX(i), py = at.getY(i), down = .5 - py / h
      at.setZ(i, Math.sin(px * 16 + down * 3) * sag * (.3 + down) + Math.sin(px * 37) * sag * .25)
      at.setX(i, px + lean * down * w)
    }
    geo.computeVertexNormals()
    place(g, new T.Mesh(geo, stripes), X((x0 + x1) / 2, d), Y((y0 + y1) / 2, d), -d)
    stripes.side = T.DoubleSide
  }
  tarp(815, 1070, 70, 462, 6.6, .07, -.03)
  tarp(734, 900, -30, 108, 7.4, .05, -.04)
  const cover = place(g, new T.Mesh(new T.PlaneGeometry(1.6, .8), tone('#c2cab8', 36)), X(950, 6.3), Y(30, 6.3), -6.3)
  cover.rotation.set(.3, 0, -.12)
  rod(g, [X(815, 6.4), Y(73, 6.4), -6.4], [X(905, 6.2), Y(70, 6.2), -6.2], .02, '#a87a3a', 8)
  rod(g, [X(752, 8), Y(110, 8), -8], [X(752, 8), Y(175, 8), -8], .012, '#4a4a40', 5)
  solid(682, 750, 289, 303, tone('#6a4a30', 37), .3, 6.9)
  for (const [a, b] of [[690, 686], [744, 752]]) rod(g, [X(a, 6.9), Y(300, 6.9), -6.9], [X(b, 6.9), 0, -6.9], .028, '#5a3e28', 6)
  rod(g, [X(690, 6.9), Y(350, 6.9), -6.9], [X(744, 6.9), Y(350, 6.9), -6.9], .016, '#5a3e28', 6)
  solid(700, 752, 340, 392, tone('#c8b078', 38), .25, 7.2)

  // Ground: cracked grey concrete slabs, the sunk trough with its raised kerb and rusty floor.
  const concrete = face(1024, 1024, 39, (c, w, h, s) => {
    c.fillStyle = '#948a74'
    c.fillRect(0, 0, w, h)
    grime(c, w, h, s, 3)
    for (let i = 0; i < 70; i++) { c.fillStyle = ['rgba(60,70,44,.16)', 'rgba(36,32,24,.2)', 'rgba(190,176,140,.16)'][i % 3]; c.beginPath(); c.ellipse(s() * w, s() * h, 14 + s() * 60, 8 + s() * 30, s() * 3, 0, 6.3); c.fill() }
    c.strokeStyle = 'rgba(28,24,16,.7)'
    for (let k = 0; k < 34; k++) {
      let x = s() * w, y = s() * h, a = s() * 6.3
      c.lineWidth = 1 + s() * 2.4
      c.beginPath(); c.moveTo(x, y)
      for (let i = 0; i < 12; i++) { a += (s() - .5); x += Math.cos(a) * 24; y += Math.sin(a) * 24; c.lineTo(x, y) }
      c.stroke()
    }
  }, .9)
  concrete.userData.grain = 2
  const corners = [[578, 468], [955, 537], [770, 735], [388, 638]].map(([x, y]) => G(x, y))
  const shape = new T.Shape([[-6, .5], [6, .5], [6, -12], [-6, -12]].map(([x, z]) => new T.Vector2(x, -z)))
  shape.holes.push(new T.Path(corners.map(([x, , z]) => new T.Vector2(x, -z))))
  const floorGeo = new T.ShapeGeometry(shape), uv = floorGeo.attributes.uv
  for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * .16, uv.getY(i) * .16)
  concrete.map!.wrapS = concrete.map!.wrapT = T.RepeatWrapping
  const ground = place(g, new T.Mesh(floorGeo, concrete), 0, 0, 0)
  ground.rotation.x = -Math.PI / 2
  const rust = face(512, 512, 40, (c, w, h, s) => {
    c.fillStyle = '#8a6236'
    c.fillRect(0, 0, w, h)
    for (let i = 0; i < 5000; i++) { c.fillStyle = ['#c48a46', '#6a4420', '#a8702e', '#4a3418', '#b8aa88'][Math.floor(s() * 5)]; c.fillRect(s() * w, s() * h, 1 + s() * 5, 1 + s() * 4) }
    grime(c, w, h, s, 1)
  }, .25)
  const basin = new T.Shape(corners.map(([x, , z]) => new T.Vector2(x, -z)))
  const bed = place(g, new T.Mesh(new T.ShapeGeometry(basin), rust), 0, -.14, 0)
  bed.rotation.x = -Math.PI / 2
  rust.map!.repeat.set(.5, .5)
  rust.map!.wrapS = rust.map!.wrapT = T.RepeatWrapping
  const stone = tone('#77756a', 41, 2.4), mossy = tone('#56564a', 42, 3)
  const edge = (a: number[], b: number[], width: number, top: number, m: T.Material, foot = -.16) => {
    const dx = b[0] - a[0], dz = b[2] - a[2], length = Math.hypot(dx, dz)
    box(g, [(a[0] + b[0]) / 2, (top + foot) / 2, (a[2] + b[2]) / 2], [length + width * .7, top - foot, width], m).rotation.y = -Math.atan2(dz, dx)
  }
  // The trough's dark inner walls, then a low rounded kerb of the same slab concrete round it.
  for (let i = 0; i < 4; i++) edge(corners[i], corners[(i + 1) % 4], .09, .004, mossy)
  for (let i = 0; i < 4; i++) edge(corners[i], corners[(i + 1) % 4], i === 1 || i === 2 ? .17 : .1, i === 1 || i === 2 ? .13 : .03, stone, -.02)
  // The raised slab at the near left, its worn face and the gutter lines below it.
  const slabOf = (pixels: number[][], top: number, m: T.Material) => {
    const at = pixels.map(([x, y]) => G(x, y, top))
    const geo = new T.ExtrudeGeometry(new T.Shape(at.map(([x, , z]) => new T.Vector2(x, -z))), { depth: top, bevelEnabled: false })
    place(g, new T.Mesh(geo, m), 0, 0, 0).rotation.x = -Math.PI / 2
  }
  slabOf([[-60, 640], [350, 548], [372, 575], [-40, 712]], .11, stone)
  slabOf([[-20, 700], [368, 594], [400, 612], [60, 724]], .022, mossy)
  // Wet rust round the drain, crumpled paper on the slabs and moss along the trough's far wall.
  const wet = new T.MeshStandardMaterial({ color: '#7a4a1e', roughness: .15, transparent: true, opacity: .7, depthWrite: false })
  for (let i = 0; i < 14; i++) place(g, new T.Mesh(new T.CircleGeometry(.05 + r() * .14, 14), wet), ...G(590 + r() * 190, 590 + r() * 70, -.135 + i * .0002)).rotation.x = -Math.PI / 2
  for (const [px, py] of [[232, 515], [300, 560], [760, 420]]) { const scrap = place(g, new T.Mesh(new T.IcosahedronGeometry(.045, 1), new T.MeshStandardMaterial({ color: '#d8d4c8', roughness: .9, flatShading: true })), ...G(px, py, .02)); scrap.scale.set(1.5, .3, 1) }
  for (let i = 0; i < 120; i++) place(g, new T.Mesh(new T.DodecahedronGeometry(.012 + r() * .022), new T.MeshStandardMaterial({ color: ['#38442a', '#4a5434', '#242c1c'][i % 3], roughness: 1 })), ...G(590 + r() * 360, 474 + r() * 4 + (i % 2) * 14, -.02 - r() * .08))
  for (let i = 0; i < 90; i++) {
    const [x, , z] = G(200 + r() * 500, 400 + r() * 200)
    box(g, [x, .004, z], [.01 + r() * .04, .004, .01 + r() * .03], ['#c8c4b4', '#4a463c', '#a89a7a'][i % 3]).rotation.y = r() * 3
  }
  box(g, [...G(395, 470, .01)], [.3, .006, .14], '#d8d4cc').rotation.y = .3

  // Standpipe, its two taps, the washing heaped on top and the woman at it.
  const d = depthAt(645, -.14), sx = X(666, d), top = Y(442, d)
  const post2 = place(g, new T.Mesh(new T.BoxGeometry(116 * d / F, top + .14, .32), tone('#363a2c', 43, 3.5)), sx, (top - .14) / 2, -d)
  post2.rotation.y = .12
  const pipe = new T.MeshStandardMaterial({ color: '#9aa2a0', metalness: .6, roughness: .35 })
  wire(g, [[sx + .14, top - .02, -d], [sx + .24, top + .08, -d + .05], [sx + .27, top - .06, -d + .1]], .018, pipe)
  wire(g, [[sx - .15, top - .02, -d], [sx - .25, top + .02, -d + .08], [sx - .25, top - .1, -d + .1]], .016, pipe)
  const cloth = face(256, 256, 44, (c, w, h, s) => {
    c.fillStyle = '#7a1e1c'
    c.fillRect(0, 0, w, h)
    for (let y = 0; y < h; y += 16) { c.fillStyle = y % 32 ? '#c8c0b0' : '#26243a'; c.fillRect(0, y, w, 4) }
    grime(c, w, h, s, .5)
  }, .95)
  const heap = new T.IcosahedronGeometry(.17, 4), at = heap.attributes.position
  for (let i = 0; i < at.count; i++) {
    const x = at.getX(i), y = at.getY(i), z = at.getZ(i), k = 1 + .28 * Math.sin(x * 40 + y * 23) * Math.sin(z * 37 + x * 11)
    at.setXYZ(i, x * k * 1.05, y * k * .8, z * k * .8)
  }
  heap.computeVertexNormals()
  place(g, new T.Mesh(heap, cloth), sx - .03, top + .13, -d).rotation.z = .35
  const dark = tone('#232a3c', 45, 1.5)
  dark.side = T.DoubleSide
  const hang = new T.PlaneGeometry(.17, .72, 10, 18), h2 = hang.attributes.position
  for (let i = 0; i < h2.count; i++) {
    const x = h2.getX(i), y = h2.getY(i), down = .5 - y / .72
    h2.setXYZ(i, x * (.5 + .7 * Math.sin(down * 2.6)) + .03 * Math.sin(down * 6), y, Math.sin(x * 90 + y * 9) * .035)
  }
  hang.computeVertexNormals()
  place(g, new T.Mesh(hang, dark), X(607, d), Y(387, d) - .02, -d + .17)
  box(g, [sx + .11, top + .04, -d + .1], [.1, .16, .03], '#e4e0d0').rotation.z = -.3
  const washer = person('mum', { top: '#2f62a8', bottom: '#30323c', rolled: true }), { bones } = washer
  washer.model.position.set(X(636, 5.4), -.14, -5.4)
  washer.model.rotation.y = Math.PI + .1
  washer.model.scale.setScalar(1.04)
  bones.torso.rotation.x = -.16; bones.head.rotation.x = -.34
  bones.armR.rotation.x = .75; bones.elbowR.rotation.x = .85; bones.armL.rotation.x = .55; bones.elbowL.rotation.x = .9
  g.add(washer.model)
  washer.model.updateMatrixWorld(true)
  washer.update(0, .5)
  // She is wringing out a piece of the washing: a fist round each end, thumbs towards each other.
  const hands = washer.model.position.clone().add(new T.Vector3(.02, 1.04, .43))
  for (const [side, out] of [['L', 1], ['R', -1]] as const) {
    const centre = g.localToWorld(hands.clone().setX(hands.x + out * gripOffset))
    const hand = bones[`hand${side}`]
    const radius = gripRadius / hand.getWorldScale(new T.Vector3()).x
    clasp(washer, side, centre, new T.Vector3(-out, 0, 0), radius, { palm: new T.Vector3(0, -.6, -out * .3) })
    // Wrist limits can leave the palm tilted. Close around the actual cloth axis in the posed hand.
    const end = (dx: number) => hand.worldToLocal(centre.clone().setX(centre.x + dx))
    const bundle = gripRod(end(-.065), end(.065), radius)
    washer.shape(side, washer.wrap(side, bundle, { free: HAND_SHAPES.wrapThin }))
  }
  g.add(wrung(hands, cloth))
  // Her permed hair, a full round mop of curls, and the short sleeves of her blouse.
  const headAt = bones.head.getWorldPosition(new T.Vector3()), black = new T.MeshStandardMaterial({ color: '#141011', roughness: .7 })
  for (let i = 0; i < 90; i++) {
    const a = r() * Math.PI * 2, up = r() * 1.5 - .45
    if (up < .25 && Math.sin(a) > .35) continue
    place(g, new T.Mesh(new T.IcosahedronGeometry(.028 + r() * .018, 1), black), headAt.x + Math.cos(a) * Math.cos(up) * .115, headAt.y + .085 + Math.sin(up) * .11, headAt.z + Math.sin(a) * Math.cos(up) * .11)
  }
  const blouse = tone('#3466ae', 46, .4)
  for (const side of ['L', 'R'] as const) {
    const a = bones[`arm${side}`].getWorldPosition(new T.Vector3()), b = bones[`elbow${side}`].getWorldPosition(new T.Vector3())
    rod(g, a.toArray(), a.clone().lerp(b, .7).toArray(), .062, blouse, 10)
  }
  // Red plastic buckets, one under the running tap.
  for (const [x, y, wide, high, water] of [[570, 610, 96, 76, 1], [761, 583, 72, 100, 0]]) {
    const depth = depthAt(y, -.14), pail = bucket(wide / 2 * depth / F, high * depth / F, '#d4461c')
    place(g, pail, X(x, depth), -.14, -depth)
    if (water) {
      const foam = new T.MeshStandardMaterial({ color: '#dfeaec', roughness: .2, transparent: true, opacity: .8 })
      for (let i = 0; i < 26; i++) place(g, new T.Mesh(new T.SphereGeometry(.02 + r() * .03, 8, 6), foam), X(x, depth) + (r() - .5) * .22, high * depth / F - .17 + r() * .05, -depth + (r() - .5) * .18)
      rod(g, [X(x + 14, depth), high * depth / F - .14, -depth], [X(600, d), Y(486, d), -d + .2], .022, foam, 6)
    }
  }
  return { group: g, footprint: { width: 9, depth: 1 }, solids: [] }
}

const gripOffset = .11, gripRadius = .018

// One continuous cloth surface. The folds flatten under the fingers and open up between the fists.
function wrung(at: T.Vector3, cloth: T.Material) {
  const sides = 24, sections = 96
  const geometry = new T.CylinderGeometry(1, 1, .46, sides, sections)
  const points = geometry.attributes.position
  for (let i = 0; i < points.count; i++) {
    const x = points.getY(i), y = -points.getX(i), z = points.getZ(i)
    const middle = 1 - T.MathUtils.smoothstep(Math.abs(x), 0, gripOffset - .055)
    const tail = Math.max(0, (Math.abs(x) - gripOffset - .055) / .065)
    const sag = .016 * middle + .11 * tail ** 1.6
    const fold = Math.cos(3 * (Math.atan2(z, y) - x * 62))
    const radius = gripRadius + (.001 + .004 * (middle + tail)) * fold - .001
    points.setXYZ(i, x, y * radius - sag, z * radius)
  }
  geometry.computeVertexNormals()
  // The two edges of the texture share a fold. Give them the same lighting.
  const normals = geometry.attributes.normal, normal = new T.Vector3()
  for (let row = 0; row <= sections; row++) {
    const first = row * (sides + 1), last = first + sides
    normal.fromBufferAttribute(normals, first).add(new T.Vector3().fromBufferAttribute(normals, last)).normalize()
    normals.setXYZ(first, normal.x, normal.y, normal.z)
    normals.setXYZ(last, normal.x, normal.y, normal.z)
  }
  const bundle = new T.Mesh(geometry, cloth)
  bundle.position.copy(at)
  return bundle
}

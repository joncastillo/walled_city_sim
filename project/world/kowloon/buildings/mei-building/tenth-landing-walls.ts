// The four walls of the 10/F landing, in the landing's room metres (see tenth-landing.ts). Painted render laid over
// the boxes the storey's baked light was made from, which are dark here: these faces take the live bulb. Inferred.
import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { random } from '../../../../../engine/objects'
import { canvasMap } from '../../../../materials/canvas-map'
import { add, bag, bar, block, cord, doorFrame, finish, grounded, hat, onWall, papers, sheet, windowFrame } from './flat-kit'
import { wallFace, type Face, type Scheme } from './flat-shell'
import couplets from '../../../../components/signs/tenth-landing-papers/couplets.webp'
import plate from '../../../../components/signs/tenth-landing-papers/door-god.webp'
import slip from '../../../../components/signs/tenth-landing-papers/drain-slip.webp'
import notice from '../../../../components/signs/tenth-landing-papers/water-notice.webp'

// Cream limewash over a pale green oil dado, years unrenewed.
const scheme: Scheme = { upper: '#c4bda4', dado: '#748e7b', rail: 1.05, old: '#98a8a4', render: '#847f74' }

// A printed or lettered paper from its picture file, pasted a little unevenly, with a lifted lower corner.
function paper(w: T.Object3D, url: string, x: number, y: number, wide: number, tall: number, turn = 0, part: [number, number] = [0, 1]) {
  const map = new T.TextureLoader().load(url)
  map.colorSpace = T.SRGBColorSpace
  map.anisotropy = 8
  const shape = new T.PlaneGeometry(wide, tall, 10, 14), at = shape.attributes.position, uv = shape.attributes.uv
  for (let i = 0; i < at.count; i++) {
    const corner = Math.max(0, at.getX(i) / wide + .5 - at.getY(i) / tall - 1.5)
    at.setZ(i, corner * corner * .09 + .0009 * Math.sin(at.getX(i) * 130 + at.getY(i) * 70))
    uv.setX(i, part[0] + uv.getX(i) * (part[1] - part[0]))
  }
  shape.computeVertexNormals()
  const skin = new T.MeshStandardMaterial({ map, roughness: .88, side: T.DoubleSide, emissive: '#ffffff', emissiveMap: map, emissiveIntensity: .03 })
  add(w, shape, skin, [x, y, .006]).rotation.z = turn
}

// The boards and plaster lining an opening through a wall: a to b along it, deep back from the room face.
function reveal(w: T.Object3D, a: number, b: number, low: number, head: number, deep: number, lining: T.Material) {
  for (const x of [a + .006, b - .006]) block(w, [x, (low + head) / 2, -deep / 2], [.012, head - low, deep], lining)
  // The head lining sits between the two side linings and is a hair shallower, so it shares no face with them.
  block(w, [(a + b) / 2, head - .006, -deep / 2], [b - a - .024, .012, deep - .002], lining)
  block(w, [(a + b) / 2, low + .006, -deep / 2], [b - a, .012, deep], lining)
}

// East, the end of the passage: the only window, deep in the outer wall, damp creeping under it.
function east(g: T.Object3D) {
  const face: Face = { from: [3.35, 0], to: [3.35, 1.12], seed: 1021, holes: [{ u: [.15, .86], h: [1.28, 1.98] }], marks: [
    { kind: 'damp', u: .42, h: 1.12, w: .32, t: .26 }, { kind: 'damp', u: .98, h: .16, w: .26, t: .34 }, { kind: 'hands', u: .5, h: 1.18, w: .55, t: .16 }, { kind: 'soot', u: .2, h: 2.3, w: .6, t: .4 },
    { kind: 'rub', u: .5, h: .5, w: .8, t: .25 }] }
  wallFace(g, face, scheme)
  const w = onWall(g, face), mid = .505
  reveal(w, .15, .86, 1.28, 1.98, .15, finish('#a39c88', .9))
  windowFrame(w, .15, .86, 1.28, 1.98, null, '#4f6b5c')
  // A board laid over the sill, worn pale along its edge.
  block(w, [mid, 1.262, .045], [.84, .04, .115], finish('#93806a', .7, 0, 'wood'))
  // On the sill: a cut-down oil tin with a spider plant, and a jam jar of chopsticks drying.
  add(w, new T.CylinderGeometry(.045, .045, .09, 20), finish('#a8935a', .45, .15), [mid - .2, 1.325, .05])
  const leaf = finish('#4d6b32', .7)
  leaf.side = T.DoubleSide
  for (let i = 0; i < 17; i++) {
    const turn = i * 2.4, out = .03 + (i % 4) * .013, tip = .1 + (i % 3) * .025
    const curve = new T.QuadraticBezierCurve3(new T.Vector3(0, 0, 0), new T.Vector3(Math.cos(turn) * out * .6, tip, Math.sin(turn) * out * .5),
      new T.Vector3(Math.cos(turn) * out * 1.6, tip * .45, Math.abs(Math.sin(turn)) * out))
    add(w, new T.TubeGeometry(curve, 10, .0035, 4).scale(1, 1, .7), leaf, [mid - .2, 1.365, .05])
  }
  const glass = new T.MeshStandardMaterial({ color: '#a9c4bc', roughness: .05, transparent: true, opacity: .35, depthWrite: false })
  add(w, new T.CylinderGeometry(.028, .028, .085, 20, 1, true), glass, [mid + .2, 1.323, .055])
  for (let i = 0; i < 5; i++) bar(w, [mid + .2 + (i - 2) * .006, 1.29, .055], [mid + .2 + (i - 2) * .017, 1.45 - i % 2 * .015, .05 + i % 3 * .008], .0028, finish('#a5814e', .6, 0, 'wood'), 6)
  paper(w, notice, .99, 1.56, .15, .21, -.03)
}

// Sand, pits and blotches of one fired or cast face, for brick and mortar.
function grit(colour: string, seed: number, limed = 0) {
  const map = canvasMap(256, 128, c => {
    const r = random(seed)
    c.fillStyle = colour
    c.fillRect(0, 0, 256, 128)
    for (let i = 0; i < 90; i++) {
      c.fillStyle = r() < .55 ? `rgba(50,22,10,${r() * .2})` : `rgba(230,190,150,${r() * .16})`
      c.beginPath(); c.ellipse(r() * 256, r() * 128, 4 + r() * 30, 3 + r() * 16, r() * 3, 0, 7); c.fill()
    }
    for (let i = 0; i < 1500; i++) {
      c.fillStyle = r() < .65 ? `rgba(36,20,12,${r() * .7})` : `rgba(235,215,185,${r() * .6})`
      c.fillRect(r() * 256, r() * 128, 1 + r() * r() * 5, 1 + r() * r() * 4)
    }
    // A thin old limewash, brushed on and mostly gone again.
    for (let i = 0; i < limed * 40; i++) {
      c.fillStyle = `rgba(212,204,182,${.04 + r() * .12})`
      c.fillRect(r() * 256 - 20, r() * 128, 12 + r() * 46, 2 + r() * 7)
    }
  })
  return new T.MeshStandardMaterial({ map, bumpMap: map, bumpScale: 1.4, roughness: .93, emissive: '#ffffff', emissiveMap: map, emissiveIntensity: .02 })
}

// Stretcher bond the tenants laid and never rendered, its top ragged where the render starts. Each brick is its own
// block, a little out of true, proud of a mortar bed. u runs east from the corner, up to the stair door's frame.
function brickwork(w: T.Object3D, end: number) {
  const r = random(1031), long = .246, course = .105
  const bricks = [grit('#8d5a45', 41), grit('#774434', 42), grit('#97694f', 43), grit('#8a6a5a', 44, 9), grit('#5a3c30', 46)]
  const mortar = grit('#777166', 45), shape = new T.Shape()
  const rows = (u: number) => u < 1.2 ? 23 : u < 1.56 ? 22 : u < 1.82 ? 20 : u < 2.08 ? 21 : 19
  shape.moveTo(0, 0)
  shape.lineTo(end, 0)
  for (let u = end; u > 0; u -= .08) shape.lineTo(u, rows(u - .04) * course + (r() - .3) * .06)
  shape.lineTo(0, 23 * course)
  const bed = new T.ShapeGeometry(shape), uv = bed.attributes.uv
  for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) / .5, uv.getY(i) / .25)
  add(w, bed, mortar, [0, 0, .001])
  for (let row = 0; row < 23; row++) for (let j = 0; j < 11; j++) {
    const at = (j - .5 * (row % 2)) * (long + .01), a = Math.max(.004, at), b = Math.min(end - .004, at + long)
    if (b - a < .04 || row >= rows((a + b) / 2)) continue
    const face = new RoundedBoxGeometry(b - a, .094 + r() * .005, .024, 2, .006)
    // Damp stains the lowest courses dark; one here and there was over-fired.
    const pick = row < 2 || r() < .05 ? 4 : r() < .09 ? 3 : Math.floor(r() * 3)
    const brick = add(w, face, bricks[pick], [(a + b) / 2, row * course + .051, .002 + r() * .005])
    brick.rotation.set((r() - .5) * .08, (r() - .5) * .03, (r() - .5) * .012)
    // A squeeze of mortar left standing out of a joint.
    if (r() < .18) block(w, [a + r() * (b - a), row * course + .103, .012], [.02 + r() * .05, .012, .014], mortar, 0).rotation.z = (r() - .5) * .3
  }
}

// The household fuses: porcelain carriers on a varnished board, with the lead up to the slab.
function fuseBoard(w: T.Object3D, x: number, y: number) {
  const board = finish('#57402a', .6, 0, 'wood'), china = finish('#d8d2bf', .3), black = finish('#201a14', .45), brass = finish('#9a7c3a', .4, .8)
  block(w, [x, y, .028], [.3, .22, .022], board)
  for (const i of [-1, 0, 1]) {
    block(w, [x + i * .085, y + .005, .05], [.058, .11, .022], china)
    block(w, [x + i * .085, y + .005, .068], [.038, .058, .02], china)
    for (const s of [-1, 1]) add(w, new T.CylinderGeometry(.008, .008, .006, 12).rotateX(Math.PI / 2), brass, [x + i * .085, y + .005 + s * .042, .064])
    cord(w, [[x + i * .085, y + .06, .055], [x + i * .06, y + .12, .04], [x + i * .012, y + .17, .034], [x + i * .012, 2.5, .03]], .0045, black)
  }
  for (const [sx, sy] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) add(w, new T.SphereGeometry(.006, 8, 6), brass, [x + sx * .135, y + sy * .095, .04])
  for (let h = y + .3; h < 2.45; h += .28) block(w, [x, h, .036], [.06, .012, .006], finish('#6a665c', .5, .6))
}

// North: the back of the stair. Bare brick up to the doorway, render round it.
function north(g: T.Object3D) {
  const face: Face = { from: [0, 0], to: [3.35, 0], seed: 1031, holes: [{ u: [2.3, 3.2], h: [0, 2.05] }], marks: [
    { kind: 'hands', u: 3.28, h: 1.15, w: .14, t: .5 }, { kind: 'soot', u: 1, h: 2.45, w: 1.4, t: .3 }] }
  wallFace(g, face, { upper: '#a9a294', dado: '#948d7f', rail: .9, old: '#b9b3a2', render: '#77726a' })
  const w = onWall(g, face)
  brickwork(w, 2.23)
  doorFrame(w, 2.3, 3.2, 2.05, '#5a4a38', 'right')
  reveal(w, 2.3, 3.2, .0, 2.05, .12, finish('#6d573e', .7, 0, 'wood'))
  // The sill the wall stands on, worn hollow and pale.
  block(w, [2.75, .007, -.06], [.9, .014, .13], finish('#7a7468', .85, 0, 'wood'))
  fuseBoard(w, .78, 1.66)
  hat(w, 1.14, 1.72)
  // Stood off the brick faces, which lie .02 out from the wall.
  const paste = onWall(g, face)
  paste.position.z += .016
  paper(paste, slip, 2.05, 1.5, .15, .225, .05)
}

// One salvaged sheet of corrugated iron, wide along the wall: the waves are real, the zinc dulled, rust creeping up
// from the floor and weeping from the nail holes. Some still carry their last coat of paint.
function corrugated(w: T.Object3D, from: number, to: number, proud: number, base: string, seed: number) {
  const wide = to - from, tall = 2.47, s = 300, W = Math.round(wide * s), H = Math.round(tall * s)
  const map = canvasMap(W, H, c => {
    const r = random(seed)
    c.fillStyle = base
    c.fillRect(0, 0, W, H)
    // Zinc spangle and patchy weathering.
    for (let i = 0; i < 900; i++) {
      c.fillStyle = r() < .5 ? `rgba(30,34,30,${r() * .13})` : `rgba(215,222,212,${r() * .12})`
      c.beginPath(); c.ellipse(r() * W, r() * H, 3 + r() * 18, 3 + r() * 26, r() * 3, 0, 7); c.fill()
    }
    // Each trough holds the dirt.
    const wave = .076 * s
    for (let x = wave * .75; x < W; x += wave) { c.fillStyle = 'rgba(26,20,12,.2)'; c.fillRect(x - wave * .16, 0, wave * .32, H) }
    const rust = (x: number, y: number, rx: number, ry: number, alpha: number) => {
      // Many small pits thickest in the middle, drawn out downward, so the edge is broken.
      for (let i = 0; i < 260; i++) {
        const far = r() * r(), turn = r() * 7
        c.fillStyle = `rgba(${88 + r() * 64},${38 + r() * 34},16,${alpha * (1 - far) * (.3 + r() * .7)})`
        c.beginPath(); c.ellipse(x + Math.cos(turn) * far * rx, y + Math.sin(turn) * far * ry, 1 + r() * rx * .09, 1.5 + r() * ry * .09, 0, 0, 7); c.fill()
      }
    }
    for (let x = 0; x < W; x += 24) rust(x, H - r() * 40, 36 + r() * 30, 50 + r() * r() * 260, .55)
    for (let i = 0; i < 5; i++) rust(r() * W, r() * H, 30 + r() * 60, 40 + r() * 90, .42)
    for (const h of [.19, 1.27, 2.12]) for (let x = wave * .25; x < W; x += wave * 2) {
      const y = H - (h - .05) * s, run = c.createLinearGradient(0, y, 0, y + 30 + r() * 110)
      run.addColorStop(0, 'rgba(110,52,18,.75)'); run.addColorStop(1, 'rgba(110,52,18,0)')
      c.fillStyle = run
      c.fillRect(x - 2.5, y, 3 + r() * 3, 140)
    }
    for (let i = 0; i < 2600; i++) { c.fillStyle = `rgba(40,22,10,${r() * .55})`; c.fillRect(r() * W, H - r() ** 1.6 * H, 1 + r() * 2.5, 1 + r() * 2.5) }
  })
  const skin = new T.MeshStandardMaterial({ map, roughness: .5, metalness: .25, side: T.DoubleSide, emissive: '#ffffff', emissiveMap: map, emissiveIntensity: .02 })
  const shape = new T.PlaneGeometry(wide, tall, Math.ceil(wide / .0095), 8), at = shape.attributes.position
  for (let i = 0; i < at.count; i++) {
    const x = at.getX(i), y = at.getY(i)
    // A dent where something heavy swung into it.
    const dent = .008 * Math.exp(-((x - wide * .15) ** 2 + (y + .55) ** 2) * 90)
    at.setZ(i, .0085 * Math.cos((x + wide / 2) / .076 * Math.PI * 2) - dent)
  }
  shape.computeVertexNormals()
  add(w, shape, skin, [(from + to) / 2, tall / 2 + .012, proud])
}

// A black umbrella, rolled and hung by its crook from a nail.
function umbrella(w: T.Object3D, x: number, y: number) {
  const cloth = finish('#1f2430', .65), cane = finish('#7a5630', .4, 0, 'wood'), steel = finish('#9a9a94', .35, .8)
  cord(w, [[x + .045, y - .06, .07], [x + .045, y - .01, .07], [x + .01, y + .012, .07], [x - .004, y - .03, .07], [x, y - .16, .07]], .009, cane)
  const profile = [[.008, 0], [.012, .04], [.034, .17], [.042, .42], [.03, .53], [.014, .57], [.008, .57]]
  const rolled = new T.LatheGeometry(profile.map(([u, v]) => new T.Vector2(u, v)), 18), at = rolled.attributes.position
  // Folds gathered round the ribs.
  for (let i = 0; i < at.count; i++) {
    const a = Math.atan2(at.getZ(i), at.getX(i)), k = 1 + .22 * Math.sin(a * 8 + at.getY(i) * 14)
    at.setXYZ(i, at.getX(i) * k, at.getY(i), at.getZ(i) * k)
  }
  rolled.computeVertexNormals()
  add(w, rolled, cloth, [x, y - .72, .07])
  add(w, new T.TorusGeometry(.036, .005, 6, 24).rotateX(Math.PI / 2), finish('#2a303e', .6), [x, y - .42, .07])
  bar(w, [x, y - .72, .07], [x, y - .79, .07], .004, steel)
  bar(w, [x + .045, y - .012, .01], [x + .045, y - .012, .085], .004, finish('#4a4038', .6, .5))
}

// A string mop stood head down on the floor, leaning on the sheets.
function mop(w: T.Object3D, x: number) {
  const pole = finish('#9a7a48', .65, 0, 'wood'), string = finish('#8f897a', .95)
  bar(w, [x + .04, .14, .12], [x - .08, 1.36, .045], .012, pole)
  add(w, new T.CylinderGeometry(.022, .026, .05, 14), finish('#77776e', .4, .7), [x + .038, .155, .119])
  const r = random(1044)
  for (let i = 0; i < 70; i++) {
    const a = r() * 7, d = .03 + r() * .085, sx = Math.cos(a) * d, sz = Math.max(-.07, Math.sin(a) * d * .7)
    cord(w, [[x + .038, .15, .118], [x + .038 + sx * .6, .08 + r() * .03, .118 + sz * .6], [x + .038 + sx, .012, .118 + sz], [x + .038 + sx * 1.25, .008, .118 + sz * 1.1]], .0036, string)
  }
  grounded(w, x + .04, .12, .2, .16)
}

// South: the lean-to partition the front household put up, and its open door.
function south(g: T.Object3D) {
  const face: Face = { from: [3.35, 1.12], to: [0, 1.12], seed: 1041, holes: [{ u: [2.21, 3.07], h: [0, 2.05] }], marks: [
    { kind: 'hands', u: 3.17, h: 1.1, w: .14, t: .6 }, { kind: 'rub', u: 3.24, h: .5, w: .2, t: .5 }, { kind: 'soot', u: 2.64, h: 2.35, w: 1, t: .35 }] }
  wallFace(g, face, scheme)
  const w = onWall(g, face), timber = finish('#5f482f', .82, 0, 'wood'), nail = finish('#5a3a22', .6, .6)
  corrugated(w, .0, .77, .016, '#77847a', 1042)
  corrugated(w, .74, 1.49, .024, '#8a6f58', 1043)
  corrugated(w, 1.46, 2.18, .016, '#687b76', 1045)
  for (const h of [.19, 1.27, 2.12]) {
    block(w, [1.09, h, .046], [2.18, .072, .024], timber)
    for (let u = .09; u < 2.15; u += .19) add(w, new T.SphereGeometry(.0065, 8, 6), nail, [u, h + (Math.round(u * 100) % 3 - 1) * .012, .059])
  }
  // Header over the sheets and the stud at the far end.
  block(w, [1.09, 2.5, .03], [2.18, .05, .05], timber)
  block(w, [.03, 1.26, .032], [.06, 2.52, .05], timber)
  doorFrame(w, 2.21, 3.07, 2.05, '#6a3b30', 'left')
  reveal(w, 2.21, 3.07, 0, 2.05, .1, finish('#6d4a38', .65, 0, 'wood'))
  block(w, [2.64, .007, -.05], [.86, .014, .11], finish('#7a7468', .85, 0, 'wood'))
  // A coir mat trodden flat.
  const coir = finish('#7d6038', 1, 0, 'braid')
  block(w, [2.64, .013, .16], [.6, .018, .26], coir)
  block(w, [2.64, .023, .16], [.5, .003, .17], finish('#5d4528', 1, 0, 'braid'))
  // New Year couplets from last February, the first line on the right of whoever faces the door.
  const paste = onWall(g, face)
  paper(paste, couplets, 3.235, 1.5, .095, .6, .012, [0, .5])
  const second = onWall(g, face)
  second.position.z -= .053
  paper(second, couplets, 2.09, 1.5, .095, .6, -.016, [.5, 1])
  // The god of the threshold: a red plate, a tin of incense stubs in its own ash and two oranges.
  paper(second, plate, 2.07, .28, .1, .2)
  add(w, new T.CylinderGeometry(.033, .033, .07, 20), finish('#8c6a34', .4, .5), [2.09, .039, .085])
  add(w, new T.CircleGeometry(.031, 20).rotateX(-Math.PI / 2), finish('#a7a196', 1), [2.09, .075, .085])
  for (const [i, lean] of [-.02, .002, .022].entries()) {
    bar(w, [2.09 + lean * .3, .07, .085], [2.09 + lean, .19 - i * .012, .09 + lean * .4], .0018, finish('#8e3426', .8), 5)
    add(w, new T.SphereGeometry(.0028, 6, 4), finish('#c9c4ba', 1), [2.09 + lean, .19 - i * .012, .09 + lean * .4])
  }
  for (const u of [1.99, 2.17]) add(w, new T.SphereGeometry(.028, 16, 12).scale(1, .9, 1), finish('#d67f1e', .55), [u, .029, .1])
  // Ash fallen round the tin.
  add(w, new T.CircleGeometry(.07, 24).rotateX(-Math.PI / 2).scale(1, 1, .6), new T.MeshStandardMaterial({ color: '#9c968a', transparent: true, opacity: .4, depthWrite: false }), [2.09, .006, .095])
  grounded(w, 2.09, .09, .1, .09)
  umbrella(w, .95, 1.27)
  mop(w, .42)
}

// The bunk family's door from outside, shut while they are out: brushed oil paint, two raised panels, black with
// hands round the lock and scuffed by feet.
function shutDoor(w: T.Object3D, a: number, b: number) {
  const map = canvasMap(256, 640, c => {
    const r = random(1051)
    c.fillStyle = '#4f6258'
    c.fillRect(0, 0, 256, 640)
    for (let i = 0; i < 520; i++) { c.fillStyle = r() < .5 ? '#0000000f' : '#ffffff0d'; c.fillRect(r() * 256, r() * 640, 1 + r() * 4, 20 + r() * 110) }
    for (let i = 0; i < 700; i++) {
      c.fillStyle = r() < .75 ? `rgba(20,14,8,${r() * .55})` : `rgba(190,172,136,${r() * .6})`
      c.fillRect(r() * 256, 640 - r() ** 2.2 * 640, 1 + r() * 5, 1 + r() * 4)
    }
    // Grime where the hand goes, and the foot kicked bare.
    for (let i = 0; i < 40; i++) {
      c.fillStyle = 'rgba(24,16,8,.09)'
      c.beginPath(); c.ellipse(214 + (r() - .5) * 46, 330 + (r() - .5) * 90, 6 + r() * 24, 8 + r() * 30, 0, 0, 7); c.fill()
    }
    const foot = c.createLinearGradient(0, 640, 0, 500)
    foot.addColorStop(0, '#130c06c8'); foot.addColorStop(1, '#130c0600')
    c.fillStyle = foot
    c.fillRect(0, 500, 256, 140)
  })
  const paint = new T.MeshStandardMaterial({ map, roughness: .4, emissive: '#ffffff', emissiveMap: map, emissiveIntensity: .03 })
  const groove = finish('#26302a', .7), brass = finish('#a4843f', .35, .8), mid = (a + b) / 2, wide = b - a
  // The picture lies once over the whole door, so leaf and panels take their own part of it.
  const painted = (x: number, y: number, z: number, wider: number, tall: number, deep: number) => {
    const part = block(w, [x, y, z], [wider, tall, deep], paint), at = part.geometry.attributes.position, uv = part.geometry.attributes.uv
    for (let i = 0; i < uv.count; i++) uv.setXY(i, (x + at.getX(i) - a) / wide, (y + at.getY(i)) / 2.04)
  }
  painted(mid, 1.025, -.028, wide - .006, 2.035, .012)
  for (const [low, top] of [[.18, .86], [1.1, 1.9]]) {
    block(w, [mid, (low + top) / 2, -.021], [wide - .18, top - low, .004], groove)
    painted(mid, (low + top) / 2, -.017, wide - .24, top - low - .06, .008)
  }
  // Knob, keyhole plate and the hasp with its padlock.
  add(w, new T.CylinderGeometry(.028, .028, .006, 20).rotateX(Math.PI / 2), brass, [b - .085, 1.02, -.017])
  add(w, new T.SphereGeometry(.022, 16, 12), brass, [b - .085, 1.02, .002])
  block(w, [b - .05, 1.2, -.016], [.085, .03, .006], finish('#5c564c', .45, .8))
  add(w, new T.TorusGeometry(.016, .004, 8, 18, Math.PI), finish('#b0aca0', .3, .85), [b - .04, 1.19, -.008])
  block(w, [b - .04, 1.162, -.008], [.046, .048, .018], brass)
  sheet(w, mid, 1.58, .19, .19, -Math.PI / 4, papers.fortune, 0).position.z = -.008
}

// The iron grille the family hung outside the door: painted bars, diamond work below, rust where hands and mops
// reach. It stands proud of the frame on its own two pin hinges.
function grille(w: T.Object3D, a: number, b: number) {
  const iron = finish('#6c7568', .48, .55), rust = finish('#6a3a22', .75, .3), z = .046
  const rod = (p: [number, number], q: [number, number], radius: number, m = iron) => bar(w, [p[0], p[1], z], [q[0], q[1], z], radius, m, 8)
  for (const x of [a + .012, b - .012]) rod([x, .04], [x, 2.02], .012)
  for (const y of [.05, .72, 1.28, 2.01]) rod([a + .012, y], [b - .012, y], .011)
  const count = 9, step = (b - a - .024) / count
  for (let i = 1; i < count; i++) {
    const x = a + .012 + step * i
    rod([x, .72], [x, 2.01], .0065)
    rod([x, .05], [x, .14], .0065, rust)
  }
  for (let i = 0; i < 4; i++) {
    const x = a + .012 + (b - a - .024) * i / 4, x1 = x + (b - a - .024) / 4, m = (x + x1) / 2
    for (const [p, q] of [[[x, .43], [m, .72]], [[m, .72], [x1, .43]], [[x1, .43], [m, .14]], [[m, .14], [x, .43]]] as [number, number][][]) rod(p, q, .0055)
    rod([x, .14], [x1, .14], .0055, rust)
    add(w, new T.TorusGeometry(.034, .0045, 6, 20), iron, [m, .43, z])
  }
  // Latch plate by the lock and the pin hinges on the other side.
  block(w, [b - .07, 1.05, z + .008], [.09, .13, .006], iron)
  bar(w, [b - .1, 1.05, z + .022], [b - .045, 1.05, z + .022], .007, rust)
  for (const y of [.32, 1.75]) {
    bar(w, [a, y - .045, z], [a, y + .045, z], .015, rust)
    block(w, [a - .02, y, .026], [.035, .06, .04], iron)
  }
}

// A wire-meshed vent over the door to let the cooking heat out.
function vent(w: T.Object3D, x: number, y: number, wide: number, tall: number) {
  const wood = finish('#4c5c50', .6, 0, 'wood'), wire = finish('#4a463e', .5, .7)
  add(w, new T.PlaneGeometry(wide, tall), finish('#0d0b08', 1), [x, y, .002])
  for (const s of [-1, 1]) {
    block(w, [x + s * wide / 2, y, .012], [.032, tall + .032, .024], wood)
    block(w, [x, y + s * tall / 2, .012], [wide, .032, .024], wood)
  }
  for (let u = -wide / 2 + .03; u < wide / 2 - .02; u += .032) bar(w, [x + u, y - tall / 2, .014], [x + u, y + tall / 2, .014], .0018, wire, 5)
  for (let v = -tall / 2 + .03; v < tall / 2 - .02; v += .032) bar(w, [x - wide / 2, y + v, .016], [x + wide / 2, y + v, .016], .0018, wire, 5)
}

// West: the door of the household with the bunk.
function west(g: T.Object3D) {
  const face: Face = { from: [0, 1.12], to: [0, 0], seed: 1051, holes: [{ u: [.14, .99], h: [0, 2.05] }], marks: [
    { kind: 'hands', u: 1.04, h: 1.15, w: .14, t: .55 }, { kind: 'damp', u: 1.06, h: .2, w: .18, t: .4 }, { kind: 'soot', u: .56, h: 2.45, w: .9, t: .25 }] }
  wallFace(g, face, scheme)
  const w = onWall(g, face)
  shutDoor(w, .14, .99)
  doorFrame(w, .14, .99, 2.05, '#6a5640', 'left')
  grille(w, .15, .98)
  vent(w, .565, 2.29, .56, .2)
  // A bell push, its twin flex tacked up to the slab.
  const bakelite = finish('#2c1d14', .3)
  block(w, [1.07, 1.36, .011], [.042, .06, .022], finish('#5a442e', .6, 0, 'wood'))
  add(w, new T.CylinderGeometry(.011, .011, .012, 14).rotateX(Math.PI / 2), finish('#ddd6c2', .35), [1.07, 1.36, .027])
  cord(w, [[1.07, 1.39, .016], [1.074, 1.75, .008], [1.068, 2.15, .008], [1.072, 2.5, .008]], .0032, bakelite)
  // Greens left in a bag on the grille until someone comes home.
  cord(w, [[.3, 1.3, .05], [.3, 1.285, .07], [.3, 1.27, .068]], .0035, finish('#37312b', .5, .6))
  bag(w, [.3, 1.275, .055], '#8d6f62')
  const leaf = finish('#547238', .75)
  for (let i = 0; i < 6; i++) add(w, new T.SphereGeometry(.028, 10, 8).scale(.55, 1.6, .25), leaf, [.3 + (i - 2.5) * .02, 1.1 + i % 3 * .012, .085 + i % 2 * .008]).rotation.z = (i - 2.5) * -.2
}

export function landingWalls(g: T.Object3D) {
  east(g)
  north(g)
  south(g)
  west(g)
}

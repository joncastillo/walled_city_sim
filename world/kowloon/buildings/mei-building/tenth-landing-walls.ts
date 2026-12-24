// The four walls of the 10/F landing, in the landing's room metres (see tenth-landing.ts). Painted render laid over
// the boxes the storey's baked light was made from, which are dark here: these faces take the live bulb. Inferred.
import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { random } from '../../../../engine/objects'
import { canvasMap } from '../../../../materials/canvas-map'
import { add, bar, block, cord, doorFrame, finish, hat, onWall, windowFrame } from './flat-kit'
import { wallFace, type Face, type Scheme } from './flat-shell'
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
  block(w, [(a + b) / 2, head - .006, -deep / 2], [b - a, .012, deep], lining)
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
  paper(w, notice, 1.005, 1.56, .18, .252, -.035)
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

export function landingWalls(g: T.Object3D) {
  east(g)
  north(g)
}

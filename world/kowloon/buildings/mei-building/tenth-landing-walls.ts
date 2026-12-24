// The four walls of the 10/F landing, in the landing's room metres (see tenth-landing.ts). Painted render laid over
// the boxes the storey's baked light was made from, which are dark here: these faces take the live bulb. Inferred.
import * as T from 'three'
import { add, bar, block, finish, onWall, windowFrame } from './flat-kit'
import { wallFace, type Face, type Scheme } from './flat-shell'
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

export function landingWalls(g: T.Object3D) {
  east(g)
}

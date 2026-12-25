// The clinic's own furniture. Evidence: the herb drawer cabinet, couch drape and wall chart of the private
// reference batch (modern or undated photos), and the white fittings of the dentist's surgery (U10). Each piece
// has its back to -Z and stands on y 0, like the shared furniture.
import * as T from 'three'
import { random } from '../../../engine/objects'
import { canvasMap } from '../../../materials/canvas-map'
import { roomProps } from '../room-props'
import { tradeProps } from '../trade-props'
import { b1Part } from '../../architecture/b1-parts'
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'

type V3 = [number, number, number]
const flat = new Map<string, T.MeshStandardMaterial>()
const skin = (color: string, roughness = .7, metalness = 0) => {
  const key = color + roughness + metalness
  if (!flat.has(key)) flat.set(key, new T.MeshStandardMaterial({ color, roughness, metalness }))
  return flat.get(key)!
}
const enamel = () => skin('#d6d3c4', .35)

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

// The couch with its drape and towel is modelled in Blender (tools-project/blender/b1/couch.py).
function couch() {
  const { g, box } = piece()
  if (!b1Part(g, 'couch')) box([0, .37, 0], [1.78, .74, .71], skin('#5a3a2c', .6))
  return g
}

// The apothecary cabinet is modelled in Blender (tools-project/blender/b1/herb-cabinet.py). Here are its jars, and a
// plain block where the mesh is not loaded, as in the walking check.
function herbCabinet() {
  const { g, box, drum } = piece()
  if (!b1Part(g, 'herb-cabinet')) box([0, .607, -.012], [.85, 1.214, .39], skin('#1c1411', .34))
  // The jars are modelled with the other small things (tools-project/blender/b1/clinic-small.py).
  b1Part(g, 'cabinet-jars')
  return g
}

// The shelving and glazed case are modelled in Blender (tools-project/blender/b1/medcab.py).
function medcab() {
  const { g, box } = piece()
  if (!b1Part(g, 'medcab')) box([0, 1.615, .11], [.9, 1.13, .21], skin('#a89d7c', .55))
  return g
}

function needleTray() {
  const { g, box } = piece()
  if (!b1Part(g, 'needlecart')) box([0, .4, 0], [.46, .8, .36], enamel())
  b1Part(g, 'needles')
  return g
}

// The desk, the things on it and its bottles are modelled in Blender (tools-project/blender/b1/clinic-furniture.py).
function desk() {
  const { g, box } = piece()
  if (!b1Part(g, 'consultdesk')) box([0, .39, 0], [1.05, .78, .56], lacquer())
  b1Part(g, 'desk-things')
  b1Part(g, 'desk-bottles')
  return g
}

// The examining table with leg rests is modelled in Blender (tools-project/blender/b1/theatre.py).
function gynotable() {
  const { g, box } = piece()
  if (!b1Part(g, 'gyno-table')) box([0, .79, -.17], [.6, .08, 1.14], skin('#2c2b29', .6))
  // The sheet is draped over the patient's pose, from the chest to below the knees.
  b1Part(g, 'gyno-sheet')
  return g
}

// A part of the room modelled in Blender, or the shared prop where it is not loaded.
const modelled = (part: string, stand?: string) => () => {
  const { g } = piece()
  if (b1Part(g, part) || !stand) return g
  return roomProps.get(stand)?.clone() ?? tradeProps.get(stand)?.clone() ?? g
}

// The acupoint wall chart, after the photographed one: a back view, half skeleton and half channels, with ear,
// head, hand and foot insets, on browned paper in a thin metal frame.
// The framed chart is modelled in Blender (tools-project/blender/b1/bodychart.py); a plain board stands in without it.
function chart() {
  const { g, box } = piece()
  if (!b1Part(g, 'bodychart')) box([0, 1.55, .01], [.474, .898, .02], skin('#d9caa2', .5))
  return g
}

// Where each hung thing sits on the wall: [x, y of its middle, width, height], as modelled by
// tools-project/blender/b1/clinic-small.py. The nail stands .04 above a frame and .03 above the calendar.
type Hung = [x: number, y: number, w: number, h: number]
const calendarAt: Hung = [.02, 1.66, .215, .36], certificateAt: Hung = [-.27, 1.6, .23, .185]
const photosAt: Hung[] = [[.3, 1.86, .2, .25], [.34, 1.55, .25, .175]]

// The marks a hung thing leaves on paint: its shade, deepest below, the dust caught along its foot, and rust
// weeping from the nail. The canvas is the thing's own size with a margin of a quarter all round.
let marked: T.Material | undefined
function wallMark() {
  if (marked) return marked
  const map = canvasMap(192, 192, c => {
    const r = random(1989)
    for (let i = 0; i < 12; i++) {
      c.fillStyle = 'rgba(34,22,14,.035)'
      c.fillRect(32 - i, 32 + i * .5, 128 + i * 2, 128 + i * .9)
    }
    for (let i = 0; i < 500; i++) {
      c.fillStyle = `rgba(48,32,18,${.08 + r() * .22})`
      c.fillRect(30 + r() * 132, 160 + r() * r() * 16, 1 + r() * 3, 1 + r() * 2)
    }
    for (let i = 0; i < 40; i++) {
      c.fillStyle = `rgba(112,58,22,${.3 * (1 - i / 40)})`
      c.fillRect(95 + Math.sin(i * .4) * 1.5, 4 + i, 1 + r() * 2.5, 2)
    }
  })
  return marked = new T.MeshBasicMaterial({ map, transparent: true, depthWrite: false })
}

function markWall(g: T.Group, hung: Hung[]) {
  for (const [x, y, w, h] of hung) {
    const mark = new T.Mesh(new T.PlaneGeometry(w * 1.5, h * 1.5), wallMark())
    // Just proud of the wall finish, which some rooms lay 3 mm in front of the wall's face.
    mark.position.set(x, y, .0038)
    mark.userData.excludeFromBake = true
    g.add(mark)
  }
}

// The tear-off calendar and the framed pictures over the herb cabinet.
function bits() {
  const { g } = piece()
  const calendar = b1Part(g, 'calendar'), pictures = b1Part(g, 'portraits')
  if (calendar) markWall(g, [calendarAt])
  if (pictures) markWall(g, [certificateAt, ...photosAt])
  return g
}

// Drops the triangles of every mesh under `root` whose middle lies left of x = 0.
function keepRightOfMiddle(root: T.Object3D) {
  root.updateMatrixWorld(true)
  const corner = new T.Vector3()
  root.traverse(o => {
    if (!(o instanceof T.Mesh)) return
    const whole = o.geometry as T.BufferGeometry, points = whole.attributes.position, index = whole.index
    const kept: number[] = []
    for (let i = 0; i < (index?.count ?? points.count); i += 3) {
      const face = [0, 1, 2].map(k => index ? index.getX(i + k) : i + k)
      const x = face.reduce((sum, v) => sum + corner.fromBufferAttribute(points, v).applyMatrix4(o.matrixWorld).x, 0)
      if (x > 0) kept.push(...face)
    }
    const part = whole.clone()
    part.setIndex(kept)
    o.geometry = part.toNonIndexed()
  })
}

// Mei's family's two photographs: the pictures above without the doctor's certificate, which hangs left of the
// middle, and without the calendar, as her home has its own. Which pictures the family had is not recorded.
function familyFrames() {
  const { g } = piece()
  if (!b1Part(g, 'portraits')) return g
  keepRightOfMiddle(g)
  markWall(g, photosAt)
  return g
}

// The doctor's coat and a towel on their pegs.
function coat() {
  const { g } = piece()
  if (b1Part(g, 'coat')) return g
  return roomProps.get('coat')?.clone() ?? g
}
export const clinicProps: Record<string, () => T.Object3D> = {
  gynotable, trayforceps: modelled('tray-forceps'),
  clinicBits: bits, meiFrames: familyFrames, clinicCoat: coat,
  clinicStool: modelled('stool', 'stool'), clinicChair: modelled('swivelchair', 'swivelchair'), clinicWashstand: modelled('washstand', 'washstand'),
  clinicClock: modelled('wallclock', 'wallclock'), clinicFan: modelled('ceilfan', 'ceilfan'),
  clinicEastWindow: modelled('east-window'), clinicSouthWindow: modelled('south-window'),
  clinicCouch: couch, herbCabinet, clinicMedcab: medcab, needleCart: needleTray, clinicDesk: desk, meridianChart: chart,
}

// What is fixed in the 7/F operating room: the floor drain the room is hosed into, surface conduit to the lamps and
// tubes, and the switch board by the door. Added after the building is lit, so no baked mesh moves. All inferred.
import * as T from 'three'
import { about } from '../../../../engine/tag'
import { flat, Parts, type XYZ } from '../../../../components/props/parts'
import { glass, lifted } from '../../../../components/household/theatre/finishes'
import { bottle } from '../../../../components/household/theatre/instruments'
import calendar from '../../../../components/household/theatre/pharmacy-calendar.webp'
import { doorHead } from './rooms/module'
import { doorway, floorPlan } from './layout'
import { alcove } from './rooms/alcove'
import { theatreRoom } from './theatre-room'

const iron = () => flat('#3b332a', .55, .6), rusty = () => flat('#6e4326', .85, .2), paint = () => lifted(flat('#8d8c80', .5, .35), .22)
const bakelite = () => lifted(flat('#4a2c1c', .3), .3), teak = () => lifted(flat('#7a5030', .55), .2), ivory = () => lifted(flat('#d8cfb2', .4), .2)
const joinery = () => lifted(flat('#5f776a', .45), .2)

// The timber lining and architrave of the doorway to the landing, rubbed pale where shoulders pass.
function doorframe(p: Parts, face: number, floor: number, from: number, to: number) {
  const top = floor + doorHead
  for (const [z, s] of [[from, -1], [to, 1]]) {
    p.box(joinery(), [.018, doorHead + .06, .062], [face - .009, floor + (doorHead + .06) / 2, z + s * .029], .004)
    // The lining runs through the thickness of the partition.
    p.box(joinery(), [.1, doorHead, .014], [face + .05, floor + doorHead / 2, z - s * .006], .002)
    p.box(rusty(), [.004, .09, .012], [face - .019, floor + 1.02, z + s * .02], .001)
  }
  p.box(joinery(), [.018, .062, to - from + .12], [face - .009, top + .029, (from + to) / 2], .004)
  p.box(joinery(), [.1, .014, to - from], [face + .05, top - .006, (from + to) / 2], .002)
  // Three butt hinges where the leaf hangs.
  for (const y of [.25, 1.05, 1.8]) p.bar(iron(), [face - .016, floor + y - .05, from + .012], [face - .016, floor + y + .05, from + .012], .008)
}

// The timber casement of the window to the light well, outside its bars: one leaf shut, one swung in.
function casement(p: Parts, wall: number, floor: number, from: number, to: number, sill: number, head: number) {
  const wood = joinery(), low = floor + sill, high = floor + head, tall = high - low, half = (to - from) / 2
  for (const x of [from, to]) p.box(wood, [.045, tall + .05, .03], [x, low + tall / 2, wall + .012], .003)
  p.box(wood, [to - from + .09, .045, .03], [(from + to) / 2, high + .012, wall + .012], .003)
  // A cement sill, proud of the wall and streaked where rain has come in.
  p.box(lifted(flat('#8f8b7d', .9), .08), [to - from + .14, .045, .11], [(from + to) / 2, low - .022, wall + .03], .008)
  const pane = glass('#8fa79c', .42)
  // A leaf, hinged at x = hinge and turned by 'swing' into the room.
  const leaf = (hinge: number, way: number, swing: number) => {
    const at = (along: number, y: number): XYZ => [hinge + way * Math.cos(swing) * along, y, wall + .024 + Math.sin(swing) * along]
    for (const u of [.02, half - .02]) p.bar(wood, at(u, low + .02), at(u, high - .03), .018, .018, 4)
    for (const y of [low + .025, low + tall * .55, high - .03]) p.bar(wood, at(.02, y), at(half - .02, y), .016, .016, 4)
    const glassPane = new T.PlaneGeometry(half - .05, tall - .08).rotateY(-way * swing)
    p.add(pane, glassPane, at(half / 2, low + tall / 2))
    p.ball(lifted(flat('#9a8350', .32, .8), .2), [.02, .02, .02], at(half - .02, low + tall * .45), 8)
    for (const y of [low + .12, high - .14]) p.bar(iron(), [hinge, y, wall + .03], [hinge, y + .06, wall + .03], .007)
  }
  leaf(from + .022, 1, 0)
  leaf(to - .022, -1, 1.25)
}

// A plate glass shelf over the hand basin with the disinfectant, spirit and a nail brush.
function scrubShelf(p: Parts, face: number, y: number, z: number) {
  p.add(glass('#b8cfc6', .45), new T.BoxGeometry(.13, .008, .42), [face - .068, y, z])
  for (const s of [-.18, .18]) {
    p.box(lifted(flat('#9a8350', .32, .8), .2), [.006, .06, .018], [face - .003, y - .02, z + s], .002)
    p.bar(lifted(flat('#9a8350', .32, .8), .2), [face - .004, y - .04, z + s], [face - .11, y - .006, z + s], .004)
  }
  bottle(p, [face - .065, y + .004, z - .13], '消毒藥水', .032, .15, '#5a2e0c')
  bottle(p, [face - .06, y + .004, z - .04], '火酒', .027, .125, '#a9c4b8')
  bottle(p, [face - .072, y + .004, z + .035], '紅藥水', .02, .08, '#6d241c')
  p.box(teak(), [.05, .02, .1], [face - .065, y + .034, z + .13], .006)
  p.box(ivory(), [.042, .022, .088], [face - .065, y + .014, z + .13], .002)
}

// The give-away calendar on its nail, the sheet bellied away from the wall toward the foot.
let printed: T.Material | undefined
function hungCalendar(g: T.Object3D, face: number, y: number, z: number) {
  if (!printed) {
    const map = new T.TextureLoader().load(calendar)
    map.colorSpace = T.SRGBColorSpace
    map.anisotropy = 8
    printed = new T.MeshStandardMaterial({ map, roughness: .85, emissive: '#2c2a24', emissiveMap: map })
  }
  const sheet = new T.PlaneGeometry(.34, .5, 8, 16), at = sheet.attributes.position
  for (let i = 0; i < at.count; i++) {
    const down = .5 - at.getY(i) / .5
    at.setZ(i, .004 + down * down * (.012 + Math.max(0, at.getX(i)) * .09))
  }
  sheet.computeVertexNormals()
  const page = new T.Mesh(sheet, printed)
  page.rotation.y = -Math.PI / 2
  page.position.set(face, y, z)
  g.add(page)
}

function drain(p: Parts, x: number, y: number, z: number) {
  // The dark under the grate, its sunk frame and the bars across.
  p.add(flat('#070605', 1), new T.PlaneGeometry(.15, .15).rotateX(-Math.PI / 2), [x, y + .0015, z])
  for (const s of [-1, 1]) {
    p.box(iron(), [.19, .006, .022], [x, y + .003, z + s * .086], .002)
    p.box(iron(), [.022, .006, .15], [x + s * .084, y + .003, z], .002)
    for (const t of [-1, 1]) p.ball(rusty(), [.009, .004, .009], [x + s * .084, y + .0065, z + t * .086], 8)
  }
  for (let i = -3; i <= 3; i++) p.box(i % 3 ? iron() : rusty(), [.009, .005, .152], [x + i * .022, y + .003, z], .0015)
  p.box(iron(), [.15, .004, .008], [x, y + .0025, z], .001)
  // Lint and hair caught across one corner.
  for (let i = 0; i < 7; i++) p.cord(flat('#2a241c', 1), [[x - .06 + i * .006, y + .007, z + .07], [x - .02 - i * .004, y + .008, z + .035 + i * .004], [x - .045 + i * .009, y + .0065, z + .005]], .0007)
}

// A run of conduit through its corners, a saddle every half metre and a bend box where it turns.
function conduit(p: Parts, points: XYZ[]) {
  for (let i = 0; i < points.length - 1; i++) {
    const a = new T.Vector3(...points[i]), b = new T.Vector3(...points[i + 1]), long = a.distanceTo(b)
    p.bar(paint(), points[i], points[i + 1], .009)
    const along = b.clone().sub(a).normalize(), upright = Math.abs(along.y) > .9
    for (let d = .22; d < long - .1; d += .5) {
      const at = a.clone().addScaledVector(along, d)
      p.box(rusty(), upright ? [.006, .014, .04] : [Math.abs(along.x) > .5 ? .014 : .044, .006, Math.abs(along.x) > .5 ? .044 : .014], at.toArray(), .001)
    }
  }
  for (const [x, y, z] of points.slice(1, -1)) p.add(paint(), new T.CylinderGeometry(.03, .03, .028, 14), [x, y, z])
}

export function theatreFittings(parent: T.Object3D) {
  const room = theatreRoom()
  if (!room) return
  const { main: { west, east, north }, floor, ceiling } = room, p = new Parts()
  const x = (v: number) => west + v, z = (v: number) => north + v
  drain(p, x(2.08), floor, z(3.45))
  // Along the ceiling from a box over the switch: one run to the lamps and one to the tubes.
  const up = ceiling - .012, wall = east - .012
  conduit(p, [[wall, floor + 1.47, z(1.34)], [wall, up, z(1.34)], [x(2.45), up, z(1.34)], [x(2.45), up, z(1.5)], [x(1.9), up, z(1.5)]])
  conduit(p, [[x(2.45), up, z(1.5)], [x(2.45), up, z(2.3)], [x(1.4), up, z(2.3)]])
  conduit(p, [[x(2.45), up, z(2.3)], [x(2.45), up, z(3.15)], [x(1.4), up, z(3.15)]])
  conduit(p, [[x(2.45), up, z(3.15)], [x(2.45), up, z(4.2)], [x(1.9), up, z(4.2)]])
  // The teak board with two round switches, and a socket below it with the steriliser's flex hung up.
  const face = east - .018, y = floor + 1.36
  p.box(teak(), [.018, .22, .15], [east - .009, y, z(1.34)], .004)
  for (const s of [-.035, .035]) {
    p.add(bakelite(), new T.CylinderGeometry(.028, .032, .022, 20).rotateZ(Math.PI / 2), [face - .01, y + .035, z(1.34) + s])
    p.bar(ivory(), [face - .02, y + .035, z(1.34) + s], [face - .038, y + .048, z(1.34) + s], .004, .005)
  }
  p.box(ivory(), [.012, .068, .068], [face - .005, y - .058, z(1.34)], .006)
  for (const [dy, dz] of [[.012, 0], [-.01, -.012], [-.01, .012]]) p.add(flat('#14100c', .9), new T.CircleGeometry(.0042, 10).rotateY(-Math.PI / 2), [face - .0115, y - .058 + dy, z(1.34) + dz])
  const door = doorway(floorPlan(7).find(q => q.name === 'Operating room' && q.room !== alcove)!)
  doorframe(p, east, floor, door.north, door.south)
  scrubShelf(p, east, floor + 1.5, z(2))
  p.bar(iron(), [east, floor + 2.14, z(2.6)], [east - .016, floor + 2.145, z(2.6)], .004)
  for (const s of [-.11, .11]) p.cord(flat('#3a342c', .8), [[east - .014, floor + 2.145, z(2.6)], [east - .008, floor + 2.11, z(2.6) + s]], .0012)
  casement(p, room.back.north, floor, west + .9, west + 1.9, 1.2, 2.1)
  const g = p.group()
  hungCalendar(g, east - .002, floor + 1.86, z(2.6))
  g.traverse(o => { o.userData.excludeFromBake = true; if (o instanceof T.Mesh) o.receiveShadow = true })
  about(parent, 'home-walls', () => parent.add(g))
}

// What is fixed in the 7/F operating room: the floor drain the room is hosed into, surface conduit to the lamps and
// tubes, and the switch board by the door. Added after the building is lit, so no baked mesh moves. All inferred.
import * as T from 'three'
import { about } from '../../../../../engine/tag'
import { flat, Parts, type XYZ } from '../../../../components/props/parts'
import { glass, lifted } from '../../../../components/household/theatre/finishes'
import { bottle } from '../../../../components/household/theatre/instruments'
import calendar from '../../../../components/household/theatre/pharmacy-calendar.webp'
import { doorHead } from './rooms/module'
import { doorway, floorPlan } from './layout'
import { alcove } from './rooms/alcove'
import { theatreRoom } from './theatre-room'
import { irrigator, joinery, theatreWindows } from './theatre-windows'
import { ceilingBox, conduit } from './theatre-conduit'
import { ceilingFlakes } from './theatre-flakes'

const iron = () => flat('#3b332a', .55, .6), rusty = () => flat('#6e4326', .85, .2)
const bakelite = () => lifted(flat('#4a2c1c', .3), .3), teak = () => lifted(flat('#7a5030', .55), .2), ivory = () => lifted(flat('#d8cfb2', .4), .2)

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

// The water supply to the two basins of the west wall: galvanised pipe clipped low along the tiles, a riser and a
// brass stop tap behind each pedestal, and the feed coming down the north end from the tank on the roof.
function supply(p: Parts, wall: number, floor: number, ceiling: number, from: number, sinks: number[]) {
  const pipe = lifted(flat('#8a8f88', .45, .55), .14), brass = lifted(flat('#9a8350', .32, .8), .18), x = wall + .02, y = floor + .34
  const end = sinks[sinks.length - 1]
  p.bar(pipe, [x, ceiling, from], [x, y, from], .013)
  p.bar(pipe, [x, y, from], [x, y, end], .013)
  const joint = (at: XYZ) => p.ball(rusty(), [.036, .036, .036], at, 10)
  joint([x, y, from])
  for (const z of sinks) {
    joint([x, y, z])
    p.bar(pipe, [x, y, z], [x, floor + .7, z], .011)
    p.bar(brass, [x, floor + .47, z], [x, floor + .53, z], .019)
    p.bar(brass, [x, floor + .5, z], [x + .045, floor + .5, z], .006)
    p.add(brass, new T.TorusGeometry(.022, .0045, 6, 16).rotateY(Math.PI / 2), [x + .048, floor + .5, z])
  }
  for (let z = from + .3; z < end; z += .62) p.box(rusty(), [.012, .038, .016], [wall + .014, y, z], .002)
  for (let h = floor + .7; h < ceiling - .2; h += .55) p.box(rusty(), [.012, .016, .038], [wall + .014, h, from], .002)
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

// Where the lamps and tubes hang (rooms/operating-room), from the room's north-west corner. The trunk keeps west
// of the washroom, which stands in the south-east corner.
const trunk = 1.95, riser = 1.34, lampPlates = [[1.35, 1.75], [1.35, 3.7]], tubeRoses = [[2.252, 1.488], [1.852, 4.188]]

function ceilingRuns(p: Parts, { main: { west, east, north }, floor, ceiling }: NonNullable<ReturnType<typeof theatreRoom>>) {
  const x = (v: number) => west + v, z = (v: number) => north + v
  const up = ceiling - .012, wall = east - .012, above: XYZ = [0, 1, 0]
  // Up the wall from the switch board, then west and south along the ceiling.
  conduit(p, [[wall, floor + 1.47, z(riser)], [wall, up, z(riser)], [x(trunk), up, z(riser)], [x(trunk), up, z(tubeRoses[1][1])]], [[1, 0, 0], above, above])
  // A branch to each lamp's board and each tube's eastern rose.
  for (const [to, at] of lampPlates) {
    conduit(p, [[x(trunk), up, z(at)], [x(to) + .1115, up, z(at)]], [above])
    ceilingBox(p, [x(trunk), up, z(at)])
  }
  for (const [to, at] of tubeRoses) {
    conduit(p, [[x(trunk), up, z(at)], [x(to) + (x(to) < x(trunk) ? .027 : -.027), up, z(at)]], [above])
    ceilingBox(p, [x(trunk), up, z(at)])
  }
}

// Paint hangs only clear of the walls, the washroom, the conduit and everything fixed to the ceiling.
function peeling({ main, back, floor, ceiling, washroom }: NonNullable<ReturnType<typeof theatreRoom>>) {
  const fittings = [...lampPlates.map(([x, z]) => [x, z, .2]), ...tubeRoses.flatMap(([x, z]) => [[x, z, .07], [x - .9, z, .07]])]
  const clear = (x: number, z: number) => {
    const u = x - main.west, v = z - main.north, east = v < 0 ? back.east : main.east
    if (x < main.west + .05 || x > east - .05 || z < back.north + .05 || z > main.south - .05) return false
    if (x > washroom.west - .05 && z > washroom.north - .05) return false
    if (Math.abs(u - trunk) < .06 && v > riser - .05) return false
    if ([riser, ...[...lampPlates, ...tubeRoses].map(([, z]) => z)].some(run => Math.abs(v - run) < .06 && u > 1.3)) return false
    return fittings.every(([a, b, far]) => Math.hypot(u - a, v - b) > far)
  }
  return ceilingFlakes([main.west, main.east, back.north, main.south], ceiling, clear)
}

export function theatreFittings(parent: T.Object3D) {
  const room = theatreRoom()
  if (!room) return
  const { main: { west, east, north }, floor, ceiling } = room, p = new Parts()
  const x = (v: number) => west + v, z = (v: number) => north + v
  drain(p, x(2.08), floor, z(3.45))
  ceilingRuns(p, room)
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
  supply(p, west, floor, ceiling, z(.66), [z(1.2), z(4.6)])
  irrigator(p, x(.42), floor + 1.93, room.main.south)
  const g = p.group()
  g.add(...theatreWindows(room), peeling(room))
  hungCalendar(g, east - .002, floor + 1.86, z(2.6))
  g.traverse(o => { o.userData.excludeFromBake = true; if (o instanceof T.Mesh) o.receiveShadow = true })
  about(parent, 'home-walls', () => parent.add(g))
}

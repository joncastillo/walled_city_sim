// What is fixed in the 7/F operating room: the floor drain the room is hosed into, surface conduit to the lamps and
// tubes, and the switch board by the door. Added after the building is lit, so no baked mesh moves. All inferred.
import * as T from 'three'
import { about } from '../../../../engine/tag'
import { flat, Parts, type XYZ } from '../../../../components/props/parts'
import { theatreRoom } from './theatre-room'

const iron = () => flat('#3b332a', .55, .6), rusty = () => flat('#6e4326', .85, .2), paint = () => flat('#8d8c80', .5, .35)
const bakelite = () => flat('#4a2c1c', .3), teak = () => flat('#5d3b22', .55), ivory = () => flat('#d8cfb2', .4)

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
  const g = p.group()
  g.traverse(o => { o.userData.excludeFromBake = true; if (o instanceof T.Mesh) o.receiveShadow = true })
  about(parent, 'home-walls', () => parent.add(g))
}

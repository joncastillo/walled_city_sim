// The two at city2's wrapping bench: a girl on a stool who keeps wrapping and looks round at whoever is in the
// lane, and a woman standing beyond her twisting a paper round a piece with a bent brass tool. Both face the
// wall at +x of their own frame, as the bench does. Call loadPeople(true) first.
import * as T from 'three'
import { person, type Person } from '.'
import { wrapSweets } from './wrap-sweets'
import { wrappingClothes, seatCloth } from './wrapper-clothes'
import { onDraw } from '../room-people/live'
import { hand, handTurn, plant } from './pose'
import { describe, onlyBody } from '../../../../engine/entities'

const ease = (t: number) => { const c = Math.min(1, Math.max(0, t)); return c * c * (3 - 2 * c) }
const paper = new T.MeshStandardMaterial({ color: '#efd9d4', emissive: '#3a2c2a', roughness: .5 })
const brass = new T.MeshStandardMaterial({ color: '#d0aa50', metalness: .8, roughness: .28 })

function figure(who: 'mei' | 'clerk', what: string, size: number, clothes: Parameters<typeof person>[1], x: number, z: number, yaw: number) {
  const g = new T.Group(), self = person(who, clothes)
  self.model.position.set(x, 0, z)
  self.model.scale.setScalar(size)
  self.model.rotation.y = yaw
  g.add(self.model)
  onlyBody(self.model)
  describe(g, 'person', what)
  return { g, self }
}

// Short permed hair: tight curls massed over the crown, sides and nape, clear of the face. The head faces -Z.
function perm(head: T.Object3D) {
  const curl = new T.TorusGeometry(.0065, .0028, 5, 9), hair = new T.MeshStandardMaterial({ color: '#0e0b0a', roughness: .6 })
  const count = 1100, mesh = new T.InstancedMesh(curl, hair, count), o = new T.Object3D(), way = new T.Vector3()
  let seed = 11, made = 0
  const r = () => (seed = (seed * 16807) % 2147483647) / 2147483647
  while (made < count) {
    way.set(r() * 2 - 1, r() * 2 - 1, r() * 2 - 1)
    const l = way.length()
    if (l > 1 || l < .2) continue
    way.divideScalar(l)
    // Nothing over the face or under the jaw.
    if (way.y < -.45 || way.z < -.25 && way.y < .62 || Math.abs(way.x) > .7 && way.y < .15 && way.z < .35) continue
    o.position.set(way.x * .088, .085 + way.y * .1, .008 + way.z * .1)
    o.rotation.set(r() * 3, r() * 3, r() * 3)
    o.scale.setScalar(.8 + r() * .6)
    o.updateMatrix()
    mesh.setMatrixAt(made++, o.matrix)
  }
  mesh.computeBoundingSphere()
  head.add(mesh)
}

// World places and hand turns from the figure's own frame.
function frame(g: T.Object3D) {
  const q = new T.Quaternion()
  return {
    at: (x: number, y: number, z: number, out = new T.Vector3()) => g.localToWorld(out.set(x, y, z)),
    turn: (side: 'L' | 'R', fingers: T.Vector3Tuple, palm: T.Vector3Tuple) => {
      g.getWorldQuaternion(q)
      return handTurn(side, new T.Vector3(...fingers).applyQuaternion(q), new T.Vector3(...palm).applyQuaternion(q))
    },
    yaw: () => new T.Euler().setFromQuaternion(g.getWorldQuaternion(q), 'YXZ').y,
  }
}

// seat: the height of her stool. reach and high: where her hands work, ahead of her and above the floor. The
// defaults fit the .62 m bench of packing-wrappers.ts.
export function wrappingGirl({ seat = .4, reach = .31, high = .725 } = {}) {
  const x = -.026, z = .04
  const outfit = { top: '#eeece4', bottom: '#e6e4dc', face: 'wrapping-girl' } as const
  const { g, self } = figure('mei', 'girl wrapping sweets', 1.01, outfit, x, z, -Math.PI / 2)
  const { bones } = self, { at, yaw } = frame(g)
  bones.head.scale.set(1.01, .99, 1)
  g.updateMatrixWorld(true)
  const clothes = wrappingClothes(self)
  const ankle = .064
  const task = wrapSweets(g, self, reach, high, z)
  const target = new T.Vector3()
  onDraw(g, (time, dt) => {
    // She pauses mid-fold to look into the lane once every three sweets.
    const cycle = 5.1, pause = 2.2, beat = (time + .14) % (cycle * 3 + pause)
    const glance = ease(beat / .78) * ease((2.23 - beat) / .7)
    const work = Math.max(0, beat - pause) + 2.16
    const phase = (work % cycle) / cycle, arc = Math.sin(phase * Math.PI * 2)
    const drop = ease((phase - .68) / .18) * ease((1 - phase) / .133)
    const shift = .5 + .5 * Math.cos(phase * Math.PI * 2)
    const breath = Math.sin(time * 1.61)
    bones.hips.position.y = seat + .098
    bones.torso.rotation.set(-.243 - .12 * shift + .116 * glance + .012 * breath, -.305 * glance + .24 * drop, -.056 * drop)
    bones.neck.rotation.set(-.116 + .1 * glance, -.363 * glance + .112 * drop, -.016 * arc)
    bones.head.rotation.set(-.316 + .405 * glance + .029 * arc, -.701 * glance + .16 * drop, -.052 * glance)
    g.updateMatrixWorld(true)
    plant(bones, 'L', at(x + .3, ankle, z - .11, target), yaw() - Math.PI / 2)
    plant(bones, 'R', at(x + .24, ankle, z + .09, target), yaw() - Math.PI / 2 - .2)
    task(phase, arc)
    self.aim.set(.0011 * arc + .0027 * drop, -.0043 * (1 - glance))
    clothes(dt)
    self.update(time, dt)
  })
  seatCloth(self, g, seat)
  return g
}

function woman() {
  const x = -.01, z = -.72
  const { g, self } = figure('clerk', 'woman wrapping sweets', .98, { jacket: '#aeadce', bottom: '#34508c', shoes: '#1a1614', face: 'wrapping-woman' }, x, z, -2.0)
  const { bones } = self, { at, turn } = frame(g)
  perm(bones.head)
  const piece = new T.Mesh(new T.IcosahedronGeometry(.018, 1), paper)
  const tool = new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3(
    [[-.085, 0, 0], [-.02, .006, 0], [.025, .002, 0], [.05, -.014, 0], [.046, -.032, 0]].map(p => new T.Vector3(...p))), 24, .0046, 7), brass)
  const stud = new T.Mesh(new T.SphereGeometry(.0045, 10, 8), new T.MeshStandardMaterial({ color: '#efe6cc', metalness: .5, roughness: .2 }))
  g.add(piece, tool)
  g.updateMatrixWorld(true)
  // The stud in the lobe on the side the lane sees.
  bones.head.add(stud)
  bones.head.worldToLocal(stud.position.copy(bones.head.getWorldPosition(new T.Vector3())).add(new T.Vector3(.0, .062, -.005)))
  stud.position.x += .098
  const L = new T.Vector3(), R = new T.Vector3()
  onDraw(g, (time, dt) => {
    bones.torso.rotation.set(-.2 + .012 * Math.sin(time * 1.4), 0, 0)
    bones.neck.rotation.set(-.16, 0, 0)
    bones.head.rotation.set(-.3 + .04 * Math.sin(time * .6), .06 * Math.sin(time * .37), 0)
    g.updateMatrixWorld(true)
    // A twist of the wrist every second or so, then the piece is dropped and another taken.
    const t = time % 3.1, twirl = Math.sin(t * 9) * ease(t / .3) * ease((1.8 - t) / .3)
    at(.29, .925, -.565, L)
    at(.265 + .006 * twirl, .935, -.66 + .006 * twirl, R)
    hand(bones, 'L', L, turn('L', [.75, -.25, .6], [.1, -.85, -.5]), .7)
    hand(bones, 'R', R, turn('R', [.95, -.25, .15], [0, -.3 + .35 * twirl, .95]), .8)
    self.close('L', .6)
    self.close('R', .7)
    // The tool in the near hand, its bent end over the piece held in the other.
    tool.position.copy(g.worldToLocal(L)).y += .022
    tool.rotation.set(.3 * twirl, 2.1, -.25)
    piece.position.copy(g.worldToLocal(R)).y += .012
    self.update(time, dt)
  })
  return g
}

export function wrappersCrew() {
  return [wrappingGirl(), woman()]
}

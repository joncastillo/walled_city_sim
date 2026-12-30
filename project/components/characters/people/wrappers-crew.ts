// The two at city2's wrapping bench: a girl on a stool who keeps wrapping and looks round at whoever is in the
// lane, and a woman standing beyond her twisting a paper round a piece with a bent brass tool. Both face the
// wall at +x of their own frame, as the bench does. Call loadPeople(true) first.
import * as T from 'three'
import { person } from '.'
import { shortPerm } from './short-perm'
import { wrapSweets } from './wrap-sweets'
import { wrappingClothes, seatCloth } from './wrapper-clothes'
import { onDraw } from '../room-people/live'
import { plant } from './pose'
import { twistSweet } from './twist-sweet'
import { describe, onlyBody } from '../../../../engine/entities'

const ease = (t: number) => { const c = Math.min(1, Math.max(0, t)); return c * c * (3 - 2 * c) }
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

// World places and hand turns from the figure's own frame.
function frame(g: T.Object3D) {
  const q = new T.Quaternion()
  return {
    at: (x: number, y: number, z: number, out = new T.Vector3()) => g.localToWorld(out.set(x, y, z)),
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
  const { g, self } = figure('clerk', 'woman wrapping sweets', .98, { jacket: '#8786a4', bottom: '#34508c', shoes: '#1a1614', face: 'wrapping-woman' }, x, z, -2.0)
  const { bones } = self
  self.model.position.y = .0057
  shortPerm(self.model, bones)
  const twist = twistSweet(self)
  onDraw(g, (time, dt) => {
    bones.torso.rotation.set(-.165 + .012 * Math.sin(time * 1.4), 0, 0)
    bones.neck.rotation.set(-.11, 0, 0)
    g.updateMatrixWorld(true)
    const inspect = twist(time)
    bones.head.rotation.set(-.34 + .062 * inspect + .017 * Math.sin(time * 1.7), -.056 + .035 * inspect, -.034 * inspect)
    self.aim.set(.0008 * inspect, -.0104 + .003 * inspect)
    self.update(time, dt)
  })
  return g
}

export function wrappersCrew() {
  return [wrappingGirl(), woman()]
}

// The people of the packing shop. Two women at the table fill clear bags from the heap, shake them down,
// press them shut and stack them, and turn to talk. Two men by the ladder take turns explaining and
// listening. A third stoops over the sacks at the back and straightens now and then to ease their back.
import * as T from 'three'
import { living } from '../room-people/live'
import { handsOf, rod } from '../room-people/seated'
import type { Clip } from './clip'
import type { PersonName } from '.'
import packA from './pack-a-motion.json'
import packB from './pack-b-motion.json'
import ladderA from './ladder-a-motion.json'
import ladderB from './ladder-b-motion.json'
import stoop from './stoop-motion.json'
import stoopPlan from './stoop-plan.json'

const ease = (t: number) => { const c = Math.min(1, Math.max(0, t)); return c * c * (3 - 2 * c) }
const film = new T.MeshStandardMaterial({ color: '#e4ddd2', roughness: .25, transparent: true, opacity: .8 })
const filled = new T.MeshStandardMaterial({ color: '#b8452a', roughness: .6 })
const card = new T.MeshStandardMaterial({ color: '#f2e6c4', roughness: .85 }), print = new T.MeshStandardMaterial({ color: '#8f1f16', roughness: .8 })
const seatWood = new T.MeshStandardMaterial({ color: '#6a4a2c', roughness: .85 })

type Living = ReturnType<typeof living>

// Breathe, move the mouth while talking, close the hands and pose.
function settle({ self, face }: Living, time: number, dt: number, left: number, right: number, speaking: boolean, laugh = 0) {
  self.close('L', left)
  self.close('R', right)
  self.bones.torso.rotateX(.016 * Math.sin(time * 1.4) + .07 * laugh * Math.sin(time * 12))
  self.update(time, dt, laugh)
  face({ aa: .45 * Math.max(laugh, speaking ? Math.max(0, Math.sin(time * 9) * Math.sin(time * 2.3 + 1)) : 0) })
}

// A woolly sleeve over one arm, carried on its bones: the shared woman wears a sleeveless top.
export function sleeves({ self }: Living, color: string, short = false) {
  const wool = new T.MeshStandardMaterial({ color, roughness: .95 }), { bones } = self
  const down = new T.Vector3(0, -1, 0)
  for (const side of ['L', 'R'] as const) {
    for (const [bone, next, top, end] of [[bones[`arm${side}`], bones[`elbow${side}`], .058, .047], [bones[`elbow${side}`], bones[`hand${side}`], .047, .033]].slice(0, short ? 1 : 2) as [T.Bone, T.Bone, number, number][]) {
      const length = next.position.length()
      const tube = new T.Mesh(new T.CylinderGeometry(top, end, length, 12, 1, true), wool)
      tube.position.copy(next.position).multiplyScalar(.5)
      tube.quaternion.setFromUnitVectors(down, next.position.clone().normalize())
      const joint = new T.Mesh(new T.SphereGeometry(top, 12, 8), wool)
      bone.add(tube, joint)
    }
  }
}

export function packer(clothes: { top: string, bottom: string }, clip: Clip, short = false) {
  const person = living('mum', clothes, clip), { g, self, motion, run } = person
  sleeves(person, clothes.top, short)
  const seat = new T.Group()
  const top = new T.Mesh(new T.BoxGeometry(.28, .05, .24), seatWood)
  top.position.set(0, .4, 0)
  seat.add(top)
  for (const x of [-.11, .11]) for (const z of [-.09, .09]) {
    const leg = new T.Mesh(new T.CylinderGeometry(.016, .02, .39, 6), seatWood)
    leg.position.set(x, .19, z)
    seat.add(leg)
  }
  const packet = () => new T.Mesh(new T.BoxGeometry(.09, .11, .04), film)
  // The printed card folded over a bag's mouth to close it.
  const header = () => {
    const fold = new T.Mesh(new T.BoxGeometry(.104, .042, .048), card)
    fold.add(new T.Mesh(new T.BoxGeometry(.106, .014, .05), print))
    fold.position.y = .066
    return fold
  }
  const held = packet(), grain = new T.Mesh(new T.BoxGeometry(.074, .08, .03), filled)
  const closing = header()
  // The two sides of the mouth, standing apart until the card goes on.
  const lips = [-1, 1].map(side => {
    const lip = new T.Group(), sheet = new T.Mesh(new T.BoxGeometry(.09, .045, .003), film)
    sheet.position.y = .022
    lip.add(sheet)
    lip.position.set(0, .055, side * .02)
    lip.userData.side = side
    return lip
  })
  held.add(grain, closing, ...lips)
  // The finished ones stand in a row on their right.
  const places = clip.beats.filter(beat => beat.pose === 'place')
  const done = places.map((_, i) => {
    const bag = packet()
    bag.add(new T.Mesh(grain.geometry, filled), header())
    bag.position.set(-.26, .80, .42 - i * .055)
    return bag
  })
  // A handful taken up from the tray and let fall into the bag.
  const piece = new T.IcosahedronGeometry(.018, 0)
  const handful = Array.from({ length: 6 }, () => new T.Mesh(piece, filled))
  g.add(seat, held, ...done, ...handful)
  // How far into the filling, and where in one trip to the tray and back (seconds).
  const trip = 1.25
  let filling = 0, at = 0
  const mouth = new T.Vector3(), from = new T.Vector3()
  const palm = handsOf(g, self.bones), L = new T.Vector3(), R = new T.Vector3()
  run((time, dt) => {
    const now = motion.apply(time, (now, left, right) => {
      const t = now.t - now.travel, work = ease(t / .3) * ease((now.hold - t) / .3)
      filling = now.beat === 'fill' ? ease(t / .3 + .5) * ease((now.hold - t) / .3) : 0
      at = Math.max(0, t) / trip % 1
      if (filling) {
        // The left holds the bag up; the right goes down to the tray and back over its mouth.
        const down = Math.sin(Math.PI * ease(at)) ** 2
        left.lerp(from.set(-.06, .885, -.33), filling)
        right.lerp(from.set(.02, .975, -.33).lerp(mouth.set(.09, .79, -.47), down), filling)
      }
      if (now.beat === 'shake') left.y += .02 * Math.sin(t * 15) * work, right.y += .02 * Math.sin(t * 15) * work
      if (now.beat === 'press') right.x -= .04 * Math.abs(Math.sin(t * 4)) * work, left.x += .04 * Math.abs(Math.sin(t * 4)) * work
      if (now.beat === 'brow') {
        // The back of the wrist drawn across the forehead.
        const sweep = ease(t / 1), head = self.bones.head
        right.lerp(self.model.worldToLocal(head.localToWorld(mouth.set(.1 - .17 * sweep, .1, -.125))), ease((now.t - now.travel * .6) / .5) * ease((now.hold - t + .3) / .4))
      }
      if (now.beat === 'talkL') left.y += .035 * Math.sin(t * 3.4) * work
      if (now.beat === 'talkR') right.y += .035 * Math.sin(t * 3.4) * work
    })
    const beat = now.beat, packing = beat === 'fill' || beat === 'shake' || beat === 'press' || beat === 'place' && now.t < now.travel
    const talking = beat.startsWith('talk')
    // Fingers ease out for a stretch.
    const curl = talking || beat === 'brow' ? .12 : beat === 'back' ? .6 - .5 * ease(now.t / now.travel) : .6
    settle(person, time, dt, curl, curl, talking)
    g.updateMatrixWorld(true)
    held.visible = packing
    if (packing) {
      palm('L', L)
      palm('R', R)
      // Between the two hands, and in the right one as it is carried to the row.
      mouth.copy(L).add(from.set(-.035, .02, .01))
      held.position.copy(beat === 'place' ? R : L.add(R).multiplyScalar(.5))
      held.position.y += beat === 'place' ? .02 : .025
      held.position.lerp(mouth, filling)
    }
    // Carried under the right fingers on the way up, then dropping out into the bag.
    handful.forEach((bit, i) => {
      const fall = (at - .015 * i) / .18
      bit.visible = filling > .9 && (at > .5 || fall >= 0 && fall < 1)
      if (!bit.visible) return
      const carried = at > .5
      bit.position.copy(R).add(from.set(.016 * Math.cos(i * 2.4), -.022 + .006 * (i % 3), .016 * Math.sin(i * 2.4)))
      if (!carried) bit.position.lerp(from.copy(held.position).setY(held.position.y - .02), ease(fall))
    })
    grain.scale.y = beat === 'fill' ? .2 + .8 * ease((now.t - now.travel) / now.hold) : 1
    grain.position.y = -.04 * (1 - grain.scale.y)
    // Held open while filling and shaking; the press brings the card down over the mouth.
    const shut = beat === 'press' ? ease((now.t - now.travel) / .7) : beat === 'place' ? 1 : 0
    for (const lip of lips) {
      lip.visible = shut < .9
      lip.rotation.x = lip.userData.side * .55 * (1 - shut)
    }
    closing.visible = shut > 0
    closing.position.y = .066 + .07 * (1 - shut)
    const clock = time % motion.duration
    places.forEach((beat, i) => done[i].visible = clock >= beat.start + beat.travel)
  })
  return g
}

function talker(who: PersonName, top: string, clip: Clip, side: 'L' | 'R') {
  const person = living(who, { top, bottom: '#23211e' }, clip), { g, self, motion, run } = person
  const tick = (mate: Living, slip: Slip) => run((time, dt) => {
    const now = motion.apply(time, (now, left, right) => {
      const t = now.t - now.travel, work = ease(t / .3) * ease((now.hold - t) / .3)
      if (now.beat === 'open') left.y += .04 * Math.sin(t * 3.6) * work, right.y += .04 * Math.sin(t * 3.6 + 1) * work
      if (now.beat === 'chop') right.y += .06 * Math.sin(t * 7) * work
      if (now.beat === 'point') right.z -= .035 * Math.max(0, Math.sin(t * 5)) * work
      if (now.beat === 'scratch') right.x += .018 * Math.sin(t * 12) * work
      if (now.beat === 'chin') right.x += .012 * Math.sin(t * 2.4) * work
      if (now.beat === 'offer' || now.beat === 'back') {
        // Both hands to the one spot between them, a little short of each other.
        g.updateWorldMatrix(false, false)
        mate.g.updateWorldMatrix(false, false)
        here.setFromMatrixPosition(g.matrixWorld)
        there.setFromMatrixPosition(mate.g.matrixWorld)
        meet.copy(here).add(there).multiplyScalar(.5).add(here.sub(there).setLength(.035))
        meet.y += 1.1
        ;(side === 'L' ? left : right).lerp(self.model.worldToLocal(meet), ease(now.t / now.travel))
      }
    })
    const beat = now.beat
    const laugh = beat === 'laugh' ? ease(now.t / .6) * ease((now.travel + now.hold - now.t) / .6) : 0
    // Head down over the slip, then a nod as it is taken in.
    if (beat === 'wait' && side === 'R') self.bones.head.rotateX(-.14 * Math.max(0, Math.sin((now.t - now.travel - 1.7) * 7)) * ease((now.t - now.travel - 1.7) / .2) * ease((3 - now.t + now.travel) / .3))
    const open = beat === 'open' || beat === 'point' ? .1 : .35
    // The one listening follows along: two or three nods, a pause, the head on one side.
    if (beat === 'arms' || beat === 'nod' || beat === 'chin' || beat === 'hips') {
      const along = now.t + (who === 'porter' ? 0 : 1.3), nods = ease(Math.sin(along * 1.9) * 2 - .2)
      self.bones.head.rotateX(-.17 * Math.max(0, Math.sin(along * 8)) * nods)
      self.bones.head.rotateZ(.1 * Math.sin(along * .9))
    }
    // Who has the slip: it changes hands halfway through each meeting of their hands.
    const passed = now.t > now.travel + .4
    const holds = side === 'L'
      ? beat === 'fetch' && now.t > now.travel * .9 || beat === 'offer' && !passed || beat === 'back' && passed || beat === 'stow' && now.t < now.travel
      : beat === 'offer' && passed || beat === 'wait' || beat === 'back' && !passed
    const grip = (hand: 'L' | 'R') => holds && (hand === side || beat === 'wait' && side === 'R') ? .55 : open
    settle(person, time, dt, grip('L'), beat === 'point' ? .5 : grip('R'),
      beat === 'open' || beat === 'chop' || beat === 'point' || beat === 'wait' && side === 'L', laugh)
    if (holds) {
      g.updateMatrixWorld(true)
      // In the fingers of one hand, or between the two while it is read, its face to their eyes.
      self.bones[`grip${side}`].getWorldPosition(here)
      // The other hand has to arrive before the slip is shared between them.
      if (beat === 'wait') here.lerp(self.bones.gripL.getWorldPosition(there), .5 * ease((now.t - now.travel * .7) / .5))
      here.y += .012
      self.bones.head.getWorldPosition(there).sub(here).normalize()
      slip.quaternion.setFromUnitVectors(up, there)
      slip.parent!.updateWorldMatrix(true, false)
      slip.quaternion.premultiply(turn.setFromRotationMatrix(slip.parent!.matrixWorld).invert())
      slip.parent!.worldToLocal(slip.position.copy(here))
      slip.visible = true
    } else if (side === 'L' && (beat !== 'offer' && beat !== 'wait' && beat !== 'back')) slip.visible = false
  })
  return { g, person, tick }
}

type Slip = T.Group
const paper = new T.MeshStandardMaterial({ color: '#e8e2cf', roughness: .9 }), ink = new T.MeshStandardMaterial({ color: '#55504a', roughness: .9 })
const here = new T.Vector3(), there = new T.Vector3(), meet = new T.Vector3(), up = new T.Vector3(0, 1, 0), turn = new T.Quaternion()

// The two by the ladder, who pass a delivery slip between them.
function talkers() {
  const first = talker('porter', '#1c1c22', ladderA as Clip, 'L'), second = talker('elder', '#a89678', ladderB as Clip, 'R')
  const slip = new T.Group()
  slip.add(new T.Mesh(new T.BoxGeometry(.085, .003, .115), paper))
  for (let i = 0; i < 4; i++) {
    const line = new T.Mesh(new T.BoxGeometry(.06 - .008 * (i % 2), .001, .006), ink)
    line.position.set(-.004 * (i % 2), .0022, -.035 + i * .022)
    slip.add(line)
  }
  slip.visible = false
  first.g.add(slip)
  first.tick(second.person, slip)
  second.tick(first.person, slip)
  return [at(first.g, -.82, -3.3, -1.5), at(second.g, -.42, -3.68, 2.8)]
}



const sacking = new T.MeshStandardMaterial({ color: '#9a7a4e', roughness: 1 })
const twine = new T.MeshStandardMaterial({ color: '#e8dcc0', roughness: .9 })

function stooped() {
  const person = living('keeper', { top: '#dcdcd4', bottom: '#8a8676' }, stoop as Clip, 0, stoopPlan), { g, self, motion, run } = person
  const sack = () => {
    const mesh = new T.Mesh(new T.SphereGeometry(.15, 12, 9), sacking)
    mesh.scale.set(1.05, .75, .85)
    return mesh
  }
  // Where each comes to rest on the pile in front, and one more waiting on their right.
  const spots = [new T.Vector3(.11, .3, .5), new T.Vector3(-.13, .3, .5), new T.Vector3(-.01, .48, .5)]
  // A low crate under the pile brings the top sack up to their hands.
  const crate = new T.Mesh(new T.BoxGeometry(.54, .19, .3), seatWood)
  crate.position.set(-.01, .095, .5)
  g.add(crate)
  const waiting = new T.Vector3(-.34, .2, .34)
  const sacks = spots.map(sack)
  // While one is tied: the gathered neck of the sack last set down, and the twine from it to each hand.
  const neck = new T.Mesh(new T.CylinderGeometry(.04, .025, .07, 8), sacking), ties = [rod(.004, twine), rod(.004, twine)]
  g.add(...sacks, neck, ...ties.map(tie => tie.mesh))
  const knot = new T.Vector3()
  const palm = handsOf(g, self.bones), L = new T.Vector3(), R = new T.Vector3()
  const grabs = motion.duration, starts = (pose: string) => stoop.beats.filter(beat => beat.pose.startsWith(pose))
  const taken = starts('grab'), placed = starts('set')
  run((time, dt) => {
    const now = motion.apply(time, (now, left, right) => {
      const t = now.t - now.travel, work = ease(t / .4) * ease((now.hold - t) / .4)
      if (now.beat === 'tie') right.x += .045 * Math.cos(t * 5) * work, right.y += .045 * Math.sin(t * 5) * work
      if (now.beat === 'brow') right.x += .05 * Math.sin(t * 3) * work
    })
    const grip = now.beat === 'rise' || now.beat === 'ease' || now.beat === 'brow' || now.beat === 'look' ? .2 : .5
    settle(person, time, dt, grip, grip, false)
    g.updateMatrixWorld(true)
    palm('L', L)
    palm('R', R)
    const clock = time % grabs
    sacks.forEach((mesh, i) => {
      const from = taken[i].start + taken[i].travel, to = placed[i].start + placed[i].travel
      const next = taken.findIndex(beat => clock < beat.start + beat.travel)
      // Resting on the pile, held between both hands, or the next one waiting to be lifted.
      mesh.visible = clock >= from || i === next
      if (clock >= to) mesh.position.copy(spots[i])
      else if (clock >= from) mesh.position.copy(L).add(R).multiplyScalar(.5)
      else mesh.position.copy(waiting)
    })
    const tying = now.beat === 'tie' && now.t > now.travel * .7
    neck.visible = tying
    for (const tie of ties) tie.mesh.visible = tying
    if (tying) {
      // The sack set down last: its top, with the neck standing on it.
      const last = placed.reduce((found, beat, i) => clock >= beat.start + beat.travel ? i : found, 0)
      neck.position.copy(spots[last])
      neck.position.y += .135
      knot.copy(neck.position).y += .02
      ties[0].between(knot, L)
      ties[1].between(knot, R)
    }
  })
  return g
}

// Stand one in the shop: yaw as the cast faces, 0 looking along -Z.
function at(piece: T.Object3D, x: number, z: number, yaw: number) {
  piece.position.set(x, 0, z)
  piece.rotation.y = yaw + Math.PI
  return piece
}

export function packingCrew() {
  return [
    at(packer({ top: '#8f989c', bottom: '#23252a' }, packA as Clip), -.2, -1.72, -2),
    at(packer({ top: '#3d2436', bottom: '#1d1d22' }, packB as Clip), -.18, -2.22, -1.6),
    at(stooped(), .02, -3.3, .12),
    ...talkers(),
  ]
}

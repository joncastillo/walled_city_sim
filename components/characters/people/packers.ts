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
const filled = new T.MeshStandardMaterial({ color: '#d9c9a4', roughness: .5 })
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
function sleeves({ self }: Living, color: string) {
  const wool = new T.MeshStandardMaterial({ color, roughness: .95 }), { bones } = self
  const down = new T.Vector3(0, -1, 0)
  for (const side of ['L', 'R'] as const) {
    for (const [bone, next, top, end] of [[bones[`arm${side}`], bones[`elbow${side}`], .058, .047], [bones[`elbow${side}`], bones[`hand${side}`], .047, .033]] as const) {
      const length = next.position.length()
      const tube = new T.Mesh(new T.CylinderGeometry(top, end, length, 12, 1, true), wool)
      tube.position.copy(next.position).multiplyScalar(.5)
      tube.quaternion.setFromUnitVectors(down, next.position.clone().normalize())
      const joint = new T.Mesh(new T.SphereGeometry(top, 12, 8), wool)
      bone.add(tube, joint)
    }
  }
}

function packer(clothes: { top: string, bottom: string }, clip: Clip) {
  const person = living('mum', clothes, clip), { g, self, motion, run } = person
  sleeves(person, clothes.top)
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
  const held = packet(), grain = new T.Mesh(new T.BoxGeometry(.074, .08, .03), filled)
  held.add(grain)
  // The finished ones stand in a row on their right.
  const places = clip.beats.filter(beat => beat.pose === 'place')
  const done = places.map((_, i) => {
    const bag = packet()
    bag.add(new T.Mesh(grain.geometry, filled))
    bag.position.set(-.26, .80, .42 - i * .055)
    return bag
  })
  g.add(seat, held, ...done)
  const palm = handsOf(g, self.bones), L = new T.Vector3(), R = new T.Vector3()
  run((time, dt) => {
    const now = motion.apply(time, (now, left, right) => {
      const t = now.t - now.travel, work = ease(t / .3) * ease((now.hold - t) / .3)
      if (now.beat === 'fill') right.y += .05 * Math.max(0, Math.sin(t * 5)) * work, right.x -= .03 * Math.max(0, Math.sin(t * 5)) * work
      if (now.beat === 'shake') left.y += .02 * Math.sin(t * 15) * work, right.y += .02 * Math.sin(t * 15) * work
      if (now.beat === 'press') right.x -= .04 * Math.abs(Math.sin(t * 4)) * work, left.x += .04 * Math.abs(Math.sin(t * 4)) * work
      if (now.beat === 'talkL') left.y += .035 * Math.sin(t * 3.4) * work
      if (now.beat === 'talkR') right.y += .035 * Math.sin(t * 3.4) * work
    })
    const beat = now.beat, packing = beat === 'fill' || beat === 'shake' || beat === 'press' || beat === 'place' && now.t < now.travel
    const talking = beat.startsWith('talk')
    settle(person, time, dt, talking ? .12 : .6, talking ? .12 : .6, talking)
    g.updateMatrixWorld(true)
    held.visible = packing
    if (packing) {
      palm('L', L)
      palm('R', R)
      // Between the two hands, and in the right one as it is carried to the row.
      held.position.copy(beat === 'place' ? R : L.add(R).multiplyScalar(.5))
      held.position.y += beat === 'place' ? .02 : .025
    }
    grain.scale.y = beat === 'fill' ? .2 + .8 * ease((now.t - now.travel) / now.hold) : 1
    grain.position.y = -.04 * (1 - grain.scale.y)
    const clock = time % motion.duration
    places.forEach((beat, i) => done[i].visible = clock >= beat.start + beat.travel)
  })
  return g
}

function talker(who: PersonName, top: string, clip: Clip) {
  const person = living(who, { top, bottom: '#23211e' }, clip), { g, self, motion, run } = person
  run((time, dt) => {
    const now = motion.apply(time, (now, left, right) => {
      const t = now.t - now.travel, work = ease(t / .3) * ease((now.hold - t) / .3)
      if (now.beat === 'open') left.y += .04 * Math.sin(t * 3.6) * work, right.y += .04 * Math.sin(t * 3.6 + 1) * work
      if (now.beat === 'chop') right.y += .06 * Math.sin(t * 7) * work
      if (now.beat === 'point') right.z -= .035 * Math.max(0, Math.sin(t * 5)) * work
      if (now.beat === 'scratch') right.x += .018 * Math.sin(t * 12) * work
      if (now.beat === 'chin') right.x += .012 * Math.sin(t * 2.4) * work
    })
    const beat = now.beat
    const laugh = beat === 'laugh' ? ease(now.t / .6) * ease((now.travel + now.hold - now.t) / .6) : 0
    const open = beat === 'open' || beat === 'point' ? .1 : .35
    // The one listening follows along: two or three nods, a pause, the head on one side.
    if (beat === 'arms' || beat === 'nod' || beat === 'chin' || beat === 'hips') {
      const along = now.t + (who === 'porter' ? 0 : 1.3), nods = ease(Math.sin(along * 1.9) * 2 - .2)
      self.bones.head.rotateX(-.17 * Math.max(0, Math.sin(along * 8)) * nods)
      self.bones.head.rotateZ(.1 * Math.sin(along * .9))
    }
    settle(person, time, dt, open, beat === 'point' ? .5 : open, beat === 'open' || beat === 'chop' || beat === 'point', laugh)
  })
  return g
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
    at(talker('porter', '#1c1c22', ladderA as Clip), -.82, -3.3, -1.5),
    at(talker('elder', '#a89678', ladderB as Clip), -.42, -3.68, 2.8),
  ]
}

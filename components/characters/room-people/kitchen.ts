// The dumpling works. Each pincher takes a wrapper, scoops filling, pinches it shut and sets it on the board,
// stopping to talk, stretch and look up; one kneads at the counter. Each body comes from a
// clip (tools-project/motion/gestures.py); the hands' round of work is laid over it here.
import * as T from 'three'
import { living } from './live'
import { dough, wood } from './things'
import { lookAt, type Clip } from '../people/clip'
import type { PersonName } from '../people'
import pinchL from './pinch-l-motion.json'
import pinchR from './pinch-r-motion.json'
import cook from './cook-motion.json'

const ease = (t: number) => { const c = Math.min(1, Math.max(0, t)); return c * c * (3 - 2 * c) }
const meat = new T.MeshStandardMaterial({ color: '#b9625c', roughness: .7 })

// Where each hand is over one dumpling: seconds, left palm, right palm.
const wrapper = [-.19, .74, -.36] as const, bowl = [.17, .78, -.38] as const, held = [-.04, .83, -.3] as const, join = [.04, .85, -.3] as const
const round: [number, readonly [number, number, number], readonly [number, number, number]][] = [
  [0, wrapper, bowl], [.55, held, bowl], [1.15, held, join], [1.5, held, join],
  [2.5, [-.03, .85, -.3], [.03, .85, -.3]], [3.1, [-.05, .76, -.4], [.06, .78, -.36]], [3.6, wrapper, bowl],
]
const length = round[round.length - 1][0]

function handsOf(g: T.Object3D, bones: ReturnType<typeof living>['self']['bones']) {
  const q = new T.Vector3()
  return (side: 'L' | 'R', out: T.Vector3) => {
    g.worldToLocal(bones[`hand${side}`].getWorldPosition(out))
    g.worldToLocal(bones[`elbow${side}`].getWorldPosition(q))
    return out.addScaledVector(q.subVectors(out, q).normalize(), .07)
  }
}

const ball = (r: number, material: T.Material, flat = 1) => {
  const m = new T.Mesh(new T.SphereGeometry(r, 10, 8), material)
  m.scale.y = flat
  return m
}

// Everyone at the benches, so that two side by side can find each other. Which stretch of bench each is on also
// sets when they run their part of the loop.
const benches: { g: T.Object3D, head: T.Object3D }[] = []
const stretchOf = (x: number) => Math.max(0, Math.floor((x - 2.5) / 1.1))

// pace and offset keep neighbours from working as one.
function pincher(who: PersonName, top: string, clip: Clip, pace: number, offset: number) {
  return () => {
    const { g, self, motion, face, run } = living(who, { top }, clip)
    const { bones } = self
    const me = { g, head: bones.head }
    benches.push(me)
    const other = new T.Vector3(), mine = new T.Vector3()
    const skin = ball(.062, dough, .2), filling = ball(.026, meat), parcel = ball(.043, dough, .8)
    const done = Array.from({ length: 6 }, () => ball(.031, dough, .75))
    g.add(skin, filling, parcel, ...done)
    const palm = handsOf(g, bones), L = new T.Vector3(), R = new T.Vector3(), a = new T.Vector3(), b = new T.Vector3()
    run((clock, dt) => {
      // Each pair along the benches runs its own part of the loop, so they do not all stretch at once.
      const time = clock + 17 * stretchOf(g.position.x)
      let working = 0, u = 0, count = 0
      const now = motion.apply(time, (now, left, right) => {
        const t = now.t
        if (!now.beat.startsWith('work')) return
        working = ease((t - now.travel * .5) / .7) * ease((now.travel + now.hold - t) / .6)
        const own = (time * pace + offset) / length
        count = Math.floor(own)
        u = (own - count) * length
        let i = 0
        while (i < round.length - 2 && round[i + 1][0] <= u) i++
        const [from, l0, r0] = round[i], [to, l1, r1] = round[i + 1], s = ease((u - from) / (to - from))
        a.set(...l0).lerp(b.set(...l1), s)
        left.lerp(a, working)
        a.set(...r0).lerp(b.set(...r1), s)
        right.lerp(a, working)
        // Pinching the edge shut, thumb over thumb.
        if (u > 1.5 && u < 2.5) {
          const squeeze = Math.sin((u - 1.5) * 19) * working
          left.x += .012 * squeeze
          right.x -= .012 * squeeze
          right.y += .014 * Math.abs(squeeze)
        }
      })
      const beat = now.beat, t = now.t
      // The one who shares this stretch of bench.
      const mate = benches.find(x => x !== me && x.g.parent === g.parent && stretchOf(x.g.position.x) === stretchOf(g.position.x) && x.g.position.distanceTo(g.position) < .8)
      // They take it in turns to speak.
      const first = !mate || g.position.x < mate.g.position.x
      const talking = beat === 'chat' && t > (first ? 1.4 : 3.1) && t < (first ? 2.9 : 4.6)
      const turned = beat === 'chat' && mate ? ease((t - .4) / .8) * ease((5.5 - t) / .7) : 0
      if (turned) {
        mate!.head.getWorldPosition(other)
        const way = Math.sign(self.model.worldToLocal(mine.copy(other)).x)
        bones.torso.rotateY(-.22 * way * turned)
      }
      bones.torso.rotateX(.014 * Math.sin(time * 1.7 + offset))
      if (beat === 'chat' && !talking) bones.head.rotateX(-.08 * Math.max(0, Math.sin(t * 4.6)))
      // The head follows the hands from the bowl to the pinch.
      if (working) bones.head.rotateY(-.16 * ease((u - 3.2) / .4) * working + .12 * (u > 3.1 ? 0 : ease(1 - u / .6)) * working)
      self.close('L', working ? .42 : .25)
      self.close('R', working ? .45 + (u > 1.5 && u < 2.5 ? .2 * Math.abs(Math.sin((u - 1.5) * 19)) : 0) : .25)
      self.update(time, dt, beat === 'chat' ? .55 : .1)
      if (turned) {
        self.model.updateMatrixWorld(true)
        lookAt(self, other, turned)
      }
      if (talking) face({ aa: .3 * Math.max(0, Math.sin(time * 10)) * ease(Math.sin(time * 2.3) + .9), pp: .2 * Math.max(0, Math.sin(time * 7)) })
      g.updateMatrixWorld(true)
      palm('L', L)
      palm('R', R)
      const on = working > .5
      skin.visible = on && u > .2 && u < 1.9
      skin.position.copy(L).y += .022
      filling.visible = on && u > .1 && u < 1.9
      if (u < 1.15) filling.position.copy(R).y -= .012
      else filling.position.copy(skin.position).y += .01
      parcel.visible = on && u >= 1.9 && u < 3.15
      parcel.position.lerpVectors(L, R, .5).y += .022
      // Set down in a row on the board, the oldest making room for the next.
      const made = Math.floor((time * pace + offset) / length + (1 - 3.1 / length))
      // The row stays on their own counter, even from the seat at its end.
      const counter = g.position.x < 3.6 ? 2.95 : 4.25, right = T.MathUtils.clamp(g.position.x + .13, counter - .3, counter + .43) - g.position.x
      done.forEach((d, i) => {
        const n = made - 1 - ((made - 1 - i) % done.length + done.length) % done.length
        d.visible = n >= 0
        d.position.set(right - (((n % done.length) + done.length) % 3) * .062, .728, .36 + Math.floor((((n % done.length) + done.length) % done.length) / 3) * .058)
      })
    })
    return g
  }
}

// Kneading with the heels of the hands, turning the lump, dusting the board.
function kneader() {
  const { g, self, motion, face, run } = living('barber', { top: '#c2a25c' }, cook as Clip)
  const lump = ball(.075, dough, .55), flour = Array.from({ length: 14 }, () => ball(.005, dough))
  const pin = new T.Mesh(new T.CylinderGeometry(.014, .014, .34, 8).rotateZ(Math.PI / 2), wood)
  g.add(lump, pin, ...flour)
  pin.position.set(-.02, .985, .52)
  const palm = handsOf(g, self.bones), L = new T.Vector3(), R = new T.Vector3()
  run((time, dt) => {
    let press = 0
    const now = motion.apply(time, (now, left, right) => {
      const t = now.t, held = t - now.travel, work = ease(held / .4) * ease((now.hold - held) / .4)
      if (now.beat.startsWith('knead')) {
        // Push down and away with one, draw back with the other.
        const beat = held * 3.6
        press = work
        left.z -= .07 * Math.sin(beat) * work
        left.y -= .03 * Math.max(0, Math.sin(beat)) * work
        right.z += .07 * Math.sin(beat) * work
        right.y -= .03 * Math.max(0, -Math.sin(beat)) * work
      }
      if (now.beat === 'fold') right.x -= .1 * Math.sin(Math.PI * ease(held / 1.6)), right.y += .08 * Math.sin(Math.PI * ease(held / 1.6))
      if (now.beat === 'dust') right.x -= .22 * ease((held - .4) / 1.6), right.y += .02 * Math.sin(held * 16) * work
      if (now.beat === 'brow') right.x -= .1 * ease(held / 1.6)
    })
    self.close('L', .35)
    self.close('R', .35)
    self.update(time, dt, now.beat === 'look' ? .5 : 0)
    if (now.beat === 'look' && now.t > now.travel) face({ aa: .25 * Math.max(0, Math.sin(time * 10)) * ease(Math.sin(time * 2.3) + .9) })
    g.updateMatrixWorld(true)
    palm('L', L)
    palm('R', R)
    const squash = press * Math.abs(Math.sin((now.t - now.travel) * 3.6))
    lump.position.set(0, .955, .39)
    lump.scale.set(1 + .25 * squash, .55 - .15 * squash, 1 + .2 * Math.sin((now.t - now.travel) * 1.8) * press)
    flour.forEach((f, i) => {
      const u = (time * 1.4 + i / flour.length) % 1
      f.visible = now.beat === 'dust' && now.t > now.travel
      f.position.set(R.x + Math.sin(i * 2.4) * .05 * u, R.y - .02 - .2 * u, R.z + Math.cos(i * 1.7) * .05 * u)
    })
  })
  return g
}

type Spot = readonly [number, number, number]
type Leg = [Spot, Spot, number]
// The one standing at the packing table takes a bun from the tray at one side, turns it to look at its glaze and
// lays it in the crate. The standing clip is the kneader's, the hands' round is laid over it here.
const cap = new T.MeshStandardMaterial({ color: '#e4e0d2', roughness: .85 })
const glaze = new T.MeshStandardMaterial({ color: '#b8701f', roughness: .4 })
function packer() {
  const { g, self, motion, run } = living('porter', { top: '#e2ded0', bottom: '#9a3a44' }, cook as Clip)
  const held = ball(.046, glaze, .65)
  const hat = new T.Group()
  const crown = new T.Mesh(new T.SphereGeometry(.098, 20, 10, 0, Math.PI * 2, 0, Math.PI / 2), cap)
  crown.scale.set(1, .72, 1.08)
  const peak = new T.Mesh(new T.CylinderGeometry(.075, .075, .008, 20, 1, false, -Math.PI / 2, Math.PI), cap)
  peak.position.set(0, .006, .062)
  hat.add(crown, peak)
  g.add(held, hat)
  const palm = handsOf(g, self.bones), R = new T.Vector3(), L = new T.Vector3(), a = new T.Vector3(), b = new T.Vector3()
  const top = new T.Vector3(), turn = new T.Quaternion(), upright = new T.Quaternion()
  // Model space faces the other way from the group, and its -X is the figure's left.
  const tray = [.3, .99, -.34] as const, up = [.08, 1.13, -.28] as const, box = [-.14, 1.0, -.42] as const
  const period = 4.2
  run((time, dt) => {
    const u = (time % period) / period
    motion.apply(time, (_, left, right) => {
      const [from, to, s]: Leg = u < .3 ? [tray, up, ease(u / .3)] : u < .45 ? [up, up, 0] : u < .72 ? [up, box, ease((u - .45) / .27)] : [box, tray, ease((u - .72) / .28)]
      right.set(...from).lerp(a.set(...to), s)
      // The other hand steadies the crate and straightens the row.
      left.set(-.3, 1.0, -.38).lerp(b.set(-.2, 1.02, -.4), ease(Math.sin(time * 1.5) * .7 + .5))
    })
    self.close('L', .25)
    self.close('R', u < .72 ? .5 : .2)
    self.bones.head.rotateX(-.12)
    self.update(time, dt, 0)
    g.updateMatrixWorld(true)
    palm('R', R)
    palm('L', L)
    held.visible = u < .72
    held.position.copy(R).y -= .02
    // The cap sits level on the crown and turns with the head.
    g.worldToLocal(self.bones.head.localToWorld(top.set(0, .15, -.01)))
    hat.position.copy(top)
    self.bones.head.getWorldQuaternion(turn)
    g.getWorldQuaternion(upright).invert()
    hat.quaternion.copy(upright.multiply(turn)).multiply(turn.setFromAxisAngle(a.set(0, 1, 0), Math.PI))
  })
  return g
}

export const kitchen: Record<string, () => T.Object3D> = {
  pincher1: pincher('mum', '#c4885a', pinchL as Clip, 1, 0),
  pincher2: pincher('clerk', '#b0764e', pinchL as Clip, .9, 1.3),
  pincher3: pincher('elder', '#c49a6a', pinchR as Clip, .82, 2.4),
  cook2: kneader,
  bunpacker: packer,
}

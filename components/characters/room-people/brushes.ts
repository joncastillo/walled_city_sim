// The brush makers along their bench. Each pair shares one timing: one threads bristles while the other trims,
// they talk, a brush head is passed along and looked over, bristles are tapped level, a back or a brow is eased,
// and it goes back again. The second pair run part of a loop behind the first, and the one at the end further still.
import * as T from 'three'
import { living } from './live'
import { rod } from './seated'
import { brushHead, steel, fibre } from './things'
import { holder } from './hold'
import { lookAt, type Clip } from '../people/clip'
import { drinking, mug } from '../people/mug'
import type { PersonName } from '../people'
import a from './brush-a-motion.json'
import b from './brush-b-motion.json'
import c from './brush-c-motion.json'

const ease = (t: number) => { const c = Math.min(1, Math.max(0, t)); return c * c * (3 - 2 * c) }
const motions = { a, b, c }
// Pale twine and red-handled shears, to stand out from the fibre and the bench.
const twine = new T.MeshStandardMaterial({ color: '#f2ead2', emissive: '#4a463a', roughness: .8 })
const painted = new T.MeshStandardMaterial({ color: '#a8321f', roughness: .5 })

// The makers along the bench, so that two who work as a pair can find each other.
const makers: { g: T.Object3D, head: T.Object3D, role: string, late: number }[] = []

// From the grip of a passing hand to the middle of the brush, towards the other maker.
const passOffset = (side: -1 | 1) => side * .045

// The bench top, and where each thing lies on it in the maker's own space (they face +Z, their left is +x).
const BENCH = .757

// phase shifts the small strokes, so no two work in step.
// late keeps a pair out of step with the next; phase the small strokes of one person.
function maker(who: PersonName, top: string, role: keyof typeof motions, phase: number, late = 0) {
  return () => {
    const { g, self, motion, face, run } = living(who, { top }, motions[role] as Clip)
    const { bones } = self
    const me = { g, head: bones.head, role, late }
    makers.push(me)
    const other = new T.Vector3(), seen = new T.Vector3()
    const passed = brushHead(), own = brushHead()
    const shears = new T.Group()
    for (const side of [-1, 1]) {
      const blade = new T.Mesh(new T.BoxGeometry(.008, .004, .11), steel)
      blade.position.set(0, side * .002, .04)
      const arm = new T.Group()
      const ring = new T.Mesh(new T.TorusGeometry(.018, .0055, 6, 14).rotateX(Math.PI / 2), painted)
      ring.position.set(side * .012, 0, -.032)
      arm.add(blade, ring)
      shears.add(arm)
    }
    shears.scale.setScalar(1.35)
    const bundle = new T.Group()
    for (let i = 0; i < 12; i++) {
      const stem = new T.Mesh(new T.CylinderGeometry(.004, .004, .13, 5), fibre)
      stem.position.set(Math.cos(i * 2.4) * .004 * Math.sqrt(i), .03, Math.sin(i * 2.4) * .004 * Math.sqrt(i))
      bundle.add(stem)
    }
    // The thread and tuft being drawn through, and what the shears cut off.
    const thread = rod(.0028, twine), tuft = new T.Group()
    for (let i = -2; i <= 2; i++) {
      const stem = new T.Mesh(new T.CylinderGeometry(.0022, .0022, .09, 4), fibre)
      stem.rotation.z = i * .12
      stem.position.set(i * .006, .03, 0)
      tuft.add(stem)
    }
    const clippings = Array.from({ length: 14 }, (_, i) => {
      const bit = new T.Mesh(new T.BoxGeometry(.003, .003, .022), fibre)
      bit.rotation.set(i * 1.9, i * 2.7, i)
      return bit
    })
    // The threader's brush, filling with each tuft drawn through, and the finished ones stacked beside it.
    // The brush they thread is the one they pass along.
    const filling = passed, finished = [brushHead(), brushHead()]
    finished.forEach((brush, i) => brush.position.set(-.25, .775 + i * .05, .36))
    // Their tea, drunk when they ease their back.
    const cup = mug(), saucer = new T.Vector3(-.33, .803, .22)
    if (role === 'a') g.add(cup, ...finished)
    // The tufts on a brush head, a row at a time from one end.
    const tufts = (brush: T.Group) => brush.children.slice(1).sort((x, y) => x.position.x - y.position.x)
    const planted = tufts(filling), standing = tufts(own)
    g.add(passed, own, shears, bundle, thread.mesh, tuft, ...clippings)
    const L = new T.Vector3(), R = new T.Vector3(), q = new T.Vector3()
    const palm = (side: 'L' | 'R', out: T.Vector3) => {
      g.worldToLocal(bones[`hand${side}`].getWorldPosition(out))
      g.worldToLocal(bones[`elbow${side}`].getWorldPosition(q))
      return out.addScaledVector(q.subVectors(out, q).normalize(), .07)
    }
    const beats = motions[role].beats
    const start = (name: string) => beats.find(x => x.name === name)!.start

    const hold = holder(self), length = motion.duration
    const clipL = new T.Vector3(), clipR = new T.Vector3(), to = new T.Vector3(), point = new T.Vector3()
    const C = new T.Vector3(), rest = new T.Vector3(), along = new T.Vector3(), way = new T.Vector3()
    const frame = new T.Matrix4(), upAxis = new T.Vector3(), side = new T.Vector3()
    // Body space (facing -Z) from the maker's own (facing +Z) and back.
    const flip = (v: T.Vector3) => v.set(-v.x, v.y, -v.z)
    // Palm up under the back of a brush, the fingers curling up its far edge.
    const cradle = (hand: 'L' | 'R', centre: T.Vector3, weight: number) => {
      point.copy(centre).add(way.set(0, -.012, -.015))
      hold.place(hand, point, to.set(hand === 'L' ? .35 : -.35, .05, -1), upAxis.set(0, 1, 0), weight, .45)
    }
    // A hand at each end of a brush, to turn it over and look along it.
    const end = (hand: 'L' | 'R', centre: T.Vector3, weight: number) => {
      const out = hand === 'L' ? -1 : 1
      point.copy(centre).add(way.set(out * .08, 0, 0))
      hold.place(hand, point, to.set(-out * .15, -.05, -1), upAxis.set(-out, 0, 0), weight, .6)
    }

    run((clock, dt) => {
      const time = clock + late
      const at = ((time % length) + length) % length
      // Seconds since a moment of the loop, the shorter way round.
      const since = (t: number) => ((at - t + length * 1.5) % length) - length / 2
      // One around the moment a hand takes a thing up or sets it down.
      const moment = (t: number) => ease((since(t) + .75) / .6) * ease((.75 - since(t)) / .6)
      // Whether at is between two moments, and the same eased in before and out after.
      const within = (from: number, till: number) => (at - from + length) % length <= (till - from + length) % length
      const around = (from: number, till: number, edge = .6) => within(from, till) ? 1
        : Math.max(ease(1 - ((from - at + length) % length) / edge), ease(1 - ((at - till + length) % length) / edge))
      // And eased in after and out before, inside the two moments.
      const inside = (from: number, till: number, edge = .6) => within(from, till)
        ? ease(((at - from + length) % length) / edge) * ease(((till - at + length) % length) / edge) : 0

      // The passed head: with A until B's fingers meet theirs, with B until it goes back.
      const gets = start('give') + 1.3, returns = start('giveBack') + 1.3
      // Trimmers put their own brush and shears down to take the other's, and pick them up again after.
      const putDown = start('give') + .2, takeUp = start('takeBack') + 1.1
      // The one looking it over lays it down to rest their arms, and lifts it to hand it back.
      const lay = start('tap') + 1, lift = start('giveBack') - .1
      // The threader squares a bundle of fibre between both hands.
      const gather = start('inspect') + 1, spread = start('ease') - .3

      let snip = 0, drawing = 0, hit = 0
      const now = motion.apply(time, (now, left, right) => {
        const t = now.t, held = t - now.travel, work = ease(held / .5) * ease((now.hold - held) / .4)
        const beatTime = time + phase
        const busy = now.beat === 'thread' || now.beat === 'work' || (now.beat === 'tap' || now.beat === 'ease') && role === 'c'
        if (busy && role === 'a') {
          // Draw a tuft through: down to the hole, pull up and out.
          const u = (beatTime * .8) % 1, pull = u < .65 ? ease(u / .65) : 1 - ease((u - .65) / .35)
          drawing = work
          right.y += .17 * pull * work
          right.x += .14 * pull * work
          left.x += .008 * Math.sin(beatTime * 5) * work
        } else if (busy) {
          // Snip along the tips, then turn the head.
          snip = work * ease(Math.sin(beatTime * 1.7) * 2 + 1)
          // The brush held low enough to leave their face in view.
          left.y -= .04 * work
        }
        if (now.beat === 'tap' && role === 'a') hit = Math.abs(Math.sin(beatTime * 6)) * work * ease(Math.sin(beatTime * 1.9) * 2 + 1)
        if (now.beat === 'chat') {
          right.y += .05 * Math.max(0, Math.sin(beatTime * 3)) * work
          right.x += .03 * Math.sin(beatTime * 2) * work
        }
        if (now.beat === 'ease' && role === 'a') {
          bones.head.rotateX(.22 * drinking(t).tip)
          self.model.updateMatrixWorld(true)
        } else if (now.beat === 'ease') {
          right.x += .03 * Math.sin(beatTime * 4) * work
          right.y += .012 * Math.cos(beatTime * 4) * work
        }
        // Hands meet half way between the two who pass the head, each at their own end of it.
        const passing = now.beat === 'give' || now.beat === 'giveBack' ? ease(t / now.travel)
          : now.beat === 'take' || now.beat === 'takeBack' ? 1 - ease(t / .7) : 0
        const pair = makers.find(x => x !== me && x.role !== role && x.role !== 'c' && x.late === late && x.g.parent === g.parent)
        if (passing && role !== 'c') {
          const half = (pair ? Math.abs(pair.g.position.x - g.position.x) : .65) / 2
          const hand = role === 'a' ? left : right
          hand.lerp(to.set((role === 'a' ? -1 : 1) * (half - .045), .865, -.27), passing)
        }
        clipL.copy(left)
        clipR.copy(right)
      })
      const beat = now.beat, t = now.t
      // Talk, then a laugh that rocks them back.
      const talking = beat === 'chat' && (role === 'a' ? t < 3.2 : t > 2.4)
      const laugh = beat === 'chat' ? ease((t - 3.6) / .4) * ease((5.1 - t) / .5) : 0
      bones.torso.rotateX(.05 * laugh * (1 + Math.sin(time * 13 + phase)) + .012 * Math.sin(time * 1.6 + phase))
      // Round to each other to talk.
      const mate = makers.find(x => x !== me && x.role !== role && x.late === late && x.g.parent === g.parent)
      const turned = beat === 'chat' && mate ? ease((t - .3) / .8) * ease((now.travel + now.hold - t) / .7) : 0
      if (turned) {
        mate!.head.getWorldPosition(other)
        bones.torso.rotateY(-.2 * Math.sign(self.model.worldToLocal(seen.copy(other)).x) * turned)
      }
      if (beat === 'chat' && !talking) bones.head.rotateX(-.09 * Math.max(0, Math.sin(t * 4.3)))
      self.update(time, dt, Math.max(laugh, beat === 'give' || beat === 'giveBack' ? .5 : .12))
      if (turned) {
        self.model.updateMatrixWorld(true)
        lookAt(self, other, turned)
      }
      if (talking) face({ aa: .3 * Math.max(0, Math.sin(time * 10)) * ease(Math.sin(time * 2.3) + .9), pp: .2 * Math.max(0, Math.sin(time * 7)) })
      if (laugh > .1) face({ aa: .4 * laugh })
      self.model.updateMatrixWorld(true)

      // How far each hand is closed, raised by whatever it takes up.
      let closeL = .22, closeR = beat === 'chat' ? .2 : .28
      const grip = (now: number, amount: number, weight: number) => now + (amount - now) * weight

      if (role === 'a') {
        // Left hand: the brush, from getting it back until it is handed on.
        const has = within(returns, gets)
        const w = around(returns, gets)
        if (w > 0) cradle('L', C.copy(clipL).add(way.set(0, .012, .015)), w)
        closeL = grip(closeL, .42, w)
        filling.visible = has
        if (has) {
          flip(hold.grasp('L', self.model, C).add(way.set(passOffset(-1), .012, .015)))
          filling.position.copy(C)
        }
        // It comes back with a few tufts to redo, which are drawn in before it goes over again.
        const pulls = (from: string) => Math.floor(Math.max(0, within(start(from), gets) ? (at - start(from) + length) % length - 1.2 : 0) * .8)
        const count = Math.min(14, 9 + pulls('work'))
        planted.forEach((stem, i) => stem.visible = i < count)

        // Both hands: the bundle, lifted from the bench, stood on end and tapped level.
        const take = Math.max(moment(gather), moment(spread), inside(gather, spread, .1))
        const upright = inside(gather, spread, .7)
        rest.set(.1, BENCH + .012, .36)
        flip(C.lerpVectors(clipL, clipR, .5))
        C.y = BENCH + .045 + .05 * hit
        C.z = .34
        bundle.visible = true
        bundle.position.lerpVectors(rest, C, upright)
        bundle.rotation.set(0, 0, Math.PI / 2 * (1 - upright))
        if (take > 0) {
          flip(C.copy(bundle.position))
          for (const [hand, out] of [['L', -1], ['R', 1]] as const) {
            point.copy(C).add(way.set(out * .012, .02 + .02 * upright, 0))
            hold.round(hand, point, upAxis.set(0, 1, 0), to.set(-out * .35, -.2, -1), take, .6)
          }
          closeL = grip(closeL, .6, take)
          closeR = grip(closeR, .6, take)
        }
        // Right hand: pinching the tuft through.
        closeR = grip(closeR, .62, drawing)

        // And the tea, taken by the body of the mug, raised, tipped to the lips and set down.
        const sip = beat === 'ease' ? drinking(t) : null
        cup.position.copy(saucer)
        cup.rotation.set(0, Math.PI / 2, 0)
        if (sip && sip.reach > 0) {
          self.model.updateMatrixWorld(true)
          flip(C.copy(saucer))
          self.model.worldToLocal(bones.head.localToWorld(point.set(0, -.022, -.148)))
          C.lerp(point, sip.lift)
          const tip = sip.tip * .9
          // Fingers round the far side, thumb up; the palm lies against the right of the mug.
          point.copy(C).add(way.set(.034, -.005, 0))
          hold.round('R', point, along.set(0, Math.cos(tip), Math.sin(tip)), to.set(-.2, 0, -1), sip.reach, .7)
          closeR = grip(closeR, .42, sip.reach)
          if (sip.held) {
            flip(hold.grasp('R', self.model, C).add(way.set(-.034, .005, 0)))
            cup.position.copy(C)
            cup.rotation.x = -tip
          }
        }
      } else {
        own.visible = true
        // Their own brush, in the left hand or lying on the bench.
        const holds = role === 'c' || within(takeUp, putDown)
        const down = role === 'c' ? 0 : Math.max(moment(putDown), moment(takeUp))
        rest.set(.12, BENCH + .018, .36)
        // Two hands on whichever brush is being looked over.
        const looking = role === 'c' ? inside(start('inspect') + .7, start('tap') + .3) : inside(start('inspect') + .5, lay - .4)
        const wl = role === 'c' ? 1 : around(takeUp, putDown, .4)
        flip(C.copy(rest))
        way.copy(clipL).add(to.set(0, .012, .015))
        way.lerp(C, down)
        C.copy(way)
        if (role === 'c') {
          C.lerp(to.lerpVectors(clipL, clipR, .5), looking)
          cradle('L', C, 1 - looking)
          end('L', C, looking)
          closeL = .33
        } else {
          const w = Math.max(wl, down)
          cradle('L', C, w * (1 - down))
          end('L', C, down)
          closeL = grip(closeL, .42, w)
        }
        const tilt = role === 'c' ? looking * (-.7 + .5 * Math.sin(t * 1.4)) : 0
        if (holds) {
          flip(hold.grasp('L', self.model, way).add(to.set(0, .012, .015).lerp(point.set(.08, 0, 0), role === 'c' ? looking : down)))
          own.position.copy(way)
        } else own.position.copy(rest)
        own.rotation.set(tilt, 0, .12 * Math.sin((time + phase) * .9) * (holds ? 1 : 0) * (1 - looking))

        // Right hand: the shears, thumb and finger through the rings.
        const cuts = role === 'c' ? !within(start('inspect') + .3, start('tap') + 1) : within(takeUp, putDown)
        const wr = role === 'c' ? 1 - inside(start('inspect') - .3, start('tap') + 1.6) : around(takeUp, putDown, .4)
        const drop = role === 'c' ? Math.max(moment(start('inspect') + .3), moment(start('tap') + 1))
          : Math.max(moment(putDown), moment(takeUp))
        // The blades work along the tips of the other hand's brush.
        along.set(-1, -.1, -.25).normalize()
        flip(C.copy(own.position))
        C.x += .045 * Math.sin((time + phase) * 1.3) * snip
        C.y += .085
        point.copy(C).addScaledVector(along, -.15)
        if (!holds) point.copy(clipR)
        point.lerp(to.set(.14, BENCH + .012, -.3), drop)
        const w = Math.max(wr, drop)
        if (w > 0) hold.round('R', point, upAxis.set(0, 1, 0), along, w, .55)
        closeR = grip(closeR, .55 + .08 * Math.sin((time + phase) * 18) * snip, w)
        if (cuts) {
          hold.grasp('R', self.model, way)
          // Lying flat on the bench, rings one over the other in the fingers.
          const flat = drop
          side.set(0, 1 - flat, 0).addScaledVector(to.set(-along.z, 0, along.x).normalize(), flat).normalize()
          point.copy(along)
          point.y *= 1 - flat
          point.normalize()
          flip(way.addScaledVector(point, .043))
          shears.position.copy(way)
          flip(point)
          flip(side)
          upAxis.crossVectors(point, side)
          shears.quaternion.setFromRotationMatrix(frame.makeBasis(side, upAxis, point))
        } else {
          shears.position.set(-.14, BENCH + .006, .3).add(to.set(.03, 0, .025))
          shears.rotation.set(0, .9, 0)
        }
        shears.children.forEach((arm, i) => { arm.rotation.y = (i ? 1 : -1) * (.04 + .18 * Math.abs(Math.sin((time + phase) * 9)) * snip) })
        shears.visible = true

        // The one passed along.
        if (role === 'b') {
          const mine = within(gets, returns), laid = within(lay, lift)
          const set = Math.max(moment(lay), moment(lift))
          const reach = around(gets, returns, .5) * (laid ? set : 1)
          const two = inside(start('inspect') + .5, lay - .4, .7)
          rest.set(-.28, BENCH + .018, .34)
          C.copy(clipR).add(to.set(passOffset(1), .012, .015))
          C.lerp(to.set(0, (clipL.y + clipR.y) / 2 + .012, (clipL.z + clipR.z) / 2 + .015), two)
          C.lerp(flip(to.copy(rest)), set)
          if (reach > 0) {
            const ends = Math.max(two, set)
            cradle('R', way.copy(C).add(to.set(-passOffset(1), 0, 0)), reach * (1 - ends))
            end('R', C, reach * ends)
            closeR = grip(closeR, .33, reach)
          }
          if (two > 0) {
            end('L', C, two)
            closeL = grip(closeL, .42, two)
          }
          passed.visible = mine
          if (mine && !laid) {
            flip(hold.grasp('R', self.model, way).add(to.set(passOffset(1), .012, .015).lerp(point.set(-.08, 0, 0), Math.max(two, set))))
            passed.position.copy(way)
          } else passed.position.copy(rest)
          passed.rotation.set(two * (-.6 + .55 * Math.sin((t + at) * 1.4)), 0, 0)
        }
      }
      self.close('L', closeL)
      self.close('R', closeR)
      g.updateMatrixWorld(true)
      palm('R', R)

      thread.mesh.visible = tuft.visible = drawing > .2 && filling.visible
      // The tuft sits between the finger ends and the thumb.
      if (role === 'a') {
        tuft.position.copy(g.worldToLocal(bones.tipsR.getWorldPosition(R)))
        thread.between(q.copy(filling.position).add(new T.Vector3(-.07 + .006 * planted.filter(x => x.visible).length, .03, 0)), R)
      } else thread.mesh.visible = tuft.visible = false
      // Ragged until the shears have been along it: each tuft comes down to length in turn.
      const trimmed = (((at - start(role === 'c' ? 'tap' : 'work')) % length + length) % length) / 16
      standing.forEach((stem, i) => {
        const long = 1 + .7 * (1 - ease(trimmed * standing.length - i))
        stem.scale.y = long
        stem.position.y = .0125 + .0375 * long
      })
      clippings.forEach((bit, i) => {
        bit.visible = role !== 'a' && snip > 0
        // Each falls from the tips to the bench while the shears go.
        const fall = (time * 1.7 + i * .37) % 1
        bit.position.set(own.position.x - .06 + .009 * i + .02 * Math.sin(i * 5), Math.max(BENCH, own.position.y + .08 - .3 * fall * fall), own.position.z + .03 * Math.sin(i * 3) + .02 * fall)
      })
    })
    return g
  }
}

export const brushmakers: Record<string, () => T.Object3D> = {
  brushmaker1: maker('clerk', '#b8774c', 'a', 0),
  brushmaker2: maker('elder', '#c49a6a', 'b', 1.3),
  brushmaker3: maker('porter', '#a86a48', 'a', 2.9, 17),
  brushmaker4: maker('clerk', '#c8a070', 'b', 4.1, 17),
  brushmaker5: maker('porter', '#b08058', 'c', 5.6, 31),
}

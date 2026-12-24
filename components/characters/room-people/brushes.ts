// The brush makers along their bench. Each pair shares one timing: one threads bristles while the other trims,
// they talk, a brush head is passed along and looked over, bristles are tapped level, a back or a brow is eased,
// and it goes back again. The second pair run part of a loop behind the first, and the one at the end further still.
import * as T from 'three'
import { living } from './live'
import { rod } from './seated'
import { brushHead, steel, fibre } from './things'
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
    const filling = brushHead(), finished = [brushHead(), brushHead()]
    finished.forEach((brush, i) => brush.position.set(-.25, .775 + i * .05, .36))
    // Their tea, drunk when they ease their back.
    const cup = mug(), saucer = new T.Vector3(-.33, .803, .22)
    if (role === 'a') g.add(filling, cup, ...finished)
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

    run((clock, dt) => {
      const time = clock + late
      const length = motion.duration, at = time % length
      let snip = 0, drawing = 0
      const now = motion.apply(time, (now, left, right) => {
        const t = now.t, held = t - now.travel, work = ease(held / .5) * ease((now.hold - held) / .4)
        const beatTime = time + phase
        const busy = now.beat === 'thread' || now.beat === 'work' || (now.beat === 'tap' || now.beat === 'ease') && role !== 'a'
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
          right.x += .05 * Math.sin(beatTime * 1.3) * work
          right.y += .006 * Math.sin(beatTime * 13) * snip
          // The brush held low enough to leave their face in view.
          left.y -= .04 * work
          right.y -= .04 * work
        }
        if (now.beat === 'tap' && role === 'a') {
          const hit = Math.abs(Math.sin(beatTime * 6)) * work * ease(Math.sin(beatTime * 1.9) * 2 + 1)
          left.y += .05 * hit
          right.y += .05 * hit
        }
        if (now.beat === 'chat') {
          right.y += .05 * Math.max(0, Math.sin(beatTime * 3)) * work
          right.x += .03 * Math.sin(beatTime * 2) * work
        }
        if (now.beat === 'ease' && role === 'a') {
          const d = drinking(t)
          // Model space faces the other way from the group. The wrist stays behind what the fingers hold.
          right.lerp(q.set(-saucer.x + .02, saucer.y + .03, -saucer.z + .075), d.reach)
          self.model.worldToLocal(bones.head.localToWorld(q.set(.055, .022, -.152)))
          right.lerp(q, d.lift)
          bones.head.rotateX(.22 * d.tip)
          self.model.updateMatrixWorld(true)
        } else if (now.beat === 'ease') {
          right.x += .03 * Math.sin(beatTime * 4) * work
          right.y += .012 * Math.cos(beatTime * 4) * work
        }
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
      self.close('L', .6)
      self.close('R', beat === 'ease' && role === 'a' ? .25 + .5 * drinking(t).reach : beat === 'chat' || beat === 'ease' ? .25 : .7)
      self.update(time, dt, Math.max(laugh, beat === 'give' || beat === 'giveBack' ? .5 : .12))
      if (turned) {
        self.model.updateMatrixWorld(true)
        lookAt(self, other, turned)
      }
      if (talking) face({ aa: .3 * Math.max(0, Math.sin(time * 10)) * ease(Math.sin(time * 2.3) + .9), pp: .2 * Math.max(0, Math.sin(time * 7)) })
      if (laugh > .1) face({ aa: .4 * laugh })
      g.updateMatrixWorld(true)
      palm('L', L)
      palm('R', R)

      const sip = beat === 'ease' && role === 'a' ? drinking(t) : null
      cup.position.copy(saucer)
      cup.rotation.set(0, 0, 0)
      if (sip?.held) {
        palm('R', cup.position)
        cup.rotation.x = -1 * sip.tip
        // Raised, it sits in from the palm so the fingers lie beside it.
        cup.position.x += .048 * sip.lift
      }

      // The passed head: with A until B's fingers meet theirs, with B until it goes back.
      const gets = start('give') + 1.3, returns = start('giveBack') + 1.3
      const mine = role === 'a' ? at < gets || at >= returns : role === 'b' ? at >= gets && at < returns : false
      passed.visible = mine
      if (mine) {
        // B lays it on the bench between looking it over and giving it back.
        const down = role === 'b' ? ease((at - start('tap')) / .8) * ease((start('giveBack') + .7 - at) / .6) : 0
        passed.position.copy(role === 'a' ? L : R).add(q.set(role === 'a' ? -.02 : .02, .03, .02))
        passed.position.lerp(q.set(-.24, .79, .34), down)
        passed.rotation.set(beat === 'inspect' && role === 'b' ? -1 * ease(t / 1.5) + .9 * Math.sin(t * 1.4) * ease((t - 1.5) / .5) : 0, 0, 0)
      }
      // Each one's own work, in the left hand or waiting on the bench.
      // Taken up and set down over half a second, never jumping.
      const during = (from: string, to: string) => ease((at - start(from) - .7) / .5) * ease((start(to) + .7 - at) / .6)
      const atEnds = (to: string, from: string) => Math.max(ease((start(to) + .7 - at) / .6), ease((at - start(from) - .7) / .5))
      // The one trimming holds their own head until the other is handed to them, and again once it has gone.
      const working = role === 'b' ? atEnds('give', 'takeBack') : role === 'c' ? 1 : 0
      if (role !== 'a') {
        own.position.set(.12, .77, .36).lerp(q.copy(L).add(new T.Vector3(0, .025, 0)), working)
        own.rotation.set(0, 0, .25 * Math.sin((time + phase) * .9) * working)
      } else own.visible = false
      const cutting = role === 'b' ? working : role === 'c' ? 1 - during('inspect', 'tap') : 0
      shears.position.set(-.14, .76, .3).lerp(R, cutting)
      shears.rotation.set(0, .4 - 1.3 * cutting, 0)
      shears.children.forEach((arm, i) => { arm.rotation.y = (i ? 1 : -1) * (.05 + .22 * Math.abs(Math.sin((time + phase) * 9)) * snip) })
      shears.visible = role !== 'a'
      const tapping = role === 'a' ? during('inspect', 'ease') : 0
      thread.mesh.visible = tuft.visible = drawing > .2
      tuft.position.copy(R)
      if (role === 'a') {
        // In the left hand while being threaded, on the bench otherwise, then onto the stack and a bare one taken.
        const held = at < start('give') ? ease((start('give') - at) / .5) : ease((at - start('work') - .5) / .6)
        const stacked = ease((at - start('ease')) / 1) * (at < start('work') ? 1 : 0)
        filling.position.set(-.03, .775, .37).lerp(q.copy(L).add(new T.Vector3(.01, .015, .01)), held)
        filling.position.lerp(finished[1].position, stacked)
        filling.position.y += .08 * Math.sin(Math.PI * stacked)
        const pulls = (from: number, most: number) => Math.floor(Math.min(most, Math.max(0, at - from - 1.2)) * .8)
        const count = 3 + (at >= start('work') ? pulls(start('work'), 8) : 6 + pulls(0, 7))
        planted.forEach((stem, i) => stem.visible = i < count)
        thread.between(q.copy(filling.position).add(new T.Vector3(-.07 + .01 * count, .03, 0)), R)
      }
      // Ragged until the shears have been along it: each tuft comes down to length in turn.
      const trimmed = (((at - start(role === 'c' ? 'tap' : 'work')) % length + length) % length) / 16
      standing.forEach((stem, i) => {
        const long = 1 + .7 * (1 - ease(trimmed * standing.length - i))
        stem.scale.y = long
        stem.position.y = .0125 + .0375 * long
      })
      clippings.forEach((bit, i) => {
        bit.visible = role !== 'a' && cutting > .9
        // Each falls from the tips to the bench while the shears go, and lies there between cuts.
        const fall = snip > .3 ? (time * 1.7 + i * .37) % 1 : 1
        bit.position.set(own.position.x - .06 + .009 * i + .02 * Math.sin(i * 5), Math.max(.757, own.position.y - .24 * fall * fall), own.position.z + .03 * Math.sin(i * 3) + .02 * fall)
      })
      bundle.visible = role === 'a'
      bundle.position.set(.1, .78, .36).lerp(q.lerpVectors(L, R, .5), tapping)
      bundle.rotation.set(0, 0, Math.PI / 2 * (1 - tapping))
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

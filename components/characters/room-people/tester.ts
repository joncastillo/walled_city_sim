// The one on their feet at the brush works tries out each new broom: weighs it, thumps it, sweeps the floor with it,
// parts the bristles, shakes the loose ones out, holds it up for the bench to see and leans on it.
import * as T from 'three'
import { living } from './live'
import { brushHead, dough, fibre, wood } from './things'
import type { Clip } from '../people/clip'
import motionData from './tester-motion.json'
import plan from './tester-plan.json'

const ease = (t: number) => { const c = Math.min(1, Math.max(0, t)); return c * c * (3 - 2 * c) }
// How far up the handle from the head the left hand holds, in each step.
const grips: Record<string, number> = { sight: .55, sweep: .72, look: .2, shake: .42, sight2: .9, show: .42, rest: 1.08, lift: .6 }
const length = 1.35

export function brushTester() {
  const { g, self, motion, face, run } = living('porter', { top: '#c4885a' }, motionData as Clip, 0, plan)
  const { bones } = self
  const handle = new T.Mesh(new T.CylinderGeometry(.013, .013, length, 8), wood), head = brushHead()
  head.scale.setScalar(1.5)
  // Shavings and loose tufts off the bench, lying where the broom will find them.
  const home = Array.from({ length: 22 }, (_, i) => new T.Vector3(-.12 + .52 * ((i * .618) % 1), .008, .24 + .4 * ((i * .414) % 1)))
  const scraps = home.map((at, i) => {
    const bit = new T.Mesh(new T.BoxGeometry(.05 - .02 * (i % 3) / 2, .012, .016), i % 3 ? fibre : dough)
    bit.position.copy(at)
    bit.rotation.y = i * 2.4
    return bit
  })
  g.add(handle, head, ...scraps)
  const was = new T.Vector3()
  const q = new T.Vector3(), L = new T.Vector3(), R = new T.Vector3(), way = new T.Vector3(), bristle = new T.Vector3(), across = new T.Vector3(), axis = new T.Vector3()
  const up = new T.Vector3(0, 1, 0), basis = new T.Matrix4(), side = new T.Vector3()
  const palm = (hand: 'L' | 'R', out: T.Vector3) => {
    g.worldToLocal(bones[`hand${hand}`].getWorldPosition(out))
    g.worldToLocal(bones[`elbow${hand}`].getWorldPosition(q))
    return out.addScaledVector(q.subVectors(out, q).normalize(), .07)
  }
  run((time, dt) => {
    let shaking = 0
    const now = motion.apply(time, (now, left, right) => {
      const t = now.t, held = t - now.travel, work = ease(held / .4) * ease((now.hold - held) / .4)
      if (now.beat === 'sweep') {
        // Short strokes, pressing on the way back.
        const stroke = Math.sin(held * 3.8)
        left.z += .14 * stroke * work
        right.z += .07 * stroke * work
        left.x += .1 * Math.sin(held * .8) * work
      }
      if (now.beat === 'shake') {
        shaking = work * ease(Math.sin(held * 3.6) * 2 + 1)
        left.y += .085 * Math.sin(held * 14) * shaking
        left.x += .05 * Math.sin(held * 7) * shaking
        right.y -= .025 * Math.sin(held * 14) * shaking
      }
      if (now.beat === 'look') right.y += .02 * Math.sin(held * 2) * work
      if (now.beat === 'sight') {
        // Weighing it: two hefts across the body, a pause, two more.
        const heft = Math.sin(held * 7) * work * ease(Math.sin(held * 1.9) * 2 + .5)
        left.y += .045 * heft
        right.y += .045 * heft
      }
      if (now.beat === 'sight2') {
        // Stood upright and thumped on the floor to seat the bristles: a lift, then a quick drop.
        const u = (Math.max(0, held) / .85) % 1, raise = (u < .7 ? ease(u / .7) : 1 - ease((u - .7) / .12)) * work
        left.y += .11 * raise
        right.y += .11 * raise
      }
    })
    const beat = now.beat, t = now.t, held = t - now.travel
    bones.torso.rotateX(.012 * Math.sin(time * 1.5))
    // The trunk swings into each stroke of the sweep and carries the broom through a wide arc.
    if (beat === 'sweep' && held > 0) {
      const work = ease(held / .6) * ease((now.hold - held) / .6)
      bones.torso.rotateY(.3 * Math.sin(held * 3.8 - .5) * work)
      bones.torso.rotateX(-.06 * Math.max(0, Math.cos(held * 3.8)) * work)
    }
    if (beat === 'show' && held > 1) bones.head.rotateX(-.09 * Math.max(0, Math.sin(held * 4)))
    self.close('L', beat === 'look' ? .45 : .8)
    // The right hand leaves the handle to rest on the hip.
    const off = beat === 'rest' ? ease(t / now.travel) : beat === 'lift' ? 1 - ease(t / now.travel) : 0
    self.close('R', .8 - .55 * off)
    self.update(time, dt, beat === 'show' ? .6 : 0)
    if (beat === 'show' && held > 0 && held < 2.6) face({ aa: .3 * Math.max(0, Math.sin(time * 10)) * ease(Math.sin(time * 2.3) + .9) })
    g.updateMatrixWorld(true)
    palm('L', L)
    palm('R', R)
    // Close the fingers round the handle and run it through them. The hand on the hip keeps its own wrist.
    way.subVectors(L, R).normalize()
    axis.subVectors(g.localToWorld(q.copy(L)), g.localToWorld(side.copy(R)))
    g.worldToLocal(self.grip('L', axis, L))
    if (off < .5) g.worldToLocal(self.grip('R', axis, R))
    way.subVectors(L, R).normalize()
    way.lerp(q.set(0, -1, 0), off).normalize()
    const before = motion.at(time - t - .05).beat
    const grip = T.MathUtils.lerp(grips[before], grips[beat], ease(t / now.travel))
    // On the floor the head rests on its bristles.
    const end = q.copy(L).addScaledVector(way, grip)
    if (way.y < -.2 && end.y < .12) end.copy(L).addScaledVector(way, (L.y - .12) / -way.y)
    head.position.copy(end)
    handle.position.copy(end).addScaledVector(way, -length / 2)
    handle.quaternion.setFromUnitVectors(up, way)
    // Bristles stand square to the handle, downwards where they can.
    bristle.set(0, -1, 0).addScaledVector(way, way.y)
    if (bristle.lengthSq() < .05) bristle.set(0, 0, 1).addScaledVector(way, -way.z)
    bristle.normalize()
    across.crossVectors(bristle, way).normalize()
    side.crossVectors(across, bristle)
    head.quaternion.setFromRotationMatrix(basis.makeBasis(across, bristle, side))
    // Each forward stroke drives what it meets ahead of the head, into a heap at the far end.
    const forward = head.position.z - was.z
    if (beat === 'sweep' && head.position.y < .24 && forward > 0 && forward < .3) for (const bit of scraps) {
      const reach = bit.position.z - head.position.z
      if (Math.abs(bit.position.x - head.position.x) < .16 && reach > -.08 && reach < .05) {
        bit.position.z = head.position.z + .05 + .025 * ((bit.id * .618) % 1)
        bit.rotation.y += forward * 6
      }
    }
    was.copy(head.position)
    // Swept up and fresh ones dropped while the bench is being talked to and nobody is looking down.
    const swept = beat === 'show' ? ease((t - 1) / 1.2) : 0
    scraps.forEach((bit, i) => {
      if (swept > .5) bit.position.copy(home[i])
      bit.scale.setScalar(beat === 'show' ? Math.abs(1 - 2 * swept) : 1)
    })
    // Halfway through the rest the free hand comes off the hip and draws the sleeve across the forehead.
    const wipe = beat === 'rest' ? ease((held - 1.2) / .9) * ease((4.2 - held) / .9) : 0
    if (wipe > 0) {
      const across = Math.sin((held - 2.1) * 3.2)
      g.worldToLocal(bones.head.localToWorld(q.set(.05 * across, .075, -.15)))
      bones.handR.quaternion.identity()
      self.reach('R', g.localToWorld(R.lerp(q, wipe)))
      bones.head.rotateX(.1 * wipe)
    }
    // Looking it over, the right hand leaves the handle to draw its fingers along the tufts and back.
    const testing = beat === 'look' ? ease(held / .6) * ease((now.hold - held) / .6) : 0
    if (testing > 0) {
      q.copy(head.position).addScaledVector(across, .11 * Math.sin(held * 2.8)).addScaledVector(bristle, .095)
      bones.handR.quaternion.identity()
      self.reach('R', g.localToWorld(R.lerp(q, testing)))
      self.close('R', T.MathUtils.lerp(.8, .35 + .15 * Math.sin(held * 5.6), testing))
      // Eyes on the tufts.
      bones.head.rotateX(-.3 * testing)
    }
  })
  return g
}

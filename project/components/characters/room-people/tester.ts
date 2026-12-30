// The one on their feet at the brush works tries out each new broom: weighs it, thumps it, sweeps the floor with it,
// parts the bristles, shakes the loose ones out, holds it up for the bench to see and leans on it.
import * as T from 'three'
import { living } from './live'
import { breathe, during, hands, soft, type Way } from './hands'
import { brushHead, dough, fibre, wood } from './things'
import { mixShapes } from '../people/hand'
import { POSES, barHold, barPoint, fingering, pinching } from './finger-shapes'
import type { Clip } from '../people/clip'
import motionData from './tester-motion.json'
import plan from './tester-plan.json'

const ease = (t: number) => { const c = Math.min(1, Math.max(0, t)); return c * c * (3 - 2 * c) }
// How far up the handle from the head the left hand holds, in each step.
const grips: Record<string, number> = { sight: .55, sweep: .72, look: .2, shake: .42, sight2: .9, show: .42, rest: 1.08, lift: .6 }
const length = 1.35
// How far round the handle the fingers come in each step, left and right: the turn at which each wrist can bring
// its fist nearest to lying along the handle.
const round: Record<string, [number, number]> = {
  sight: [-.7, .7], sweep: [1.7, 0], look: [-1.05, -2.1], shake: [1.4, .5], sight2: [.6, 0], show: [-.35, .4], rest: [.8, 0], lift: [-.7, .7],
}
// Which way the right thumb points along the handle in each step: 1 towards the head, -1 away from it.
const thumbs: Record<string, number> = { sight: 1, sweep: -1, look: 1, shake: -1, sight2: -1, show: 1, rest: 1, lift: 1 }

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
  const q = new T.Vector3(), L = new T.Vector3(), R = new T.Vector3(), way = new T.Vector3(), bristle = new T.Vector3(), across = new T.Vector3()
  const up = new T.Vector3(0, 1, 0), basis = new T.Matrix4(), side = new T.Vector3()
  const h = hands(g, self), hip = new T.Vector3(), brow = new T.Vector3(), fore = new T.Vector3(), palmWay = new T.Vector3()
  const asWay = (a: T.Vector3): Way => [a.x, a.y, a.z]
  const fingers = fingering(self)
  // Where the handle lies in each fist, and the fingers closed on it wherever it runs.
  const inFist = { L: barPoint(self, 'L', .013, h.palm('L')), R: barPoint(self, 'R', .013, h.palm('R')) }
  const holding = { L: barHold(self, 'L', h.palm('L')), R: barHold(self, 'R', h.palm('R')) }
  const handleA = new T.Vector3(), handleB = new T.Vector3(), way_ = new T.Vector3()
  function onHandle(hand: 'L' | 'R') {
    // The handle's two ends as the hand sees them.
    way_.set(0, length / 2, 0).applyQuaternion(handle.quaternion)
    handleA.copy(handle.position).add(way_)
    handleB.copy(handle.position).sub(way_)
    bones[`hand${hand}`].updateWorldMatrix(true, false)
    bones[`hand${hand}`].worldToLocal(g.localToWorld(handleA))
    bones[`hand${hand}`].worldToLocal(g.localToWorld(handleB))
    return holding[hand](handleA, handleB, .013)
  }
  const axisR = new T.Vector3(), axisL = new T.Vector3()
  // The outside bundle on the row nearest the hands. Keep its root fixed in the wooden back.
  const tuft = head.children.filter(o => o.position.z < 0)
    .reduce((a, b) => a.position.x > b.position.x ? a : b) as T.Mesh<T.CylinderGeometry>
  const { height, radiusTop } = tuft.geometry.parameters
  const restAngle = tuft.rotation.z
  const root = up.clone().multiplyScalar(-height / 2).applyQuaternion(tuft.quaternion).add(tuft.position)
  const tuftTip = new T.Vector3(), reach = new T.Vector3(), normal = new T.Vector3()
  const pinch = pinching(self, 'R', radiusTop * head.scale.x)
  // Align the gap between the pads across the tuft, with the wrist beyond the bristle ends.
  const wristOut = pinch.at.clone().negate().projectOnPlane(pinch.apart).normalize()
  const fromPads = new T.Quaternion().setFromRotationMatrix(new T.Matrix4().makeBasis(
    pinch.apart, wristOut, new T.Vector3().crossVectors(pinch.apart, wristOut),
  )).invert()
  const padTurn = new T.Quaternion(), padAxis = new T.Vector3()
  const ready = mixShapes(POSES.open, pinch.shape, .65)
  const wrists = [new T.Quaternion(), new T.Quaternion()], free = [new T.Quaternion(), new T.Quaternion(), new T.Quaternion()]
  // Fingers wrapped round the handle, thumb towards the head of the broom, the wrist in line with the forearm.
  const grasp = new T.Vector3()
  const pivot = new T.Vector3(), knuckles = new T.Vector3(), shaft = new T.Vector3(), cross = new T.Vector3()
  const swivel = new T.Quaternion(), toShoulder = new T.Matrix4()
  // Swing the elbow about the shoulder-to-grip line. This leaves the grip in place and keeps
  // the wrist bend the arm solver allowed. Work in the shoulder parent's frame.
  function alignGrip(hand: 'L' | 'R', weight: number) {
    if (weight <= 0) return
    const arm = bones[`arm${hand}`], wrist = bones[`hand${hand}`], parent = arm.parent!
    wrist.updateWorldMatrix(true, false)
    toShoulder.copy(parent.matrixWorld).invert()
    shaft.copy(way).transformDirection(g.matrixWorld).transformDirection(toShoulder)
    toShoulder.multiply(wrist.matrixWorld)
    pivot.copy(inFist[hand]).applyMatrix4(toShoulder).sub(arm.position).normalize()
    knuckles.copy(self.curl[hand]).transformDirection(toShoulder)

    // Follow the nearer direction of the shaft. Fade the correction during a turnover
    // and when the shaft points along the arm, where swivelling has little effect.
    const match = knuckles.dot(shaft)
    knuckles.projectOnPlane(pivot)
    shaft.projectOnPlane(pivot)
    const sine = cross.crossVectors(knuckles, shaft).dot(pivot)
    const cosine = knuckles.dot(shaft)
    const angle = Math.atan2(sine * match, Math.max(.12, cosine * match))
    arm.quaternion.premultiply(swivel.setFromAxisAngle(pivot, weight * .35 * Math.tanh(angle / .35)))
  }
  let from = 'sight', to = 'sight', turned_ = 1
  function hold(hand: 'L' | 'R', axis: T.Vector3, weight: number) {
    const side = hand === 'L' ? 0 : 1
    // Fingers forward, down and a little inward, as far as the handle lets them.
    fore.set(hand === 'L' ? -.35 : .35, -.35, 1)
    fore.addScaledVector(axis, -fore.dot(axis)).normalize()
    fore.applyAxisAngle(axis, T.MathUtils.lerp(round[from][side], round[to][side], turned_))
    palmWay.crossVectors(fore, axis).multiplyScalar(hand === 'L' ? 1 : -1)
    // The elbow goes wherever it must for the fist to lie round the handle where it is.
    h.place(hand, h.inHand(hand, inFist[hand], grasp), asWay(fore), asWay(palmWay), weight, inFist[hand])
  }
  run((time, dt) => {
    let shaking = 0
    const now = motion.apply(time, (now, left, right) => {
      const t = now.t, held = t - now.travel, work = ease(held / .6) * ease((now.hold - held) / .6)
      if (now.beat === 'sweep') {
        // Short strokes, pressing on the way back.
        const stroke = Math.sin(held * 3.8)
        left.z += .14 * stroke * work
        right.z += .07 * stroke * work
        left.x += .1 * Math.sin(held * .8) * work
      }
      if (now.beat === 'shake') {
        shaking = work * ease(Math.sin(held * 3.6) * 2 + 1)
        left.y += .07 * Math.sin(held * 13) * shaking
        left.x += .04 * Math.sin(held * 6.5) * shaking
        right.y -= .022 * Math.sin(held * 13) * shaking
      }
      if (now.beat === 'look') right.y += .02 * Math.sin(held * 2) * work
      if (now.beat === 'sight') {
        // Weighing it: two hefts across the body, a pause, two more.
        const heft = Math.sin(held * 7) * work * ease(Math.sin(held * 1.9) * 2 + .5)
        left.y += .04 * heft
        right.y += .04 * heft
      }
      if (now.beat === 'sight2') {
        // Stood upright and thumped on the floor to seat the bristles: a lift, then a quick drop.
        const u = (Math.max(0, held) / .85) % 1, raise = (u < .7 ? ease(u / .7) : 1 - ease((u - .7) / .14)) * work
        left.y += .11 * raise
        right.y += .11 * raise
      }
      breathe(self, time, 1, 1.5)
    })
    const beat = now.beat, t = now.t, held = t - now.travel, stop = now.travel + now.hold
    // The trunk swings into each stroke of the sweep and carries the broom through a wide arc.
    if (beat === 'sweep' && held > 0) {
      const work = ease(held / .6) * ease((now.hold - held) / .6)
      bones.torso.rotateY(.3 * Math.sin(held * 3.8 - .5) * work)
      bones.torso.rotateX(-.06 * Math.max(0, Math.cos(held * 3.8)) * work)
    }
    if (beat === 'show' && held > 1) bones.head.rotateX(-.09 * Math.max(0, Math.sin(held * 4)) * ease((now.hold - held) / .5))
    self.update(time, dt, beat === 'show' ? .6 * ease(t / 1) : 0)
    if (beat === 'show' && held > 0 && held < 2.6) face({ aa: .3 * Math.max(0, Math.sin(time * 10)) * ease(Math.sin(time * 2.3) + .9) })
    g.updateMatrixWorld(true)
    // The right hand leaves the handle to rest on the hip.
    const off = beat === 'rest' ? soft(t / now.travel) : beat === 'lift' ? 1 - soft(t / (now.travel + .5)) : 0
    h.inHand('L', inFist.L, L)
    h.inHand('R', inFist.R, R)
    way.subVectors(L, R).normalize()
    // Turn each wrist round the handle, then once more now the hands have settled. The right hand takes it from
    // above for the shaking and the thumping: it lets go, turns over and takes hold again.
    const before = motion.at(time - t - .05).beat
    const turnOver = soft(t / now.travel), was_ = thumbs[before], is_ = thumbs[beat]
    const regrip = was_ === is_ ? 0 : Math.sin(Math.PI * turnOver)
    // The arms stay as the body clip has them, so the handle goes wherever the two fists are.
    // Once the broom stands on its own on one fist, that fist turns to the upright handle.
    from = before, to = beat, turned_ = turnOver
    hold('L', axisL.copy(way).lerp(q.set(.04, -1, .05).normalize(), off).normalize(), 1)
    hold('R', axisR.copy(way).multiplyScalar(was_), 1 - off)
    // The second turn starts from the first, so the hand rolls over between them.
    if (was_ !== is_) hold('R', axisR.copy(way).multiplyScalar(is_), turnOver * (1 - off))
    // No wrist turns faster than a wrist can.
    for (const [i, joint] of [bones.handL, bones.handR].entries()) {
      if (dt < .2) joint.quaternion.copy(wrists[i].rotateTowards(joint.quaternion, 9 * dt))
      else wrists[i].copy(joint.quaternion)
    }
    way.subVectors(h.inHand('L', inFist.L, L), h.inHand('R', inFist.R, q)).normalize()
    if (regrip > 0) h.place('R', q.copy(h.inHand('R', inFist.R, R)).addScaledVector(h.dirInHand('R', h.palm('R'), palmWay), -.055), asWay(h.dirInHand('R', fore.set(0, -1, 0), fore)), asWay(palmWay), regrip, inFist.R)
    g.worldToLocal(bones.hips.localToWorld(hip.set(.185, .03, -.015)))
    h.place('R', hip, [.45, -.75, .3], [.8, .1, .25], off)
    way.lerp(q.set(.04, -1, .05).normalize(), off).normalize()
    const grip = T.MathUtils.lerp(grips[before], grips[beat], soft(t / now.travel))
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
    const wipe = beat === 'rest' ? during(held, 1.1, 4.4, 1.1) : 0
    if (wipe > 0) {
      const over = Math.sin((held - 2.2) * 2.8)
      g.worldToLocal(bones.head.localToWorld(brow.set(.012 + .065 * over, .11, -.14)))
      h.place('R', brow, [.9, .35, -.1], [.05, -.15, 1], wipe)
      bones.head.rotateX(.1 * wipe)
    }
    // Close before pulling. Let the tuft spring back faster than the hand draws it out.
    const testing = beat === 'look' ? during(t, now.travel * .7, stop, 1, 1.1) : 0
    const squeeze = during(held, .65, 1.95, .32, .24) + during(held, 2.25, 3.65, .38, .3)
    const pull = testing * (during(held, 1.05, 1.85, .48, .18) + .7 * during(held, 2.7, 3.5, .4, .16))
    if (tuft.rotation.z !== restAngle - .14 * pull) {
      tuft.rotation.z = restAngle - .14 * pull
      tuft.position.copy(up).multiplyScalar(height / 2).applyQuaternion(tuft.quaternion).add(root)
    }
    const testPose = testing > 0 ? mixShapes(ready, pinch.shape, squeeze) : ready
    if (testing > 0) {
      // Follow the moving tips on both sides of the pinch, lifting clear between tries.
      tuftTip.copy(up).multiplyScalar(height / 2).applyQuaternion(tuft.quaternion).add(tuft.position)
      tuftTip.multiply(head.scale).applyQuaternion(head.quaternion).add(head.position)
      tuftTip.addScaledVector(bristle, .028 * (1 - squeeze))
      const pads = self.jointsIn('R', 'thumb', testPose)[3].lerp(self.jointsIn('R', 'index', testPose)[3], .5)
      padAxis.set(0, 0, -1).applyQuaternion(tuft.quaternion).applyQuaternion(head.quaternion)
      reach.copy(bristle).addScaledVector(across, .55).projectOnPlane(padAxis).normalize()
      normal.crossVectors(padAxis, reach)
      padTurn.setFromRotationMatrix(basis.makeBasis(padAxis, reach, normal)).multiply(fromPads)
      fore.set(0, -1, 0).applyQuaternion(padTurn)
      palmWay.copy(h.palm('R')).applyQuaternion(padTurn)
      h.place('R', tuftTip, asWay(fore), asWay(palmWay), testing, pads)
      bones.head.rotateX(-.3 * testing)
    }
    // Nor can the free arm: the solver may swap the elbow from one side to the other on the way to the hip.
    for (const [i, joint] of [bones.armR, bones.elbowR, bones.handR].entries()) {
      if (dt < .2) joint.quaternion.copy(free[i].rotateTowards(joint.quaternion, [5, 6, 9][i] * dt))
      else free[i].copy(joint.quaternion)
    }
    alignGrip('L', 1)
    alignGrip('R', 1 - ease(Math.max(regrip / .35, testing / .05, off / .08)))
    fingers('L', onHandle('L'), time, dt, 0, 14)
    // The right hand opens to leave the handle or turn over on it, and closes on it again.
    const right = regrip > .35 ? POSES.open
      : testing > .05 ? mixShapes(POSES.open, testPose, soft((testing - .2) / .7))
      : wipe > .3 ? POSES.loose
      : off > .9 ? POSES.laid : off > .08 ? POSES.open : onHandle('R')
    // The pinch already eases in and out. Keep the pads in time with the bending fibres.
    const stir = right === POSES.loose || right === POSES.laid ? 1 : 0
    fingers('R', right, time, dt, stir, testing === 1 ? 60 : 12)
  })
  return g
}

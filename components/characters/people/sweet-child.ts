// The child on the tobacco shop's freezer lid: takes a sweet from the jar, unwraps it over a knee, holds it up to
// the light, eats it and chews while watching the street, waves to someone, yawns and starts on the paper again. The legs stay as
// they were posed, since the shorts are built round them; sweet-motion.json (tools-project/motion/gestures.py)
// moves the trunk, head and hands.
import * as T from 'three'
import type { Person } from '.'
import { carried, holdAt, lipsOf, mirrored, player, steady, turnWrist, wayBlend, type Clip, type Way, type Ways } from './clip'
import { onDraw } from '../room-people/live'
import { holdOf } from './pose'
import motion from './sweet-motion.json'
import plan from './sweet-plan.json'

const ease = (t: number) => { const c = Math.min(1, Math.max(0, t)); return c * c * (3 - 2 * c) }

// How the hands are turned: pinching the paper, resting on a knee, down into the jar, up to the light and the
// mouth, waving and stretching.
const pinch: Way = [[.8, -.1, -.6], [.2, .55, .8]], rest: Way = [[.45, -.35, -.82], [0, -.9, .4]], reachUp: Way = [[.05, 1, .05], [0, .1, -1]]
const both = (way: Way) => ({ L: way, R: mirrored(way) })
const ways: Ways = {
  unwrap: both(pinch),
  look: both(rest), chew: both(rest),
  // The right hand down into the jar, then up with what it found.
  take: { L: rest, R: [[.15, -.9, -.4], [-1, -.15, -.1]] },
  show: { L: rest, R: [[-.45, .85, -.25], [-.6, -.1, .8]] },
  eat: { L: rest, R: [[-.75, .55, -.35], [-.45, .1, .9]] },
  wave: { L: [[0, 1, -.1], [0, 0, -1]], R: mirrored(rest) },
  yawn: both(reachUp),
}

export function sweetChild(child: Person) {
  const { model, bones } = child
  const clip = player(child, motion as Clip, plan)
  const legs = (['hips', 'hipL', 'kneeL', 'ankleL', 'hipR', 'kneeR', 'ankleR'] as const).map(name => bones[name])
  const sat = legs.map(bone => ({ bone, at: bone.position.clone(), turn: bone.quaternion.clone() }))
  const glass = new T.MeshStandardMaterial({ color: '#cfe4e2', roughness: .15, transparent: true, opacity: .4 })
  const red = new T.MeshStandardMaterial({ color: '#c8241c', emissive: '#4a0c08', roughness: .35 })
  const paper = new T.MeshStandardMaterial({ color: '#f1d24a', emissive: '#4c3e10', roughness: .5 })
  // The jar of sweets at the child's right hand.
  const jar = new T.Group(), inside = new T.IcosahedronGeometry(.022, 0)
  const body = new T.Mesh(new T.CylinderGeometry(.062, .062, .15, 16, 1, true), glass)
  body.position.y = .075
  const rim = new T.Mesh(new T.TorusGeometry(.062, .008, 8, 20).rotateX(Math.PI / 2), paper)
  rim.position.y = .15
  jar.add(body, rim)
  for (let i = 0; i < 16; i++) {
    const bit = new T.Mesh(inside, i % 3 ? red : paper)
    bit.position.set(.032 * Math.cos(i * 2.4), .022 + i * .006, .032 * Math.sin(i * 2.4))
    jar.add(bit)
  }
  jar.position.set(.27, .5, -.09)
  // A boiled sweet in its paper, the two ends twisted.
  const sweet = new T.Group(), ball = new T.Mesh(new T.SphereGeometry(.022, 10, 8), red)
  const twists = [-1, 1].map(side => {
    const end = new T.Mesh(new T.ConeGeometry(.019, .034, 8), paper)
    end.rotation.z = side * Math.PI / 2
    end.position.x = side * .033
    return end
  })
  sweet.add(ball, ...twists)
  // Rewritten every frame, so the batcher must leave it alone.
  ball.geometry.userData.live = twists[0].geometry.userData.live = twists[1].geometry.userData.live = true
  model.add(jar, sweet)
  const spin = new T.Quaternion(), axis = new T.Vector3()
  // A child cannot sit still: the free knee swings out and back about the line from hip to heel, so the foot
  // stays where it is, and the toes tap in short runs.
  const fidget = (time: number) => {
    model.updateMatrixWorld(true)
    bones.hips.worldToLocal(bones.ankleL.getWorldPosition(axis)).sub(bones.hipL.position).normalize()
    bones.hipL.quaternion.premultiply(spin.setFromAxisAngle(axis, .16 * Math.sin(time * 4.6) * ease(Math.sin(time * .55) * 2 + .6)))
    bones.ankleR.rotateX(.35 * Math.max(0, Math.sin(time * 7.5)) * ease(Math.sin(time * .7 + 2) * 2 - .4))
    model.updateMatrixWorld(true)
  }
  const part = new T.Vector3(), left = new T.Vector3(), right = new T.Vector3()
  // A point on a hand, in the model's space: the grip under the knuckles, or the fingertips.
  const on = (name: 'gripL' | 'gripR' | 'endsL' | 'endsR', out: T.Vector3) => model.worldToLocal(bones[name].getWorldPosition(out))
  const lips = lipsOf(child), carry = carried(), settleWrists = steady(child), blend = wayBlend(model, ways)
  const turn = new T.Quaternion(), flick = new T.Quaternion(), facing = new T.Quaternion(), along = new T.Vector3()
  const aims = { L: new T.Vector3(), R: new T.Vector3() }, want = new T.Vector3(), tip = new T.Vector3(), held = new T.Vector3()
  // Bring a hand's fingertips to a point in the model's space, by weight.
  const pinchAt = (side: 'L' | 'R', at: T.Vector3, way: T.Quaternion, weight: number, pole?: T.Vector3) => {
    for (let pass = 0; pass < 2; pass++) {
      bones[`ends${side}`].getWorldPosition(tip)
      bones[`hand${side}`].localToWorld(held.copy(holdOf(side)))
      model.localToWorld(want.copy(at)).sub(tip.sub(held))
      holdAt(child, side, want, way, weight, pole)
    }
  }
  const beats = motion.beats
  // How closed each hand is in a step.
  const curled: Record<string, [number, number]> = { unwrap: [.7, .7], take: [.4, .3], show: [.35, .62], eat: [.45, .65], wave: [.5, .3], yawn: [.8, .15] }
  const meet = new T.Vector3(), mouthAt = new T.Vector3()
  onDraw(model, (time, dt) => {
    const now = clip.apply(time, (now, hand, other) => {
      // apply() has just sat the body by the clip: put the legs back as built before the arms reach.
      for (const { bone, at, turn } of sat) bone.position.copy(at), bone.quaternion.copy(turn)
      model.updateMatrixWorld(true)
      const t = now.t - now.travel, work = ease(t / .4) * ease((now.hold - t) / .4)
      fidget(time)
      if (now.pose === 'wave') hand.x += .06 * Math.sin(t * 8.5) * work, hand.y += .012 * Math.cos(t * 17) * work
      carry(now.index, time, hand, other)
      aims.L.copy(hand)
      aims.R.copy(other)
    }, (now, poles) => {
      const t = now.t - now.travel, work = ease(t / .4) * ease((now.hold - t) / .4)
      const before = beats[(now.index + beats.length - 1) % beats.length], s = ease(now.t / Math.max(.3, now.travel))
      const was = curled[before.pose] ?? [.3, .3], is = curled[now.pose] ?? [.3, .3]
      // The fingers close as the hand arrives, and are never quite still.
      const idle = .04 * Math.sin(time * 1.7)
      child.close('L', was[0] + (is[0] - was[0]) * s + idle)
      child.close('R', now.pose === 'take' ? .2 + .5 * ease((t + .15) / .4) : was[1] + (is[1] - was[1]) * s - idle)
      model.updateMatrixWorld(true)
      // Both hands on the sweet: the paper's two ends between their fingertips, clear above the knee.
      meet.copy(aims.L).add(aims.R).multiplyScalar(.5)
      // Picking at the paper: the fingers turn against each other in short bursts.
      const busy = now.pose === 'unwrap' ? work * ease(Math.sin(t * 2.2) * 2 + 1) : 0
      for (const side of ['L', 'R'] as const) {
        const sign = side === 'L' ? -1 : 1
        const { weight } = blend(before.pose, now.pose, s, side, turn)
        let flex = .4 * sign * Math.sin(t * 9) * busy
        if (flex) turn.premultiply(flick.setFromAxisAngle(along.set(1, 0, 0).applyQuaternion(model.getWorldQuaternion(facing)), flex))
        if (side === 'L' && now.pose === 'wave')
          turn.premultiply(flick.setFromAxisAngle(along.set(0, 0, 1).applyQuaternion(model.getWorldQuaternion(facing)), .4 * Math.sin(t * 8.5 - .6) * work))
        const two = now.pose === 'unwrap' ? before.pose === 'unwrap' ? 1 : s : before.pose === 'unwrap' ? 1 - s : 0
        if (two > .001) {
          mouthAt.copy(meet)
          mouthAt.x += sign * .03 + .007 * Math.sin(t * 9 + sign) * busy
          mouthAt.y += .009 * sign * Math.cos(t * 9) * busy
          pinchAt(side, mouthAt, turn, two, poles[side])
        } else turnWrist(child, side, turn, weight)
      }
      // Fingertips down among the sweets and out with one.
      const jarred = now.pose === 'take' ? ease((now.t - now.travel * .25) / (now.travel * .75)) * ease((now.travel + now.hold - now.t) / .35) : 0
      if (jarred > 0) {
        blend('take', 'take', 1, 'R', turn)
        mouthAt.copy(jar.position)
        mouthAt.x -= .012
        mouthAt.y += .125 - .035 * Math.sin(Math.PI * ease((t + .15) / .8))
        pinchAt('R', mouthAt, turn, jarred, poles.R)
      }
      // To the lips.
      const fed = now.pose === 'eat' ? ease(now.t / now.travel) : before.pose === 'eat' ? 1 - ease(now.t / .6) : 0
      if (fed > 0) {
        blend('eat', 'eat', 1, 'R', turn)
        model.worldToLocal(bones.head.localToWorld(mouthAt.copy(lips)))
        mouthAt.z -= .012
        pinchAt('R', mouthAt, turn, fed, poles.R)
      }
      settleWrists(time)
    })
    const beat = now.pose, t = now.t
    // A foot's worth of fidget: the trunk rocks while waiting on the sweet to melt.
    if (beat === 'chew') bones.torso.rotateZ(.06 * Math.sin((t - now.travel) * 2.4) * ease((t - now.travel) / .5) * ease((now.travel + now.hold - t) / .5))
    // Twice round the light to see through it.
    if (beat === 'show') sweet.userData.turn = (t - now.travel) * 2.6
    child.update(time, dt, beat === 'show' ? .7 * ease(t / now.travel) : 0)
    const yawn = beat === 'yawn' ? ease((t - now.travel * .5) / .5) * ease((now.travel + now.hold - t) / .5) : 0
    const shut = beat === 'yawn' ? yawn : 0
    const chew = beat === 'chew' ? .25 * Math.max(0, Math.sin(t * 8)) : 0
    const open = beat === 'eat' ? .6 * ease((t - now.travel * .5) / .3) * ease((now.travel + now.hold - t) / .3) : 0
    model.traverse(o => {
      const mesh = o as T.Mesh, i = mesh.morphTargetDictionary?.aa, lids = mesh.morphTargetDictionary?.blink
      if (i !== undefined) mesh.morphTargetInfluences![i] = Math.max(yawn, chew, open)
      if (lids !== undefined && shut) mesh.morphTargetInfluences![lids] = shut
    })
    model.updateMatrixWorld(true)
    on('endsR', right)
    // In the left hand the paper lies between the fingers and the palm.
    on('endsL', left).lerp(on('gripL', part), .5)
    // In the jar until the fingers reach it, then in them until it is in the mouth. The paper stays behind in
    // the left hand, to be smoothed out until the next one.
    const taken = beat !== 'take' && beat !== 'chew' && beat !== 'wave' && beat !== 'yawn' || t > now.travel
    const eaten = beat === 'chew' || beat === 'wave' || beat === 'yawn' || beat === 'eat' && t > now.travel * 1.3
    const bare = beat === 'show' || beat === 'eat'
    const first = now.index < 2 || now.index > 8
    sweet.visible = taken && !eaten
    ball.visible = !first
    for (const end of twists) end.visible = !bare
    sweet.position.copy(right)
    if (beat === 'unwrap') sweet.position.lerp(on('endsL', part), .5)
    // Only the paper, held in the left hand, once it is eaten.
    if (beat === 'unwrap' && first) {
      sweet.visible = true
      ball.visible = false
      for (const end of twists) end.visible = true
    } else if (eaten || first) {
      sweet.visible = true
      ball.visible = false
      for (const end of twists) end.visible = true
      sweet.position.copy(left)
    }
    if (beat === 'take' && t < now.travel) sweet.visible = false
    sweet.position.y += .004
    // With nothing in it the paper is crumpled together.
    twists.forEach((end, i) => end.position.x = (i ? 1 : -1) * (ball.visible || beat === 'unwrap' ? .033 : .012))
    // The last of the way is between the lips.
    if (beat === 'eat' && !eaten) sweet.position.lerp(model.worldToLocal(bones.head.localToWorld(part.copy(lips))), ease((t - now.travel * .9) / .4))
    sweet.rotation.set(0, beat === 'show' ? sweet.userData.turn ?? 0 : .5, beat === 'show' ? .3 : 0)
  })
}

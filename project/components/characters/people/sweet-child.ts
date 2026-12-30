// The child on the tobacco shop's freezer lid: takes a sweet from the jar, unwraps it over a knee, holds it up to
// the light, eats it and chews while watching the street, waves to someone, yawns and starts on the paper again. The legs stay as
// they were posed, since the shorts are built round them; sweet-motion.json (tools/motion/gestures.py)
// moves the trunk, head and hands.
import * as T from 'three'
import { HAND_SHAPES, mixShapes, type HandShape, type Person } from '.'
import { fingerPlay, idle, lipsOf, pinchOf, placeHand, turnOf } from './finger-play'
import { loosePaper, twistedEnd } from './sweet-paper'
import { handTurn } from './pose'
import type { Side } from './skeleton'
import { player, turnIn, turnWrist, type Clip } from './clip'
import { onDraw } from '../room-people/live'
import motion from './sweet-motion.json'
import plan from './sweet-plan.json'

const ease = (t: number) => { const c = Math.min(1, Math.max(0, t)); return c * c * (3 - 2 * c) }

export function sweetChild(child: Person, jarHeight: number) {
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
  jar.position.set(.27, jarHeight, -.09)
  // A boiled sweet in its paper, the two ends twisted.
  const sweet = new T.Group(), ball = new T.Mesh(new T.SphereGeometry(.016, 14, 10), red)
  const foil = paper.clone()
  foil.side = T.DoubleSide
  foil.roughness = .38
  const twists = [-1, 1].map(side => twistedEnd(foil, side))
  sweet.add(ball, ...twists)
  ball.geometry.userData.live = true
  const { mesh: wrapper, fold } = loosePaper(foil)
  jar.name = 'sweet jar'
  sweet.name = 'sweet'
  wrapper.name = 'sweet paper'
  model.add(jar, sweet, wrapper)
  const spin = new T.Quaternion(), axis = new T.Vector3()
  const offset = new T.Vector3(), unworld = new T.Matrix4()
  // A child cannot sit still: the free knee swings out and back about the line from hip to heel, so the foot
  // stays where it is, and the toes tap in short runs.
  const fidget = (time: number) => {
    model.updateMatrixWorld(true)
    bones.hips.worldToLocal(bones.ankleL.getWorldPosition(axis)).sub(bones.hipL.position).normalize()
    const lift = .02 + .038 * (.5 + .5 * Math.sin(time * 4.6)) * ease(Math.sin(time * .55) * 2 + .6)
    bones.hipL.quaternion.premultiply(spin.setFromAxisAngle(axis, lift))
    // The toes come up about the heel. Let the knee flex enough to
    // clear the thickness of the sole as the foot rocks back.
    const tap = Math.max(0, Math.sin(time * 7.5)) ** 2 * ease(Math.sin(time * .7 + 2) * 2 - .4)
    bones.kneeR.rotateX(.016 * tap)
    bones.ankleR.rotateX(.124 * tap)
    model.updateMatrixWorld(true)
  }
  const part = new T.Vector3(), left = new T.Vector3(), right = new T.Vector3()
  // The hands: a pinch on the twisted paper, a wider one round the sweet itself, and fingers that are never still.
  const play = fingerPlay(child)
  const twist = { L: pinchOf(child, 'L'), R: pinchOf(child, 'R') }
  const round = (() => {
    const base: HandShape = {
      ...HAND_SHAPES.pinch, middle: [.53, .9, .5], ring: [.93, 1.06, .57], little: [1.12, 1.18, .64],
      aside: { middle: .18, ring: .1, little: .06 },
    }
    // Move the ball clear of the middle knuckle and oppose the pads along the hand's long axis.
    const apart = new T.Vector3(0, .017, 0)
    const at = twist.R.at.clone().add(new T.Vector3(-.013, -.008, -.014))
    const opposed = child.fingerTo('R', 'thumb', at.clone().add(apart), base)
    const shape = child.fingerTo('R', 'index', at.clone().sub(apart), opposed)
    return { at: child.jointsIn('R', 'thumb', shape)[3].lerp(child.jointsIn('R', 'index', shape)[3], .5), shape }
  })()
  const fist: HandShape = {
    ...twist.L.shape, middle: [1.19, 1.42, .79], ring: [1.3, 1.51, .84], little: [1.36, 1.57, .9],
  }
  // The last joint centres are slightly behind the soft pads on this rig.
  const padOffset = new T.Vector3(-.002, .005, 0)
  const clearance = new T.Vector3(.012, -.034, -.047)
  const pads = new T.Vector3(), thumb = new T.Vector3()
  function grip(side: Side, out: T.Vector3) {
    model.worldToLocal(child.tip(side, 'index', out))
    model.worldToLocal(child.tip(side, 'thumb', thumb))
    if (side === 'L') pads.subVectors(out, thumb).normalize()
    out.lerp(thumb, .5)
  }
  const open: HandShape = { ...mixShapes(HAND_SHAPES.flat, HAND_SHAPES.rest, .5), thumb: [.4, .5, .05, .1], spread: .1 }
  const head = model.getObjectByName('meiHead') as T.SkinnedMesh
  let fitted = head.geometry
  const lips = lipsOf(child)
  // How the hands are turned, in the child's own space (the left of the first pair is -x).
  const way = (side: Side, x: number, y: number, z: number, px: number, py: number, pz: number) =>
    handTurn(side, new T.Vector3(x, y, z).normalize(), new T.Vector3(px, py, pz).normalize())
  const working = { L: way('L', .72, .05, -.69, .6, .5, .62), R: way('R', -.72, .05, -.69, -.6, .5, .62) }
  const delving = way('R', .05, -.95, -.3, -1, 0, -.1)
  const showing = way('R', -.45, .62, -.64, -.7, -.1, .7)
  const feeding = way('R', -.85, .4, .15, -.64, -.45, .88)
  const turnNow = new T.Quaternion(), spinBy = new T.Quaternion(), tq = new T.Quaternion(), alongX = new T.Vector3(1, 0, 0), upright = new T.Vector3(0, 1, 0)
  const target = new T.Vector3(), mid = new T.Vector3(), span = new T.Vector3()
  onDraw(model, (time, dt) => {
    // The near-view portrait can arrive after the first pose.
    if (head.geometry !== fitted) {
      fitted = head.geometry
      lips.copy(lipsOf(child))
    }
    const now = clip.apply(time, (now, hand, other) => {
      // apply() has just sat the body by the clip: put the legs back as built before the arms reach.
      for (const { bone, at, turn } of sat) bone.position.copy(at), bone.quaternion.copy(turn)
      model.updateMatrixWorld(true)
      const t = now.t - now.travel, work = ease(t / .4) * ease((now.hold - t) / .4)
      fidget(time)
      if (now.pose === 'wave') hand.x += .07 * Math.sin(t * 9) * work, hand.y += .012 * Math.cos(t * 18) * work
      // Carry the wrist over the raised knee, then let it descend into the jar at her right.
      const rest = 1 - T.MathUtils.smoothstep(other.x, .125, .25)
      other.y += rest * (1 - T.MathUtils.smoothstep(other.y, .974, 1.135)) * .184
      other.x += .061 * rest
      left.copy(hand)
      right.copy(other)
    }, now => {
      // The waving hand shows its palm to the street, and flicks from the wrist a little behind the arm.
      if (now.pose !== 'wave') return
      const t = now.t - now.travel, work = ease(t / .4) * ease((now.hold - t) / .4)
      turnIn(model, 'L', [0, 1, -.1], [0, 0, -1], tq)
      tq.premultiply(spinBy.setFromAxisAngle(offset.set(0, 0, 1).applyQuaternion(model.getWorldQuaternion(turnNow)), .4 * Math.sin(t * 9 - .6) * work))
      turnWrist(child, 'L', tq, ease(now.t / now.travel) * ease((now.travel + now.hold - now.t) / .4))
    })
    const beat = now.pose, t = now.t, end = now.travel + now.hold
    // A foot's worth of fidget: the trunk rocks while waiting on the sweet to melt.
    if (beat === 'chew') bones.torso.rotateZ(.06 * Math.sin((t - now.travel) * 2.4) * ease((t - now.travel) / .5) * ease((end - t) / .5))
    model.updateMatrixWorld(true)
    // The first paper of the round and the last are empty ones: the sweet is eaten, or not yet taken.
    const empty = now.index < 2 || now.index > 8
    const inJar = beat === 'take' && t < now.travel + .12
    const eaten = beat === 'chew' || beat === 'wave' || beat === 'yawn' || beat === 'eat' && t > now.travel * 1.25
    const bare = beat === 'show' || beat === 'eat'
    const squeeze = .8 + .18 * Math.sin(time * 3.2)
    let shapeL = mixShapes(twist.L.shape, fist, squeeze), shapeR = idle(time, 'R')
    // both: how far the two hands are together at the paper. taken: the paper coming off the sweet at the end of it.
    let both = 0, taken = 0, ends = 0

    if (beat === 'unwrap') {
      // Picking at the paper: both hands pinch an end and turn them against each other in short bursts.
      both = ease((t - (empty ? 0 : .36)) / .78) * ease((end - t) / .4)
      taken = empty ? 0 : ease((t - end + 1.1) / .5)
      // The left fingertips arrive after the .36 s delay and .78 s reach.
      // Wait for their support before letting go with the right.
      ends = empty ? both : ease((t - 1.14) / .57) * (1 - taken)
      const busy = ease(Math.sin((t - now.travel) * 2.2) * 2 + 1) * ease((t - now.travel) / .4) * ends
      mid.addVectors(left, right).multiplyScalar(.5).add(part.set(0, .035, -.035))
      for (const side of ['L', 'R'] as const) {
        const q = side === 'L' ? -1 : 1
        target.copy(mid).x += q * .031 * (empty || side === 'L' ? 1 : ends)
        if (side === 'L') target.x -= .033 * ease((t - end + .6) / .25)
        target.y += q * .005 * Math.cos(t * 9) * busy
        turnNow.setFromAxisAngle(alongX, q * .28 * Math.sin(t * 9) * busy).multiply(working[side])
        if (!empty && side === 'R') {
          // Match the wrist at both boundaries with the take and show beats.
          target.lerp(part.copy(right).add(offset.set(0, .04, -.04)), 1 - both)
          // While the left holds the paper, circle under the sweet to change grip.
          target.addScaledVector(clearance, Math.sin(Math.PI * ends))
          placeHand(child, side, offset.copy(round.at).lerp(twist.R.at, ends), target, turnNow, 1, .8)
        } else placeHand(child, side, twist[side].at, target, turnNow, both, .7)
      }
      shapeL = mixShapes(shapeL, twist.L.shape, both * (1 - taken))
      shapeR = mixShapes(empty ? shapeR : round.shape, twist.R.shape, empty ? ends : ease((ends - .48) / .32))
    }
    if (beat === 'take') {
      // Down into the jar, finger and thumb round a sweet, and out with it.
      const down = ease(t / now.travel), out = ease((t - now.travel - .25) / .7)
      target.set(jar.position.x, jar.position.y + .125, jar.position.z)
      target.y += .142 * Math.sin(Math.PI * Math.min(1, t / now.travel))
      target.lerp(part.copy(right).add(offset.set(0, .04, -.04)), out)
      turnNow.copy(delving).slerp(working.R, out)
      // Keep the pinch in control as the sweet clears the jar. Both
      // transitions into and out of the twist share its elbow angle.
      placeHand(child, 'R', round.at, target, turnNow, down, 1.18 - .38 * out)
      shapeR = mixShapes(mixShapes(shapeR, open, ease(t / (now.travel * .7))), round.shape, ease((t - now.travel * .85) / .25))
    }
    if (beat === 'show') {
      // Held up to the light and rolled between finger and thumb.
      const up = ease(t / now.travel)
      target.set(.09, .0, -.3).add(bones.head.getWorldPosition(part).applyMatrix4(unworld.copy(model.matrixWorld).invert()))
      const roll = .25 * Math.sin((t - now.travel) * 2.6) * up * ease((end - t) / .4)
      turnNow.copy(working.R).slerp(showing, up).premultiply(spinBy.setFromAxisAngle(upright, roll))
      target.lerpVectors(part.copy(right).add(offset.set(0, .04, -.04)), target, up)
      placeHand(child, 'R', round.at, target, turnNow, 1, .8 + .19 * up)
      shapeR = round.shape
    }
    if (beat === 'eat') {
      // To the lips, let go, and the hand falls away.
      const up = ease(t / now.travel), away = ease((t - now.travel * 1.3) / .4)
      // The jaw morph is centred behind the lips. Let only the sweet
      // cross the remaining gap as the fingers release it.
      target.copy(lips).add(offset.set(0, .002, -.0385))
      model.worldToLocal(bones.head.localToWorld(target))
      part.set(.09, .0, -.3).add(offset.copy(bones.head.getWorldPosition(mid)).applyMatrix4(unworld.copy(model.matrixWorld).invert()))
      target.lerpVectors(part, target, up)
      placeHand(child, 'R', round.at, target, turnNow.copy(showing).slerp(feeding, up), 1 - away, .99 + .51 * up)
      shapeR = mixShapes(round.shape, open, ease((t - now.travel * 1.25) / .25))
    }
    if (beat === 'yawn') {
      const wide = ease(t / now.travel) * ease((end - t) / .5)
      shapeR = mixShapes(shapeR, open, wide)
    }
    if (beat === 'wave') shapeR = idle(time, 'R', 1.2)

    play('L', shapeL, dt)
    play('R', shapeR, dt, beat === 'unwrap' && !empty ? 45 : 14)
    child.update(time, dt, beat === 'show' ? .7 * ease(t / now.travel) : 0)
    const yawn = beat === 'yawn' ? ease((t - now.travel * .5) / .5) * ease((end - t) / .5) : 0
    const chew = beat === 'chew' ? .25 * Math.max(0, Math.sin(t * 8)) : 0
    const mouth = beat === 'eat' ? .6 * ease((t - now.travel * .5) / .3) * ease((end - t) / .3) : 0
    model.traverse(o => {
      const mesh = o as T.Mesh, i = mesh.morphTargetDictionary?.aa, lids = mesh.morphTargetDictionary?.blink
      if (i !== undefined) mesh.morphTargetInfluences![i] = Math.max(yawn, chew, mouth)
      if (lids !== undefined && yawn) mesh.morphTargetInfluences![lids] = yawn
    })
    model.updateMatrixWorld(true)

    // Follow the pads after fingerPlay has eased the joints into place.
    grip('R', right)
    grip('L', left)
    turnOf(child, 'R', sweet.quaternion)
    sweet.position.copy(right).addScaledVector(offset.copy(padOffset).applyQuaternion(sweet.quaternion), 1 - ends)
    sweet.quaternion.multiply(tq.setFromAxisAngle(upright, Math.PI / 2))
    if (beat === 'unwrap' && !empty) {
      // The left supports the sweet alone until the right has closed on the other end.
      const caught = ease((ends - .96) / .04)
      sweet.position.lerp(offset.copy(left).addScaledVector(alongX, .035), ease(ends * 4))
      sweet.position.lerp(mid.addVectors(left, right).multiplyScalar(.5), caught)
      span.subVectors(right, left).normalize().lerp(alongX, 1 - caught).normalize()
      sweet.quaternion.slerp(tq.setFromUnitVectors(alongX, span), both)
    }
    // The last of the way is between the lips.
    if (beat === 'eat') sweet.position.lerp(model.worldToLocal(bones.head.localToWorld(span.copy(lips))), ease((t - now.travel) / (now.travel * .25)))
    if (inJar) sweet.position.lerp(span.set(jar.position.x, jar.position.y + .11, jar.position.z), 1 - ease((t - now.travel * .9) / .2))
    sweet.visible = !empty && !eaten && (beat !== 'take' || t > now.travel * .9)
    for (const piece of twists) piece.visible = !bare && taken < .92

    // The wrapper: across both pinches while it is smoothed out, else crumpled in the left fingers.
    wrapper.visible = empty || bare || eaten || beat === 'take' || taken >= .92
    if (wrapper.visible) fold(left, right, pads, turnOf(child, 'L', tq), empty ? both : 0)
  })
}

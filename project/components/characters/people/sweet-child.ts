// The child on the tobacco shop's freezer lid: takes a sweet from the jar, unwraps it over a knee, holds it up to
// the light, eats it and chews while watching the street, waves to someone, yawns and starts on the paper again. The legs stay as
// they were posed, since the shorts are built round them; sweet-motion.json (tools-project/motion/gestures.py)
// moves the trunk, head and hands.
import * as T from 'three'
import { HAND_SHAPES, mixShapes, type HandShape, type Person } from '.'
import { fingerPlay, idle, inModel, lipsOf, pinchOf, placeHand, turnOf } from './finger-play'
import { handTurn } from './pose'
import type { Side } from './skeleton'
import { player, turnIn, turnWrist, type Clip } from './clip'
import { onDraw } from '../room-people/live'
import motion from './sweet-motion.json'
import plan from './sweet-plan.json'

const ease = (t: number) => { const c = Math.min(1, Math.max(0, t)); return c * c * (3 - 2 * c) }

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
  const sweet = new T.Group(), ball = new T.Mesh(new T.SphereGeometry(.016, 14, 10), red)
  const twists = [-1, 1].map(side => {
    const end = new T.Mesh(new T.ConeGeometry(.011, .024, 8), paper)
    end.rotation.z = side * Math.PI / 2
    end.position.x = side * .026
    return end
  })
  sweet.add(ball, ...twists)
  // The wrapper once it is off: a creased square, smoothed between both hands or crumpled up in the left.
  const creased = new T.PlaneGeometry(.062, .046, 8, 6), points = creased.getAttribute('position')
  for (let i = 0; i < points.count; i++) points.setZ(i, .0025 * Math.sin(points.getX(i) * 190 + points.getY(i) * 70) * Math.cos(points.getY(i) * 230))
  creased.computeVertexNormals()
  const wrapper = new T.Mesh(creased, paper.clone())
  wrapper.material.side = T.DoubleSide
  // Rewritten every frame, so the batcher must leave it alone.
  ball.geometry.userData.live = twists[0].geometry.userData.live = twists[1].geometry.userData.live = creased.userData.live = true
  model.add(jar, sweet, wrapper)
  const spin = new T.Quaternion(), axis = new T.Vector3()
  const offset = new T.Vector3(), unworld = new T.Matrix4()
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
  // The hands: a pinch on the twisted paper, a wider one round the sweet itself, and fingers that are never still.
  const play = fingerPlay(child)
  const twist = { L: pinchOf(child, 'L'), R: pinchOf(child, 'R') }
  const round = (() => {
    const apart = child.jointsIn('R', 'thumb', HAND_SHAPES.pinch)[3].sub(child.jointsIn('R', 'index', HAND_SHAPES.pinch)[3]).normalize().multiplyScalar(.021)
    const at = child.jointsIn('R', 'index', twist.R.shape)[3].lerp(child.jointsIn('R', 'thumb', twist.R.shape)[3], .5)
    return { at, shape: child.fingerTo('R', 'index', at.clone().sub(apart), child.fingerTo('R', 'thumb', at.clone().add(apart), HAND_SHAPES.pinch)) }
  })()
  const open: HandShape = { ...mixShapes(HAND_SHAPES.flat, HAND_SHAPES.rest, .5), thumb: [.4, .5, .05, .1], spread: .1 }
  const lips = lipsOf(child)
  // How the hands are turned, in the child's own space (the left of the first pair is -x).
  const way = (side: Side, x: number, y: number, z: number, px: number, py: number, pz: number) =>
    handTurn(side, new T.Vector3(x, y, z).normalize(), new T.Vector3(px, py, pz).normalize())
  const working = { L: way('L', .72, .05, -.69, .6, .5, .62), R: way('R', -.72, .05, -.69, -.6, .5, .62) }
  const delving = way('R', .05, -.95, -.3, -1, 0, -.1)
  const showing = way('R', -.45, .62, -.64, -.7, -.1, .7)
  const feeding = way('R', -.7, .5, .2, -.2, -.3, .93)
  const turnNow = new T.Quaternion(), spinBy = new T.Quaternion(), tq = new T.Quaternion(), alongX = new T.Vector3(1, 0, 0), upright = new T.Vector3(0, 1, 0)
  const target = new T.Vector3(), mid = new T.Vector3(), span = new T.Vector3()
  onDraw(model, (time, dt) => {
    const now = clip.apply(time, (now, hand, other) => {
      // apply() has just sat the body by the clip: put the legs back as built before the arms reach.
      for (const { bone, at, turn } of sat) bone.position.copy(at), bone.quaternion.copy(turn)
      model.updateMatrixWorld(true)
      const t = now.t - now.travel, work = ease(t / .4) * ease((now.hold - t) / .4)
      fidget(time)
      if (now.pose === 'wave') hand.x += .07 * Math.sin(t * 9) * work, hand.y += .012 * Math.cos(t * 18) * work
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
    let shapeL = mixShapes(idle(time, 'L'), twist.L.shape, .85), shapeR = idle(time, 'R')
    // both: how far the two hands are together at the paper. taken: the paper coming off the sweet at the end of it.
    let both = 0, taken = 0

    if (beat === 'unwrap') {
      // Picking at the paper: both hands pinch an end and turn them against each other in short bursts.
      both = ease(t / .7) * ease((end - t) / .4)
      taken = empty ? 0 : ease((t - end + 1.1) / .5)
      const busy = ease(Math.sin((t - now.travel) * 2.2) * 2 + 1) * ease((t - now.travel) / .4) * (1 - taken)
      // Between the two hands as the clip has them, a little up, clear of the knee.
      mid.addVectors(left, right).multiplyScalar(.5).add(part.set(0, .035, -.035))
      for (const side of ['L', 'R'] as const) {
        const q = side === 'L' ? -1 : 1
        target.copy(mid).x += q * (.031 + .004 * Math.sin(t * 3) - (side === 'R' ? .031 * taken : 0))
        target.y += q * .006 * Math.cos(t * 9) * busy
        turnNow.setFromAxisAngle(alongX, q * .28 * Math.sin(t * 9) * busy).multiply(working[side])
        placeHand(child, side, side === 'R' && taken > 0 ? offset.copy(twist.R.at).lerp(round.at, taken) : twist[side].at, target, turnNow, both, .7)
      }
      shapeL = mixShapes(shapeL, twist.L.shape, both)
      if (!empty) shapeR = mixShapes(shapeR, mixShapes(twist.R.shape, round.shape, taken), Math.max(both, ease((end - t) / .4 + .6)))
      else shapeR = mixShapes(shapeR, twist.R.shape, both)
    }
    if (beat === 'take') {
      // Down into the jar, finger and thumb round a sweet, and out with it.
      const down = ease(t / now.travel), out = ease((t - now.travel - .25) / .7)
      target.set(jar.position.x, jar.position.y + .125, jar.position.z)
      target.y += .09 * Math.sin(Math.PI * Math.min(1, t / now.travel))
      target.lerp(part.copy(right).add(offset.set(0, .04, -.04)), out)
      turnNow.copy(delving).slerp(working.R, out)
      placeHand(child, 'R', round.at, target, turnNow, down, .9)
      shapeR = mixShapes(mixShapes(shapeR, open, ease(t / (now.travel * .7))), round.shape, ease((t - now.travel * .85) / .25))
    }
    if (beat === 'show') {
      // Held up to the light and rolled between finger and thumb.
      const up = ease(t / now.travel)
      target.set(.09, .0, -.3).add(bones.head.getWorldPosition(part).applyMatrix4(unworld.copy(model.matrixWorld).invert()))
      turnNow.copy(working.R).slerp(showing, up).premultiply(spinBy.setFromAxisAngle(upright, .25 * Math.sin((t - now.travel) * 2.6) * up))
      placeHand(child, 'R', round.at, target.lerpVectors(part.copy(right).add(offset.set(0, .04, -.04)), target, up), turnNow, 1, .8)
      shapeR = round.shape
    }
    if (beat === 'eat') {
      // To the lips, let go, and the hand falls away.
      const up = ease(t / now.travel), away = ease((t - now.travel * 1.3) / .4)
      model.worldToLocal(bones.head.localToWorld(target.copy(lips)))
      target.z -= .012
      part.set(.09, .0, -.3).add(offset.copy(bones.head.getWorldPosition(mid)).applyMatrix4(unworld.copy(model.matrixWorld).invert()))
      target.lerpVectors(part, target, up)
      placeHand(child, 'R', round.at, target, turnNow.copy(showing).slerp(feeding, up), 1 - away, .8)
      shapeR = mixShapes(round.shape, open, ease((t - now.travel * 1.25) / .25))
    }
    if (beat === 'yawn') {
      const wide = ease(t / now.travel) * ease((end - t) / .5)
      shapeR = mixShapes(shapeR, open, wide)
    }
    if (beat === 'wave') shapeR = idle(time, 'R', 1.2)

    play('L', shapeL, dt)
    play('R', shapeR, dt)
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

    // The sweet goes where the fingers are: between thumb and finger of one hand, or stretched between both.
    const pinched = inModel(child, 'R', offset.copy(beat === 'unwrap' ? twist.R.at : round.at), part)
    if (beat === 'unwrap') {
      inModel(child, 'L', twist.L.at, span)
      sweet.position.copy(pinched)
      mid.addVectors(span, pinched).multiplyScalar(.5)
      sweet.position.lerp(mid, both * (1 - taken))
      if (taken > 0) inModel(child, 'R', offset.copy(twist.R.at).lerp(round.at, taken), sweet.position).lerp(mid, both * (1 - taken))
      sweet.quaternion.setFromUnitVectors(alongX, span.subVectors(pinched, span).normalize())
    } else {
      sweet.position.copy(pinched)
      turnOf(child, 'R', sweet.quaternion)
      // The twists stand out to the sides of the pinch.
      sweet.quaternion.multiply(tq.setFromAxisAngle(upright, Math.PI / 2))
    }
    // The last of the way is between the lips.
    if (beat === 'eat') sweet.position.lerp(model.worldToLocal(bones.head.localToWorld(span.copy(lips))), ease((t - now.travel) / (now.travel * .25)))
    if (inJar) sweet.position.lerp(span.set(jar.position.x, jar.position.y + .11, jar.position.z), 1 - ease((t - now.travel * .9) / .2))
    sweet.visible = !empty && !eaten && (beat !== 'take' || t > now.travel * .9)
    for (const piece of twists) piece.visible = !bare && taken < .5

    // The wrapper: across both pinches while it is smoothed out, else crumpled in the left fingers.
    wrapper.visible = empty || bare || eaten || beat === 'take' || taken >= .5
    const spread = empty && beat === 'unwrap' ? both : 0
    inModel(child, 'L', twist.L.at, wrapper.position)
    turnOf(child, 'L', wrapper.quaternion)
    if (spread > 0) {
      inModel(child, 'R', twist.R.at, span).sub(wrapper.position)
      wrapper.position.addScaledVector(span, .5 * spread)
      wrapper.quaternion.slerp(tq.setFromUnitVectors(alongX, span.normalize()), spread)
    }
    wrapper.scale.set(.4 + .6 * spread, .45 + .55 * spread, 1 + 1.6 * (1 - spread))
  })
}

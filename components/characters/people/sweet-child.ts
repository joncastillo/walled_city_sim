// The child on the tobacco shop's freezer lid: takes a sweet from the jar, unwraps it over a knee, holds it up to
// the light, eats it and chews while watching the street, waves to someone, yawns and starts on the paper again. The legs stay as
// they were posed, since the shorts are built round them; sweet-motion.json (tools-project/motion/gestures.py)
// moves the trunk, head and hands.
import * as T from 'three'
import { HAND_SHAPES, mixShapes, type HandShape, type Person } from '.'
import { loose } from './holds'
import { player, type Clip } from './clip'
import { onDraw } from '../room-people/live'
import motion from './sweet-motion.json'
import plan from './sweet-plan.json'

const ease = (t: number) => { const c = Math.min(1, Math.max(0, t)); return c * c * (3 - 2 * c) }
// Half the width of a boiled sweet.
const BALL = .013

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
  const sweet = new T.Group(), ball = new T.Mesh(new T.SphereGeometry(BALL, 14, 10), red)
  const twists = [-1, 1].map(side => {
    const end = new T.Mesh(new T.ConeGeometry(.011, .024, 8), paper)
    end.rotation.z = side * Math.PI / 2
    end.position.x = side * (BALL + .01)
    return end
  })
  // The paper alone, crumpled, once the sweet is out of it.
  const wrapper = new T.Mesh(new T.IcosahedronGeometry(.011, 0), paper)
  wrapper.scale.set(1.3, .45, 1)
  sweet.add(ball, wrapper, ...twists)
  // Rewritten every frame, so the batcher must leave it alone.
  ball.geometry.userData.live = wrapper.geometry.userData.live = twists[0].geometry.userData.live = twists[1].geometry.userData.live = true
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
  const part = new T.Vector3(), left = new T.Vector3(), right = new T.Vector3(), elbow = new T.Vector3()
  // Between the tips of the thumb and first finger, in the model's space.
  const other = new T.Vector3()
  const pinched = (side: 'L' | 'R', out: T.Vector3) => {
    child.tip(side, 'thumb', out)
    return model.worldToLocal(out.add(child.tip(side, 'index', other)).multiplyScalar(.5))
  }
  // The pinch with thumb and first fingertip this far apart, for a thing of that width.
  const pinchOn = (side: 'L' | 'R', width: number) => {
    model.updateMatrixWorld(true)
    const scale = bones[`hand${side}`].getWorldScale(new T.Vector3()).x
    const index = child.jointsIn(side, 'index', HAND_SHAPES.pinch)[3], thumb = child.jointsIn(side, 'thumb', HAND_SHAPES.pinch)[3]
    const apart = thumb.sub(index).normalize().multiplyScalar(width / scale)
    return child.fingerTo(side, 'thumb', index.clone().add(apart), HAND_SHAPES.pinch)
  }
  const onSweet = { L: pinchOn('L', BALL * 2), R: pinchOn('R', BALL * 2) }, onPaper = { L: pinchOn('L', .006), R: pinchOn('R', .006) }
  const open = mixShapes(HAND_SHAPES.flat, HAND_SHAPES.rest, .25)
  // What each hand is doing now; it eases towards what is asked, so none opens or shuts in one frame.
  const fingers = { L: loose(4), R: loose(7) }
  const shapeHand = (side: 'L' | 'R', to: HandShape, dt: number) => {
    fingers[side] = mixShapes(fingers[side], to, 1 - Math.exp(-11 * dt))
    child.shape(side, fingers[side])
  }
  // How far each pinch is from the point the arm is sent to, as last posed.
  const reachL = new T.Vector3(0, .03, -.01), reachR = new T.Vector3(0, .03, -.01), sent = { L: new T.Vector3(), R: new T.Vector3() }
  // Where the lips are on this face, from the vertices that open them, kept in the head's own space.
  const lips = new T.Vector3()
  let found = false
  const mouth = () => {
    if (found) return lips
    found = true
    model.updateMatrixWorld(true)
    model.traverse(o => {
      const mesh = o as T.SkinnedMesh, i = mesh.morphTargetDictionary?.aa
      if (i === undefined || !mesh.isSkinnedMesh) return
      mesh.skeleton.update()
      const moved = mesh.geometry.morphAttributes.position![i]!, sum = new T.Vector3()
      let all = 0
      for (let v = 0; v < moved.count; v++) {
        const by = part.fromBufferAttribute(moved, v).length() ** 2
        if (!by) continue
        sum.addScaledVector(mesh.getVertexPosition(v, part).applyMatrix4(mesh.matrixWorld), by)
        all += by
      }
      if (all) lips.copy(bones.head.worldToLocal(sum.divideScalar(all)))
    })
    return lips
  }
  onDraw(model, (time, dt) => {
    const now = clip.apply(time, (now, hand, other) => {
      // apply() has just sat the body by the clip: put the legs back as built before the arms reach.
      for (const { bone, at, turn } of sat) bone.position.copy(at), bone.quaternion.copy(turn)
      model.updateMatrixWorld(true)
      const t = now.t - now.travel, work = ease(t / .4) * ease((now.hold - t) / .4)
      fidget(time)
      // Down into the jar and out again.
      if (now.pose === 'take') other.y -= .075 * ease((t + .3) / .4) * ease((now.hold - t) / .4)
      if (now.pose === 'wave') hand.x += .07 * Math.sin(t * 9) * work, hand.y += .012 * Math.cos(t * 18) * work
      // Picking at the paper: the fingers turn against each other in short bursts.
      if (now.pose === 'unwrap') {
        // Both hands come up clear of the raised knee, and the left fingers meet the other end of the paper.
        const over = ease((t + .4) / .8) * ease((now.hold - t) / .4)
        for (const at of [hand, other]) at.x -= .055 * over, at.y += .06 * over, at.z += .015 * over
        hand.lerp(part.copy(other).add(reachR).sub(reachL).setX(part.x - BALL - .014), ease(t / .4) * ease((now.hold - t) / .4))
        const busy = work * ease(Math.sin(t * 2.2) * 2 + 1)
        hand.x += .014 * Math.sin(t * 9) * busy
        hand.y += .012 * Math.cos(t * 9) * busy
        other.y += .014 * Math.sin(t * 9 + 1) * busy
      }
      // To the lips.
      if (now.pose === 'eat') other.lerp(model.worldToLocal(bones.head.localToWorld(part.copy(mouth()))).sub(reachR), ease(now.t / now.travel))
      sent.L.copy(hand)
      sent.R.copy(other)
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
    const gape = beat === 'eat' ? .6 * ease((t - now.travel * .5) / .3) * ease((now.travel + now.hold - t) / .3) : 0
    model.traverse(o => {
      const mesh = o as T.Mesh, i = mesh.morphTargetDictionary?.aa, lids = mesh.morphTargetDictionary?.blink
      if (i !== undefined) mesh.morphTargetInfluences![i] = Math.max(yawn, chew, gape)
      if (lids !== undefined && shut) mesh.morphTargetInfluences![lids] = shut
    })
    // In the jar until the fingers reach it, then in them until it is in the mouth. The paper stays behind in
    // the left hand, to be smoothed out until the next one.
    const taken = beat !== 'take' && beat !== 'chew' && beat !== 'wave' && beat !== 'yawn' || t > now.travel
    const eaten = beat === 'chew' || beat === 'wave' || beat === 'yawn' || beat === 'eat' && t > now.travel * 1.3
    const bare = beat === 'show' || beat === 'eat'
    const first = now.index < 2 || now.index > 8
    // The right hand opens on the way down, closes on a sweet in the jar and lets go between the lips.
    const busy = beat === 'unwrap' ? ease((t - now.travel) / .3) : 0
    const roll = (by: number) => {
      const turned = mixShapes(onPaper.R, onPaper.R, 0)
      turned.thumb[2] += .16 * by
      turned.index[1] -= .14 * by
      return turned
    }
    let rightHand = loose(7, time), leftHand = eaten || first || beat === 'unwrap' || taken ? onPaper.L : loose(4, time)
    if (beat === 'take') rightHand = t < now.travel - .3 ? open : first ? onPaper.R : onSweet.R
    else if (beat === 'unwrap') rightHand = first ? roll(busy * Math.sin(t * 9)) : onSweet.R
    else if (beat === 'show' || beat === 'eat' && !eaten) rightHand = onSweet.R
    else if (beat === 'yawn') rightHand = leftHand = open
    if (beat === 'wave') {
      leftHand = mixShapes(open, open, 0)
      for (const [i, finger] of (['index', 'middle', 'ring', 'little'] as const).entries())
        leftHand[finger] = leftHand[finger].map(v => v + .18 * Math.max(0, Math.sin(9 * t - i * .7))) as HandShape['index']
    }
    if (beat === 'yawn' && t > now.travel + now.hold - .4) leftHand = onPaper.L
    shapeHand('L', leftHand, dt)
    shapeHand('R', rightHand, dt)
    model.updateMatrixWorld(true)
    pinched('R', right)
    pinched('L', left)
    reachR.subVectors(right, sent.R)
    reachL.subVectors(left, sent.L)
    sweet.visible = taken && !eaten
    ball.visible = !first
    for (const end of twists) end.visible = !bare
    sweet.position.copy(right)
    // Only the paper, held in the left hand, once it is eaten.
    if (eaten || first) {
      sweet.visible = true
      ball.visible = false
      for (const end of twists) end.visible = false
      sweet.position.copy(left)
    }
    wrapper.visible = !ball.visible
    if (beat === 'take' && t < now.travel) sweet.visible = false
    // The last of the way is between the lips.
    if (beat === 'eat' && !eaten) sweet.position.lerp(model.worldToLocal(bones.head.localToWorld(part.copy(mouth()))), (eaten ? 0 : ease((t - now.travel * .6) / .5)))
    sweet.rotation.set(0, beat === 'show' ? sweet.userData.turn ?? 0 : beat === 'unwrap' ? 0 : .5, beat === 'show' ? .3 : 0)
  })
}

import { tag } from '../../../../../engine/tag'
import * as T from 'three'
import { person } from '../../../../../components/characters/people'
import { hand, handTurn, palmRound, plant } from '../../../../../components/characters/people/pose'
import type { Side } from '../../../../../components/characters/people/skeleton'
import { homeY, tvSeats } from './plan'
import { mumBook, OPEN as OPEN_TILT } from './mum-book'
import { mumIdle, type Idle } from './mum-idle'
import { mumTrip, reading, seatedFeet, trip, type Blend, type HandAt, type Held, type Trip } from './mum-trip'

const UP = new T.Vector3(0, 1, 0)
const v = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z)
const smooth = (a: number, b: number, t: number) => T.MathUtils.smootherstep(t, a, b)
// The seat of her chair, and the lift of her ankles above the floor.
const SEAT = .383
// Where a hand is to be: its grip point and turn in the world, where the thumb's tip goes, and the elbow.
type Goal = { at: T.Vector3, turn: T.Quaternion, thumb: T.Vector3 | null, flare: number }
// The thumb as it hangs, from its joint to its tip.
const thumbRest = { L: v(.016, -.043, -.015).normalize(), R: v(-.016, -.043, -.015).normalize() }

// A value that follows another without ever starting or stopping in one frame.
function follower(stiff: number) {
  let value = 0, speed = 0
  return (goal: number, dt: number) => {
    for (let left = Math.min(dt, .25); left > 0; left -= 1 / 60) {
      const h = Math.min(left, 1 / 60)
      speed += ((goal - value) * stiff * stiff - 2 * stiff * speed) * h
      value += speed * h
    }
    return value
  }
}

export function readingMum(scene: T.Scene) {
  const mum = person('mum', { top: '#9aa59f', bottom: '#3f4047' })
  const { model, bones } = mum
  const [a,b,c,d] = tvSeats[0]
  model.position.set((a+b)/2, homeY, (c+d)/2)
  model.rotation.y = 2.07 - Math.PI
  scene.add(tag(model, 'home-mum'))
  const upright = bones.hips.position.clone(), seated = v(0, .475, .035)
  bones.hips.position.copy(seated)
  const thigh = -bones.kneeL.position.y, shin = -bones.ankleL.position.y
  const ankle = upright.y - thigh - shin
  const shoulders = { L: bones.armL.position.clone(), R: bones.armR.position.clone() }
  // Where she sits, read at each new parent: the scene moves her out of the frame she was built in.
  const home = v()
  let homeTurn = 0, frame: T.Object3D | null = null
  const book = mumBook()
  model.add(book.group)
  const idleStep = mumIdle()
  // The eyes get there first, then the head, then the rest of her.
  const gaze = follower(11), attend = follower(5), settle = follower(3.2)
  let near = false, door: T.Object3D | undefined
  // How the door hangs when shut, in whichever frame the scene has put it.
  const shut = new T.Quaternion(), swing = new T.Quaternion()
  // Seconds since she last sat down to read. The trip to the fridge starts when this passes the reading time.
  model.userData.clock = 0

  // A place in her room, metres from the chair, as a point in the world.
  function place(x: number, y: number, z: number) {
    // Her chair's frame is turned against the room's by as much as she is turned when seated.
    const spot = v(x, 0, z).applyAxisAngle(UP, homeTurn).add(home)
    spot.y = home.y + y
    return model.parent!.localToWorld(spot)
  }
  const modelQ = new T.Quaternion(), chairQ = new T.Quaternion()
  // A direction of her room, or of her own body, in the world.
  const room = (x: number, y: number, z: number) => v(x, y, z).applyQuaternion(chairQ).normalize()
  const own = (x: number, y: number, z: number) => v(x, y, z).applyQuaternion(modelQ).normalize()

  // Where a hand holds the book: under one half, fingers running in and up, the thumb over the edge onto the page.
  // In from the edge is 0 at her usual hold and 1 slid to the spine, to carry the weight alone.
  function onBook(side: Side, inward = 0): Goal {
    const sign = side === 'L' ? -1 : 1, half = book.halves[side]
    half.updateWorldMatrix(true, false)
    const x = T.MathUtils.lerp(.084, .042, inward)
    const at = half.localToWorld(v(sign * x, -.001, .046))
    const q = half.getWorldQuaternion(new T.Quaternion())
    const fingers = v(-sign * .66, .06, -.75).normalize().applyQuaternion(q), palm = v(0, 1, 0).applyQuaternion(q)
    const thumb = half.localToWorld(v(sign * T.MathUtils.lerp(.126, .085, inward), inward ? -.012 : .023, .036))
    const open: Goal = { at, turn: handTurn(side, fingers, palm), thumb, flare: .5 }
    if (!book.closed) return open
    // Shut, it rests on the flat of the left hand.
    if (side === 'L') return open
    // With the book shut the right hand lies along its top, the thumb down over the side edge, to carry it.
    const cover = book.group.getWorldQuaternion(new T.Quaternion()), local = (x: number, y: number, z: number) => v(x, y, z).normalize().applyQuaternion(cover)
    const top: Goal = { at: book.group.localToWorld(v(-.108, .027, .045)), turn: handTurn('R', local(-.1, -.06, -1), local(0, -1, 0)),
      thumb: book.group.localToWorld(v(-.149, .002, .045)), flare: .5 }
    return between(open, top, smooth(.45, 1, book.closed))
  }
  // Two goals mixed, with an arc to carry the hand clear of what lies between.
  function between(from: Goal, to: Goal, mix: number, arc?: T.Vector3): Goal {
    if (mix <= 0) return from
    if (mix >= 1) return to
    const at = from.at.clone().lerp(to.at, mix)
    if (arc) at.addScaledVector(arc, Math.sin(Math.PI * mix))
    const thumbFrom = from.thumb, thumbTo = to.thumb
    const thumb = thumbFrom && thumbTo ? thumbFrom.clone().lerp(thumbTo, mix) : mix < .5 ? thumbFrom : thumbTo
    return { at, turn: from.turn.clone().slerp(to.turn, mix), thumb, flare: T.MathUtils.lerp(from.flare, to.flare, mix) }
  }
  // The wrist will not take every turn asked of it, so where the finger pads matter the hand is moved, before any
  // mixing with other places, until they are on their mark.
  function onPads(side: Side, goal: Goal, pad: T.Vector3, weight: number): Goal {
    if (weight <= 0) return goal
    const palm = bones[`hand${side}`], at = goal.at.clone()
    for (let pass = 0; pass < 3; pass++) {
      hand(bones, side, at, goal.turn, goal.flare, true)
      palm.updateWorldMatrix(true, false)
      const miss = pad.clone().sub(palm.localToWorld(v(side === 'L' ? .018 : -.018, -.15, 0)))
      at.addScaledVector(miss.clampLength(0, .05), .7 * weight)
    }
    return { ...goal, at }
  }
  function put(side: Side, goal: Goal, thumbWeight = 1) {
    hand(bones, side, goal.at, goal.turn, goal.flare, true)
    const palm = bones[`hand${side}`], thumb = bones[`thumb${side}`]
    thumb.quaternion.identity()
    if (!goal.thumb || thumbWeight <= 0) return
    palm.updateWorldMatrix(true, false)
    const way = palm.worldToLocal(goal.thumb.clone()).sub(thumb.position).normalize()
    const turn = new T.Quaternion().setFromUnitVectors(thumbRest[side], way)
    // A thumb goes only so far from where it lies.
    const angle = 2 * Math.acos(Math.min(1, Math.abs(turn.w)))
    thumb.quaternion.slerp(turn, thumbWeight * Math.min(1, 1.1 / Math.max(angle, .001)))
  }

  // A hand hanging at her side, swung a little as she steps.
  function hanging(side: Side, forward: number): Goal {
    const sign = side === 'L' ? -1 : 1
    const at = model.localToWorld(v(sign * .235, bones.hips.position.y - .085, -.02 - forward))
    return { at, turn: handTurn(side, own(0, -1, -.14), own(-sign, 0, .25)), thumb: null, flare: .35 }
  }
  // Resting on top of her own thigh, just short of the knee.
  function onThigh(side: Side): Goal {
    const sign = side === 'L' ? -1 : 1
    bones[`knee${side}`].updateWorldMatrix(true, false)
    const knee = bones[`knee${side}`].getWorldPosition(v()), hip = bones[`hip${side}`].getWorldPosition(v())
    const at = hip.lerp(knee, .66)
    at.y += .083
    return { at, turn: handTurn(side, own(-sign * .2, -.25, -1), own(0, -1, -.1)), thumb: null, flare: .8 }
  }
  function handleGoal(): Goal {
    if (!door) return hanging('L', 0)
    const q = door.getWorldQuaternion(new T.Quaternion())
    const local = (x: number, y: number, z: number) => v(x, y, z).applyQuaternion(q).normalize()
    // Fingers hooked round the upright bar from the door's free edge, so the arm never has to cross the door.
    const fingers = local(-.9, 0, -.42)
    return { at: door.localToWorld(v(.485, .8, .085)), turn: handTurn('L', fingers, palmRound('L', fingers, UP)), thumb: door.localToWorld(v(.478, .828, .064)), flare: .5 }
  }
  function shelfGoal(): Goal {
    return { at: place(1.79, .76, -1.68), turn: handTurn('R', room(1, -.25, -.1), room(0, -.3, -1)), thumb: null, flare: .5 }
  }
  const goalAt = (side: Side, name: HandAt, step: number): Goal =>
    name === 'book' ? onBook(side) : name === 'hang' ? hanging(side, step) : name === 'thigh' ? onThigh(side)
    : name === 'shelf' ? shelfGoal() : handleGoal()
  const blended = (side: Side, b: Blend<HandAt>, step: number) => {
    const from = goalAt(side, b.from, step)
    if (b.from === b.to) return from
    const sign = side === 'L' ? -1 : 1
    return between(from, goalAt(side, b.to, step), b.mix, own(sign, .2, 0).multiplyScalar(.05))
  }

  // Where the book is: open before her, carried at her side, or shut on the chair.
  type Pose = { at: T.Vector3, turn: T.Quaternion }
  function heldAt(name: Held, read: Pose): Pose {
    if (name === 'read') return read
    if (name === 'seat') {
      const turn = chairQ.clone().multiply(new T.Quaternion().setFromEuler(new T.Euler(0, .35, OPEN_TILT)))
      return { at: place(-.05, SEAT + .0095, -.09).add(v(.07, 0, 0).applyQuaternion(turn)), turn }
    }
    // Held before her in both hands, a little below the ribs.
    const turn = modelQ.clone().multiply(new T.Quaternion().setFromEuler(new T.Euler(.35, .2, OPEN_TILT - .1)))
    return { at: model.localToWorld(v(.11, bones.hips.position.y + .12, -.23)), turn }
  }
  function setBook(at: T.Vector3, turn: T.Quaternion) {
    book.group.position.copy(model.worldToLocal(at.clone()))
    book.group.quaternion.copy(modelQ).invert().multiply(turn)
    book.group.updateMatrixWorld(true)
  }

  // Head turns are shared between the neck and the head.
  function aimHead(x: number, y: number, z: number) {
    bones.neck.rotation.set(x * .4, y * .45, z * .4)
    bones.head.rotation.set(x * .6, y * .55, z * .6)
  }
  function breathe(time: number) {
    // A breath every four seconds or so, never quite the same.
    const breath = Math.sin(time * 1.55 + .35 * Math.sin(time * .31))
    for (const side of ['L', 'R'] as const) bones[`arm${side}`].position.copy(shoulders[side]).y += .0028 * breath
    return breath
  }

  // Seated with the book: reading, her own small moves, and looking up at Mei.
  function seatedPose(time: number, idle: Idle, towards: number, eyes: number, head: number, body: number) {
    const breath = breathe(time)
    // She never holds quite still: her weight goes slowly from one side to the other.
    const sway = Math.sin(time * .37) * .6 + Math.sin(time * .83 + 2) * .4
    const [tx, ty, tz, hx, hy, hz] = idle.frame
    bones.hips.position.set(.006 * sway, seated.y, seated.z)
    bones.torso.rotation.set(-.12 + .009 * breath + tx * (1 - body) + .08 * body, ty * (1 - body) + towards * .3 * body + .008 * sway, tz * (1 - body) - .016 * sway)
    // Down the upright columns, right page then left, a quicker lift back to the top of each.
    const column = (idle.read * 20) % 1, line = column < .86 ? column / .86 : 1 - smooth(.86, 1, column)
    const across = .09 - .18 * smooth(0, 1, idle.read)
    const busy = idle.move && idle.move !== 'page' ? smooth(0, .4, idle.t) * (1 - smooth(idle.length - .5, idle.length, idle.t)) : 0
    const quiet = (1 - busy) * (1 - head)
    aimHead(-.51 - .006 * breath + hx * (1 - head) + (.035 - .06 * line) * quiet + .6 * head,
      hy * (1 - head) + towards * .7 * head + across * quiet, hz * (1 - head) + .02 * sway)
    // The iris steps column by column and runs down each.
    mum.aim.set(-across * .012 * quiet + towards * .0016 * (eyes - head), (line - .5) * .0009 * quiet + .0006 * (eyes - head))
    model.updateMatrixWorld(true)
    for (const side of ['L', 'R'] as const) {
      const s = seatedFeet[side]
      plant(bones, side, place(s.x, ankle, s.z), modelYaw() + s.yaw)
    }
    return breath
  }
  function modelYaw() {
    return new T.Euler().setFromQuaternion(modelQ, 'YXZ').y
  }

  // The open book before her: down towards her lap to look at Mei or to ease her back.
  function readPose(breath: number, idle: Idle, body: number): Pose {
    const lower = Math.max(body, idle.move === 'stretch' ? idle.away * (1 - body) : 0)
    const one = idle.move === 'neck' || idle.move === 'hair' ? smooth(0, .5, idle.away) : 0
    const lean = idle.frame[0] * (1 - body)
    const at = place(-.012 * one, .728 - .1 * lower - .03 * one + .0035 * breath + .03 * lean, -.34 + .045 * lower + .12 * lean)
    const turn = chairQ.clone().multiply(new T.Quaternion().setFromEuler(new T.Euler(.82 - .5 * lower - .1 * one, idle.frame[1] * .3 * (1 - body), -.1 * one)))
    return { at, turn }
  }

  // The left hand leaves the book, takes the foot of the leaf, carries it over and comes home.
  function pageTurn(t: number) {
    const slide = smooth(.05, .55, t) * (1 - smooth(2.35, 2.95, t))
    const over = smooth(.85, 2.2, t)
    const take = smooth(.3, .85, t), back = smooth(2.0, 2.75, t)
    book.turn(t > .84 && t < 2.2 ? Math.max(.001, over) : null)
    const held = onBook('R', slide)
    // The pinch: finger pads on the leaf's near corner, the thumb under it.
    const corner = book.leafPoint(Math.min(.86, over), .126, new T.Vector2())
    const q = book.group.getWorldQuaternion(new T.Quaternion())
    const dir = (x: number, y: number, z: number) => v(x, y, z).normalize().applyQuaternion(q)
    const fingers = dir(.55, -.22, -.8), roll = -.85 * smooth(.2, .8, over)
    const palm = dir(Math.sin(-roll), -Math.cos(roll), 0)
    const touch = book.group.localToWorld(v(corner.x, corner.y, .062))
    const pinch: Goal = { at: touch.clone().addScaledVector(fingers, -.062).addScaledVector(dir(0, 1, 0), .006), turn: handTurn('L', fingers, palm), thumb: touch.clone().addScaledVector(dir(0, -1, 0), .008), flare: .6 }
    const pinched = take * (1 - back), exact = onPads('L', pinch, touch, pinched > 0 ? 1 : 0)
    let goal = between(onBook('L'), exact, take, dir(-.3, 1, .2).multiplyScalar(.035))
    if (back > 0) goal = between(exact, onBook('L'), back, dir(0, 1, .3).multiplyScalar(.05))
    return { left: goal, right: held, gripL: .28 * pinched, gripR: 0 }
  }

  // The free right hand across to the far side of her neck, or carrying a strand of hair behind her ear. The elbow comes forward and out,
  // and the fingers carry on from the forearm, so the wrist stays easy.
  function touchHead(idle: Idle, weight: number) {
    bones.head.updateWorldMatrix(true, false)
    let point: T.Vector3
    if (idle.move === 'neck') {
      // The fingers knead up and down the side of the neck.
      const rub = Math.sin((idle.t - 1.3) * 7) * smooth(1.3, 1.7, idle.t) * (1 - smooth(2.9, 3.3, idle.t))
      point = v(-.058, -.075 + .014 * rub, .022 + .008 * rub)
    } else {
      const s = smooth(1.1, 2.2, idle.t)
      point = v(.088 + .014 * Math.sin(Math.PI * s), .05 - .075 * smooth(.45, 1, s), -.05 + .085 * s)
    }
    const arm = bones.armR, fore = bones.elbowR, palm = bones.handR
    const booked = [arm.quaternion.clone(), fore.quaternion.clone(), palm.quaternion.clone()]
    const pad = bones.head.localToWorld(point), middle = bones.head.getWorldPosition(v())
    const aim = pad.clone(), elbow = v(), wrist = v(), f = v()
    const pole = idle.move === 'neck' ? v(.25, -.35, -1) : v(.8, -.75, -.3)
    for (let pass = 0; pass < 4; pass++) {
      mum.reach('R', aim, pole)
      fore.updateWorldMatrix(true, true)
      fore.getWorldPosition(elbow)
      palm.getWorldPosition(wrist)
      f.copy(wrist).sub(elbow).normalize()
      // reach() places a point 7 cm past the wrist; the finger pads are further out.
      aim.copy(pad).addScaledVector(f, -.075)
    }
    // Turn the palm to the head, the forearm taking most of the roll.
    palm.rotation.set(0, 0, 0)
    palm.updateWorldMatrix(true, false)
    const face = v(-.955, 0, .3).normalize().applyQuaternion(palm.getWorldQuaternion(new T.Quaternion())).projectOnPlane(f).normalize()
    const want = middle.sub(wrist).projectOnPlane(f).normalize()
    const roll = -Math.atan2(v().crossVectors(face, want).dot(f), face.dot(want))
    const clamped = T.MathUtils.clamp(roll, -2.2, 2.2)
    fore.quaternion.multiply(new T.Quaternion().setFromAxisAngle(UP, clamped * .75))
    palm.quaternion.setFromAxisAngle(UP, clamped * .25)
    for (const [i, joint] of [arm, fore, palm].entries()) joint.quaternion.slerpQuaternions(booked[i], joint.quaternion.clone(), weight)
  }

  function atHomeHands(idle: Idle, body: number) {
    let left = onBook('L'), right = onBook('R'), gripL = 0, gripR = 0, reaching = 0
    book.turn(null)
    if (idle.move === 'page') ({ left, right, gripL, gripR } = pageTurn(idle.t))
    if (idle.move === 'neck' || idle.move === 'hair') {
      const w = smooth(.04, .97, idle.away)
      left = onBook('L', smooth(0, .5, idle.away))
      if (w > 0) {
        reaching = w
        gripR = w * (idle.move === 'hair' ? .34 : .22 + .09 * Math.sin((idle.t - 1.3) * 7))
      }
    }
    // Now and then a finger stirs on the cover.
    const stir = Math.max(0, Math.sin(idle.read * 41)) ** 8 * .09 * (1 - body)
    put('L', left)
    put('R', right, 1 - reaching)
    if (reaching) touchHead(idle, reaching)
    mum.close('L', gripL)
    mum.close('R', gripR + stir)
  }

  function away(time: number, going: Trip) {
    const breath = breathe(time)
    const { up, forward, crouch, feet } = going
    // From the chair to her feet, then wherever they take her.
    const x = T.MathUtils.lerp(0, going.x, forward), z = T.MathUtils.lerp(0, going.z, forward)
    model.position.copy(home).add(v(x, 0, z).applyAxisAngle(UP, homeTurn))
    model.rotation.y = homeTurn + going.heading
    model.updateMatrixWorld(true)
    model.getWorldQuaternion(modelQ)
    // No higher than her legs reach to where her feet are.
    let high = upright.y - .012
    for (const side of ['L', 'R'] as const) {
      const hip = model.localToWorld(v(side === 'L' ? -.08 : .08, 0, 0)), foot = place(feet[side].x, 0, feet[side].z)
      const flat = Math.hypot(hip.x - foot.x, hip.z - foot.z)
      high = Math.min(high, ankle + Math.sqrt(Math.max(.1, ((thigh + shin) * .998) ** 2 - flat * flat)))
    }
    bones.hips.position.set(0, T.MathUtils.lerp(seated.y, high - crouch, up), seated.z * (1 - forward) + crouch * .22)
    bones.torso.rotation.set(going.lean + .008 * breath, 0, 0)
    aimHead(going.nod - going.lean * .25, going.look, 0)
    mum.aim.set(-going.look * .002, 0)
    model.updateMatrixWorld(true)
    for (const side of ['L', 'R'] as const) {
      const f = feet[side], sign = side === 'L' ? -1 : 1
      plant(bones, side, place(f.x, ankle + f.lift, f.z), modelYaw() - going.heading + f.yaw)
      // Knees a little apart as she sits and stoops.
      bones[`hip${side}`].rotateOnWorldAxis(UP, sign * -.03 * (1 - up))
    }
    if (door) {
      door.quaternion.copy(shut).multiply(swing.setFromAxisAngle(UP, -going.door * .95))
      door.updateMatrixWorld(true)
    }
    const quiet: Idle = { move: null, t: 0, length: 0, frame: new Array(12).fill(0), away: 0, read: 0 }
    book.shut(going.shut)
    book.turn(null)
    const read = readPose(breath, quiet, 0)
    const from = heldAt(going.book.from, read), to = heldAt(going.book.to, read), m = going.book.mix
    setBook(from.at.lerp(to.at, m), from.turn.slerp(to.turn, m))
    // Arms swing against the legs.
    const stepping = (feet.L.x - feet.R.x) * Math.sin(going.heading) + (feet.L.z - feet.R.z) * Math.cos(going.heading)
    const swingBy = T.MathUtils.clamp(stepping * .35, -.11, .11) * up
    const gripped = (b: Blend<HandAt>) => (b.from === 'book' ? 1 - b.mix : 0) + (b.to === 'book' ? b.mix : 0)
    for (const [side, b, extra, step] of [['L', going.left, going.gripL, swingBy], ['R', going.right, going.gripR, -swingBy]] as const) {
      const goal = blended(side, b, step)
      put(side, goal)
      // Loose fingers, curled as they hang.
      mum.close(side, extra + .2 * (1 - gripped(b)) * (b.to === 'handle' ? 1 - b.mix : 1))
    }
  }
  const local = v(), self = v()
  function update(time: number, dt: number, mei: T.Vector3, atHome: boolean) {
    // Too far off to matter: hold the pose. Never hide her here: a hidden mesh is not drawn, so this would not
    // run again and she would stay gone.
    if (model.getWorldPosition(self).distanceToSquared(mei) >= 24) return
    if (model.parent !== frame) {
      frame = model.parent
      home.copy(model.position)
      homeTurn = model.rotation.y
    }
    if (!door) {
      let root: T.Object3D = model
      while (root.parent) root = root.parent
      door = root.getObjectByName('mei-fridge-door')
      if (door) shut.copy(door.quaternion)
    }
    model.parent!.updateWorldMatrix(true, false)
    model.parent!.getWorldQuaternion(chairQ).multiply(swing.setFromAxisAngle(UP, homeTurn))
    // She looks up when someone comes close, and goes back to her book when they step away.
    let clock = model.userData.clock as number
    const seatedNow = clock < reading
    if (seatedNow) { model.position.copy(home); model.rotation.y = homeTurn }
    model.updateMatrixWorld(true)
    model.worldToLocal(local.copy(mei))
    near = seatedNow && atHome && Math.hypot(local.x, local.z) < (near ? 1.7 : 1.4) && Math.abs(local.y) < .5
    const eyes = gaze(near ? 1 : 0, dt), head = attend(near && eyes > .35 ? 1 : 0, dt), body = settle(near && head > .25 ? 1 : 0, dt)
    const towards = T.MathUtils.clamp(Math.atan2(-local.x, -local.z), -1.3, 1.3)
    // Her own moves wait their turn while she attends to Mei, and she is not up and off in the middle of one.
    const idle = idleStep(dt, head > .05 || !seatedNow)
    // She waits to be left alone before getting up.
    if (seatedNow) {
      clock += dt
      if (head > .05) clock = Math.min(clock, reading - 6)
      else if (idle.move) clock = Math.min(clock, reading - .001)
    } else clock += dt
    if (clock >= reading + trip) clock = 0
    model.userData.clock = clock
    const going = mumTrip(clock - reading)
    if (going) away(time, going)
    else {
      model.position.copy(home)
      model.rotation.y = homeTurn
      model.updateMatrixWorld(true)
      model.getWorldQuaternion(modelQ)
      if (door) door.quaternion.copy(shut)
      const breath = seatedPose(time, idle, towards, eyes, head, body)
      book.shut(0)
      const read = readPose(breath, idle, body)
      setBook(read.at, read.turn)
      atHomeHands(idle, body)
    }
    mum.update(time, dt, .48 * head)
  }
  return { model, person:mum, update }
}

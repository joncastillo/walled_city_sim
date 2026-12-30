// Plays a whole body clip made by tools/motion/gestures.py on one of the cast.
import * as T from 'three'
import type { Person } from '.'
import { handTurn, holdOf } from './pose'
import type { Side } from './skeleton'

export type Clip = {
  fps: number
  beats: { name: string, pose: string, start: number, travel: number, hold: number }[]
  frames: number[][]
  seated?: { hips: number, ankle: number }
}

const down = new T.Vector3(0, -1, 0), ahead = new T.Vector3(0, 0, -1)
const aim = new T.Vector3(), end = new T.Vector3(), knee = new T.Vector3(), pole = new T.Vector3(), axis = new T.Vector3()
const twist = new T.Quaternion(), level = new T.Quaternion(), about = new T.Quaternion(), up = new T.Vector3(0, 1, 0)

// Put an ankle on a point in the model's space, knee forward and out, and keep the sole flat.
export function plant(person: Person, side: Side, target: T.Vector3, yaw: number, spread = .25) {
  const { bones, model } = person
  const thigh = bones[`hip${side}`], shin = bones[`knee${side}`], foot = bones[`ankle${side}`]
  const a = shin.position.length(), b = foot.position.length()
  thigh.parent!.updateWorldMatrix(true, false)
  thigh.parent!.worldToLocal(model.localToWorld(aim.copy(target))).sub(thigh.position)
  const far = T.MathUtils.clamp(aim.length(), Math.abs(a - b) + .03, (a + b) * .9995)
  const bend = Math.PI - Math.acos(T.MathUtils.clamp((a * a + b * b - far * far) / (2 * a * b), -1, 1))
  aim.normalize()
  end.set(0, -a - b * Math.cos(bend), b * Math.sin(bend)).normalize()
  thigh.quaternion.setFromUnitVectors(end, aim)
  knee.copy(down).applyQuaternion(thigh.quaternion).projectOnPlane(aim).normalize()
  pole.set(side === 'L' ? -spread : spread, 0, ahead.z).projectOnPlane(aim).normalize()
  thigh.quaternion.premultiply(twist.setFromAxisAngle(aim, Math.atan2(axis.crossVectors(knee, pole).dot(aim), knee.dot(pole))))
  shin.rotation.set(-bend, 0, 0)
  shin.updateWorldMatrix(true, false)
  shin.getWorldQuaternion(level).invert()
  foot.quaternion.copy(level).multiply(model.getWorldQuaternion(twist)).multiply(twist.setFromAxisAngle(up, yaw))
}

// The key poses a clip was made from. The clip keeps only where the hands go, so the way each elbow points is
// read from here.
export type Plan = { base: object, poses: Record<string, object> }
type Poles = { poleL?: number[], poleR?: number[] }
const low = { L: [-.45, -1, .25], R: [.45, -1, .25] }

export function player(person: Person, clip: Clip, plan?: Plan) {
  const duration = clip.frames.length / clip.fps
  const row = new Array<number>(clip.frames[0].length)
  const left = new T.Vector3(), right = new T.Vector3(), foot = new T.Vector3()
  const chest = new T.Quaternion(), head = new T.Quaternion(), still = new T.Quaternion()
  // Where the clip stands at a time: the beat, seconds into it and the frame.
  function at(time: number) {
    const now = ((time % duration) + duration) % duration
    let i = clip.beats.length - 1
    while (i > 0 && clip.beats[i].start > now) i--
    const f = now * clip.fps, a = Math.floor(f) % clip.frames.length, b = (a + 1) % clip.frames.length, s = f - Math.floor(f)
    // The loop's last frame runs into the first, so no blend is needed at the seam.
    for (let k = 0; k < row.length; k++) row[k] = clip.frames[a][k] + (clip.frames[b][k] - clip.frames[a][k]) * s
    // A measured stool supports the hips while the torso leans. These
    // seated clips keep both soles planted at the opening foot positions.
    if (clip.seated) {
      row[1] = clip.seated.hips
      for (const k of [17, 20]) {
        row[k] = clip.frames[0][k]
        row[k + 1] = clip.seated.ankle
        row[k + 2] = clip.frames[0][k + 2]
      }
    }
    const beat = clip.beats[i]
    return { index: i, beat: beat.name, pose: beat.pose, t: now - beat.start, travel: beat.travel, hold: beat.hold, row }
  }
  const elbowL = new T.Vector3(), elbowR = new T.Vector3(), was = new T.Vector3()
  // Eases from the last beat's elbow to this one's while the body travels between the two poses.
  function elbow(out: T.Vector3, side: Side, now: ReturnType<typeof at>) {
    const of = (pose: string) => ({ ...plan!.base, ...plan!.poses[pose] } as Poles)[`pole${side}`] ?? low[side]
    const s = Math.min(1, now.t / Math.max(.01, now.travel))
    was.fromArray(of(clip.beats[(now.index + clip.beats.length - 1) % clip.beats.length].pose)).normalize()
    return out.fromArray(of(now.pose)).normalize().lerp(was, 1 - s * s * (3 - 2 * s))
  }
  // Pose the body. change may alter the hand targets (in model space) before the arms reach for them.
  // after may turn the wrists and set a grip once the arms are there; poles are the ways the elbows point.
  function apply(time: number, change?: (now: ReturnType<typeof at>, left: T.Vector3, right: T.Vector3) => void,
    after?: (now: ReturnType<typeof at>, poles: Record<Side, T.Vector3 | undefined>) => void,
    beforeFeet?: (now: ReturnType<typeof at>) => void) {
    const now = at(time), { bones, model } = person
    bones.hips.position.set(row[0], row[1], row[2])
    chest.set(row[3], row[4], row[5], row[6]).normalize()
    // A clip that turns about carries the way the body and each shoe face as three more numbers.
    const turns = row.length > 23
    about.setFromAxisAngle(up, turns ? row[23] : 0)
    // The hips take a third of the turn and lean, the waist the rest.
    bones.hips.quaternion.copy(about).invert().multiply(chest).slerp(still, .7).premultiply(about)
    bones.torso.quaternion.copy(bones.hips.quaternion).invert().multiply(chest)
    head.set(row[7], row[8], row[9], row[10]).normalize()
    bones.neck.quaternion.copy(still).slerp(head, .4)
    bones.head.quaternion.copy(still).slerp(head, .6)
    model.updateMatrixWorld(true)
    beforeFeet?.(now)
    plant(person, 'L', foot.set(row[17], row[18], row[19]), turns ? row[24] : 0)
    plant(person, 'R', foot.set(row[20], row[21], row[22]), turns ? row[25] : 0)
    model.updateMatrixWorld(true)
    left.set(row[11], row[12], row[13])
    right.set(row[14], row[15], row[16])
    change?.(now, left, right)
    // Wrists start straight each frame; a grip or the caller may turn them afterwards.
    bones.handL.quaternion.identity()
    bones.handR.quaternion.identity()
    const poles = { L: plan && elbow(elbowL, 'L', now), R: plan && elbow(elbowR, 'R', now) }
    person.reach('L', model.localToWorld(left), poles.L)
    person.reach('R', model.localToWorld(right), poles.R)
    model.updateMatrixWorld(true)
    after?.(now, poles)
    return now
  }
  return { duration, at, apply }
}

const turned = new T.Quaternion(), rolled = new T.Quaternion(), rest = new T.Quaternion()
const inverse = new T.Quaternion(), swing = new T.Quaternion()
const rolls = new WeakMap<T.Object3D, number>()

// Turn a hand to a world turn (see handTurn in pose.ts), by weight. The forearm takes most of the roll, as a real
// one does, and the wrist bends no further than a wrist can. The wrist and elbow stay where they are.
export function turnWrist(person: Person, side: Side, turn: T.Quaternion, weight = 1) {
  if (weight <= 0) return
  const fore = person.bones[`elbow${side}`], palm = person.bones[`hand${side}`]
  fore.updateWorldMatrix(true, false)
  turned.copy(palm.quaternion)
  inverse.copy(fore.getWorldQuaternion(inverse)).invert().multiply(turn)
  turned.slerp(inverse, Math.min(1, weight))
  if (turned.w < 0) turned.set(-turned.x, -turned.y, -turned.z, -turned.w)
  // Past half a turn the same roll reads from the other side: stay on the side the forearm was, or it flips.
  let roll = 2 * Math.atan2(turned.y, turned.w)
  const last = rolls.get(palm) ?? 0
  if (roll - last > Math.PI) roll -= 2 * Math.PI
  else if (last - roll > Math.PI) roll += 2 * Math.PI
  const angle = T.MathUtils.clamp(roll, -2.4, 2.4)
  rolls.set(palm, angle)
  rolled.setFromAxisAngle(up, angle)
  swing.copy(turned).multiply(inverse.copy(rolled).invert())
  const bent = rest.identity().angleTo(swing)
  if (bent > 1.1) swing.slerp(rest, 1 - 1.1 / bent)
  fore.quaternion.multiply(rolled.setFromAxisAngle(up, angle * .75))
  palm.quaternion.setFromAxisAngle(up, angle * .25).premultiply(swing)
  fore.updateWorldMatrix(false, true)
}

const goal = new T.Vector3(), aimAt = new T.Vector3(), has = new T.Vector3(), wristAt = new T.Vector3(), elbowAt = new T.Vector3()

// Turn a hand and bring its grip (just under the knuckles, on the palm side) to a world point, both by weight.
// turn is left out to keep the wrist straight. Call after the arms have reached.
export function holdAt(person: Person, side: Side, at: T.Vector3, turn: T.Quaternion | null, weight: number, pole?: T.Vector3) {
  if (weight <= 0) return
  const palm = person.bones[`hand${side}`], fore = person.bones[`elbow${side}`], offset = holdOf(side)
  const held = () => palm.localToWorld(has.copy(offset))
  // Where reach() was aimed: a little past the wrist, along the forearm.
  palm.getWorldPosition(wristAt)
  fore.getWorldPosition(elbowAt)
  aimAt.copy(wristAt).sub(elbowAt).setLength(.07).add(wristAt)
  if (turn) turnWrist(person, side, turn, weight)
  goal.copy(held()).lerp(at, Math.min(1, weight))
  for (let pass = 0; pass < 4; pass++) {
    aimAt.add(goal).sub(held())
    palm.quaternion.identity()
    person.reach(side, aimAt, pole)
    fore.updateWorldMatrix(true, true)
    if (turn) turnWrist(person, side, turn, weight)
    else palm.updateWorldMatrix(false, true)
  }
}

// A hand turn in the model's space, as a world turn: the way the fingers point and the way the palm faces.
export function turnIn(model: T.Object3D, side: Side, fingers: number[], palm: number[], out: T.Quaternion) {
  return model.getWorldQuaternion(out).multiply(handTurn(side, new T.Vector3().fromArray(fingers), new T.Vector3().fromArray(palm)))
}

// How each hand is turned for a job: the way the fingers point and the way the palm faces, in the model's space,
// and, where the hand rests or works on something, the height its grip keeps.
export type Way = [number[], number[], number?]
export type Ways = Record<string, { L?: Way, R?: Way }>
export const mirrored = ([fingers, palm, y]: Way): Way => [[-fingers[0], fingers[1], fingers[2]], [-palm[0], palm[1], palm[2]], y]

// Blends from the last step's way of holding the hand to this one's, s of the way there. out takes the world turn.
export function wayBlend(model: T.Object3D, ways: Ways) {
  const before = new T.Quaternion()
  return (was: string, now: string, s: number, side: Side, out: T.Quaternion) => {
    const a = ways[was]?.[side], b = ways[now]?.[side]
    if (b) turnIn(model, side, b[0], b[1], out)
    if (a) {
      turnIn(model, side, a[0], a[1], before)
      if (b) out.copy(before.slerp(out, s))
      else out.copy(before)
    }
    // The height, and how much of it applies.
    const ya = a?.[2], yb = b?.[2]
    return {
      weight: b ? a ? 1 : s : a ? 1 - s : 0,
      y: ya === undefined ? yb ?? 0 : yb === undefined ? ya : ya + (yb - ya) * s,
      rest: yb === undefined ? ya === undefined ? 0 : 1 - s : ya === undefined ? s : 1,
    }
  }
}

// Where the lips are on this face, from the vertices that open them, in the head bone's own space.
export function lipsOf(person: Person) {
  const { model, bones } = person, lips = new T.Vector3(0, .02, -.1), part = new T.Vector3()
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

// Small work laid over a clip stops with its step, and the next starts from the clip alone. This carries the
// hands across: what they were off by when the step changed dies away over the first moments of the new one.
export function carried(seconds = .5) {
  const last = [new T.Vector3(), new T.Vector3()], off = [new T.Vector3(), new T.Vector3()]
  let index = -1, since = 0, clock = 0
  return (step: number, time: number, left: T.Vector3, right: T.Vector3) => {
    const stale = index < 0 || Math.abs(time - clock) > .25
    if (step !== index || stale) {
      for (const [k, hand] of [left, right].entries()) off[k].subVectors(last[k], hand)
      if (stale) off.forEach(o => o.set(0, 0, 0))
      index = step
      since = time
    }
    clock = time
    const s = Math.min(1, Math.abs(time - since) / seconds), left1 = 1 - s * s * (3 - 2 * s)
    for (const [k, hand] of [left, right].entries()) last[k].copy(hand.addScaledVector(off[k], left1))
  }
}

// The turn of each hand and forearm may change no faster than a wrist can move.
export function steady(person: Person, rate = 6) {
  const parts = (['elbowL', 'handL', 'elbowR', 'handR'] as const).map(name => ({ bone: person.bones[name], last: new T.Quaternion() }))
  let clock = -1e9
  return (time: number) => {
    const step = Math.abs(time - clock)
    for (const { bone, last } of parts) {
      if (step < .25) bone.quaternion.copy(last.rotateTowards(bone.quaternion, rate * step))
      else last.copy(bone.quaternion)
    }
    clock = time
  }
}

const want = new T.Quaternion(), parent = new T.Quaternion(), facing = new T.Quaternion(), part = new T.Quaternion()
const from = new T.Vector3(), seen = new T.Vector3()

// Turn neck and head from the clip's pose towards a point in the world, by weight from 0 to 1.
export function lookAt(person: Person, point: T.Vector3, weight: number) {
  if (weight < .01) return
  const { bones, model } = person
  model.worldToLocal(seen.copy(point))
  model.worldToLocal(bones.head.getWorldPosition(from))
  seen.sub(from)
  const yaw = T.MathUtils.clamp(Math.atan2(-seen.x, -seen.z), -1, 1)
  const pitch = T.MathUtils.clamp(Math.atan2(seen.y, Math.hypot(seen.x, seen.z)), -.3, .45)
  want.setFromEuler(new T.Euler(pitch, yaw, 0, 'YXZ'))
  bones.neck.parent!.getWorldQuaternion(parent).invert()
  want.premultiply(parent.multiply(model.getWorldQuaternion(facing)))
  bones.neck.quaternion.slerp(part.identity().slerp(want, .4), weight)
  bones.head.quaternion.slerp(part.identity().slerp(want, .6), weight)
}

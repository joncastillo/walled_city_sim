// Plays a whole body clip made by tools-project/motion/gestures.py on one of the cast.
import * as T from 'three'
import type { Person } from '.'
import type { Side } from './skeleton'

export type Clip = {
  fps: number
  beats: { name: string, pose: string, start: number, travel: number, hold: number }[]
  frames: number[][]
}

const down = new T.Vector3(0, -1, 0), ahead = new T.Vector3(0, 0, -1)
const aim = new T.Vector3(), end = new T.Vector3(), knee = new T.Vector3(), pole = new T.Vector3(), axis = new T.Vector3()
const twist = new T.Quaternion(), level = new T.Quaternion(), about = new T.Quaternion(), up = new T.Vector3(0, 1, 0)

// Put an ankle on a point in the model's space, knee forward and out, and keep the sole flat.
function plant(person: Person, side: Side, target: T.Vector3, yaw: number) {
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
  pole.set(side === 'L' ? -.25 : .25, 0, ahead.z).projectOnPlane(aim).normalize()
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
  function apply(time: number, change?: (now: ReturnType<typeof at>, left: T.Vector3, right: T.Vector3) => void) {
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
    plant(person, 'L', foot.set(row[17], row[18], row[19]), turns ? row[24] : 0)
    plant(person, 'R', foot.set(row[20], row[21], row[22]), turns ? row[25] : 0)
    model.updateMatrixWorld(true)
    left.set(row[11], row[12], row[13])
    right.set(row[14], row[15], row[16])
    change?.(now, left, right)
    // Wrists start straight each frame; a grip or the caller may turn them afterwards.
    bones.handL.quaternion.identity()
    bones.handR.quaternion.identity()
    person.reach('L', model.localToWorld(left), plan && elbow(elbowL, 'L', now))
    person.reach('R', model.localToWorld(right), plan && elbow(elbowR, 'R', now))
    model.updateMatrixWorld(true)
    return now
  }
  return { duration, at, apply }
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

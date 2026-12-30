// The barber's body: a two bone leg solve, hands that are placed by their grip and turned as a person turns them,
// the generated arm swing and eased key poses.
import * as T from 'three'
import type { Bones, Side } from './skeleton'

const down = new T.Vector3(0, -1, 0), ahead = new T.Vector3(0, 0, -1)
const aim = new T.Vector3(), end = new T.Vector3(), knee = new T.Vector3(), pole = new T.Vector3(), axis = new T.Vector3()
const twist = new T.Quaternion(), level = new T.Quaternion(), up = new T.Vector3(0, 1, 0)

// Put an ankle on a world point, knee forward, and keep the shoe flat facing yaw.
export function plant(bones: Bones, side: Side, target: T.Vector3, yaw: number) {
  const thigh = bones[`hip${side}`], shin = bones[`knee${side}`], foot = bones[`ankle${side}`]
  thigh.parent!.updateWorldMatrix(true, false)
  thigh.parent!.worldToLocal(aim.copy(target)).sub(thigh.position)
  bendLeg(thigh, shin, foot)
  shin.updateWorldMatrix(true, false)
  foot.quaternion.copy(shin.getWorldQuaternion(level).invert()).multiply(twist.setFromAxisAngle(up, yaw))
}

// As above in the model frame. This also works with nonuniform body scale.
export function plantLocal(bones: Bones, side: Side, target: T.Vector3, yaw: number) {
  const thigh = bones[`hip${side}`], shin = bones[`knee${side}`], foot = bones[`ankle${side}`]
  const hips = bones.hips
  aim.copy(target).sub(hips.position).applyQuaternion(level.copy(hips.quaternion).invert()).sub(thigh.position)
  bendLeg(thigh, shin, foot)
  foot.quaternion.copy(hips.quaternion).multiply(thigh.quaternion).multiply(shin.quaternion).invert()
    .multiply(twist.setFromAxisAngle(up, yaw))
}

function bendLeg(thigh: T.Bone, shin: T.Bone, foot: T.Bone) {
  const a = shin.position.length(), b = foot.position.length()
  const far = T.MathUtils.clamp(aim.length(), Math.abs(a - b) + .03, (a + b) * .9995)
  const bend = Math.PI - Math.acos(T.MathUtils.clamp((a * a + b * b - far * far) / (2 * a * b), -1, 1))
  aim.normalize()
  end.set(0, -a - b * Math.cos(bend), b * Math.sin(bend)).normalize()
  thigh.quaternion.setFromUnitVectors(end, aim)
  knee.copy(down).applyQuaternion(thigh.quaternion).projectOnPlane(aim).normalize()
  pole.copy(ahead).projectOnPlane(aim).normalize()
  thigh.quaternion.premultiply(twist.setFromAxisAngle(aim, Math.atan2(axis.crossVectors(knee, pole).dot(aim), knee.dot(pole))))
  shin.rotation.set(-bend, 0, 0)
}

// The palm faces this way in the hand bone's own space, with the fingers along -Y. Both hang palm to the thigh.
export const palmOf = (side: Side) => new T.Vector3(side === 'L' ? .955 : -.955, 0, .3).normalize()
// Where a held thing sits: just under the knuckles, on the palm side.
export const holdOf = (side: Side) => palmOf(side).multiplyScalar(.022).setY(-.09)

const basis = (fingers: T.Vector3, palm: T.Vector3) => {
  const y = fingers.clone().normalize().negate(), x = palm.clone().projectOnPlane(y).normalize()
  return new T.Quaternion().setFromRotationMatrix(new T.Matrix4().makeBasis(x, y, x.clone().cross(y)))
}
const rest = { L: basis(down, palmOf('L')).invert(), R: basis(down, palmOf('R')).invert() }
// The turn of a hand whose fingers point one way and whose palm faces another.
export const handTurn = (side: Side, fingers: T.Vector3, palm: T.Vector3) => basis(fingers, palm).multiply(rest[side])
// The palm of a hand closed round something that runs towards the thumb.
export const palmRound = (side: Side, fingers: T.Vector3, thumb: T.Vector3) =>
  fingers.clone().cross(thumb).multiplyScalar(side === 'L' ? 1 : -1)

const wrist = new T.Vector3(), bendAxis = new T.Vector3(1, 0, 0), along = new T.Vector3(), elbowPole = new T.Vector3(), sag = new T.Vector3(), missed = new T.Vector3()
const got3 = new T.Vector3(), got = new T.Quaternion(), local = new T.Quaternion(), roll = new T.Quaternion(), swung = new T.Quaternion(), still = new T.Quaternion()

function twoBone(bones: Bones, side: Side, target: T.Vector3, flare: number) {
  const arm = bones[`arm${side}`], fore = bones[`elbow${side}`]
  const a = fore.position.length(), b = bones[`hand${side}`].position.length()
  arm.parent!.updateWorldMatrix(true, false)
  arm.parent!.worldToLocal(along.copy(target)).sub(arm.position)
  // The arm eases into its full length: an elbow that locks straight on reaching the limit snaps there.
  const most = (a + b) * .99, from = (a + b) * .93, asked = along.length()
  const eased = asked > from ? from + (most - from) * (1 - Math.exp(-(asked - from) / (most - from))) : asked
  const far = Math.max(eased, Math.abs(a - b) + .06)
  const bend = Math.PI - Math.acos(T.MathUtils.clamp((a * a + b * b - far * far) / (2 * a * b), -1, 1))
  along.normalize()
  end.set(0, -a - b * Math.cos(bend), -b * Math.sin(bend)).normalize()
  arm.quaternion.setFromUnitVectors(end, along)
  // The elbow hangs below the hand, a little out and back.
  sag.copy(down).applyQuaternion(arm.quaternion).projectOnPlane(along).normalize()
  elbowPole.set(side === 'L' ? -flare : flare, -1, .05 + .3 * (1 - flare)).projectOnPlane(along).normalize()
  arm.quaternion.premultiply(twist.setFromAxisAngle(along, Math.atan2(axis.crossVectors(sag, elbowPole).dot(along), sag.dot(elbowPole))))
  fore.quaternion.setFromAxisAngle(bendAxis, bend)
}

// Put the grip of a hand on a world point, turned to `turn` (world). The forearm takes most of any roll,
// as it does in a real arm, and the wrist bends no further than a wrist can.
// eased: a roll past what the forearm can give fades out towards half a turn, where it would otherwise flip over
// from one limit to the other in one frame.
export function hand(bones: Bones, side: Side, at: T.Vector3, turn: T.Quaternion, flare = .85, eased = false) {
  const fore = bones[`elbow${side}`], palm = bones[`hand${side}`], grip = holdOf(side)
  wrist.copy(grip).applyQuaternion(turn).negate().add(at)
  // Solve the arm, then move the wrist by whatever the grip still misses once the wrist has had its limit.
  for (let pass = 0; pass < 9; pass++) {
    twoBone(bones, side, wrist, flare)
    fore.updateWorldMatrix(true, false)
    local.copy(fore.getWorldQuaternion(got)).invert().multiply(turn)
    if (local.w < 0) local.set(-local.x, -local.y, -local.z, -local.w)
    const wanted = 2 * Math.atan2(local.y, local.w)
    const angle = T.MathUtils.clamp(wanted, -2, 2) * (eased ? ease((Math.PI - Math.abs(wanted)) / (Math.PI - 2)) : 1)
    roll.setFromAxisAngle(up, angle)
    swung.copy(local).multiply(level.copy(roll).invert())
    const bent = still.identity().angleTo(swung)
    if (bent > 1.05) swung.slerp(still, 1 - 1.05 / bent)
    fore.quaternion.multiply(roll.setFromAxisAngle(up, angle * .75))
    palm.quaternion.setFromAxisAngle(up, angle * .25).premultiply(swung)
    fore.updateWorldMatrix(false, true)
    // Only part of the miss at a time: taking all of it overshoots and hunts, which shows as a trembling elbow.
    wrist.addScaledVector(missed.copy(at).sub(palm.localToWorld(got3.copy(grip))), .65)
  }
}

const upper = new T.Vector3(), fore = new T.Vector3(), hinge = new T.Vector3(), back = new T.Vector3()
const frame = new T.Matrix4(), target = new T.Quaternion(), flex = new T.Quaternion(), body = new T.Quaternion()

// Blend an arm towards the directions of a generated upper arm and forearm, given in the model's space.
export function swing(model: T.Object3D, bones: Bones, side: Side, row: number[], at: number, weight: number) {
  const arm = bones[`arm${side}`], elbow = bones[`elbow${side}`]
  arm.parent!.updateWorldMatrix(true, false)
  arm.parent!.getWorldQuaternion(body).invert().multiply(model.getWorldQuaternion(target))
  upper.fromArray(row, at).normalize().applyQuaternion(body)
  fore.fromArray(row, at + 3).normalize().applyQuaternion(body)
  // The elbow hinge lies square to both bones. A straight arm leans on the body's own side-to-side axis.
  hinge.crossVectors(upper, fore).addScaledVector(bendAxis, .12).projectOnPlane(upper).normalize()
  upper.negate()
  target.setFromRotationMatrix(frame.makeBasis(hinge, upper, back.crossVectors(hinge, upper)))
  arm.quaternion.slerp(target, weight)
  elbow.quaternion.slerp(flex.setFromAxisAngle(bendAxis, Math.acos(T.MathUtils.clamp(-upper.dot(fore), -1, 1))), weight)
  bones[`hand${side}`].quaternion.slerp(still.identity(), weight)
}

export const ease = (t: number) => { const c = Math.min(1, Math.max(0, t)); return c * c * c * (c * (c * 6 - 15) + 10) }

// Where a hand is to be and how it is turned, worked out when needed so it follows the prop or head it is on.
export type Spot = () => T.Vector3
export type Turn = () => T.Quaternion
export type Tool = 'comb' | 'scissors' | 'spray' | 'curler' | 'broom' | 'tea' | null
export type Pose = {
  R: Spot, L: Spot, turnR: Turn, turnL: Turn, lean: number, turn: number, nod: number, look: number, crouch: number,
  gripR: number, gripL: number,
  // Hips to one side (metres), head tilt, and the face.
  hip: number, tilt: number, smile: number, brows: number, gasp: number,
}
export type Key = [number, Partial<Pose> & { holdR?: Tool, holdL?: Tool }]

const numbers = ['lean', 'turn', 'nod', 'look', 'crouch', 'gripR', 'gripL', 'hip', 'tilt', 'smile', 'brows', 'gasp'] as const

// Ease between two hand places. A long move arcs up a little, as a free hand does.
export function between(a: Pose, b: Pose, s: number): Pose {
  const out = { ...b }
  for (const n of numbers) out[n] = a[n] + (b[n] - a[n]) * s
  for (const side of ['R', 'L'] as const) {
    out[side] = () => {
      const from = a[side]().clone(), to = b[side](), far = from.distanceTo(to)
      return from.lerp(to, s).setY(from.y + Math.min(.05, far * .12) * Math.sin(Math.PI * s))
    }
    out[`turn${side}`] = () => a[`turn${side}`]().slerp(b[`turn${side}`](), s)
  }
  return out
}

// Ease from one key to the next. A key only names what it changes. The trunk leads the hands a little.
export function keyed(keys: Key[], rest: Pose) {
  const full: [number, Pose][] = []
  let last = rest
  for (const [at, change] of keys) full.push([at, last = { ...last, ...change }])
  const at = (t: number): Pose => {
    let i = 0
    while (i < full.length - 2 && t >= full[i + 1][0]) i++
    const [t0, a] = full[i], [t1, b] = full[i + 1]
    return between(a, b, ease((t - t0) / (t1 - t0)))
  }
  const end = full[full.length - 1][0]
  // A hand does not come to a dead stop on a key and start again from it: each moment is taken with a little of
  // what is just before and just after, which rounds the corners of its path and softens its starts.
  const SOFT = .1
  const soft = (t: number): Pose => {
    const clip = (x: number) => Math.min(end, Math.max(0, x))
    return between(between(at(clip(t - SOFT)), at(clip(t + SOFT)), .5), at(t), .5)
  }
  return (t: number): Pose => {
    const pose = soft(t), lead = at(Math.min(end, t + .16 * ease(t / .5)))
    pose.lean = lead.lean
    pose.turn = lead.turn
    return pose
  }
}

export type Face = { smile: number, brows: number, gasp: number }

// Laid over the blinks and speech the person already makes.
export function faceOf(model: T.Object3D) {
  const faces: T.Mesh[] = []
  model.traverse(o => { if ((o as T.Mesh).morphTargetDictionary) faces.push(o as T.Mesh) })
  return ({ smile, brows, gasp }: Face) => {
    // This face moves little at full strength, so his smiles and brows are pushed past it.
    const wanted = { smile: smile * 1.5, cheeks: smile * 1.1, brows: brows * 1.5, aa: gasp * .7, o: gasp * .4 }
    for (const face of faces) for (const [key, value] of Object.entries(wanted)) {
      const i = face.morphTargetDictionary![key]
      if (i !== undefined) face.morphTargetInfluences![i] = Math.max(face.morphTargetInfluences![i], value)
    }
  }
}

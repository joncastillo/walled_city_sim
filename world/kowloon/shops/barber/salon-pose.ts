// Small pieces for the salon's motion: a two bone leg solve and eased key poses.
import * as T from 'three'
import type { Bones, Side } from '../../../../components/characters/people/skeleton'

const down = new T.Vector3(0, -1, 0), ahead = new T.Vector3(0, 0, -1)
const aim = new T.Vector3(), end = new T.Vector3(), knee = new T.Vector3(), pole = new T.Vector3(), axis = new T.Vector3()
const twist = new T.Quaternion(), level = new T.Quaternion(), up = new T.Vector3(0, 1, 0)

// Put an ankle on a world point, knee forward, and keep the shoe flat facing yaw.
export function plant(bones: Bones, side: Side, target: T.Vector3, yaw: number) {
  const thigh = bones[`hip${side}`], shin = bones[`knee${side}`], foot = bones[`ankle${side}`]
  const a = shin.position.length(), b = foot.position.length()
  thigh.parent!.updateWorldMatrix(true, false)
  thigh.parent!.worldToLocal(aim.copy(target)).sub(thigh.position)
  const far = T.MathUtils.clamp(aim.length(), Math.abs(a - b) + .03, (a + b) * .9995)
  const bend = Math.PI - Math.acos(T.MathUtils.clamp((a * a + b * b - far * far) / (2 * a * b), -1, 1))
  aim.normalize()
  end.set(0, -a - b * Math.cos(bend), b * Math.sin(bend)).normalize()
  thigh.quaternion.setFromUnitVectors(end, aim)
  knee.copy(down).applyQuaternion(thigh.quaternion).projectOnPlane(aim).normalize()
  pole.copy(ahead).projectOnPlane(aim).normalize()
  thigh.quaternion.premultiply(twist.setFromAxisAngle(aim, Math.atan2(axis.crossVectors(knee, pole).dot(aim), knee.dot(pole))))
  shin.rotation.set(-bend, 0, 0)
  shin.updateWorldMatrix(true, false)
  foot.quaternion.copy(shin.getWorldQuaternion(level).invert()).multiply(twist.setFromAxisAngle(up, yaw))
}

export const ease = (t: number) => { const c = Math.min(1, Math.max(0, t)); return c * c * c * (c * (c * 6 - 15) + 10) }

// Where a hand is to be, worked out when it is needed so it follows the prop or head it is on.
export type Spot = () => T.Vector3
export type Tool = 'comb' | 'scissors' | 'spray' | 'curler' | 'broom' | 'tea' | null
export type Pose = {
  R: Spot, L: Spot, lean: number, turn: number, nod: number, look: number, crouch: number,
  gripR: number, gripL: number,
  // Wrists (below zero droops), hips to one side (metres), head tilt, and the face.
  wristR: number, wristL: number, hip: number, tilt: number, smile: number, brows: number, gasp: number,
}
export type Key = [number, Partial<Pose> & { holdR?: Tool, holdL?: Tool }]

const numbers = ['lean', 'turn', 'nod', 'look', 'crouch', 'gripR', 'gripL', 'wristR', 'wristL', 'hip', 'tilt', 'smile', 'brows', 'gasp'] as const

// Ease from one key to the next. A key only names what it changes.
export function keyed(keys: Key[], rest: Pose) {
  const full: [number, Pose][] = []
  let last = rest
  for (const [at, change] of keys) full.push([at, last = { ...last, ...change }])
  const from = new T.Vector3()
  return (t: number): Pose => {
    let i = 0
    while (i < full.length - 2 && t >= full[i + 1][0]) i++
    const [t0, a] = full[i], [t1, b] = full[i + 1]
    const s = ease((t - t0) / (t1 - t0))
    const out = { ...b }
    for (const n of numbers) out[n] = a[n] + (b[n] - a[n]) * s
    for (const side of ['R', 'L'] as const) out[side] = () => from.copy(a[side]()).lerp(b[side](), s).clone()
    return out
  }
}

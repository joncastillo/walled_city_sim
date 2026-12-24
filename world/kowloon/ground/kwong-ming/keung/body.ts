// Limb solves for Uncle Keung: planted feet, and a hand placed with its palm on a surface.
import * as T from 'three'
import type { Bones, Side } from '../../../../../components/characters/people/skeleton'
import type { Person } from '../../../../../components/characters/people'

const down = new T.Vector3(0, -1, 0), up = new T.Vector3(0, 1, 0)
const aim = new T.Vector3(), end = new T.Vector3(), mid = new T.Vector3(), pole = new T.Vector3(), axis = new T.Vector3()
const twist = new T.Quaternion(), level = new T.Quaternion()

// Bend a two bone limb so its end lands on a world point, the middle joint toward `toward` (world direction).
function solve(top: T.Bone, low: T.Bone, tip: T.Bone, target: T.Vector3, toward: T.Vector3, bendSign: number) {
  const a = low.position.length(), b = tip.position.length()
  top.parent!.updateWorldMatrix(true, false)
  top.parent!.worldToLocal(aim.copy(target)).sub(top.position)
  const far = T.MathUtils.clamp(aim.length(), Math.abs(a - b) + .03, (a + b) * .9995)
  const bend = Math.PI - Math.acos(T.MathUtils.clamp((a * a + b * b - far * far) / (2 * a * b), -1, 1))
  aim.normalize()
  end.set(0, -a - b * Math.cos(bend), -bendSign * b * Math.sin(bend)).normalize()
  top.quaternion.setFromUnitVectors(end, aim)
  mid.copy(down).applyQuaternion(top.quaternion).projectOnPlane(aim).normalize()
  pole.copy(toward).applyQuaternion(top.parent!.getWorldQuaternion(level).invert()).projectOnPlane(aim).normalize()
  top.quaternion.premultiply(twist.setFromAxisAngle(aim, Math.atan2(axis.crossVectors(mid, pole).dot(aim), mid.dot(pole))))
  low.rotation.set(bendSign * bend, 0, 0)
  low.updateWorldMatrix(true, false)
}

// Put an ankle on a world point, knee forward, the shoe flat and facing yaw (zero faces -Z). Toe down with pitch.
export function plant(bones: Bones, side: Side, target: T.Vector3, yaw: number, pitch = 0) {
  const foot = bones[`ankle${side}`]
  solve(bones[`hip${side}`], bones[`knee${side}`], foot, target, pole.set(-Math.sin(yaw), 0, -Math.cos(yaw)).clone(), -1)
  foot.quaternion.copy(bones[`knee${side}`].getWorldQuaternion(level).invert())
    .multiply(twist.setFromAxisAngle(up, yaw)).multiply(twist.setFromAxisAngle(axis.set(1, 0, 0), -pitch))
}

// Where the palm and fingers sit in the hand's own space, from the way the fingers curl.
export function hands(actor: Person) {
  const made = (side: Side) => {
    const grip = actor.bones[`grip${side}`]
    const rest = grip.quaternion.clone()
    actor.close(side, 1)
    const curl = new T.Vector3(grip.quaternion.x, grip.quaternion.y, grip.quaternion.z).normalize()
    grip.quaternion.copy(rest)
    const forward = new T.Vector3(0, -1, 0), palm = curl.clone().cross(forward).normalize()
    const inverse = new T.Quaternion().setFromRotationMatrix(new T.Matrix4().makeBasis(curl, forward, palm)).invert()
    // The middle of the palm, just inside the knuckles.
    const centre = grip.position.clone().multiplyScalar(.85).addScaledVector(palm, .018)
    return { inverse, centre }
  }
  const local = { L: made('L'), R: made('R') }
  const basis = new T.Matrix4(), turned = new T.Quaternion(), parent = new T.Quaternion(), wrist = new T.Vector3()
  const f = new T.Vector3(), n = new T.Vector3(), across = new T.Vector3(), along = new T.Vector3(), miss = new T.Vector3()
  const roll = new T.Quaternion(), swing = new T.Quaternion(), share = new T.Quaternion(), undo = new T.Quaternion()
  const still = new T.Quaternion(), BEND = .85
  // How far each forearm is rolled, carried from frame to frame so it never flips the long way round.
  const rolled = { L: 0, R: 0 }
  // The world rotation of a hand whose fingers point along `fingers` with the palm facing `face`.
  function facing(side: Side, fingers: T.Vector3, face: T.Vector3, out = new T.Quaternion()) {
    f.copy(fingers).normalize()
    n.copy(face).addScaledVector(f, -face.dot(f)).normalize()
    return out.setFromRotationMatrix(basis.makeBasis(across.crossVectors(f, n), f, n)).multiply(local[side].inverse)
  }
  return {
    facing,
    palm: (side: Side) => actor.curl[side].clone().cross(new T.Vector3(0, -1, 0)).normalize(),
    centre: (side: Side) => local[side].centre,
    // Bring the palm to `at` turned to `rotation` (world). weight 0 leaves the hand in line with the forearm.
    // The wrist only bends so far: the forearm takes most of the roll, and the palm stays on its target.
    place(side: Side, at: T.Vector3, rotation: T.Quaternion, weight: number, elbow: T.Vector3) {
      const { bones } = actor, hand = bones[`hand${side}`], fore = bones[`elbow${side}`]
      wrist.copy(local[side].centre).applyQuaternion(rotation).negate().add(at)
      for (let pass = 0; pass < 3; pass++) {
        solve(bones[`arm${side}`], fore, hand, wrist, elbow, 1)
        fore.getWorldQuaternion(parent)
        turned.copy(parent).invert().multiply(rotation)
        along.copy(hand.position).normalize()
        const d = along.x * turned.x + along.y * turned.y + along.z * turned.z
        roll.set(along.x * d, along.y * d, along.z * d, turned.w).normalize()
        swing.copy(turned).multiply(undo.copy(roll).invert())
        // Follow the roll from where it was, within what a forearm can turn and no faster than one does.
        if (pass === 0) {
          let want = 2 * Math.atan2(d, turned.w)
          want -= 2 * Math.PI * Math.round((want - rolled[side]) / (2 * Math.PI))
          want = weight ? T.MathUtils.clamp(want, -2.7, 2.7) : 0
          rolled[side] += T.MathUtils.clamp(want - rolled[side], -.22, .22)
        }
        const angle = rolled[side]
        const bent = swing.angleTo(still)
        if (bent > BEND) swing.slerp(still, 1 - BEND / bent)
        // Share the roll with the forearm.
        share.setFromAxisAngle(along, .65 * angle * weight)
        fore.quaternion.multiply(share)
        roll.setFromAxisAngle(along, angle)
        hand.quaternion.copy(share).invert().multiply(turned.copy(swing).multiply(roll))
        hand.quaternion.slerp(still, 1 - weight)
        hand.updateWorldMatrix(true, true)
        if (pass === 2 || weight < .01) break
        // Move the wrist by what the palm is still short.
        miss.copy(local[side].centre)
        hand.localToWorld(miss)
        wrist.addScaledVector(miss.subVectors(at, miss), weight)
      }
    },
  }
}

// Fingers and thumb. The four fingers bend as one piece; the thumb turns from its root towards what it opposes.
// Places are in the right hand's own space (the left is its mirror): fingers run down -Y, the palm faces -X, the thumb is on -Z.
export type Fingers = { g: number, k: number, t: T.Vector3 }
const KNUCKLE = .0826, NEAR = .03, FAR = .048, FLESH = .0095
const thumbRoot = new T.Vector3(-.0148, -.0384, -.0478), thumbEnd = new T.Vector3(-.022, -.042, -.018)
export const thumbRest = thumbRoot.clone().add(thumbEnd)
export const fingers = (g: number, k: number, t: T.Vector3 = thumbRest): Fingers => ({ g, k, t: t.clone() })

// The bend of knuckle and middle joint that lays the fingers round a bar of this radius, held across the palm.
export function round(radius: number, down = .072) {
  const cx = -(.022 + radius), cy = -down, want = radius + FLESH
  const off = (ax: number, ay: number, bx: number, by: number) => {
    const u = T.MathUtils.clamp(((cx - ax) * (bx - ax) + (cy - ay) * (by - ay)) / ((bx - ax) ** 2 + (by - ay) ** 2), 0, 1)
    return Math.hypot(ax + (bx - ax) * u - cx, ay + (by - ay) * u - cy)
  }
  let best = Infinity, g = 0, k = 0
  for (let a = -.2; a <= 1.25; a += .03) for (let b = 0; b <= 1.6; b += .03) {
    const jx = -NEAR * Math.sin(a), jy = -KNUCKLE - NEAR * Math.cos(a)
    const tx = jx - FAR * Math.sin(a + b), ty = jy - FAR * Math.cos(a + b)
    const near = off(0, -KNUCKLE, jx, jy), far = off(jx, jy, tx, ty)
    const score = 8 * (Math.max(0, want - near) + Math.max(0, want - far)) + Math.abs(far - want) + Math.abs(Math.hypot(tx - cx, ty - cy) - want) + .4 * Math.abs(near - want)
    if (score < best) { best = score; g = a; k = b }
  }
  return { g, k }
}

export function fingering(actor: Person) {
  const turn = new T.Quaternion(), from = thumbEnd.clone().normalize(), to = new T.Vector3(), side3 = new T.Vector3(), none = new T.Quaternion()
  return (side: Side, pose: Fingers) => {
    const { bones, curl } = actor
    bones[`grip${side}`].quaternion.setFromAxisAngle(curl[side], pose.g)
    bones[`tips${side}`].quaternion.setFromAxisAngle(curl[side], pose.k)
    to.copy(pose.t).sub(thumbRoot).normalize()
    side3.copy(from)
    if (side === 'L') { to.x = -to.x; side3.x = -side3.x }
    turn.setFromUnitVectors(side3, to)
    const angle = turn.angleTo(none)
    if (angle > 1.15) turn.slerp(none, 1 - 1.15 / angle)
    bones[`thumb${side}`]?.quaternion.copy(turn)
  }
}

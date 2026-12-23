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
  const f = new T.Vector3(), n = new T.Vector3(), across = new T.Vector3()
  // The world rotation of a hand whose fingers point along `fingers` with the palm facing `face`.
  function facing(side: Side, fingers: T.Vector3, face: T.Vector3, out = new T.Quaternion()) {
    f.copy(fingers).normalize()
    n.copy(face).addScaledVector(f, -face.dot(f)).normalize()
    return out.setFromRotationMatrix(basis.makeBasis(across.crossVectors(f, n), f, n)).multiply(local[side].inverse)
  }
  return {
    facing,
    centre: (side: Side) => local[side].centre,
    // Bring the palm to `at` turned to `rotation` (world). weight 0 leaves the hand in line with the forearm.
    place(side: Side, at: T.Vector3, rotation: T.Quaternion, weight: number, elbow: T.Vector3) {
      const { bones } = actor, hand = bones[`hand${side}`]
      wrist.copy(local[side].centre).applyQuaternion(rotation).negate().add(at)
      solve(bones[`arm${side}`], bones[`elbow${side}`], hand, wrist, elbow, 1)
      bones[`elbow${side}`].getWorldQuaternion(parent)
      turned.copy(parent).invert().multiply(rotation)
      hand.quaternion.identity().slerp(turned, weight)
      hand.updateWorldMatrix(true, true)
    },
  }
}

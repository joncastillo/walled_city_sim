import * as T from 'three'

export type Side = 'L' | 'R'
// Index, middle, ring and little finger are 1 to 4. Each has a knuckle (grip), a middle joint (tips) and a last
// joint (ends). The thumb has thumb0 at the wrist, then thumb1 and thumb2.
export type FingerNumber = 1 | 2 | 3 | 4
type FingerJoint = `${'grip' | 'tips' | 'ends'}${FingerNumber}` | `thumb${0 | 1 | 2}`
type Limb = 'arm' | 'elbow' | 'hand' | 'grip' | 'tips' | 'ends' | 'thumb' | 'hip' | 'knee' | 'ankle' | FingerJoint
export type Joint = 'hips' | 'torso' | 'neck' | 'head' | 'chin' | `${Limb}${Side}`
export type Bones = Record<Joint, T.Bone>

const both = new T.Quaternion()
// A finger joint. grip, tips and thumb once carried the skin of all the fingers as one piece; they carry none now
// and every finger turns with them, so poses made for the one-piece hand look as they did. A joint's own
// quaternion is laid on top, which is how one finger is posed apart from the others.
export class FingerBone extends T.Bone {
  drive: T.Bone | null = null
  updateMatrix() {
    if (this.drive) this.matrix.compose(this.position, both.copy(this.drive.quaternion).multiply(this.quaternion), this.scale)
    else this.matrix.compose(this.position, this.quaternion, this.scale)
    this.matrixWorldNeedsUpdate = true
  }
}
// The one-piece joint a finger joint follows, and whose rest turn it shares so the hand hangs as it always has.
const like = (part: string) => /^(grip|tips|ends)\d$/.test(part) ? part.slice(0, -1) as Limb : /^thumb\d$/.test(part) ? 'thumb' as Limb : null

const down = new T.Vector3(0, -1, 0)
const next: Partial<Record<string, Limb>> = {
  arm: 'elbow', elbow: 'hand', hand: 'grip', grip: 'tips', tips: 'ends', hip: 'knee', knee: 'ankle',
}

// Rebuild the exported rig so every limb hangs straight down at zero rotation.
// Positive X bends hips and elbows forward. Knees bend with negative X.
export function straighten(source: T.Object3D, name: string) {
  const rest = new Map<Joint, T.Vector3>(), parents = new Map<Joint, Joint>()
  source.updateMatrixWorld(true)
  source.traverse(bone => {
    if (!(bone instanceof T.Bone)) return
    const joint = bone.name.slice(name.length + 1) as Joint
    rest.set(joint, source.worldToLocal(bone.getWorldPosition(new T.Vector3())))
    if (bone.parent instanceof T.Bone) parents.set(joint, bone.parent.name.slice(name.length + 1) as Joint)
  })
  const line = (from: Joint, to: Joint) => rest.get(to)!.clone().sub(rest.get(from)!).normalize()
  const turns = new Map<Joint, T.Quaternion>(), bones = {} as Bones
  const curl = { L: new T.Vector3(1, 0, 0), R: new T.Vector3(1, 0, 0) }
  function turnOf(joint: Joint): T.Quaternion {
    const known = turns.get(joint)
    if (known) return known
    const side = joint.slice(-1) as Side, part = joint.slice(0, -1) as Limb
    const child = next[part] && (next[part] + side) as Joint
    let turn = new T.Quaternion()
    const whole = like(part)
    if (whole && rest.has((whole + side) as Joint)) turn = turnOf((whole + side) as Joint)
    else if (part === 'arm' || part === 'elbow') {
      // Align the elbow hinge with X so both forearms bend forward.
      const hinge = line(('arm' + side) as Joint, ('elbow' + side) as Joint)
        .cross(line(('elbow' + side) as Joint, ('hand' + side) as Joint)).normalize()
      const along = line(joint, child!).negate()
      turn.setFromRotationMatrix(new T.Matrix4().makeBasis(hinge, along, hinge.clone().cross(along))).invert()
    } else if (child && rest.has(child)) {
      const above = part === 'hip' || part === 'knee' ? turn : turnOf(parents.get(joint)!)
      turn = new T.Quaternion().setFromUnitVectors(line(joint, child).applyQuaternion(above), down).multiply(above)
    } else if (part === 'ends' || part === 'thumb') turn = turnOf(parents.get(joint)!).clone()
    turns.set(joint, turn)
    return turn
  }
  for (const [joint, at] of rest) {
    const bone = bones[joint] = like(joint.slice(0, -1)) ? new FingerBone() : new T.Bone()
    bone.name = joint
    const parent = parents.get(joint)
    if (parent) bone.position.copy(at).sub(rest.get(parent)!).applyQuaternion(turnOf(parent))
    else bone.position.copy(at)
  }
  for (const [joint, parent] of parents) bones[parent].add(bones[joint])
  for (const [joint, bone] of Object.entries(bones) as [Joint, T.Bone][]) {
    // The last joints had no skin on the one-piece hand, and the thumb's first and last joints did not turn.
    const part = joint.slice(0, -1), whole = like(part)
    if (bone instanceof FingerBone && whole && whole !== 'ends' && part !== 'thumb0' && part !== 'thumb2')
      bone.drive = bones[(whole + joint.slice(-1)) as Joint] ?? null
  }
  for (const side of ['L', 'R'] as const) {
    // Fingers fold about the line towards the thumb.
    const hand = turnOf(('hand' + side) as Joint)
    const thumb = line(('hand' + side) as Joint, ('thumb' + side) as Joint).applyQuaternion(hand).setY(0).normalize()
    const fold = line(('grip' + side) as Joint, ('tips' + side) as Joint)
      .cross(line(('tips' + side) as Joint, ('ends' + side) as Joint)).applyQuaternion(hand)
    curl[side].copy(thumb).multiplyScalar(fold.dot(thumb) < 0 ? -1 : 1)
  }
  const inverse = (joint: Joint) => new T.Matrix4().makeRotationFromQuaternion(turnOf(joint))
    .multiply(new T.Matrix4().makeTranslation(rest.get(joint)!.clone().negate()))
  return { bones, rest, curl, inverse }
}

const aim = new T.Vector3(), hand = new T.Vector3(), elbow = new T.Vector3(), pole = new T.Vector3(), axis = new T.Vector3()
const twist = new T.Quaternion()

// Place a palm at a point in the torso's parent space by bending the shoulder and elbow.
export function reach(bones: Bones, side: Side, target: T.Vector3, out?: T.Vector3) {
  const arm = bones[`arm${side}`], fore = bones[`elbow${side}`]
  const a = fore.position.length(), b = bones[`hand${side}`].position.length() + .07
  arm.parent!.worldToLocal(aim.copy(target)).sub(arm.position)
  const far = T.MathUtils.clamp(aim.length(), Math.abs(a - b) + .03, (a + b) * .995)
  const bend = Math.PI - Math.acos(T.MathUtils.clamp((a * a + b * b - far * far) / (2 * a * b), -1, 1))
  aim.normalize()
  hand.set(0, -a - b * Math.cos(bend), -b * Math.sin(bend)).normalize()
  arm.quaternion.setFromUnitVectors(hand, aim)
  // Let the elbow hang low and slightly outside, unless the pose says where it goes.
  elbow.copy(down).applyQuaternion(arm.quaternion).projectOnPlane(aim).normalize()
  if (out) pole.copy(out)
  else pole.set(side === 'L' ? -.45 : .45, -1, .25)
  pole.projectOnPlane(aim).normalize()
  const angle = Math.atan2(axis.crossVectors(elbow, pole).dot(aim), elbow.dot(pole))
  arm.quaternion.premultiply(twist.setFromAxisAngle(aim, angle))
  fore.rotation.set(bend, 0, 0)
}

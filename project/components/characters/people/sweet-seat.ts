import * as T from 'three'
import type { Person } from '.'

const { smoothstep } = T.MathUtils

// The back of the shorts stays under the hips when the legs fold. The
// standing weights pulled it forwards with the thighs, leaving a gap.
function seatPanel(trousers: T.SkinnedMesh, height: number) {
  const { position, skinWeight, skinIndex } = trousers.geometry.attributes
  const pelvis = trousers.skeleton.bones.findIndex(bone => bone.name === 'hips')
  for (let i = 0; i < position.count; i++) {
    const x = position.getX(i), y = position.getY(i), z = position.getZ(i)
    const behind = smoothstep(z, -.01, .053)
    const fold = smoothstep(y, .552, .613) * (1 - smoothstep(y, .65, .72))
    const weight = fold * behind * (1 - smoothstep(Math.abs(x), .065, .129))
    if (!weight) continue
    const slot = [0, 1, 2, 3].find(j => skinIndex.getComponent(i, j) === pelvis) ?? 3
    for (let j = 0; j < 4; j++) skinWeight.setComponent(i, j, skinWeight.getComponent(i, j) * (1 - weight))
    skinIndex.setComponent(i, slot, pelvis)
    skinWeight.setComponent(i, slot, weight + skinWeight.getComponent(i, slot))
    const hem = y - .018 * (1 - smoothstep(y, .622, .703))
    position.setY(i, y + weight * (Math.max(height, hem) - y))
  }
  trousers.geometry.computeVertexNormals()
}

// A tucked left leg with the outside of the shoe against the glass. Use
// the plane of the fold so the knee bends about its own hinge.
export function sitOnFreezer(child: Person, lid: number) {
  const { model, bones } = child
  const { hips, hipL, kneeL, ankleL, hipR, kneeR, ankleR } = bones
  model.scale.setScalar(.76)
  bones.head.scale.set(1.076, 1.04, 1.06)
  model.position.y = lid + .055 - model.scale.y * hips.position.y
  const bottom = model.getObjectByName('meiBottom') as T.SkinnedMesh
  seatPanel(bottom, (lid + .0003 - model.position.y) / model.scale.y)
  const thigh = new T.Vector3(-.85, -.124, -.49).normalize()
  const calf = new T.Vector3(1, .025, .04).normalize()
  const hinge = new T.Vector3().crossVectors(calf, thigh).normalize()
  const up = thigh.clone().negate()
  hipL.quaternion.setFromRotationMatrix(new T.Matrix4().makeBasis(hinge, up, new T.Vector3().crossVectors(hinge, up)))
  kneeL.rotation.x = -thigh.angleTo(calf)
  ankleL.rotation.set(.04, -.483, 0)
  // Raise the other knee, leaving the sole of the shoe level on the lid.
  hipR.rotation.set(2.592, -.23, 0, 'YXZ')
  kneeR.rotation.x = .462 - 2.592
  ankleR.rotation.x = -.462
}

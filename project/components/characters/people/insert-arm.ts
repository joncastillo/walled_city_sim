import * as T from 'three'
import { person, type HandShape, type Person, type PersonName } from './index'
import type { Side } from './skeleton'

// The grip joint sits at the knuckles. Its bend axis gives the inside of the palm.
function palmFrame(actor: Person, side: Side) {
  const { bones } = actor
  const grip = bones[`grip${side}`]
  const rest = grip.quaternion.clone()
  actor.close(side, 1)
  const axis = new T.Vector3(grip.quaternion.x, grip.quaternion.y, grip.quaternion.z).normalize()
  grip.quaternion.copy(rest)
  const forward = new T.Vector3(0,-1,0)
  const normal = axis.clone().cross(forward).normalize()
  return { grip, normal, inverse: new T.Quaternion().setFromRotationMatrix(
    new T.Matrix4().makeBasis(axis, forward, normal)).invert() }
}

export function carryPoint(actor: Person, side: Side, radius: number) {
  const { grip, normal } = palmFrame(actor, side)
  const point = new T.Object3D()
  point.position.copy(normal).multiplyScalar(radius + .009).add(grip.position)
  grip.parent!.add(point)
  return point
}

export type ContactPart = 'pinch' | 'knuckle' | 'pad'

// Isolate the actor's own skinned arm for tabletop shots, where the camera
// would otherwise be inside the actor's head. Share the original vertex buffers.
export function insertArm(scene: T.Scene, name: PersonName, side: Side) {
  const actor = person(name)
  const { model, bones } = actor
  const arm = bones[`arm${side}`]
  const joints = new Set<T.Object3D>()
  arm.traverse(bone => joints.add(bone))
  model.traverse(mesh => {
    if (!(mesh instanceof T.Mesh)) return
    mesh.visible = false
    if (!(mesh instanceof T.SkinnedMesh)) return
    const source = mesh.geometry
    const { skinIndex, skinWeight } = source.attributes
    const included = mesh.skeleton.bones.map(bone => joints.has(bone))
    if (!included.some(Boolean)) return
    const indices: number[] = []
    const index = source.index!
    for (let i=0; i<index.count; i+=3) {
      const v = index.getX(i)
      let weight = 0
      for (let k=0; k<4; k++) {
        if (included[skinIndex.getComponent(v,k)]) weight += skinWeight.getComponent(v,k)
      }
      if (weight > .65) indices.push(v, index.getX(i+1), index.getX(i+2))
    }
    if (!indices.length) return
    const geometry = new T.BufferGeometry()
    geometry.attributes = source.attributes
    geometry.setIndex(indices)
    mesh.geometry = geometry
    mesh.visible = true
  })
  model.visible = false
  scene.add(model)
  const { grip, inverse, normal } = palmFrame(actor, side)
  const wrist = bones[`hand${side}`]
  const pivot = wrist.getWorldPosition(new T.Vector3())
  const turn = new T.Quaternion()
  const rotation = new T.Matrix4()
  const along = new T.Vector3(), inward = new T.Vector3(), across = new T.Vector3()
  const part = new T.Vector3(), other = new T.Vector3()
  return {
    hide() { model.visible = false },
    // contact puts a part of the posed hand on a world point, by the given weight: between the tips of the thumb
    // and first finger, the middle knuckles, or the pad of the middle finger.
    place(knuckles: T.Vector3, direction: T.Vector3, palm: T.Vector3, shape: HandShape,
      contact?: { at: T.Vector3, weight: number, part: ContactPart }) {
      model.visible = true
      along.copy(direction).normalize()
      across.crossVectors(along,palm).normalize()
      inward.crossVectors(across,along)
      model.quaternion.setFromRotationMatrix(rotation.makeBasis(across,along,inward)).multiply(inverse)
      // Let the forearm lead the turn, keeping a small bend at the wrist.
      const yaw = contact?.part === 'pinch' ? shape.pinchYaw ?? 0 : 0
      wrist.quaternion.setFromAxisAngle(normal, -.24 * yaw)
      model.quaternion.premultiply(turn.setFromAxisAngle(inward, 1.24 * yaw))
      model.position.copy(grip.position).applyQuaternion(wrist.quaternion).add(pivot)
        .applyQuaternion(model.quaternion).negate().add(knuckles)
      actor.shape(side, shape)
      if (!contact || contact.weight <= 0) return
      model.updateMatrixWorld(true)
      if (contact.part === 'pinch') {
        actor.tip(side, 'thumb', part).add(actor.tip(side, 'index', other)).multiplyScalar(.5)
        // Mei's visible thumb pad falls short of the rig tip on the wide dial.
        if (name === 'mei' && side === 'R' && yaw) {
          const dial = yaw / .8
          // Lift over the rim before sliding across the face of the set.
          const clearance = .0032 + .15 * (1 - contact.weight)
          part.addScaledVector(across, .003 * dial).addScaledVector(along, clearance * dial)
        }
      } else if (contact.part === 'pad') actor.tip(side, 'middle', part)
      else actor.bones[`tips2${side}`].getWorldPosition(part)
      model.position.addScaledVector(other.copy(contact.at).sub(part), contact.weight)
    },
  }
}

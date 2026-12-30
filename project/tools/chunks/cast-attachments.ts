import * as T from 'three'

// The Unreal importer separates static meshes from the animated skeleton. A rigid accessory
// under a bone must follow that joint, even when several actors use bones with the same name.
export function bindAccessories(actor: T.Object3D) {
  const owners = new Map<T.Bone, { skin: T.SkinnedMesh, index: number }>()
  const parts: T.Mesh[] = []
  actor.updateWorldMatrix(true, true)
  actor.traverseVisible(node => {
    if (node instanceof T.SkinnedMesh) {
      node.skeleton.bones.forEach((bone, index) => {
        if (!owners.has(bone)) owners.set(bone, { skin: node, index })
      })
    } else if (node instanceof T.Mesh && node.geometry.hasAttribute('position')) parts.push(node)
  })

  for (const part of parts) {
    let joint = part.parent
    while (joint && !(joint instanceof T.Bone)) joint = joint.parent
    if (!joint) continue
    const owner = owners.get(joint)
    if (!owner || !part.parent) continue
    const { skin, index } = owner
    if (!skin.parent) continue

    // Express each vertex in the joint's rest pose, then let the exported animation move it.
    const toRest = skin.bindMatrix.clone().invert()
      .multiply(skin.skeleton.boneInverses[index].clone().invert())
      .multiply(joint.matrixWorld.clone().invert())
      .multiply(part.matrixWorld)
    const shape = part.geometry.clone().applyMatrix4(toRest)
    const count = shape.getAttribute('position').count
    const indices = new Uint16Array(count * 4), weights = new Float32Array(count * 4)
    for (let i = 0; i < count; i++) {
      indices[i * 4] = index
      weights[i * 4] = 1
    }
    shape.setAttribute('skinIndex', new T.BufferAttribute(indices, 4))
    shape.setAttribute('skinWeight', new T.BufferAttribute(weights, 4))
    const bound = new T.SkinnedMesh(shape, part.material)
    bound.name = part.name
    bound.bind(skin.skeleton, skin.bindMatrix)
    skin.parent.add(bound)
    if (part.children.length) {
      const pivot = new T.Group().copy(part, false)
      part.parent.add(pivot)
      pivot.add(...part.children.slice())
    }
    part.removeFromParent()
  }
}

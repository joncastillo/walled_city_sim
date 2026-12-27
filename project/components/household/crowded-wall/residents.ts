import { describe } from '../../../../engine/entities'
import * as T from 'three'
import { person, type Clothes, type PersonName } from '../../characters/people'
import { block, group, place, tube, type Parts } from '.'

// Neighbours at home, as the section drawings place them: one at the folding table, one standing at the stove. The
// pose is baked into plain meshes, so they cost a few draws and are culled like furniture. Feet at the origin, facing
// +Z. Call loadPeople first.
function freeze(model: T.Object3D) {
  model.updateMatrixWorld(true)
  const still = new T.Group(), v = new T.Vector3()
  model.traverse(o => {
    if (!(o instanceof T.Mesh)) return
    const shape = o.geometry.clone(), at = o.geometry.attributes.position, out = shape.attributes.position
    for (let i = 0; i < at.count; i++) {
      v.fromBufferAttribute(at, i)
      if (o instanceof T.SkinnedMesh) { o.skeleton.update(); o.applyBoneTransform(i, v) }
      v.applyMatrix4(o.matrixWorld)
      out.setXYZ(i, v.x, v.y, v.z)
    }
    for (const name of ['skinIndex', 'skinWeight']) shape.deleteAttribute(name)
    shape.morphAttributes = {}
    shape.computeVertexNormals()
    shape.computeBoundingSphere()
    still.add(new T.Mesh(shape, o.material))
  })
  return still
}

export function resident(name: PersonName, clothes: Clothes, seated: boolean) {
  const self = person(name, clothes), { model, bones } = self
  model.rotation.y = Math.PI
  if (seated) bones.hips.position.set(0, .54, .02)
  for (const side of ['L', 'R'] as const) {
    bones[`hip${side}`].rotation.set(seated ? 1.46 : .05, 0, 0)
    bones[`knee${side}`].rotation.x = seated ? -1.44 : -.08
  }
  bones.torso.rotation.x = seated ? -.16 : -.08
  bones.head.rotation.x = -.14
  model.updateMatrixWorld(true)
  for (const side of ['L', 'R'] as const) {
    const s = side === 'L' ? 1 : -1
    self.reach(side, new T.Vector3(s * .12, seated ? .76 : 1.02, seated ? .36 : .28))
    self.close(side, .4)
  }
  self.update(0, .5)
  const g = freeze(model)
  if (seated) {
    const parts: Parts = new Map()
    place(parts, '#7a4a2a', tube(.15, .045, 12), [0, .42, -.02])
    for (const x of [-.09, .09]) for (const z of [-.11, .07]) place(parts, '#4a3424', block(.03, .42, .03), [x, .21, z])
    g.add(group(parts))
  }
  describe(g, 'person', name)
  return g
}

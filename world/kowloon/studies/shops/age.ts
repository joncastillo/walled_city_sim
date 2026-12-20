import * as T from 'three'
import { weather } from '../../../../materials/weathering'

// Years of use worked into a study's own surfaces. Faces and clothes are left as they are.
export function age(g: T.Object3D, grime: number, wet = .3) {
  const meshes: T.Mesh[] = []
  g.traverse(o => { if (o instanceof T.Mesh && !(o instanceof T.SkinnedMesh)) meshes.push(o) })
  for (const mesh of meshes) {
    const m = mesh.material as T.MeshStandardMaterial
    // Glass, glints and painted decals keep their own look.
    if (!Array.isArray(m) && !m.transparent && !mesh.children.length) weather(mesh, { grime, wet })
  }
}

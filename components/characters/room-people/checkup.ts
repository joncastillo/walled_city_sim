import * as T from 'three'
import { figure } from '.'

// The child sits on the examining table, legs hanging, while the doctor listens to the chest.
const rubber = new T.MeshStandardMaterial({ color: '#1d1d1f', roughness: .55 })
const chrome = new T.MeshStandardMaterial({ color: '#c6c9c4', metalness: .55, roughness: .3 })

function doctor() {
  const g = figure({ who: 'clerk', top: '#e4e2da', lean: .3, nod: .32, hands: [[-.17, 1.17, .6], [.02, 1.07, .485]], closed: .3 })
  const at = (bone: T.Object3D, x = 0, y = 0, z = 0) => g.worldToLocal(bone.getWorldPosition(new T.Vector3())).add(new T.Vector3(x, y, z))
  // A stethoscope: two ear tubes round the neck, joined on the breast, and one tube down to the piece in her hand.
  const hand = at(g.bones.gripR, 0, 0, .015)
  const join = at(g.bones.neck, 0, -.17, .13)
  const tube = (points: T.Vector3[], radius: number, material = rubber) =>
    g.add(new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3(points), 32, radius, 8), material))
  for (const side of [-1, 1]) tube([at(g.bones.neck, side * .07, .02, -.02), at(g.bones.neck, side * .075, -.04, .07), join], .006)
  tube([join, join.clone().lerp(hand, .5).add(new T.Vector3(0, -.14, .02)), hand], .007)
  const piece = new T.Mesh(new T.CylinderGeometry(.024, .02, .016, 20), chrome)
  piece.position.copy(hand).z += .012
  piece.rotation.x = Math.PI / 2
  g.add(piece)
  return g
}

export const checkup: Record<string, () => T.Object3D> = {
  doctor,
  childpatient: () => figure({
    who: 'boy', top: '#c8b28a', bottom: '#3f5c78', y: .27,
    // Hands resting on the thighs.
    hands: [[-.09, .9, .17], [.09, .9, .17]], closed: .25,
    face: { worry: .25 },
    pose: b => {
      // A six-year-old's head is a larger share of the height than a grown model scaled down.
      b.head.scale.setScalar(1.11)
      b.hipL.rotation.x = 1.5; b.hipR.rotation.x = 1.44
      b.kneeL.rotation.x = -1.5; b.kneeR.rotation.x = -1.3
      // Looking up at the doctor.
      b.head.rotation.set(.18, 0, .08)
    },
  }),
}

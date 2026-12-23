import * as T from 'three'
import { figure } from '.'
import { b1Part } from '../../architecture/b1-parts'

// A doctor trained over the border, with no licence here. He holds ovum (placenta) forceps up, away from her.
function doctor() {
  const g = figure({ who: 'surgeon', top: '#ffffff', bottom: '#4a4c52', lean: .06, nod: .12, hands: [[-.2, 1.3, .34], [.14, 1.0, .22]], closed: .25 })
  if (b1Part(g, 'ovum-forceps')) {
    const tool = g.children[g.children.length - 1]
    const grip = g.worldToLocal(g.bones.gripR.getWorldPosition(new T.Vector3()))
    // Held by the shanks, upright and out from the coat so they read from the door.
    const along = new T.Vector3(-.18, .97, .14).normalize()
    tool.scale.setScalar(1.2)
    tool.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), along)
    tool.position.copy(grip).addScaledVector(along, -.04).add(new T.Vector3(0, -.015, .015))
  }
  return g
}

function nurse() {
  const g = figure({ who: 'nurse', top: '#f4f4ee', bottom: '#f4f4ee', lean: .12, nod: .3, hands: [[-.04, .98, .22], [.04, .98, .22]] })
  if (b1Part(g.bones.head, 'nurse-cap')) g.bones.head.children[g.bones.head.children.length - 1].position.y = .152
  return g
}

const white = '#e4e2da'

export const operating: Record<string, () => T.Object3D> = {
  surgeon: doctor, nurse,
  patient: () => figure({
    who: 'patient', top: '#b4ccc4', bottom: '#b4ccc4', y: .94, lie: true, nod: .1, closed: .9,
    // One hand holds the sheet at her chest, the other grips the edge of the table.
    hands: [[-.05, 1.1, -1.12], [.32, .85, -1.29]],
    face: { worry: .9, knit: .35, frown: .55, brows: .4, aa: .12 },
    pose: b => {
      for (const side of ['L', 'R'] as const) {
        b[`hip${side}`].rotation.set(.98, 0, side === 'L' ? -.1 : .1)
        b[`knee${side}`].rotation.x = -1.02
      }
      b.neck.rotation.set(-.2, .28, 0)
      b.head.rotation.y = .62
    },
  }),
}

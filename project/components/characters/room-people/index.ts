// People at their work in the rooms of Mei's building. Each goes on moving (live.ts) on a long loop.
// Call loadPeople and loadCrowd first. Each faces +Z from its own origin: the seat for a sitter, the feet otherwise.
import { describe, onlyBody } from '../../../../engine/entities'
import * as T from 'three'
import { person, type PersonName } from '../people'
import type { Bones } from '../people/skeleton'
import { operating } from './operating'
import { checkup } from './checkup'
import { brushmakers } from './brushes'
import { altar } from './altar'
import { kitchen } from './kitchen'
import { residents } from './residents'
import { seated } from './seated'
import { brushTester } from './tester'

type At = [number, number, number]
type Pose = {
  who: PersonName, top: string, bottom?: string, portrait?: string, shoes?: string
  // Lifts the whole figure.
  y?: number, lie?: boolean, nod?: number
  // Where the left and right hands go. The left hand is on the -X side.
  hands?: [At, At]
  // Last changes to the pose, made before the hands reach.
  pose?: (bones: Bones) => void
  // A held expression, as weights of the face's shapes.
  face?: Record<string, number>
  // How far the hands close: zero is open.
  closed?: number
}

// A person posed once, for a caller that moves only small things on them.
export function figure(p: Pose) {
  const g = new T.Group()
  const self = person(p.who, { top: p.top, bottom: p.bottom ?? '#33332f', face: p.portrait, shoes: p.shoes })
  const { model, bones, reach, close, shape, tip, wrap, fingerTo, jointsIn, update } = self
  model.position.y = p.y ?? 0
  // The cast faces -Z as loaded.
  model.rotation.y = Math.PI
  g.add(model)
  if (p.lie) model.rotation.x = -Math.PI / 2
  bones.head.rotation.x = -(p.nod ?? 0)
  p.pose?.(bones)
  g.updateMatrixWorld(true)
  p.hands?.forEach((at, i) => {
    const side = i ? 'L' : 'R'
    reach(side, g.localToWorld(new T.Vector3(...at)))
    close(side, p.closed ?? .45)
  })
  update(0, .5)
  if (p.face) model.traverse(o => {
    const { morphTargetDictionary: keys, morphTargetInfluences: weights } = o as T.Mesh
    for (const key in p.face) if (keys && key in keys) weights![keys[key]] = p.face[key]
  })
  // The bake leaves people alone: their meshes are skinned and shared with the rest of the cast.
  onlyBody(model)
  describe(g, 'person', p.who)
  g.updateMatrixWorld(true)
  model.traverse(o => {
    if (!(o instanceof T.SkinnedMesh)) return
    o.skeleton.update()
    o.computeBoundingSphere()
    o.frustumCulled = true
  })
  // bones: for the props a caller fits to the pose.
  return Object.assign(g, { self, bones, model, reach, close, shape, tip, wrap, fingerTo, jointsIn, update })
}

export const roomPeople: Record<string, () => T.Object3D> = {
  ...brushmakers,
  // The one on their feet, trying out a new broom (tester.ts).
  brushtester: brushTester,
  // The 7 / F operating room (operating.ts) and clinic (checkup.ts).
  ...operating, ...checkup,
  // The altar room (altar.ts).
  ...altar,
  // The seamstress and the one waiting at the clinic (seated.ts).
  ...seated,
  // The dumpling works (kitchen.ts).
  ...kitchen,
  // The neighbours at home in Mei's building (residents.ts).
  ...residents,
}

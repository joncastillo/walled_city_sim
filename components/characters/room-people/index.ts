// People standing or sitting at their work in the rooms of Mei's building, posed once and left still.
// Call loadPeople and loadCrowd first. Each faces +Z from its own origin: the seat for a sitter, the feet otherwise.
import { describe } from '../../../engine/entities'
import * as T from 'three'
import { person, type PersonName } from '../people'
import type { Bones } from '../people/skeleton'
import { operating } from './operating'
import { checkup } from './checkup'

type At = [number, number, number]
type Pose = {
  who: PersonName, top: string, bottom?: string
  // Lifts the whole figure: a sitter's seat is at .46.
  y?: number, sit?: boolean, kneel?: boolean, lie?: boolean, lean?: number, nod?: number, turn?: number
  // Where the left and right hands go. The left hand is on the -X side.
  hands?: [At, At], scale?: number
  // Something small worked in the +X hand.
  held?: 'brush' | 'dumpling' | 'tool'
  // A long handle held in the right hand, ending in a brush head at this point.
  pole?: At
  // Last changes to the pose, made before the hands reach.
  pose?: (bones: Bones) => void
  // A held expression, as weights of the face's shapes.
  face?: Record<string, number>
  // How far the hands close: zero is open.
  closed?: number
}

const wood = new T.MeshStandardMaterial({ color: '#7a4a2a', roughness: .8 })
const dough = new T.MeshStandardMaterial({ color: '#e6dcc0', roughness: .9 })
const fibre = new T.MeshStandardMaterial({ color: '#c9a35c', roughness: .95 })
const steel = new T.MeshStandardMaterial({ color: '#c9ccc6', metalness: .6, roughness: .3 })

// A wooden back with tufts of pale fibre standing out of it.
function brushHead() {
  const g = new T.Group()
  g.add(new T.Mesh(new T.BoxGeometry(.17, .035, .065), wood))
  for (let i = 0; i < 14; i++) {
    const tuft = new T.Mesh(new T.CylinderGeometry(.014, .006, .075, 5), fibre)
    tuft.position.set(-.07 + (i % 7) * .023, .05, i < 7 ? -.016 : .016)
    tuft.rotation.set((i < 7 ? -.2 : .2), 0, (i % 7 - 3) * -.08)
    g.add(tuft)
  }
  return g
}

export function figure(p: Pose) {
  const g = new T.Group()
  const { model, bones, reach, close, update } = person(p.who, { top: p.top, bottom: p.bottom ?? '#33332f' })
  model.position.y = (p.y ?? 0) - (p.sit ? .4 : 0) - (p.kneel ? .38 : 0)
  model.scale.setScalar(p.scale ?? 1)
  // The cast faces -Z as loaded.
  model.rotation.y = Math.PI + (p.turn ?? 0)
  g.add(model)
  if (p.sit) {
    bones.hipL.rotation.x = 1.5; bones.hipR.rotation.x = 1.45
    bones.kneeL.rotation.x = -1.45; bones.kneeR.rotation.x = -1.4
  }
  // Back on their heels, shins along the floor behind.
  if (p.kneel) { bones.hipL.rotation.x = .25; bones.hipR.rotation.x = .25; bones.kneeL.rotation.x = -1.95; bones.kneeR.rotation.x = -1.95 }
  if (p.lie) model.rotation.x = -Math.PI / 2
  bones.torso.rotation.x = -(p.lean ?? 0)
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
  g.updateMatrixWorld(true)
  if (p.held && p.hands) {
    const [x, y, z] = p.hands[1]
    if (p.held === 'brush') {
      const thing = brushHead()
      thing.position.set(x - .04, y + .04, z + .05)
      g.add(thing)
    } else {
      const thing = p.held === 'tool' ? new T.Mesh(new T.CylinderGeometry(.008, .008, .16, 6), steel) : new T.Mesh(new T.SphereGeometry(.032, 10, 8), dough)
      thing.position.set(x - .04, y + .04, z + .05)
      if (p.held === 'tool') thing.rotation.x = 1.1
      g.add(thing)
    }
  }
  // bones: for the props a caller fits to the finished pose.
  return Object.assign(finish(g, model, p), { bones, model, reach, close, update })
}

function finish(g: T.Group, model: T.Group, p: Pose) {
  if (p.pole && p.hands) {
    const from = new T.Vector3(...p.hands[1]), to = new T.Vector3(...p.pole), run = to.clone().sub(from)
    const handle = new T.Mesh(new T.CylinderGeometry(.012, .012, run.length(), 6), wood)
    handle.position.copy(from).addScaledVector(run, .5)
    handle.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), run.normalize())
    const head = brushHead()
    head.position.copy(to)
    head.scale.setScalar(1.5)
    g.add(handle, head)
  }
  // The bake leaves people alone: their meshes are skinned and shared with the rest of the cast.
  delete model.userData.entity
  delete model.userData.live
  describe(g, 'person', p.who)
  // The pose never changes, so a bound taken once lets the camera skip whoever is out of sight.
  model.traverse(o => {
    if (!(o instanceof T.SkinnedMesh)) return
    o.skeleton.update()
    o.computeBoundingSphere()
    o.frustumCulled = true
  })
  return g
}

// A sitter with both hands on work just past a table edge.
const worker = (who: PersonName, top: string, more: Partial<Pose> = {}) => () =>
  figure({ who, top, sit: true, lean: .18, nod: .2, hands: [[-.13, .84, .36], [.13, .84, .36]], ...more })

export const roomPeople: Record<string, () => T.Object3D> = {
  brushmaker1: worker('clerk', '#b8774c', { held: 'brush' }),
  brushmaker2: worker('elder', '#c49a6a', { held: 'brush', hands: [[-.1, .9, .34], [.14, .98, .32]] }),
  brushmaker3: worker('porter', '#a86a48', { held: 'brush', nod: .3 }),
  brushmaker4: worker('clerk', '#c8a070', { held: 'brush', hands: [[-.14, 1.0, .32], [.1, .86, .36]] }),
  brushmaker5: worker('porter', '#b08058', { held: 'brush' }),
  // The one on their feet, holding a new broom head up to look along it.
  brushtester: () => figure({ who: 'porter', top: '#c4885a', nod: -.15, hands: [[-.02, 1.2, .3], [.3, 1.45, .22]], pole: [1.05, 1.68, .3] }),
  // The 7 / F operating room (operating.ts) and clinic (checkup.ts).
  ...operating, ...checkup,
  waiting: () => figure({ who: 'elder', top: '#b98a5a', sit: true, lean: .08, hands: [[-.1, .66, .3], [.1, .66, .3]] }),
  // Worshippers sit with palms together.
  worshipper1: () => figure({ who: 'elder', top: '#b8774c', kneel: true, scale: .88, lean: .06, nod: .15, hands: [[-.02, .8, .24], [.02, .8, .24]] }),
  worshipper2: () => figure({ who: 'clerk', top: '#8a6a52', kneel: true, scale: .88, lean: .16, nod: .28, hands: [[-.02, .76, .26], [.02, .76, .26]] }),
  worshipper3: () => figure({ who: 'porter', top: '#c49a6a', kneel: true, scale: .88, nod: .1, hands: [[-.02, .72, .24], [.02, .72, .24]] }),
  attendant: () => figure({ who: 'porter', top: '#a86a48', nod: .1, hands: [[-.03, 1.18, .26], [.03, 1.18, .26]] }),
  // Sits up on the bench, as drawn, with cloth in her lap.
  seamstress: worker('clerk', '#c4885a', { lean: .22, nod: .25, hands: [[-.13, .84, .34], [.1, .84, .36]] }),
  pincher1: worker('mum', '#c4885a', { held: 'dumpling', hands: [[-.08, .86, .34], [.08, .86, .34]] }),
  pincher2: worker('clerk', '#b0764e', { held: 'dumpling', hands: [[-.1, .9, .3], [.1, .9, .3]] }),
  pincher3: worker('elder', '#c49a6a', { held: 'dumpling' }),
  cook2: () => figure({ who: 'barber', top: '#c2a25c', lean: .2, nod: .2, hands: [[-.16, 1.05, .36], [.16, 1.05, .36]] }),
  roller: () => figure({ who: 'porter', top: '#b08058', lean: .3, nod: .25, hands: [[-.18, 1.0, .46], [.18, 1.0, .46]] }),
}

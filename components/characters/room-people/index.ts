// People standing or sitting at their work in the rooms of Mei's building, posed once and left still.
// Call loadPeople and loadCrowd first. Each faces +Z from its own origin: the seat for a sitter, the feet otherwise.
import * as T from 'three'
import { person, type PersonName } from '../people'

type At = [number, number, number]
type Pose = {
  who: PersonName, top: string, bottom?: string
  // Lifts the whole figure: a sitter's seat is at .46.
  y?: number, sit?: boolean, lie?: boolean, lean?: number, nod?: number, turn?: number
  // Where the left and right hands go. The left hand is on the -X side.
  hands?: [At, At], scale?: number
  // Something small worked in the +X hand.
  held?: 'brush' | 'dumpling'
  // A long handle held in the right hand, ending in a brush head at this point.
  pole?: At
}

const wood = new T.MeshStandardMaterial({ color: '#7a4a2a', roughness: .8 })
const dough = new T.MeshStandardMaterial({ color: '#e6dcc0', roughness: .9 })
const bristle = new T.MeshStandardMaterial({ color: '#2a2018', roughness: .95 })

function figure(p: Pose) {
  const g = new T.Group()
  const { model, bones, reach, close, update } = person(p.who, { top: p.top, bottom: p.bottom ?? '#33332f' })
  model.position.y = (p.y ?? 0) - (p.sit ? .4 : 0)
  model.scale.setScalar(p.scale ?? 1)
  // The cast faces -Z as loaded.
  model.rotation.y = Math.PI + (p.turn ?? 0)
  g.add(model)
  if (p.sit) {
    bones.hipL.rotation.x = 1.5; bones.hipR.rotation.x = 1.45
    bones.kneeL.rotation.x = -1.45; bones.kneeR.rotation.x = -1.4
  }
  if (p.lie) model.rotation.x = -Math.PI / 2
  bones.torso.rotation.x = -(p.lean ?? 0)
  bones.head.rotation.x = -(p.nod ?? 0)
  g.updateMatrixWorld(true)
  p.hands?.forEach((at, i) => {
    const side = i ? 'L' : 'R'
    reach(side, g.localToWorld(new T.Vector3(...at)))
    close(side, .45)
  })
  update(0, .5)
  g.updateMatrixWorld(true)
  if (p.held && p.hands) {
    const [x, y, z] = p.hands[1]
    const thing = p.held === 'brush'
      ? new T.Mesh(new T.BoxGeometry(.15, .05, .06), wood)
      : new T.Mesh(new T.SphereGeometry(.032, 10, 8), dough)
    thing.position.set(x - .04, y + .03, z + .05)
    g.add(thing)
    if (p.held !== 'brush') return finish(g, model, p)
    const hair = new T.Mesh(new T.BoxGeometry(.13, .06, .045), bristle)
    hair.position.copy(thing.position).y += .05
    g.add(hair)
  }
  return finish(g, model, p)
}

function finish(g: T.Group, model: T.Group, p: Pose) {
  if (p.pole && p.hands) {
    const from = new T.Vector3(...p.hands[1]), to = new T.Vector3(...p.pole), run = to.clone().sub(from)
    const handle = new T.Mesh(new T.CylinderGeometry(.012, .012, run.length(), 6), wood)
    handle.position.copy(from).addScaledVector(run, .5)
    handle.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), run.normalize())
    const head = new T.Mesh(new T.SphereGeometry(.09, 10, 8), bristle)
    head.position.copy(to)
    head.scale.set(1.2, .7, .8)
    g.add(handle, head)
  }
  // The bake leaves people alone: their meshes are skinned and shared with the rest of the cast.
  model.userData.live = true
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
  // Two leaning in over the table, gowned.
  surgeon: () => figure({ who: 'porter', top: '#8fb0a4', bottom: '#8fb0a4', lean: .42, nod: .25, hands: [[-.14, 1.05, .5], [.1, 1.08, .55]] }),
  nurse: () => figure({ who: 'clerk', top: '#dcdcd4', bottom: '#dcdcd4', lean: .3, nod: .2, hands: [[-.1, 1.1, .46], [.16, 1.0, .5]] }),
  patient: () => figure({ who: 'elder', top: '#d9d6ca', y: .93, lie: true }),
  doctor: () => figure({ who: 'clerk', top: '#e4e2da', lean: .34, nod: .3, hands: [[-.12, .95, .48], [.14, 1.18, .42]] }),
  childpatient: () => figure({ who: 'mei', top: '#c8b28a', bottom: '#3f5c78', y: .76, lie: true, scale: .46 }),
  waiting: () => figure({ who: 'elder', top: '#b98a5a', sit: true, lean: .08, hands: [[-.1, .66, .3], [.1, .66, .3]] }),
  // Worshippers sit with palms together.
  worshipper1: () => figure({ who: 'elder', top: '#b8774c', sit: true, lean: .06, nod: .15, hands: [[-.02, .98, .26], [.02, .98, .26]] }),
  worshipper2: () => figure({ who: 'clerk', top: '#8a6a52', sit: true, lean: .16, nod: .28, hands: [[-.02, .92, .3], [.02, .92, .3]] }),
  worshipper3: () => figure({ who: 'porter', top: '#c49a6a', sit: true, nod: .1, hands: [[-.1, .66, .3], [.1, .66, .3]] }),
  attendant: () => figure({ who: 'porter', top: '#a86a48', nod: .1, hands: [[-.03, 1.18, .26], [.03, 1.18, .26]] }),
  seamstress: worker('clerk', '#c4885a', { lean: .22, nod: .25 }),
  pincher1: worker('mum', '#c4885a', { held: 'dumpling', hands: [[-.08, .86, .34], [.08, .86, .34]] }),
  pincher2: worker('clerk', '#b0764e', { held: 'dumpling', hands: [[-.1, .9, .3], [.1, .9, .3]] }),
  pincher3: worker('elder', '#c49a6a', { held: 'dumpling' }),
  roller: () => figure({ who: 'porter', top: '#b08058', lean: .3, nod: .25, hands: [[-.18, 1.0, .46], [.18, 1.0, .46]] }),
}

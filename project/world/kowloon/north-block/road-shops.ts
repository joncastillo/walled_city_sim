import * as T from 'three'
import { person, type Clothes, type PersonName } from '../../../components/characters/people'
import { random } from '../../../../engine/objects'
import { bakery, cafe, fruit, grocer, hardware, kit, tone, type Kit } from './road-fronts'
import { counterCentre, serviceTop } from './road-fronts/cafe-counter'
import { roadBays } from './build'
import { shopBays } from './road-plan'
export { kit, tone }

// Shop fronts dressed onto the gated bays of the road face: a board over the opening, goods set out on the pavement
// against the wall and a keeper beside them. What the road sold is recorded (a bakery with steamers and pavement tables
// in photo guide U22, a fruit stall and a Coca-Cola board at a corner in U04, a cafe counter in blue3, household goods
// in the M+ note on Girard's facade, brooms in City of Darkness p. 82). Which bay held which shop is not, so every
// name, position and keeper here is invented. Each front is built facing +z with its wall at z 0, then turned to its bay.
type Block = { x: number, z: number, hw: number, hd: number }
const depth = 1.1 // how far the goods come out from the wall, in metres

// [name, maker, who keeps it, clothes, which way they are turned, right forearm raised]
const fronts: [string, (k: Kit, w: number) => void, PersonName, Clothes, number, boolean][] = [
  ['road-shop-bakery', bakery, 'keeper', { top: '#e3ded0', bottom: '#3a3a40', vest: 'trousers' }, -.5, false],
  ['road-shop-fruit', fruit, 'porter', { top: '#d9d6cc', bottom: '#4a4a3f', vest: 'shorts' }, -.9, true],
  ['road-shop-cafe', cafe, 'clerk', { top: '#d9d6cc', bottom: '#2f3138', rolled: true }, -.2, false],
  ['road-shop-grocer', grocer, 'elder', { top: '#8a8f7a', bottom: '#3a3632' }, -.7, true],
  ['road-shop-hardware', hardware, 'barber', { top: '#5f6f86', bottom: '#34343a', rolled: true }, .25, false],
]

// True when no wall, pier or pipe of the buildings stands in the strip of pavement a front will fill. Five level
// sight lines run from the pavement to the wall; a neighbour that steps forward stops one short.
const ray = new T.Raycaster()
function standsClear(scene: T.Scene, bay: (typeof roadBays)[number]) {
  const out = 2.6, toWall = new T.Vector3(-bay.nx, 0, -bay.nz)
  ray.far = out - .4 // stops short of the gate, the door and the lintel on the wall itself
  // Only solid meshes that reach into the strip are worth testing.
  const strip = new T.Box3().setFromCenterAndSize(new T.Vector3(bay.x + bay.nx * out / 2, 1, bay.z + bay.nz * out / 2), new T.Vector3(bay.w + 1, .4, out + 1))
  const near: T.Mesh[] = [], box = new T.Box3()
  scene.updateMatrixWorld(true)
  scene.traverseVisible(o => {
    if (!(o instanceof T.Mesh) || o instanceof T.InstancedMesh || o instanceof T.SkinnedMesh) return
    if (!o.geometry.boundingBox) o.geometry.computeBoundingBox()
    if (box.copy(o.geometry.boundingBox!).applyMatrix4(o.matrixWorld).intersectsBox(strip)) near.push(o)
  })
  for (const side of [-bay.w / 2 - .15, -bay.w / 2 + .35, 0, bay.w / 2 - .35, bay.w / 2 + .15]) {
    // Sideways along the wall is the outward direction turned a quarter turn.
    ray.set(new T.Vector3(bay.x + bay.nx * out - bay.nz * side, 1, bay.z + bay.nz * out + bay.nx * side), toWall)
    if (ray.intersectObjects(near, false).length) return false
  }
  return true
}

// Dress the free bays. A bay is skipped when anything already stands in front of it, so nothing is built through the
// stalls, carts, awnings and props placed before this runs. Returns what was built, for the review captures.
export function roadShops(scene: T.Scene, root: T.Group, blockers: Block[], free: (x: number) => boolean, low: boolean) {
  const group = new T.Group(), built: { name: string, x: number, z: number, w: number }[] = []
  group.name = 'road-shops'
  // The listed bays on Tung Tau Tsuen Road itself: other streets have gated bays too.
  const bays = shopBays.map(x => roadBays.find(b => Math.abs(b.x - x) < 1 && Math.abs(b.z) < 3 && b.nz < -.9 && b.w >= 2.6))
  // Every gated bay on the road that could take a shop, for choosing shopBays after the lots change: [x, width, clear].
  ;(globalThis as { roadBaysOpen?: [number, number, boolean][] }).roadBaysOpen = roadBays.filter(b => Math.abs(b.z) < 3 && b.nz < -.9 && b.w >= 2.6)
    .map(b => [+b.x.toFixed(1), +b.w.toFixed(1), free(b.x) && !blockers.some(k => Math.abs(k.x - b.x) < k.hw + b.w / 2 + .15 && Math.abs(k.z - (b.z + b.nz * (depth / 2 + .05))) < k.hd + depth / 2 + .1)])
  let next = 0
  for (const bay of bays) {
    const trade = next++
    if (!bay || !free(bay.x) || (low && trade > 1)) continue
    const space = { x: bay.x, z: bay.z + bay.nz * (depth / 2 + .05), hw: bay.w / 2, hd: depth / 2 + .05 }
    if (blockers.some(b => Math.abs(b.x - space.x) < b.hw + space.hw + .15 && Math.abs(b.z - space.z) < b.hd + space.hd + .05)) continue
    if (!standsClear(scene, bay)) continue
    const [name, make, who, clothes, turn, raised] = fronts[trade], front = new T.Group()
    make(kit(front), bay.w)
    // The keeper stands at the open end of the display, turned a little toward the goods.
    const keeper = person(who, { ...clothes, face: name === 'road-shop-grocer' ? 'north-shop-grocer' : name.replace('road-', 'north-') + '-keeper' })
    keeper.model.position.set(bay.w / 2 - .28, .09, .6)
    keeper.model.rotation.y = Math.PI + turn
    keeper.bones.elbowL.rotation.x = .25
    if (raised) { keeper.bones.armR.rotation.x = .45; keeper.bones.elbowR.rotation.x = 1.35 } else keeper.bones.elbowR.rotation.x = .15
    if (make === cafe) {
      // Face the queue with the right forearm over the clear strip behind the saucers.
      keeper.model.position.set(counterCentre(bay.w) + .24, .091, .383)
      keeper.model.rotation.y = Math.PI
      keeper.bones.head.rotation.x = -.19
      keeper.bones.elbowL.rotation.x = .08
    }
    front.add(keeper.model)
    front.position.set(bay.x, 0, bay.z)
    front.rotation.y = bay.yaw
    front.name = name
    group.add(front)
    front.updateMatrixWorld(true)
    if (make === cafe) {
      const palm = new T.Vector3(counterCentre(bay.w) + .04, serviceTop + .135, .806)
      keeper.reach('R', front.localToWorld(palm))
      keeper.close('R', .18)
    }
    keeper.update(0, .5)
    blockers.push(space)
    built.push({ name, x: bay.x, z: bay.z, w: bay.w })
  }
  root.add(group)
  // Read by the review capture to aim its cameras.
  ;(globalThis as { roadShopsBuilt?: typeof built }).roadShopsBuilt = built
  return built
}

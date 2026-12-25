// Fittings on 5/F (the family home) that belong to no piece of furniture: the two closets, the stair, a wall and a window.
// Each is set against the surface a ray finds, so it touches its wall or tread.
import * as T from 'three'
import { box, rod, paint, type XYZ } from '../../engine/objects'
import { ceilingFittings } from './ceiling-fittings'

const iron = '#2e2b26', steel = '#66675f', wood = '#5c3f29', paper = '#a99f86', enamel = '#aaa89c'

const slab = (g: T.Object3D, at: XYZ, size: XYZ, colour: string, turn = 0) => { const m = box(g as T.Group, at, size, paint(colour)); m.rotation.y = turn; return m }
const bar = (g: T.Object3D, a: XYZ, b: XYZ, r: number, colour: string) => rod(g as T.Group, a, b, r, paint(colour), 8)

/** `floor` is the height of the 5/F floor. Call after the baked light is applied. */
export function placeHome(root: T.Object3D, floor: number) {
  root.updateMatrixWorld(true)
  const solid: T.Mesh[] = []
  root.traverse(o => { if (o instanceof T.Mesh && !(o instanceof T.SkinnedMesh)) solid.push(o) })
  const ray = new T.Raycaster()
  const added = new T.Group()
  // A frame on the surface met from `from`: +Z out of it, +Y up.
  const against = (from: XYZ, to: XYZ) => {
    const start = new T.Vector3(...from)
    ray.set(start, new T.Vector3(...to).sub(start).normalize())
    const hit = ray.intersectObjects(solid, false)[0]
    if (!hit) return
    const out = ray.ray.direction.clone().negate()
    if (Math.abs(out.x) > Math.abs(out.z)) out.set(Math.sign(out.x), 0, 0)
    else out.set(0, 0, Math.sign(out.z))
    const g = new T.Group()
    g.position.copy(hit.point)
    g.rotation.y = Math.atan2(out.x, out.z)
    added.add(g)
    return g
  }
  const down = (x: number, y: number, z: number) => {
    ray.set(new T.Vector3(x, y, z), new T.Vector3(0, -1, 0))
    return ray.intersectObjects(solid, false)[0]?.point.y
  }
  const hook = (g: T.Object3D) => { bar(g, [0, 0, 0], [0, 0, .035], .006, iron); bar(g, [0, 0, .035], [0, .02, .04], .006, iron) }
  const cloth = (g: T.Object3D, wide: number, long: number, colour: string) => {
    hook(g)
    for (let i = 0; i < 5; i++) slab(g, [(i - 2) * wide / 5, -long / 2 - .012 - Math.abs(i - 2) * .012, .02 + i % 2 * .008], [wide / 5 + .002, long - i % 3 * .025, .008], colour)
    slab(g, [0, -long + .05, .034], [wide, .014, .004], paper)
  }
  const roll = (g: T.Object3D) => {
    bar(g, [-.085, 0, 0], [-.055, 0, .06], .005, steel)
    bar(g, [.085, 0, 0], [.055, 0, .06], .005, steel)
    bar(g, [-.065, 0, .06], [.065, 0, .06], .006, steel)
    bar(g, [-.05, 0, .06], [.05, 0, .06], .045, '#b3aa95')
    slab(g, [0, -.085, .104], [.098, .11, .003], '#b3aa95')
  }

  // East closet: a flannel by the basin, a paper roll by the pan, a soap shelf under the shower.
  const basin = against([-4.2, floor + 1.35, 2.3], [-4.2, floor + 1.35, 4])
  if (basin) cloth(basin, .2, .34, '#70807c')
  const pan = against([-4.4, floor + .85, 2.75], [-2, floor + .85, 2.75])
  if (pan) roll(pan)
  const shower = against([-4.55, floor + 1.15, 2.4], [-4.55, floor + 1.15, 4])
  if (shower) {
    slab(shower, [0, 0, .05], [.22, .016, .1], enamel)
    for (const x of [-.09, .09]) bar(shower, [x, -.07, 0], [x, -.008, .07], .006, steel)
    slab(shower, [-.04, .024, .05], [.075, .032, .05], '#a9a15c', .2)
    bar(shower, [.06, .008, .05], [.06, .11, .05], .026, '#5d7a64')
    bar(shower, [.06, .11, .05], [.06, .14, .05], .012, iron)
  }
  // West closet: the roll, and a dipper and brush by the bucket.
  const seat = against([-5.6, floor + .8, 2.55], [-7, floor + .8, 2.55])
  if (seat) roll(seat)
  const at = new T.Group()
  at.position.set(-5.82, floor, 2.38)
  bar(at, [0, 0, 0], [0, .07, 0], .065, steel)
  bar(at, [0, .071, 0], [0, .073, 0], .055, iron)
  bar(at, [.05, .06, .02], [.2, .14, .08], .008, steel)
  slab(at, [-.17, .025, -.05], [.14, .035, .055], wood, .7)
  slab(at, [-.17, .006, -.05], [.13, .012, .05], '#8a7a4e', .7)
  added.add(at)
  // The stack pipe on the partition: straps, their screws and a jointing collar.
  for (const up of [.45, 1.05, 1.9]) {
    // Braced across the slot, on the faces of the two partitions.
    const side = against([-4.93, floor + up, 1.5], [-4.93, floor + up, 3])
    if (!side) continue
    const z = side.position.z - .012
    slab(added, [-5, floor + up, z], [.46, .036, .014], iron)
    for (const x of [-5.2, -4.8]) bar(added, [x, floor + up, z - .02], [x, floor + up, z], .012, steel)
    bar(added, [-5, floor + up - .04, z + .06], [-5, floor + up + .04, z + .06], .075, iron)
  }
  // The closet fronts: a feather duster and a bag on nails, and a rent slip.
  const front = against([-5.25, floor + 1.55, .9], [-5.25, floor + 1.55, 3])
  if (front) {
    slab(front, [0, .12, .005], [.12, .17, .004], paper)
    slab(front, [0, .18, .009], [.09, .022, .002], '#7e2c24')
    for (let i = 0; i < 5; i++) slab(front, [0, .14 - i * .02, .009], [.09, .003, .002], '#48453b')
  }

  // Stair: what gets dropped on the way up.
  for (const [i, [x, z]] of ([[-3.3, -3.3], [-3.55, -2.95], [-3.95, -3.35], [-4.3, -3.0], [-4.75, -3.25], [-5.4, -3.05], [-5.9, -3.4]] as const).entries()) {
    const y = down(x, floor + 1.6, z)
    if (y === undefined || y < floor - .6) continue
    if (i % 3) bar(added, [x, y + .006, z], [x + .032 * Math.cos(i * 2), y + .006, z + .032 * Math.sin(i * 2)], .006, i % 2 ? paper : '#8d7048')
    else slab(added, [x, y + .004, z], [.09, .004, .065], i ? paper : '#7e4a3c', i)
  }
  // Stair rail: cord and cloth bound round the post where hands take it.
  ray.setFromCamera(new T.Vector2(.5, .2), (() => {
    const camera = new T.PerspectiveCamera(55, 16 / 9, .1, 20)
    camera.position.set(-4.5, floor + 2.18, -2.75)
    camera.lookAt(-6.3, floor + .98, -3.45)
    camera.updateMatrixWorld()
    return camera
  })())
  const post = ray.intersectObjects(solid, false)[0]
  if (post) {
    const { x, y, z } = post.point
    for (let i = 0; i < 9; i++) {
      const wrap = new T.Mesh(new T.TorusGeometry(.036, .007, 6, 16), paint(i % 4 ? '#6c2a22' : '#8a7650'))
      wrap.rotation.x = Math.PI / 2 + .12
      wrap.position.set(x - .022, y - .22 + i * .016, z)
      added.add(wrap)
    }
  }
  // The long wall by the mahjong table: a calendar on its nail.
  ray.setFromCamera(new T.Vector2(.36, .42), (() => {
    const camera = new T.PerspectiveCamera(55, 16 / 9, .1, 20)
    camera.position.set(-3.37, floor + 2.04, .43)
    camera.lookAt(-4.76, floor + 1.49, -.54)
    camera.updateMatrixWorld()
    return camera
  })())
  const spot = ray.intersectObjects(solid, false)[0]
  const wall = spot && against([-3.37, floor + 2.04, .43], spot.point.toArray())
  if (wall) {
    slab(wall, [0, 0, .006], [.22, .32, .008], paper)
    slab(wall, [0, .11, .012], [.2, .075, .004], '#7e2c24')
    for (let r = 0; r < 5; r++) for (let c = 0; c < 6; c++) slab(wall, [-.08 + c * .032, .035 - r * .034, .012], [.012, .015, .002], c ? '#3f3c34' : '#7e2c24')
    bar(wall, [0, .16, 0], [0, .16, .025], .007, iron)
  }
  // A half curtain on a wire across the window by the sink.
  ray.setFromCamera(new T.Vector2(.5, .55), (() => {
    const camera = new T.PerspectiveCamera(55, 16 / 9, .1, 20)
    camera.position.set(-4.41, floor + 1.53, -.48)
    camera.lookAt(-3.47, floor + .98, -1.9)
    camera.updateMatrixWorld()
    return camera
  })())
  const pane = ray.intersectObjects(solid, false)[0]
  if (pane) {
    const out = ray.ray.direction.clone().negate()
    if (Math.abs(out.x) > Math.abs(out.z)) out.set(Math.sign(out.x), 0, 0)
    else out.set(0, 0, Math.sign(out.z))
    const g = new T.Group()
    g.position.copy(pane.point).addScaledVector(out, .07)
    g.rotation.y = Math.atan2(out.x, out.z)
    bar(g, [-.36, .1, 0], [.36, .1, 0], .005, iron)
    for (let i = 0; i < 9; i++) slab(g, [-.28 + i * .044, -.12 - (i % 3) * .008, i % 2 * .022], [.047, .44, .006], i % 4 === 1 ? '#56664f' : '#657558')
    for (const x of [-.36, .36]) bar(g, [x, .1, -.07], [x, .1, 0], .006, iron)
    added.add(g)
  }
  // By the stair door: the bakelite switch and its conduit up the wall, and a fuse board with its two china fuses.
  {
    const z = -2.028, y = floor
    slab(added, [-2.86, y + 1.34, z + .008], [.09, .09, .016], '#6a4c30')
    bar(added, [-2.86, y + 1.34, z + .012], [-2.86, y + 1.34, z + .034], .03, '#2a1b12')
    slab(added, [-2.86, y + 1.35, z + .04], [.011, .028, .012], '#b9b2a0')
    bar(added, [-2.86, y + 1.385, z + .012], [-2.86, y + 2.51, z + .012], .009, '#6d6a60')
    for (const h of [1.6, 2.0, 2.4]) slab(added, [-2.86, y + h, z + .012], [.045, .016, .022], '#36322b')
    slab(added, [-2.86, y + 1.94, z + .014], [.2, .26, .028], '#4e3520')
    for (const x of [-2.905, -2.815]) {
      slab(added, [x, y + 1.95, z + .04], [.055, .1, .026], '#cfcab8')
      slab(added, [x, y + 1.95, z + .056], [.028, .06, .012], '#b9b3a0')
    }
    for (const x of [-2.94, -2.78]) for (const dy of [-.11, .11]) bar(added, [x, y + 1.94 + dy, z + .028], [x, y + 1.94 + dy, z + .033], .006, steel)
  }

  // The slab overhead. The runs feed the room's tube, the two fans and the tube by the bunks from the east wall.
  ceilingFittings(added, {
    y: floor + 2.518, west: -8.35, east: -1.6, north: -2.03, south: 2.9,
    runs: [[[-1.62, -.62], [-2.75, -.62], [-2.75, .93]], [[-2.75, -.62], [-4.3, -.62], [-4.3, -.2]],
      [[-4.3, -.62], [-6.75, -.62], [-6.75, .52]], [[-6.75, -.62], [-7.35, -.62], [-7.35, -.1]]],
    flakes: [[-7.6, 1.2, .45], [-3.6, 1.25, .4], [-2.3, -1.4, .35], [-5.9, -1.45, .5], [-7.9, -1.6, .3]],
    hooks: [[-6.1, 1.5], [-3.35, .45], [-3.6, .5], [-7.5, -.9]],
  })
  added.traverse(o => { o.userData.excludeFromBake = true })
  root.add(added)
}

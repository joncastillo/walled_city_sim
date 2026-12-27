import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { box, rod, wire } from '../../../../../engine/objects'
import { aged } from '../../../../materials/oxidation'
import { shadeLift } from '../../../../components/architecture/self-light'
import { shopPicture } from './picture'
import { chestEnamel, chestUV } from './ice-chest-enamel'
import { bikeSteel, tealPaint } from '../../../../materials/shop-metal'

// An enamelled ice chest on short feet, with a hinged lid and lever latches. Its top is at 0.887 m
// for the cigarette case, and a pan under the tap catches the meltwater. Origin on the floor at the middle, front towards -Z.
export function iceChest() {
  const g = new T.Group()
  const paint = chestEnamel(), lid = tealPaint('#c4d0ce'), worn = aged('#7c827d'), steel = bikeSteel()
  const seal = new T.MeshStandardMaterial({ color: '#23231f', roughness: .9, metalness: 0 })
  const slab = (x: number, y: number, z: number, w: number, h: number, d: number, finish: T.Material, round: number) => {
    const geometry = new RoundedBoxGeometry(w, h, d, 3, round)
    // True-scale UVs, so the paint does not stretch across the faces.
    const at = geometry.attributes.position, normal = geometry.attributes.normal, uv = geometry.attributes.uv
    for (let i = 0; i < at.count; i++) {
      const nx = Math.abs(normal.getX(i)), ny = Math.abs(normal.getY(i)), nz = Math.abs(normal.getZ(i))
      const [u, v] = nx > ny && nx > nz ? [at.getZ(i), at.getY(i)] : ny > nz ? [at.getX(i), at.getZ(i)] : [at.getX(i), at.getY(i)]
      uv.setXY(i, u + x, v + y)
    }
    if (finish === paint) chestUV(geometry, new T.Vector3(x, y, z))
    const mesh = new T.Mesh(geometry, finish)
    mesh.position.set(x, y, z)
    g.add(mesh)
    return mesh
  }
  slab(0, .435, 0, .71, .75, .43, paint, .03)
  slab(0, .815, 0, .70, .016, .42, seal, .005)
  slab(0, .851, 0, .745, .06, .465, lid, .022)
  slab(0, .8842, 0, .70, .0056, .425, worn, .002)
  // Raised door panel on the front, with its own seam.
  slab(0, .46, -.214, .6, .57, .008, seal, .003)
  slab(0, .46, -.2215, .59, .56, .011, paint, .005)
  // The sides carry a pressed panel and a drop handle each: the left one faces the shop window.
  for (const s of [-1, 1]) {
    slab(s * .359, .46, 0, .006, .56, .3, paint, .0028)
    for (const z of [-.075, .075]) {
      slab(s * .366, .665, z, .006, .05, .034, steel, .0025)
      rod(g, [s * .368, .665, z], [s * .385, .652, z], .0055, steel, 8)
      for (const y of [.649, .681]) rod(g, [s * .368, y, z], [s * .372, y, z], .0045, steel, 8)
    }
    rod(g, [s * .385, .652, -.082], [s * .385, .652, .082], .008, steel, 10)
  }
  // A zinc kick strip along the front, clear of the tap, nailed at intervals.
  slab(0, .081, -.2178, .66, .034, .0036, worn, .0012)
  for (const x of [-.3, -.15, 0, .15, .3]) rod(g, [x, .081, -.219], [x, .081, -.222], .0045, steel, 8)
  // Feet and the bent steel corner guards.
  for (const x of [-.31, .31]) for (const z of [-.17, .17]) {
    // Clear of the floor disc below it, and just into the body above.
    box(g, [x, .0345, z], [.06, .053, .06], worn)
    rod(g, [x, 0, z], [x, .008, z], .036, seal, 14)
  }
  for (const x of [-.351, .351]) for (const z of [-.211, .211]) {
    slab(x, .435, z, .022, .73, .022, worn, .006)
    for (const y of [.11, .43, .75]) {
      const rivet = new T.Mesh(new T.SphereGeometry(.0055, 10, 8), steel)
      rivet.position.set(x, y, z + Math.sign(z) * .011)
      g.add(rivet)
    }
  }
  // Two lever latches across the lid seam and the door handle.
  for (const x of [-.2, .2]) {
    slab(x, .852, -.237, .05, .04, .012, steel, .004)
    slab(x, .779, -.224, .05, .05, .014, steel, .004)
    wire(g, [[x - .016, .852, -.246], [x - .016, .8, -.252], [x - .016, .776, -.234]], .0045, steel)
    wire(g, [[x + .016, .852, -.246], [x + .016, .8, -.252], [x + .016, .776, -.234]], .0045, steel)
    rod(g, [x - .02, .8, -.253], [x + .02, .8, -.253], .006, steel, 10)
  }
  rod(g, [.21, .56, -.256], [.21, .38, -.256], .011, steel, 12)
  for (const y of [.55, .39]) rod(g, [.21, y, -.226], [.21, y, -.256], .008, steel, 10)
  // Strap hinges at the back and a drain tap for the meltwater.
  for (const x of [-.22, .22]) {
    // Kept shallow: the wall stands 0.24 m behind the chest's middle.
    slab(x, .83, .2345, .07, .075, .004, worn, .0018)
    rod(g, [x - .045, .818, .234], [x + .045, .818, .234], .005, steel, 10)
  }
  rod(g, [-.27, .12, -.215], [-.27, .12, -.262], .013, steel, 12)
  rod(g, [-.27, .12, -.255], [-.27, .085, -.255], .008, steel, 10)
  rod(g, [-.29, .137, -.255], [-.25, .137, -.255], .005, aged('#8c2f26'), 8)
  // A drop of meltwater hanging from the spout.
  const drop = new T.Mesh(new T.SphereGeometry(.0048, 10, 8),
    new T.MeshStandardMaterial({ color: '#8fa19c', roughness: .05, metalness: .2, transparent: true, opacity: .8 }))
  drop.position.set(-.27, .0805, -.255)
  drop.scale.y = 1.35
  g.add(drop)
  // The maker's soft drink panel on the door, screwed at its corners.
  const panel = new T.Mesh(new T.PlaneGeometry(.42, .3), shopPicture('ice-chest-panel', .1))
  panel.position.set(-.07, .5, -.2285)
  panel.rotation.y = Math.PI
  g.add(panel)
  for (const x of [-.268, .128]) for (const y of [.364, .636]) rod(g, [x, y, -.228], [x, y, -.233], .006, steel, 8)
  // An enamel pan on the floor under the tap, with the water standing in it.
  const pan = [[0, .004], [.066, .004], [.08, .034], [.086, .036], [.084, .03], [.07, 0], [0, 0]]
  const dish = new T.Mesh(new T.LatheGeometry(pan.map(([x, y]) => new T.Vector2(x, y)), 24),
    new T.MeshStandardMaterial({ color: '#d5d8cc', roughness: .35, metalness: 0, side: T.DoubleSide }))
  dish.position.set(-.27, 0, -.29)
  g.add(dish)
  rod(g, [-.27, .004, -.29], [-.27, .016, -.29], .071, new T.MeshStandardMaterial({ color: '#46564f', roughness: .08, metalness: .3, transparent: true, opacity: .7 }), 24)
  const rim = new T.Mesh(new T.TorusGeometry(.085, .003, 6, 28), new T.MeshStandardMaterial({ color: '#2c3f66', roughness: .4 }))
  rim.position.set(-.27, .035, -.29)
  rim.rotation.x = Math.PI / 2
  g.add(rim)
  // The chest stands under the counter lamp's shadow: lift it enough to read its shape.
  shadeLift(g, .1)
  return g
}

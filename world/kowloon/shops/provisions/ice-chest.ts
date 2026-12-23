import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { box, rod, wire } from '../../../../engine/objects'
import { aged } from '../../../../materials/oxidation'
import { bikeSteel, tealPaint } from '../../../../materials/shop-metal'

// An enamelled ice chest on short feet, with a hinged lid and lever latches. Its top is at 0.887 m
// for the cigarette case. Origin on the floor at the middle, front towards -Z.
export function iceChest() {
  const g = new T.Group()
  const paint = tealPaint('#b9c4c4'), worn = aged('#7c827d'), steel = bikeSteel()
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
    const mesh = new T.Mesh(geometry, finish)
    mesh.position.set(x, y, z)
    g.add(mesh)
    return mesh
  }
  slab(0, .435, 0, .71, .75, .43, paint, .03)
  slab(0, .815, 0, .70, .016, .42, seal, .005)
  slab(0, .851, 0, .745, .06, .465, paint, .022)
  slab(0, .884, 0, .70, .006, .425, worn, .002)
  // Raised door panel on the front, with its own seam.
  slab(0, .46, -.214, .6, .57, .008, seal, .003)
  slab(0, .46, -.221, .59, .56, .012, paint, .005)
  // Feet and the bent steel corner guards.
  for (const x of [-.31, .31]) for (const z of [-.17, .17]) {
    box(g, [x, .03, z], [.06, .06, .06], worn)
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
    slab(x, .83, .236, .07, .075, .008, worn, .003)
    rod(g, [x - .045, .818, .243], [x + .045, .818, .243], .008, steel, 10)
  }
  rod(g, [-.27, .12, -.215], [-.27, .12, -.262], .013, steel, 12)
  rod(g, [-.27, .12, -.255], [-.27, .085, -.255], .008, steel, 10)
  rod(g, [-.29, .137, -.255], [-.25, .137, -.255], .005, aged('#8c2f26'), 8)
  return g
}

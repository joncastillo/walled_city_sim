import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { rod, wire } from '../../../../../engine/objects'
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
    const geometry = new RoundedBoxGeometry(w, h, d, round < .004 ? 1 : 3, round)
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
  }
  slab(0, .435, 0, .71, .75, .43, paint, .03)
  slab(0, .8155, 0, .70, .010, .42, seal, .003)
  slab(0, .851, 0, .745, .06, .465, lid, .016)
  slab(0, .8843, 0, .70, .0054, .425, worn, .002)
  // Keep the rubber reveal visible between the door and the shell.
  slab(0, .46, -.2167, .6, .57, .0026, seal, .001)
  slab(0, .46, -.224, .59, .56, .011, paint, .005)
  for (const s of [-1, 1]) {
    slab(s * .359, .46, 0, .007, .56, .3, paint, .003)
    // Shallow pressings catch a strip of light through the shop window.
    for (const y of [.29, .37, .45]) slab(s * .365, y, 0, .0044, .018, .236, paint, .002)
    for (const z of [-.075, .075]) {
      slab(s * .366, .665, z, .006, .05, .034, steel, .0025)
      for (const y of [.649, .681]) rod(g, [s * .3694, y, z], [s * .372, y, z], .0045, steel, 8)
    }
    // A single bent bail, with its ends normal to the two mounting plates.
    wire(g, [
      [s * .3695, .665, -.075], [s * .38, .665, -.075], [s * .384, .65, -.074],
      [s * .383, .569, -.07], [s * .383, .556, -.056], [s * .383, .556, 0],
      [s * .383, .556, .056], [s * .383, .569, .07], [s * .384, .65, .074],
      [s * .38, .665, .075], [s * .3695, .665, .075],
    ], .0055, steel)
  }
  slab(0, .087, -.2173, .64, .034, .0036, worn, .0012)
  for (const x of [-.3, -.15, 0, .15, .3]) rod(g, [x, .087, -.2195], [x, .087, -.222], .0045, steel, 8)
  for (const x of [-.3, .3]) for (const z of [-.16, .16]) {
    slab(x, .036, z, .056, .047, .056, worn, .006)
    rod(g, [x, .007, z], [x, .012, z], .034, seal, 16)
  }
  // Folded corner strips follow the 30 mm radius of the cabinet.
  const section = [[.031, .093], [.033, .093], [.034, .096], [.034, .774], [.033, .777], [.031, .777]]
  const guard = new T.LatheGeometry(section.map(([r, y]) => new T.Vector2(r, y)), 10, 0, Math.PI / 2)
  for (let i = 0; i < 4; i++) {
    const strip = new T.Mesh(guard, worn)
    strip.rotation.y = i * Math.PI / 2
    strip.position.set(i < 2 ? .325 : -.325, 0, i === 0 || i === 3 ? .185 : -.185)
    g.add(strip)
  }
  // The folded tongue bridges the lip. Its lower end stands off the catch plate.
  for (const x of [-.2, .2]) {
    slab(x, .851, -.236, .049, .028, .006, steel, .002)
    slab(x, .779, -.225, .05, .05, .019, worn, .003)
    slab(x, .813, -.242, .025, .089, .005, steel, .002)
    slab(x, .78, -.237, .019, .016, .004, steel, .0015)
    rod(g, [x - .018, .851, -.249], [x + .018, .851, -.249], .004, steel, 12)
    rod(g, [x, .78, -.245], [x, .78, -.248], .005, worn, 12)
  }
  for (const y of [.55, .39]) rod(g, [.21, y, -.23], [.21, y, -.234], .016, steel, 16)
  wire(g, [
    [.21, .55, -.2345], [.21, .55, -.248], [.21, .536, -.26], [.21, .47, -.26],
    [.21, .404, -.26], [.21, .39, -.248], [.21, .39, -.2345],
  ], .009, steel)
  for (const x of [-.22, .22]) {
    // The rear wall is only 7.5 mm beyond the lid.
    slab(x, .847, .235, .07, .041, .004, worn, .0018)
    slab(x, .79, .224, .07, .037, .017, worn, .002)
    rod(g, [x - .04, .818, .231], [x + .04, .818, .231], .007, steel, 12)
  }
  // The existing printed face sits on a rolled steel backing.
  slab(-.07, .5, -.2315, .431, .311, .003, worn, .0014)
  const panel = new T.Mesh(new T.PlaneGeometry(.42, .3), shopPicture('ice-chest-panel', .14, { roughness: .43 }))
  panel.position.set(-.07, .5, -.2335)
  panel.rotation.y = Math.PI
  g.add(panel)
  for (const x of [-.268, .128]) for (const y of [.364, .636]) rod(g, [x, y, -.234], [x, y, -.237], .005, steel, 10)
  drain(g, steel)
  shadeLift(g, .15, true)
  return g
}

// The tap, pan and floor wet mark share the same corner of the chest.
function drain(g: T.Group, steel: T.Material) {
  const x = -.27
  rod(g, [x, .134, -.2155], [x, .134, -.222], .023, steel, 18)
  wire(g, [
    [x, .134, -.2225], [x, .134, -.247], [x, .131, -.26], [x, .119, -.266], [x, .088, -.266],
  ], .009, steel)
  rod(g, [x, .144, -.241], [x, .154, -.241], .004, steel)
  rod(g, [x - .02, .16, -.241], [x + .02, .16, -.241], .0055, aged('#8c2f26'))
  const water = new T.MeshStandardMaterial({ color: '#829994', roughness: .08, transparent: true, opacity: .72 })
  const drop = new T.Mesh(new T.SphereGeometry(.0048, 10, 8), water)
  drop.position.set(x, .081, -.266)
  drop.scale.y = 1.35
  g.add(drop)

  // Turn the outer wall up and back into the bowl. Keep the water inside the taper.
  const pan = [[0, .007], [.069, .007], [.083, .038], [.082, .04], [.08, .038], [.066, .011], [0, .011]]
  const dish = new T.Mesh(new T.LatheGeometry(pan.map(([r, y]) => new T.Vector2(r, y)), 32),
    new T.MeshStandardMaterial({ color: '#d5d8cc', roughness: .35 }))
  dish.position.set(x, 0, -.29)
  g.add(dish)
  const surface = new T.Mesh(new T.CircleGeometry(.071, 32), water)
  surface.rotation.x = -Math.PI / 2
  surface.position.set(x, .0215, -.29)
  g.add(surface)
  const rim = new T.Mesh(new T.TorusGeometry(.0815, .0025, 8, 32), new T.MeshStandardMaterial({ color: '#2c3f66', roughness: .4 }))
  rim.position.set(x, .043, -.29)
  rim.rotation.x = Math.PI / 2
  g.add(rim)
}

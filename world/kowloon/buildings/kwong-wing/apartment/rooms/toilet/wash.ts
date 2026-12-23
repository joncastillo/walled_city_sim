import { pailFinish, pailUv } from './pail-finish'
import { basinTap } from './basin-tap'
import { washBowl } from './wash-bowl'
import { makerMark, outletGlaze, tankGlaze } from './tank-glaze'
import { pailWater } from './wash-water'
import * as T from 'three'
import { box, rod } from '../../../../../../../engine/objects'
import { bend, metal, soft, turned } from '../../../../../../../components/household/fittings'

import { handwheel, showerPlate } from '../../../../../../../components/plumbing/wash-fittings/index'
import { glazePan } from './wash-pan'
import { towelRail, washStand } from './wash-wall'

const glaze = '#dbd6c3'

// The two vents, moulded cistern and supply line follow photo U15.
export function cistern(g: T.Group, x: number, y: number, z: number, ceiling: number, bay: number) {
  towelRail(g, x + .681, y + 1.47, z - .388, bay)
  const steel = metal('#716b5a')
  soft(g, 'Cistern gasket', [x + .1, y + 2.06, z], [.199, .003, .395], .001, '#928778')
  const tank = soft(g, 'High cistern', [x + .1, y + 1.93, z], [.2, .26, .4], .014, tankGlaze())
  // Carry the rounded normals through the taper. Recomputing them on
  // unindexed triangles leaves a flat facet on each side of the moulding.
  const { position, normal } = tank.geometry.attributes
  const n = new T.Vector3()
  for (let i = 0; i < position.count; i++) {
    const depth = position.getZ(i), scale = .94 + .46 * position.getY(i)
    position.setZ(i, depth * scale)
    n.fromBufferAttribute(normal, i)
    n.z /= scale
    n.y -= .46 * depth * n.z
    n.normalize()
    normal.setXYZ(i, n.x, n.y, n.z)
  }
  rod(g, [x + .137, y + 2.018, z - .184], [x + .137, y + 2.018, z - .202], .015, steel)
  soft(g, 'Cistern lid', [x + .104, y + 2.075, z], [.208, .03, .416], .007, tankGlaze())
  rod(g, [x + .08, y + 1.76, z], [x + .08, y + 1.8, z], .029, outletGlaze(), 18)
  for (const h of [.14, .96, 1.74]) {
    rod(g, [x + .08, y + h, z], [x + .08, y + h + .02, z], .024, steel, 12)
  }
  rod(g, [x + .068, y + 2.015, z - .235], [x + .068, ceiling, z - .235], .011, steel)
  rod(g, [x + .068, y + 2.015, z - .18], [x + .068, y + 2.015, z - .235], .011, steel)
  // Service shutoff on the high level inlet, clear of both vents.
  const supply = x + .068, at = z - .235
  rod(g, [supply, y + 2.218, at], [supply, y + 2.274, at], .021, steel, 8)
  rod(g, [supply, y + 2.246, at], [supply + .042, y + 2.246, at], .011, steel)
  rod(g, [supply + .042, y + 2.246, at - .036], [supply + .042, y + 2.246, at + .036], .007, metal("#825344"))
  for (const h of [.96, 1.74])
    rod(g, [x + (h < 1.6 ? .012 : 0), y + h + .01, z], [x + .061, y + h + .01, z], .009, steel)
  soft(g, "Cistern badge", [x + .2005, y + 2.001, z + .112], [.001, .009, .041], .0004, makerMark())
  for (const h of [2.135, 2.43]) {
    rod(g, [x, y + h, z - .235], [x + .068, y + h, z - .235], .013, steel)
  }
}

export function porcelainBasin(g: T.Group, wall: number, y: number, z: number, bay: number) {
  washStand(g, wall, y, z, bay)
  const x = wall - .14, steel = metal('#796e5b')
  washBowl(g, x, y + .82, z, bay)
  // Keep both stays clear of the outlet. A short shoe meets the
  // underside at the 66 mm radius of the basin's flat foot.
  for (const dz of [-.055, .055]) {
    const at = z + dz
    rod(g, [wall - .008, y + .54, at], [x, y + .692, at], .009, steel)
    soft(g, 'Basin support shoe', [x, y + .696, at], [.056, .014, .022], .004, steel)
    for (const dy of [-.02, .02])
      rod(g, [wall - .009, y + .54 + dy, at], [wall - .014, y + .54 + dy, at], .005, steel, 6)
  }
  bend(g, 'Washbasin waste', [
    [x, y + .701, z], [x, y + .54, z], [x + .05, y + .51, z], [wall, y + .52, z],
  ], .015, steel)
  // A fastening plate at each diagonal stay prevents a bare rod end
  // from disappearing into the skim.
  for (const side of [-1, 1]) {
    const at = z + .055 * side
    rod(g, [wall, y + .54, at], [wall - .009, y + .54, at], .029, steel, 14)
  }
  basinTap(g, wall, y + 1.02, z, bay)
  rod(g, [x, y + .671, z], [x, y + .705, z], .024, steel, 12)
  rod(g, [wall, y + .52, z], [wall - .013, y + .52, z], .032, steel, 16)
  box(g, [wall - .055, y + 1.245, z + .16], [.11, .018, .135], glaze)
  for (const dz of [-.031, 0, .031])
    rod(g, [wall - .092, y + 1.254, z + .16 + dz], [wall - .028, y + 1.254, z + .16 + dz], .002, glaze)
  soft(g, 'Soap tray lip', [wall - .106, y + 1.259, z + .16], [.008, .011, .131], .003, glaze)
  const depth = [.034, .022, .028][bay]
  soft(g, 'Laundry soap', [wall - .06, y + 1.256 + depth / 2, z + .16],
    [.07, depth, .092], depth * .43, ['#bd9c69', '#c5b594', '#8ea787'][bay])
}

export function washPail(g: T.Group, x: number, y: number, z: number) {
  const pail = turned(g, 'Plastic pail', [x, y, z], [
    [0, .005], [.108, .005], [.112, 0], [.12, 0], [.121, .007],
    [.124, .011], [.149, .26], [.154, .261], [.154, .264], [.15, .265],
    [.151, .285], [.155, .285], [.155, .278], [.16, .278], [.16, .295],
    [.158, .299], [.154, .3], [.149, .3], [.146, .298], [.145, .295],
    [.144, .273], [.117, .019], [.113, .015], [0, .015],
  ], pailFinish(), 56)
  pailUv(pail)
  pailWater(g, x, y, z)
  const wire = metal('#625e53')
  for (const side of [-1, 1]) {
    const eye = x + .159 * side
    const loop = new T.Mesh(new T.TorusGeometry(.009, .0023, 8, 18), wire)
    loop.rotation.y = Math.PI / 2
    loop.position.set(eye, y + .25, z)
    g.add(loop)
  }
  bend(g, 'Wire bail', [
    [x - .159, y + .243, z + .006], [x - .154, y + .198, z + .05],
    [x - .121, y + .145, z + .103], [x - .064, y + .114, z + .134],
    [x, y + .108, z + .14], [x + .064, y + .114, z + .134],
    [x + .121, y + .145, z + .103], [x + .154, y + .198, z + .05],
    [x + .159, y + .243, z + .006],
  ], .0023, wire)
  turned(g, 'Water dipper', [x + .045, y + .223, z - .015], [
    [0, 0], [.05, 0], [.063, .068], [.06, .071], [.057, .066], [.045, .006], [0, .006],
  ], '#3a667d', 28)
  rod(g, [x - .01, y + .276, z], [x - .145, y + .389, z + .092], .012, '#3a667d')
}

export function showerRose(g: T.Group, wall: number, y: number, z: number) {
  const steel = metal('#827f70')
  const pipe = wall - .023
  showerPlate(g, pipe - .221, y + 1.92, z)
  for (const h of [1.05, 1.135, 1.85])
    rod(g, [pipe, y + h, z], [pipe, y + h + .019, z], .018, metal('#756748'), 8)
  rod(g, [pipe - .041, y + 1.105, z], [pipe - .03, y + 1.105, z], .023, metal('#96734a'), 6)
  for (const h of [.95, 1.91]) rod(g, [wall, y + h, z], [pipe, y + h, z], .02, steel)
  bend(g, 'Shower riser', [
    [pipe, y + .95, z], [pipe, y + 1.85, z], [pipe, y + 1.97, z], [pipe - .042, y + 2.014, z],
    [pipe - .2, y + 2.014, z], [pipe - .221, y + 1.982, z],
  ], .013, steel)
  rod(g, [pipe, y + 1.105, z], [pipe - .057, y + 1.105, z], .018, steel)
  const stop = new T.Group()
  handwheel(stop, 0, 0, 0, 1)
  stop.rotation.z = Math.PI / 2
  stop.position.set(pipe - .057, y + 1.105, z)
  stop.name = 'Shower shutoff'
  g.add(stop)
  turned(g, 'Shower rose', [pipe - .221, y + 1.92, z], [
    [0, 0], [.067, 0], [.068, .009], [.06, .025], [.023, .052], [.018, .065], [0, .065],
  ], steel)
}

// The old platform remains the support. Shape the porcelain above its top,
// pulling the trap towards the back and flaring the flush end like U15.
export function floorPan(g: T.Group) {
  const shell = new T.MeshPhongMaterial({ color: '#c7bd9f', specular: '#95866a', shininess: 20 })
  // Cut through the base below the throat so no flat cap shows in the drain.
  const base = new T.Shape()
  base.moveTo(-.27, -.26)
  base.lineTo(.27, -.26)
  base.lineTo(.27, .26)
  base.lineTo(-.27, .26)
  base.closePath()
  const hole = new T.Path()
  hole.absellipse(.015, 0, .185, .098, 0, Math.PI * 2, true)
  base.holes.push(hole)
  const slab = new T.ExtrudeGeometry(base, {
    depth: .02, bevelSize: .004, bevelThickness: .004, bevelSegments: 3,
  })
  slab.rotateX(-Math.PI / 2)
  const plate = new T.Mesh(slab, shell)
  plate.name = 'Ceramic base'
  plate.position.y = .004
  g.add(plate)
  const deck = .028
  const pan = turned(g, 'Squat pan', [0, deck, 0], [
    [.225, 0], [.222, .017], [.215, .024], [.203, .026], [.191, .024], [.177, .019],
    [.153, .008], [.134, 0], [.105, -.008], [.074, -.012], [.064, -.016],
  ], shell, 64)
  const p = pan.geometry.attributes.position
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), z = p.getZ(i)
    const shift = Math.max(0, .18 - Math.hypot(x, z)) * .78
    p.setXYZ(i, x + shift, p.getY(i), z * (.52 + .096 * Math.sin(17 * x)))
  }
  pan.geometry.computeVertexNormals()
  // LatheGeometry duplicates the last meridian for UVs. Share its
  // highlight with the first after reshaping the asymmetric bowl.
  const normals = pan.geometry.attributes.normal
  const stride = (pan.geometry as T.LatheGeometry).parameters.points.length
  const end = normals.count - stride
  for (let i = 0; i < stride; i++) {
    const n = new T.Vector3().fromBufferAttribute(normals, i)
    n.add(new T.Vector3().fromBufferAttribute(normals, end + i)).normalize()
    normals.setXYZ(i, n.x, n.y, n.z)
    normals.setXYZ(end + i, n.x, n.y, n.z)
  }
  const throat = turned(g, 'Dry trap', [0, deck, 0], [
    [.064, -.016], [.059, -.021], [.05, -.025], [.04, -.027], [0, -.027],
  ], new T.MeshLambertMaterial({ vertexColors: true }), 64)
  const vertices = throat.geometry.attributes.position
  const colors = new T.BufferAttribute(new Float32Array(vertices.count * 3), 3)
  for (let i = 0; i < vertices.count; i++) {
    const x = vertices.getX(i), z = vertices.getZ(i)
    vertices.setXYZ(i, x + .116 * .78, vertices.getY(i), z * (.52 + .096 * Math.sin(17 * x)))
    const value = .006 + .14 * Math.max(0, (vertices.getY(i) + .025) / .009) ** 2
    colors.setXYZ(i, value, value * .85, value * .64)
  }
  throat.geometry.setAttribute('color', colors)
  throat.geometry.computeVertexNormals()
  for (const side of [-1, 1]) {
    const z = side * .196
    soft(g, 'Raised footrest', [0, deck + .007, z], [.432, .014, .126], .006, shell)
    for (let i = -5; i <= 5; i++)
      soft(g, 'Anti-slip ridge', [i * .035, deck + .016, z], [.011, .004, .093], .002, shell)
  }
  glazePan(g)
}

import { fittedRose } from './fitted-rose'
import { showerPipe } from './shower-pipe'
import { platedBell, sprayPlate } from './spray-plate'
export { washPail } from './pail-finish'
import { basinTap } from './basin-tap'
import { washBowl } from './wash-bowl'
import { makerMark, outletGlaze, tankGlaze, lidGlaze } from './tank-glaze'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import * as T from 'three'
import { box, rod } from '../../../../../../../../engine/objects'
import { bend, metal, soft, turned } from '../../../../../../../components/household/fittings'

import { handwheel } from './shower-valve'
import { glazePan } from './wash-pan'
import { towelRail, washStand } from './wash-wall'

const glaze = '#dbd6c3'

// The two vents, moulded cistern and supply line follow photo U15.
export function cistern(g: T.Group, x: number, y: number, z: number, ceiling: number, bay: number) {
  towelRail(g, x + .681, y + 1.47, z - .388, bay)
  const steel = metal('#716b5a')
  soft(g, 'Cistern gasket', [x + .1, y + 2.06, z], [.199, .003, .395], .001, '#928778')
  const tank = new T.Mesh(new RoundedBoxGeometry(.2, .26, .4, 3, .014), tankGlaze())
  tank.name = 'High cistern'
  tank.position.set(x + .1, y + 1.93, z)
  g.add(tank)
  // Carry the rounded normals through the taper. Recomputing them on
  // unindexed triangles leaves a flat facet on each side of the moulding.
  const { position, normal, uv } = tank.geometry.attributes
  const n = new T.Vector3()
  for (let i = 0; i < position.count; i++) {
    const depth = position.getZ(i), scale = .94 + .46 * position.getY(i)
    position.setZ(i, depth * scale)
    // RoundedBoxGeometry has six equal face blocks. Unfold the bottom
    // from the front (+X) so the deposit rolls over the curved edge.
    const face = Math.floor(6 * i / position.count)
    if (face === 3) {
      uv.setXY(i, 1 - uv.getY(i), uv.getX(i) * 256 / 576)
    } else {
      uv.setY(i, (256 + 320 * uv.getY(i)) / 576)
    }
    n.fromBufferAttribute(normal, i)
    n.z /= scale
    n.y -= .46 * depth * n.z
    n.normalize()
    normal.setXYZ(i, n.x, n.y, n.z)
  }
  rod(g, [x + .137, y + 2.018, z - .184], [x + .137, y + 2.018, z - .202], .015, steel)
  soft(g, 'Cistern lid', [x + .104, y + 2.075, z], [.208, .03, .416], .007, lidGlaze())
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
    [x, y + (bay === 0 ? .671 : .701), z], [x, y + .54, z], [x + .05, y + .51, z], [wall, y + .52, z],
  ], .015, steel)
  // A fastening plate at each diagonal stay prevents a bare rod end
  // from disappearing into the skim.
  for (const side of [-1, 1]) {
    const at = z + .055 * side
    rod(g, [wall, y + .54, at], [wall - .009, y + .54, at], .029, steel, 14)
  }
  basinTap(g, wall, y + 1.02, z, bay)
  if (bay !== 0) rod(g, [x, y + .671, z], [x, y + .705, z], .024, steel, 12)
  rod(g, [wall, y + .52, z], [wall - .013, y + .52, z], .032, steel, 16)
  box(g, [wall - .055, y + 1.245, z + .16], [.11, .018, .135], glaze)
  for (const dz of [-.031, 0, .031])
    rod(g, [wall - .092, y + 1.254, z + .16 + dz], [wall - .028, y + 1.254, z + .16 + dz], .002, glaze)
  soft(g, 'Soap tray lip', [wall - .106, y + 1.259, z + .16], [.008, .011, .131], .003, glaze)
  const depth = [.034, .022, .028][bay]
  soft(g, 'Laundry soap', [wall - .06, y + 1.256 + depth / 2, z + .16],
    [.07, depth, .092], depth * .43, ['#bd9c69', '#c5b594', '#8ea787'][bay])
}

export function showerRose(g: T.Group, wall: number, y: number, z: number, bay: number) {
  const steel = metal('#827f70')
  const pipe = wall - .023
  showerPipe(g, pipe, y, z)
  const stop = new T.Group()
  handwheel(stop)
  stop.rotation.z = Math.PI / 2
  stop.position.set(pipe - .083, y + 1.105, z)
  stop.name = 'Shower shutoff'
  g.add(stop)
  if (bay === 0) return fittedRose(g, pipe - .221, y + 1.92, z)
  sprayPlate(g, pipe - .221, y + 1.92, z)
  turned(g, 'Shower rose', [pipe - .221, y + 1.92, z], [
    [0, 0], [.059, 0], [.0595, -.001], [.06, -.002], [.065, -.002],
    [.067, -.001], [.068, .001], [.068, .006], [.067, .008], [.065, .009],
    [.064, .009], [.064, .011], [.066, .012], [.065, .016], [.061, .022],
    [.055, .028], [.028, .045], [.022, .05], [.02, .054], [.02, .057], [0, .057],
  ], platedBell(), 56)
  const head = pipe - .221
  rod(g, [head, y + 1.977, z], [head, y + 1.99, z], .021, metal('#78664a'), 6)
  rod(g, [head, y + 1.99, z], [head, y + 1.992, z], .016, steel, 24)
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

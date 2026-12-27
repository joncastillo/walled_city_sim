import * as T from 'three'
import { rod } from '../../../../../engine/objects'
import { aged } from '../../../../materials/oxidation'
import { bend, metal, soft, turned } from '../../../../components/household/fittings'

// Relative to the playable roof slab. The light steel rack sits entirely
// on the tank hut. Arranz and Grand Panorama 1 inform the crowded skyline.
// Tank type and routing are inferred. U17 informs the tee and brass valves.
export function headerTank() {
  const g = new T.Group()
  g.name = 'Roof water header'
  g.userData.excludeFromBake = true
  const steel = aged('#65695e'), drum = aged('#89968d')
  const tin = metal('#797d74'), brass = metal('#8f7449')
  const foot = 1.7, seat = 2.08
  for (const z of [-.33, .33]) {
    for (const x of [-.4, .4]) {
      soft(g, 'Rack foot', [x, foot + .015, z], [.155, .03, .145], .006, steel)
      soft(g, 'Rack upright', [x, foot + .17, z], [.055, .28, .055], .004, steel)
      rod(g, [x, foot + .054, z], [x * .42, seat - .063, z], .013, steel, 8)
    }
    soft(g, 'Support channel', [0, seat - .035, z], [1, .07, .083], .006, steel)
  }
  turned(g, 'Galvanized drum', [0, seat, 0], [
    [0, 0], [.52, 0], [.551, .016], [.56, .038], [.56, .94],
    [.546, .972], [.46, .99], [.23, 1.022], [0, 1.022],
  ], drum, 40)
  for (const h of [.032, .326, .631, .906])
    turned(g, 'Rolled stiffener', [0, seat + h, 0], [
      [.555, 0], [.568, .006], [.575, .016], [.574, .027], [.556, .035],
    ], tin, 40)
  turned(g, 'Inspection lid', [0, seat + 1.022, 0], [
    [.207, 0], [.207, .044], [.232, .045], [.232, .066], [.19, .081], [0, .084],
  ], steel, 32)
  bend(g, 'Lid handle', [
    [-.075, 3.185, 0], [-.069, 3.238, 0], [.069, 3.238, 0], [.075, 3.185, 0],
  ], .012, tin)

  // Pipe penetrations lead through the top of the existing hut.
  bend(g, 'Feed riser', [
    [-.666, foot, 0], [-.666, 2.863, 0], [-.652, 2.923, 0], [-.617, 2.94, 0], [-.505, 2.94, 0],
  ], .024, tin)
  for (const h of [2.21, 2.8]) {
    rod(g, [-.666, h, 0], [-.666, h + .04, 0], .032, steel)
    rod(g, [-.666, h + .02, 0], [-.51, h + .02, 0], .012, steel)
  }
  bend(g, 'Delivery line', [
    [0, 2.228, .545], [0, 2.228, .632], [0, 2.21, .67], [0, 2.15, .686], [0, foot, .686],
  ], .031, tin)
  for (const [x, z] of [[-.666, 0], [0, .686]]) {
    rod(g, [x, foot, z], [x, foot + .046, z], .065, steel, 16)
    rod(g, [x, 1.916, z], [x, 2.002, z], .045, brass, 8)
    rod(g, [x, 1.96, z], [x - .081, 1.96, z], .021, brass)
    rod(g, [x - .081, 1.96, z - .066], [x - .081, 1.96, z + .066], .011, '#923929')
  }
  g.position.set(-2.8, 0, -17)
  return g
}

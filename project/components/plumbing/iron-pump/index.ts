import * as T from 'three'
import { rod } from '../../../../engine/objects'
import { aged } from '../../../materials/oxidation'

// A small cast-iron pump set on the floor: a ribbed motor, a round bolted flange towards -Z, a brass valve on
// top and a thick pipe stub to -X with its collar. About 0.32 m long; stands on y = 0, centred on its body.
export function ironPump() {
  const g = new T.Group()
  const iron = aged('#3b332c'), rust = aged('#5d3d28'), brass = aged('#9b8048'), steel = aged('#77766e')
  const turned = (radius: number, long: number, x: number, y: number, z: number, axis: 'x' | 'y' | 'z', material: T.Material, sides = 28) => {
    const mesh = new T.Mesh(new T.CylinderGeometry(radius, radius, long, sides), material)
    if (axis === 'x') mesh.rotation.z = Math.PI / 2
    if (axis === 'z') mesh.rotation.x = Math.PI / 2
    mesh.position.set(x, y, z)
    g.add(mesh)
    return mesh
  }
  // Two cast feet, the motor barrel with its cooling ribs, and end bells.
  for (const x of [-.065, .075]) turned(.022, .2, x, .022, 0, 'z', iron, 10)
  turned(.078, .17, .025, .12, 0, 'x', iron)
  for (let i = 0; i < 9; i++) turned(.088, .006, -.04 + i * .017, .12, 0, 'x', rust)
  turned(.066, .03, .125, .12, 0, 'x', rust)
  // The volute and its flange with six bolts.
  turned(.092, .09, -.085, .12, 0, 'z', iron)
  turned(.108, .018, -.085, .125, -.054, 'z', rust)
  turned(.045, .022, -.085, .125, -.074, 'z', iron, 18)
  for (let i = 0; i < 6; i++) {
    const a = i * Math.PI / 3 + .3
    turned(.009, .012, -.085 + Math.cos(a) * .086, .125 + Math.sin(a) * .086, -.069, 'z', steel, 6)
  }
  // Thick stub with a collar, leaving sideways.
  turned(.035, .09, -.205, .1, 0, 'x', steel)
  turned(.048, .022, -.232, .1, 0, 'x', rust)
  // Brass valve on the outlet, with a cross handle.
  turned(.022, .06, -.085, .232, 0, 'y', brass, 14)
  turned(.031, .03, -.085, .235, 0, 'y', brass, 6)
  turned(.007, .05, -.085, .282, 0, 'y', steel, 8)
  rod(g, [-.125, .305, 0], [-.045, .305, 0], .007, brass, 8)
  rod(g, [-.085, .305, -.04], [-.085, .305, .04], .007, brass, 8)
  turned(.02, .04, .03, .215, 0, 'y', rust, 8)
  return g
}

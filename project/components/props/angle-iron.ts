import * as T from 'three'
import { rustedFlat } from '../../materials/rusted-flat'

// Fallen angle iron, in metres along +Z from the floor end. The outside heel runs along the origin.
// Provisional 35 x 35 x 3 mm stock. Preview in the lane beside the stair grille.
export function angleIron(length: number) {
  const section = new T.Shape()
  section.moveTo(.002, 0)
  section.lineTo(.034, 0)
  section.quadraticCurveTo(.035, 0, .035, .001)
  section.quadraticCurveTo(.035, .003, .033, .003)
  section.lineTo(.007, .003)
  section.quadraticCurveTo(.003, .003, .003, .007)
  section.lineTo(.003, .033)
  section.quadraticCurveTo(.003, .035, .001, .035)
  section.quadraticCurveTo(0, .035, 0, .034)
  section.lineTo(0, .002)
  section.quadraticCurveTo(0, 0, .002, 0)

  const shape = new T.ExtrudeGeometry(section, { depth: length, bevelEnabled: false, curveSegments: 3, steps: 4 })
  const { position, normal, uv } = shape.attributes
  const tint = new T.BufferAttribute(new Float32Array(position.count * 3), 3)
  for (let i = 0; i < position.count; i++) {
    const x = position.getX(i), y = position.getY(i), z = position.getZ(i)
    // Run the pitted sheet along each leg, with rusty margins at the fold and lips.
    // Take a separate patch across each cut so the cut face doesn't stretch into stripes.
    if (Math.abs(normal.getZ(i)) > .9) uv.setXY(i, .16 + x + z * .4, y / .035)
    else uv.setXY(i, z * 1.35 + (Math.abs(normal.getX(i)) > .7 ? .37 : 0), (x - y) / .035)

    // Damp darkens the low end. The inside radius traps dirt along its length.
    const wet = Math.max(0, 1 - z / .25)
    const root = x > .0029 && y > .0029 && x + y < .011 ? .65 : 1
    tint.setXYZ(i, root * (1 - .28 * wet), root * (1 - .42 * wet), root * (1 - .48 * wet))
  }
  shape.setAttribute('color', tint)
  const iron = rustedFlat().clone()
  iron.vertexColors = true
  return new T.Mesh(shape, iron)
}

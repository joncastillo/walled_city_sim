import * as T from 'three'
import { lightGraphics } from '../../../../../../../../engine/quality'
import { cotton } from '../../layouts/bedding'

// Inferred contents of the 1B washer. Divide each chord of the basket at
// the same two wandering folds so adjacent pieces never cross.
function bundle(piece: number) {
  const across = lightGraphics ? 14 : 32
  const along = lightGraphics ? 28 : 64
  const cloth = new T.PlaneGeometry(1, 1, across, along)
  const { position, uv } = cloth.attributes
  const shade = []
  const previous = new T.Vector3()
  const point = new T.Vector3()
  for (let row = 0; row <= along; row++) {
    const angle = 1.46 * (2 * row / along - 1)
    const z = .155 * Math.sin(angle)
    const half = .155 * Math.cos(angle)
    const twist = .19 * Math.sin(24 * z + .6) + .06 * Math.sin(56 * z)
    const edges = [-half, half * (-.38 + twist - .14 * Math.sin(19 * z)), half * (.38 + .45 * twist + .23 * Math.cos(32 * z)), half]
    const left = edges[piece] + .0006
    const right = edges[piece + 1] - .0006
    let length = 0
    for (let col = 0; col <= across; col++) {
      const i = row * (across + 1) + col
      const t = col / across
      const x = T.MathUtils.lerp(left, right, t)
      const edge = Math.min(x - left, right - x, .155 - Math.hypot(x, z))
      const roll = Math.sqrt(1 - Math.max(0, 1 - edge / .023) ** 2)
      const phase = piece * 2.3 + 27 * z
      const fold = t - .49 - .17 * Math.sin(phase) - .08 * Math.cos(58 * z)
      const crease = Math.exp(-85 * fold * fold) * (.55 + .45 * Math.cos(phase * .73))
      const pinch = Math.sin(58 * z + 8 * t + piece) * Math.cos(3 * t + phase)
      const wrinkle = .005 * Math.sin(17 * t + phase + 2 * pinch) * Math.cos(49 * z + 5 * t) + .005 * pinch
      const top = .804 + .009 * Math.sin(phase + 3 * t) + wrinkle - .022 * crease
      const y = T.MathUtils.lerp(.753, top, roll)
      point.set(x, y, z)
      position.setXYZ(i, x, y, z)

      // Measure across the raised folds so the weave follows the cloth.
      if (col) length += point.distanceTo(previous)
      previous.copy(point)
      const u = (length - (right - left) / 2) / .153
      const v = (z + .008 * Math.sin(phase + t * 4)) / .153
      uv.setXY(i, .8 * u - .6 * v, .6 * u + .8 * v)
      const light = (.31 + .69 * roll) * (1 - .48 * crease) * (1 - .38 * (Math.hypot(x, z) / .155) ** 5)
      shade.push(light, light, light)
    }
  }
  cloth.setAttribute('color', new T.Float32BufferAttribute(shade, 3))
  cloth.computeVertexNormals()
  return cloth
}

export function laundry(machine: T.Object3D, tubZ: number) {
  const prints = ['rose', 'checkBlue', 'ticking'] as const
  for (const [piece, print] of prints.entries()) {
    const material = cotton(print).clone()
    material.vertexColors = true
    const cloth = new T.Mesh(bundle(piece), material)
    cloth.position.z = tubZ
    machine.add(cloth)
  }
}

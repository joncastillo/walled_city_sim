import * as T from 'three'
import { box, rod } from '../../../engine/objects'
import { aged } from '../../../materials/oxidation'

// A square floor fan, switched off. Base at the origin, front faces +Z.
export function boxFan(size = .5) {
  const g = new T.Group(), shell = aged('#6f7360'), wire = '#a7a695', half = size / 2
  for (const s of [-1, 1]) {
    box(g, [s * (half - .02), half, 0], [.04, size, .16], shell)
    box(g, [0, half + s * (half - .02), 0], [size, .04, .16], shell)
  }
  const ringAt = (radius: number, z: number, gauge = .0022) => {
    const ring = new T.Mesh(new T.TorusGeometry(radius, gauge, 5, 40), new T.MeshLambertMaterial({ color: wire }))
    ring.position.set(0, half, z)
    g.add(ring)
  }
  for (let i = 1; i < 10; i++) ringAt(size * .046 * i, .078)
  for (let i = 0; i < 8; i++) {
    const a = i * Math.PI / 4
    rod(g, [0, half, .078], [Math.cos(a) * size * .44, half + Math.sin(a) * size * .44, .078], .002, wire, 5)
  }
  rod(g, [0, half, .06], [0, half, .085], .042, shell, 20)
  const rotor = new T.Group()
  rotor.name = "fan-rotor"
  rotor.position.y = half
  g.add(rotor)
  for (let i = 0; i < 4; i++) {
    const blade = box(rotor, [0, 0, 0], [size * .33, size * .2, .004], '#3c4744'), a = i * Math.PI / 2 + .4
    blade.position.set(Math.cos(a) * size * .2, Math.sin(a) * size * .2, .01)
    blade.rotation.set(.45, 0, a, 'ZYX')
  }
  box(g, [0, half, -.07], [size - .06, size - .06, .004], '#14130f')
  return g
}

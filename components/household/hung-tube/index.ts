import * as T from 'three'
import { box, rod } from '../../../engine/objects'

// A bare fluorescent batten hung on two wires: a steel channel, a white tube, end caps and a dangling switch cord.
// Long axis along Z, centre at the origin, tube below the channel. glow 0 is off; up to about .4 is a weak flicker of light.
export function hungTube(length = 1.2, glow = 0, drop = .35) {
  const g = new T.Group()
  const steel = new T.MeshStandardMaterial({ color: '#8f918a', roughness: .55, metalness: .6 })
  const grime = new T.MeshStandardMaterial({ color: '#3d3a33', roughness: .8, metalness: .1 })
  const tube = new T.MeshStandardMaterial({ color: '#cfccbb', roughness: .4, emissive: '#dfe8d8', emissiveIntensity: glow, userData: { lamp: true } })
  box(g, [0, 0, 0], [.07, .035, length], steel)
  box(g, [0, .0185, 0], [.05, .003, length - .02], grime)
  rod(g, [0, -.034, -length / 2 + .03], [0, -.034, length / 2 - .03], .0185, tube, 12)
  for (const s of [-1, 1]) {
    rod(g, [0, -.034, s * (length / 2 - .03)], [0, -.034, s * (length / 2 - .005)], .0195, grime, 10)
    rod(g, [0, .0175, s * length * .36], [s * .012, drop, s * length * .36 + s * .02], .0016, grime, 4)
  }
  rod(g, [.02, -.018, length * .3], [.03, -.2, length * .3], .0025, grime, 5)
  return g
}

import * as T from 'three'
import { random, rod, wire, type XYZ } from '../../../../engine/objects'
import { canvasMap } from '../../../materials/canvas-map'

let peel: T.MeshStandardMaterial | undefined

// Six oranges in a knotted string net. The nail is the origin; the net hangs down -Y against a wall at z = 0.
export function orangeNet(seed = 77) {
  const g = new T.Group(), r = random(seed), string = '#a8322a'
  peel ??= new T.MeshStandardMaterial({ roughness: .5, map: canvasMap(128, 64, c => {
    c.fillStyle = '#db7a1d'
    c.fillRect(0, 0, 128, 64)
    const q = random(9)
    for (let i = 0; i < 900; i++) {
      c.fillStyle = i % 2 ? 'rgba(255,196,90,.35)' : 'rgba(130,56,6,.3)'
      c.fillRect(q() * 128, q() * 64, 1.4, 1.4)
    }
    c.fillStyle = 'rgba(96,112,30,.35)'
    c.fillRect(0, 0, 128, 7)
  }) })
  const radius = .037, z = .05, foot = -.27
  const fruit = new T.SphereGeometry(radius, 18, 12)
  const places: XYZ[] = [[-.04, foot, z - .012], [.038, foot + .004, z - .01], [0, foot + .002, z + .03],
    [-.033, foot + .063, z + .006], [.035, foot + .065, z + .012], [.002, foot + .122, z]]
  for (const at of places) {
    const orange = new T.Mesh(fruit, peel)
    orange.position.set(...at)
    orange.rotation.set(r() * .8 - .4, r() * 6, r() * .8 - .4)
    orange.scale.y = .92
    g.add(orange)
    const stalk = new T.Vector3(0, radius * .92, 0).applyEuler(orange.rotation).add(orange.position)
    rod(g, stalk.toArray(), [stalk.x, stalk.y + .004, stalk.z], .004, '#4c5a22', 6)
  }
  // Strings run from the neck round the fruit to a knot under them, crossed into a diamond mesh.
  const neck: XYZ = [0, -.05, z * .7], knot: XYZ = [0, foot - radius - .012, z]
  for (let i = 0; i < 9; i++) {
    for (const twist of [-.45, .45]) {
      const at = (y: number, wide: number, turn: number): XYZ => {
        const a = i * Math.PI * 2 / 9 + turn
        return [Math.cos(a) * wide, y, Math.max(.004, z + Math.sin(a) * wide * .9)]
      }
      wire(g, [neck, at(foot + .12, .048, -twist), at(foot + .06, .078, 0), at(foot - .004, .084, twist), at(foot - .038, .045, twist * 1.6), knot], .0011, string)
    }
  }
  wire(g, [neck, [-.006, -.02, .012], [0, .002, .006], [.006, -.02, .012], neck], .0018, string)
  rod(g, [0, 0, 0], [0, 0, .014], .0028, '#4c3c2e', 8)
  rod(g, knot, [knot[0] + .006, knot[1] - .03, knot[2]], .0016, string, 5)
  return g
}

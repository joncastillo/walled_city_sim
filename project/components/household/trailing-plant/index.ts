import * as T from 'three'
import { random, rod, wire } from '../../../../engine/objects'
import { aged } from '../../../materials/oxidation'

// A pot of an untended climber on a small iron shelf: leafy above the rim and trailing down in runners. Origin: the
// middle of the pot's foot; the wall it is bracketed to lies `reach` metres towards +z.
let leafMat: T.Material | undefined, clay: T.Material | undefined, soil: T.Material | undefined

export function trailingPlant(reach: number, seed: number) {
  const g = new T.Group(), r = random(seed), iron = aged('#565349')
  clay ??= new T.MeshLambertMaterial({ color: '#8a5038' })
  soil ??= new T.MeshLambertMaterial({ color: '#2a2018' })
  const profile = [[.001, 0], [.07, 0], [.095, .15], [.108, .155], [.108, .175], [.09, .176], [.085, .15]].map(([x, y]) => new T.Vector2(x, y))
  g.add(new T.Mesh(new T.LatheGeometry(profile, 16), clay))
  const earth = new T.Mesh(new T.CircleGeometry(.087, 16), soil)
  earth.rotation.x = -Math.PI / 2
  earth.position.y = .15
  g.add(earth)
  // Shelf, arms and struts.
  rod(g, [-.12, -.01, -.09], [.12, -.01, -.09], .008, iron, 6)
  for (const x of [-.09, .09]) {
    rod(g, [x, -.01, -.1], [x, -.01, reach], .009, iron, 6)
    rod(g, [x, -.22, reach - .005], [x, -.02, .06], .007, iron, 6)
  }
  const points: number[] = [], colors: number[] = []
  const greens = ['#4f6b3a', '#5c7a40', '#34502c', '#6b8545', '#8a8440'].map(c => new T.Color(c))
  const at = new T.Vector3(), turn = new T.Euler()
  // A pointed leaf of two triangles each side of its midrib, folded a little along it.
  const shape = [[0, 0, 0], [.5, .42, .12], [0, 1, 0], [0, 0, 0], [0, 1, 0], [-.5, .42, .12]]
  function leaf(x: number, y: number, z: number, size: number) {
    turn.set(-.4 - r() * 1.6, (r() - .5) * 3.4, (r() - .5) * 2.4)
    const tint = greens[Math.floor(r() * r() * greens.length)]
    for (const [u, v, w] of shape) {
      at.set(u * size * .8, -v * size, -w * size).applyEuler(turn)
      points.push(x + at.x, y + at.y, z + at.z)
      colors.push(tint.r, tint.g, tint.b)
    }
  }
  for (let i = 0; i < 9; i++) {
    const a = r() * 6.3, out = .03 + r() * .1, x = Math.cos(a) * out, z = Math.sin(a) * out * .8, y = .2 + r() * .2
    wire(g, [[x * .3, .14, z * .3], [x * .7, y * .8, z * .7], [x, y, z]], .0035, '#4a4a2a')
    for (let k = 0; k < 9; k++) leaf(x + (r() - .5) * .08, y - r() * .14, z + (r() - .5) * .07, .045 + r() * .035)
  }
  // Runners over the front of the rim.
  for (let i = 0; i < 6; i++) {
    const x = (i - 2.5) * .036 + (r() - .5) * .02, drop = .14 + r() * .4, z = -.112 - r() * .04, sway = (r() - .5) * .1
    wire(g, [[x, .15, -.06], [x, .185, -.115], [x + sway * .4, .05, z - .012], [x + sway, .12 - drop, z]], .0025, '#4a4a2a')
    for (let y = .12; y > .12 - drop; y -= .034) leaf(x + sway * (.12 - y) / drop, y, z - .012, .028 + r() * .03)
  }
  const geometry = new T.BufferGeometry()
  geometry.setAttribute('position', new T.Float32BufferAttribute(points, 3))
  geometry.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
  geometry.computeVertexNormals()
  leafMat ??= new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide })
  g.add(new T.Mesh(geometry, leafMat))
  return g
}

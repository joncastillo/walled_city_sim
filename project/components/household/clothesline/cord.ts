import * as T from 'three'
import { random, rod, type XYZ } from '../../../../engine/objects'
import { bambooPole } from '../../props/bamboo-pole'

const sisal = new T.MeshStandardMaterial({ color: '#8d8163', roughness: .97 })
const grimed = new T.MeshStandardMaterial({ color: '#625a48', roughness: .97 })

const tube = (g: T.Object3D, points: T.Vector3[], radius: number, finish: T.Material) => {
  const curve = new T.CatmullRomCurve3(points)
  const mesh = new T.Mesh(new T.TubeGeometry(curve, points.length * 2, radius, 5), finish)
  g.add(mesh)
  return mesh
}

// Two strands laid round each other along a line given from t = 0 to 1.
export function twistedCord(g: T.Object3D, line: (t: number) => XYZ, length: number) {
  const count = Math.ceil(length / .009)
  for (const [strand, finish] of [sisal, grimed].entries()) tube(g, Array.from({ length: count + 1 }, (_, i) => {
    const [x, y, z] = line(i / count), angle = i / count * length / .055 * Math.PI * 2 + strand * Math.PI
    return new T.Vector3(x, y + Math.cos(angle) * .0022, z + Math.sin(angle) * .0022)
  }), .0027, finish)
}

// The cord wound round a post, a knot on the side the line leaves from and a loose end hanging.
export function cordKnot(g: T.Object3D, [x, y, z]: XYZ, toward: 1 | -1, seed: number) {
  const r = random(seed), wrap = .027
  tube(g, Array.from({ length: 91 }, (_, i) => {
    const a = i / 15 * Math.PI * 2 + (toward > 0 ? 0 : Math.PI)
    return new T.Vector3(x + Math.cos(a) * wrap, y - .025 + i * .00055 + Math.sin(i * 1.7) * .001, z + Math.sin(a) * wrap)
  }), .0032, sisal)
  const knot = new T.Mesh(new T.TorusKnotGeometry(.01, .0036, 32, 6), grimed)
  knot.position.set(x + toward * (wrap + .008), y, z)
  knot.rotation.set(r() * 3, r() * 3, r() * 3)
  g.add(knot)
  const tail = .11 + r() * .16
  tube(g, [0, .3, .65, 1].map(t => new T.Vector3(x + toward * (wrap + .012 + Math.sin(t * 3) * .012),
    y - tail * t, z + Math.sin(t * 5 + seed) * .012)), .0028, sisal)
}

// A forked bamboo prop that holds a long line up, its foot set back on the floor.
export function lineProp(g: T.Object3D, foot: XYZ, [x, y, z]: XYZ, seed: number) {
  const along = new T.Vector3(x - foot[0], y - foot[1], z - foot[2]).normalize()
  const neck = new T.Vector3(x, y, z).addScaledVector(along, -.075)
  const neckAt: XYZ = [neck.x, neck.y, neck.z]
  bambooPole(g, foot, neckAt, .019, { seed, lash: [.985] })
  // Two split ends cradle the cord.
  for (const side of [-1, 1]) rod(g, neckAt, [x + side * .032, y + .03, z], .007, grimed, 6)
  rod(g, [x - .02, y - .012, z], [x + .02, y - .012, z], .006, grimed, 6)
}

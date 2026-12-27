import * as T from 'three'
import { box, random, rod } from '../../../../engine/objects'
import { solid } from '../../household/cloth/print'
import { tier } from '../../../../engine/quality'

// Leaves set about a centre in an ellipsoid, each a creased blade on a twig. They share three greens.
let blade: T.BufferGeometry | undefined, greens: T.Material[] | undefined
export function foliage(g: T.Object3D, at: [number, number, number], radii: [number, number, number], count: number, seed: number, size = .075) {
  if (!blade) {
    blade = new T.BufferGeometry()
    blade.setAttribute('position', new T.Float32BufferAttribute([0, 0, 0, -.32, .45, .08, 0, .5, 0, .32, .45, .08, 0, 1, 0], 3))
    blade.setAttribute('uv', new T.Float32BufferAttribute([.5, 0, 0, .5, .5, .5, 1, .5, .5, 1], 2))
    blade.setIndex([0, 2, 1, 0, 3, 2, 1, 2, 4, 2, 3, 4])
    blade.computeVertexNormals()
    greens = ['#3f5a28', '#5a7434', '#2f4520'].map(c => new T.MeshStandardMaterial({ color: c, roughness: .65, side: T.DoubleSide }))
  }
  const r = random(seed)
  // Phones draw fewer, larger leaves.
  if (tier === 'low') { count = Math.ceil(count / 3); size *= 1.6 }
  for (let i = 0; i < count; i++) {
    const a = r() * 6.28, up = r() * 2 - 1, out = Math.sqrt(1 - up * up) * (.35 + r() * .65)
    const leaf = new T.Mesh(blade, greens![i % 3])
    leaf.position.set(at[0] + Math.cos(a) * out * radii[0], at[1] + up * radii[1], at[2] + Math.sin(a) * out * radii[2])
    leaf.rotation.set(.4 + r() * 1.5, r() * 6.3, (r() - .5) * 1.2, 'YXZ')
    leaf.scale.setScalar(size * (.6 + r() * .7))
    g.add(leaf)
    if (i % 9 === 0) rod(g, [at[0], at[1] - radii[1] * .7, at[2]], leaf.position.toArray(), .004, solid('#4a3a24', .9), 4)
  }
}

// A turned terracotta pot with its rim and soil, standing on y = 0 at the given place.
export function pot(g: T.Object3D, x: number, y: number, z: number, radius: number, color = '#9c5636') {
  const clay = solid(color, .9), high = radius * 1.5
  const body = new T.Mesh(new T.CylinderGeometry(radius, radius * .72, high, 14), clay)
  body.position.set(x, y + high / 2, z)
  const rim = new T.Mesh(new T.TorusGeometry(radius, radius * .12, 6, 14).rotateX(Math.PI / 2), clay)
  rim.position.set(x, y + high, z)
  g.add(body, rim)
  box(g, [x, y + high - .002, z], [radius * 1.3, .012, radius * 1.3], solid('#33251a', 1))
}

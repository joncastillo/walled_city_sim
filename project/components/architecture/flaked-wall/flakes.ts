import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { random } from '../../../../engine/objects'

// Paint that has let go of the wall but not yet fallen: thin ragged plates held along one edge and curled out
// from it. Spots are [x, y, reach across, reach down, how many] in metres on a wall facing +z.
export function liftedFlakes(o: T.Object3D, spots: readonly (readonly [number, number, number, number, number])[], seed: number,
  tones: readonly string[] = ['#a09e96', '#85837c', '#6c6a64']) {
  const r = random(seed)
  const parts: T.BufferGeometry[][] = tones.map(() => [])
  for (const [cx, cy, wide, tall, count] of spots) for (let n = 0; n < count; n++) {
    const size = .005 + r() * r() * .022, hinge = r() * Math.PI * 2, curl = size * (.25 + r() * .7)
    const ring = Array.from({ length: 7 }, (_, i) => {
      const a = i / 7 * Math.PI * 2, far = size * (.45 + r() * .75)
      return [Math.cos(a) * far, Math.sin(a) * far] as const
    })
    const x = cx + (r() - .5) * wide, y = cy + (r() - .5) * tall
    // Height rises with the distance from the held edge.
    const lift = (px: number, py: number) => .0012 + curl * Math.max(0, (px * Math.cos(hinge) + py * Math.sin(hinge)) / size * .5 + .5) ** 2
    const points = [[0, 0] as const, ...ring]
    const geometry = new T.BufferGeometry()
    geometry.setAttribute('position', new T.Float32BufferAttribute(points.flatMap(([px, py]) => [x + px, y + py, lift(px, py)]), 3))
    geometry.setAttribute('uv', new T.Float32BufferAttribute(points.flatMap(([px, py]) => [px / .1, py / .1]), 2))
    geometry.setIndex(ring.flatMap((_, i) => [0, i + 1, (i + 1) % 7 + 1]))
    geometry.computeVertexNormals()
    parts[Math.floor(r() * tones.length)].push(geometry)
  }
  parts.forEach((list, i) => {
    if (!list.length) return
    o.add(new T.Mesh(mergeGeometries(list)!, new T.MeshStandardMaterial({ color: tones[i], roughness: .85, side: T.DoubleSide })))
    list.forEach(g => g.dispose())
  })
}

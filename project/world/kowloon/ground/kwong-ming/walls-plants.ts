import * as T from 'three'
import { wire, type XYZ } from '../../../../../engine/objects'

// Potted greenery for the road front's cages: folded leaves and plants on arching stems.
// A pointed leaf of unit length: rounded shoulders, folded along its midrib, the tip curling back.
export const leafBlade = (() => {
  const half = [[0, -.5, 0], [.2, -.34, .05], [.31, -.1, .09], [.27, .16, .07], [.13, .36, .01], [0, .5, -.07]]
  const at: number[] = [], uv: number[] = [], index: number[] = []
  half.forEach(([w, y, z], i) => {
    const spine = -.04 * Math.max(0, y) * 2
    for (const [x, up] of [[-w, z], [0, spine - (i === 5 ? .03 : 0)], [w, z]]) { at.push(x, y, up); uv.push(x + .5, y + .5) }
    if (i) for (const s of [0, 1]) { const p = (i - 1) * 3 + s; index.push(p, p + 1, p + 4, p, p + 4, p + 3) }
  })
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.Float32BufferAttribute(at, 3))
  g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  g.setIndex(index)
  g.computeVertexNormals()
  return g
})()
let greens: T.Material[] | undefined
export const leafFinishes = () => greens ??= ['#44602a', '#5c7434', '#33481e'].map(color => new T.MeshStandardMaterial({ color, emissive: color, emissiveIntensity: .1, roughness: .7, side: T.DoubleSide }))

// A plant in a pot: thin stems arching from the soil, each carrying leaves toward its tip.
export function sprig(o: T.Object3D, r: () => number, x: number, y: number, z: number, leaves: number, tall: number, size: number) {
  const finish = leafFinishes()
  for (let s = 0; s < leaves / 4; s++) {
    const a = r() * 6.3, out = .02 + r() * .08, h = tall * (.5 + r() * .7)
    const path: XYZ[] = [[x, y, z], [x + Math.cos(a) * out * .4, y + h * .7, z + Math.sin(a) * out * .4], [x + Math.cos(a) * out, y + h, z + Math.sin(a) * out]]
    wire(o, path, .0028, '#4a5a28')
    for (let k = 0; k < 4; k++) {
      const leaf = new T.Mesh(leafBlade, finish[(s + k) % 3]), t = .4 + k * .2, at = path[t < .7 ? 1 : 2]
      leaf.position.set(x + (at[0] - x) * t + (r() - .5) * size, y + h * t, z + (at[2] - z) * t + (r() - .5) * size)
      leaf.rotation.set((r() - .5) * 2, r() * 6.3, (r() - .5) * 2.4); leaf.scale.setScalar(size * (.7 + r() * .6)); o.add(leaf)
    }
  }
}

import * as T from 'three'
import { random, rod, type XYZ } from '../../../engine/objects'
import { canvasMap } from '../../../materials/canvas-map'

// Shrubs grown leaf by leaf: tapering wood, forked twice, with cupped leaves set along the twigs.

const skins = new Map<string, T.MeshStandardMaterial>()
function leafSkin(tone: string, vein: string, seed: number) {
  let material = skins.get(tone)
  if (!material) {
    const r = random(seed)
    material = new T.MeshStandardMaterial({ side: T.DoubleSide, roughness: .62, map: canvasMap(64, 64, c => {
      c.fillStyle = tone
      c.fillRect(0, 0, 64, 64)
      for (let i = 0; i < 90; i++) {
        c.fillStyle = r() < .5 ? 'rgba(15,30,8,.14)' : 'rgba(200,215,140,.1)'
        c.fillRect(r() * 64, r() * 64, 2 + r() * 5, 2 + r() * 5)
      }
      c.strokeStyle = vein
      c.globalAlpha = .5
      c.lineWidth = 2
      c.beginPath(); c.moveTo(32, 0); c.lineTo(32, 64); c.stroke()
      c.lineWidth = .8
      for (let y = 6; y < 58; y += 9) for (const s of [-1, 1]) { c.beginPath(); c.moveTo(32, y); c.lineTo(32 + s * 26, y + 13); c.stroke() }
      c.globalAlpha = 1
      // City dust on the upper leaves.
      c.fillStyle = 'rgba(150,135,105,.12)'
      c.fillRect(0, 0, 64, 64)
    }) })
    skins.set(tone, material)
  }
  return material
}

export type Species = { tones: [string, string][], long: number, wide: number }
export const banyan: Species = { tones: [['#3d5c2a', '#8ea05c'], ['#4f7032', '#a2b468'], ['#2f4a26', '#72874c']], long: .082, wide: .046 }
export const hibiscus: Species = { tones: [['#4a6c30', '#98ac62'], ['#63813a', '#b4c272'], ['#8a8438', '#c4b468']], long: .07, wide: .048 }
export const cypress: Species = { tones: [['#2c4734', '#5c7a58'], ['#3b5a40', '#6e8c64']], long: .062, wide: .017 }
export const privet: Species = { tones: [['#567a34', '#a8bc6c'], ['#3f6030', '#90a860']], long: .05, wide: .03 }

// One leaf lies along +Y from its stalk, folded a little on the midrib with its tip curled back.
const blade = (() => {
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.Float32BufferAttribute([
    0, 0, 0, -.46, .3, .11, 0, .34, 0, .46, .3, .11, -.38, .68, .08, 0, .68, -.01, .38, .68, .08, 0, 1, -.12], 3))
  g.setAttribute('uv', new T.Float32BufferAttribute([.5, 0, .04, .3, .5, .34, .96, .3, .12, .68, .5, .68, .88, .68, .5, 1], 2))
  g.setIndex([0, 2, 1, 0, 3, 2, 1, 2, 5, 1, 5, 4, 2, 3, 6, 2, 6, 5, 4, 5, 7, 5, 6, 7])
  g.computeVertexNormals()
  return g
})()

const UP = new T.Vector3(0, 1, 0)

// A crown of leaves filling an ellipsoid round 'at', on limbs that rise from 'from'.
export function crown(p: T.Object3D, species: Species, bark: T.Material, from: XYZ, at: XYZ, wide: number, high: number, twigs: number, seed: number) {
  const r = random(seed), base = new T.Vector3(...from), centre = new T.Vector3(...at)
  const leaves: T.Matrix4[][] = species.tones.map(() => [])
  const q = new T.Quaternion(), roll = new T.Quaternion()
  const limbs = Array.from({ length: 5 }, (_, i) => {
    const a = i * 2.4 + r()
    const end = centre.clone().add(new T.Vector3(Math.cos(a) * wide * .5, (i / 4 - .5) * high * .9, Math.sin(a) * wide * .5))
    const mid = base.clone().lerp(end, .5).add(new T.Vector3((r() - .5) * .08, .04, (r() - .5) * .08))
    rod(p, from, mid.toArray(), .012, bark, 6)
    rod(p, mid.toArray(), end.toArray(), .0075, bark, 5)
    return end
  })
  for (let i = 0; i < twigs; i++) {
    // Spread the twig ends evenly through the crown, more of them near its skin.
    const y = 1 - 2 * (i + .5) / twigs, ringSize = Math.sqrt(1 - y * y), a = i * 2.39996
    const depth = .45 + .6 * Math.sqrt(r())
    const end = centre.clone().add(new T.Vector3(Math.cos(a) * ringSize * wide * depth, y * high * depth, Math.sin(a) * ringSize * wide * depth))
    const start = limbs.reduce((best, l) => l.distanceToSquared(end) < best.distanceToSquared(end) ? l : best)
    rod(p, start.toArray(), end.toArray(), .0028, bark, 4)
    const out = end.clone().sub(centre).normalize()
    for (let k = 0; k < 9; k++) {
      const stalk = start.clone().lerp(end, .5 + k / 16 + r() * .08)
      const face = out.clone().add(new T.Vector3(r() - .5, r() - .55, r() - .5).multiplyScalar(1.9)).normalize()
      q.setFromUnitVectors(UP, face).multiply(roll.setFromAxisAngle(UP, r() * 6.3))
      const size = .7 + r() * .55
      const tone = r() < .06 ? species.tones.length - 1 : Math.floor(r() * Math.max(1, species.tones.length - 1))
      leaves[tone].push(new T.Matrix4().compose(stalk, q, new T.Vector3(species.wide * size, species.long * size, species.long * size * .5)))
    }
  }
  species.tones.forEach(([tone, vein], i) => {
    const material = leafSkin(tone, vein, seed + i)
    for (const matrix of leaves[i]) p.add(new T.Mesh(blade.clone().applyMatrix4(matrix), material))
  })
}

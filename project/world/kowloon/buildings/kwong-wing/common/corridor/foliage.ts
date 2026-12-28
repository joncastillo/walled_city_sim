import * as T from 'three'
import { random } from '../../../../../../../engine/objects'

// A narrow stalk opens into each blade. Older outer leaves hang lower.
export function foliage(seed: number, soilY: number) {
  const r = random(seed)
  const positions: number[] = [], colors: number[] = [], indices: number[] = []
  const across = [-1, -.84, -.36, -.04, 0, .04, .36, .84, 1]
  const dry = new T.Color('#a47b3d')
  for (const [tier, count] of [10, 8, 5].entries()) {
    for (let i = 0; i < count; i++) {
      const angle = (i + tier * .43 + .15 * r()) * Math.PI * 2 / count
      const x = Math.cos(angle), z = Math.sin(angle)
      const root = .042 - .015 * tier
      const start = .29 + .112 * tier + .048 * r()
      const lift = .14 + .066 * tier + r() * .07
      const drop = .135 - .028 * tier + r() * .05
      const width = .023 + .012 * r()
      const twist = r() - .5
      const faded = tier === 0 && r() < .42
      const green = new T.Color('#40572c').lerp(new T.Color('#879346'), r() * .57 + .14 * tier)
      // Turn up against the partition, 100 mm from the centre.
      const reach = Math.min(.177 - tier * .024 + .024 * r(), .079 / Math.max(.1, x))
      const neck = root + .012 + .006 * r()
      const first = positions.length / 3
      for (let row = 0; row <= 22; row++) {
        const t = Math.max(0, (row - 4) / 18)
        const stem = Math.min(1, row / 4)
        const arch = Math.sin(Math.PI * t)
        const radius = root + (neck - root) * stem ** 2 + (reach - neck) * t ** 1.4
        const y = soilY + stem * (start - soilY) + t * (lift - drop * t)
        const half = Math.min(radius * 2.35 / count, .0024 * (1 - t) + width * arch ** .83 + .00015)
        for (const [column, u] of across.entries()) {
          const edge = Math.abs(u)
          const side = u * half * (1 + .05 * Math.sin(13 * t + angle))
          const fold = half * (.31 * edge + twist * u * t + .032 * Math.sin(19 * t) * edge)
          const vein = u === 0 ? .00065 * (1 - t) : 0
          const radial = radius + .0018 * (1 - edge ** 2) * Math.max(0, 1 - t * 6)
          positions.push(x * radial - z * side, y + stem * (fold + vein), z * radial + x * side)
          const color = green.clone().multiplyScalar((.48 + .52 * stem) * (.88 + edge * .16 + r() * .08))
          if (u === 0) color.multiplyScalar(1.55)
          if (faded) color.lerp(dry, T.MathUtils.smoothstep(t + edge * .05, .86, 1))
          colors.push(color.r, color.g, color.b)
          if (column && row) {
            const b = first + row * across.length + column, a = b - across.length
            indices.push(a - 1, a, b, a - 1, b, b - 1)
          }
        }
      }
    }
  }
  const geometry = new T.BufferGeometry()
  geometry.setIndex(indices)
  geometry.setAttribute('position', new T.Float32BufferAttribute(positions, 3))
  geometry.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
  geometry.computeVertexNormals()
  return new T.Mesh(geometry, new T.MeshStandardMaterial({ vertexColors: true, side: T.DoubleSide, roughness: .56 }))
}

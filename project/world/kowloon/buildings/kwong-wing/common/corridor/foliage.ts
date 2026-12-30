import * as T from 'three'
import { random } from '../../../../../../../engine/objects'
import { canvasMap } from '../../../../../../materials/canvas-map'

// The veins run out from the rib and bend towards the tip. Mirror the
// pattern on alternate blades and vary the length sampled by each one.
function leafSkin(seed: number) {
  const r = random(seed)
  const map = canvasMap(128, 512, c => {
    const pixels = c.createImageData(128, 512)
    for (let y = 0; y < 512; y++) {
      for (let x = 0; x < 128; x++) {
        const u = (x - 63.5) / 64, edge = Math.abs(u)
        const phase = y / 35 + edge * (1.3 + edge * 1.8) + .23 * Math.sin(y / 59 + u)
        const vein = Math.abs(phase - Math.round(phase))
        const streak = Math.sin(119 * u + y * .013) + .6 * Math.sin(53 * u - y * .024)
        const cloud = Math.sin(x * .22 + Math.sin(y * .1)) * Math.cos(y * .085 + u * 6)
        const rib = Math.max(0, 1 - edge * 23)
        const grain = 6 * streak + 10 * cloud + (r() - .5) * 19
        const shade = 210 + grain + 30 * rib + 25 * Math.exp(-vein * 22) - 9 * Math.sin(phase * Math.PI * 2)
        const i = (128 * y + x) * 4
        pixels.data[i] = shade + 9 * edge
        pixels.data[i + 1] = shade
        pixels.data[i + 2] = shade - 12 * edge
        pixels.data[i + 3] = 255
      }
    }
    c.putImageData(pixels, 0, 0)
  })
  map.wrapS = map.wrapT = T.ClampToEdgeWrapping
  return map
}

// A narrow stalk opens into each blade. Older outer leaves hang lower.
export function foliage(seed: number, soilY: number) {
  const r = random(seed)
  const positions: number[] = [], colors: number[] = [], indices: number[] = [], uv: number[] = []
  const across = [-1, -.86, -.55, -.22, -.045, 0, .045, .22, .55, .86, 1]
  const dry = new T.Color('#bf8948')
  const rows = 24
  for (const [tier, count] of [10, 8, 5].entries()) {
    for (let i = 0; i < count; i++) {
      const angle = (i + tier * .43 + .25 * r()) * Math.PI * 2 / count
      const x = Math.cos(angle), z = Math.sin(angle)
      const root = .042 - .015 * tier
      const start = .278 + .09 * tier + .084 * r()
      const lift = .147 + .061 * tier + r() * .098
      const drop = .145 - .03 * tier + r() * .063
      const width = .022 + .016 * r()
      const twist = (r() - .5) * 1.35
      const wear = tier === 0 ? r() : 1
      const green = new T.Color('#396034').lerp(new T.Color('#adb952'), r() * .52 + .13 * tier)
      // Turn up against the partition, 100 mm from the centre.
      const reach = Math.min(.143 - tier * .023 + .06 * r(), .078 / Math.max(.1, x))
      const neck = root + .012 + .006 * r()
      const first = positions.length / 3
      const sweep = .015 * (r() - .5)
      const length = .74 + .24 * r()
      for (let row = 0; row <= rows + 4; row++) {
        const t = Math.max(0, (row - 4) / rows)
        const stem = Math.min(1, row / 4)
        const arch = Math.sin(Math.PI * t)
        const radius = root + (neck - root) * stem ** 2 + (reach - neck) * t ** 1.35
        const y = soilY + stem * (start - soilY) + t * (lift - drop * t)
        const limit = radius * 2.25 / count
        const blade = .0024 * (1 - t) + width * arch ** .83 + .00015
        const half = blade / (1 + (blade / limit) ** 6) ** (1 / 6)
        // Bend the cross section perpendicular to the stalk even on upright leaves.
        const slope = Math.atan2(lift - 2 * drop * t, 1.35 * (reach - neck) * t ** .35)
        for (const [column, u] of across.entries()) {
          const edge = Math.abs(u)
          const ripple = Math.sin(t * 27 + angle + u * 2)
          const side = u * half * (1 + .055 * ripple) + sweep * (t ** 2 + .47 * Math.sin(Math.PI * stem))
          const fold = half * (.31 * edge + twist * u * t + .07 * ripple * edge ** 2)
          const vein = u === 0 ? .00065 * (1 - t) : 0
          const relief = fold + vein + .0015 * edge ** 2 * Math.max(0, 1 - t * 6)
          const radial = radius - Math.sin(slope) * relief
          positions.push(x * radial - z * side, y + Math.cos(slope) * relief, z * radial + x * side)
          uv.push(.5 + (i % 2 ? -.5 : .5) * u, .01 + t * length)
          const color = green.clone().multiplyScalar((.42 + .58 * stem) * (.89 + edge * .22 + r() * .08))
          if (u === 0) color.multiplyScalar(1.48)
          if (wear < .42) {
            const tip = t + edge * .04 + ripple * .024 + u * twist * .07
            color.lerp(dry, T.MathUtils.smoothstep(tip, .83 + wear * .36, .97 + wear * .12))
          }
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
  geometry.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  geometry.computeVertexNormals()
  const map = leafSkin(seed)
  return new T.Mesh(geometry, new T.MeshStandardMaterial({
    vertexColors: true, side: T.DoubleSide, roughness: .53, map, bumpMap: map, bumpScale: .00018,
  }))
}

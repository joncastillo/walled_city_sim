import * as T from 'three'
import { random } from '../../../../../../../engine/objects'
import { canvasMap } from '../../../../../../materials/canvas-map'
import { foliage } from './foliage'

const sides = 64
const soilY = .226
const mouth = .078

// Distance along the section keeps the grain the same size over the rolled lip.
function terracotta(seed: number) {
  const profile = [
    [.049, .003], [.054, .0006], [.061, .0006], [.063, .002], [.064, .005],
    [.064, .013], [.0635, .015], [.064, .018], [.0845, .208], [.085, .212],
    [.086, .214], [.092, .215], [.094, .217], [.095, .22], [.095, .245],
    [.0945, .247], [.093, .249], [.09, .25], [.083, .25], [.08, .249],
    [.079, .247], [mouth, soilY],
  ].map(([x, y]) => new T.Vector2(x, y))
  const body = new T.LatheGeometry(profile, sides)
  const { uv } = body.attributes
  const distances = [0]
  for (let j = 1; j < profile.length; j++)
    distances.push(distances[j - 1] + profile[j].distanceTo(profile[j - 1]))
  for (let i = 0; i < uv.count; i++) uv.setY(i, distances[i % profile.length] / distances[profile.length - 1])

  const r = random(seed)
  const map = canvasMap(512, 256, c => {
    const pixels = c.createImageData(512, 256)
    for (let y = 0; y < 256; y++) {
      const v = 1 - (y + .5) / 256
      const line = 3 * Math.sin(v * 290) + r() * 4
      for (let x = 0; x < 512; x++) {
        const a = x * Math.PI / 256
        const wave = Math.sin(3 * a + 9 * v) + .45 * Math.sin(11 * a - v * 22) + .18 * Math.sin(29 * a)
        const grain = r() - .5
        // Damp foot, broken mineral tide mark and a rubbed top edge.
        const level = v - .023 * wave - grain * .014
        const salts = Math.max(0, 1 - Math.abs(level - .19) * 38) * r() * 64
        const foot = .62 + .38 * T.MathUtils.smoothstep(level, .04, .21)
        const inside = 1 - .56 * T.MathUtils.smoothstep(v, .918, 1)
        const rub = Math.max(0, 1 - Math.abs(v - .88) * 31) * (18 + grain * 24)
        const shade = foot * inside * (1 + wave * .055)
        const grit = line + grain * 29 + (r() < .016 ? -34 : 0) + rub
        const i = (y * 512 + x) * 4
        pixels.data[i] = (171 + grit) * shade + salts * .6
        pixels.data[i + 1] = (91 + grit) * shade + salts
        pixels.data[i + 2] = (59 + grit) * shade + salts
        pixels.data[i + 3] = 255
      }
    }
    c.putImageData(pixels, 0, 0)
  })
  return new T.Mesh(body, new T.MeshStandardMaterial({ map, bumpMap: map, bumpScale: .001, roughness: .92 }))
}

// Match the lip's last ring exactly. Leave a level bed beneath each crown.
function earth(seed: number) {
  const r = random(seed)
  const positions = [0, soilY, 0], colors = [.04, .021, .012], indices: number[] = []
  const rings = 26
  for (let j = 1; j <= rings; j++) {
    const radius = mouth * j / rings
    for (let i = 0; i < sides; i++) {
      const a = i * 2 * Math.PI / sides
      const height = j <= 16 || j === rings ? 0 : (r() - .5) * .004
      positions.push(radius * Math.sin(a), soilY + height, radius * Math.cos(a))
      const value = (.35 + r() ** 3 * 1.6) * (j === rings ? .5 : 1)
      colors.push(.073 * value, .037 * value, .017 * value)
      const k = 1 + (j - 1) * sides, left = k + i, right = k + (i + 1) % sides
      if (j === 1) indices.push(0, left, right)
      else indices.push(left - sides, left, right, left - sides, right, right - sides)
    }
  }
  const geometry = new T.BufferGeometry()
  geometry.setIndex(indices)
  geometry.setAttribute('position', new T.Float32BufferAttribute(positions, 3))
  geometry.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
  geometry.computeVertexNormals()
  return new T.Mesh(geometry, new T.MeshStandardMaterial({ vertexColors: true, roughness: 1 }))
}

// At the 1/F door, in metres. Preserve the 95 mm radius used by the walk plan.
export function plant(seed: number) {
  const group = new T.Group()
  group.name = 'Terracotta plant pot'
  group.add(terracotta(seed), earth(seed + 1), foliage(seed, soilY))
  return group
}

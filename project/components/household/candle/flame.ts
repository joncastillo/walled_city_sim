import * as T from 'three'

// Height and radius in mm, colour and density. Leave a dim pocket around the charred wick.
const profile: [number, number, string, number][] = [
  [0, 0, '#294da1', 0],
  [1, 3.4, '#386ce5', .16],
  [3, 5.1, '#568fff', .56],
  [5, 5.8, '#9160a2', .2],
  [7, 6.2, '#ef792a', .5],
  [10, 6.4, '#ffaf42', .96],
  [14, 6.1, '#ffdf8d', 1],
  [19, 5.1, '#ffda71', .94],
  [25, 3.5, '#ffb53c', .78],
  [32, 1.8, '#ff871a', .42],
  [38, .65, '#f34a0b', .15],
  [42, 0, '#dd3906', 0],
]

// Nested contours in one draw. Viewed across the flame the light adds up through the centre,
// while at a grazing angle only the faint outer layers contribute.
function contours() {
  const points: number[] = [], colors: number[] = [], index: number[] = []
  const sides = 16, layers = 18
  for (let layer = 0; layer < layers; layer++) {
    const t = (layer + .5) / layers
    for (const [j, [height, radius, tint, density]] of profile.entries()) {
      const y = height + t * (12 - height) * .45
      const width = radius * (1 - .72 * t)
      const hot = T.MathUtils.smoothstep(height, 5, 14) * (1 - T.MathUtils.smoothstep(height, 18, 33))
      const color = new T.Color(tint).lerp(new T.Color('#fff6d7'), hot * t)
      const strength = density * (1 - T.MathUtils.smoothstep(t, .18, .65) * (1 - T.MathUtils.smoothstep(height, 7, 14)))
      const base = points.length / 3
      for (let i = 0; i < sides; i++) {
        const a = i * Math.PI * 2 / sides
        points.push(.001 * (width * Math.cos(a) + .002 * y * y), .001 * y, .00094 * width * Math.sin(a))
        colors.push(color.r, color.g, color.b, strength * Math.sin(Math.PI * t) * 2.15 / layers)
        if (!j) continue
        const p = base + i, q = base + (i + 1) % sides
        if (j > 1) index.push(p - sides, p, q - sides)
        if (j < profile.length - 1) index.push(q - sides, p, q)
      }
    }
  }
  const geometry = new T.BufferGeometry()
  geometry.setAttribute('position', new T.Float32BufferAttribute(points, 3))
  geometry.setAttribute('color', new T.Float32BufferAttribute(colors, 4))
  geometry.setIndex(index)
  return geometry
}

let shared: T.BufferGeometry | undefined
export function candleFlame() {
  return new T.Mesh(shared ??= contours(), new T.MeshBasicMaterial({
    vertexColors: true, transparent: true, depthWrite: false, blending: T.AdditiveBlending,
  }))
}

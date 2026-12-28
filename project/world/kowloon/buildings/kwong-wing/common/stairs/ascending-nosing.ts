import * as T from 'three'
import { random } from '../../../../../../../engine/objects'
import { tier } from '../../../../../../../engine/quality'

// Keep the three channels of the 1F tread finish. P38 informs the
// grooved edge, but the section and wear here are inferred, in metres.
const inset = .05, radius = .009

export function ascendingNosing(step: T.BoxGeometry, seed: number) {
  // flightTiles reads these trimmed positions for both panels and UVs.
  // Leave the sides square and run the grooves out before either end.
  const { position, normal } = step.attributes
  const { width, depth, height } = step.parameters
  for (let i = 0; i < position.count; i++) {
    if (position.getX(i) >= 0 || position.getY(i) <= 0) continue
    if (normal.getY(i) > .5) position.setX(i, -width / 2 + inset)
    if (normal.getX(i) < -.5) position.setY(i, height / 2 - 2 * radius)
  }

  const low = tier === 'low'
  const r = random(7413 + seed * 67)
  const half = depth / 2
  const cuts = low ? 8 : 24
  const samples = Array.from({ length: cuts + 1 }, (_, i) => depth * i / cuts - half)
  samples.push(-half + .014, half - .014)
  const chips = Array.from({ length: 2 + seed % 3 }, () => ({
    centre: (r() - .5) * (depth - .12), span: .009 + r() * .025, loss: .26 + r() * .52,
  }))
  for (const { centre, span } of chips) {
    for (const t of low ? [-1, 0, 1] : [-1, -.52, -.21, 0, .36, .73, 1]) samples.push(centre + t * span)
  }
  samples.sort((a, b) => a - b)

  const points: number[] = [], colors: number[] = [], uv: number[] = [], faces: number[] = []
  const arc = low ? 6 : 10
  const ends: number[] = []
  let last = -Infinity
  for (const z of samples) {
    if (z - last < .0004) continue
    last = z
    const end = half - Math.abs(z)
    const margin = Math.exp(-end / .045)
    // The ascending mesh turns half a turn. Follow the walking line in flightTiles.
    const wear = Math.exp(-(((z / depth + (16 + 2 * Math.sin(seed)) / 34 - .5) / .24) ** 2))
    const damage = Math.max(0, ...chips.map(c => c.loss * (1 - Math.abs(z - c.centre) / c.span)))
    const chip = Math.sqrt(damage) * (.63 + .35 * r())
    const base = points.length / 3
    function vertex(x: number, y: number, distance: number, shade: number) {
      points.push(x, y, z)
      const tone = shade * (1 - .39 * margin + .09 * wear)
      colors.push(tone, tone, tone * 1.04)
      uv.push(.5 + z / depth, 1 - (32 * seed + 1 + 30 * distance / (inset + Math.PI * radius)) / 256)
    }
    vertex(-inset, 0, 0, .64)
    const groove = .002 * (1 - .38 * wear) * Math.min(1, end / .014)
    for (const x of [-.039, -.0265, -.014]) {
      vertex(x - .003, 0, x + inset - .003, 1.04)
      const grit = .25 + .19 * wear + .12 * r()
      if (low) vertex(x, -groove, x + inset, grit)
      else {
        vertex(x - .0012, -groove, x + inset - .0012, grit)
        vertex(x + .0012, -groove, x + inset + .0012, grit)
      }
      vertex(x + .003, 0, x + inset + .003, 1.04)
    }
    // Loss is greatest on the upper shoulder. Keep both seams fixed.
    if (end < .0001) ends.push(points.length / 3)
    for (let j = 0; j <= arc; j++) {
      const angle = Math.PI * j / arc
      const loss = chip * (.69 + .31 * Math.cos(angle))
      const x = j === arc ? 0 : radius * Math.sin(angle) * (1 - loss - .07 * wear)
      const tint = 1 + loss * (r() * .95 - .62)
      vertex(x, radius * (Math.cos(angle) - 1), inset + radius * angle, tint)
    }
    const stride = points.length / 3 - base
    if (base) for (let i = base; i < base + stride - 1; i++) {
      faces.push(i - stride, i, i + 1, i - stride, i + 1, i - stride + 1)
    }
  }

  // Separate cap normals keep the end cut sharp against the curved face.
  for (const side of [-1, 1]) {
    const base = points.length / 3
    const first = ends[side < 0 ? 0 : 1]
    for (let j = 0; j <= arc; j++) {
      const p = 3 * (first + j)
      points.push(points[p], points[p + 1], points[p + 2])
      colors.push(.58, .56, .54)
      uv.push(.5 + points[p], 1 - (seed * 32 + 16 - points[p + 1] * 700) / 256)
      if (j < 2) continue
      if (side < 0) faces.push(base, base + j - 1, base + j)
      else faces.push(base, base + j, base + j - 1)
    }
  }
  const geometry = new T.BufferGeometry()
  geometry.setAttribute('position', new T.Float32BufferAttribute(points, 3))
  geometry.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
  geometry.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  geometry.setIndex(faces)
  geometry.computeVertexNormals()
  return geometry
}

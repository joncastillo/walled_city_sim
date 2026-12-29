import * as T from 'three'
import { tier } from '../../../../engine/quality'

// Keep the crown over the peg and the stem on the shaft. The return can be
// short and open or curl back towards the hand. Dimensions are in metres.
const returns = [
  { width: .056, end: -.079, curl: .004, grip: .011 },
  { width: .052, end: -.054, curl: -.005, grip: .009 },
  { width: .059, end: -.088, curl: .009, grip: .012 },
  { width: .054, end: -.067, curl: .001, grip: .010 },
]

export function crook(variant: number) {
  const { width, end, curl, grip } = returns[variant % returns.length]
  const low = tier === 'low', sides = low ? 8 : 16, steps = low ? 12 : 28
  const rings: number[][] = []
  function ring(x: number, y: number, angle: number, radius: number) {
    rings.push([x, y, angle, radius])
  }
  ring(0, -.1079, 0, .0106)
  ring(0, -.104, 0, .0112)
  ring(0, -.069, 0, grip)
  const bend = .028
  for (let i = 0; i <= steps; i++) {
    const a = Math.PI * i / steps
    // Ease the extra width into the far side of the bend.
    const f = Math.max(0, 2 * i / steps - 1)
    const x = bend * (1 - Math.cos(a)) + (width - 2 * bend) * f * f * (3 - 2 * f)
    ring(x, -.023 + bend * Math.sin(a), a, T.MathUtils.lerp(grip, .0115, Math.sin(a)))
  }
  const drop = -.023 - end
  for (let i = 1; i <= 6; i++) {
    const t = i / 6
    ring(width - curl * t * t, -.023 - drop * t, Math.PI + Math.atan(2 * curl * t / drop), grip * (1 - .13 * t))
  }
  // Round off the same surface so the grain follows the end without a separate ball.
  const angle = Math.PI + Math.atan(2 * curl / drop)
  for (let i = 1; i <= 5; i++) {
    const a = Math.PI * i / 10, d = grip * .87 * Math.sin(a)
    ring(width - curl + d * Math.sin(angle), end + d * Math.cos(angle), angle, grip * .87 * Math.cos(a))
  }

  const geometry = new T.CylinderGeometry(1, 1, 1, sides, rings.length - 1, true)
  const { position, uv } = geometry.attributes
  let distance = 0
  rings.forEach(([x, y, a, radius], j) => {
    if (j) distance += Math.hypot(x - rings[j - 1][0], y - rings[j - 1][1])
    for (let k = 0; k <= sides; k++) {
      const i = (rings.length - 1 - j) * (sides + 1) + k
      const theta = 2 * Math.PI * k / sides, across = radius * Math.sin(theta)
      position.setXYZ(i, x + across * Math.cos(a), y - across * Math.sin(a), radius * .94 * Math.cos(theta))
      uv.setXY(i, distance / .25, k / sides)
    }
  })
  geometry.computeVertexNormals()
  // Both UV edges meet along the front of the handle.
  const { normal } = geometry.attributes
  for (let i = 0; i < normal.count; i += sides + 1) {
    const n = new T.Vector3().fromBufferAttribute(normal, i)
    n.add(new T.Vector3().fromBufferAttribute(normal, i + sides)).normalize()
    for (const index of [i, i + sides]) normal.setXYZ(index, n.x, n.y, n.z)
  }
  return geometry
}

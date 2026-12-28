import type { Mesh } from 'three'
import { random } from '../../../../../../../engine/objects'
import { face, type Point } from '../../../../../../components/architecture/wall-decay/face'
import { mortar } from '../../../../../../components/architecture/wall-decay/finishes'
import { spall } from '../../../../../../components/architecture/wall-decay'
import { floorY, lot, rearWall } from '../../plan'

// Offset from the inside of the tapered rear wall, height, radius and finish.
export const pipeRuns = [
  [.05, 2.42, .03, '#6c6f68'],
  [.1, 2.34, .022, '#7a5a46'],
  [.04, 2.26, .014, '#2f2f2c'],
  [.06, .2, .025, '#6c6f68'],
] as const

// Inferred mortar packed around the four pipe ends. Keep the bore clear
// even where the pipe axis follows the slight skew of the back wall.
export function northWallWear(panel: Mesh) {
  const left = rearWall(lot.north) - panel.position.x
  const base = floorY(1) - panel.position.y
  const points: number[] = []
  const r = random(317)
  for (const [x, y, radius] of pipeRuns) {
    const rim = Array.from({ length: 24 }, (_, i) => {
      const angle = i * Math.PI / 12
      const at = (extra: number, depth: number): Point => [
        left + x + Math.cos(angle) * (radius + extra),
        base + y + Math.sin(angle) * (radius + extra), depth,
      ]
      return [at(.0015, .002), at(.005, .005 + .004 * r()), at(.009 + .008 * r(), .0007)]
    })
    rim.forEach((a, i) => {
      const b = rim[(i + 1) % rim.length]
      for (let j = 0; j < 2; j++) {
        points.push(...a[j], ...a[j + 1], ...b[j + 1], ...a[j], ...b[j + 1], ...b[j])
      }
    })
  }
  face(panel, '+z').add(points, mortar('#bcb5a2'))

  // Small losses along the damp foot, clear of the lowest pipe and the mosaic.
  for (const [x, y, w, h, seed] of [[.29, .127, .19, .089, 38], [.503, .093, .062, .043, 71], [.21, .239, .048, .034, 19]]) {
    spall(panel, '+z', { u: left + x, v: base + y, w, h, seed, tint: '#b2bca7' }, .004)
  }
}

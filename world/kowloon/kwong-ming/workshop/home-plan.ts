import { halfWidth, laneStart } from './map'

export const front = laneStart + halfWidth
export const partition = front + 3.3
export const back = partition + 3
export const gap = { left: -1.42, right: -0.38 }

// The fictional family opened the partition after moving in.
export const joined = new URLSearchParams(location.search).get('home') !== 'original'
export const furnishings = [
  [-1.92, -0.85, front + 0.22, front + 2.31],
  [0.92, 1.97, front + 1.63, partition - 0.1],
  [0.34, 1.95, back - 1.02, back - 0.12],
]

export function insideHome(x: number, z: number, r: number) {
  if (Math.abs(x) < 0.62 - r && z > front - 0.6 && z < front + 0.6) return true
  if (Math.abs(x) >= 1.93 - r || z <= front + 0.07 + r || z >= back - 0.07 - r) return false
  if (Math.abs(z - partition) < 0.075 + r && (!joined || x < gap.left + r || x > gap.right - r))
    return false
  return !furnishings.some(([a, b, c, d]) => x > a - r && x < b + r && z > c - r && z < d + r)
}

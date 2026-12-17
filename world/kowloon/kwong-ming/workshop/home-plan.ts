import { halfWidth, laneStart } from './map'

export const front = laneStart + halfWidth
export const partition = front + 3.3
export const back = partition + 3
export const gap = { left: -1.42, right: -0.38 }
export const homeSide = 2
export const homeWall = 0.14
export const washroomPlan = {
  front: front + 0.15,
  back: front + 1.67,
  far: 3.63,
  opening: [front + 0.43, front + 1.37],
  pan: { left: 2.96, right: 3.53, front: front + 0.65, back: front + 1.24 },
  bucket: { left: 3.26, right: 3.51, front: front + 1.28, back: front + 1.53 },
}

// The fictional family opened the partition after moving in.
export const joined = new URLSearchParams(location.search).get('home') !== 'original'
export const furnishings = [
  [-1.92, -0.85, front + 0.22, front + 2.31],
  [0.92, 1.97, front + 1.63, partition - 0.1],
  [0.34, 1.95, back - 1.02, back - 0.12],
]

export function insideHome(x: number, z: number, r: number) {
  if (Math.abs(x) < 0.62 - r && z > front - 0.6 && z < front + 0.6) return true
  const side = homeWall / 2
  const { front: near, back: far, opening, pan, bucket } = washroomPlan
  if (x >= homeSide - side - r) {
    const doorway = x <= homeSide + side + r && z > opening[0] + 0.004 + r && z < opening[1] - 0.004 - r
    const washroom = x > homeSide + side && x < washroomPlan.far - r &&
      z > near + 0.049 + r && z < far - r &&
      (x > homeSide + side + r || doorway)
    return (doorway || washroom) && ![pan, bucket].some((item) =>
      x > item.left - r && x < item.right + r && z > item.front - r && z < item.back + r,
    )
  }
  if (x <= -homeSide + side + r || z <= front + side + r || z >= back - side - r) return false
  if (Math.abs(z - partition) < 0.075 + r && (!joined || x < gap.left + r || x > gap.right - r))
    return false
  return !furnishings.some(([a, b, c, d]) => x > a - r && x < b + r && z > c - r && z < d + r)
}

import { insideSalon } from './salon'
import { insideHome } from './home-plan'
import { inStair } from './stair-plan'
import { crossings, crossReach, halfWidth, laneStart, laneEnd } from './map'
export const fixtures = [
  [2.4, 5.47, -1.64, -0.72],
  [4.57, 5.46, -5.3, -1.66],
  [2.55, 4.5, -5.31, -4.46],
  [-1.34, -0.89, -6.7, -5.3],
  [1.02, 1.5, 3.1, 3.95],
]
export function openAt(x: number, z: number, r = 0.21) {
  const lane = Math.abs(x) < 1.31 - r && z > laneEnd - 3 + r && z < laneStart + 0.7 - r
  const junction = crossings.some(
    ({ at }) => Math.abs(z - at.z) < halfWidth - r && Math.abs(x) < crossReach - r,
  )
  const doorway = x > 1 && x < 2 && Math.abs(z + 3) < 0.88 - r
  const shop = x > 1.5 + r && x < 5.5 - r && Math.abs(z + 3) < 2.325 - r
  return (
    (insideSalon(x, z, r) ||
      inStair(x, z, r) ||
      insideHome(x, z, r) ||
      junction ||
      lane ||
      doorway ||
      shop) &&
    !fixtures.some(([a, b, c, d]) => x > a - r && x < b + r && z > c - r && z < d + r)
  )
}

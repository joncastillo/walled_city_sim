import { crossings, halfWidth, laneStart, laneEnd, southDogleg } from './map'
export const fixtures = [
  [2.4, 5.47, -1.64, -0.72],
  [4.57, 5.46, -5.3, -1.66],
  [2.55, 4.5, -5.31, -4.46],
  [-1.34, -0.89, -6.7, -5.3],
  [1.02, 1.5, 3.1, 3.95],
]

function inSouthPassage(x: number, z: number, r: number) {
  const { entry, bend, turn, exit } = southDogleg
  const h = halfWidth - r
  return (Math.abs(x - entry) < h && z > laneStart - h && z < bend + h) ||
    (Math.abs(z - bend) < h && x > turn - h && x < entry + h) ||
    (Math.abs(x - turn) < h && z > bend - h && z < exit - r)
}

export function inAlley(x: number, z: number, r: number) {
  const lane = Math.abs(x) < 1.31 - r && z > laneEnd - halfWidth + r && z < laneStart + 0.7 - r
  const junction = crossings.some(
    ({ at, west, east }) => Math.abs(z - at.z) < halfWidth - r &&
      x > west - (at.z === laneStart ? halfWidth : 0) + r && x < east - r,
  )
  const doorway = x > 1 && x < 2 && Math.abs(z + 3) < 0.88 - r
  const shop = x > 1.5 + r && x < 5.5 - r && Math.abs(z + 3) < 2.325 - r
  return (
    (junction || lane || doorway || shop || inSouthPassage(x, z, r)) &&
    !fixtures.some(([a, b, c, d]) => x > a - r && x < b + r && z > c - r && z < d + r)
  )
}

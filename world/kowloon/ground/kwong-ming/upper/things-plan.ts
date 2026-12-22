// Where the loose furniture added from the panorama drawings stands, for drawing it and for walking round it.
export const sewing = [1.15, 2.35].map(z => ({ x: -7.86, z }))
export const mahjong = { x: -10.1, z: .18 }
export const sideTable = { x: -9.7, z: 2.15 }
// On 2/F. The sewing machines stand in a strip that was already closed to walking.
const blocks = [
  [mahjong.x - .74, mahjong.x + .74, mahjong.z - .74, mahjong.z + .74],
  [sideTable.x - .3, sideTable.x + .3, sideTable.z - .3, sideTable.z + .3],
]
export function inFitting(x: number, z: number, r: number) {
  return blocks.some(([a, b, c, d]) => x > a - r && x < b + r && z > c - r && z < d + r)
}

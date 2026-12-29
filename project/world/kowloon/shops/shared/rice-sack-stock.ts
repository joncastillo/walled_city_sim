import * as T from 'three'
import { riceSack, riceSackCovers, spiltRice } from '../../../../components/retail/bulk/rice-sack'

// Keung's two open sacks, between the glutinous rice barrel and the drinks case, and the grain spilt round them.
// Positions and the spill are inferred: no photograph of this corner is on record.
// Each is [x, z, turn, height, seed].
const sacks = [[5.502, .362, .05, .44, 2], [5.876, .358, -.12, .36, 3]] as const
// The glutinous rice barrel beside them (shop-treats.ts): centre and reach at the foot.
const barrel = [5.12, .29, .188] as const

const covers = sacks.map(([x, z, turn, height, seed]) => {
  const inside = riceSackCovers(height, seed), c = Math.cos(turn), s = Math.sin(turn)
  return (px: number, pz: number) => inside((px - x) * c - (pz - z) * s, (px - x) * s + (pz - z) * c)
})
export const underSack = (x: number, z: number) => covers.some(inside => inside(x, z))

export function riceSackStock(g: T.Group) {
  for (const [x, z, turn, height, seed] of sacks) {
    const sack = riceSack(height, seed)
    sack.position.set(x, 0, z)
    sack.rotation.y = turn
    g.add(sack)
  }
  // The back wall's face is at z .18 and the drinks case stands at x 6.08.
  const clear = (x: number, z: number) => z > .186 && x < 6.07 && Math.hypot(x - barrel[0], z - barrel[1]) > barrel[2]
    // Leave the neighbouring spill under the price card its full ellipse plus room for the grain ends.
    && Math.hypot((x - 5.25) / .224, (z - .52) / .122) > 1 && !underSack(x, z)
  // Thick where the scoop passes over the front of each foot, trodden thin toward the lane.
  g.add(spiltRice([[5.44, .505, .11, .06, 520], [5.69, .46, .09, .12, 380], [5.93, .5, .1, .065, 260],
    [5.52, .57, .3, .18, 190], [5.8, .62, .27, .22, 90]], clear, 7))
}

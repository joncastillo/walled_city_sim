export const projections = [
  {side:-1,z:5.39,width:2.42,depth:.62,height:2.38},
  {side:1,z:-5.66,width:2.34,depth:.65,height:2.1},
  {side:1,z:5.58,width:1.72,depth:.54,height:2.2},
]

// Leave a tiled partition behind the next shutter and turn it into the jamb.
const shutter=projections[1]
export const noodleBay = {
  inner:1.7, rear:5.5, north:-5.325, south:-.675,
  jamb:shutter.z+shutter.width/2+.062,
  thickness:.16,
}

// This wall splits the old workshop into a repair stall and the noodle makers.
export const stallWall = -3

// The noodle workshop fills the lane front from the provisions shop north to its own partition. The repair stall
// moved north of it: repairShift is how far from its model position (noodleBay, stallWall) it now stands, and it
// opens through the next bay, where the folding gate now closes only the south part.
export const workshop = { front: 1.7, rear: 6.9, south: -.675, north: -4.675, partition: -4.8, door: [-3.02, -2.06] }
export const repairShift = -1.74
export const repairDoor = [-6.83, -5.6]

// Furniture of the older rooms in their model positions. The north block reuses those rooms.
export const modelFittings = [
  [4.16, 5.46, -1.5, -.72], [4.62, 5.46, -2.92, -1.82], [2.11, 4.06, -1.57, -.72],
  [2.25, 4.05, -2.94, -2.56], [4.08, 4.6, -2.94, -2.42],
  [2.24, 4.95, -5.32, -4.62], [3.04, 3.36, -4.54, -4.22], [4.96, 5.5, -5.32, -3.06], [4.38, 4.82, -3.28, -3.06],
]

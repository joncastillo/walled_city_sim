import { entrance } from '../wing-on/footprint'
import { crossings, halfWidth, laneStart, laneEnd, seal } from './map'
import { cleared } from './demolish'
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

export const toiletFront = .97
export const toiletZ = -5.15
// The toilet is narrower than it was first built, so that it stops at the north edge of Mei's lot.
export const toiletSpan = .85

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

// How far a wall-hugging hose or rat may stray from the middle, outside the toilet.
export const wallFoot = (side: number, z: number) => side < 0 && Math.abs(z - toiletZ) < .95 ? toiletFront - .08 : 1.25

// Rubbish tipped against the walls.
export const tips = [
  { side: 1, z: 2.86, length: .42, depth: .5 },
]

// The stack of crates against the west wall.
export const westCrate = [-1.34, -.89, -12.9, -12.16]

// The recessed west shop and its fittings stop short of the stair jamb.
export const westRecess = { start: -10.65, end: entrance - .56, door: entrance - 1.73 }
export const warningZ = entrance + .93
export const blockZ = westRecess.start + .34
export const fixtures = [
  westCrate,
  [1.02, 1.5, 3.1, 3.95],
  [-1.37, 1.46, 8.63, 9.14],
  [-1.5,-.7,westRecess.start,westRecess.end],
  [.7,1.5,-10.66,-7.1],
  [.55,1,-8.01,-7.24],
  [2.7,3.89,1.24,1.69],
  [3.02,3.5,1.79,2.32],
  [1.69,4.51,0,.34],
  [-.81,-.51,3.66,3.9],
  [-1.5,-.89,3.54,4],
  [.85,1.2,-4.49,-3.02],
  [.85,1.2,-2.12,-.6],
  [.85,1.5,-.66,.16],
  [.81,1.5,1.1,2.54],
  // The bay north of the workshop is open in its north part, so only its gate and side walls block.
  ...projections.flatMap(({side,z,width,depth},i)=>{
    const edge = side*(1.28-depth), x = [Math.min(side*1.5,edge),Math.max(side*1.5,edge)]
    // The first is flush with the wall and blocks nothing.
    return i===0 ? [] : i===1 ? [[...x,repairDoor[1],z+width/2+.06],[...x,z-width/2-.06,repairDoor[0]]]
      : [[...x,z-width/2-.06,z+width/2+.06]]
  }),
  [1.72,2.47,1.97,2.44],
  [3.97,4.49,2.02,2.41],
  [3.91,4.37,1.47,1.8],
  [1.27,1.59,2.04,2.4],
  // The workshop's partition and south wall, its roller, table, sacks, boxes and three people.
  [1.17,6.9,workshop.partition,workshop.north],
  [1.17,6.9,workshop.south,-.515],
  [2.7,3.8,-4.675,-3.275],
  [3.25,5.25,-2.175,-.675],
  [2.53,3.3,-2.375,-.675],
  [4.8,5.7,-4.675,-3.975],
  [4.25,4.8,-4.675,-3.875],
  [4.1,4.5,-3.395,-2.475],
  [4.8,5.25,-3.225,-2.425],
  [5.7,6.9,-4.675,-.675],
  [1.7,2.6,-1.325,-.675],
  [3.2,3.52,-2.655,-2.375],
  // Basket, sacks and tin along the stall's side of the partition.
  [2.02, 4.1, -5.14, -4.8],
  // Repair bench, stool, televisions and fan.
  ...modelFittings.slice(5).map(([a,b,c,d])=>[a,b,c+repairShift,d+repairShift]),
  ...tips.map(({ side, z, length, depth }) => side > 0
    ? [1.5 - depth * .85, 1.5, z - length / 2, z + length / 2] : [-1.5, -1.5 + depth * .85, z - length / 2, z + length / 2]),
]

export function inCommonToilet(dx:number,dz:number,r:number) {
  if(dx<.14+r) return dx>-.65 && Math.abs(dz)<.39-r
  if(dz>.45-r && dx>1.06-r) return false
  return dx<1.55-r && Math.abs(dz)<.87-r &&
    !(dx>.88-r && Math.abs(dz-.01)<.28+r) && !(dz<-.40+r && dx<1+r)
}

export function inAlley(x: number, z: number, r: number) {
  // The current shop owns its doorway and jambs. Keep the lane open up to its wall.
  const shopFront = z > cleared.north && z < cleared.south
  if (shopFront && x <= cleared.front + r) return false
  const westEdge = Math.abs(z-toiletZ)<toiletSpan+r ? toiletFront : shopFront ? -cleared.front : 1.31
  const lane = x > -westEdge+r && x < 1.31-r && z > laneEnd - halfWidth + r && z < laneStart + 0.7 - r
  const junction = crossings.some(
    ({ at, stop, east }) => Math.abs(z - at.z) < halfWidth - r &&
      x > stop + r && x < Math.min(east, seal) - r,
  )
  // The workshop door through the frontage, and the repair stall's way in through the bay.
  const through = ([from, to]: number[], west: number) => x > west && x < 2 && z > from + r && z < to - r
  const doorway = through(workshop.door, .9) || through(repairDoor, .7)
  const stockAisle = x>3.9 && x<5.98-r && z>.48+r && z<1.29-r
  const provisions = stockAisle || (x>1 && x<2.1 && z>.178+r && z<1.068-r) ||
    (x>1.17+r && x<4.38-r && z>.04+r && z<2.41-r)
  const shop = z > workshop.north+r && z < workshop.south-r && x > 1.17+r && x < workshop.rear-r
    || z > noodleBay.north+repairShift+r && z < workshop.partition-r && x > noodleBay.inner+r && x < noodleBay.rear-r
  // Into the light well, where the ground-floor common toilet stood.
  const passage = x > -2.9 && x < r+.05-toiletFront && Math.abs(z-toiletZ) < .9*toiletSpan-r
  return (
    (passage || junction || lane || doorway || provisions || shop) &&
    !fixtures.some(([a, b, c, d]) => x > a - r && x < b + r && z > c - r && z < d + r)
  )
}

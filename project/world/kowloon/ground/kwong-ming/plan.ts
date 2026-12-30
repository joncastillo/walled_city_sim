import { entrance, inWellEntry, northEdge, wellEntry } from '../../buildings/kwong-wing/site'
import { crossings, halfWidth, laneStart, laneEnd, seal } from '../../survey/map'
import { cleared } from './demolish'
import { projections, noodleBay, workshop, repairDoor, repairShift, modelFittings } from '../../shops/shared/workshop-plan'
export * from '../../shops/shared/workshop-plan'

export const wellZ = (wellEntry.north + wellEntry.south) / 2
const wellSpan = (wellEntry.south - wellEntry.north) / 2
export const wellFront = -wellEntry.east

// How far a wall-hugging hose or rat may stray from the middle of the lane.
export const wallFoot = (side: number, z: number) => side < 0 && Math.abs(z - wellZ) < wellSpan ? wellFront - .08 : 1.25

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
  // Retained gate and stacked materials, parked against the returns.
  [-5.08,-2.72,8.82,9.13],
  [-5.5,-1.86,-20.57,-19.13],
  // The cut drum and bags, and the heap further on, by the west wall (alley-six.ts).
  [-1.5,-1.09,-13.95,-13.05],
  [-1.5,-1.2,-17.3,-16.7],
  // The fallen roof sheet against the west wall (fallen-services.ts).
  [-1.5, -.92, 4.96, 6.1],
  [1.02, 1.5, 3.1, 3.95],
  [-1.37, 1.46, 8.63, 9.14],
  // The wire basket beside the can that fills at the standpipe.
  [1.42, 1.83, 8.72, 9.14],
  [-1.5,-.7,westRecess.start,westRecess.end],
  [.7,1.5,-10.66,-7.1],
  [.55,1,-8.01,-7.24],
  [2.7,3.89,1.24,1.69],
  [3.02,3.5,1.79,2.32],
  [1.69,4.51,0,.34],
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
  const westEdge = Math.abs(z-wellZ)<wellSpan+r ? wellFront : shopFront ? -cleared.front : 1.31
  const lane = x > -westEdge+r && x < 1.31-r && z > laneEnd - halfWidth + r && z < laneStart + 0.7 - r
  const junction = crossings.some(
    ({ at, west, east }) => Math.abs(z - at.z) < halfWidth - r &&
      x > west + r && x < Math.min(east, seal) - r &&
      (at.z === laneStart || x > -1.55 + r || z < northEdge(x) - r),
  )
  // The workshop door through the frontage, and the repair stall's way in through the bay.
  const through = ([from, to]: number[], west: number) => x > west && x < 2 && z > from + r && z < to - r
  const doorway = through(workshop.door, .9) || through(repairDoor, .7)
  const stockAisle = x>3.9 && x<5.98-r && z>.48+r && z<1.29-r
  const provisions = stockAisle || (x>1 && x<2.1 && z>.178+r && z<1.068-r) ||
    (x>1.17+r && x<4.38-r && z>.04+r && z<2.41-r)
  const shop = z > workshop.north+r && z < workshop.south-r && x > 1.17+r && x < workshop.rear-r
    || z > noodleBay.north+repairShift+r && z < workshop.partition-r && x > noodleBay.inner+r && x < noodleBay.rear-r
  const passage = inWellEntry(x,z,r)
  return (
    (passage || junction || lane || doorway || provisions || shop) &&
    !fixtures.some(([a, b, c, d]) => x > a - r && x < b + r && z > c - r && z < d + r)
  )
}

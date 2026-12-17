import { crossings, halfWidth, laneStart, laneEnd } from './map'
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
export const toiletZ = -5

// How far a wall-hugging hose or rat may stray from the middle, outside the toilet.
export const wallFoot = (side: number, z: number) => side < 0 && Math.abs(z - toiletZ) < 1.1 ? toiletFront - .08 : 1.25

// Rubbish tipped against the walls.
export const tips = [
  { side: 1, z: 7.18, length: .98, depth: .8 },
  { side: 1, z: 2.86, length: .42, depth: .5 },
]

export const fixtures = [
  [4.16, 5.46, -1.5, -.72],
  [4.62, 5.46, -2.92, -1.82],
  [2.11, 4.06, -1.57, -.72],
  [-1.34, -.89, -6.88, -6.14],
  [1.02, 1.5, 3.1, 3.95],
  [-1.37, 1.46, 8.63, 9.14],
  [-1.5,-.7,-10.65,-7.08],
  [.7,1.5,-10.66,-7.1],
  [.55,1,-8.01,-7.24],
  [2.7,3.89,1.24,1.69],
  [3.02,3.5,1.79,2.32],
  [1.69,4.51,0,.34],
  [-.81,-.51,3.66,3.9],
  [-1.7,-.85,-2.1,-1.67],
  [-1.7,-.85,-.53,-.1],
  [-1.5,-.79,-3.99,-2.1],
  [-1.5,-.89,0,2.43],
  [-1.5,-.89,3.54,4],
  [.85,1.5,-4.49,-3.78],
  [.85,1.5,-2.12,.16],
  [.81,1.5,1.1,2.54],
  ...projections.map(({side,z,width,depth})=>{
    const edge = side*(1.28-depth)
    return [Math.min(side*1.5,edge),Math.max(side*1.5,edge),z-width/2-.06,z+width/2+.06]
  }),
  [1.72,2.47,1.97,2.44],
  [3.97,4.49,2.02,2.41],
  [3.91,4.37,1.47,1.8],
  [1.27,1.59,2.04,2.4],
  // Dividing wall, flour bags, steamer, repair bench, stool, televisions and fans.
  [.95,5.5,stallWall-.06,stallWall+.06],
  [.9,1.2,stallWall-.12,stallWall+.12],
  [.88,1,-2.88,-2.68],
  [2.25,4.05,-2.94,-2.56],
  [4.08,4.6,-2.94,-2.42],
  [2.24,4.95,-5.32,-4.62],
  [3.04,3.36,-4.54,-4.22],
  [4.96,5.5,-5.32,-3.06],
  [4.38,4.82,-3.28,-3.06],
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
  const westEdge = Math.abs(z-toiletZ)<1+r ? toiletFront : 1.31
  const lane = x > -westEdge+r && x < 1.31-r && z > laneEnd - halfWidth + r && z < laneStart + 0.7 - r
  const junction = crossings.some(
    ({ at, west, east }) => Math.abs(z - at.z) < halfWidth - r &&
      x > west + r && x < east - r,
  )
  const doorway = x > 1 && x < 2 && Math.abs(z + 3) < 0.88 - r
  const stockAisle = x>3.9 && x<5.98-r && z>.48+r && z<1.29-r
  const provisions = stockAisle || (x>1 && x<2.1 && z>.178+r && z<1.068-r) ||
    (x>1.17+r && x<4.38-r && z>.04+r && z<2.41-r)
  const bay=noodleBay
  const shop = x > bay.inner+r && x < bay.rear-r && z>bay.north+r && z<bay.south-r
  return (
    (inCommonToilet(-x-toiletFront,z-toiletZ,r) || junction || lane || doorway || provisions || shop) &&
    !fixtures.some(([a, b, c, d]) => x > a - r && x < b + r && z > c - r && z < d + r)
  )
}

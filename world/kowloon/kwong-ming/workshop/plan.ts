import { crossings, halfWidth, laneStart, laneEnd } from './map'
export const projections = [
  {side:-1,z:5.39,width:2.42,depth:.62,height:2.38},
  {side:1,z:-5.66,width:2.34,depth:.65,height:2.1},
  {side:-1,z:-4.58,width:1.08,depth:.54,height:2.2},
]

// Side, start and end along the lane, clear distance to the centreline.
export const shopReturns = [
  [-1,-3.96,-2.14,.97],
  [-1,.24,2.35,.78],
  [-1,3.6,3.97,.81],
  [1,-4.43,-3.82,.82],
  [1,-2.18,.01,.78],
  [1,1.16,2.38,.84],
  [1,2.43,3.02,.83],
  [1,4.03,4.74,.77],
]
export const fixtures = [
  [2.4, 5.47, -1.64, -0.72],
  [4.57, 5.46, -5.3, -1.66],
  [2.55, 4.5, -5.31, -4.46],
  [-1.34, -0.89, -6.7, -5.3],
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
  ...shopReturns.map(([side,a,b,edge])=>[side<0?-1.5:edge,side<0?-edge:1.5,a,b]),
  ...projections.map(({side,z,width,depth})=>{
    const edge = side*(1.28-depth)
    return [Math.min(side*1.5,edge),Math.max(side*1.5,edge),z-width/2-.06,z+width/2+.06]
  }),
]

export function inCommonToilet(dx:number,dz:number,r:number) {
  if(dx<.14+r) return dx>-.65 && Math.abs(dz)<.39-r
  if(dz>.45-r && dx>1.06-r) return false
  return dx<1.55-r && Math.abs(dz)<.87-r &&
    !(dx>.88-r && Math.abs(dz-.01)<.28+r) && !(dz<-.40+r && dx<1+r)
}

export function inAlley(x: number, z: number, r: number) {
  const lane = Math.abs(x) < 1.31 - r && z > laneEnd - halfWidth + r && z < laneStart + 0.7 - r
  const junction = crossings.some(
    ({ at, west, east }) => Math.abs(z - at.z) < halfWidth - r &&
      x > west + r && x < east - r,
  )
  const doorway = x > 1 && x < 2 && Math.abs(z + 3) < 0.88 - r
  const washroom = (x>3.9 && x<6.02-r && z>.39+r && z<1.3-r) ||
    (x>5.25+r && x<6.18-r && z>.39+r && z<1.62-r && !(x<5.75+r && z>1.19-r))
  const provisions = washroom || (x>1 && x<2.1 && z>.178+r && z<1.068-r) ||
    (x>1.72+r && x<4.38-r && z>.04+r && z<2.41-r)
  const shop = x > 1.5 + r && x < 5.5 - r && Math.abs(z + 3) < 2.325 - r
  return (
    (inCommonToilet(x-1.5,z-5.66,r) || junction || lane || doorway || provisions || shop) &&
    !fixtures.some(([a, b, c, d]) => x > a - r && x < b + r && z > c - r && z < d + r)
  )
}

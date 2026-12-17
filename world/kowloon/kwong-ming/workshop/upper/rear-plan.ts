import { extension, flat, hall, partition } from './plan'

const small = { left: extension[0], right: extension[1], door: -11.54 }
const wide = { left: flat[0], right: flat[1], door: -9.12 }
export const rearRooms = [[wide], [], [], [wide], [small, wide]]

export function rearRoute(level: number, x: number, z: number, r: number) {
  return rearRooms[level].some(({left,right,door}) => {
    if (z >= hall[0]-partition-r) return Math.abs(x-door)<.42-r
    if (x<=left+r || x>=right-r || z<=flat[2]+r) return false
    if(level===3) {
      if(x<left+2.10+r && z< -4.06+r) return false
      if(x>right-.53-r && z> -4.07-r) return false
      if(x<left+.5+r && z> -3.82-r) return false
    } else if (x<left+.82+r && z< -3.55+r) return false
    return !(x>right-.48-r && z< -5.04+r)
  })
}

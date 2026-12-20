import { floors } from './floor-data'
import { rearRoute } from './rear-plan'
import { firstY, hall, nextFlight, partition } from './plan'
import { inFitting } from './things-plan'

export const pitch = nextFlight.steps * nextFlight.rise
export const rowStart = nextFlight.start
export const rowEnd = -7.42
export const corridorEdge = -.82
export const roomFront = corridorEdge + partition
export const extraDepth = 1
export const roomBack = 3.39+extraDepth
export const roomWidth = (rowEnd-rowStart)/2
export const transfer = .42
const bayWidth = (rowEnd-rowStart)/3
export const thirdDivider = rowStart+2*bayWidth-transfer
export const halfDoor = .45

export const sharedLevels = floors.flatMap((floor,i)=>floor.sharedToilet ? [i] : [])
export function hasSharedToilet(y:number) {
  return sharedLevels.some(i=>Math.abs(y-firstY-i*pitch)<.24)
}

export function householdFloor(y: number) {
  return Math.max(0, Math.min(4, Math.round((y-firstY)/pitch)))
}

export function household(level: number, bay: number) {
  const base = level<2 ? roomWidth : bayWidth
  const left = level===2 && bay===2 ? thirdDivider : rowStart+bay*base
  const right = level===2 && bay===1 ? thirdDivider : rowStart+(bay+1)*base
  const width=right-left, x=(left+right)/2
  const side = level===2 && bay===0 ? -1 : (level+bay)%2 ? -1 : 1
  const door = x - side*(level<2 ? .31 : level===2 && bay===0 ? .39 : .264)
  const bed = x + side*.345 + (level===2 && bay===2 ? transfer/2 : 0)
  return { x, door, bed, width, privatePan:floors[level].privateToilets.includes(bay), desk: x-side*.381, y: firstY+level*pitch, side }
}

export function residentialRoute(x: number, z: number, r: number, y: number) {
  const level = householdFloor(y)
  if (Math.abs(y-firstY-level*pitch) > .24 || x < rowStart || x >= rowEnd-r) return false
  if (z <= hall[0]+r) return rearRoute(level,x,z,r)
  if (z < corridorEdge-r) return true
  const bay=level===2 && x>=thirdDivider ? 2 : Math.floor((x-rowStart)*(level<2 ? 2 : 3)/(rowEnd-rowStart))
  const room = household(level,bay)
  if(level===2 && x<thirdDivider){
    if(z<=roomFront+r) return Math.abs(x-household(2,0).door)<halfDoor-r-.02
    if(z>=roomBack-r || x<rowStart+.14+r || x>thirdDivider-.075-r) return false
    if(x< -11.84+r || x> -9.91-transfer-r) return false
    if(z>1.85-r && z<2.89+r && x> -11.17-r) return false
    return true
  }
  if (z >= corridorEdge-r && z <= roomFront+r) return Math.abs(x-room.door) < halfDoor-r-.02
  if (z < roomFront+r || z >= roomBack-r || (x<rowStart+.14+r && !(level===1 && z>.08+r && z<2.08-r)) || x>rowEnd-.14-r) return false
  if (level===1) {
    if (inFitting(x,z,r)) return false
    if (x > rowEnd-.96-r && z>.465-r && z<3.06+r) return false
    if (x>rowStart+roomWidth-.01-r && z>roomBack-.53-r) return false
    return !(x<rowStart+2.33+r && x>rowStart+.32-r && z>2.65-r && z<3.66+r)
  }
  if (Math.abs(x-room.x) >= room.width/2-.075-r) return false
  if (level===0) return z < 2.45+extraDepth-r
  if(level===2 && x<thirdDivider+.52+r && z>.48-r && z<2.82+r) return false
  if (Math.abs(x-room.bed)<.38+r && z>-.63-r && z<3.22+r) return false
  if (room.privatePan && (x-room.x)*room.side>-.03-r && z>3.25-r) return false
  return room.privatePan || !(Math.abs(x-room.desk)<.349+r && z>2.7+extraDepth-r)
}

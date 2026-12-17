import { rearRoute } from './rear-plan'
import { firstY, hall, nextFlight, partition } from './plan'

export const pitch = nextFlight.steps * nextFlight.rise
export const rowStart = nextFlight.start
export const rowEnd = -7.42
export const corridorEdge = -.82
export const roomFront = corridorEdge + partition
export const extraDepth = 1
export const roomBack = 3.39+extraDepth
export const roomWidth = (rowEnd-rowStart)/2
export const halfDoor = .45

export function householdFloor(y: number) {
  return Math.max(0, Math.min(4, Math.round((y-firstY)/pitch)))
}

export function household(level: number, bay: number) {
  const width = level<2 ? roomWidth : (rowEnd-rowStart)/3
  const x = rowStart + (bay+.5)*width
  const side = (level+bay)%2 ? -1 : 1
  const door = x - side*(level<2 ? .31 : .264)
  const bed = x + side*.345
  return { x, door, bed, width, privatePan:level>=2 && bay===level%3, desk: x-side*.381, y: firstY+level*pitch, side }
}

export function residentialRoute(x: number, z: number, r: number, y: number) {
  const level = householdFloor(y)
  if (Math.abs(y-firstY-level*pitch) > .24 || x < rowStart || x >= rowEnd-r) return false
  if (z <= hall[0]+r) return rearRoute(level,x,z,r)
  if (z < corridorEdge-r) return true
  const room = household(level, Math.floor((x-rowStart)*(level<2 ? 2 : 3)/(rowEnd-rowStart)))
  if (z >= corridorEdge-r && z <= roomFront+r) return Math.abs(x-room.door) < halfDoor-r-.02
  if (z < roomFront+r || z >= roomBack-r || (x<rowStart+.14+r && !(level===1 && z>.08+r && z<2.08-r)) || x>rowEnd-.14-r) return false
  if (level===1) {
    if (x > rowEnd-.96-r && z>.465-r && z<3.06+r) return false
    if (x>rowStart+roomWidth-.01-r && z>roomBack-.53-r) return false
    return !(x<rowStart+2.33+r && x>rowStart+.32-r && z>2.65-r && z<3.66+r)
  }
  if (Math.abs(x-room.x) >= room.width/2-.075-r) return false
  if (level===0) return z < 2.45+extraDepth-r
  if (Math.abs(x-room.bed)<.38+r && z>-.63-r && z<3.22+r) return false
  if (room.privatePan && (x-room.x)*room.side>-.03-r && z>3.25-r) return false
  return room.privatePan || !(Math.abs(x-room.desk)<.349+r && z>2.7+extraDepth-r)
}

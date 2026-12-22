import type { Object3D } from 'three'
import { halfWidth, laneStart, local } from '../../kwong-ming/workshop/map'

// Resident drawing. The last shop row has its own local x axis, down the lane.
export const street = { west: 9, east: 24.3, north: 5.1, south: 8.3 }
export const mid = (street.north + street.south) / 2
const elbow = local([789,451]), start = local([798,454]), end = local([842,489])
export const yaw = -Math.atan2(end.z-start.z, end.x-start.x)
const c = Math.cos(yaw), s = Math.sin(yaw)
export const slope = (elbow.z-laneStart)/(elbow.x-1.5)
export const bend = (x: number) => Math.max(0,x-1.5)*slope
export function streetPoint(x: number, z: number) {
  return { x: start.x + c*(x-street.west) + s*(z-mid), z: start.z - s*(x-street.west) + c*(z-mid) }
}
export function streetLocal(x: number, z: number) {
  return { x: street.west + c*(x-start.x) - s*(z-start.z), z: mid + s*(x-start.x) + c*(z-start.z) }
}
export function align(o: Object3D) {
  const p = streetPoint(o.position.x,o.position.z)
  o.position.set(p.x,o.position.y,p.z)
  o.rotation.y += yaw
}

export const turn = (side: number) => [
  { x: street.west, z: laneStart + bend(street.west) + side*halfWidth },
  { x: elbow.x, z: elbow.z + side*halfWidth },
  streetPoint(street.west,mid+side*halfWidth),
]
const left = turn(-1), right = turn(1)
export const corners = [...left, ...right.slice().reverse()]
const pieces = [0,1].map(i => [left[i],left[i+1],right[i+1],right[i]])
export function inTurn(x: number,z: number,r: number) {
  return pieces.some(poly => poly.every((a,i) => {
    const b=poly[(i+1)%4], dx=b.x-a.x, dz=b.z-a.z
    // Only the two sides are walls. Overlap the open ends slightly.
    const gap = i%2 ? -.01 : r
    return dx*(z-a.z)-dz*(x-a.x) >= gap*Math.hypot(dx,dz)
  }))
}

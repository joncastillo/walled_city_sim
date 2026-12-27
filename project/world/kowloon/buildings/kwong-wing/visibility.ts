import { light } from '../../../../../engine/objects'
import { registerRoom } from '../../../../../engine/batch-visibility'
import { opening as crossing } from '../../../../components/architecture/workshop-link'
import * as T from 'three'
import { bays, corridor, doorZ, floorY, lot, streetWindow, stair, top } from './plan'

const point = (x: number, y: number, z: number) => new T.Vector3(x,y,z)
const box = (a: T.Vector3, b: T.Vector3) => new T.Box3(a,b)

export function registerWing(scene: T.Scene) {
  // Low spill for the unbaked gate, curved grip and pipework.
  light(scene, [-2.66,2.49,-7.6], "#dff8ea", 3.8, 3.4)
  light(scene, [-6.65,4.56,-6.88], "#ffebc7", 5.2, 3.8)
  const x = lot.west, end = stair.end, z = stair.inner, south = lot.south
  const bottom = floorY(1), roof = floorY(top)
  // Keep the corridor, stair openings and bridge visible through the shaft.
  const bridge = floorY(crossing.floor)
  registerRoom(scene, box(point(x,bottom,z),point(end,roof,south)), [
    box(point(x,bottom,z),point(stair.landing,roof,z)),
    box(point(crossing.from,bridge,south),point(crossing.to,bridge+crossing.head,south)),
    ...[bottom,roof].map(y=>box(point(stair.landing,y,z),point(end,y,south)))
  ])
  for (let n=1; n<top-1; n++) {
    const y = floorY(n), ceiling = floorY(n+1)-.2
    for (const [i,[north,south]] of bays.entries()) {
      const door = doorZ(i), {mid,width,sill,head} = streetWindow(n,i)
      registerRoom(scene, box(point(corridor,y,north),point(lot.east,ceiling,south)), [
        box(point(corridor,y,door-.48),point(corridor,y+2.1,door+.48)),
        box(point(lot.east,sill-.04,mid-width/2-.04),point(lot.east,head+.04,mid+width/2+.04))
      ])
    }
  }
}

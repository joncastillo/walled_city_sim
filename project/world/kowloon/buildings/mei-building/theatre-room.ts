// Where the 7/F operating room is, in building coordinates: the side home's rectangle and, north of it, the corner
// behind the stair, which stands open to it for the attic ladder.
import * as T from 'three'
import { floorPlan, rect } from './layout'
import { floorY, toilets } from './plan'
import { alcove } from './rooms/alcove'

export function theatreRoom() {
  const rooms = floorPlan(7).filter(p => p.name === 'Operating room')
  const side = rooms.find(p => p.room !== alcove), corner = rooms.find(p => p.room === alcove)
  if (!side || !corner) return
  const main = rect(side), back = rect(corner), floor = floorY(7), ceiling = floorY(8) - .2
  return {
    main, back, floor, ceiling, washroom: toilets[0],
    bounds: new T.Box3(new T.Vector3(main.west, floor - .2, back.north), new T.Vector3(main.east, ceiling + .2, main.south)),
  }
}

export const glsl = (v: number) => v.toFixed(3)

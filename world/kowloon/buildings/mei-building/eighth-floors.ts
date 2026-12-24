// The floors of the two homes on 8/F, laid over the bare cement: red quarry tiles in the altar room and a printed
// sheet flooring at the old resident's. Both are inferred; no photo shows these rooms. Added after the light is
// baked, as the fittings are.
import type * as T from 'three'
import { floorCovering, type Area, type Floor } from './flat-shell'
import { floorPlan } from './layout'
import { floorY, toilets } from './plan'
import { altarRoom } from './rooms/altar-room'
import { oldResidentsRoom } from './rooms/old-residents-room'

// In each room's own metres. The path runs from the door to where the household goes most.
const floors: [string, typeof toilets[number], Floor][] = [
  [altarRoom.name, toilets[1], {
    kind: 'tiles', seed: 811, colours: ['#a9563f', '#9b4a37'],
    // Door to the kneeling places and the offering tables, where candle wax and incense ash have fallen.
    path: [[.65, .1], [1.1, .8], [1.7, 1.35], [2.3, 1.4], [2.7, 2.4]],
    spills: [[1.45, 2.2, .12, '#8c1610'], [2.75, 2.2, .14, '#8c1610'], [2.2, .75, .3, '#b9b2a2']],
  }],
  [oldResidentsRoom.name, toilets[0], {
    kind: 'lino', seed: 823, colours: ['#c4b08a', '#8f9c84'],
    // Door to the table, the stove and the wash room.
    path: [[3.15, .78], [2.2, 1.15], [1.85, 2.3], [2.2, 3.4], [2.7, 3.75]],
    spills: [[1.35, 2.3, .3, '#4a2a0c'], [2.75, 1.75, .25, '#3a2606'], [2.65, 3.7, .25, '#2a2a20']],
  }],
]

export function eighthFloors(g: T.Object3D) {
  const rooms = floorPlan(8)
  for (const [name, wash, floor] of floors) {
    const placed = rooms.find(p => p.name === name)!, { width, depth } = placed.room
    // Everything but the wash room in one of the south corners.
    const north = wash.north - placed.z, from = wash.west - placed.x, to = wash.east - placed.x
    const area: Area = { size: [width, depth], rects: [[0, width, 0, north],
      from < .01 ? [to, width, north, depth] : [0, from, north, depth]] }
    const own = g.clone(false)
    own.position.set(placed.x, floorY(8), placed.z)
    floorCovering(own, area, floor)
    g.add(own)
  }
}

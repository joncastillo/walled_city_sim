// The walls and partitions of the 7/F operating room: aged paint above the tiles. No photo shows the room, so the
// colour is a period analogue.
import * as T from 'three'
import { paintedRoom, type RoomPaint } from '../../../../components/architecture/room-paint'
import { floorPlan, rect } from './layout'
import { floorY } from './plan'
import { alcove } from './rooms/alcove'

/** Paints the wall meshes that face into the room and returns the new finishes, for the tiled dado to go over. */
export function paintTheatreWalls(building: T.Object3D, walls: T.Material[]) {
  const plan = floorPlan(7), floor = floorY(7), ceiling = floorY(8) - .2
  const area = (p: (typeof plan)[number]): [number, number, number, number] => { const a = rect(p); return [a.west, a.east, a.north, a.south] }
  const theatre = plan.filter(p => p.name === 'Operating room')
  const main = theatre.find(p => p.room !== alcove), ladder = theatre.find(p => p.room === alcove)
  if (!main || !ladder) return []
  const t = rect(main), corner = area(ladder)
  corner[3] = t.north + .1
  const paints: RoomPaint[] = [
    { areas: [area(main), corner], floor, ceiling, upper: '#aaa78f', leaks: [[t.west, t.north + 2.2], [t.west + 1.9, t.south], [t.west + .1, t.north - 1.6]] },
  ]
  const made: T.Material[] = []
  const rooms = paints.map(({ areas }) => areas.map(([w, e, n, s]) => new T.Box3(new T.Vector3(w, floor, n), new T.Vector3(e, ceiling, s))))
  const box = new T.Box3()
  for (const o of building.children) {
    if (!(o instanceof T.Mesh) || !walls.includes(o.material as T.Material)) continue
    box.setFromObject(o)
    let finish = o.material as T.Material
    for (const [i, paint] of paints.entries()) if (rooms[i].some(room => room.intersectsBox(box))) finish = paintedRoom(finish, paint)
    if (finish !== o.material) { o.material = finish; if (!made.includes(finish)) made.push(finish) }
  }
  return made
}

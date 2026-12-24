// The walls and partitions of the 7/F clinic and operating room: aged paint inside both rooms, and timber casings
// round their two doorways. No photo shows either room, so the colours are period analogues.
import * as T from 'three'
import { paintedRoom, type RoomPaint } from '../../../../components/architecture/room-paint'
import { casingPaint, doorCasing } from '../../../../components/architecture/door-casing'
import { doorway, floorPlan, rect } from './layout'
import { floorY } from './plan'
import { alcove } from './rooms/alcove'
import { doorHead } from './rooms/module'

const floorSeven = () => floorPlan(7)

/** Paints the wall meshes that face into either room and returns the new finishes, for the tiled dado to go over. */
export function paintClinicWalls(building: T.Object3D, walls: T.Material[]) {
  const plan = floorSeven(), floor = floorY(7), ceiling = floorY(8) - .2
  const area = (p: (typeof plan)[number]): [number, number, number, number] => { const a = rect(p); return [a.west, a.east, a.north, a.south] }
  const theatre = plan.filter(p => p.name === 'Operating room'), surgery = plan.find(p => p.name === 'Clinic')
  const main = theatre.find(p => p.room !== alcove), ladder = theatre.find(p => p.room === alcove)
  if (!main || !ladder || !surgery) return []
  const t = rect(main), c = rect(surgery), corner = area(ladder)
  corner[3] = t.north + .1
  const paints: RoomPaint[] = [
    { areas: [area(main), corner], floor, ceiling, upper: '#aaa78f', leaks: [[t.west, t.north + 2.2], [t.west + 1.9, t.south], [t.west + .1, t.north - 1.6]] },
    { areas: [area(surgery)], floor, ceiling, upper: '#b4a67f', dado: { colour: '#5b7270', height: 1.22 }, leaks: [[c.east, c.south - .5], [c.west + 1.1, c.north]] },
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

export function clinicDoorways(building: T.Object3D) {
  const floor = floorY(7)
  const trim = casingPaint('#465c50', floor), sill = new T.MeshStandardMaterial({ color: '#4a3a28', roughness: .55, metalness: .25 })
  for (const p of floorSeven()) {
    if (p.wall !== 'door' || (p.name !== 'Clinic' && p.name !== 'Operating room')) continue
    const d = doorway(p)
    const casing = doorCasing(d.along === 'x'
      ? { along: 'x', from: d.west, to: d.east, near: d.north, far: d.south, floor, head: doorHead }
      : { along: 'z', from: d.north, to: d.south, near: d.west, far: d.east, floor, head: doorHead }, trim, sill)
    casing.userData.storey = 7
    casing.traverse(o => { o.userData.excludeFromBake = true })
    building.add(casing)
  }
}

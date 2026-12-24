// The floors of the 7/F clinic and operating room. No photo shows either floor: hosable mosaic for the operating
// room and terrazzo squares for the consulting room are analogues of period Hong Kong interiors.
import * as T from 'three'
import { mosaicFloor, terrazzoFloor, type Area } from '../../../../components/architecture/floor-tiles'
import { floorPlan, rect } from './layout'
import { floorY } from './plan'
import { alcove } from './rooms/alcove'

export function clinicFloors(building: T.Object3D, slab: T.Material) {
  const plan = floorPlan(7), level = floorY(7)
  const room = (name: string, back = false) => plan.find(p => p.name === name && (p.room === alcove) === back)
  const theatre = room('Operating room'), ladder = room('Operating room', true), surgery = room('Clinic')
  if (!theatre || !ladder || !surgery) return
  const area = (p: typeof theatre): Area => { const a = rect(p); return [a.west, a.east, a.north, a.south] }
  const t = rect(theatre), c = rect(surgery), x = (v: number) => t.west + v, z = (v: number) => t.north + v
  const corner = area(ladder)
  // The corner behind the stair opens straight off the room, so the two are joined.
  corner[3] = t.north + .5
  let made = mosaicFloor(slab, {
    level, areas: [area(theatre), corner],
    drains: [[x(2.05), z(2.15), .085]],
    // By the foot of the table, and by the trolley.
    spills: [[x(1.5), z(2.0), .24], [x(1.95), z(2.75), .07], [x(1.2), z(3.7), .11]],
    damp: [[x(.45), z(1.25), .34], [x(.5), z(4.55), .3], [x(2.85), z(2.05), .26]],
    patches: [[x(2.5), z(3.7), .27], [x(.7), z(.3), .17]],
    path: [[t.east, z(.75)], [x(2.1), z(1.2)], [x(2.1), z(3.3)], [x(1.1), z(3.6)], [x(.6), z(2.8)], [x(.5), z(1.3)]],
  })
  made = terrazzoFloor(made, {
    level, areas: [area(surgery)],
    damp: [], spills: [[c.west + 2.6, c.north + 1.0, .1]],
    patches: [[c.east - .35, c.north + 2.55, .19]],
    path: [[c.west + .7, c.north], [c.west + 1.5, c.north + .9], [c.west + 2.3, c.north + 1.5], [c.west + 2.2, c.south - .7]],
  })
  const box = new T.Box3()
  for (const o of building.children) if (o instanceof T.Mesh && o.material === slab && Math.abs(box.setFromObject(o).max.y - level) < .003) o.material = made
}

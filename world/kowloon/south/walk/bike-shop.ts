import * as T from 'three'
import { box, rod } from '../../../../engine/objects'
import { enamel } from '../../../../components/signs/enamel'
import { openShop } from '../../tung-tau-tsuen/shops/open-shop'
import { wallFinish } from '../../../../materials/wall-finish'
import { bikeShop, passage } from './plan'
import { cycleClutter } from './bike-clutter'

// Hop Kee Cycles, through the north wall of the arrival passage. Placement and fittings are inferred.
export function cycleShop(g: T.Group, scene: T.Scene) {
  const wall = wallFinish('cement', 40, '#8f877a', 1)
  const inside = new T.Group()
  inside.position.set(bikeShop.x, 0, passage.north)
  inside.rotation.y = Math.PI
  g.add(inside)
  openShop(inside, 0, 1, 0)
  cycleClutter(inside, scene)
  for (const s of [-1, 1]) box(inside, [s * 1.525, 1.25, 2.015], [.16, 2.5, 3.57], wall)
  box(inside, [0, 2.56, 2.015], [3.21, .12, 3.57], wall)
  const sign = enamel('\u{5408}\u{8a18}\u{55ae}\u{8eca}', 1.9, .46, '#e2d5b0', '#1f4a3a', 0, 'HOP KEE CYCLES')
  sign.position.set(bikeShop.x, 2.82, passage.north + .02)
  g.add(sign)
  for (const s of [-.8, .8]) rod(g, [bikeShop.x + s, 2.82, passage.north], [bikeShop.x + s, 2.82, passage.north + .019], .012, '#2c2b27', 6)
  // Lamps must be in the scene before the shell is merged.
  g.updateMatrixWorld(true)
  const lamps: T.Object3D[] = []
  inside.traverse(o => { if (o instanceof T.Light) lamps.push(o) })
  for (const lamp of lamps) scene.attach(lamp)
}

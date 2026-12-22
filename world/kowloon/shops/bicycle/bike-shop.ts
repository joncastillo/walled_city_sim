import { tag } from '../../../../engine/tag'
import { sections } from '../shared/said'
import * as T from 'three'
import { box, rod } from '../../../../engine/objects'
import { enamel } from '../../../../components/signs/enamel'
import { counter } from './counter'
import { openShop } from '../shared/open-shop'
import { wallFinish } from '../../../../materials/wall-finish'
import { bikeShop, passage } from '../shared/south-plan'
import { cycleClutter, cycleMechanic } from './bike-clutter'
import { cycleRoom } from '../../north-block/shops'
import { rollShutter } from '../../north-block/roll-shutter'
import { tier } from '../../../../engine/quality'

// Hop Kee Cycles, through the north wall of the arrival passage. Placement and fittings are inferred.
export function cycleShop(g: T.Group, scene: T.Scene) {
  const wall = wallFinish('cement', 40, '#8f877a', 1)
  const inside = new T.Group()
  inside.position.set(bikeShop.x, 0, passage.north)
  inside.rotation.y = Math.PI
  g.add(inside)
  let said = sections(inside)
  openShop(inside, 0, counter, 0)
  said('shop-cycle-shop')
  // The north block's fit-out: painted walls, stocked shelves and one roll shutter in place of the old gates.
  cycleClutter(inside, false)
  const before = new Set(inside.children)
  cycleRoom(inside, tier === 'low')
  // The calendar hangs on the back wall; the rest is the painted walls and spare parts.
  for (const part of inside.children) if (!before.has(part))
    part.userData.doc ??= part.position.x > .7 && part.position.z > 3.65 ? 'shop-cycle-calendar' : 'shop-cycle-spares'
  inside.add(tag(rollShutter(3.34, 2.5), 'shop-cycle-shutter'))
  said = sections(inside)
  // The passage is only 2.3 m wide, so the shop lamp is turned down to leave its wet floor and rubbish dim.
  inside.traverse(o => { if (o instanceof T.PointLight && o.intensity === 6) { o.intensity = 3; o.distance = 3.4 } })
  cycleMechanic(inside)
  said('shop-bike-mechanic')
  for (const s of [-1, 1]) box(inside, [s * 1.78, 1.25, 2.015], [.16, 2.5, 3.57], wall)
  box(inside, [0, 2.56, 2.015], [3.72, .12, 3.57], wall)
  said('shop-cycle-shop')
  const front = sections(g)
  const sign = enamel('\u{5408}\u{8a18}\u{55ae}\u{8eca}', 1.9, .46, '#e2d5b0', '#1f4a3a', 0, 'HOP KEE CYCLES')
  sign.position.set(bikeShop.x, 2.82, passage.north + .02)
  g.add(sign)
  for (const s of [-.8, .8]) rod(g, [bikeShop.x + s, 2.82, passage.north], [bikeShop.x + s, 2.82, passage.north + .019], .012, '#2c2b27', 6)
  front('shop-hop-kee-sign')
  // Lamps must be in the scene before the shell is merged.
  g.updateMatrixWorld(true)
  const lamps: T.Object3D[] = []
  inside.traverse(o => { if (o instanceof T.Light) lamps.push(o) })
  for (const lamp of lamps) scene.attach(lamp)
}

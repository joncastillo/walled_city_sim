import * as T from 'three'
import { light } from '../../../../engine/objects'
import { bays, floorY, inWing, middle, top } from '../wing-on/plan'
import { inLot } from '../../mei-building/plan'
import { levelAt } from '../../mei-building/walk'

// Lamps that follow the viewer. Mei's building is bare, so its lamp has no fitting to hang from.
export function stairTubes(scene: T.Scene) {
  // Kwong Wing has two: the corridor's and the nearest room's.
  const room = light(scene, [-4.8, 2.3, middle(0)], '#e6eee4', 3, 6)
  const corridorLamp = light(scene, [-2.3, 2.3, -10], '#d6e2d6', 1.8, 6)
  const empty = light(scene, [-4.5, 2.3, 0], '#d9d6c4', 2.2, 7)
  return (_time: number, pos: T.Vector3) => {
    if (inLot(pos.x, pos.z) && levelAt(pos.y) >= 0) empty.position.set(-4.5, pos.y + 2.2, Math.max(-3, Math.min(2, pos.z)))
    if (inWing(pos.x, pos.z)) {
      let n = 0
      while (n < top - 1 && pos.y > floorY(n + 1) - .9) n++
      const bay = bays.findIndex(([, south]) => pos.z < south)
      room.position.set(-4.8, floorY(n) + 2.15, middle(bay < 0 ? 2 : bay))
      corridorLamp.position.set(-8.62, floorY(n) + 2.2, Math.max(-15, Math.min(-7.2, pos.z)))
    }
  }
}

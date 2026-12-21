import * as T from 'three'
import { light } from '../../../../engine/objects'
import { bays, floorY, inWing, middle, top } from '../wing-on/plan'
import { building } from '../../mei-building'
import { setMeiTime } from '../../mei-light'

// Lamps that follow the viewer.
export function stairTubes(scene: T.Scene) {
  // Kwong Wing has two: the corridor's and the nearest room's.
  const room = light(scene, [-4.8, 2.3, middle(0)], '#e6eee4', 3, 6)
  const corridorLamp = light(scene, [-2.3, 2.3, -10], '#d6e2d6', 1.8, 6)
  const meiLamp = building.lamp(scene)
  const clock = document.querySelector<HTMLSelectElement>('#time')
  return (_time: number, pos: T.Vector3) => {
    const night = clock?.value !== 'day'
    setMeiTime(night)
    meiLamp(pos, night)
    room.intensity = 3
    if (inWing(pos.x, pos.z)) {
      let n = 0
      while (n < top - 1 && pos.y > floorY(n + 1) - .9) n++
      const bay = bays.findIndex(([, south]) => pos.z < south)
      if (n === 1) room.intensity = 5
      room.position.set(n === 1 ? -5.8 : -4.8, floorY(n) + (n === 1 ? 2.36 : 2.15), middle(bay < 0 ? 2 : bay))
      corridorLamp.position.set(-8.62, floorY(n) + 2.2, Math.max(-15, Math.min(-7.2, pos.z)))
    }
  }
}

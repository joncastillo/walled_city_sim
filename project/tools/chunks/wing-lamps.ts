// Kwong Wing's tubes and bulbs for the Unreal export, at the places where its builder draws them (its build.ts and
// annex.ts). The web game lights those floors from baked maps. The list stands here because the building's own
// folder stays closed to edits.
import { Color } from 'three'
import { bays, corridor, firstFloorLampZ, floorY, middle, top } from '../../world/kowloon/buildings/kwong-wing/plan'

const tube = new Color('#e6eee4').toArray(), bulb = new Color('#ffddb1').toArray()

export function wingLampList() {
  const lamps: object[] = []
  for (let n = 1; n < top; n++) {
    const under = floorY(n + 1) - .2, added = n === top - 1
    const put = (x: number, y: number, z: number, strength: number, color = tube) =>
      lamps.push({ at: [x, y, z], color, strength, reach: 5, lit: true, fill: false, room: true })
    for (const [bay, [north]] of bays.entries()) {
      if (added) put(corridor + 3.87, under - .46, north + 1.33, 1.4, bulb)
      else put(-5.8, under - .06, n === 1 ? firstFloorLampZ(bay) : middle(bay), 1.4)
    }
    for (const z of [-15, -11.5, -7.6]) put(-8.62, under - .06, z, .6)
  }
  return lamps
}

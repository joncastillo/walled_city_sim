import * as T from 'three'
import { light } from '../../../../../engine/objects'
import { bays, corridor, firstFloorLampZ, floorY, inWing, middle, top } from './plan'
export function wingLamps(scene: T.Scene) {
  // Kwong Wing has two: the corridor's and the nearest room's.
  const room = light(scene, [-4.8, 2.3, middle(0)], '#e6eee4', 3, 6)
  // This light also supplies bounced daylight on moving objects. Manage its
  // daytime state here so the street lamp switch cannot turn it off in 1/F.
  room.userData.daylight = true
  // Those two follow the viewer. The export lists every tube that is drawn (build.ts) at its own place instead.
  const fixed = new T.Object3D()
  fixed.userData.fixedLamps = Array.from({ length: top - 1 }, (_, i) => i + 1).flatMap(n => {
    const y = floorY(n + 1) - .23, one = (x: number, z: number, strength: number) =>
      ({ at: [x, y, z], color: room.color.toArray(), strength, reach: 5, lit: true, fill: false, room: true })
    // The rooftop addition has a bare bulb in each room (annex.ts).
    if (n === top - 1) return [...bays.map(([north], bay) => ({ ...one(corridor + 3.87, north + 1.33, 1.4),
      at: [corridor + 3.87, y - .43, north + 1.33], color: new T.Color('#ffddb1').toArray() })),
      ...[-15, -11.5, -7.6].map(z => one(-8.62, z, .6))]
    return [...bays.map((_, bay) => one(-5.8, (n === 1 ? firstFloorLampZ : middle)(bay), 1.4)), ...[-15, -11.5, -7.6].map(z => one(-8.62, z, .6))]
  })
  scene.add(fixed)
  const corridorLamp = light(scene, [-2.3, 2.3, -10], '#d6e2d6', 1.8, 6)
  return (pos: T.Vector3, night: boolean) => {
    room.color.set(0xe6eee4)
    room.intensity = night ? 3 : 0
    if (inWing(pos.x, pos.z)) {
      let n = 0
      while (n < top - 1 && pos.y > floorY(n + 1) - .9) n++
      const bay = bays.findIndex(([, south]) => pos.z < south)
      if (n === 1) {
        // Unbaked residents and furnishings share the warm fluorescent light.
        if (night) room.color.setRGB(1, .91, .75)
        else room.color.setRGB(.96, .95, 1)
        room.intensity = night ? 8 : 10
      }
      const roomZ = (n === 1 ? firstFloorLampZ : middle)(bay < 0 ? 2 : bay)
      room.position.set(n === 1 ? -5.8 : -4.8, floorY(n) + (n === 1 ? 2.36 : 2.15), roomZ)
      corridorLamp.position.set(-8.62, floorY(n) + 2.2, Math.max(-15, Math.min(-7.2, pos.z)))
    }
  }
}

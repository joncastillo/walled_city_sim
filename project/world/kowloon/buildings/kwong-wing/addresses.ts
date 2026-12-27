import { wellView } from './well-plan'
import { bays, door, doorZ, flats, floors, floorY, openFlat, top } from './plan'

export const wingStarts = {
  wingDoor: { x: -.2, z: (door.from + door.to) / 2, yaw: Math.PI / 2 + .14, pitch: -.04 },
  wingCorridor: { x:-8.62, z:-8.9, y:floorY(1), yaw:0, pitch:-.05 },
  wingBath: { x:-6.4, z:-15.5, y:floorY(1), yaw:-Math.PI/2+.15, pitch:-.22 },
  wingWasher: { x:-6.4, z:-12.4, y:floorY(1), yaw:-Math.PI/2+.15, pitch:-.22 },
  wingSewing: { x:-6.4, z:-9.3, y:floorY(1), yaw:-Math.PI/2+.2, pitch:-.22 },
  lightwell: { ...wellView, yaw: Math.PI / 2, pitch: -1.18 },
  wingRoof: { x:-8.62, z:-9, y:floorY(top), yaw:-.3, pitch:.02 },
}

// Stable links follow the occupied bay. Closed flats stop at the door.
export const wingRooms = floors.flatMap((units, n) => {
  if (!n) return []
  const y = floorY(n)
  const rooms = [{
    key: 'wingHall' + n, level: n + '/F', name: 'Corridor and stairs', door: false,
    point: { x: -8.2, z: -8.9, y, yaw: 0, pitch: -.1 },
  }]
  units.forEach((kind, bay) => {
    const level = n + 'ABC'[bay], key = 'wing' + level
    const z = bays[bay][0] + .05, door = !openFlat(n, bay)
    const threshold = { x: -8.2, y, z: doorZ(bay), yaw: -Math.PI / 2, pitch: -.08 }
    rooms.push(
      { key, level, name: flats[kind].name, door,
        point: door ? threshold : { x: -6.4, y, z: doorZ(bay), yaw: -Math.PI / 2 + .15, pitch: -.18 } },
      { key: key + 'Kitchen', level, name: 'Kitchen', door,
        point: door ? threshold : { x: -2.45, y, z: z + 1.34, yaw: .15, pitch: -.42 } },
      { key: key + 'Toilet', level, name: 'Toilet', door,
        point: door ? threshold : { x: -6.83, y, z: z + 1.95, yaw: 0, pitch: -.47 } },
    )
  })
  return rooms
})

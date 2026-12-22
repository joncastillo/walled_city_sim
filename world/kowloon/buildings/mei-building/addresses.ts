import { floorY, top } from './plan'

export const meiStarts = {
  meiDoor: { x: -.2, z: -3.1, yaw: Math.PI / 2 },
  meiStair: { x: -2.1, z: -3.6, yaw: Math.PI / 2, pitch: -.15 },
  meiFloor: { x: -2.2, z: -1.6, y: floorY(1), yaw: 2.4, pitch: 0 },
  meiRoof: { x: -2.2, z: -1.4, y: floorY(top), yaw: 2.2, pitch: .05 },
  meiStreet: { x: .5, z: 1.6, yaw: 1.3, pitch: .15 },
}

export const meiRooms: { key: string, name: string, level: string, door: boolean,
  point: { x: number, y: number, z: number, yaw: number, pitch: number } }[] = []

function room(key: string, name: string, n: number, x: number, z: number, yaw: number, door = false) {
  meiRooms.push({ key, name, level: n ? n + '/F' : 'G/F', door, point: { x, y: floorY(n), z, yaw, pitch: -.14 } })
}

room('salon', 'Hair salon', 0, -3.1, -.6, 2.82)
room('salonWash', 'Salon washroom', 0, -4.3, .96, Math.PI)
room('salonStore', 'Salon storeroom', 0, -2.6, .96, Math.PI)
room('acupuncture', 'Acupuncture clinic', 1, -3.8, .2, -2.7)
room('acupuncturist', "Acupuncturist's home", 1, -4.6, -.9, .84, true)
room('brothel', 'Brothel', 2, -5.8, -.4, -2.41)
room('sewingWorkshop', 'Sewing workshop', 3, -5.6, -.5, -2.59)
room('neighbourFlat', "Neighbour's flat", 4, -4.3, -1, -3.09, true)
room('meiHome', "Mei's room", 4, -6.7, -.7, -Math.PI)
room('meiAttic', "Mei's attic", 5, -8, -3.8, -2.26)
room('familyHome', 'Family home', 5, -4.3, -.5, 2.55)
room('dumplings', 'Dumpling maker', 6, -5.6, -.5, -2.59)
room('upperClinic', 'Clinic', 7, -4, .3, -2.52)
room('operatingRoom', 'Operating room', 7, -6.7, -.7, -Math.PI)
room('altar', 'Altar room', 8, -3.9, .3, -2.59)
room('oldResident', "Old resident's room", 8, -4.6, -.9, .84, true)
room('clinicAttic', 'Attic above the operating room', 8, -8, -3.8, -2.26)
room('brushes', 'Brush workshop', 9, -4.3, -.5, 2.55)
room('washingFlat', 'Flat with washing machine', 10, -4.2, .5, -2.29)
room('bunkFlat', 'Flat with bunk and kitchenette', 10, -4.6, -1.49, Math.PI / 2, true)
for (let n = 1; n < top; n++) {
  if (n === 10) room('meiLanding10', 'Rooftop extension landing', 10, -2.17, -1.49, 1.72)
  else room('meiLanding' + n, 'Stair landing', n, -2.2, -2.6, Math.PI)
  for (const [i, x] of [-5.65, -4.35].entries()) {
    const side = i ? 'East' : 'West'
    const key = 'mei' + n + side + 'Toilet'
    const closed = i ? n === 4 : [1, 8, 10].includes(n)
    if (closed) {
      room(key, side + ' toilet', n, i ? -4.3 : -4.6, i ? -1 : n === 10 ? -1.49 : -.9, i ? -3.09 : n === 10 ? Math.PI / 2 : .84, true)
    } else {
      room(key, side + ' toilet', n, x, 1.52, Math.PI)
    }
  }
}

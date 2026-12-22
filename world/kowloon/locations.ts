import { link } from './crossing'
import { floors, flats, openFlat, top as wingTop, floorY as wingY } from './buildings/kwong-wing/plan'
import { gate } from './ground/tung-tau-tsuen/approach/plan'
import { businesses } from './ground/tung-tau-tsuen/shops/plan'

type Start = { x: number, z: number, y: number, yaw: number, pitch: number }
export const addresses = new Map<string, Start>()
export const locations: { group: string, name: string, key: string, level: string, door: boolean }[] = []
// Both buildings share the same slab elevations.
const floorY = wingY
const mei = "Mei's building", wing = 'Kwong Wing', lane = 'Kwong Ming Street', north = 'Tung Tau Tsuen Road', south = 'South Street'
function add(group: string, key: string, name: string, level = '', door = false) {
  locations.push({ group, name, key, level, door })
}
function room(key: string, name: string, n: number, x: number, z: number, yaw: number, door = false) {
  addresses.set(key, { x, y: floorY(n), z, yaw, pitch: -.14 })
  add(mei, key, name, n ? n + '/F' : 'G/F', door)
}

add(mei, 'meiDoor', 'Street entrance', 'G/F')
add(mei, 'meiStair', 'Stairwell', 'G/F')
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
for (let n = 1; n <= 10; n++) {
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
add(mei, 'meiRoof', 'Rooftop', 'Roof')

add(wing, 'wingDoor', 'Street entrance', 'G/F')
add(wing, 'lightwell', 'Lightwell', 'G/F')
for (let n = 1; n < wingTop; n++) {
  const hall = 'wingHall' + n
  addresses.set(hall, { x: -8.2, z: -8.9, y: wingY(n), yaw: 0, pitch: -.1 })
  add(wing, hall, 'Corridor and stairs', n + '/F')
  floors[n].forEach((kind, b) => {
    const unit = n + 'ABC'[b], key = 'wing' + unit
    add(wing, key, flats[kind].name, unit, !openFlat(n, b))
    for (const part of ['Kitchen', 'Toilet']) add(wing, key + part, part, unit, !openFlat(n, b))
  })
}
addresses.set('crossing', { x: (link.from + link.to) / 2, z: link.north - .65, y: link.y, yaw: Math.PI, pitch: .06 })
add(wing, 'crossing', 'Passage to brush workshop', '9/F')
add(wing, 'wingRoof', 'Rooftop', 'Roof')

for (const [key, name] of Object.entries({
  arrival: 'South entrance', passage: 'Main passage', repair: 'Repair stall', partition: 'Noodle workshop',
  keeper: 'Provisions shop', water: 'Water standpipe', streetWC: 'Street toilet', meters: 'Meter bank',
  sink: 'Street sink', shutter: 'Shutter', boards: 'Notice boards', alley: 'Alley', northFeed: 'North junction',
})) add(lane, key, name)
for (const [key, name] of Object.entries({
  southShops: 'Shopfronts', cycleInside: 'Bicycle repair', cycleFront: 'Cycle shop entrance',
  dentistInside: 'Dentist', dentist: 'Dentist entrance', wahSingInside: 'Wah Sing', wahSing: 'Wah Sing entrance',
  butcher: 'Roast pork workshop', shop: 'Sundries shop', tunnel: 'South passage', outside: 'South street',
})) add(south, key, name)
for (const [key, name] of Object.entries({
  signs178: 'Clinic signs / p. 178', road: 'Road', roadEdge: 'Roadside', traffic: 'Traffic',
})) add(north, key, name)
export const frontages: Record<string, Start> = {}
for (const shop of businesses) {
  frontages[shop.id] = { x: gate.x + shop.x, z: gate.z - .48, y: 0, yaw: Math.PI, pitch: 0 }
  add(north, shop.id, shop.name + ' frontage')
}
for (const shop of businesses) {
  const key = 'northShop' + shop.bay
  addresses.set(key, { x: gate.x + shop.x, z: gate.z + .45, y: 0, yaw: Math.PI, pitch: -.1 })
  addresses.set(shop.id + 'Inside', addresses.get(key)!)
  add(north, key, shop.name)
}
addresses.set('northPassage', { x: 0, z: -21, y: 0, yaw: .12, pitch: 0 })
add(north, 'northPassage', 'North passage')

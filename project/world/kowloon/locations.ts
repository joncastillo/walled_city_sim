import { visits } from './ground/city/visits'
import { link } from './crossing'
import { wingRooms } from './buildings/kwong-wing/site'
import { meiRooms } from './buildings/mei-building/site'
import { gate } from './ground/tung-tau-tsuen/approach/plan'
import { businesses } from './ground/tung-tau-tsuen/shops/plan'

type Start = { x: number, z: number, y: number, yaw: number, pitch: number }
export const addresses = new Map<string, Start>()
export const locations: { group: string, name: string, key: string, level: string, door: boolean }[] = []
const mei = "Mei's building", wing = 'Kwong Wing', lane = 'Kwong Ming Street', north = 'Tung Tau Tsuen Road', south = 'South Street'
function add(group: string, key: string, name: string, level = '', door = false) {
  if (locations.some(entry => entry.key === key)) throw Error('Duplicate location ' + key)
  locations.push({ group, name, key, level, door })
}
function rooms(group: string, entries: typeof meiRooms) {
  for (const { key, name, level, door, point } of entries) {
    add(group, key, name, level, door)
    addresses.set(key, point)
  }
}

add(mei, 'meiDoor', 'Street entrance', 'G/F')
add(mei, 'meiStair', 'Stairwell', 'G/F')
rooms(mei, meiRooms)
add(mei, 'meiRoof', 'Rooftop', 'Roof')

add(wing, 'wingDoor', 'Street entrance', 'G/F')
add(wing, 'lightwell', 'Lightwell', 'G/F')
rooms(wing, wingRooms)
addresses.set('crossing', { x: (link.from + link.to) / 2, z: link.north - .65, y: link.y, yaw: Math.PI, pitch: .06 })
add(wing, 'crossing', 'Passage to brush workshop', '9/F')
add(wing, 'wingRoof', 'Rooftop', 'Roof')

for (const [key, name] of Object.entries({
  arrival: 'South entrance', passage: 'Main passage', repair: 'Repair stall', partition: 'Noodle workshop',
  keeper: 'Provisions shop', water: 'Water standpipe', streetWC: 'Street toilet', meters: 'Meter bank',
  sink: 'Street sink', shutter: 'Shutter', boards: 'Notice boards', alley: 'Alley', northFeed: 'North junction',
})) add(lane, key, name)
for (const [key, name] of Object.entries({
  southShops: 'Shopfronts', southEnd: 'Packing workshop and sign wall', cycleInside: 'Bicycle repair', cycleFront: 'Cycle shop entrance',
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

for (const { key, name, ...point } of visits) {
  addresses.set(key,point)
  add('City survey',key,name,point.y>0 ? 'Roof' : 'G/F')
}

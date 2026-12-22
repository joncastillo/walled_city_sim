import { blockZ, warningZ } from './kwong-ming/workshop/plan'
import { addresses } from './locations'
import { bays, door, doorZ, floorY, openFlat, top } from './kwong-ming/wing-on/plan'
import { building } from './mei-building'
import { gate } from './tung-tau-tsuen/approach/plan'
import { laneStart } from './kwong-ming/workshop/map'
import { bikeShop, passage, shop, street } from './south/walk/plan'

const middle = ([a, b]: number[]) => (a + b) / 2
const doorway = middle([shop.doorLeft, shop.doorRight])

export const starts = {
  wingDoor: { x: -.2, z: middle([door.from, door.to]), yaw: Math.PI / 2 + .14, pitch: -.04 },
  wingCorridor: { x:-8.62, z:-8.9, y:2.88, yaw:0, pitch:-.05 },
  wingBath: { x:-6.4, z:-15.5, y:2.88, yaw:-Math.PI/2+.15, pitch:-.22 },
  wingWasher: { x:-6.4, z:-12.4, y:2.88, yaw:-Math.PI/2+.15, pitch:-.22 },
  wingSewing: { x:-6.4, z:-9.3, y:2.88, yaw:-Math.PI/2+.2, pitch:-.22 },
  ...building.starts,
  lightwell: { x: -2.95, z: -5.3, yaw: Math.PI / 2, pitch: -1.18 },
  wingRoof: { x:-8.62, z:-9, y:2.88+11*2.72, yaw:-.3, pitch:.02 },
  // The opening is in the passage past the cycle shop, looking back toward the lane.
  arrival: { x: 6.7, z: laneStart, yaw: Math.PI / 2 },
  fresh: { x:5.46,z:.88,yaw:-Math.PI/2,pitch:.26 },
  meters: { x:-.31,z:-3.01,yaw:Math.PI/2,pitch:-.13 },
  streetWC: { x:-1.55,z:-5.15,yaw:2.33,pitch:.58 },
  transom: { x: .41, z: 2.26, yaw: 1.55, pitch: -.41 },
  roadEdge: { x: gate.x + 16.6, z: gate.z - 1.35, yaw: -2.39, pitch: -.68 },
  roadUp: { x: gate.x - .23, z: gate.z - 2.55, yaw: Math.PI, pitch: -1.08 },
  cycles: { x: bikeShop.x + .3, z: passage.north - .4, yaw: 0, pitch: .32 },
  mechanic: { x: bikeShop.x + 1.1, z: passage.north - 1.4, yaw: .9, pitch: .1 },
  blocks: { x: street.east - 2.5, z: (street.north + street.south) / 2, yaw: Math.PI / 2, pitch: .62 },
  bicycles: { x: 7.7, z: laneStart + .45, yaw: .9, pitch: .08 },
  roast: { x: 12.3, z: 9.6, yaw: Math.PI, pitch: .12 },
  butcher: { x: 12.3, z: 12.45, yaw: Math.PI, pitch: .34 },
  grocer: { x: gate.x - 9.165, z: gate.z - .48, yaw: Math.PI },
  clinic: { x: gate.x + 5.951, z: gate.z - .48, yaw: Math.PI },
  herbs: { x: gate.x + 9.165, z: gate.z - .48, yaw: Math.PI },
  traffic: { x:gate.x-6, z:gate.z-12.2, yaw:2.1, pitch:-.05 },
  road: { x: gate.x - 3.5, z: gate.z - 11.57, yaw: -2.63, pitch: -.17 },
  northFeed: { x:.15,z:-10.79,yaw:.37,pitch:-.74 },
  southFeed: { x:.04,z:6.44,yaw:2.8,pitch:-.67 },
  northSky: { x: 0, z: -14.6, yaw: .16, pitch: -1.07 },
  sinkCorner: { x:.46,z:3.47,yaw:-.71,pitch:-.65 },
  sink: { x:.2,z:4.36,yaw:-1.3,pitch:.24 },
  grit: { x:-.35,z:-1.85,yaw:-.81,pitch:.72 },
  shutter: { x:-.24,z:-5.66,yaw:-Math.PI/2,pitch:.06 },
  plumbing: { x:-1.02,z:-19.47,yaw:-1.07,pitch:.10 },
  tea: { x:-1.02,z:-19.47,yaw:1.07,pitch:.10 },
  treatment: { x:-1.93,z:-23.93,yaw:1.52,pitch:.12 },
  postman: { x:.06,z:-9.14,yaw:.039,pitch:.075 },
  boards: { x:0,z:-7.24,yaw:Math.PI,pitch:-.11 },
  passage: { x: 0, z: -13.45, yaw: 0.16 },
  skyline: { x: 0, z: 1.2, yaw: 0, pitch: -1.12 },
  steps: { x: -.13, z: -5.65, yaw: 0 },
  keeper: { x:2.19,z:.82,yaw:-2.43,pitch:.08 },
  stock: { x:4.06,z:1.56,yaw:-2.18,pitch:.21 },
  accounts: { x:2.45,z:-1.75,yaw:Math.PI,pitch:-.25 },
  repair: { x:2.1,z:-5.6,yaw:-.5 },
  sets: { x:2.1,z:-5.55,yaw:-1.45 },
  slider: { x:.31,z:-5.3,yaw:-1.43,pitch:-.17 },  partition: { x:1.95,z:-2.6,yaw:-1.45,pitch:.05 },
  noodles: { x:1.6,z:-2.45,yaw:-1.57,pitch:-.08 },
  provisions: { x:.26,z:.63,yaw:-1.76 },
  bounce: { x:-.18,z:-3.38,yaw:-.24,pitch:.65 },
  tunnel: { x: 5.2, z: laneStart, yaw: -Math.PI / 2, pitch: -.35 },
  adverts: { x: 2.4, z: laneStart, yaw: Math.PI / 2 },
  bait: { x: .1, z: warningZ, yaw: Math.PI / 2 },
  block: { x: .3, z: blockZ, yaw: Math.PI / 2 },
  brooms: { x: .1, z: 1.72, yaw: -Math.PI / 2 },
  rack: { x: 1.95, z: 1.2, yaw: 2.65 },
  clock: { x: 4.45, z: -2.75, yaw: -1.2 },
  hatch: { x: -.1, z: -9.68, yaw: -Math.PI / 2 },
  cabinet: { x: -.1, z: -5.9, yaw: 0 },
  tip: { x: -.35, z: 8.25, yaw: -.12 },
  alley: { x: -0.19, z: 4.15, yaw: 0 },
  delivery: { x: 13.38, z: 9.13, yaw: -2.93 },
  southShops: { x: 9.7, z: 10.5, yaw: -.98, pitch: -.12 },
  dentist: { x: 14.32, z: 9.5, yaw: 0, pitch: -.1 },
  dentistInside: { x: 14.32, z: 4.7, yaw: -.55, pitch: .08 },
  wahSing: { x: 20.55, z: 8.4, yaw: .08, pitch: -.04 },
  wahSingInside: { x: 20.55, z: 4.75, yaw: .22, pitch: .08 },
  cycleFront: { x: bikeShop.x - 2.1, z: passage.south - .5, yaw: -1.05, pitch: -.04 },
  cycleInside: { x: bikeShop.x, z: passage.north - .5, yaw: .12, pitch: .08 },
  outside: { x: street.west + 2, z: laneStart, yaw: -Math.PI / 2 },
  shop: { x: doorway, z: street.south + 0.6, yaw: -Math.PI + 0.28 },
  neighbours: { x: 2.74, z: laneStart, yaw: Math.PI + .49 },
  threshold: { x: .22, z: 6.49, yaw: Math.PI },
  water: { x: .09, z: 7.94, yaw: -2.95, pitch: .21 },
  neighbour: { x: 0, z: laneStart, yaw: Math.PI },
}

export function startAt(name: string | null) {
  const point = addresses.get(name ?? '')
  if (point) return point
  // Stable addresses survive changes to the activities inside the flats.
  // Keep closed homes private and leave the player facing their door.
  const address = /^wing(\d{1,2})([ABC])(Kitchen|Toilet)?$/.exec(name ?? '')
  if (address && +address[1] > 0 && +address[1] < top) {
    const floor = +address[1], bay = 'ABC'.indexOf(address[2])
    const y = floorY(floor), z = bays[bay][0] + .05
    if (!openFlat(floor, bay)) return { x: -8.2, y, z: doorZ(bay), yaw: -Math.PI / 2, pitch: -.08 }
    if (address[3] === 'Toilet') return { x: -6.83, y, z: z + 1.95, yaw: 0, pitch: -.47 }
    if (address[3] === 'Kitchen') return { x: -2.45, y, z: z + 1.34, yaw: .15, pitch: -.42 }
    return { x: -6.4, y, z: doorZ(bay), yaw: -Math.PI / 2 + .15, pitch: -.18 }
  }
  return name && Object.hasOwn(starts, name) ? starts[name as keyof typeof starts] : starts.arrival
}

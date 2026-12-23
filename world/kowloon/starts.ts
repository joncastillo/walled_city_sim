import { bend, mid, slope, streetPoint, yaw } from './survey/south'
import { blockZ, warningZ } from './ground/kwong-ming/plan'
import { addresses, frontages } from './locations'
import { wingStarts, wellEntry } from './buildings/kwong-wing/site'
import { meiStarts } from './buildings/mei-building/site'
import { clinic, wahSing } from './ground/south/walk/lane-shops'
import { gate } from './ground/tung-tau-tsuen/approach/plan'
import { laneStart } from './survey/map'
import { bikeShop, passage, shop, street } from './ground/south/walk/plan'

const middle = ([a, b]: number[]) => (a + b) / 2
const doorway = middle([shop.doorLeft, shop.doorRight])

export const starts = {
  ...wingStarts,
  ...meiStarts,
  // The opening is in the passage past the cycle shop, looking back toward the lane.
  arrival: { x: 6.7, z: laneStart + bend(6.7), yaw: Math.PI / 2 - Math.atan(slope) },
  fresh: { x:5.46,z:.88,yaw:-Math.PI/2,pitch:.26 },
  meters: { x:-.31,z:-3.01,yaw:Math.PI/2,pitch:-.13 },
  streetWC: { x:wellEntry.east-.12,z:(wellEntry.north+wellEntry.south)/2,yaw:2.33,pitch:.58 },
  transom: { x: .41, z: 2.26, yaw: 1.55, pitch: -.41 },
  signs178: { x: gate.x + 13, z: gate.z - 5.02, yaw: 1.8008, pitch: -.305 },
  roadEdge: { x: gate.x + 16.6, z: gate.z - 1.35, yaw: -2.39, pitch: -.68 },
  roadUp: { x: gate.x - .23, z: gate.z - 2.55, yaw: Math.PI, pitch: -1.08 },
  cycles: { x: bikeShop.x + .3, z: passage.north - .4 + bend(bikeShop.x + .3), yaw: 0 - Math.atan(slope), pitch: .32 },
  mechanic: { x: bikeShop.x + .42, z: passage.north - 1.4 + bend(bikeShop.x + .42), yaw: .9 - Math.atan(slope), pitch: .1 },
  blocks: { ...streetPoint(street.east - 2.5, (street.north + street.south) / 2), yaw: yaw + (Math.PI / 2), pitch: .62 },
  bicycles: { x: 7.7, z: laneStart + bend(7.7), yaw: .9 - Math.atan(slope), pitch: .08 },
  roast: { ...streetPoint(12.3, mid), yaw: yaw + (Math.PI), pitch: .12 },
  butcher: { ...streetPoint(12.3, street.south + .55), yaw: yaw + (Math.PI), pitch: .34 },
  ...frontages,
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
// The rooms built across the lane (kwong-ming/tunnel-plan.ts), seen from the open lane and from under them.
  coverA: { x: 0, z: -10.2, yaw: 0, pitch: -.12 },
  coverAexit: { x: 0, z: -12.3, yaw: 0, pitch: -.02 },
  coverB: { x: 0, z: -5.3, yaw: 0, pitch: -.2 },
  coverBnorth: { x: -.1, z: -10.3, yaw: Math.PI, pitch: -.2 },
  coverC: { x: -.1, z: 2.3, yaw: Math.PI, pitch: -.18 },
  coverCsouth: { x: -.15, z: 7.6, yaw: 0, pitch: -.18 },
  tunnel: { x: 5.2, z: laneStart + bend(5.2), yaw: -Math.PI / 2 - Math.atan(slope), pitch: -.35 },
  adverts: { x: 2.4, z: laneStart + bend(2.4), yaw: Math.PI / 2 - Math.atan(slope) },
  bait: { x: .1, z: warningZ, yaw: Math.PI / 2 },
  block: { x: .3, z: blockZ, yaw: Math.PI / 2 },
  brooms: { x: .1, z: 1.72, yaw: -Math.PI / 2 },
  rack: { x: 1.95, z: 1.2, yaw: 2.65 },
  clock: { x: 4.45, z: -2.75, yaw: -1.2 },
  hatch: { x: -.1, z: -9.68, yaw: -Math.PI / 2 },
  cabinet: { x: -.1, z: -5.9, yaw: 0 },
  tip: { x: -.35, z: 8.25, yaw: -.12 },
  alley: { x: -0.19, z: 4.15, yaw: 0 },
  delivery: { ...streetPoint(13.38, mid), yaw: yaw + (-2.93) },
  southEnd: { ...streetPoint(20.9, mid), yaw: yaw - Math.PI / 2 },
  southShops: { ...streetPoint(9.7, mid), yaw: yaw + (-.98), pitch: -.12 },
  dentist: { ...streetPoint(clinic.x - .83, mid), yaw, pitch: -.1 },
  dentistInside: { ...streetPoint(clinic.x - .83, 4.7), yaw: yaw + (-.55), pitch: .08 },
  wahSing: { ...streetPoint(wahSing.x + .6, mid), yaw: yaw + (.08), pitch: -.04 },
  wahSingInside: { ...streetPoint(wahSing.x + .6, 4.75), yaw: yaw + (.22), pitch: .08 },
  cycleFront: { x: bikeShop.x - 2.1, z: laneStart + bend(bikeShop.x - 2.1), yaw: -1.05 - Math.atan(slope), pitch: -.04 },
  cycleInside: { x: bikeShop.x, z: passage.north - .5 + bend(bikeShop.x), yaw: .12 - Math.atan(slope), pitch: .08 },
  outside: { ...streetPoint(street.west + 2, mid), yaw: yaw + (-Math.PI / 2) },
  shop: { ...streetPoint(doorway, street.south + 0.6), yaw: yaw + (-Math.PI + 0.28) },
  neighbours: { x: 2.74, z: laneStart + bend(2.74), yaw: Math.PI + .49 - Math.atan(slope) },
  threshold: { x: .22, z: 6.49, yaw: Math.PI },
  water: { x: .09, z: 7.94, yaw: -2.95, pitch: .21 },
  neighbour: { x: 0, z: laneStart, yaw: Math.PI },
}

export function startAt(name: string | null) {
  const point = addresses.get(name ?? '')
  if (point) return point
  return name && Object.hasOwn(starts, name) ? starts[name as keyof typeof starts] : starts.arrival
}

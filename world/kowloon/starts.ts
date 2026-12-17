import { roof } from './kwong-ming/workshop/upper/ascent'
import { gate } from './tung-tau-tsuen/approach/plan'
import { firstY,homeY,loftY,secondY,flatDoor, hall, laundryDoor } from './kwong-ming/workshop/upper/plan'
import { laneStart } from './kwong-ming/workshop/map'
import { shop, street } from './south/walk/plan'

const middle = ([a, b]: number[]) => (a + b) / 2
const doorway = middle([shop.doorLeft, shop.doorRight])

export const starts = {
  fourth: { x:-9.12,z:-2.99,y:loftY,yaw:.17 },
  fifth: { x:-11.54,z:-2.99,y:roof.y-(secondY-firstY),yaw:.11 },
  overlook: { x:-23.05,y:roof.y,z:-5.19,yaw:.076,pitch:.36 },
  rooftop: { x: roof.east - .79, y: roof.y, z: -1.14, yaw: Math.PI/2 },
  bar: { x:-9.46,z:.91,y:secondY,yaw:2.88 },
  metal: { x:-11.77,z:.83,y:firstY,yaw:Math.PI },
  kitchen: { x:-11.54,z:-3.25,y:homeY,yaw:-.61 },
  shopWash: { x:5.68,z:.88,yaw:-Math.PI/2,pitch:.43 },
  meters: { x:-.31,z:-3.01,yaw:Math.PI/2,pitch:-.13 },
  sealedInside: { x:-11.48,z:-3.88,y:loftY,yaw:Math.PI,pitch:.07 },
  sealedHall: { x:-10.84,z:-.99,y:loftY,yaw:.54,pitch:-.22 },
  loft: { x:-11.33,z:-3.29,y:loftY,yaw:.39 },
  ladder: { x:-11.41,z:-3.82,y:homeY,yaw:2.37,pitch:-.49 },
  trades: { x:-12.12,z:-1.03,y:secondY,yaw:-1.93 },
  shared: { x:-8.19,z:-1.07,y:homeY,yaw:-Math.PI/2 },
  flats: { y:homeY, x: -11.765, z: .72, yaw: Math.PI, pitch: .085 },
  lowerSteps: { x:-2.28,z:-1.1,yaw:Math.PI/2,pitch:-.16 },
  climb: { x: -13.78, z: -1.1, yaw: 0 },
  lips: { x:-10.07,y:secondY,z:-.52,yaw:0,pitch:-.38 },
  transom: { x: .41, z: 2.26, yaw: 1.55, pitch: -.41 },
  barber: { x: -.19, z: 2.23, yaw: 1.4, pitch: -.1 },
  roadEdge: { x: gate.x + 16.6, z: gate.z - 1.35, yaw: -2.39, pitch: -.68 },
  roadUp: { x: gate.x - .23, z: gate.z - 2.55, yaw: Math.PI, pitch: -1.08 },
  bicycles: { x: gate.x - 5.951, z: gate.z - .48, yaw: Math.PI },
  grocer: { x: gate.x - 9.165, z: gate.z - .48, yaw: Math.PI },
  clinic: { x: gate.x + 5.951, z: gate.z - .48, yaw: Math.PI },
  herbs: { x: gate.x + 9.165, z: gate.z - .48, yaw: Math.PI },
  traffic: { x:gate.x-6, z:gate.z-12.2, yaw:2.1, pitch:-.05 },
  road: { x: gate.x - 3.5, z: gate.z - 11.57, yaw: -2.63, pitch: -.17 },
  northSky: { x: 0, z: -14.6, yaw: .16, pitch: -1.07 },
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
  stock: { x:3.33,z:1.02,yaw:-1.67,pitch:.2 },
  noodles: { x:2.94,z:-2.44,yaw:Math.PI,pitch:.39 },
  provisions: { x:.26,z:.63,yaw:-1.76 },
  sweep: { x:-2.12,z:1.87,yaw:.23,pitch:.34 },
  storage: { x: -2.09, z: 1.82, yaw: 2.81, pitch: -.12 },
  salon: { x: -2.12, z: 2.06, yaw: 1.56, pitch: -.34 },
  alley: { x: -0.19, z: 4.15, yaw: 0 },
  delivery: { x: 13.38, z: 9.13, yaw: -2.93 },
  outside: { x: street.west + 2, z: laneStart, yaw: -Math.PI / 2 },
  shop: { x: doorway, z: street.south + 0.6, yaw: -Math.PI + 0.28 },
  conversion: { y:homeY, x: -10.14, z: -2.91, yaw: Math.PI / 2 },
  bedside: { y:homeY, x: -9.18, z: -3.24, yaw: .62 },
  neighbours: { x: 2.74, z: laneStart, yaw: Math.PI + .49 },
  washroom: { y:homeY, x: -11.47, z: -4.87, yaw: .76, pitch: .42 },
  threshold: { x: .22, z: 6.49, yaw: Math.PI },
  water: { x: .09, z: 7.94, yaw: -2.95, pitch: .21 },
  home: { y:homeY, x: middle(flatDoor), z: hall[0] - .73, yaw: 0 },
  neighbour: { x: 0, z: laneStart, yaw: Math.PI },
  flat: { y:homeY, x: middle(flatDoor), z: middle(hall), yaw: 0 },
  drying: { x:-18.08,y:secondY,z:2.76,yaw:Math.PI,pitch:.075 },
  line: { x:-22.31,y:roof.y,z:1.54,yaw:Math.PI,pitch:-.17 },
  laundry: { x: middle(laundryDoor), z: middle(hall), yaw: Math.PI },
  landing: { x: -8.3, z: middle(hall), yaw: Math.PI / 2 },
}

export function startAt(name: string | null) {
  return name && Object.hasOwn(starts, name) ? starts[name as keyof typeof starts] : starts.alley
}

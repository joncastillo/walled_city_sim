import { roof } from './kwong-ming/workshop/upper/ascent'
import { front } from './kwong-ming/workshop/home-plan'
import { gate } from './tung-tau-tsuen/approach/plan'
import { flatDoor, hall, laundryDoor } from './kwong-ming/workshop/upper/plan'
import { laneStart } from './kwong-ming/workshop/map'
import { shop, street } from './south/walk/plan'

const middle = ([a, b]: number[]) => (a + b) / 2
const doorway = middle([shop.doorLeft, shop.doorRight])

export const starts = {
  rooftop: { x: roof.east - .79, y: roof.y, z: -1.14, yaw: Math.PI/2 },
  flats: { x: -11.765, z: .72, yaw: Math.PI, pitch: .085 },
  climb: { x: -13.78, z: -1.1, yaw: 0 },
  road: { x: gate.x - 2.4, z: gate.z - 8.2, yaw: -2.42 },
  northSky: { x: 0, z: -14.6, yaw: .16, pitch: -1.07 },
  passage: { x: 0, z: -13.45, yaw: 0.16 },
  skyline: { x: 0, z: 1.2, yaw: 0, pitch: -1.12 },
  steps: { x: -.13, z: -5.65, yaw: 0 },
  salon: { x: -2.12, z: 2.06, yaw: 1.56, pitch: -.34 },
  alley: { x: -0.19, z: 4.15, yaw: 0 },
  outside: { x: street.west + 2, z: laneStart, yaw: -Math.PI / 2 },
  shop: { x: doorway, z: street.south + 0.6, yaw: -Math.PI + 0.28 },
  conversion: { x: -10.14, z: -2.91, yaw: Math.PI / 2 },
  bedside: { x: -.37, z: front + 1.34, yaw: 1.83 },
  neighbours: { x: 2.74, z: laneStart, yaw: Math.PI + .49 },
  washroom: { x: 1.34, z: front + .72, yaw: -Math.PI / 2 },
  threshold: { x: .22, z: front + .33, yaw: 0 },
  home: { x: middle(flatDoor), z: hall[0] - .73, yaw: 0 },
  neighbour: { x: 0, z: front + .91, yaw: Math.PI },
  flat: { x: middle(flatDoor), z: middle(hall), yaw: 0 },
  laundry: { x: middle(laundryDoor), z: middle(hall), yaw: Math.PI },
  landing: { x: -8.3, z: middle(hall), yaw: Math.PI / 2 },
}

export function startAt(name: string | null) {
  return name && Object.hasOwn(starts, name) ? starts[name as keyof typeof starts] : starts.alley
}

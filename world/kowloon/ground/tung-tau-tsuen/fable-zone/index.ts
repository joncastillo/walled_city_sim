import * as T from 'three'
import { lightGraphics } from '../../../../../engine/quality'
import { lots, things, zone } from './plan'
import { build as lot1 } from './objects/lot-1'
import { build as lot2 } from './objects/lot-2'
import { build as lot3 } from './objects/lot-3'
import { build as lot4 } from './objects/lot-4'
import { build as lot5 } from './objects/lot-5'
import { build as lot6 } from './objects/lot-6'
import { build as lot7 } from './objects/lot-7'
import { build as lot8 } from './objects/lot-8'
import { build as lot9 } from './objects/lot-9'
import { build as hungBoards } from './objects/hung-boards'
import { build as boardedRailings } from './objects/boarded-railings'
import { build as junctionSignals } from './objects/junction-signals'
import { build as junctionIsland } from './objects/junction-island'
import { build as roadSurface } from './objects/road-surface'
import { build as streetLamp } from './objects/street-lamp'
import { build as whiteVan } from './objects/white-van'
import { build as canvasLorry } from './objects/canvas-lorry'
import { build as people } from './objects/people'
import { build as doubleDeckerBus } from './objects/double-decker-bus'
import { build as redTaxi } from './objects/red-taxi'
import { build as newsStand } from './objects/news-stand'
import { build as hawkerStall } from './objects/hawker-stall'
import { build as shopPeopleWest } from './objects/shop-people-west'
import { build as shopPeopleEast } from './objects/shop-people-east'
import { build as minibus } from './objects/minibus'
import { build as estateRailing } from './objects/estate-railing'
import { build as busStopQueue } from './objects/bus-stop-queue'
import { build as postBoxAndPhone } from './objects/post-box-and-phone'
import { build as roofscape } from './objects/roofscape'
import { build as overheadCables } from './objects/overhead-cables'
import { build as pavementSurface } from './objects/pavement-surface'
import { build as kerbBikes } from './objects/kerb-bikes'
import { build as handcartPorter } from './objects/handcart-porter'
import { build as cyclistGas } from './objects/cyclist-gas'
import { build as constableAndChildren } from './objects/constable-and-children'
import { build as kerbDeliveries } from './objects/kerb-deliveries'

// One file per object, so that workers on separate machines never edit the same file. This file and plan.ts place them.
export const builders: Record<string, () => T.Object3D> = { 'lot-1': lot1, 'lot-2': lot2, 'lot-3': lot3, 'lot-4': lot4, 'lot-5': lot5, 'lot-6': lot6, 'lot-7': lot7, 'lot-8': lot8, 'lot-9': lot9, 'hung-boards': hungBoards, 'boarded-railings': boardedRailings, 'junction-signals': junctionSignals, 'junction-island': junctionIsland, 'road-surface': roadSurface, 'street-lamp': streetLamp, 'white-van': whiteVan, 'canvas-lorry': canvasLorry, 'people': people,
  'double-decker-bus': doubleDeckerBus, 'red-taxi': redTaxi, 'news-stand': newsStand,
  'hawker-stall': hawkerStall, 'shop-people-west': shopPeopleWest, 'shop-people-east': shopPeopleEast, 'minibus': minibus, 'estate-railing': estateRailing, 'bus-stop-queue': busStopQueue, 'post-box-and-phone': postBoxAndPhone, 'roofscape': roofscape, 'overhead-cables': overheadCables, 'pavement-surface': pavementSurface, 'kerb-bikes': kerbBikes, 'handcart-porter': handcartPorter,
  'cyclist-gas': cyclistGas, 'constable-and-children': constableAndChildren, 'kerb-deliveries': kerbDeliveries }

// A plain front for a lot that is not built: on phones, and on desktop until its turn comes.
function plainFront(storeys: number) {
  const high = storeys * zone.storey + 3.2
  const wall = new T.Mesh(new T.BoxGeometry(zone.lotWidth, high, 8), new T.MeshLambertMaterial({ color: '#8f887a' }))
  wall.position.set(zone.lotWidth / 2, high / 2, 4)
  return wall
}

// The zone is heavy (nine full street fronts and some thirty street objects), so it is not built during the start.
// Plain fronts go up at once. Then one object is built at a time between frames, nearest the walk
// first. Phones keep the plain fronts: the zone must not add to their memory. A capture (?studyCapture) builds it all
// at once, and window.fableZoneReady says when the zone is complete.
export function fableZone(g: T.Group) {
  const group = new T.Group(), jobs: (() => void)[] = []
  group.name = 'fable-zone'
  // Kept out of the street's merged batches: it is built after them in the game, and a capture must draw the same.
  group.userData.live = true
  const place = (key: string, x: number, z: number, turn: number) => {
    const made = builders[key]()
    made.position.set(x, 0, z)
    made.rotation.y = turn
    made.name = 'fable-' + key
    group.add(made)
    made.updateMatrixWorld(true)
    // People take their pose where they stand.
    made.traverse(o => (o.userData.settle as (() => void) | undefined)?.())
  }
  lots.forEach(([key, storeys], i) => {
    const x = zone.west + i * zone.lotWidth, plain = plainFront(storeys)
    plain.position.x += x
    group.add(plain)
    jobs.push(() => { group.remove(plain); plain.geometry.dispose(); place(key, x, 0, 0) })
  })
  for (const [key, x, z, turn] of [...things].sort((one, other) => one[1] - other[1])) jobs.push(() => place(key, x, z, turn))
  g.add(group)
  g.updateMatrixWorld(true)
  const ready = () => { (globalThis as { fableZoneReady?: boolean }).fableZoneReady = true }
  if (lightGraphics) return ready()
  if (new URLSearchParams(location.search).has('studyCapture')) { for (const job of jobs) job(); return ready() }
  // A computer's loading screen builds it all with this. Otherwise it follows during play.
  group.userData.buildNext = () => { jobs.shift()?.(); return jobs.length }
  const next = () => {
    const job = jobs.shift()
    if (!job) return ready()
    job()
    setTimeout(next, 120)
  }
  // Wait until the start has finished (its progress bar is full) before the first one.
  const wait = () => {
    const bar = document.querySelector<HTMLProgressElement>('#startup progress')
    setTimeout(!bar || bar.value >= 100 ? next : wait, 2000)
  }
  wait()
}

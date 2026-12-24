import * as T from 'three'
import { banner } from './banner'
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

export function fableZone(g: T.Group) {
  const group = new T.Group()
  group.name = 'fable-zone'
  lots.forEach(([key], i) => {
    const lot = builders[key]()
    lot.position.set(zone.west + i * zone.lotWidth, 0, 0)
    lot.name = 'fable-' + key
    group.add(lot)
  })
  for (const [key, x, z, turn] of things) {
    const thing = builders[key]()
    thing.position.set(x, 0, z)
    thing.rotation.y = turn
    thing.name = 'fable-' + key
    group.add(thing)
  }
  const sign = banner()
  sign.position.set(zone.west + .15, 0, 0)
  group.add(sign)
  g.add(group)
  g.updateMatrixWorld(true)
  // People take their pose where they stand.
  group.traverse(o => (o.userData.settle as (() => void) | undefined)?.())
}

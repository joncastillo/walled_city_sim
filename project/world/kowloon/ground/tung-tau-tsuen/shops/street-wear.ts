import * as T from 'three'
import { about } from '../../../../../../engine/tag'
import { carriageway, pavement, slabsOf } from '../../../../../components/street/road-wear'
import { kerbParked, parked, road, stalls, standing } from './plan'

// Where the wear of components/street/road-wear lies on this road: oil under the standing vehicles, grease and gum
// by the stalls, stains round the iron already in the slabs. The stretch east of the walk's first end has its own.
export const wornEast = 17.26

// Mei Tung House's market: a row of stalls behind the far kerb (north-block/estate-market.ts).
const marketRow = [-11, -6, -1, 6, 11].map(x => ({ x, z: road.farWalk + 2.4, reach: 1.2 }))

export function streetWear(g: T.Group, west: number, city: T.Mesh, far: T.Mesh) {
  const { curb, farCurb, farWalk, lanes } = road
  // The kerb stones take 0.16 m of each edge (components/street/kerb).
  const vehicles = [
    ...kerbParked.map(v => ({ x: v.x, z: lanes[v.lane], nose: v.lane ? 1 as const : -1 as const, length: v.length })),
    { x: parked.x, z: parked.z, nose: -1 as const, length: parked.halfLength * 2 },
  ]
  about(g, 'road-asphalt', () => { g.add(carriageway({ west, east: wornEast, curb, farCurb, lanes, standing: vehicles })) })
  const busy = [
    ...stalls.map(s => ({ x: (s.west + s.east) / 2, z: (s.north + s.south) / 2, reach: 1.3 })),
    ...standing.filter(s => ['kerb-goods', 'front-cart', 'front-heap-mid', 'front-heap-west', 'litter-bin-estate', 'bus-stop', 'front-basin'].includes(s.id))
      .map(s => ({ x: s.x, z: s.z, reach: .9 })),
    ...marketRow,
  ]
  // The five covers of pavement-things.ts.
  const iron = [[-22.4, .45], [-16.1, .7], [-7.8, .4], [1.6, .65], [13.2, .5]].map(([x, z]) => ({ x, z: curb * z, size: .34 }))
  about(g, 'road-pavement', () => {
    g.add(pavement({ west, east: wornEast, near: curb, far: 0, shop: 0, slabAt: slabsOf(city), busy, iron, seed: 1 }))
    g.add(pavement({ west, east: wornEast, near: farWalk, far: farCurb, shop: farWalk, slabAt: slabsOf(far), busy, iron: [], seed: 2 }))
  })
}

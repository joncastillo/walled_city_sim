import * as T from 'three'
import { crowdedWall } from '../../household/crowded-wall'
import { bunkBed, drawers, sink, stoveCounter, tvSet, wardrobe, washing } from '../../household/flat-furniture'
import { foldingTable } from '../../household/folding-table'
import { hungBags } from '../../household/hung-bags'
import { plasticChair } from '../../household/plastic-chair'

// What fills a small home: beds, shelves up to the ceiling, washing across the room and a stove by the drain.
// Origin on the floor at the middle of the back wall. The wall runs along X and the room opens toward +Z.
type Room = { group: T.Group, left: number, right: number, put: (thing: T.Object3D, x: number, y: number, z: number, turn?: number) => void }
const ROUND = Math.PI, SHELF = .03, LINE = 2.42
const pick = <V>(list: V[], seed: number) => list[seed%list.length]

function room(width: number): Room {
  const group = new T.Group()
  return {
    group, left:-width/2, right:width/2,
    put(thing, x, y, z, turn = 0) {
      thing.position.set(x,y,z)
      thing.rotation.y = turn
      group.add(thing)
    },
  }
}

// A bed and a packed wall.
export function backRoom(seed = 0, width = 2.7) {
  const { group, left, right, put } = room(width)
  put(bunkBed(1.45,.72,2,seed+20),left+.82,0,.42,ROUND)
  put(crowdedWall(1.35,111+seed,'upper'),left+.85,0,SHELF)
  put(crowdedWall(.95,31+seed),right-.58,0,SHELF)
  if (seed%3 !== 1) put(washing(1.3,seed+2),seed%3 ? -.05 : .15,LINE,.95)
  return group
}

// A living room with its kitchen at the right, against the wall of the toilet, where the water comes up.
export function livingRoom(seed = 0, width = 3.5) {
  const { group, left, right, put } = room(width), chest = seed%3 === 0
  if (chest) put(wardrobe(.8,1.7,.44,undefined,9),left+.78,0,.26)
  else put(bunkBed(1.4,.7,2,seed+40),left+.78,0,.42,ROUND)
  put(crowdedWall(1.2,121+seed,'upper'),left+.8,0,SHELF)
  put(hungBags(4,seed+2),left+1.3,1.72,.04)
  put(crowdedWall(.8,51+seed,chest ? 'all' : 'upper'),left+1.95,0,SHELF)
  if (!chest) {
    put(drawers(.7,.75,.4),left+1.95,0,.24)
    put(tvSet(seed+7),left+1.95,.75,.26)
  }
  put(foldingTable(pick(['#8a3524','#5b6d5a','#7a6a4a'],seed),!chest),left+1.3,0,1.55,ROUND/2)
  put(sink(),right-.92,0,.2)
  put(stoveCounter(.62,seed+3),right-.39,0,.29)
  return group
}

// A narrow room let to a lodger.
export function lodgerRoom(seed = 0, width = 2.25) {
  const { group, left, right, put } = room(width)
  put(crowdedWall(.62,71+seed),left+.41,0,SHELF)
  put(bunkBed(1.35,.7,2,seed+60),right-.75,0,.4,ROUND)
  put(crowdedWall(1.2,131+seed,'upper'),right-.75,0,SHELF)
  if (seed%3 === 1) put(washing(1.3,seed+2),0,LINE,.95)
  return group
}

// A room with a window at the right, on the street.
export function frontRoom(seed = 0, width = 3.8) {
  const { group, left, right, put } = room(width)
  put(seed%3 ? drawers(.7,.75,.4) : wardrobe(.7,1.7,.44,undefined,seed),left+.45,0,.24)
  put(plasticChair(pick(['#a8483a','#4a6f86','#6f8a5a'],seed)),left+.9,0,1.7,ROUND/2+.3)
  put(crowdedWall(1.05,91+seed),left+1.45,0,SHELF)
  put(foldingTable(pick(['#5b6d5a','#8a3524','#6a7c84'],seed)),left+1.7,0,1.5,ROUND/2)
  put(bunkBed(1.6,.75,2,seed+1),right-.93,0,.45,ROUND)
  put(crowdedWall(1.4,141+seed,'upper'),right-.96,0,SHELF)
  put(washing(1.2,seed+5),pick([.5,-1,.7],seed),LINE,1.05)
  return group
}

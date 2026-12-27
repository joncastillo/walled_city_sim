// The fit-out of Mei's loft, laid over the painted shell. All of it is inferred: no photograph shows the loft.
import * as T from 'three'
import { about } from '../../../../../../engine/tag'
import { east } from './east'
import { north as northWall } from './north'
import { atticFloor, north, west } from './plan'
import { room } from './room'
import { south } from './south'
import { west as westWall } from './west'

export function atticFinish(parent: T.Object3D) {
  const g = new T.Group()
  g.position.set(west, atticFloor, north)
  g.userData.storey = 5
  parent.add(g)
  about(g, 'home-walls', () => {
    for (const part of [room, east, northWall, south, westWall]) part(g)
  })
  g.traverse(o => { o.userData.excludeFromBake = true })
}

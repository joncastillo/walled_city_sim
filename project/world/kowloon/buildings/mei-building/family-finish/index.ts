// The 5 / F family home's own walls, floor, ceiling and fit-out, laid over the plain shell. All of it is inferred:
// no photograph shows this home. It stands outside the floor's light bake, lit live like the 10 / F flats.
import * as T from 'three'
import { about } from '../../../../../../engine/tag'
import { east } from './east'
import { north as northWall } from './north'
import { floorAt, north, west } from './plan'
import { room } from './room'
import { south } from './south'
import { west as westWall } from './west'

export function familyFinish(parent: T.Object3D) {
  const g = new T.Group()
  g.position.set(west, floorAt, north)
  g.userData.storey = 5
  g.userData.excludeFromBake = true
  parent.add(g)
  about(g, 'home-walls', () => {
    for (const part of [room, east, northWall, south, westWall]) part(g)
  })
  g.traverse(o => { o.userData.excludeFromBake = true })
}

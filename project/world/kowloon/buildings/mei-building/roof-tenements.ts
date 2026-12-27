import * as T from 'three'
import { box } from '../../../../../engine/objects'
import { doorway, type Placed } from './layout'

// Nothing here is seen: these are the boxes the storey's baked light was made from. tenth-landing draws the landing.
const unseen = new T.MeshStandardMaterial({ visible: false })

export function roofTenements(g: T.Group, y: number, rooms: Placed[]) {
  const [landing, front, side] = rooms
  const entry = doorway(front), gate = doorway(side)
  // The salvaged frame and lapped sheets over the short partition.
  const z = entry.north, start = entry.east, end = landing.x + landing.room.width
  const bay = (end - start - .09) / 3
  for (const x of [entry.west - .045, ...[0, 1, 2, 3].map(i => start + .045 + i * bay)])
    box(g, [x, y + 1.26, z - .036], [.09, 2.52, .072], unseen)
  for (const h of [.19, 1.27, 2.12])
    box(g, [(start + end) / 2, y + h, z - .086], [end - start, .078, .028], unseen)
  for (let i = 0; i < 3; i++) {
    const x = start + .09 + bay * i
    box(g, [x + (bay - .09) / 2, y + 1.25, z - .006], [bay - .09, 2.5, .012], unseen)
    for (let j = 0; j < 7; j++) box(g, [x + (j + .5) * (bay - .09) / 7, y + 1.25, z - .021], [.019, 2.5, .018], unseen)
  }
  box(g, [(entry.east + entry.west) / 2, y + 2.11, z - .034], [.86, .12, .068], unseen)
  for (const at of [gate.north - .04, gate.south + .04])
    box(g, [gate.east + .035, y + 1.26, at], [.07, 2.52, .08], unseen)
  // Shoring under the roof slab.
  for (const x of [-4.84, -3.28, -1.71])
    box(g, [x, y + 2.45, landing.z + landing.room.depth / 2], [.102, .14, landing.room.depth], unseen)
}

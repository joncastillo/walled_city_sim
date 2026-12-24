// The tenants' own storey on the old roof: a screen of lapped sheets on salvaged timber, raw brick at the stair exit,
// shoring under the slab, a screed patched by hand and a bare bulb. Building metres. All of it is inferred.
import * as T from 'three'
import { box, random, rod, wire } from '../../../../engine/objects'
import { painted } from '../../../../materials/painted'
import { reclaimed } from '../../../../materials/reclaimed'
import { onWall, windowFrame } from './flat-kit'
import { doorway, type Placed } from './layout'
import { brickWall } from './roof-brick'
import { bareBulb } from './roof-bulb'
import { corrugated, screed, fixings } from './roof-sheets'

const unseen = new T.MeshStandardMaterial({ visible: false })

// The passage's own window on the lane side gets the same joinery as the flats'.
function passageWindow(g: T.Group, { x, z, room }: Placed, y: number) {
  const storey = new T.Group(), east = x + room.width
  storey.position.y = y
  g.add(storey)
  const wall = onWall(storey, { from: [east, z], to: [east, z + room.depth] })
  for (const w of room.windows) windowFrame(wall, w.from, w.to, w.sill, w.head, null)
}

export function roofTenements(g: T.Group, y: number, rooms: Placed[]) {
  const [landing, front, side] = rooms
  const entry = doorway(front), gate = doorway(side)
  const timber = reclaimed(2), zinc = painted('iron', '#98a99d')
  // A salvaged frame and lapped sheets over the short partition.
  const z = entry.north, start = entry.east, end = landing.x + landing.room.width
  const bay = (end - start - .09) / 3
  for (const x of [entry.west - .045, ...[0, 1, 2, 3].map(i => start + .045 + i * bay)])
    box(g, [x, y + 1.26, z - .036], [.09, 2.52, .072], timber)
  for (const h of [.19, 1.27, 2.12])
    box(g, [(start + end) / 2, y + h, z - .086], [end - start, .078, .028], reclaimed(1))
  for (let i = 0; i < 3; i++) {
    const x = start + .09 + bay * i
    // The flat boxes are counted by the floor's baked light, so they stay, unseen, behind the corrugated sheet.
    box(g, [x + (bay - .09) / 2, y + 1.25, z - .006], [bay - .09, 2.5, .012], unseen)
    for (let j = 0; j < 7; j++) box(g, [x + (j + .5) * (bay - .09) / 7, y + 1.25, z - .021], [.019, 2.5, .018], unseen)
    corrugated(g, x, x + bay - .09, y, z - .018, i)
  }
  fixings(g, start, bay, y, z)
  box(g, [(entry.east + entry.west) / 2, y + 2.11, z - .034], [.86, .12, .068], timber)
  for (const at of [gate.north - .04, gate.south + .04])
    box(g, [gate.east + .035, y + 1.26, at], [.07, 2.52, .08], timber)
  passageWindow(g, landing, y)
  brickWall(g, landing.x, -2.65, y, landing.z)
  screed(g, landing, y)
  // Shoring under the roof slab, wedged tight, and a bare light on a sagging supply.
  const r = random(61), mid = landing.z + landing.room.depth / 2
  for (const x of [-4.84, -3.28, -1.71]) {
    box(g, [x, y + 2.45, mid], [.102, .14, landing.room.depth], timber)
    for (const end of [-1, 1]) {
      const at = mid + end * (landing.room.depth / 2 - .06 - r() * .03)
      rod(g, [x - .056, y + 2.43, at], [x - .052, y + 2.43, at], .011, '#3c2a1e', 7)
      rod(g, [x + .056, y + 2.43, at], [x + .052, y + 2.43, at], .011, '#3c2a1e', 7)
    }
  }
  wire(g, [[-4.84, y + 2.39, -1.6], [-4.21, y + 2.21, -1.48], [-3.28, y + 2.39, -1.59], [-2.55, y + 2.26, -1.4], [-1.71, y + 2.39, -1.58]], .007)
  // Twine holds the sag up where it crosses each timber.
  for (const x of [-4.84, -3.28, -1.71]) rod(g, [x, y + 2.385, -1.59], [x, y + 2.4, -1.59], .014, '#8a7650', 8)
  wire(g, [[-3.28, y + 2.39, -1.59], [-3.276, y + 2.28, -1.588], [-3.28, y + 2.15, -1.59]], .004)
  bareBulb(g, -3.28, y + 2.15, -1.59)
}

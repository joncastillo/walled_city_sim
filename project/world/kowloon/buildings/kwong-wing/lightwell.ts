import * as T from 'three'
import { registerRoom } from '../../../../../engine/batch-visibility'
import { lightwellRuns } from '../../../../components/plumbing/lightwell-runs'
import { box, rod, wire } from '../../../../../engine/objects'
import { about } from '../../../../../engine/tag'
import { wallFinish } from '../../../../materials/wall-finish'
import { link } from '../../crossing'
import { southEdge } from './footprint'
import { floorY, lot } from './plan'
import { well, wellDoor, wellEntry } from './well-plan'
export { well, wellDoor }

const wallBase = wellEntry.head + wellEntry.lintel
const roofY = well.height - .7
const hatch = [well.west + .55, well.west + 1.2, well.north + .16, well.south - .28]

export function registerWell(scene: T.Scene) {
  const { west, east, north, south } = well
  const [x0,x1,z0,z1] = hatch
  const box = (a:number,b:number,c:number,d:number,e:number,f:number) =>
    new T.Box3(new T.Vector3(a,b,c),new T.Vector3(d,e,f))
  registerRoom(scene, box(west,0,north,east,roofY,south), [
    box(wellDoor.from,0,north,wellDoor.to,wellDoor.head,north),
    box(east,0,north,east,wellEntry.head,south),
    box(x0,roofY,z0,x1,roofY,z1),
  ])
}

// Where Mei can stand: the doorway through Kwong Wing's wall, and the foot of the well short of the gate at its end.
export function inWell(x: number, z: number, r: number) {
  if (x > wellDoor.from + .05 + r && x < wellDoor.to - .05 - r && z >= lot.south - r - .06 && z < well.north + r + .06) return true
  return x > well.west + .5 + r && x < well.east - r && z > well.north + .02 + r && z < well.south - .02 - r
}

// Without 'fittings' only its walls and ledges. Each storey's baked light has the ledge at its height.
export function lightwell(g: T.Group, fittings = true) {
  const { west, east, north, south, height } = well
  const width = south - north - .04, depth = east - west, middle = (west + east) / 2
  if (fittings) {
    // The piece looks west: its back wall and ledges close the far end.
    const piece = lightwellRuns({ width, depth, height, storey: floorY(2) - floorY(1), first: floorY(1), tall: true,
      door: [wellDoor.from - middle, wellDoor.to - middle, wellDoor.head], endOpen: wallBase })
    piece.position.set(middle, 0, (north + south) / 2)
    piece.rotation.y = Math.PI / 2
    // Keep the shaft lining with its own fittings, outside apartment lightmap receivers.
    about(g, 'pipe', () => {
      g.add(piece)
      box(g, [middle, height / 2, (south + link.b) / 2], [depth, height, link.b - south],
        wallFinish('cement', 33, '#6f6a5e', .9))
    })
  }
  about(g, 'wing-walls', () => {
    const wall = wallFinish('cement', 33, '#6f6a5e', .9)
    // A shallow raised screed covers the sloping joint at the sill.
    const toe = southEdge(west)
    box(g, [middle, -.057, (toe + south) / 2], [depth, .12, south - toe], wall)
    // Over the passage the neighbouring lot closes the well.
    box(g, [east + .05, (wallBase + height) / 2, (north + south) / 2], [.1, height - wallBase, south - north], wall)
    // A scrap of old roofing across the head of the well leaves only a small patch of sky (P31).
    const z0 = toe, z1 = south
    const [h0, h1, k0, k1] = hatch
    const roof = wallFinish('cement', 36, '#26231d', .6)
    for (const [a, b, c, d] of [[west, h0, z0, z1], [h1, east, z0, z1], [h0, h1, z0, k0], [h0, h1, k1, z1]])
      box(g, [(a + b) / 2, roofY, (c + d) / 2], [b - a, .05, d - c], roof)
    // Its ledges and two drain pipes, seen by looking straight up.
    for (let y = floorY(2); y < height; y += floorY(2) - floorY(1))
      box(g, [east - .09, y, (north + south) / 2], [.18, .09, south - north - .04], wall)
    for (const [z, radius] of [[north + .34, .055], [south - .28, .032]]) {
      rod(g, [east - .25, 4.2, z], [east - .25, height - .5, z], radius, '#3f3d37', 8)
      rod(g, [east - .25, 4.2, z], [east, 4.2, z], radius, '#3f3d37', 8)
    }
    // A barred vent and slack cables on the stretch below the pipes.
    const mid = (north + south) / 2
    box(g, [east - .01, 3.5, mid - .2], [.02, .6, .5], '#0b0a09')
    for (const y of [3.18, 3.82])
      box(g, [east - .03, y, mid - .2], [.06, .025, .52], '#3a332b')
    for (let z = mid - .42; z < mid + .05; z += .09) rod(g, [east - .05, 3.18, z], [east - .05, 3.82, z], .007, '#3a332b', 5)
    for (const [y, sag] of [[2.9, .3], [3.9, .18], [4.6, .5]])
      wire(g, [[east - .05, y, north], [east - .12, y - sag, mid], [east - .05, y + .12, south]], .008, '#161513')
  })
}

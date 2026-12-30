import { tag } from '../../../../../engine/tag'
import { cableEnds, northBox, southBox, trunkX, trunkY } from './end-runs'
import * as T from 'three'
import { random, rod, wire, type XYZ } from '../../../../../engine/objects'
import { aged } from '../../../../materials/oxidation'
import { roofSheet, roofSheetGeometry } from '../../../../components/architecture/roof-sheet'
import { carry } from '../../../../components/architecture/roof-sheet/shelf'
import { hanger } from '../../../../components/plumbing/pipe-fittings'
import { openSpans } from './photo-pipes'
import { couplingAt } from '../../../../components/plumbing/pipe'

export function hangPipe(pipe: T.Group, radius: number, ceiling: number) {
  const top = ceiling - pipe.position.y
  for (let i = 2; couplingAt(i) < 20; i += 2) {
    const z = couplingAt(i)
    tag(hanger(pipe, [0, 0, z], radius, top), 'lane-pipe-hanger')
  }
}

const span = 20 / 8

const shelf = { width: .72, length: 2.2, x: -.42, y: 2.62, mid: -1.7, seed: 733 }

function positionShelf(sheet: T.Object3D) {
  sheet.position.set(shelf.x, shelf.y, shelf.mid)
  sheet.rotation.set(.02, .05, -.06)
  sheet.updateMatrix()
}

// Prebuilt streets skip wiring(). Derive the outlets from the same bent sheet in both paths.
export function runoffEdge(): XYZ[] {
  const { width, length, seed } = shelf
  const geometry = roofSheetGeometry(width, length, random(seed))
  const pose = new T.Object3D()
  positionShelf(pose)
  const at = geometry.attributes.position
  const edge: XYZ[] = []
  for (let i = 0; i < at.count; i++) if (at.getX(i) < -width / 2 + 1e-4) {
    edge.push(new T.Vector3().fromBufferAttribute(at, i).applyMatrix4(pose.matrix).toArray())
  }
  geometry.dispose()
  return edge
}

export function feeds(g: T.Group, side: number, z: number, x: number) {
  const bracket = 8 - span * Math.round((8 - z) / span)
  for (const delta of [-0.012, 0.012]) {
    const line: XYZ[] = [[x - side * 0.014, 2.23, z], [x, 2.36, z + delta],
      [x, 2.62, z + delta], [side * .66, 2.642, bracket + delta]]
    if(side>0) line.push([-.66,2.642,bracket+delta])
    wire(g,line,.012)
  }
}

// The sheet by the stair approach, in the open stretch between two runs of hung pipes, where the water comes off
// the roofs. It has its own random run and is lit live, so neither the other things here nor the baked light move.
function runOffSheet(g: T.Group, jute: T.Material) {
  const { width, length, x, y, mid, seed } = shelf
  const sheet = roofSheet(width, length, '#a3a8a5', random(seed))
  positionShelf(sheet)
  carry(sheet, width, length)
  const made: T.Object3D[] = [sheet]
  for (const side of [-1, 1]) for (const end of [-1, 1]) {
    const at = mid + end * length * .34, edge = x + side * width * .44
    made.push(wire(g, [[edge, y - .02, at], [edge + side * .02, y + .1, at], [edge, 3.32, at + end * .05]], .004, jute))
  }
  g.add(tag(sheet, 'lane-cable-shelf'))
  for (const part of made) {
    tag(part, 'lane-cable-shelf')
    part.traverse(o => { o.userData.excludeFromBake = true })
  }
}

export function wiring(g: T.Group, r: () => number) {
  const steel = aged('#56594e')
  const jackets = ['#2e2c20', '#201e1a', '#3e3029', '#1b2625', '#716956']
  const jute = aged('#4b4234')
  cableEnds(g)
  for (const z of [8, -12]) {
    const end = z > 0 ? 1 : -1
    rod(g,[z > 0 ? -2.09 : -1.51,2.59,z],[-.275,2.59,z],.022,steel)
    rod(g,[-.34,2.59,z],[-.34,2.637,z+end*.44],.013,steel)
  }
  // Scrap roofing sheets hang from the rails as rough shelves for the cables.
  const shelves: { x: number, y: number, from: number, to: number }[] = []
  const shelfEnd = -10.6
  for (let z = 7.1; z > -11.2;) {
    const full = 1.15 + r() * 1.05, width = .55 + r() * .3
    // The sheets stop short of the hung pipes and cables, which they hid from below. The photographs of
    // those show no roofing under them. Trimmed rather than left out, so the random run after it is unchanged.
    const length = Math.max(.01, Math.min(full, z - shelfEnd)), kept = length >= .5 && !openSpans.some(([from, to]) => z > to && z - length < from)
    const x = -.5 + r() * .34, y = 2.6 + r() * .07, mid = z - length / 2
    const sheet = roofSheet(width, length, ['#b08d74', '#a3a8a5', '#c09a7a', '#8f9a94'][Math.floor(r() * 4)], r)
    sheet.position.set(x, y, mid)
    sheet.rotation.set((r() - .5) * .07, (r() - .5) * .3, (r() - .5) * .17)
    if (kept) {
      carry(sheet, width, length)
      g.add(tag(sheet, 'lane-cable-shelf'))
    }
    for (const side of [-1, 1]) for (const end of [-1, 1]) {
      const at = mid + end * length * (.3 + r() * .12), edge = x + side * width * .44
      const tie = tag(wire(g, [[edge, y - .02, at], [edge + side * .02, y + .1, at], [edge + (r() - .5) * .1, 3.32, at + (r() - .5) * .16]], .004, jute), 'lane-cable-shelf')
      if (!kept) g.remove(tie)
    }
    if (kept) shelves.push({ x, y, from: z, to: z - length })
    z -= full + (r() < .35 ? -.12 : .1 + r() * .75)
  }
  runOffSheet(g, jute)
  // Only the noodle sign and fixture branches cross to the opposite wall.
  wire(g,[[-trunkX,trunkY,-1.95],[.28,2.64,-1.96],[.91,2.395,-1.95]],.014)
  for(const z of [5.02])
    wire(g,[[-.66,2.642,z],[.03,2.61,z],[z>0?.34:.38,2.61,z]],.012)
  for (let i = 0; i < 30; i++) {
    const home = -.82 + r() * .62
    const points: XYZ[] = [[-.66 + r() * .18, 2.642, southBox]]
    for (let z = 7.5; z > -11.6; z -= .5 + r() * .5) {
      const shelf = shelves.find(s => z < s.from && z > s.to)
      const x = T.MathUtils.clamp(home + (r() - .5) * .3, shelf ? shelf.x - .3 : -.85, shelf ? shelf.x + .3 : .1)
      // Cables pile up on a sheet and droop between sheets.
      const high = shelf ? shelf.y + .02 + r() * .075 : 2.6 - r() ** 2 * .17
      // Where a traced tangle hangs, the lane's own runs are gathered along the left wall out of its way.
      points.push(openSpans.some(([from, to]) => z < from + .4 && z > to - .4) ? [-.9 + (x + .85) * .25, high + .3, z] : [x, high, z])
    }
    points.push([-.66 + r() * .18, 2.642, northBox])
    wire(g, points, .006 + r() ** 2 * .012, jackets[i % jackets.length])
  }
}

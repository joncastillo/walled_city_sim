import type { Group, Mesh, MeshStandardMaterial } from 'three'
import { tag } from '../../../../../engine/tag'
import { skySlot } from './lane-floor'
import { fallenSheet } from '../../../../components/architecture/fallen-sheet'
import { danglingWires } from '../../../../components/electrical/dangling-wires'
import { fallenWires } from '../../../../components/electrical/fallen-wires'

// Storm and rot damage on the west side under the cable shelves, south of Mei's lot.
// New dressing for this lane: no photograph shows this particular fall, so all of it is inferred.
// The east side of the lane stays clear for walking.
export const sheetAt = { x: -1.082, z: 5.42 }

export function fallenServices(g: Group) {
  // The heap spills out of the recess beside the wall pier.
  const at = { x: -.66, z: 3.66 }
  const heap = fallenWires({ spread: [.46, .36], caught: [
    { from: [-.22, -.12], to: [-.5, 2.6, -.16] },
    { from: [-.3, .05], to: [-.42, 2.55, .1] },
    { from: [.06, .14], to: [.34, 2.58, .34] },
  ] })
  heap.position.set(at.x, 0, at.z)
  g.add(tag(heap, 'lane-fallen-wires'))

  // A shelf sheet from overhead, lying with its west edge up against the painted wall, below the lettering.
  const sheet = fallenSheet({ width: .68, length: 1.42, rest: .27 })
  sheet.position.set(sheetAt.x, 0, sheetAt.z)
  // Like the litter in the lane, its zinc takes the pale of the sky slot, so it does not sink into the dark.
  const zinc = (sheet.getObjectByName('zinc') as Mesh).material as MeshStandardMaterial
  zinc.envMap = skySlot()
  zinc.envMapIntensity = .55
  g.add(tag(sheet, 'lane-fallen-sheet'))

  // What is left overhead: torn tails over the heap, two slack runs and the snapped lashings.
  // Only the ends over the heap and beside the wall reach low; the walking line stays clear.
  g.add(tag(danglingWires({
    tails: [
      { at: [-.78, 2.58, 3.45], drop: 1.15 }, { at: [-.66, 2.6, 3.52], drop: .72, sway: [.06, .05] },
      { at: [-.83, 2.56, 3.72], drop: 2.1, sway: [-.12, -.06] }, { at: [-.45, 2.6, 4.28], drop: .95, sway: [-.05, .08] },
      { at: [-.93, 2.55, 4.55], drop: 1.45, sway: [-.1, .02] }, { at: [-.3, 2.62, 3.62], drop: .55 },
      { at: [-.72, 2.57, 4.86], drop: .62 }, { at: [-.54, 2.59, 3.95], drop: .84, sway: [.04, -.04] },
    ],
    loops: [
      { from: [-.8, 2.6, 3.3], to: [-.62, 2.58, 4.7], sag: .48 }, { from: [-.5, 2.6, 3.6], to: [-.86, 2.56, 5.3], sag: .3 },
      { from: [-.34, 2.62, 3.25], to: [-.4, 2.6, 4.15], sag: .22 },
    ],
    ties: [[-.79, 2.56, 3.42], [-.47, 2.6, 4.24], [-.9, 2.54, 4.52], [-.64, 2.58, 3.9], [-.34, 2.6, 3.56], [-.7, 2.56, 4.9], [-.58, 2.57, 4.4]],
  }), 'lane-dangling-wires'))
}

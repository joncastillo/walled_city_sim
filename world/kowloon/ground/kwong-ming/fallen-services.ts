import type { Group } from 'three'
import { tag } from '../../../../engine/tag'
import { fallenWires } from '../../../../components/electrical/fallen-wires'

// Storm and rot damage on the west side under the cable shelves, south of Mei's lot.
// New dressing for this lane: no photograph shows this particular fall, so all of it is inferred.
// The east side of the lane stays clear for walking.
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
}

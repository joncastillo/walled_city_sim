import * as T from 'three'

// Patches of wall that a door, gate or pasted sheet occupies. Pipes and hoses that would run through one are left out,
// whichever part of the block asked for them, when the merged mesh is made.
const claims: T.Box3[] = []
export const claim = (box: T.Box3) => void claims.push(box.expandByScalar(.14))
export const claimed = (box: T.Box3) => claims.some(c => c.intersectsBox(box))

// An opening from a to b on the plan, from the ground to the given height.
export const claimOpening = (a: [number, number], b: [number, number], height = 2.1) =>
  claim(new T.Box3(new T.Vector3(Math.min(a[0], b[0]), 0, Math.min(a[1], b[1])), new T.Vector3(Math.max(a[0], b[0]), height, Math.max(a[1], b[1]))))

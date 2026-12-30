import * as T from 'three'
import type { Person } from '.'
import { holdAt, turnIn } from './clip'
import { HAND_SHAPES, rod } from './hand'
import { holdOf, palmOf } from './pose'

// Fit once in wrist space. grip() aligns the curl axis with the shaft on every stroke.
export function knifeGrip(self: Person, radius: number) {
  const axis = self.curl.R
  const palm = new T.Vector3(axis.z, 0, -axis.x)
  const seat = palm.clone().multiplyScalar(radius + .013).setY(-.09)
  let shape = HAND_SHAPES.wrapThin
  let best = Infinity
  if (self.bones.grip1R) {
    const middle = self.jointsIn('R', 'middle', 'flat')[0]
    const ring = self.jointsIn('R', 'ring', 'flat')[0]
    const centre = middle.lerp(ring, .5)
    // A shaft too far out catches the first joint and leaves the ends hooked in space.
    // Try a few seats under the knuckles. Prefer both pads curled back onto the wood.
    for (const depth of [.011, .014, .017]) for (const advance of [0, .004, .008]) {
      const at = centre.clone().addScaledVector(palm, radius + depth)
      at.y -= advance
      const wood = rod(at.clone().addScaledVector(axis, -.06), at.clone().addScaledVector(axis, .06), radius)
      const pose = self.wrap('R', wood, { free: 'wrapThin', gap: .0006 })
      let cost = 0
      for (const finger of ['middle', 'ring'] as const) {
        const [a, b, c, tip] = self.jointsIn('R', finger, pose)
        const pad = a.distanceTo(b) * .23
        const gap = wood(c.lerp(tip, .6)) - pad
        cost += Math.abs(gap) + Math.max(0, -gap) * 5 + Math.max(0, at.y - tip.y) * .25
      }
      if (cost < best) {
        best = cost
        seat.copy(at)
        shape = pose
      }
    }
  }
  const world = new T.Vector3()
  return (way: T.Vector3, out: T.Vector3) => {
    self.shape('R', shape)
    world.copy(way).transformDirection(self.model.matrixWorld)
    self.grip('R', world, out)
    return self.model.worldToLocal(self.bones.handR.localToWorld(out.copy(seat)))
  }
}

// Set the knuckles above the cut and let each finger settle separately onto its upper surface.
export function steadyCut(self: Person) {
  const palm = palmOf('L'), level = holdOf('L').dot(palm) + .003
  const press = self.wrap('L', p => level - p.dot(palm), {
    from: { ...HAND_SHAPES.flat, spread: .075, thumb: [.12, .35, 0, 0] },
    most: 'bowl', free: 'flatCarry', gap: .0006,
  })
  const turn = new T.Quaternion(), target = new T.Vector3()
  return (x: number, top: number, z: number, weight: number) => {
    if (weight <= 0) return
    turnIn(self.model, 'L', [0, 0, -1], [0, -1, 0], turn)
    self.model.localToWorld(target.set(x, top + .003, z + .035))
    holdAt(self, 'L', target, turn, weight)
    self.shape('L', press, weight, 'rest')
  }
}

// The bounding box corners rise clear of the rounded meat during a roll.
// Project the actual vertices onto the vertical while the cut is on its edge.
export function cutHeight(meat: T.Mesh) {
  const geometry = meat.geometry
  geometry.computeBoundingBox()
  const bounds = geometry.boundingBox!
  const points = geometry.getAttribute('position')
  return (angle: number) => {
    if (angle === 0) return meat.position.y + bounds.max.y
    if (angle === Math.PI) return -meat.position.y - bounds.min.y
    const up = Math.cos(angle), across = -Math.sin(angle)
    let highest = -Infinity
    for (let i = 0; i < points.count; i++) {
      highest = Math.max(highest, up * points.getY(i) + across * points.getZ(i))
    }
    return up * meat.position.y + highest
  }
}

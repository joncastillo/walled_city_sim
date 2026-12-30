import * as T from 'three'
import type { Person } from '.'
import { HAND_SHAPES, rod } from './hand'
import { inModel, mirrored, placeHand, poseHand } from './finger-play'
import { handTurn, holdOf, palmOf } from './pose'

const brass = new T.MeshStandardMaterial({ color: '#d0aa50', metalness: .78, roughness: .31 })
const paper = new T.MeshStandardMaterial({ color: '#efd9d4', side: T.DoubleSide, roughness: .64 })
const V = T.Vector3

// The wrapper narrows at the twist, then flares out to a crimped edge.
function wrapper() {
  const positions: number[] = [], indices: number[] = []
  const rows = [[-.015, .002], [-.012, .01], [-.005, .014], [.006, .014], [.014, .008], [.018, .004], [.024, .005], [.032, .011]]
  const count = 32
  for (const [j, [x, r]] of rows.entries()) for (let i = 0; i < count; i++) {
    const phase = Math.PI * 2 * i / count, a = phase + .23 * j
    const radius = r + .0003 * j * Math.cos(phase * 7)
    positions.push(x + (j === 7 ? .0016 * Math.sin(phase * 5) : 0), radius * Math.cos(a), radius * Math.sin(a))
    const p = j * count + i, q = j * count + (i + 1) % count
    if (j) indices.push(p - count, q - count, p, p, q - count, q)
  }
  const geometry = new T.BufferGeometry()
  geometry.setAttribute('position', new T.Float32BufferAttribute(positions, 3))
  geometry.setIndex(indices)
  geometry.computeVertexNormals()
  return new T.Mesh(geometry, paper)
}

// The handle and paper follow their own fingers. Solve for the hook from
// the actual posed sweet, even when the wrist reaches its limit.
export function twistSweet(self: Person) {
  const { bones } = self
  // The little finger sits farther into the palm. Tilt the handle
  // across the four bent fingers and allow for the pads of the thumb.
  const grip = holdOf('R').addScaledVector(palmOf('R'), .00437).setY(-.08983)
  const axis = self.curl.R.clone().setY(0).normalize()
  const handleAxis = axis.clone().addScaledVector(palmOf('R'), -.256).setY(-.133).normalize()
  const a = grip.clone().addScaledVector(handleAxis, -.069), b = grip.clone().addScaledVector(handleAxis, .07)
  const hold = self.wrap('R', rod(a, b, .00619), { free: 'wrapThin', gap: 0 })
  const bend = b.clone().addScaledVector(axis, .016).addScaledVector(palmOf('R'), .005)
  const tip = b.clone().addScaledVector(axis, .016).addScaledVector(palmOf('R'), .021)
  const path = [a, grip, b, bend, tip].map(p => mirrored(p, 'L'))
  const tool = new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3(path), 32, .0046, 10), brass)
  tool.name = 'twisting hook'
  bones.handL.add(tool)
  const end = new T.SphereGeometry(.0046, 10, 8)
  for (const point of [a, tip]) {
    const cap = new T.Mesh(end, brass)
    cap.position.copy(point)
    tool.add(cap)
  }

  const centre = holdOf('R').addScaledVector(palmOf('R'), .018).addScaledVector(axis, .023)
  const shape = self.wrap('R', p => p.distanceTo(centre) - .014, {
    from: { ...HAND_SHAPES.flat, thumb: [.3, .31, .08, .08] }, free: 'pinch', gap: 0,
  })
  const piece = wrapper()
  piece.name = 'paper twist'
  piece.position.copy(centre)
  piece.quaternion.setFromUnitVectors(new V(1, 0, 0), palmOf('R'))
  bones.handR.add(piece)
  const contact = centre.clone().addScaledVector(palmOf('R'), .021).addScaledVector(axis, .009)
  const target = new V(), handle = new V(), miss = new V()
  return (time: number) => {
    const t = time % 3.6
    const inspect = T.MathUtils.smoothstep(t, 1.86, 2.67) * (1 - T.MathUtils.smoothstep(t, 2.92, 3.6))
    const twist = Math.sin(t * 7.6) * T.MathUtils.smoothstep(t, 0, .36) * (1 - T.MathUtils.smoothstep(t, 1.55, 1.98))
    const right = handTurn('R', new V(-.37, -.16, -.93), new V(-.93, .31 + .21 * inspect, .11))
    target.set(.048, 1.026 + .063 * inspect + .004 * twist, -.365 + .026 * inspect)
    placeHand(self, 'R', centre, target, right, 1, .57)
    poseHand(self, 'R', shape)
    const left = handTurn('L', new V(.24, -.16, -.96), new V(-.26 + .43 * twist, -1, 0))
    inModel(self, 'R', contact, target)
    target.x -= .065 * inspect
    target.y += .009 * inspect
    handle.copy(grip).sub(tip).applyQuaternion(left).add(target)
    for (let i = 0; i < 3; i++) {
      placeHand(self, 'L', grip, handle, left, 1, .75)
      if (i < 2) handle.sub(inModel(self, 'L', tip, miss).sub(target))
    }
    poseHand(self, 'L', hold)
    return inspect
  }
}

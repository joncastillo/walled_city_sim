import * as T from 'three'
import { box, rod, type XYZ } from '../../../../engine/objects'

// A toothed chain wheel with five spokes, the rear sprocket and a chain of separate links between them.
const front = { x: -.08, y: .29, r: .09 }, rear = { x: -.52, y: .34, r: .038 }, z = .055

export function drivetrain(g: T.Group, metal: T.Material, dark: T.Material) {
  for (const w of [front, rear]) {
    const ring = new T.Mesh(new T.TorusGeometry(w.r - .007, .0045, 5, 36), metal)
    ring.position.set(w.x, w.y, z)
    g.add(ring)
    const teeth = Math.round(w.r * 420)
    for (let i = 0; i < teeth; i++) {
      const a = i * Math.PI * 2 / teeth
      const tooth = box(g, [w.x + Math.cos(a) * w.r, w.y + Math.sin(a) * w.r, z], [.008, .006, .004], metal)
      tooth.rotation.z = a
      tooth.userData.fixed = true // All stay with the ring: turning only the nearest few would bunch them.
    }
  }
  for (let i = 0; i < 5; i++) {
    const a = i * Math.PI * .4 + .3
    rod(g, [front.x, front.y, z], [front.x + Math.cos(a) * .084, front.y + Math.sin(a) * .084, z], .006, metal, 6)
  }
  rod(g, [front.x, front.y, .04], [front.x, front.y, .063], .024, metal, 12)
  rod(g, [rear.x, rear.y, .048], [rear.x, rear.y, .058], .03, dark, 16)
  const lay = (a: XYZ, b: XYZ) => {
    const length = Math.hypot(b[0] - a[0], b[1] - a[1]), count = Math.max(1, Math.round(length / .0127))
    const turn = Math.atan2(b[1] - a[1], b[0] - a[0])
    for (let i = 0; i < count; i++) {
      const t = (i + .5) / count
      const link = box(g, [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, z], [length / count * .82, i % 2 ? .0085 : .007, i % 2 ? .009 : .006], dark)
      link.rotation.z = turn
      link.userData.fixed = true // The chain runs its own path; it does not swing round with the cranks.
    }
  }
  const at = (w: typeof front, a: number): XYZ => [w.x + Math.cos(a) * w.r, w.y + Math.sin(a) * w.r, z]
  lay(at(rear, Math.PI / 2), at(front, Math.PI / 2))
  lay(at(front, -Math.PI / 2), at(rear, -Math.PI / 2))
  for (const [w, from] of [[front, -Math.PI / 2], [rear, Math.PI / 2]] as const)
    for (let i = 0; i < 6; i++) lay(at(w, from + i * Math.PI / 6), at(w, from + (i + 1) * Math.PI / 6))
}

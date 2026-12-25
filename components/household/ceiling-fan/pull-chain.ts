import * as T from 'three'
import { bakelite, brass, lathe, part } from './fittings'

const beadFinish = new T.MeshStandardMaterial({ color: '#ffffff', roughness: .36, metalness: .85 })

// The speed switch's pull: a brass eyelet out of the motor's bottom cap, a bead chain, and a coupling to the
// diamond tag that the drawing ends it in. It hangs from the origin, where it leaves the cap.
export function pullChain() {
  const g = new T.Group()
  const chain = .226, start = -.022
  // The threaded eyelet and its nut.
  part(g, new T.CylinderGeometry(.0048, .0048, .03, 10), brass, 0, -.008)
  part(g, new T.CylinderGeometry(.0078, .0078, .006, 6), brass, 0, -.012)
  part(g, lathe([[.002, -.027], [.0058, -.025], [.0048, -.022]], 12), brass)
  // Beads nearly touching on a fine wire. The lower ones are dulled by years of glue and fingers.
  part(g, new T.CylinderGeometry(.0008, .0008, chain, 4), brass, 0, start - chain / 2)
  const count = 37
  const beads = new T.InstancedMesh(new T.SphereGeometry(.0028, 8, 6), beadFinish, count)
  const at = new T.Matrix4(), bright = new T.Color('#b39256'), dull = new T.Color('#5e4a2a'), tone = new T.Color()
  for (let i = 0; i < count; i++) {
    const t = i / (count - 1)
    beads.setMatrixAt(i, at.makeTranslation(0, start - .004 - t * (chain - .006), 0))
    beads.setColorAt(i, tone.lerpColors(bright, dull, t * t * .85 + (i % 5 === 0 ? .15 : 0)))
  }
  g.add(beads)
  const end = start - chain
  part(g, lathe([[.001, -.013], [.0052, -.012], [.0046, -.006], [.0022, 0]], 12), brass, 0, end)
  part(g, new T.TorusGeometry(.0042, .0011, 6, 16), brass, 0, end - .0165)
  // A bakelite square turned on its corner, its corners and edges rounded by handling.
  const half = .0145, round = .004
  const square = new T.Shape()
  square.moveTo(-half + round, -half)
  square.lineTo(half - round, -half)
  square.quadraticCurveTo(half, -half, half, -half + round)
  square.lineTo(half, half - round)
  square.quadraticCurveTo(half, half, half - round, half)
  square.lineTo(-half + round, half)
  square.quadraticCurveTo(-half, half, -half, half - round)
  square.lineTo(-half, -half + round)
  square.quadraticCurveTo(-half, -half, -half + round, -half)
  const tag = new T.ExtrudeGeometry(square, { depth: .004, bevelThickness: .0018, bevelSize: .0018, bevelSegments: 2, curveSegments: 4 })
  part(g, tag.translate(0, 0, -.002).rotateZ(Math.PI / 4), bakelite, 0, end - .04)
  return g
}

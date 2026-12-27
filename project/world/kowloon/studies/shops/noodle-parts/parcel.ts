import { T, random, wire } from '../kit'
import { label } from './parcel-label'

// Noodles wrapped in brown paper: soft corners, a fold down the back, envelope flaps on both ends,
// and thin straw string crossed and knotted on top. Origin at the middle of the parcel.
export function parcel(w: number, h: number, d: number, paper: T.Material, seed: number) {
  const g = new T.Group(), r = random(seed * 71 + 9)
  const shape = new T.BoxGeometry(w, h, d, 14, 8, 10), at = shape.attributes.position, a = r() * 6
  for (let i = 0; i < at.count; i++) {
    const x = at.getX(i), y = at.getY(i), z = at.getZ(i)
    const u = x / w * 2, v = y / h * 2, s = z / d * 2
    // The ends stay inside the folded flaps laid over them.
    // Round the long edges, pinch the folded ends, and crease the paper lightly.
    const round = 1 - .13 * Math.max(0, v * v + s * s - 1), end = 1 - .2 * Math.abs(u) ** 6
    const crease = .0022 * Math.sin(x * 90 + z * 60 + a) * Math.sin(y * 130 + x * 40) + .0015 * Math.sin(z * 170 + a * 2)
    // The string bites into the wrapping.
    const bite = 1 - .07 * (Math.exp(-(((x - w * .02) / .006) ** 2)) + Math.exp(-((z / .006) ** 2)))
    at.setXYZ(i, x * (1 - .05 * Math.max(0, v * v + s * s - 1)) + crease * (1 - Math.abs(u) ** 8), y * round * end * bite + (y > 0 ? crease : 0), z * round * (1 - .08 * Math.abs(u) ** 6) * bite + crease)
  }
  shape.computeVertexNormals()
  g.add(new T.Mesh(shape, paper))
  // Envelope flaps: two folds meeting on each end.
  for (const end of [-1, 1]) {
    const flap = new T.BufferGeometry(), x = end * (w / 2 + .0024), hd = d * .36, hh = h * .36
    const points = [x, hh, -hd, x, hh, hd, end * (w / 2 + .006), -hh * .1, 0]
    flap.setAttribute('position', new T.Float32BufferAttribute(end > 0 ? [...points.slice(3, 6), ...points.slice(0, 3), ...points.slice(6)] : points, 3))
    flap.setAttribute('uv', new T.Float32BufferAttribute([0, 1, 1, 1, .5, 0], 2))
    flap.computeVertexNormals()
    g.add(new T.Mesh(flap, paper))
  }
  // The maker's printed slip lies on top, caught under the string.
  const slip = label(Math.min(w * .5, .1), d * .7, seed)
  slip.position.set(w * .02, h / 2 + .0016, 0)
  slip.rotation.y = (r() - .5) * .07
  g.add(slip)
  const y = h / 2 + .0032, hd = d / 2, hw = w / 2, t = '#ead59a'
  const x = w * .02
  wire(g, [[x, -y * .8, -hd * 1.02], [x, y * .62, -hd * 1.02], [x, y * .93, -hd * .55], [x, y * .96, 0], [x, y * .93, hd * .55], [x, y * .62, hd * 1.02], [x, -y * .8, hd * 1.02]], .0031, t)
  wire(g, [[-hw * 1.02, -y * .8, 0], [-hw * 1.01, y * .62, 0], [-hw * .7, y * .84, 0], [x, y * .97, 0], [hw * .7, y * .84, 0], [hw * 1.01, y * .62, 0], [hw * 1.02, -y * .8, 0]], .0031, t)
  // Knot with two loops and loose ends.
  for (const s of [-1, 1]) {
    wire(g, [[x, y, 0], [x + s * .018, y + .012, .006 * s], [x + s * .03, y + .004, -.006 * s], [x, y + .002, 0]], .0022, t)
    wire(g, [[x, y + .002, 0], [x + s * .006, y + .004, s * .022], [x + s * .014, y - .002, s * .042]], .002, t)
  }
  const knot = new T.Mesh(new T.SphereGeometry(.0045, 8, 6), new T.MeshStandardMaterial({ color: t, roughness: .7 }))
  knot.position.set(x, y + .002, 0)
  g.add(knot)
  return g
}

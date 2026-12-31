import * as T from 'three'
import { toCreasedNormals } from 'three/addons/utils/BufferGeometryUtils.js'

// A rush sleeping mat rolled up and tied twice. It is one sheet wound in a spiral, so both ends show the coil and
// the air between its turns, and its loose edge makes a step down the front. Lies along X, centred on its axis.

const turns = 3, pitch = .0094, thick = .0064, segments = 22, loose = Math.PI + .45, tieAt = .055
// How far below the axis the roll's own weight flattens it, as a share of its radius.
export const settled = .93

// The sheet's cross-section: out along the outer face, back along the inner one. The loose edge faces the room.
function coil(radius: number, grow = 0) {
  const points: T.Vector2[] = [], inner: T.Vector2[] = []
  for (let i = 0; i <= turns * segments; i++) {
    const t = i / segments, a = loose + t * Math.PI * 2, far = radius - pitch * t
    points.push(new T.Vector2(Math.cos(a) * (far + grow), Math.sin(a) * (far + grow)))
    inner.push(new T.Vector2(Math.cos(a) * (far - thick - grow), Math.sin(a) * (far - thick - grow)))
  }
  return new T.Shape([...points, ...inner.reverse()])
}

// How deep the string bites, as a share of the radius.
const pull = .08

// A length of the coil from x0, drawn in at the ties, slightly telescoped and flat underneath.
function wound(radius: number, x0: number, long: number, steps: number, length: number, grow = 0) {
  const shape = new T.ExtrudeGeometry(coil(radius, grow), { depth: long, steps, bevelEnabled: false })
  shape.translate(0, 0, x0).rotateY(Math.PI / 2)
  const at = shape.attributes.position
  for (let i = 0; i < at.count; i++) {
    const x = at.getX(i), y = at.getY(i), z = at.getZ(i)
    const pinch = 1 - pull * [-tieAt, tieAt].reduce((sum, tie) => sum + Math.exp(-(((x - tie) / .011) ** 2)), 0)
    // The inner turns have crept toward one end.
    const creep = (radius - Math.hypot(y, z)) * .16 * Math.sign(x) * Math.min(1, Math.abs(x) / (length / 2))
    at.setXYZ(i, x + (x > 0 ? creep : creep * .4), Math.max(y * pinch, -radius * settled), z * pinch)
  }
  const smooth = toCreasedNormals(shape, Math.PI / 5), normal = smooth.attributes.normal
  // The ends shade as one face each, however the turns have crept.
  for (let i = 0; i < normal.count; i++) if (Math.abs(normal.getX(i)) > .7) normal.setXYZ(i, Math.sign(normal.getX(i)), 0, 0)
  return smooth
}

// Hemp string round the roll at x, lying on the outer turn and dropping over the step at the loose edge, with the
// knot high on the front and its two ends hanging down the face.
function tie(radius: number, x: number) {
  const gauge = .0021
  // A point on the outside at an angle of the cross-section, as the coil lies once rolled, pinched and settled.
  const on = (angle: number, along = x, lift = gauge * .7) => {
    const t = (((angle - loose) / (Math.PI * 2)) % 1 + 1) % 1, far = (radius - pitch * t) * (1 - pull) + lift
    return new T.Vector3(along, Math.max(Math.sin(angle) * far, -radius * settled), -Math.cos(angle) * far)
  }
  const string = (points: T.Vector3[], closed: boolean, width = gauge) =>
    new T.TubeGeometry(new T.CatmullRomCurve3(points, closed, 'centripetal'), points.length * 2, width, 5, closed)
  const knot = Math.PI - .5, at = on(knot, x, gauge * 1.6)
  return [
    string(Array.from({ length: 26 }, (_, i) => on(loose + .01 + i / 25 * (Math.PI * 2 - .02))), true),
    new T.SphereGeometry(.0048, 8, 6).translate(at.x, at.y, at.z),
    ...[[-.012, .75], [.008, .55]].map(([aside, round]) =>
      string([at, on(knot + round * .5, x + aside * .6, gauge * 1.8), on(knot + round, x + aside)], false, .0013)),
  ]
}

// The rush itself, the cloth tape bound along both edges (seen as a spiral at each end) and along the loose end,
// and the two ties.
// Rolling one is slow and rooms use the same few sizes, so each size is made once and handed out as copies.
type Mat = Record<'rush', T.BufferGeometry> & Record<'binding' | 'string', T.BufferGeometry[]>
const made = new Map<string, Mat>()
export function rolledMat(radius: number, length: number): Mat {
  const key = radius + ' ' + length, mat = made.get(key) ?? roll(radius, length), copy = (part: T.BufferGeometry) => part.clone()
  made.set(key, mat)
  return { rush: copy(mat.rush), binding: mat.binding.map(copy), string: mat.string.map(copy) }
}

function roll(radius: number, length: number): Mat {
  const tape = .007, half = length / 2, tilt = loose - Math.PI
  const edge = new T.BoxGeometry(length, .0075, .003).rotateX(tilt)
  edge.translate(0, -Math.sin(tilt) * (radius - .0008), Math.cos(tilt) * (radius - .0008))
  return {
    rush: wound(radius, -half + tape, length - tape * 2, 24, length),
    binding: [wound(radius, -half, tape, 1, length, .0005), wound(radius, half - tape, tape, 1, length, .0005), edge],
    string: [...tie(radius, -tieAt), ...tie(radius, tieAt)],
  }
}

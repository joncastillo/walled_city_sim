import * as T from 'three'

// The handrail turns into a plaster wall over a much shorter distance
// than the straight runs. Reuse rings from the straight section to keep
// both returns smooth on Low. Finish normal to the fixing plate.
export function streetProfile(tube: T.TubeGeometry, wall: boolean, divide: number) {
  const { path, tubularSegments: n, radialSegments: sides } = tube.parameters
  const { position, normal, uv } = tube.attributes
  const span = .23 / path.getLength()
  const turn = (start: boolean) => {
    const u = start ? span : 1 - span
    const a = path.getPointAt(u), b = path.getPointAt(start ? 0 : 1)
    const c = a.clone().addScaledVector(path.getTangentAt(u), start ? -.115 : .115)
    const d = b.clone()
    d.z += wall ? -.06 : .046
    return new T.CubicBezierCurve3(a, c, d, b)
  }
  const lower = turn(false), upper = wall ? turn(true) : undefined
  const end = Math.round(n * .19)
  // The divider continues up the next flight. Leave that part untouched.
  let first = 0
  if (!wall) while (first < n && path.getPointAt(first / n).z < divide + .05) first++
  const start = wall ? end : first
  const from = wall ? span : first / n
  const axis = new T.Vector3(), side = new T.Vector3(), up = new T.Vector3()
  const dir = new T.Vector3(), point = new T.Vector3(), previous = new T.Vector3()
  const rotate = new T.Quaternion()
  for (let i = first; i <= n; i++) {
    const t = Math.max(0, 1 - Math.min(i, n - i) / end)
    const bend = i < end ? upper : i > n - end ? lower : undefined
    const u = bend ? (i < end ? span * (1 - t) : 1 - span * (1 - t))
      : T.MathUtils.lerp(from, 1 - span, (i - start) / (n - end - start))
    const centre = bend ? bend.getPointAt(t) : path.getPointAt(u)
    if (bend) axis.copy(bend.getTangentAt(t)).multiplyScalar(i < end ? -1 : 1)
    else axis.copy(path.getTangentAt(u))
    rotate.setFromUnitVectors(tube.tangents[i], axis)
    side.set(0, 1, 0).cross(axis).normalize()
    up.crossVectors(axis, side)
    const blend = wall ? 1 : Math.min(1, (i - first) / 2)
    for (let k = 0; k <= sides; k++) {
      const j = i * (sides + 1) + k
      previous.fromBufferAttribute(normal, j)
      dir.copy(previous).applyQuaternion(rotate)
      const x = dir.dot(side), y = dir.dot(up)
      // Rounded shoulders over a flatter steel bed, as on P38 and p. 42.
      const q = (x ** 4 + y ** 4) ** -.25
      point.copy(centre).addScaledVector(side, .024 * x * q).addScaledVector(up, .016 * y * q)
      point.lerp(dir.fromBufferAttribute(position, j), 1 - blend)
      position.setXYZ(j, point.x, point.y, point.z)
      dir.copy(side).multiplyScalar(x ** 3).addScaledVector(up, 1.5 * y ** 3).normalize()
      dir.lerp(previous, 1 - blend).normalize()
      normal.setXYZ(j, dir.x, dir.y, dir.z)
      uv.setX(j, u)
    }
  }
}

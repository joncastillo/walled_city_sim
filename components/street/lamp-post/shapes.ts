import * as T from 'three'

// Small shape builders for the lamp post. All are indexed and carry uv, so they batch with rods and boxes.

function geometry(points: number[], uvs: number[], index: number[]) {
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.Float32BufferAttribute(points, 3))
  g.setAttribute('uv', new T.Float32BufferAttribute(uvs, 2))
  g.setIndex(index)
  g.computeVertexNormals()
  return g
}

// Turns a profile of [radius, height] points about the upright axis. Each length of the profile has its own rings,
// so flanges and collars keep hard edges, and is cut no longer than `step` to take colour painted by height.
export function revolve(profile: [number, number][], sides: number, step: (y: number) => number) {
  const points: number[] = [], uvs: number[] = [], index: number[] = []
  for (let s = 0; s < profile.length - 1; s++) {
    const [r0, y0] = profile[s], [r1, y1] = profile[s + 1]
    const cuts = Math.max(1, Math.ceil(Math.abs(y1 - y0) / step(y0))), first = points.length / 3
    for (let j = 0; j <= cuts; j++) for (let i = 0; i <= sides; i++) {
      const t = j / cuts, r = r0 + (r1 - r0) * t, y = y0 + (y1 - y0) * t, a = i / sides * Math.PI * 2
      points.push(Math.sin(a) * r, y, Math.cos(a) * r)
      uvs.push(i / sides, y * 1.6)
    }
    for (let j = 0; j < cuts; j++) for (let i = 0; i < sides; i++) {
      const a = first + j * (sides + 1) + i, c = a + sides + 1
      index.push(a, a + 1, c, a + 1, c + 1, c)
    }
  }
  const g = geometry(points, uvs, index), normals = g.attributes.normal
  // The first and last points round a ring are one place: share their normal, or a line shows down the column.
  for (let first = 0; first < normals.count; first += sides + 1) {
    const last = first + sides
    const n = new T.Vector3().fromBufferAttribute(normals, first).add(new T.Vector3().fromBufferAttribute(normals, last)).normalize()
    for (const i of [first, last]) normals.setXYZ(i, n.x, n.y, n.z)
  }
  return g
}

// A sheet bent round the column: `lift` metres proud of `radius(y)`, at u across and v up (both 0 to 1).
export function wrapped(radius: (y: number) => number, y: [number, number], angle: [number, number],
  lift: (u: number, v: number) => number, uv: [number, number] = [0, 1], cols = 16, rows = 8) {
  const points: number[] = [], uvs: number[] = [], index: number[] = []
  for (let j = 0; j <= rows; j++) for (let i = 0; i <= cols; i++) {
    const u = i / cols, v = j / rows, at = y[0] + (y[1] - y[0]) * v, a = angle[0] + (angle[1] - angle[0]) * u
    const r = radius(at) + lift(u, v)
    points.push(Math.sin(a) * r, at, Math.cos(a) * r)
    uvs.push(uv[0] + (uv[1] - uv[0]) * u, v)
  }
  for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) {
    const a = j * (cols + 1) + i, c = a + cols + 1
    index.push(a, a + 1, c, a + 1, c + 1, c)
  }
  return geometry(points, uvs, index)
}

// A cross-section of a lofted body: its place along +Z, half its width, and the heights of its bottom, widest
// line and top.
export type Section = [z: number, half: number, bottom: number, mid: number, top: number]

// A closed body lofted along +Z, with flat ends. Lower powers make a flatter top or bottom with squarer shoulders.
export function loft(sections: Section[], around: number, up: number, down: number) {
  const points: number[] = [], uvs: number[] = [], index: number[] = []
  const ring = ([z, half, bottom, mid, top]: Section, v: number) => {
    for (let k = 0; k <= around; k++) {
      const a = k / around * Math.PI * 2, c = Math.cos(a), s = Math.sin(a)
      points.push(Math.sign(c) * Math.abs(c) ** .8 * half,
        s >= 0 ? mid + s ** up * (top - mid) : mid - (-s) ** down * (mid - bottom), z)
      uvs.push(k / around, v)
    }
  }
  sections.forEach((section, i) => ring(section, i / (sections.length - 1)))
  for (let i = 0; i < sections.length - 1; i++) for (let k = 0; k < around; k++) {
    const a = i * (around + 1) + k, b = a + around + 1
    index.push(a, a + 1, b, b, a + 1, b + 1)
  }
  for (const [section, front] of [[sections[0], false], [sections[sections.length - 1], true]] as const) {
    const first = points.length / 3, centre = first + around + 1
    ring(section, front ? 1 : 0)
    points.push(0, (section[2] + section[4]) / 2, section[0])
    uvs.push(.5, front ? 1 : 0)
    for (let k = 0; k < around; k++)
      index.push(centre, first + (front ? k : k + 1), first + (front ? k + 1 : k))
  }
  return geometry(points, uvs, index)
}

// Colours a shape point by point, for weathering that follows the form.
export function tinted(g: T.BufferGeometry, tint: (x: number, y: number, z: number) => [number, number, number]) {
  const at = g.attributes.position, colors = new Float32Array(at.count * 3)
  for (let i = 0; i < at.count; i++) colors.set(tint(at.getX(i), at.getY(i), at.getZ(i)), i * 3)
  g.setAttribute('color', new T.BufferAttribute(colors, 3))
  return g
}

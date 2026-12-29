import * as T from 'three'
import { mergeGeometries, mergeVertices, toCreasedNormals } from 'three/addons/utils/BufferGeometryUtils.js'

// The can's body and neck, built here so the sunk panels have true edges; the model file's grid stepped along the
// diagonals of the cross. Metres, floor origin, front faces +Z. Sizes are those of water-can.py.

// Height, half width, half depth, corner radius.
const PROFILE = [[0, .112, .068, .02], [.004, .124, .080, .024], [.014, .131, .086, .028], [.034, .132, .087, .028],
  [.042, .127, .083, .028], [.262, .127, .083, .028], [.270, .132, .087, .028], [.284, .132, .087, .028],
  [.291, .128, .083, .028], [.305, .121, .078, .032], [.320, .108, .069, .034], [.330, .090, .056, .034],
  [.334, .060, .036, .026]]
// The broad faces are flat between these heights and within this half width, this far from the middle.
const face = { low: .042, high: .262, half: .099, depth: .083 }
// Four sunk triangles leave the raised cross between them. Each wall rolls from the rim down to the floor.
const sunk = { depth: .0065, wall: .009, rimRound: .007, floorRound: .004 }
type Point = [number, number]
// Across and up, anticlockwise: right, top, left, bottom.
const PANELS: Point[][] = [
  [[.0077, .152], [.098, .0743], [.098, .2297]],
  [[0, .1586], [.097, .242], [-.097, .242]],
  [[-.0077, .152], [-.098, .2297], [-.098, .0743]],
  [[0, .1454], [-.097, .062], [.097, .062]],
]
const HEIGHTS = [...new Set([...PROFILE.map(p => p[0]), .05, .06, .065, .07, .075, .08, .12, .152, .19, .22, .225,
  .23, .235, .24, .25])].sort((a, b) => a - b)

const smooth = (a: number, b: number, x: number) => T.MathUtils.smoothstep(x, a, b)

function section(h: number) {
  for (let i = 1; i < PROFILE.length; i++) {
    const [low, ...a] = PROFILE[i - 1], [high, ...b] = PROFILE[i]
    if (h <= high) return a.map((v, k) => v + (b[k] - v) * (h - low) / (high - low))
  }
  return PROFILE[PROFILE.length - 1].slice(1)
}

// Points round a rounded rectangle, the same count at every height; y here runs from the front (-) to the back (+).
// broad lists the indices along each flat face.
function ring(halfW: number, halfD: number, r: number) {
  const points: Point[] = [], broad: number[][] = []
  const corners = [[halfW - r, halfD - r], [-halfW + r, halfD - r], [-halfW + r, -halfD + r], [halfW - r, -halfD + r]]
  corners.forEach(([cx, cy], i) => {
    const at = (k: number): Point => {
      const a = (i + k / 7) * Math.PI / 2
      return [cx + r * Math.cos(a), cy + r * Math.sin(a)]
    }
    for (let k = 0; k < 8; k++) points.push(at(k))
    const [nx, ny] = corners[(i + 1) % 4], here = at(7), turn = (i + 1) * Math.PI / 2
    const there = [nx + r * Math.cos(turn), ny + r * Math.sin(turn)]
    const along = i % 2 ? 36 : 26
    if (!(i % 2)) broad.push(Array.from({ length: along + 1 }, (_, k) => points.length - 1 + k))
    for (let k = 1; k < along; k++) {
      // Keep the parting bead narrow, with samples at both roots.
      const across = k - along / 2
      const t = !(i % 2) && Math.abs(across) === 1 ? .5 + across * .013 : k / along
      points.push([T.MathUtils.lerp(here[0], there[0], t), T.MathUtils.lerp(here[1], there[1], t)])
    }
  })
  return { points, broad }
}

// Two flutes on each end and the mould's parting line.
function moulded([x, y]: Point, h: number): Point {
  if (Math.abs(x) > .12 && h > .04 && h < .265) {
    const flute = 1 - smooth(0, .012, Math.abs(Math.abs(y) - .032))
    x -= Math.sign(x) * .004 * flute * smooth(.06, .08, h) * (1 - smooth(.22, .24, h))
  }
  if (Math.abs(y) < .00001) {
    const bead = smooth(.004, .014, h) * (1 - smooth(.291, .305, h))
    x += Math.sign(x) * .00065 * bead
  }
  return [x, y]
}

function geometry(position: number[], normal: number[], uv: number[], index: number[]) {
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.Float32BufferAttribute(position, 3))
  g.setAttribute('normal', new T.Float32BufferAttribute(normal, 3))
  g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  g.setIndex(index)
  return g
}

const inward = (p: Point, q: Point) => Math.hypot(p[0] - q[0], p[1] - q[1])

// A panel's outline, d in from its rim, with rounded corners. Each point carries the way out from the panel.
function outline([a, b, c]: Point[], d: number, round: number) {
  const sides = [inward(b, c), inward(c, a), inward(a, b)], around = sides[0] + sides[1] + sides[2]
  const middle: Point = [0, 1].map(k => (a[k] * sides[0] + b[k] * sides[1] + c[k] * sides[2]) / around) as Point
  const radius = Math.abs((b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0])) / around
  const points: { at: Point, out: Point }[] = []
  const tri = [a, b, c]
  tri.forEach((v, i) => {
    const before = tri[(i + 2) % 3], after = tri[(i + 1) % 3], s = (radius - d - round) / radius
    const from = Math.atan2(before[0] - v[0], v[1] - before[1])
    let to = Math.atan2(v[0] - after[0], after[1] - v[1])
    if (to < from) to += Math.PI * 2
    for (let k = 0; k <= 8; k++) {
      const angle = from + (to - from) * k / 8, out: Point = [Math.cos(angle), Math.sin(angle)]
      points.push({ at: [middle[0] + (v[0] - middle[0]) * s + out[0] * round, middle[1] + (v[1] - middle[1]) * s + out[1] * round], out })
    }
  })
  return { points, middle }
}

// How far the front face lies behind its flat at a point; the painted mark follows this.
export function sunkAt(x: number, h: number) {
  let deepest = 0
  for (const [a, b, c] of PANELS) {
    const core = outline([a, b, c], sunk.rimRound, 0).points.filter((_, i) => i % 9 === 0).map(p => p.at)
    let near = Infinity, inside = true
    core.forEach((p, i) => {
      const q = core[(i + 1) % 3], ex = q[0] - p[0], ey = q[1] - p[1]
      const t = T.MathUtils.clamp(((x - p[0]) * ex + (h - p[1]) * ey) / (ex * ex + ey * ey), 0, 1)
      near = Math.min(near, Math.hypot(x - p[0] - ex * t, h - p[1] - ey * t))
      if (ex * (h - p[1]) - ey * (x - p[0]) < 0) inside = false
    })
    const d = sunk.rimRound + (inside ? near : -near)
    deepest = Math.max(deepest, sunk.depth * smooth(0, sunk.wall, d))
  }
  return deepest
}

function build() {
  const base = ring(.127, .083, .028), count = base.points.length
  // u follows the body's girth, so the finish runs round the corners unbroken; it repeats twice.
  const girth = [0]
  for (let i = 1; i <= count; i++) girth.push(girth[i - 1] + inward(base.points[i - 1], base.points[i % count]))
  const u = girth.map(s => 2 * s / girth[count])
  const v = (h: number) => 1 - h / .4

  const position: number[] = [], uv: number[] = [], all: number[] = [], kept: number[] = []
  for (const h of HEIGHTS) {
    const [halfW, halfD, r] = section(h), { points } = ring(halfW, halfD, r)
    for (let i = 0; i <= count; i++) {
      const [x, y] = moulded(points[i % count], h)
      position.push(x, h, -y)
      uv.push(u[i], v(h))
    }
  }
  const row = count + 1
  for (let k = 0; k + 1 < HEIGHTS.length; k++) for (let i = 0; i < count; i++) {
    const a = k * row + i, quad = [a, a + 1, a + row + 1, a, a + row + 1, a + row]
    all.push(...quad)
    const onFace = HEIGHTS[k] >= face.low && HEIGHTS[k] < face.high && base.broad.some(run => run.includes(i) && run.includes(i + 1))
    if (!onFace) kept.push(...quad)
  }
  const shell = geometry(position, position.map(() => 0), uv, all)
  shell.computeVertexNormals()
  const normals = shell.attributes.normal
  const sum = new T.Vector3(), other = new T.Vector3()
  HEIGHTS.forEach((h, k) => {
    sum.fromBufferAttribute(normals, k * row).add(other.fromBufferAttribute(normals, k * row + count)).normalize()
    for (const i of [0, count]) normals.setXYZ(k * row + i, sum.x, sum.y, sum.z)
    // The faces and their edges lie true, so no shading seam runs where the panels meet the corners.
    if (h >= face.low && h <= face.high) base.broad.forEach((run, side) => {
      for (const i of run) normals.setXYZ(k * row + i, 0, 0, side ? 1 : -1)
    })
  })
  shell.setIndex(kept)
  const parts: T.BufferGeometry[] = [shell]

  // Floor and shoulder.
  for (const [h, up] of [[0, -1], [HEIGHTS[HEIGHTS.length - 1], 1]]) {
    const k = HEIGHTS.indexOf(h)
    const p = position.slice(k * row * 3, (k + 1) * row * 3).concat(0, h, 0)
    const n: number[] = [], t: number[] = [], index: number[] = []
    for (let i = 0; i <= row; i++) {
      n.push(0, up, 0)
      t.push(p[i * 3] / .4 + .5, up < 0 ? .99 : v(.334) + p[i * 3 + 2])
    }
    for (let i = 0; i < count; i++) index.push(row, up > 0 ? i : i + 1, up > 0 ? i + 1 : i)
    parts.push(geometry(p, n, t, index))
  }

  // The broad faces: flat to the rim of each panel, then down its wall.
  base.broad.forEach((run, side) => {
    // The first run is the back face, the second the front.
    const z = side ? 1 : -1
    const columns = run.map(i => ({ x: base.points[i][0], u: u[i] })).sort((a, b) => a.x - b.x)
    const at = (x: number) => {
      const k = Math.max(1, columns.findIndex(c => c.x >= x - 1e-6))
      const a = columns[k - 1], b = columns[k]
      return T.MathUtils.mapLinear(x, a.x, b.x, a.u, b.u)
    }
    const p: number[] = [], n: number[] = [], t: number[] = [], index: number[] = []
    const add = (x: number, h: number, deep: number, nx: number, ny: number) => {
      const long = Math.hypot(nx, ny, 1)
      p.push(x, h, z * (face.depth - deep))
      n.push(nx / long, ny / long, z / long)
      t.push(at(x), v(h))
      return p.length / 3 - 1
    }
    // Anticlockwise as seen from +Z; the back face is wound the other way.
    const triangle = (a: number, b: number, c: number) => index.push(a, z > 0 ? b : c, z > 0 ? c : b)

    const rises = HEIGHTS.filter(h => h > face.low && h < face.high)
    const edge: Point[] = [
      ...columns.map(c => [c.x, face.low] as Point),
      ...rises.map(h => [face.half, h] as Point),
      ...columns.map(c => [c.x, face.high] as Point).reverse(),
      ...rises.map(h => [-face.half, h] as Point).reverse(),
    ]
    const rims = PANELS.map(panel => outline(panel, 0, sunk.rimRound).points)
    const flat = [edge, ...rims.map(rim => rim.map(q => q.at))]
    for (const loop of flat) for (const [x, h] of loop) add(x, h, 0, 0, 0)
    const shape = flat.map(loop => loop.map(([x, h]) => new T.Vector2(x, h)))
    const points = shape.flat()
    for (const [a, b, c] of T.ShapeUtils.triangulateShape(shape[0], shape.slice(1))) {
      const turn = (points[b].x - points[a].x) * (points[c].y - points[a].y) - (points[b].y - points[a].y) * (points[c].x - points[a].x)
      turn > 0 ? triangle(a, b, c) : triangle(a, c, b)
    }

    for (const panel of PANELS) {
      let above: number[] = [], middle: Point = [0, 0]
      for (const step of [0, .12, .3, .5, .7, .88, 1]) {
        const loop = outline(panel, step * sunk.wall, T.MathUtils.lerp(sunk.rimRound, sunk.floorRound, step))
        const slope = sunk.depth * 6 * step * (1 - step) / sunk.wall
        const here = loop.points.map(q => add(q.at[0], q.at[1], sunk.depth * smooth(0, 1, step), -q.out[0] * slope, -q.out[1] * slope))
        for (let i = 0; i < above.length; i++) {
          const j = (i + 1) % above.length
          triangle(above[i], above[j], here[j])
          triangle(above[i], here[j], here[i])
        }
        above = here
        middle = loop.middle
      }
      const centre = add(middle[0], middle[1], sunk.depth, 0, 0)
      above.forEach((a, i) => triangle(centre, a, above[(i + 1) % above.length]))
    }
    parts.push(geometry(p, n, t, index))
  })
  return mergeGeometries(parts)
}

let tank: T.BufferGeometry | undefined
export const tankGeometry = () => tank ??= build()

// The Blender cap and grip use tank coordinates. The mouth sits below the end of the falling stream.
export const mouth = { x: .082, height: .3346, radius: .022, sides: 96 }

export function neckGeometry() {
  const profile = [[.032, .334], [.031, .336], [.027, .340], [.027, .352], [.030, .353], [.030, .3562],
    [.0292, .3566], [.0232, .3566], [mouth.radius, .3555], [mouth.radius, mouth.height]]
  const lathe = new T.LatheGeometry(profile.map(([r, h]) => new T.Vector2(r, h)), mouth.sides)
  lathe.translate(mouth.x, 0, 0)
  const at = lathe.attributes.position, uv = lathe.attributes.uv

  // Fit the skirt to the sloping shoulder once at load time. A level ring would float on the outer side.
  const body = new T.Mesh(tankGeometry(), new T.MeshBasicMaterial())
  const down = new T.Raycaster(new T.Vector3(), new T.Vector3(0, -1, 0))
  for (let i = 0; i < at.count; i++) {
    if (i % profile.length === 0) {
      down.ray.origin.set(at.getX(i), .4, at.getZ(i))
      const [hit] = down.intersectObject(body, false)
      at.setY(i, hit.point.y + .00035)
    }
    uv.setY(i, 1 - at.getY(i) / .4)
  }
  body.material.dispose()
  return mergeVertices(toCreasedNormals(lathe, Math.PI * 35 / 180))
}

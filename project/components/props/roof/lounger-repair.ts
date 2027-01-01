import * as T from 'three'
import { random } from '../../../../engine/objects'

// The cut edge and the stitching share the same pattern, in canvas pixels.
export const sheetWidth = 1536, sheetHeight = 512
const px = sheetWidth * .63, py = sheetHeight * .58
// Keep the outline convex so each cut leaves a single polygon.
const corners = [[0, 4], [52, 0], [103, 7], [108, 44], [101, 80], [47, 84], [3, 82], [-3, 40]]
  .map(([x, y]) => [px + x, py + y])
export const repair = { px, py, corners }

// Leave a gap on both sides of each turn in the running stitch.
function runningStitch() {
  const r = random(491)
  const line = corners.map(([x, y]) => new T.Vector2(px + 52 + (x - px - 52) * .86, py + 40 + (y - py - 40) * .83))
  const runs: [T.Vector2, T.Vector2][] = []
  line.forEach((a, i) => {
    const delta = line[(i + 1) % line.length].clone().sub(a)
    const count = Math.round(delta.length() / 9)
    const across = new T.Vector2(-delta.y, delta.x).normalize()
    const needle = (d: number) => a.clone().addScaledVector(delta, d / count).addScaledVector(across, (r() - .5) * 1.8)
    for (let j = 0; j < count; j++) runs.push([needle(j + .12 + r() * .16), needle(j + .69 + r() * .18)])
  })
  return runs
}

export const stitches = runningStitch()

type Point = { pixel: T.Vector2, seat: T.Vector3 }

// Positive distances are inside the hand-cut outline.
const edges = corners.map(([x, y], i) => {
  const [u, v] = corners[(i + 1) % corners.length]
  const normal = new T.Vector2(y - v, u - x).normalize()
  return ({ pixel }: Point) => normal.x * (pixel.x - x) + normal.y * (pixel.y - y)
})

function clip(points: Point[], distance: (p: Point) => number) {
  const inside: Point[] = []
  points.forEach((a, i) => {
    const b = points[(i + 1) % points.length]
    const da = distance(a), db = distance(b)
    if (da >= 0) inside.push(a)
    if (da * db < 0) {
      const t = da / (da - db)
      inside.push({ pixel: a.pixel.clone().lerp(b.pixel, t), seat: a.seat.clone().lerp(b.seat, t) })
    }
  })
  return inside
}

// Cut each sling triangle separately so even the coarse phone mesh supports the
// entire patch. The underside follows the seat exactly, with no duplicate face.
export function raiseRepair(geo: T.BufferGeometry) {
  const { position, uv } = geo.attributes
  const xyz = Array.from(position.array), st = Array.from(uv.array), faces = Array.from(geo.index!.array)
  const point = (i: number): Point => ({
    pixel: new T.Vector2(uv.getX(i) * sheetWidth, (1 - uv.getY(i)) * sheetHeight),
    seat: new T.Vector3().fromBufferAttribute(position, i),
  })
  const add = ({ pixel, seat }: Point, lift: number) => {
    xyz.push(seat.x, seat.y + lift, seat.z)
    st.push(pixel.x / sheetWidth, 1 - pixel.y / sheetHeight)
    return xyz.length / 3 - 1
  }
  const top = new Map<string, number>()
  const raised = (p: Point) => {
    const { x, y } = p.pixel
    const key = x.toFixed(4) + ',' + y.toFixed(4)
    const found = top.get(key)
    if (found !== undefined) return found
    // The loose lip curls up beyond the compressed line of stitches.
    const depth = Math.min(...edges.map(distance => distance(p)))
    const curl = 1 - T.MathUtils.smoothstep(depth, 0, 7)
    const index = add(p, .0014 + curl * (.0011 + .0006 * Math.sin(x * .31 + y * .19)))
    top.set(key, index)
    return index
  }
  const caps: number[][] = []
  const count = faces.length
  for (let i = 0; i < count; i += 3) {
    const a = faces[i], b = faces[i + 1], c = faces[i + 2]
    const left = Math.min(uv.getX(a), uv.getX(b), uv.getX(c)) * sheetWidth
    const right = Math.max(uv.getX(a), uv.getX(b), uv.getX(c)) * sheetWidth
    if (right < px - 3 || left > px + 108) continue
    let cut = [point(a), point(b), point(c)]
    for (const edge of edges) {
      cut = clip(cut, edge)
      if (cut.length < 3) break
    }
    if (cut.length < 3) continue
    const cap = cut.map(raised)
    for (let j = 2; j < cap.length; j++) {
      const triangle = [cap[0], cap[j - 1], cap[j]]
      caps.push(triangle)
      faces.push(...triangle)
    }
    // Separate rim normals keep the cut edge crisp in grazing light.
    cut.forEach((p, j) => {
      const next = (j + 1) % cut.length, q = cut[next]
      if (!edges.some(edge => Math.abs(edge(p)) < 1e-6 && Math.abs(edge(q)) < 1e-6)) return
      const high = add(p, xyz[cap[j] * 3 + 1] - p.seat.y)
      const far = add(q, xyz[cap[next] * 3 + 1] - q.seat.y)
      const low = add(p, .00015), end = add(q, .00015)
      faces.push(high, low, far, far, low, end)
    })
  }
  geo.setAttribute('position', new T.Float32BufferAttribute(xyz, 3))
  geo.setAttribute('uv', new T.Float32BufferAttribute(st, 2))
  geo.deleteAttribute('normal')
  geo.setIndex(faces)
  return caps
}

// Follow the actual faces of the repair, including the curl near its edge.
export function sewing(geo: T.BufferGeometry, caps: number[][]) {
  const { position, uv } = geo.attributes
  const pixel = (i: number) => new T.Vector3(uv.getX(i) * sheetWidth, (1 - uv.getY(i)) * sheetHeight, 0)
  const triangles = caps.map(([a, b, c]) => new T.Triangle(pixel(a), pixel(b), pixel(c)))
  const surface = (point: T.Vector2) => {
    const q = new T.Vector3(point.x, point.y, 0)
    const i = triangles.findIndex(t => t.containsPoint(q))
    const w = triangles[i].getBarycoord(q, new T.Vector3())!
    const [a, b, c] = caps[i].map(k => new T.Vector3().fromBufferAttribute(position, k))
    return a.multiplyScalar(w.x).addScaledVector(b, w.y).addScaledVector(c, w.z)
  }

  // A flattened thread, narrowing into the two needle holes.
  const xyz: number[] = [], faces: number[] = []
  for (const [a, b] of stitches) {
    const across = new T.Vector2(a.y - b.y, b.x - a.x).normalize()
    for (const t of [0, .09, .32, .68, .91, 1]) {
      const rise = Math.sqrt(Math.sin(t * Math.PI))
      const centre = a.clone().lerp(b, t).addScaledVector(across, .22 * rise)
      for (let j = 0; j <= 4; j++) {
        const angle = j * Math.PI / 4
        const p = surface(centre.clone().addScaledVector(across, Math.cos(angle) * (.14 + .32 * rise)))
        const k = xyz.length / 3
        xyz.push(p.x, p.y + .00009 + .00086 * rise * Math.sin(angle), p.z)
        if (t && j) faces.push(k - 6, k, k - 1, k - 6, k - 5, k)
      }
    }
  }
  const thread = new T.BufferGeometry()
  thread.setAttribute('position', new T.Float32BufferAttribute(xyz, 3))
  thread.setIndex(faces)
  thread.computeVertexNormals()
  const mesh = new T.Mesh(thread, new T.MeshStandardMaterial({ color: '#c4a57e', roughness: .88, side: T.DoubleSide }))
  mesh.castShadow = mesh.receiveShadow = true
  return mesh
}

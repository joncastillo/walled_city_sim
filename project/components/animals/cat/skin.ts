import * as T from 'three'

// Modelling coordinates are millimetres. Stitch each patch directly into the
// same indexed mesh so facial details do not cost a separate draw per feature.
export type Point = [number, number, number]
type Shade = (u: number, v: number) => T.Color
export const tau = Math.PI * 2
// Interpolate measured sections so the spine has no straight facets at the shoulder.
export function section(rows: number[][], v: number) {
  const f = v * (rows.length - 1), index = Math.floor(f), t = f - index
  const at = (offset: number) => rows[Math.max(0, Math.min(rows.length - 1, index + offset))]
  return at(0).map((a, i) => {
    const b = at(1)[i], m = (b - at(-1)[i]) * .5, n = (at(2)[i] - a) * .5
    return a + t * (m + t * (3 * (b - a) - 2 * m - n + t * (2 * (a - b) + m + n)))
  })
}

export class Skin {
  private xyz: number[] = []
  private colors: number[] = []
  private uv: number[] = []
  private indices: number[] = []
  frame = new T.Matrix4()

  patch(n: number, m: number, point: (u: number, v: number) => Point, tone: string | Shade) {
    const start = this.xyz.length / 3
    const solid = typeof tone === 'string' && tone.startsWith('#') ? new T.Color(tone) : new T.Color()
    for (let j = 0; j <= m; j++) for (let i = 0; i <= n; i++) {
      const u = i / n, v = j / m
      const p = new T.Vector3(...point(u, v)).applyMatrix4(this.frame)
      this.xyz.push(p.x / 1000, p.y / 1000, p.z / 1000)
      const color = typeof tone === 'function' ? tone(u, v) : solid
      // Underbelly and paws receive less reflected light at the shelf contact.
      const shade = p.y < -1 ? .79 : .17 + .83 * T.MathUtils.smoothstep(p.y, -2, 38)
      this.colors.push(color.r * shade, color.g * shade, color.b * shade)
      if (tone === 'face' || tone === 'body') this.uv.push(.005 + .99 * u, (tone === 'face' ? .996 : .596) - v * .392)
      else if (tone === '#efe8dd' || (typeof tone === 'function' && (n <= 16 || m > 15)))
        this.uv.push(.1 + .82 * u, .014 + .17 * v)
      else this.uv.push(.024, .026)
      if (i && j) {
        const k = start + j * (n + 1) + i
        this.indices.push(k - n - 2, k - n - 1, k, k - n - 2, k, k - 1)
      }
    }
  }

  // Cross sections from crown to base: height, centre X, radius X, radius Z, centre Z.
  loft(rows: number[][], tone: string | Shade, sides = 24) {
    this.patch(sides, (rows.length - 1) * (tone === 'body' ? 3 : 1), (u, v) => {
      const [h, x, rx, rz, z = 0] = section(rows, v)
      const angle = (u - .5) * tau
      return [x + rx * Math.sin(angle), rows.length > 10 && tone === 'body' ? Math.max(h, 0) : h,
        z + rz * Math.cos(angle)]
    }, tone)
  }

  oval(center: Point, radius: Point, tone: string | Shade, n = 12) {
    this.patch(n, Math.ceil(n * .66), (u, v) => {
      const a = u * tau, b = v * Math.PI
      return [center[0] + radius[0] * Math.sin(b) * Math.cos(a), center[1] + radius[1] * Math.cos(b),
        center[2] + radius[2] * Math.sin(b) * Math.sin(a)]
    }, tone)
  }

  strand(path: Point[], start: number, end: number, tone: string | Shade, segments = 6, sides = 5, tail?: 'drape' | 'curl') {
    const curve = new T.CatmullRomCurve3(path.map(p => new T.Vector3(...p)))
    const basis = curve.computeFrenetFrames(segments, false)
    this.patch(sides, segments, (u, v) => {
      const k = Math.round(v * segments)
      const cap = tail ? Math.sqrt(1 - T.MathUtils.clamp((v - .944) / .056, 0, 1) ** 2) : 1
      const radius = (start + (end - start) * v) * cap
      const p = curve.getPointAt(v).addScaledVector(basis.normals[k], radius * Math.cos(tau * u))
        .addScaledVector(basis.binormals[k], radius * Math.sin(tau * u))
      if (tail === 'curl') p.y = Math.max(0, p.y)
      return p.toArray()
    }, tone)
  }

  mesh(material: T.Material) {
    const geo = new T.BufferGeometry()
    geo.setAttribute('position', new T.Float32BufferAttribute(this.xyz, 3))
    geo.setAttribute('uv', new T.Float32BufferAttribute(this.uv, 2))
    geo.setAttribute('color', new T.Float32BufferAttribute(this.colors, 3))
    geo.setIndex(this.indices)
    geo.computeVertexNormals()
    return new T.Mesh(geo, material)
  }
}

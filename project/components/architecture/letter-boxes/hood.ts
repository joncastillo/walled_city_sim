import * as T from 'three'
import { random } from '../../../../engine/objects'
import { canvasMap } from '../../../materials/canvas-map'

// A rain hood folded from one thin sheet and knocked about since: rounded back, rolled hem, two closing cheeks,
// dents, a wavy lip and one corner bent down. It runs along x, comes out along +z from the wall at z = 0, and
// its paint is broken where the dents are.
const half = .108, reach = .15
// The fold seen from the side, from the wall to the hem: [out, up].
const fold = new T.SplineCurve([[0, .056], [.028, .064], [.062, .063], [.095, .054], [.123, .038], [.142, .018], [.151, -.002], [.149, -.018]]
  .map(([d, up]) => new T.Vector2(d, up))).getSpacedPoints(18)

export function dentedHood(seed: number, lift: number) {
  const r = random(seed), side = r() < .5 ? -1 : 1, phase = r() * 6
  // [along, out, radius, depth]. Deep ones stay near the lip, clear of the box under the hood.
  const dents = [
    [(r() - .5) * .14, .128, .032 + r() * .012, .011],
    [side * (.03 + r() * .06), .07, .042, .007],
    [-side * (.05 + r() * .05), .148, .02, .009],
  ]
  const bend = (x: number, d: number, up: number) => {
    let dy = 0, dz = 0
    for (const [cx, cd, R, depth] of dents) {
      const k = Math.max(0, 1 - Math.hypot(x - cx, d - cd) / R) ** 1.4
      dy -= depth * k; dz -= depth * .45 * k
    }
    const front = T.MathUtils.smoothstep(d, .07, reach)
    dy += front * (Math.sin(x * 41 + phase) * .0022 + Math.sin(x * 103 + phase * 2) * .001)
    dy -= front * T.MathUtils.smoothstep(x * side, .05, half) * .015
    return new T.Vector3(x, up + dy, Math.max(0, d + dz))
  }

  const n = fold.length - 1
  // The last 16 pixels wrap around the turned edge.
  const map = canvasMap(512, 256, c => {
    const q = random(seed + 5)
    c.fillStyle = '#5f6566'; c.fillRect(0, 0, 512, 256)
    const soft = (x: number, y: number, R: number, inner: string, outer: string) => {
      const g = c.createRadialGradient(x, y, 0, x, y, R); g.addColorStop(0, inner); g.addColorStop(1, outer)
      c.fillStyle = g; c.fillRect(x - R, y - R, R * 2, R * 2)
    }
    for (let i = 0; i < 70; i++) soft(q() * 512, q() * 256, 12 + q() * 60, i % 2 ? 'rgba(30,30,32,.4)' : 'rgba(166,160,142,.3)', 'rgba(100,98,90,0)')
    // Rust is a crowd of small specks in a brown halo, never a clean shape.
    const rust = (x: number, y: number, R: number) => {
      soft(x, y, R * 2.2, 'rgba(126,76,34,.6)', 'rgba(126,76,34,0)')
      for (let i = 0; i < R * R * .7; i++) {
        const a = q() * 7, d = q() ** .8 * q() ** .2 * R * (1 + Math.sin(a * 3 + x) * .4)
        c.fillStyle = ['#3f2214', '#6a3518', '#8a4a1e', '#2a1a12', '#9a5f2c'][i % 5]
        c.fillRect(x + Math.cos(a) * d * 1.5, y + Math.sin(a) * d, 1 + q() * 2.4, 1 + q() * 2.4)
      }
    }
    // Along the hem and the two ends, where water stands and paint was never thick.
    for (let i = 0; i < 20; i++) rust(q() * 512, 236 + q() * 20, 3 + q() * q() * 16)
    for (let i = 0; i < 8; i++) rust(i % 2 ? 4 + q() * 20 : 508 - q() * 20, q() * 256, 4 + q() * 12)
    for (let i = 0; i < 5; i++) rust(q() * 512, 30 + q() * 180, 3 + q() * q() * 18)
    for (const [cx, cd, R] of dents) {
      const row = fold.findIndex(point => point.x >= cd)
      const fraction = (cd - fold[row - 1].x) / (fold[row].x - fold[row - 1].x)
      const x = (cx / half / 2 + .5) * 512, y = (row - 1 + fraction) / n * 240
      rust(x + (q() - .5) * 18, y, R * 260)
      c.strokeStyle = 'rgba(190,192,188,.55)'; c.lineWidth = 1.5
      for (let i = 0; i < 5; i++) { const sx = x + (q() - .5) * 60, sy = y + (q() - .5) * 30; c.beginPath(); c.moveTo(sx, sy); c.lineTo(sx + 8 + q() * 26, sy + (q() - .5) * 10); c.stroke() }
    }
    // Rain tracks down the pitch, then dust lying at the back against the wall, and grit.
    for (let i = 0; i < 70; i++) {
      const x = q() * 512, y = q() * 180, long = 24 + q() * 90, g = c.createLinearGradient(0, y, 0, y + long)
      g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, i % 3 ? 'rgba(34,26,18,.45)' : 'rgba(186,180,164,.3)')
      c.fillStyle = g; c.fillRect(x, y, 1 + q() * 4, long)
    }
    const dust = c.createLinearGradient(0, 0, 0, 120); dust.addColorStop(0, 'rgba(150,136,108,.75)'); dust.addColorStop(1, 'rgba(150,136,108,0)')
    c.fillStyle = dust; c.fillRect(0, 0, 512, 120)
    for (let i = 0; i < 3200; i++) { const y = q() * q() * 256; c.fillStyle = i % 3 ? 'rgba(40,32,22,.6)' : 'rgba(194,182,152,.5)'; c.fillRect(q() * 512, y, 1 + q() * 2, 1 + q() * 2) }
    // Broken streaks where hands have rubbed the high point of the roll.
    for (const start of [65 + q() * 90, 270 + q() * 95]) {
      for (let i = 0; i < 85; i++) {
        c.fillStyle = i % 3 ? 'rgba(186,180,166,.38)' : 'rgba(90,85,74,.5)'
        c.fillRect(start + q() * 64, 249 + (q() - .5) * q() * 6, 2 + q() * 12, .8)
      }
    }
  })
  map.wrapT = T.ClampToEdgeWrapping
  const skin = new T.MeshStandardMaterial({ map, bumpMap: map, bumpScale: 1.2, roughness: .56, metalness: .3, side: T.DoubleSide,
    emissive: '#ffffff', emissiveMap: map, emissiveIntensity: lift })
  // A grid of points in rows, joined into one surface.
  const surface = (rows: number, cols: number, at: (i: number, j: number) => [T.Vector3, number, number]) => {
    const p: number[] = [], uv: number[] = [], index: number[] = []
    for (let j = 0; j <= rows; j++) for (let i = 0; i <= cols; i++) {
      const [v, s, t] = at(i, j)
      p.push(v.x, v.y, v.z); uv.push(s, t)
      if (i < cols && j < rows) { const a = j * (cols + 1) + i, b = a + cols + 1; index.push(a, b, a + 1, a + 1, b, b + 1) }
    }
    const g = new T.BufferGeometry()
    g.setAttribute('position', new T.Float32BufferAttribute(p, 3))
    g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
    g.setIndex(index); g.computeVertexNormals()
    return g
  }
  const hood = new T.Group()
  // Roll the sheet outward from the last row. The radius tightens at the knocked corner.
  const lip = fold[n]
  hood.add(new T.Mesh(surface(n + 9, 40, (i, j) => {
    const x = (i / 40 - .5) * 2 * half
    if (j <= n) return [bend(x, fold[j].x, fold[j].y), i / 40, 1 - j / n * 240 / 256]
    const edge = bend(x, lip.x, lip.y)
    const t = (j - n) / 9, angle = t * Math.PI * 1.55
    const radius = .0036 - .0014 * T.MathUtils.smoothstep(x * side, .065, half)
    edge.z += radius * (1 - Math.cos(angle))
    edge.y -= radius * Math.sin(angle)
    return [edge, i / 40, (1 - t) * 16 / 256]
  }), skin))
  // Fan each cheek from the bottom rear corner to the exact roof vertices.
  for (const s of [-1, 1]) {
    const points = [bend(s * half, 0, -.021), ...fold.map(p => bend(s * half, p.x, p.y))]
    const cheek = new T.BufferGeometry().setFromPoints(points)
    const uv = points.flatMap(p => [s < 0 ? .02 + p.z : .98 - p.z, .3 + p.y * 6])
    cheek.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
    cheek.setIndex(fold.slice(1).flatMap((_, i) => [0, i + 1, i + 2]))
    cheek.computeVertexNormals()
    hood.add(new T.Mesh(cheek, skin))
  }
  // Where a fixing sits on the front of the hood.
  return { hood, at: (x: number) => bend(x, .1505, -.001) }
}

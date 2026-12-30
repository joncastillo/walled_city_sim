import * as T from 'three'
import { random } from '../../../../engine/objects'
import { canvasMap } from '../../../materials/canvas-map'
import { contactShadow } from '../../vehicles/contact-shadow'

// Girard's pavement, second pass (docs/research/tung-tau-tsuen-road.md).
// Only the red tin is documented. The folded seams, blank panel and fittings are inferred.
function enamel() {
  const map = canvasMap(1024, 384, c => {
    const r = random(307)
    c.fillStyle = '#992e20'
    c.fillRect(0, 0, 1024, 384)
    // The wrap starts at the back left corner. Only the street face carries the panel.
    c.fillStyle = '#d8c79a'
    c.fillRect(552, 137, 198, 94)
    c.strokeStyle = '#992e20'
    c.lineWidth = 4
    c.strokeRect(561, 146, 180, 76)
    for (let i = 0; i < 1800; i++) {
      const x = r() * 1024, y = r() * 384
      c.fillStyle = r() < .5 ? '#491d1310' : '#ffddb20b'
      c.fillRect(x, y, 1 + r() * 6, 2 + r() * 46)
    }
    const dirt = c.createLinearGradient(0, 290, 0, 384)
    dirt.addColorStop(0, '#34281a00')
    dirt.addColorStop(1, '#34281aad')
    c.fillStyle = dirt
    c.fillRect(0, 290, 1024, 94)
    for (let i = 0; i < 800; i++) {
      const x = r() * 1024, y = 384 * (1 - r() ** 3)
      c.fillStyle = r() < .65 ? '#54291c99' : '#cbb99b88'
      c.fillRect(x, y, 1 + r() * 4, 1 + r() * 2)
    }
  })
  map.wrapT = T.ClampToEdgeWrapping
  return new T.MeshStandardMaterial({ map, roughness: .52, metalness: .27 })
}

// Sweep a folded sheet around four rounded corners. Each row gives height and
// corner radius in mm. The end discs share only their edges with the folds.
function sheet(rows: [number, number][], end?: 'top' | 'bottom') {
  const pos: number[] = [], uv: number[] = [], faces: number[] = []
  const outline: T.Vector2[] = []
  for (let corner = 0; corner < 4; corner++) {
    for (let step = 0; step <= 5; step++) {
      const a = (corner + 2 + step / 5) * Math.PI / 2
      outline.push(new T.Vector2(Math.cos(a), Math.sin(a)))
    }
  }
  const n = outline.length
  for (const [row, [y, radius]] of rows.entries()) {
    for (let i = 0; i <= n; i++) {
      const k = i % n, dir = outline[k]
      const x = (k < 6 || k >= 18 ? -101 : 101) + radius * dir.x
      const z = (k < 12 ? -71 : 71) + radius * dir.y
      const j = pos.length / 3
      pos.push(x / 1000, y / 1000, z / 1000)
      const u = [0, 218, 376, 594][Math.floor(k / 6)] + k % 6 * 2.6
      uv.push(i === n ? 1 : u / 752, (y - 8) / 248)
      if (row && i) {
        const below = j - n - 1
        faces.push(below - 1, j - 1, j, below - 1, j, below)
      }
    }
  }
  if (end) {
    const top = end === 'top'
    const start = top ? (rows.length - 1) * (n + 1) : 0
    // Separate normals keep the lid flat. Sample an unprinted part of the enamel wrap.
    const first = pos.length / 3
    for (let i = 0; i < n; i++) {
      const j = (start + i) * 3
      pos.push(pos[j], pos[j + 1], pos[j + 2])
      uv.push(.22 + pos[j] * 1.4, .5 + pos[j + 2] * 3.7)
      if (i < 2) continue
      if (top) faces.push(first, first + i, first + i - 1)
      else faces.push(first, first + i - 1, first + i)
    }
  }
  const geometry = new T.BufferGeometry()
  geometry.setAttribute('position', new T.Float32BufferAttribute(pos, 3))
  geometry.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  geometry.setIndex(faces)
  geometry.computeVertexNormals()
  return geometry
}

// Metres, upright on the pavement at road-front-tin.
export function redTin() {
  const g = new T.Group(), paint = enamel()
  const steel = new T.MeshStandardMaterial({ color: '#938773', roughness: .46, metalness: .72 })
  g.add(new T.Mesh(sheet([[8, 9], [256, 9]]), paint))
  g.add(new T.Mesh(sheet([[1, 10], [2, 12], [6, 12], [8, 9]], 'bottom'), steel))
  g.add(new T.Mesh(sheet([[256, 9], [258, 12], [263, 12], [265, 10], [265, 7], [262, 5]]), steel))
  g.add(new T.Mesh(sheet([[262, 5], [261, 3]], 'top'), paint))

  // Open bases meet the lid without a second face underneath.
  function fitting(x: number, z: number, profile: [number, number][], segments = 32) {
    const points = profile.map(([radius, height]) => new T.Vector2(radius, height))
    const part = new T.Mesh(new T.LatheGeometry(points, segments), steel)
    part.position.set(x, .261, z)
    g.add(part)
  }
  fitting(.055, .02, [[.031, 0], [.03, .002], [.022, .005], [.021, .013], [.025, .014],
    [.026, .016], [.026, .023], [.024, .025], [.021, .025], [.02, .023], [0, .023]])
  for (const x of [-.08, .01]) fitting(x, 0, [[.009, 0], [.008, .003], [.005, .005], [.003, .005]], 8)
  const loop = new T.Mesh(new T.TorusGeometry(.045, .003, 8, 24, Math.PI), steel)
  loop.position.set(-.035, .266, 0)
  g.add(loop, contactShadow(.33, .272, .0005))
  return g
}

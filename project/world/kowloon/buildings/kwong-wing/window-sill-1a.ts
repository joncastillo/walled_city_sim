import * as T from 'three'
import { scan } from '../../../../materials/scans'
import { fbm, hash } from '../../../../materials/lattice-noise'

// Provisional profile in metres from the street plaster. Keep the original
// fall and projection, with a drip cut under the nose clear of the rail.
function section(depth: number, chip: number, nick: number) {
  const face = depth - .0006
  return [
    [.0006, .026, .42], [.003, .028, .66], [.014, .0265, .95],
    [face - .006 - chip, .019 + chip * .12, 1.08],
    [face - .001 - chip * .45, .016 - chip * .55, 1 - chip * 32],
    [face, .013 - chip, .84 - chip * 24],
    [face, .001, .71], [face - .0015, -.001, .48], [face, -.003, .62],
    [face, -.022, .8], [face, -.04, .78], [face, -.055 + nick, .71],
    [face - .004 - nick, -.060, .65],
    [face - .016, -.060, .52], [face - .019, -.054, .29],
    [face - .024, -.054, .28], [face - .027, -.060, .46], [.0006, -.060, .31],
  ]
}

export function windowSill1A(width: number, depth: number) {
  const half = width / 2 + .06, steps = 260
  const xyz: number[] = [], uv: number[] = [], colors: number[] = [], indices: number[] = []
  const scale = .52
  for (let i = 0; i <= steps; i++) {
    const u = i / steps, z = (2 * u - 1) * half
    const end = half - Math.abs(z)
    const grain = hash(i, 0, 81)
    const loss = (centre: number, radius: number) => Math.max(0, 1 - Math.abs(z - centre) / radius)
    const chip = (.65 + .35 * grain) * (.0015 * grain + .009 * loss(.512, .039)
      + .006 * loss(-.215, .024) + .004 * loss(-.68, .054) + .007 * loss(half, .022))
    const nick = .001 * grain + .005 * loss(.32, .044) + .004 * loss(-.58, .017)
    const ring = section(depth, chip, nick)
    const start = xyz.length / 3
    const streak = fbm(u, .4, 39, 1, 271, 3)
    const runoff = Math.exp(-end / .045) * .45 + .4 * streak
    let distance = 0
    for (const [j, [x, y, value]] of ring.entries()) {
      if (j) distance += Math.hypot(x - ring[j - 1][0], y - ring[j - 1][1])
      xyz.push(x, y, z)
      // Turn the scan so a stain cannot repeat along the lip.
      uv.push((.94 * z - .34 * distance) / scale, (.34 * z + .94 * distance) / scale)
      const rust = Math.exp(-(((end - .06) / .018) ** 2) - (((y + .043) / .018) ** 2))
      const shade = 1.85 * value * (1 - runoff * (.55 + .7 * fbm(u, distance, 17, 12, 38, 3)))
      colors.push(shade * (1 + rust * .26), shade * (.95 - rust * .56), shade * (.84 - rust * .65))
      if (i) {
        const a = start + j, b = start + (j + 1) % ring.length
        indices.push(a - ring.length, a, b, a - ring.length, b, b - ring.length)
      }
    }
    // Close the concave profile at each end.
    if (i === 0 || i === steps) {
      const points = ring.map(([x, y]) => new T.Vector2(x, y))
      const faces = T.ShapeUtils.triangulateShape(points, [])
      for (const face of faces) {
        if (!i) face.reverse()
        for (const j of face) indices.push(start + j)
      }
    }
  }
  const geometry = new T.BufferGeometry()
  geometry.setAttribute('position', new T.Float32BufferAttribute(xyz, 3))
  geometry.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
  geometry.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  geometry.setIndex(indices)
  const solid = geometry.toNonIndexed()
  const { position, uv: coords } = solid.attributes
  solid.computeVertexNormals()
  // Project the end grain across the returns.
  for (let i = 0; i < position.count; i++) {
    if (Math.abs(solid.attributes.normal.getZ(i)) > .999) {
      coords.setXY(i, position.getX(i) / scale, position.getY(i) / scale)
    }
  }
  const material = new T.MeshStandardMaterial({
    ...scan('concrete_floor_worn_001'), vertexColors: true, roughness: .94,
    normalScale: new T.Vector2(.65, .65),
  })
  const mesh = new T.Mesh(solid, material)
  mesh.name = '1A window sill'
  return mesh
}

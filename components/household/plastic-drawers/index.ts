import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { box } from '../../../engine/objects'

// A tower of stacked plastic drawers, the kind sold in Hong Kong hardware shops for clothes and small goods.
// Origin on the floor at the centre of the base, drawers facing +z. The frame is cream plastic.
const tones = ['#7fa6c9', '#d98fa3', '#e3d27a', '#8fbf9a', '#c9c3b4', '#b79ad1']

export function plasticDrawers(rows: number, tone = 0, width = .42, depth = .38) {
  const g = new T.Group(), h = .24
  const frame = '#d8d2c0', face = tones[tone % tones.length]
  for (const sx of [-1, 1]) box(g, [sx * (width / 2 - .012), (rows * h + .04) / 2, 0], [.024, rows * h + .036, depth - .004], frame)
  box(g, [0, .01, 0], [width, .02, depth], frame)
  box(g, [0, rows * h + .03, 0], [width, .02, depth], frame)
  box(g, [0, rows * h / 2 + .02, -depth / 2 + .01], [width - .06, rows * h, .02], frame)
  const rounded = (size: number[], at: number[], material: T.Material) => {
    const m = new T.Mesh(new RoundedBoxGeometry(size[0], size[1], size[2], 2, Math.min(...size) * .42), material)
    m.position.set(at[0], at[1], at[2])
    g.add(m)
  }
  // Cloudy tinted fronts, so the folded clothes inside show through.
  const front = new T.MeshStandardMaterial({ color: face, roughness: .28, transparent: true, opacity: .74 })
  const trim = new T.MeshStandardMaterial({ color: frame, roughness: .42 })
  const clothes = ['#8d3f3a', '#3f5576', '#c8bfa8', '#5b6b4a', '#b98a4b', '#6d5a78']
    .map(color => new T.MeshStandardMaterial({ color, roughness: .95 }))
  for (let i = 0; i < rows; i++) {
    const y = .04 + i * h + h / 2, z = depth / 2 - (i % 3 === 2 ? .035 : 0)
    for (let k = 0; k < 3; k++) rounded([(width - .1) / 3, .07 + .025 * ((i + k + tone) % 3), .09],
      [(k - 1) * (width - .08) / 3, y - .05 + .012 * ((i + k + tone) % 3), z - .075], clothes[(i * 2 + k + tone) % clothes.length])
    rounded([width - .05, h - .022, .024], [0, y, z - .015], front)
    rounded([.13, .028, .022], [0, y + .045, z - .002], trim)
    rounded([width - .06, .016, .03], [0, y + h / 2 - .022, z - .012], trim)
  }
  return g
}

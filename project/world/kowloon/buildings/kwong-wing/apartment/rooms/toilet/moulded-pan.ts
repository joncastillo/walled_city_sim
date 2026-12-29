import * as T from 'three'
import { panFinish } from './pan-finish'

// U15 is a room analogue. The mould profile and wear are estimates.
// Work in millimetres so the narrow fillets and the bedding joint stay legible.
export function mouldedPan(unit: '1A' | '1B' = '1A') {
  const positions: number[] = [], colours: number[] = [], uv: number[] = [], faces: number[] = []
  function point(x: number, y: number, z: number, tone: number) {
    const i = positions.length / 3
    positions.push(x / 1000, y / 1000, z / 1000)
    colours.push(tone, tone ** 1.08, tone ** 1.2)
    uv.push(.5 + x / 560, .5 - z / 560)
    return i
  }

  // All contours run in the same direction. Join them from the skirt
  // inwards, sharing vertices through the rolled edges.
  function join(outer: number[], inner: number[]) {
    outer.forEach((a, i) => {
      const j = (i + 1) % outer.length
      faces.push(a, inner[i], outer[j], outer[j], inner[i], inner[j])
    })
  }

  function flat(edge: number[], holes: number[][] = []) {
    const plan = (ring: number[]) => ring.map(i => new T.Vector2(positions[3 * i], positions[3 * i + 2]))
    const ids = edge.concat(...holes)
    for (const [a, b, c] of T.ShapeUtils.triangulateShape(plan(edge), holes.map(plan)))
      faces.push(ids[a], ids[c], ids[b])
  }

  // Each row gives inset, height and glaze brightness.
  type Section = [number, number, number]
  function rounded(x: number, z: number, w: number, d: number, radius: number, rows: Section[], steps = 6) {
    const rings = rows.map(([inset, y, tone]) => {
      const ring: number[] = []
      for (let k = 0; k < 4; k++) {
        const cx = x + (k === 0 || k === 3 ? 1 : -1) * (w - radius)
        const cz = z + (k < 2 ? 1 : -1) * (d - radius)
        for (let j = 0; j <= steps; j++) {
          const a = (k + j / steps) * Math.PI / 2
          ring.push(point(cx + (radius - inset) * Math.cos(a), y, cz + (radius - inset) * Math.sin(a), tone))
        }
      }
      return ring
    })
    for (let i = 1; i < rings.length; i++) join(rings[i - 1], rings[i])
    return { base: rings[0], top: rings[rings.length - 1] }
  }

  const deck = rounded(0, 0, 274, 264, 30, [
    [6, .3, .12], [6, 2, .15], [3, 3, .42], [1, 5, .68], [0, 8, .82],
    [0, 22, .93], [1, 26, .98], [4, 29, 1], [8, 30, 1], [11, 30, 1],
  ])

  function tread(z: number) {
    const pad = rounded(0, z, 218, 58, 34, [
      [0, 30, .89], [3, 30.7, .77], [5, 33, .82], [7, 39, .92], [10, 42, 1], [14, 43, 1],
    ])
    const ribs: number[][] = []
    for (let i = -5; i <= 5; i++) {
      const rib = rounded(i * 35, z, 8, 42 - 6 * (i / 5) ** 4, 7.5, [
        [0, 43, .91], [2, 43.5, .85], [4, 46, .97], [5.5, 47, 1.06], [7, 47.2, 1.08],
      ], 3)
      flat(rib.top)
      ribs.push(rib.base)
    }
    flat(pad.top, ribs)
    return pad.base
  }

  // Lift the far end of the lip and draw the bowl down to an offset dry waste.
  // Rows give centre, half length, half width, height, lift and tone.
  const profile = [
    [0, 229, 126, 30, 0, .93], [0, 225, 122, 31, 0, .84], [0, 221, 118, 35, 3, .92],
    [0, 216, 113, 49, 12, 1], [0, 212, 109, 54, 15, 1], [0, 206, 103, 56, 16, 1.04],
    [0, 199, 96, 55, 16, 1], [0, 194, 91, 51, 14, .96], [0, 191, 88, 43, 10, .88],
    [2, 186, 84, 34, 5, .83], [8, 176, 78, 27, 2, .88], [17, 161, 71, 23, 0, .91],
    [39, 133, 63, 20, 0, .85], [68, 96, 55, 17, 0, .74], [92, 62, 47, 15, 0, .62],
    [95, 53, 42, 13, 0, .46], [96, 48, 38, 10, 0, .21], [96, 45, 35, 5, 0, .045],
    [96, 42, 32, 3, 0, .009],
  ]
  const bowl = profile.map(([cx, length, width, y, lift, tone]) =>
    Array.from({ length: 80 }, (_, i) => {
      const a = i * Math.PI / 40, c = Math.cos(a)
      return point(cx + length * c, y + lift * Math.max(0, -c) ** 4, width * Math.sin(a) * (1 + .13 * c), tone)
    }))
  flat(deck.top, [bowl[0], tread(-190), tread(190)])
  for (let i = 1; i < bowl.length; i++) join(bowl[i - 1], bowl[i])
  const bottom = point(96, 2, 0, .004)
  const throat = bowl[bowl.length - 1]
  throat.forEach((v, i) => faces.push(v, bottom, throat[(i + 1) % throat.length]))

  const geometry = new T.BufferGeometry()
  geometry.setAttribute('position', new T.Float32BufferAttribute(positions, 3))
  geometry.setAttribute('color', new T.Float32BufferAttribute(colours, 3))
  geometry.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  geometry.setIndex(faces)
  geometry.computeVertexNormals()
  const pan = new T.Mesh(geometry, panFinish(unit))
  pan.name = 'Squat pan'
  return pan
}

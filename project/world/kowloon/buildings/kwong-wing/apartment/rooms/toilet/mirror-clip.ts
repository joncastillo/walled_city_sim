import * as T from 'three'

// A pressed strip. Each row gives height from the glass edge, half width
// and lift off the screw seat, in mm. The bend clears the live reflection.
const sections = [
  [-16, 5, 1.85], [-15.9, 5.78, 1.85], [-15.6, 6.5, 1.85], [-15.12, 7.12, 1.85],
  [-14.5, 7.6, 1.85], [-13.78, 7.9, 1.85], [-13, 8, 1.85],
  [-2, 8, 1.85], [-1, 8, 1.72], [0, 8, 1.25], [1, 8, .55], [2, 8, .12], [3, 8, 0],
  [7, 7.5, 0], [8, 7.34, 0], [9, 7, 0], [10, 6.48, 0], [10.8, 5.8, 0],
  [11.5, 4.92, 0], [12, 4, 0], [12.35, 2.95, 0], [12.5, 2, 0],
]

export function clipStrip() {
  const positions: number[] = [], uv: number[] = [], indices: number[] = []
  let previous = -1
  for (const [height, width, lift] of sections) {
    // Follow the rolled edges around the front and back of the sheet.
    const ring = [
      [-width + .4, 0], [width - .4, 0], [width - .1, .1], [width, .4],
      [width, 1.1], [width - .1, 1.4], [width - .4, 1.5], [width - .85, 1.5],
      [-width + .85, 1.5], [-width + .4, 1.5],
      [-width + .1, 1.4], [-width, 1.1], [-width, .4], [-width + .1, .1],
    ]
    const start = positions.length / 3
    for (const [i, [x, depth]] of ring.entries()) {
      positions.push(x / 1000, height / 1000, (lift + depth) / 1000)
      uv.push(.5 + x / 17, (height + 17) / 31)
      if (previous < 0) continue
      const a = start + i, b = start + (i + 1) % ring.length
      indices.push(previous + i, a, b, previous + i, b, previous + (i + 1) % ring.length)
    }
    previous = start
    if (!start || height === sections[sections.length - 1][0]) {
      const centre = start + ring.length
      positions.push(0, height / 1000, (lift + .75) / 1000)
      uv.push(.5, (height + 17) / 31)
      for (let i = 0; i < ring.length; i++) {
        const a = start + i, b = start + (i + 1) % ring.length
        if (start) indices.push(centre, b, a)
        else indices.push(centre, a, b)
      }
    }
  }
  const geometry = new T.BufferGeometry()
  geometry.setAttribute('position', new T.Float32BufferAttribute(positions, 3))
  geometry.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  geometry.setIndex(indices)
  geometry.computeVertexNormals()
  return geometry
}

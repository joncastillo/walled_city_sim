import * as T from 'three'

// Estimated section of the steel paddle. Keep the root flat across the mounting iron.
// Each station gives the distance from the spindle and half the width in metres.
const sections = [
  [.15, .036], [.18, .041], [.22, .047], [.25, .05], [.29, .054],
  [.34, .057], [.39, .060], [.44, .0625], [.49, .064], [.54, .064],
  [.575, .0625], [.59, .061], [.601, .058], [.611, .053], [.62, .045],
  [.627, .035], [.631, .024], [.633, .012], [.6333, .006],
]

export function paddle(index: number) {
  const positions: number[] = [], uv: number[] = [], triangles: number[] = []
  const across = [-1, -.96, -.8, -.45, 0, .45, .8, .96, 1]
  const stride = across.length * 2
  for (const [x, width] of sections) {
    const t = Math.max(0, (x - .25) / .3833)
    const sag = (.016 + index * .0012) * t * t
    const crown = .0032 * Math.min(1, t * 4) * (width / .064) ** 2
    // Walk over the upper face and back along the underside. Tuck both lips
    // in slightly so a grazing highlight runs along the edge of the sheet.
    for (const side of [1, -1]) {
      for (const offset of across) {
        const v = offset * side
        const halfThickness = Math.abs(v) === 1 ? .00065 : .0014
        const y = side * halfThickness - sag + crown * (1 - v * v)
        positions.push(x, y, width * v)
        // Follow the taper all the way to the tip. Leave a gutter around the blade paint.
        uv.push(.01 + .98 * (x - .15) / .4833, .375 + .36 * v)
      }
    }
  }
  const last = (sections.length - 1) * stride
  for (let row = 0; row < last; row += stride) {
    for (let j = 0; j < stride; j++) {
      const a = row + j, b = row + (j + 1) % stride
      triangles.push(a, b, a + stride, b, b + stride, a + stride)
    }
  }
  // Close each end with its own normals, keeping the broad faces smooth.
  for (const row of [0, last]) {
    const start = positions.length / 3
    positions.push(...positions.slice(row * 3, (row + stride) * 3))
    uv.push(...uv.slice(row * 2, (row + stride) * 2))
    for (let j = 0; j < across.length - 1; j++) {
      const a = start + j, b = start + stride - 1 - j
      if (row === 0) triangles.push(a, b, a + 1, b, b - 1, a + 1)
      else triangles.push(a, a + 1, b, b, a + 1, b - 1)
    }
  }
  const body = new T.BufferGeometry()
  body.setAttribute('position', new T.Float32BufferAttribute(positions, 3))
  body.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  body.setIndex(triangles)
  body.computeVertexNormals()
  return body.toNonIndexed().rotateX(.2)
}

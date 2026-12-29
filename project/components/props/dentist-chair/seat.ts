import * as T from 'three'

// Cross section in metres from the underside up over the sewn cord and
// into the hollow left in the stuffing. The cord shares the skin's edges.
const profile = [
  [.19, -.044], [.222, -.043], [.235, -.039], [.242, -.031],
  [.245, -.016], [.244, .012], [.241, .022], [.237, .026],
  [.239, .028], [.24, .031], [.239, .034], [.236, .036],
  [.233, .035], [.231, .033], [.225, .038], [.212, .043],
  [.195, .045], [.17, .044], [.14, .041], [.105, .036],
  [.07, .032], [.035, .031],
]

export function seatCushion() {
  const positions: number[] = [], uv: number[] = [], indices: number[] = []
  const steps = 8, count = 4 * (steps + 1)
  const vertex = (x: number, y: number, z: number) => {
    positions.push(x, y, z)
    // Let the vinyl grain follow the roll down the sides.
    const stretch = 1 + Math.max(0, .032 - y) * 3
    uv.push(.5 + x * stretch * 1.6, .5 + z * stretch * 1.6)
  }
  for (const [width, y] of profile) {
    const radius = Math.min(.057, width * .68)
    for (let corner = 0; corner < 4; corner++) {
      const cx = (corner === 0 || corner === 3 ? 1 : -1) * (width - radius)
      const cz = (corner < 2 ? 1 : -1) * (width - .01 - radius)
      for (let i = 0; i <= steps; i++) {
        const angle = (corner + i / steps) * Math.PI / 2
        vertex(cx + radius * Math.cos(angle), y, cz + radius * Math.sin(angle))
      }
    }
  }
  const bottom = positions.length / 3, last = bottom - count
  vertex(0, -.044, 0)
  vertex(0, .031, 0)
  for (let i = 0; i < count; i++) {
    const next = (i + 1) % count
    indices.push(bottom, i, next, bottom + 1, last + next, last + i)
    for (let row = 0; row < last; row += count) {
      const a = row + i, b = row + next
      indices.push(a, a + count, b, b, a + count, b + count)
    }
  }
  const geometry = new T.BufferGeometry()
  geometry.setAttribute('position', new T.Float32BufferAttribute(positions, 3))
  geometry.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  geometry.setIndex(indices)
  geometry.computeVertexNormals()
  return geometry
}

import * as T from 'three'

// A loose roller, in metres along x. Each patch runs from the outside of a
// vent, down its throat and back out to the same patch on the bore.
export function ventedBarrel(length: number, radius: number, low: boolean) {
  const rows = low ? 3 : 4, columns = low ? 6 : 8
  const pitch = 2 * Math.PI / columns
  const end = length / 2 - radius * .16
  const step = 2 * end / rows
  const positions: number[] = [], uv: number[] = [], colors: number[] = [], indices: number[] = []

  const radial: number[] = []
  function point(angle: number, x: number, scale: number, shade: number, direction = 0) {
    radial.push(direction)
    const r = radius * scale
    positions.push(x, r * Math.cos(angle), r * Math.sin(angle))
    uv.push(angle / (2 * Math.PI), .5 + x / (length + .26 * radius))
    colors.push(shade, shade, shade)
    return positions.length / 3 - 1
  }

  function strip(a: number[], b: number[]) {
    for (let i = 0; i < a.length - 1; i++)
      indices.push(a[i], a[i + 1], b[i], b[i], a[i + 1], b[i + 1])
  }

  // A half pitch stagger leaves the shared edges aligned between rows.
  const corners = [[1, 0], [1, 1], [0, 1], [-1, 1], [-1, 0], [-1, -1], [0, -1], [1, -1]]
  for (let row = 0; row < rows; row++) for (let col = 0; col < columns; col++) {
    const angle = (col + .5 * (row % 2)) * pitch
    const x = (row + .5) * step - end
    function loop(scale: number, shade: number, opening = 0) {
      const ring = corners.map(([u, v]) => {
        const span = opening ? opening / Math.hypot(u, v) : .5
        return point(angle + pitch * u * span, x + step * v * span, scale, shade, opening ? 0 : (scale === 1 ? 1 : -1))
      })
      return [...ring, ring[0]]
    }
    const outer = loop(1, 1), inner = loop(.906, .59)
    const lip = loop(1, .94, .343), throat = loop(.906, .51, .287)
    strip(outer, lip)
    if (low) strip(lip, throat)
    else {
      const bevel = loop(.972, .78, .287)
      strip(lip, bevel)
      strip(bevel, throat)
    }
    strip(throat, inner)
  }

  // Continue both skins into the rolled ends. Keep the original contact
  // radius and axial reach so the same roller fits the tray and hand.
  for (const side of [-1, 1]) {
    const profile = [[1, -.16, 1], [1.09, -.12, .86], [1.13, -.065, 1], [1.13, .055, 1],
      [1.082, .112, 1], [.975, .13, .97], [.906, .076, .74], [.906, -.16, .59]]
    let last: number[] | undefined
    for (const [scale, offset, shade] of profile) {
      const sideNormal = scale === 1 ? 1 : -1
      const ring = Array.from({ length: columns * 2 + 1 }, (_, i) =>
        point(side * i * pitch / 2, side * (length / 2 + offset * radius), scale, shade, offset === -.16 ? sideNormal : 0))
      if (last) strip(last, ring)
      last = ring
    }
  }

  const mesh = new T.BufferGeometry()
  mesh.setAttribute('position', new T.Float32BufferAttribute(positions, 3))
  mesh.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  mesh.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
  mesh.setIndex(indices)
  mesh.computeVertexNormals()
  // Share radial normals at the patch borders, including the texture seam.
  const normals = mesh.getAttribute('normal')
  radial.forEach((sign, i) => {
    if (!sign) return
    const y = positions[3 * i + 1], z = positions[3 * i + 2]
    const r = Math.hypot(y, z)
    normals.setXYZ(i, 0, sign * y / r, sign * z / r)
  })
  return mesh
}

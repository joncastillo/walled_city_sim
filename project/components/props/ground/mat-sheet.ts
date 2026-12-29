import * as T from 'three'
import { lightGraphics } from '../../../../engine/quality'

type Field = (x: number, z: number) => number
type Sheet = {
  wide: number, long: number, pitch: number
  surface: Field, lift: Field, left: (z: number) => number
  height: Field, section: [number, number][]
}

// Replace each square of tread with rings sharing its perimeter. The stud and the sheet
// are one continuous skin, even where the backing bends. All dimensions in metres.
export function matSheet({ wide, long, pitch, surface, lift, left, height, section }: Sheet) {
  const divisions = lightGraphics ? 4 : 6
  const step = pitch / divisions, half = divisions / 2
  // Keep the pitch exact, using the spare width for a finer sampling of the rolled edge.
  function axis(length: number) {
    const end = length / 2
    const values = [0]
    for (let i = 1; i * step < end - .028; i++) values.push(i * step)
    for (const inset of [.025, .018, .012, .006, .002, 0]) {
      if (end - inset > 0) values.push(end - inset)
    }
    return [...values.slice(1).reverse().map(n => -n), ...values]
  }
  const xs = axis(wide), zs = axis(long)
  const nx = xs.length, nz = zs.length, count = nx * nz
  const positions: number[] = [], uv: number[] = [], shades: number[] = [], faces: number[] = []
  function vertex(x: number, y: number, z: number, shade = 1) {
    positions.push(x, y, z)
    uv.push(x / wide + .5, .5 - z / long)
    shades.push(shade, shade, shade)
    return positions.length / 3 - 1
  }
  for (const bottom of [false, true]) for (const z of zs) {
    const cut = left(z)
    for (const raw of xs) {
      // Compress the torn margin without collapsing any triangles along the break.
      const x = Math.max(raw, cut + (raw + wide / 2) * .1)
      vertex(x, bottom ? lift(x, z) : surface(x, z), z, bottom ? .32 : 1)
    }
  }
  const replaced = new Uint8Array(count)
  const around = divisions * 4
  for (let j = half; j < nz - half; j++) for (let i = half; i < nx - half; i++) {
    const row = j - (nz - 1) / 2, col = i - (nx - 1) / 2
    if (row % divisions || (col - ((row / divisions) & 1) * half) % divisions) continue
    const x = xs[i], z = zs[j], tall = height(x, z)
    if (!tall) continue
    const start = (j - half) * nx + i - half
    let outer: number[] = []
    for (let k = 0; k < divisions; k++) {
      const offset = start + k * nx
      replaced.fill(1, offset, offset + divisions)
      outer[k] = start + k
      outer[k + divisions] = start + divisions + k * nx
      outer[k + divisions * 2] = start + divisions * (nx + 1) - k
      outer[k + divisions * 3] = start + (divisions - k) * nx
    }
    for (const [radius, rise] of section) {
      const inner: number[] = []
      for (let k = 0; k < around; k++) {
        const angle = (k / around - .375) * Math.PI * 2
        const px = x + radius * Math.cos(angle), pz = z + radius * Math.sin(angle)
        inner.push(vertex(px, surface(px, pz) + rise * tall, pz))
      }
      for (let k = 0; k < around; k++) {
        const next = (k + 1) % around
        faces.push(outer[k], inner[k], outer[next], outer[next], inner[k], inner[next])
      }
      outer = inner
    }
    const center = vertex(x, surface(x, z) + tall, z)
    for (let k = 0; k < around; k++) faces.push(outer[k], center, outer[(k + 1) % around])
  }
  for (let j = 0; j < nz - 1; j++) for (let i = 0; i < nx - 1; i++) {
    const a = j * nx + i, b = a + count
    if (!replaced[a]) faces.push(a, a + nx, a + 1, a + 1, a + nx, a + nx + 1)
    faces.push(b, b + 1, b + nx, b + 1, b + nx + 1, b + nx)
  }
  // Duplicate the rim for sharp cut normals. Darken the rubber towards the pavement.
  function side(start: number, stride: number, length: number) {
    for (let i = 0; i < length; i++) {
      const at = (start + i * stride) * 3
      const x = positions[at], z = positions[at + 2]
      const top = vertex(x, positions[at + 1], z, .72)
      vertex(x, positions[at + count * 3 + 1], z, .24)
      if (i) faces.push(top - 2, top, top - 1, top, top + 1, top - 1)
    }
  }
  side(0, 1, nx)
  side(nx - 1, nx, nz)
  side(count - 1, -1, nx)
  side(count - nx, -nx, nz)
  const geo = new T.BufferGeometry()
  geo.setAttribute('position', new T.Float32BufferAttribute(positions, 3))
  geo.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  geo.setAttribute('color', new T.Float32BufferAttribute(shades, 3))
  geo.setIndex(faces)
  geo.computeVertexNormals()
  return geo
}

import * as T from 'three'
import { fbm, smooth } from '../../../materials/lattice-noise'

// A straight length with a cast socket. All distances are metres. The bore, rolled lips
// and plug share the same skin so a separate sleeve cannot cut through a sloping pipe.
export function socketRun(length: number, radius: number, joint: number, paint: string, seed: number) {
  const sides = 20
  const position: number[] = [], color: number[] = [], uv: number[] = [], index: number[] = []
  const base = new T.Color(paint), iron = new T.Color('#51483c')
  const oxide = new T.Color('#874721'), scale = new T.Color('#482617')
  const tone = new T.Color()
  const ring = (x: number, size: number, finish: T.Color, shade: number, weather = false) => {
    const start = position.length / 3
    for (let k = 0; k <= sides; k++) {
      const u = k / sides, angle = (k % sides) * Math.PI * 2 / sides
      const y = Math.cos(angle), z = Math.sin(angle)
      // Water collects under the socket shoulders. Leave the upper paint mostly intact.
      const grain = fbm(u, x, 9, 65, seed, 3)
      const edge = Math.abs(x - joint) - radius * 1.4
      const damp = (1 - smooth(.002, .064, edge)) * (.58 - .42 * y)
      const rust = weather ? smooth(.32, .78, grain + damp * .53 - .2) : 0
      const r = radius * size + .0036 * rust * grain
      tone.copy(finish).lerp(scale, rust).lerp(oxide, rust * grain).multiplyScalar(shade * (.78 + grain * .45))
      position.push(x, y * r, z * r)
      color.push(tone.r, tone.g, tone.b)
      uv.push(u, x / .74 + seed * .13)
      if (start && k < sides) {
        const b = start + k, a = b - sides - 1
        index.push(a, a + 1, b, b, a + 1, b + 1)
      }
    }
  }

  // Extra rings only where the scale lifts either side of the casting.
  const half = radius * 1.4
  ring(0, 1, base, .46)
  ring(.026, 1, base, .85)
  for (let i = 12; i >= 0; i--) ring(joint - half - i * .005, 1, base, i ? 1 : .55, true)
  for (const [offset, size, shade] of [
    [-1.36, 1.19, .67], [-1.26, 1.25, 1.1], [-1.06, 1.25, 1], [-.98, 1.16, .74],
    [-.55, 1.15, 1], [0, 1.15, 1], [.57, 1.15, 1], [.98, 1.16, .74],
    [1.06, 1.25, 1], [1.26, 1.25, 1.1], [1.36, 1.19, .67],
  ]) ring(joint + offset * radius, size, iron, shade, true)
  for (let i = 0; i <= 12; i++) ring(joint + half + i * .005, 1, base, i ? 1 : .55, true)
  ring(length - .018, 1, base, 1)
  ring(length - .016, 1.1, iron, .65)
  ring(length - .003, 1.1, iron, 1)
  ring(length, 1, iron, 1.1)
  ring(length, .88, iron, .75)
  const end = position.length / 3 - sides - 1
  for (let k = 1; k < sides - 1; k++) index.push(end, end + k, end + k + 1)

  const geometry = new T.BufferGeometry()
  geometry.setAttribute('position', new T.Float32BufferAttribute(position, 3))
  geometry.setAttribute('color', new T.Float32BufferAttribute(color, 3))
  geometry.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  geometry.setIndex(index)
  geometry.computeVertexNormals()
  // Average the two normals at the UV seam.
  const normals = geometry.getAttribute('normal'), n = new T.Vector3(), next = new T.Vector3()
  for (let i = 0; i < normals.count; i += sides + 1) {
    n.fromBufferAttribute(normals, i).add(next.fromBufferAttribute(normals, i + sides)).normalize()
    normals.setXYZ(i, n.x, n.y, n.z)
    normals.setXYZ(i + sides, n.x, n.y, n.z)
  }
  return geometry
}

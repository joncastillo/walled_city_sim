import * as T from 'three'

// A stiff length between bends, pinched on the inside where the jacket has taken a set.
// Keep each section inside the old ring and leave the attachment and cut face in place.
export function looseEnd(tube: T.TubeGeometry) {
  const { tubularSegments: steps, radialSegments: sides, radius, path } = tube.parameters
  const { position, normal, uv } = tube.attributes
  const stride = sides + 1
  // Recover the displaced centre line before reshaping any of the rings.
  const centres = Array.from({ length: steps + 1 }, (_, i) => {
    const k = i * stride
    return new T.Vector3().fromBufferAttribute(position, k)
      .addScaledVector(new T.Vector3().fromBufferAttribute(normal, k), -radius)
  })
  let bend = 1, strongest = 0
  const across = new T.Vector3()
  for (let i = 1; i < steps; i++) {
    const inward = centres[i - 1].clone().sub(centres[i]).normalize()
      .add(centres[i + 1].clone().sub(centres[i]).normalize())
    if (inward.lengthSq() > strongest) {
      strongest = inward.lengthSq()
      bend = i
      across.copy(inward).normalize()
    }
  }
  const point = new T.Vector3(), radial = new T.Vector3()
  for (let i = 1; i < steps; i++) {
    const distance = Math.abs(i - bend)
    const pinch = distance === 0 ? .36 : distance === 1 ? .12 : 0
    const taper = i === steps - 1 ? .07 : 0
    for (let j = 0; j <= sides; j++) {
      const k = i * stride + j
      radial.fromBufferAttribute(normal, k)
      const inset = pinch * Math.max(0, radial.dot(across)) + taper
      point.fromBufferAttribute(position, k).addScaledVector(radial, -radius * inset)
      position.setXYZ(k, point.x, point.y, point.z)
    }
  }

  // Separate rim vertices keep the cut flat without smoothing it into the sides.
  const vertices = Array.from(position.array), coords = Array.from(uv.array)
  const indices = Array.from(tube.index!.array)
  const end = path.getPointAt(1)
  const start = position.count
  for (let j = 0; j < sides; j++) {
    point.fromBufferAttribute(position, steps * stride + j)
    vertices.push(point.x, point.y, point.z)
    const a = j * Math.PI * 2 / sides
    coords.push(.5 + .02 * Math.cos(a), .5 + .1 * Math.sin(a))
    indices.push(start + sides, start + (j + 1) % sides, start + j)
  }
  vertices.push(end.x, end.y, end.z)
  coords.push(.5, .5)
  tube.setIndex(indices)
  tube.setAttribute('position', new T.Float32BufferAttribute(vertices, 3))
  tube.deleteAttribute('normal') // Rebuilt with the rest of the wire.
  tube.setAttribute('uv', new T.Float32BufferAttribute(coords, 2))
}

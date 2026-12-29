import * as T from 'three'

// Distances along the lead in metres, radius in jacket radii. Each entry ends a strip.
// The crimp shoulders and the ridges of three tape turns replace the jacket underneath.
export function splicedLead(
  parent: T.Group, curve: T.Curve<T.Vector3>, gauge: number, steps: number, sides: number,
  jacket: T.Material, brass: T.Material, tape: T.Material, fraction: number, skew: number, wear: number,
) {
  const length = curve.getLength(), centre = length * fraction
  const rings: [number, number, T.Material][] = []
  const plain = (start: number, end: number) => {
    const count = Math.ceil((end - start) * steps / length)
    for (let i = 1; i <= count; i++) rings.push([T.MathUtils.lerp(start, end, i / count), 1, jacket])
  }
  rings.push([0, 1, jacket])
  plain(0, centre - .04)
  for (const [offset, radius] of [[-.038, 1.5], [-.032, 1.5], [-.031, 1.75], [-.025, 1.75]]) {
    rings.push([centre + offset, radius, brass])
  }
  const width = .016 + skew * .002
  for (let i = 0; i < 3; i++) {
    const start = centre - .025 + i * width
    const radius = (i === 1 ? 2.32 : 2.05) + wear * .12
    rings.push([start + .0015, radius, tape], [start + width, radius - .17, tape])
  }
  const edge = centre - .024 + 3 * width
  rings.push([edge, 1.65, tape], [centre + .033, 1.65, brass], [centre + .035, 1.42, brass],
    [centre + .039, 1.42, brass], [centre + .04, 1, brass])
  plain(centre + .04, length)

  // Carry the same cross-section through each material change, even on a drooping lead.
  let axis = curve.getTangentAt(0)
  const normal = new T.Vector3(Math.abs(axis.x) < .9 ? 1 : 0, 0, Math.abs(axis.x) < .9 ? 0 : 1)
  normal.projectOnPlane(axis).normalize()
  const positions: number[] = []
  let first = 0
  for (let i = 0; i < rings.length; i++) {
    const [distance, radius, finish] = rings[i]
    const t = distance / length, at = curve.getPointAt(t), tangent = curve.getTangentAt(t)
    at.y = Math.max(at.y, gauge * radius + .001)
    normal.applyQuaternion(new T.Quaternion().setFromUnitVectors(axis, tangent))
    axis = tangent
    for (let j = 0; j <= sides; j++) {
      const angle = 2 * Math.PI * j / sides
      const radial = normal.clone().applyAxisAngle(axis, angle)
      const turn = finish === tape ? .0006 * Math.sin(angle + skew * 6) : 0
      const p = at.clone().addScaledVector(radial, gauge * radius).addScaledVector(axis, turn)
      positions.push(p.x, p.y, p.z)
    }
    if (i === 0 || finish === rings[i + 1]?.[2]) continue
    const geo = new T.BufferGeometry(), stride = sides + 1, indices: number[] = []
    geo.setAttribute('position', new T.Float32BufferAttribute(positions.slice(first * stride * 3), 3))
    const uvs: number[] = []
    for (let k = first; k <= i; k++) for (let j = 0; j <= sides; j++) {
      uvs.push(rings[k][0] / (finish === jacket ? .25 : .06), j / sides)
    }
    geo.setAttribute('uv', new T.Float32BufferAttribute(uvs, 2))
    for (let k = 0; k < i - first; k++) for (let j = 0; j < sides; j++) {
      const a = k * stride + j, b = a + stride
      indices.push(a, a + 1, b, b, a + 1, b + 1)
    }
    geo.setIndex(indices)
    geo.computeVertexNormals()
    const normals = geo.attributes.normal
    for (let k = 0; k <= i - first; k++) {
      const a = k * stride, b = a + sides
      const n = new T.Vector3().fromBufferAttribute(normals, a).add(new T.Vector3().fromBufferAttribute(normals, b)).normalize()
      normals.setXYZ(a, n.x, n.y, n.z)
      normals.setXYZ(b, n.x, n.y, n.z)
    }
    if (finish === brass) {
      // Rain collects along the lower lip. Leave the exposed high spots bright.
      const colours: number[] = [], pos = geo.attributes.position
      const mid = curve.getPointAt((rings[first][0] + distance) / (2 * length))
      for (let j = 0; j < pos.count; j++) {
        const drop = (mid.y - pos.getY(j)) / (2 * gauge)
        const wash = T.MathUtils.clamp(.36 + wear * .3 + drop * .45, 0, 1)
        colours.push(1 - .78 * wash, 1 - .52 * wash, 1 - .34 * wash)
      }
      geo.setAttribute('color', new T.Float32BufferAttribute(colours, 3))
    }
    parent.add(new T.Mesh(geo, finish))
    first = i
  }
}

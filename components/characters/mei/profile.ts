import * as T from 'three'

// Rings descend from the top. Dimensions are height, half width, half depth and Z offset.
type Ring = [number, number, number, number?]
export function profile(parent: T.Group, color: string, rings: Ring[], folds = 0, segments = 24) {
  const points = [], colors = [], faces = []
  const base = new T.Color(color)
  for (const [j, [y, w, d, z = 0]] of rings.entries()) {
    for (let i = 0; i < segments; i++) {
      const a = 2 * Math.PI * i / segments
      const crease = .6 * Math.cos(7 * a + 4 * y) + .4 * Math.sin(11 * a - 9 * y)
      const ripple = 1 + folds * crease
      points.push(w * Math.cos(a) * ripple, y + folds * .033 * Math.cos(3 * a), z + d * Math.sin(a) * ripple)
      const shade = .96 + folds * 1.6 * crease
      colors.push(base.r * shade, base.g * shade, base.b * shade)
      if (j === 0) continue
      const p = j * segments + i, next = j * segments + (i + 1) % segments
      faces.push(p - segments, next - segments, p, p, next - segments, next)
    }
  }
  const geometry = new T.BufferGeometry()
  geometry.setAttribute('position', new T.Float32BufferAttribute(points, 3))
  geometry.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
  geometry.setIndex(faces)
  geometry.computeVertexNormals()
  parent.add(new T.Mesh(geometry, new T.MeshLambertMaterial({ vertexColors: true })))
}

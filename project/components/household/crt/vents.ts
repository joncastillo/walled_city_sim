import * as T from 'three'
import { paint } from '../../../../engine/objects'

// Cut the flat centre out of each selected rounded-box face. Keep its curved
// edges and interpolate the original UVs across the lands between slots.
export function vents(body: T.Mesh, rear = false) {
  const geo = body.geometry
  const { position, normal, uv } = geo.attributes
  const positions = Array.from(position.array), normals = Array.from(normal.array), uvs = Array.from(uv.array)
  const indices: number[] = []
  const inside: number[] = [], grain: number[] = []
  const faces = rear ? [new T.Vector3(0, 0, -1)] : [new T.Vector3(1, 0, 0), new T.Vector3(-1, 0, 0)]
  const flats = faces.map(() => [] as number[])
  const n = new T.Vector3()
  for (let i = 0; i < position.count; i += 3) {
    const face = faces.findIndex(axis => [i, i + 1, i + 2].every(j => n.fromBufferAttribute(normal, j).dot(axis) > .99999))
    if (face < 0) indices.push(i, i + 1, i + 2)
    else flats[face].push(i, i + 1, i + 2)
  }

  for (const [f, axis] of faces.entries()) {
    const corners = flats[f]
    const first = new T.Vector3().fromBufferAttribute(position, corners[0])
    const depth = first.dot(axis)
    const right = new T.Vector3(axis.z, 0, -axis.x)
    const w = Math.abs(first.dot(right)), h = Math.abs(first.y)
    const u0 = Math.min(...corners.map(i => uv.getX(i))), v0 = Math.min(...corners.map(i => uv.getY(i)))
    const point = (x: number, y: number, inset: number) =>
      axis.clone().multiplyScalar(depth - inset).addScaledVector(right, x).setY(y)
    const outline = [new T.Vector2(-w, -h), new T.Vector2(w, -h), new T.Vector2(w, h), new T.Vector2(-w, h)]
    const count = Math.floor(w * (rear ? 64 : 105))
    const pitch = 1.56 * w / count
    const holes: T.Vector2[][] = []
    for (let i = 0; i < count; i++) {
      const x = (i - (count - 1) / 2) * pitch
      const radius = Math.min(.0045, pitch * .25)
      const slot: T.Vector2[] = []
      for (const end of [1, -1]) for (let j = 0; j <= 4; j++) {
        const a = j * Math.PI / 4
        slot.push(new T.Vector2(x + end * radius * Math.cos(a), h * (.47 + end * .26) + end * radius * Math.sin(a)))
      }
      holes.push(slot)
      // A sloping lip catches light above the dark cavity. The closed bottom
      // stays inside the cover, clear of the cabinet behind it.
      const mouth = slot.map(p => point(p.x, p.y, 0))
      const root = slot.map(p => point(x + (p.x - x) * .72, .47 * h + (p.y - .47 * h) * .98, .004))
      const centre = point(x, .47 * h, .004)
      for (let j = 0; j < slot.length; j++) {
        const k = (j + 1) % slot.length
        for (const p of [mouth[j], mouth[k], root[k], mouth[j], root[k], root[j], centre, root[j], root[k]]) {
          inside.push(p.x, p.y, p.z)
          grain.push(.5 + p.dot(right) / (2 * w), .5 + p.y / (2 * h))
        }
      }
    }
    const start = positions.length / 3
    for (const tri of T.ShapeUtils.triangulateShape(outline, holes)) for (const i of tri) indices.push(start + i)
    for (const { x, y } of outline.concat(...holes)) {
      positions.push(...point(x, y, 0).toArray())
      normals.push(...axis.toArray())
      uvs.push(.5 + x / w * (.5 - u0), .5 + y / h * (.5 - v0))
    }
  }
  geo.clearGroups()
  geo.setIndex(indices)
  geo.setAttribute('position', new T.Float32BufferAttribute(positions, 3))
  geo.setAttribute('normal', new T.Float32BufferAttribute(normals, 3))
  geo.setAttribute('uv', new T.Float32BufferAttribute(uvs, 2))
  const recess = new T.BufferGeometry()
  recess.setAttribute('position', new T.Float32BufferAttribute(inside, 3))
  recess.setAttribute('uv', new T.Float32BufferAttribute(grain, 2))
  recess.computeVertexNormals()
  body.add(new T.Mesh(recess, paint('#201b16')))
}

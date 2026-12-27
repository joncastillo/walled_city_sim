import * as T from 'three'

export type Side = '+x' | '-x' | '+z' | '-z'
export type Point = [u: number, v: number, out: number]

// One face of a box wall. u runs to the right as seen from the room, v up, out away from the wall,
// all in metres from the middle of the face. Meshes share the wall's frame, so a wall finish
// that reads local or world position carries straight on over them.
export function face(wall: T.Mesh, side: Side) {
  const { width, height, depth } = (wall.geometry as T.BoxGeometry).parameters
  const sign = side[0] === '+' ? 1 : -1, onX = side[1] === 'x'
  const normal = new T.Vector3(onX ? sign : 0, 0, onX ? 0 : sign)
  const right = new T.Vector3(onX ? 0 : sign, 0, onX ? -sign : 0)
  const half = (onX ? width : depth) / 2
  const at = ([u, v, out]: Point) => normal.clone().multiplyScalar(half + out).addScaledVector(right, u).setY(v)
  function add(points: number[], material: T.Material, id?: string, shades?: number[]) {
    const positions: number[] = [], uvs: number[] = []
    for (let i = 0; i < points.length; i += 3) {
      const p = at([points[i], points[i + 1], points[i + 2]])
      positions.push(p.x, p.y, p.z)
      uvs.push(points[i], points[i + 1])
    }
    const geometry = new T.BufferGeometry()
    geometry.setAttribute('position', new T.Float32BufferAttribute(positions, 3))
    geometry.setAttribute('uv', new T.Float32BufferAttribute(uvs, 2))
    // The street batch merges by material, so every user of a shaded material needs colours.
    if (!shades && material.vertexColors) shades = Array(positions.length / 3).fill(1)
    if (shades) geometry.setAttribute('color', new T.Float32BufferAttribute(shades.flatMap(s => [s, s, s]), 3))
    geometry.computeVertexNormals()
    const mesh = new T.Mesh(geometry, material)
    mesh.position.copy(wall.position)
    mesh.rotation.copy(wall.rotation)
    mesh.userData.doc = id ?? wall.userData.doc
    wall.parent!.add(mesh)
    return mesh
  }
  return { add, normal, half }
}

// A trowelled or swollen face has no facets: corners that meet share one normal. The triangles stay unindexed,
// as the street batch expects.
export function smooth(geometry: T.BufferGeometry) {
  const { position, normal } = geometry.attributes, sums = new Map<string, T.Vector3>()
  const keys = Array.from({ length: position.count }, (_, i) =>
    [position.getX(i), position.getY(i), position.getZ(i)].map(n => Math.round(n * 1e5)).join())
  keys.forEach((key, i) => {
    let sum = sums.get(key)
    if (!sum) sums.set(key, sum = new T.Vector3())
    sum.add(new T.Vector3().fromBufferAttribute(normal, i))
  })
  keys.forEach((key, i) => {
    const n = sums.get(key)!.clone().normalize()
    normal.setXYZ(i, n.x, n.y, n.z)
  })
}

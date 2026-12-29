import * as T from 'three'

// Gather the paper into a narrow neck at the pinch. The inner edge follows
// the surface of the 16 mm sweet. Leave the flared outer edge open.
export function twistedEnd(paper: T.Material, side: number) {
  const rings = [[.012, .0106], [.017, .008], [.024, .003], [.031, .0016], [.037, .004], [.044, .008]]
  const vertices: number[] = [], faces: number[] = []
  const count = 20
  rings.forEach(([x, radius], row) => {
    for (let i = 0; i < count; i++) {
      const a = 2 * Math.PI * i / count + row * .29
      const r = radius * (row === 0 ? 1 : i % 2 ? .64 : 1)
      const edge = row === rings.length - 1 ? .0018 * Math.sin(i * 2) : 0
      vertices.push(side * (x + edge), r * Math.cos(a), r * Math.sin(a))
      if (!row) continue
      const u = row * count + i, v = row * count + (i + 1) % count
      faces.push(u - count, v - count, u, u, v - count, v)
    }
  })
  const geometry = new T.BufferGeometry()
  geometry.setAttribute('position', new T.Float32BufferAttribute(vertices, 3))
  geometry.setIndex(faces)
  geometry.computeVertexNormals()
  geometry.userData.live = true
  return new T.Mesh(geometry, paper)
}

// The left pinch holds the same spot as the sheet folds up. Keep the
// centre strip flat between the pads and let the free edges buckle.
export function loosePaper(paper: T.Material) {
  const geometry = new T.PlaneGeometry(1, 1, 20, 12)
  geometry.userData.live = true
  const mesh = new T.Mesh(geometry, paper)
  const points = geometry.getAttribute('position'), uv = geometry.getAttribute('uv')
  const width = new T.Vector3(), across = new T.Vector3(), normal = new T.Vector3()
  const frame = new T.Matrix4()
  let last = -1
  function fold(at: T.Vector3, other: T.Vector3, pads: T.Vector3, wrist: T.Quaternion, spread: number) {
    mesh.position.copy(at)
    width.set(0, 0, -1).applyQuaternion(wrist).projectOnPlane(pads).normalize()
    width.lerp(across.subVectors(other, at).normalize(), spread).normalize()
    normal.copy(pads).projectOnPlane(width).normalize()
    across.crossVectors(width, normal)
    mesh.quaternion.setFromRotationMatrix(frame.makeBasis(width, normal, across))
    mesh.scale.x = T.MathUtils.lerp(1, at.distanceTo(other) / .062, spread)
    if (spread === last) return
    last = spread
    for (let i = 0; i < points.count; i++) {
      const u = uv.getX(i), v = uv.getY(i) - .5
      const x = u * .069 - .0035
      const pleat = Math.sin(29 * u + 2 * v) + .35 * Math.cos(18 * v - 9 * u)
      const slack = Math.min(1, Math.abs(x) * 75 + v * v * 5)
      const height = pleat * slack * (.0045 - .0036 * spread)
      points.setXYZ(i, x * (.32 + .68 * spread), height, v * (.021 + .025 * spread))
    }
    points.needsUpdate = true
    geometry.computeVertexNormals()
    geometry.computeBoundingSphere()
  }
  return { mesh, fold }
}

import * as T from 'three'

// How far back the built front is at (x, y), seen from the road: the nearest surface in +z, read from the wall
// meshes themselves, so things hung on the facade follow setbacks, angled lots and rooflines instead of one flat line.
// Returns null where there is no wall.
export function facadeDepth(root: T.Object3D, x0 = -23, x1 = 0, y1 = 20) {
  const step = .1, nx = Math.ceil((x1 - x0) / step), ny = Math.ceil(y1 / step)
  const depth = new Float32Array(nx * ny).fill(Infinity)
  const a = new T.Vector3(), b = new T.Vector3(), c = new T.Vector3()
  const meshes: T.Mesh[] = []
  root.updateMatrixWorld(true)
  root.traverse(o => { if (o instanceof T.Mesh && !(o instanceof T.InstancedMesh)) meshes.push(o) })
  for (const mesh of meshes) {
    const position = mesh.geometry.attributes.position, index = mesh.geometry.index
    const count = index ? index.count : position.count
    for (let i = 0; i < count; i += 3) {
      for (const [k, v] of [a, b, c].entries()) v.fromBufferAttribute(position, index ? index.getX(i + k) : i + k).applyMatrix4(mesh.matrixWorld)
      const left = Math.min(a.x, b.x, c.x), right = Math.max(a.x, b.x, c.x), low = Math.min(a.y, b.y, c.y), high = Math.max(a.y, b.y, c.y)
      const near = Math.min(a.z, b.z, c.z)
      if (right < x0 || left > x1 || low > y1 || high < 0 || near < .3 || near > 4) continue
      const area = (b.x - a.x) * (c.y - a.y) - (c.x - a.x) * (b.y - a.y)
      if (Math.abs(area) < .12) continue // bars, pipes and anything edge on: only wall faces count
      for (let ix = Math.max(0, Math.floor((left - x0) / step)); ix < Math.min(nx, Math.ceil((right - x0) / step)); ix++)
        for (let iy = Math.max(0, Math.floor(low / step)); iy < Math.min(ny, Math.ceil(high / step)); iy++) {
          const x = x0 + (ix + .5) * step, y = (iy + .5) * step
          const u = ((x - a.x) * (c.y - a.y) - (c.x - a.x) * (y - a.y)) / area, v = ((b.x - a.x) * (y - a.y) - (x - a.x) * (b.y - a.y)) / area
          if (u < 0 || v < 0 || u + v > 1) continue
          const z = a.z + u * (b.z - a.z) + v * (c.z - a.z), at = iy * nx + ix
          if (z < depth[at]) depth[at] = z
        }
    }
  }
  // The middle of a small patch, so a single thin bar or a gap between bars does not decide it.
  return (x: number, y: number) => {
    const found: number[] = []
    for (const dx of [-.3, 0, .3]) for (const dy of [-.25, 0, .25]) {
      const ix = Math.floor((x + dx - x0) / step), iy = Math.floor((y + dy) / step)
      if (ix >= 0 && iy >= 0 && ix < nx && iy < ny && depth[iy * nx + ix] < Infinity) found.push(depth[iy * nx + ix])
    }
    return found.length < 6 ? null : found.sort((p, q) => p - q)[found.length >> 1]
  }
}

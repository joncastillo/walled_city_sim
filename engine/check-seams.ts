import * as T from 'three'

const axes = ['x', 'y', 'z'] as const
type Axis = (typeof axes)[number]
const epsilon = 0.0001

// Look just outside each shared patch. Hidden joins inside another wall cannot flicker.
function exposed(a: T.Box3, b: T.Box3, axis: Axis, side: 'min' | 'max', bounds: T.Box3[]) {
  const patch = a.clone().intersect(b)
  const [u, v] = axes.filter((k) => k !== axis)
  if (patch.max[u] - patch.min[u] < epsilon || patch.max[v] - patch.min[v] < epsilon) return false
  const point = new T.Vector3()
  point[axis] = a[side][axis] + (side === 'max' ? epsilon : -epsilon)
  for (const x of [0.5, 0.03, 0.97])
    for (const y of [0.5, 0.03, 0.97]) {
      point[u] = T.MathUtils.lerp(patch.min[u], patch.max[u], x)
      point[v] = T.MathUtils.lerp(patch.min[v], patch.max[v], y)
      if (!bounds.some((box) => box.containsPoint(point))) return true
    }
  return false
}

export function checkSeams(shell: T.Group, paving: T.Mesh) {
  shell.updateMatrixWorld()
  let conflicts = 0
  const bounds = [new T.Box3().setFromObject(paving)]
  shell.traverse((obj) => {
    if (!(obj instanceof T.Mesh) || !(obj.geometry instanceof T.BoxGeometry)) return
    const m = obj.matrixWorld.elements
    if (m[1] || m[2] || m[4] || m[6] || m[8] || m[9]) return
    const { width, height, depth } = obj.geometry.parameters
    if (Math.max(width, height, depth) < 0.5) return
    // The mesh alone: attached children are checked as meshes of their own.
    if (obj instanceof T.InstancedMesh) return void bounds.push(new T.Box3().setFromObject(obj))
    obj.geometry.computeBoundingBox()
    bounds.push(obj.geometry.boundingBox!.clone().applyMatrix4(obj.matrixWorld))
  })
  for (const [i, a] of bounds.entries()) {
    for (const b of bounds.slice(i + 1)) {
      if (!a.intersectsBox(b)) continue
      for (const axis of axes)
        for (const side of ['min', 'max'] as const) {
          if (i === 0 && (axis !== 'y' || side !== 'max')) continue
          if (axis === 'y' && side === 'min' && a.min.y < 0.001) continue
          if (Math.abs(a[side][axis] - b[side][axis]) > epsilon) continue
          if (!exposed(a, b, axis, side, bounds)) continue
          conflicts++
          const at = a.clone().intersect(b).getCenter(new T.Vector3())
          at[axis] = a[side][axis]
          console.warn(
            'Overlapping ' +
              axis +
              ' faces at ' +
              at
                .toArray()
                .map((n) => n.toFixed(3))
                .join(', '),
          )
        }
    }
  }
  return conflicts
}

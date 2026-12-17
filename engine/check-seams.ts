import * as T from 'three'

// Check large axis-aligned building faces before static geometry is merged.
export function checkSeams(shell: T.Group, paving: T.Mesh) {
  const surfaces: T.Box3[] = [new T.Box3().setFromObject(paving)]
  shell.traverse((obj) => {
    if (!(obj instanceof T.Mesh) || !(obj.geometry instanceof T.BoxGeometry)) return
    if (obj.quaternion.w !== 1) return
    const { width, height, depth } = obj.geometry.parameters
    if ([width, height, depth].filter((size) => size >= 0.75).length >= 2)
      surfaces.push(new T.Box3().setFromObject(obj))
  })

  const axes = ['x', 'y', 'z'] as const
  const tolerance = 0.0001
  for (const [i, a] of surfaces.entries()) {
    for (const b of surfaces.slice(i + 1)) {
      for (const axis of axes) {
        // Ignore slab edges and the buried top and bottom caps of walls.
        const tallA = a.max.y - a.min.y >= 0.75
        const tallB = b.max.y - b.min.y >= 0.75
        if (axis === 'y' ? tallA || tallB : !tallA || !tallB) continue
        const samePlane =
          Math.abs(a.min[axis] - b.min[axis]) < tolerance ||
          Math.abs(a.max[axis] - b.max[axis]) < tolerance
        if (!samePlane) continue
        const overlaps = axes.every(
          (k) => k === axis || Math.min(a.max[k], b.max[k]) - Math.max(a.min[k], b.min[k]) > tolerance,
        )
        if (overlaps) console.warn('Overlapping ' + axis + ' faces', JSON.stringify([a, b]))
      }
    }
  }
}

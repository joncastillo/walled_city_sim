import * as T from 'three'

// Counts the places where two boxes share a face in the same plane and both show, which flickers when drawn.
// 'npm run check:seams' runs it in a browser on each scene and fails the build when the count is not zero.
const axes = ['x', 'y', 'z'] as const
type Axis = (typeof axes)[number]
const epsilon = 0.0001

// The checks run before batching. Search clusters of nearby boxes instead of
// comparing every wall with the whole street, including at each sample point.
type Cluster = { cover: T.Box3 } & ({ ids: number[] } | { left: Cluster, right: Cluster })

function boxIndex(bounds: T.Box3[]) {
  function split(ids: number[]): Cluster {
    const cover = new T.Box3()
    for (const id of ids) cover.union(bounds[id])
    if (ids.length <= 12) return { cover, ids }
    const size = cover.getSize(new T.Vector3())
    const axis = size.x >= size.y && size.x >= size.z ? 'x' : size.y >= size.z ? 'y' : 'z'
    const centre = (id: number) => bounds[id].min[axis] + bounds[id].max[axis]
    ids.sort((a, b) => centre(a) - centre(b))
    const half = Math.floor(ids.length / 2)
    return { cover, left: split(ids.slice(0, half)), right: split(ids.slice(half)) }
  }
  const root = split([...bounds.keys()])
  const hits: number[] = []
  function collect(node: Cluster, i: number) {
    if (!node.cover.intersectsBox(bounds[i])) return
    if ('ids' in node) {
      for (const j of node.ids) if (j > i && bounds[i].intersectsBox(bounds[j])) hits.push(j)
    } else {
      collect(node.left, i)
      collect(node.right, i)
    }
  }
  // A wall can hide the sample just beyond a face without touching the face itself.
  function contains(point: T.Vector3, node = root): boolean {
    if (!node.cover.containsPoint(point)) return false
    if ('ids' in node) return node.ids.some(id => bounds[id].containsPoint(point))
    return contains(point, node.left) || contains(point, node.right)
  }
  return {
    contains,
    neighbours(i: number) {
      hits.length = 0
      collect(root, i)
      return hits.sort((a, b) => a - b) // Preserve the order of the original warnings.
    },
  }
}

// Look just outside each shared patch. Hidden joins inside another wall cannot flicker.
function exposed(a: T.Box3, b: T.Box3, axis: Axis, side: 'min' | 'max', covered: (point: T.Vector3) => boolean, scope?: T.Box3) {
  const patch = a.clone().intersect(b)
  if (scope) patch.intersect(scope)
  const [u, v] = axes.filter((k) => k !== axis)
  if (patch.max[u] - patch.min[u] < epsilon || patch.max[v] - patch.min[v] < epsilon) return false
  const point = new T.Vector3()
  point[axis] = a[side][axis] + (side === 'max' ? epsilon : -epsilon)
  for (const x of [0.5, 0.03, 0.97])
    for (const y of [0.5, 0.03, 0.97]) {
      point[u] = T.MathUtils.lerp(patch.min[u], patch.max[u], x)
      point[v] = T.MathUtils.lerp(patch.min[v], patch.max[v], y)
      if (!covered(point)) return true
    }
  return false
}

// A box's width, height and depth, to tell it from its neighbours in a message.
const size = (box: T.Box3) => box.getSize(new T.Vector3()).toArray().map((n) => n.toFixed(2)).join(' x ')

export type SeamBox = { box: T.Box3, name: string }

export function seamBoxes(shell: T.Group): SeamBox[] {
  shell.updateWorldMatrix(true, true)
  const found: SeamBox[] = []
  const label = (obj: T.Object3D | null) => {
    for (; obj; obj = obj.parent) if (obj.name || obj.userData.doc) return obj.name || String(obj.userData.doc)
    return 'unnamed'
  }
  shell.traverse((obj) => {
    if (!(obj instanceof T.Mesh) || !(obj.geometry instanceof T.BoxGeometry)) return
    const m = obj.matrixWorld.elements
    if (m[1] || m[2] || m[4] || m[6] || m[8] || m[9]) return
    const { width, height, depth } = obj.geometry.parameters
    if (Math.max(width, height, depth) < 0.5) return
    // The mesh alone: attached children are checked as meshes of their own.
    if (obj instanceof T.InstancedMesh) {
      found.push({ box: new T.Box3().setFromObject(obj), name: label(obj) })
      return
    }
    obj.geometry.computeBoundingBox()
    const box = obj.geometry.boundingBox!.clone().applyMatrix4(obj.matrixWorld)
    found.push({ box, name: label(obj) })
  })
  return found
}

export function checkSeamBoxes(parts: SeamBox[], paving?: T.Mesh, scope?: T.Box3) {
  let conflicts = 0
  const included = scope ? parts.filter(({ box }) => scope.intersectsBox(box)) : parts
  const entries = paving ? [{ box: new T.Box3().setFromObject(paving), name: 'paving' }, ...included] : included
  const bounds = entries.map(({ box }) => box)
  const index = boxIndex(bounds)
  for (const [i, a] of bounds.entries()) {
    for (const j of index.neighbours(i)) {
      const b = bounds[j]
      for (const axis of axes)
        for (const side of ['min', 'max'] as const) {
          if (paving && i === 0 && (axis !== 'y' || side !== 'max')) continue
          if (axis === 'y' && side === 'min' && a.min.y < 0.001) continue
          if (scope && (a[side][axis] < scope.min[axis] || a[side][axis] > scope.max[axis])) continue
          if (Math.abs(a[side][axis] - b[side][axis]) > epsilon) continue
          if (!exposed(a, b, axis, side, index.contains, scope)) continue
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
                .join(', ') +
              ' (' + entries[i].name + ' ' + size(a) + ' and ' + entries[j].name + ' ' + size(b) + ')',
          )
        }
    }
  }
  return conflicts
}

export function checkSeams(shell: T.Group, paving: T.Mesh) {
  return checkSeamBoxes(seamBoxes(shell), paving)
}

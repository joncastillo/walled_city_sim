import * as T from 'three'
import type { Person } from '../../../components/characters/people'

// Distance along the forearm as a fraction of its length, thickness in metres,
// and light left in the crease. The last turn ends at the shirt's skin boundary.
const folds = [
  [-.055, 0, 1], [-.034, .001, .76], [-.027, .005, .82],
  [-.014, .008, 1], [.014, .0085, .97], [.027, .006, .72],
  [.032, .0055, .58], [.036, .009, .8], [.046, .011, 1],
  [.087, .010, .98], [.102, .011, .96], [.112, .009, .85],
  [.12, .001, .62], [.14, 0, 1],
]

// Split the actual sleeve across each fold. Keep the cast's UVs and blend
// the elbow weights along cut edges so the cloth follows the arm as it bends.
function turnBack(source: T.BufferGeometry) {
  const { position, normal, uv, skinIndex, skinWeight, bare } = source.attributes
  const vertices = Array.from({ length: position.count }, (_, i) => {
    const p = new T.Vector3().fromBufferAttribute(position, i)
    const t = bare.getX(i)
    // Let the upper edge gather unevenly without shifting the exposed wrist.
    const ripple = Math.sin(p.x * 48 + p.z * 37) + .5 * Math.sin(p.z * 89 - p.x * 23)
    return {
      p, t, level: t + .009 * ripple * (1 - T.MathUtils.smoothstep(t, 0, .12)),
      n: new T.Vector3().fromBufferAttribute(normal, i),
      uv: new T.Vector2(uv.getX(i), uv.getY(i)),
      joints: new T.Vector4(skinIndex.getX(i), skinIndex.getY(i), skinIndex.getZ(i), skinIndex.getW(i)),
      weights: new T.Vector4(skinWeight.getX(i), skinWeight.getY(i), skinWeight.getZ(i), skinWeight.getW(i)),
    }
  })
  const cuts = new Map<string, number>()
  function cut(a: number, b: number, level: number) {
    const key = [Math.min(a, b), Math.max(a, b), level].join('/')
    const known = cuts.get(key)
    if (known !== undefined) return known
    const v = vertices[a], w = vertices[b]
    const f = (level - v.level) / (w.level - v.level)
    const blend = new Map<number, number>()
    for (const end of [v, w]) {
      for (let k = 0; k < 4; k++) {
        const joint = end.joints.getComponent(k)
        const weight = end.weights.getComponent(k) * (end === v ? 1 - f : f)
        if (weight) blend.set(joint, (blend.get(joint) ?? 0) + weight)
      }
    }
    const joints = new T.Vector4(0, 0, 0, 0), weights = joints.clone()
    const sorted = [...blend].sort((a, b) => b[1] - a[1]).slice(0, 4)
    sorted.forEach(([joint, weight], k) => {
      joints.setComponent(k, joint)
      weights.setComponent(k, weight)
    })
    weights.divideScalar(weights.manhattanLength())
    const index = vertices.length
    vertices.push({
      p: v.p.clone().lerp(w.p, f), n: v.n.clone().lerp(w.n, f).normalize(),
      t: T.MathUtils.lerp(v.t, w.t, f), level, uv: v.uv.clone().lerp(w.uv, f), joints, weights,
    })
    cuts.set(key, index)
    return index
  }

  const triangles: number[] = []
  function emit(face: number[]) {
    for (let j = 2; j < face.length; j++) triangles.push(face[0], face[j - 1], face[j])
  }
  const index = source.getIndex()!
  for (let i = 0; i < index.count; i += 3) {
    let face = [index.getX(i), index.getX(i + 1), index.getX(i + 2)]
    if (face.every(j => vertices[j].level >= .14) || face.every(j => vertices[j].level <= folds[0][0])) {
      emit(face)
      continue
    }
    for (const [level] of folds) {
      if (face.every(j => vertices[j].level >= level)) continue
      if (face.every(j => vertices[j].level <= level)) break
      const lower: number[] = [], upper: number[] = []
      for (const [k, a] of face.entries()) {
        const b = face[(k + 1) % face.length]
        const da = vertices[a].level - level, db = vertices[b].level - level
        if (da <= 0) lower.push(a)
        if (da >= 0) upper.push(a)
        if (da * db < 0) {
          const edge = cut(a, b, level)
          lower.push(edge)
          upper.push(edge)
        }
      }
      emit(lower)
      face = upper
    }
    emit(face)
  }

  const colors: number[] = []
  for (const v of vertices) {
    let light = 1
    const i = folds.findIndex(([level]) => level >= v.level)
    if (i > 0) {
      const [start, depth, shade] = folds[i - 1], [end, next, lit] = folds[i]
      const f = (v.level - start) / (end - start)
      v.p.addScaledVector(v.n, T.MathUtils.lerp(depth, next, f))
      light = T.MathUtils.lerp(shade, lit, f)
    }
    colors.push(light, light, light)
  }
  const cloth = new T.BufferGeometry()
  cloth.setIndex(triangles)
  cloth.setAttribute('position', new T.Float32BufferAttribute(vertices.flatMap(v => v.p.toArray()), 3))
  cloth.setAttribute('uv', new T.Float32BufferAttribute(vertices.flatMap(v => v.uv.toArray()), 2))
  cloth.setAttribute('bare', new T.Float32BufferAttribute(vertices.map(v => v.t), 1))
  cloth.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
  cloth.setAttribute('skinIndex', new T.Uint16BufferAttribute(vertices.flatMap(v => v.joints.toArray()), 4))
  cloth.setAttribute('skinWeight', new T.Float32BufferAttribute(vertices.flatMap(v => v.weights.toArray()), 4))
  cloth.computeVertexNormals()
  const normals = cloth.getAttribute('normal')
  // UV islands have separate vertices along their borders. Share the fold
  // normals there while keeping the artist's normals elsewhere.
  const shared = new Map<string, T.Vector3>()
  const smooth = vertices.map(({ level, p, n }, i) => {
    if (level <= folds[0][0] || level >= .14) return n
    const key = p.toArray().map(x => Math.round(x * 1e6)).join('/')
    const sum = shared.get(key) ?? new T.Vector3()
    shared.set(key, sum)
    return sum.add(new T.Vector3().fromBufferAttribute(normals, i))
  })
  smooth.forEach((n, i) => {
    n.normalize()
    normals.setXYZ(i, n.x, n.y, n.z)
  })
  return cloth
}

export function fitShopCuffs(body: Person) {
  const shirt = body.model.getObjectByName('barberTop')
  if (!(shirt instanceof T.SkinnedMesh) || !shirt.geometry.hasAttribute('bare')) return
  shirt.geometry = turnBack(shirt.geometry)
  shirt.material.vertexColors = true
  for (const elbow of [body.bones.elbowL, body.bones.elbowR]) {
    for (const part of [...elbow.children]) {
      if (part instanceof T.Mesh && part.geometry instanceof T.CylinderGeometry && part.geometry.parameters.openEnded) {
        elbow.remove(part)
      }
    }
  }
}

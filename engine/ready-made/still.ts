import * as T from 'three'
import { docOf, docParts, type Subject } from '../tag'

// Turns what stands in the finished world into still shapes in world metres. A person or a cloth is held as it was at
// that moment. The code that moves it takes its place where the game has it (docs-project/architecture.md).
export type Still = {
  shape: T.BufferGeometry, material: T.Material, cast: boolean, receive: boolean, order: number, layers: number
  // The names along the triangles: up to which one, and what it is.
  names: (Subject & { end: number })[]
}

const plain = (from: T.BufferAttribute | T.InterleavedBufferAttribute) => {
  const { count, itemSize } = from, out = new Float32Array(count * itemSize)
  // Three.js hands out half numbers as their raw bits here.
  const read = from instanceof T.Float16BufferAttribute ? T.DataUtils.fromHalfFloat : (value: number) => value
  for (let i = 0; i < count; i++) for (let k = 0; k < itemSize; k++) out[i * itemSize + k] = read(from.getComponent(i, k))
  return new T.BufferAttribute(out, itemSize)
}

function shapeOf(mesh: T.Mesh, place: T.Matrix4) {
  const from = mesh.geometry, out = new T.BufferGeometry()
  for (const [name, list] of Object.entries(from.attributes))
    if (!/^(skin|position$|normal$)/.test(name)) out.setAttribute(name, plain(list))
  const { position, normal } = from.attributes, at = new T.Vector3(), tip = new T.Vector3()
  const moves = (mesh as T.SkinnedMesh).isSkinnedMesh || !!mesh.morphTargetInfluences?.length
  const points = new Float32Array(position.count * 3), ways = normal && new Float32Array(position.count * 3)
  const turn = new T.Matrix3().getNormalMatrix(place)
  for (let i = 0; i < position.count; i++) {
    if (moves) mesh.getVertexPosition(i, at)
    else at.fromBufferAttribute(position, i)
    if (ways) {
      tip.fromBufferAttribute(normal, i)
      // Which way a bent surface faces: where a point just above it goes.
      if ((mesh as T.SkinnedMesh).isSkinnedMesh) {
        const up = new T.Vector3().fromBufferAttribute(position, i), over = up.clone().addScaledVector(tip, .001);
        (mesh as T.SkinnedMesh).applyBoneTransform(i, up);
        (mesh as T.SkinnedMesh).applyBoneTransform(i, over)
        tip.copy(over).sub(up)
      }
      tip.applyMatrix3(turn).normalize().toArray(ways, i * 3)
    }
    at.applyMatrix4(place).toArray(points, i * 3)
  }
  out.setAttribute('position', new T.BufferAttribute(points, 3))
  if (ways) out.setAttribute('normal', new T.BufferAttribute(ways, 3))
  const { array, count } = from.index ?? { array: undefined, count: position.count }
  const order = new Uint32Array(count), flipped = place.determinant() < 0
  for (let i = 0; i < count; i++) order[i] = array ? array[i] : i
  // Three.js turns the triangles of a mirrored mesh round by itself, which a merged one is not.
  if (flipped) for (let i = 0; i < count; i += 3) [order[i + 1], order[i + 2]] = [order[i + 2], order[i + 1]]
  return out.setIndex(new T.BufferAttribute(order, 1))
}

function namesOf(mesh: T.Mesh, faces: number): Still['names'] {
  const parts = docParts(mesh)
  if (parts) return parts.map(([end, id, , references]) => ({ end, id, references }))
  let references: string[] | undefined
  for (let one: T.Object3D | null = mesh; one && !references; one = one.parent) references = one.userData.entity?.references
  return [{ end: faces, id: docOf(mesh), references }]
}

// 'other' hears about what is no plain mesh: lamps, and what a file cannot hold.
export function* stillsOf(root: T.Object3D, other: (object: T.Object3D) => void): Generator<Still> {
  root.updateMatrixWorld(true)
  const found: T.Mesh[] = []
  // On a phone the lamps themselves are switched off and a few take their place (engine/mobile-lights.ts).
  root.traverse(one => { if (one instanceof T.Light) other(one) })
  root.traverseVisible(one => {
    if ((one as T.Mesh).isMesh) found.push(one as T.Mesh)
    else if (!(one instanceof T.Light) && one.type !== 'Group' && one.type !== 'Object3D' && one.type !== 'Bone') other(one)
  })
  for (const mesh of found) {
    const { castShadow: cast, receiveShadow: receive, renderOrder: order, layers: { mask: layers } } = mesh
    const how = { cast, receive, order, layers }
    const places = [mesh.matrixWorld]
    if (mesh instanceof T.InstancedMesh) {
      places.length = 0
      for (let i = 0; i < mesh.count; i++) {
        const place = new T.Matrix4()
        mesh.getMatrixAt(i, place)
        places.push(place.premultiply(mesh.matrixWorld))
      }
    }
    for (const [copy, place] of places.entries()) {
      if (Math.abs(place.determinant()) < 1e-12) continue
      const shape = shapeOf(mesh, place), faces = shape.index!.count / 3, names = namesOf(mesh, faces)
      const tint = mesh instanceof T.InstancedMesh && mesh.instanceColor
      const materials = Array.isArray(mesh.material) ? mesh.material : [mesh.material]
      if (tint) {
        const colour = new T.Color().fromArray(tint.array, copy * 3), painted = materials[0].clone() as T.MeshStandardMaterial
        painted.onBeforeCompile = materials[0].onBeforeCompile
        painted.customProgramCacheKey = materials[0].customProgramCacheKey
        painted.color.multiply(colour)
        yield { shape, material: painted, ...how, names }
      } else if (Array.isArray(mesh.material)) {
        for (const { start, count, materialIndex } of mesh.geometry.groups) {
          const part = new T.BufferGeometry()
          part.attributes = shape.attributes
          part.setIndex(new T.BufferAttribute((shape.index!.array as Uint32Array).slice(start, start + count), 1))
          const material = materials[materialIndex ?? 0]
          if (material?.visible) yield { shape: part, material, ...how, names: [{ ...names[0], end: count / 3 }] }
        }
      } else if (materials[0].visible) yield { shape, material: materials[0], ...how, names }
    }
  }
}

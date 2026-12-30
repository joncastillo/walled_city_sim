// The node tests load this file by itself, so the file name is written out in full.
import { docParts } from './tag.ts'
import * as T from 'three'
import { free } from './free-memory.ts'

// Meshes are most of the memory a phone holds. On lower tiers, store normals, colours and texture positions
// in smaller numbers, then drop the page's copy of them once the graphics card has its own. Positions, the
// triangle list and skin weights stay, since taps and collisions read them. This must run before the first
// drawn frame. Set geometry.userData.live on a mesh whose attributes are rewritten while the game runs.
type Attribute = T.BufferAttribute

function drop(this: Attribute) {
  this.array = new (this.array.constructor as Float32ArrayConstructor)(0)
}

function within(values: ArrayLike<number>, low: number, high: number) {
  for (let i = 0; i < values.length; i++) if (!(values[i] >= low && values[i] <= high)) return false
  return true
}

function smaller(name: string, from: Attribute, compact: boolean): Attribute {
  const values = from.array
  if (!(values instanceof Float32Array)) return from
  // Write straight into the final buffers. TypedArray.from can materialize
  // the entire iterator, and Float16BufferAttribute copies array inputs.
  if (name === 'normal' && within(values, -1.001, 1.001)) {
    const out = compact ? new Int8Array(values.length) : new Int16Array(values.length)
    const scale = compact ? 127 : 32767
    for (let i = 0; i < values.length; i++) out[i] = Math.round(T.MathUtils.clamp(values[i], -1, 1) * scale)
    return new T.BufferAttribute(out, from.itemSize, true)
  }
  if ((name === 'color' || (compact && name === 'skinWeight')) && within(values, 0, 1)) {
    const out = new Uint16Array(values.length)
    for (let i = 0; i < values.length; i++) out[i] = Math.round(values[i] * 65535)
    return new T.BufferAttribute(out, from.itemSize, true)
  }
  // Half floats lose too much once a texture repeats many times across one mesh.
  if (name.startsWith('uv') && within(values, -2, 2)) {
    const out = new T.Float16BufferAttribute(values.length, from.itemSize)
    for (let i = 0; i < values.length; i++) out.array[i] = T.DataUtils.toHalfFloat(values[i])
    return out
  }
  return from
}

// 'keep' leaves the page's copy in place, for a game that takes meshes off the graphics card again
// (meshResidency in engine/phone-start.ts) and so has to be able to send them back.
export function releaseGeometry(scene: T.Object3D, compact = false, keep = false) {
  const made = new Map<Attribute, Attribute>()
  scene.traverse(object => {
    const mesh = object as T.Mesh
    if (!mesh.isMesh || mesh.geometry.userData.live) return
    for (const [name, from] of Object.entries(mesh.geometry.attributes)) {
      if (name === 'position' || name === 'skinIndex' || !(from instanceof T.BufferAttribute) || from.onUploadCallback === drop) continue
      let to = made.get(from)
      if (!to) {
        to = smaller(name, from, compact)
        // Skinned ray picking reads weights even after the first draw.
        if (name !== 'skinWeight' && !keep) to.onUpload(drop)
        if (from !== to) made.set(from, to)
      }
      if (to === from) continue
      mesh.geometry.setAttribute(name, to)
      // A merge made this list for this mesh alone.
      if (isBatch(mesh)) free(from.array)
    }
  })
}

// The same for the merged meshes under a root alone, for a place that is finished while others are still built.
// Nothing rewrites a merged mesh during play, unlike a cloth or a person, which may not carry its mark yet.
export function releaseBatches(root: T.Object3D) {
  root.traverse(object => {
    if (isBatch(object)) releaseGeometry(object, true, true)
  })
}
const isBatch = (object: T.Object3D) => object.userData.partsOwner === object.uuid && !object.children.length

// For High, where no number may be made smaller: the page only drops its own copy of what the graphics card has
// been sent, so the picture stays the same. These copies were 1.0 GB of the 3.2 GB in use on 2026-12-25. That
// close to the browser's 4.4 GB limit it cleaned up its memory all the time, and play stood still for up to 0.1 s
// each time. Only merged meshes, as nothing copies or rewrites those during play. Call it once the scene is built
// and before it is first drawn.
export function dropSentBatches(root: T.Object3D) {
  root.traverse(object => {
    const mesh = object as T.Mesh
    if (!mesh.isMesh || !isBatch(mesh) || mesh.geometry.userData.live) return
    for (const [name, attribute] of Object.entries(mesh.geometry.attributes))
      if (/^(normal|uv\d?|color|tangent)$/.test(name) && attribute instanceof T.BufferAttribute) attribute.onUpload(drop)
  })
}

// Only call on a final, unshared world-space batch. A common grid keeps
// adjacent parts aligned. Uniform scale preserves normal directions and
// Three's normalized attributes still work for ray picking.
export function packBatchPositions(mesh: T.Mesh) {
  const g = mesh.geometry, p = g.attributes.position
  if (mesh.userData.partsOwner !== mesh.uuid || mesh.children.length || g.userData.live ||
      mesh instanceof T.SkinnedMesh || mesh instanceof T.InstancedMesh || mesh.morphTargetInfluences ||
      !(p instanceof T.BufferAttribute) || !(p.array instanceof Float32Array) ||
      p.normalized || p.itemSize !== 3 || p.count < 64 || !mesh.matrix.equals(identity)) return
  if (!g.boundingBox) g.computeBoundingBox()
  const center = g.boundingBox!.getCenter(new T.Vector3()).round()
  const grid = 4096, offsets = center.toArray()
  const data = new Int16Array(p.array.length)
  for (let i=0;i<data.length;i++) {
    const value = Math.round((p.array[i]-offsets[i%3])*grid)
    if (!Number.isFinite(value) || Math.abs(value)>32767) return
    data[i] = value
  }
  g.setAttribute('position',new T.BufferAttribute(data,3,true))
  // A merge made this list for this mesh alone.
  free(p.array)
  g.boundingSphere = g.boundingBox = null
  mesh.position.copy(center)
  mesh.scale.setScalar(32767/grid)
  for (const part of docParts(mesh) ?? [])
    part[2] = new T.Vector3().copy(part[2]).sub(center).divide(mesh.scale)
  mesh.updateMatrix()
  mesh.updateMatrixWorld(true)
}
const identity = new T.Matrix4()

// Finished batches often repeat a whole list of texture coordinates or
// triangle indices. Share just the immutable numbers. Each attribute keeps
// its own version, GPU buffer and disposal lifetime.
export async function shareBatchArrays(root: T.Object3D) {
  const shapes = new Set<T.BufferGeometry>()
  root.traverse(mesh => {
    if (mesh instanceof T.Mesh && isBatch(mesh) && !mesh.matrixWorldAutoUpdate && !mesh.geometry.userData.live)
      shapes.add(mesh.geometry)
  })
  const known = new Map<number, Uint32Array>()
  let start = performance.now()
  for (const geometry of shapes) {
    for (const attribute of [geometry.index, ...Object.values(geometry.attributes)]) {
      if (!(attribute instanceof T.BufferAttribute) || attribute === geometry.attributes.position ||
          attribute.usage !== T.StaticDrawUsage) continue
      const array = attribute.array
      if (array.byteLength < 4096 || array.byteOffset % 4 || array.byteLength % 4) continue
      const words = new Uint32Array(array.buffer, array.byteOffset, array.byteLength / 4)
      // Sample for a candidate, then check every bit, including signed zeros.
      let key = words.length
      for (let i = 0; i < 32; i++) key = Math.imul(key ^ words[Math.floor(i * words.length / 32)], 16777619)
      const other = known.get(key)
      if (other?.length === words.length) {
        let i = 0
        while (i < words.length && words[i] === other[i]) i++
        if (i === words.length) {
          const Kind = array.constructor as Float32ArrayConstructor
          attribute.array = new Kind(other.buffer, other.byteOffset, array.length)
          continue
        }
      }
      known.set(key, words)
    }
    if (performance.now() - start >= 10) {
      await new Promise(resolve => setTimeout(resolve, 0))
      start = performance.now()
    }
  }
}

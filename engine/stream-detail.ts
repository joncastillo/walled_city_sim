import * as T from 'three'

// Geometry packets contain vertex count, index count, then Float32 position,
// normal and UV arrays followed by Uint16 indices. Materials stay in the scene.
export function packDetail(g: T.BufferGeometry) {
  const { position, normal, uv } = g.attributes
  const index = g.index
  if (!(index?.array instanceof Uint16Array) || ![position,normal,uv].every(a =>
      a.array instanceof Float32Array && a.count === position.count)) throw Error('Unsupported detail geometry')
  const packet = new Uint8Array(8 + position.count * 32 + index.count * 2)
  new Uint32Array(packet.buffer, 0, 2).set([position.count,index.count])
  let offset = 8
  for (const {array} of [position,normal,uv,index]) {
    packet.set(new Uint8Array(array.buffer,array.byteOffset,array.byteLength),offset)
    offset += array.byteLength
  }
  return packet
}

export function unpackDetail(buffer: ArrayBuffer) {
  const [n, count] = new Uint32Array(buffer,0,2)
  if (!n || !count || 8 + 32*n + count*2 !== buffer.byteLength) throw Error('Incomplete street geometry')
  return new T.BufferGeometry()
    .setAttribute('position',new T.BufferAttribute(new Float32Array(buffer,8,3*n),3))
    .setAttribute('normal',new T.BufferAttribute(new Float32Array(buffer,8+12*n,3*n),3))
    .setAttribute('uv',new T.BufferAttribute(new Float32Array(buffer,8+24*n,2*n),2))
    .setIndex(new T.BufferAttribute(new Uint16Array(buffer,8+32*n,count),1))
}

// Retain a complete distant mesh while fetching the detailed version.
// Use separate thresholds for prefetch, display and eviction to avoid churn.
export function streamDetail(mesh: T.InstancedMesh, load: () => Promise<T.BufferGeometry>, reach: number) {
  const far = mesh.geometry, at = new T.Vector3()
  let near: T.BufferGeometry | undefined, loading = false, retry = 0
  function swap(geometry: T.BufferGeometry) {
    if (mesh.geometry === geometry) return
    mesh.geometry = geometry
    mesh.computeBoundingBox()
    mesh.computeBoundingSphere()
  }
  return (eye: T.Vector3) => {
    const d = at.setFromMatrixPosition(mesh.matrixWorld).distanceTo(eye)
    if (near) {
      swap(d < reach + (mesh.geometry === near ? 1 : 0) ? near : far)
      if (d > reach + 12) {
        near.dispose()
        near = undefined
      }
    } else if (!loading && d < reach + 5 && performance.now() >= retry) {
      loading = true
      load().then(g => { near = g }, () => { retry = performance.now() + 15000 })
        .finally(() => { loading = false })
    }
  }
}

import { Float16BufferAttribute, Float32BufferAttribute, InterleavedBufferAttribute } from 'three'
import type { BufferAttribute, BufferGeometry } from 'three'

type Attribute = BufferAttribute | InterleavedBufferAttribute

// WebGL accepts 3-byte normalized RGB and other narrow attribute layouts.
// WebGPU requires aligned vertex strides. The decoded values stay the same.
export function webgpuVertices() {
  const prepared = new WeakSet<BufferGeometry>()
  const expanded = new WeakMap<Attribute, Float32BufferAttribute>()

  function align(attribute: Attribute) {
    const interleaved = attribute instanceof InterleavedBufferAttribute
    const bytes = attribute.array.BYTES_PER_ELEMENT
    const stride = interleaved ? attribute.data.stride : attribute.itemSize
    const offset = interleaved ? attribute.offset : 0
    const needsAlignment = attribute.normalized && bytes < 4 &&
      [stride, offset, attribute.itemSize].some(size => size * bytes % 4 !== 0)
    if (!(attribute instanceof Float16BufferAttribute) && !needsAlignment) return attribute

    let copy = expanded.get(attribute)
    if (copy) return copy
    copy = new Float32BufferAttribute(attribute.count * attribute.itemSize, attribute.itemSize)
    const values = copy.array
    if (attribute instanceof Float16BufferAttribute) {
      for (let i = 0; i < attribute.count; i++) {
        for (let c = 0; c < attribute.itemSize; c++) values[i * attribute.itemSize + c] = halfComponent(attribute, i, c)
      }
    } else if (!interleaved) {
      // Packed normals and colours are contiguous. Decode directly into the upload buffer.
      const source = attribute.array
      if (source instanceof Uint16Array || source instanceof Uint8Array || source instanceof Uint8ClampedArray) {
        const max = bytes === 1 ? 255 : 65535
        for (let i = 0; i < values.length; i++) values[i] = source[i] / max
      } else {
        const max = bytes === 1 ? 127 : 32767
        for (let i = 0; i < values.length; i++) values[i] = Math.max(-1, source[i] / max)
      }
    } else {
      for (let i = 0; i < attribute.count; i++) {
        for (let c = 0; c < attribute.itemSize; c++) values[i * attribute.itemSize + c] = attribute.getComponent(i, c)
      }
    }
    copy.name = attribute.name
    copy.setUsage(interleaved ? attribute.data.usage : attribute.usage)
    expanded.set(attribute, copy)
    return copy
  }

  return (geometry: BufferGeometry) => {
    if (prepared.has(geometry)) return
    for (const [name, attribute] of Object.entries(geometry.attributes)) {
      const aligned = align(attribute)
      if (aligned !== attribute) geometry.setAttribute(name, aligned)
    }
    for (const attributes of Object.values(geometry.morphAttributes)) {
      if (attributes) for (let i = 0; i < attributes.length; i++) attributes[i] = align(attributes[i])
    }
    prepared.add(geometry)
  }
}

function halfComponent(attribute: Float16BufferAttribute, i: number, component: number) {
  switch (component) {
    case 0: return attribute.getX(i)
    case 1: return attribute.getY(i)
    case 2: return attribute.getZ(i)
    default: return attribute.getW(i)
  }
}

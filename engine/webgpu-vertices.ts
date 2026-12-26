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
    const values = new Float32Array(attribute.count * attribute.itemSize)
    for (let i = 0; i < attribute.count; i++) {
      for (let component = 0; component < attribute.itemSize; component++) {
        values[i * attribute.itemSize + component] = attribute instanceof Float16BufferAttribute
          ? halfComponent(attribute, i, component)
          : attribute.getComponent(i, component)
      }
    }
    copy = new Float32BufferAttribute(values, attribute.itemSize)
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

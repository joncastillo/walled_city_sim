import type { Shape } from './merge.ts'

// Writes one chunk as a binary glTF file: one mesh, with a part for each look. Pictures stay outside the file and are
// named by address, so that chunks share them.
export type Part = { shape: Shape, material: number }
export type Extras = { materials: object[], textures?: object[], images?: object[], samplers?: object[], extensionsUsed?: string[] }

const FLOAT = 5126, UNSIGNED_INT = 5125, POINTS = 34962, CORNERS = 34963
const pad = (length: number) => (4 - length % 4) % 4

export function writeGlb(parts: Part[], extras: Extras): Uint8Array {
  const views: object[] = [], accessors: object[] = [], blocks: Uint8Array[] = []
  let length = 0
  function add(values: Float32Array | Uint32Array, type: string, target: number, range?: { min: number[], max: number[] }) {
    const size = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4 }[type]!
    views.push({ buffer: 0, byteOffset: length, byteLength: values.byteLength, target })
    accessors.push({ bufferView: views.length - 1, componentType: values instanceof Uint32Array ? UNSIGNED_INT : FLOAT,
      count: values.length / size, type, ...range })
    blocks.push(new Uint8Array(values.buffer, values.byteOffset, values.byteLength))
    length += values.byteLength
    return accessors.length - 1
  }
  const primitives = parts.map(({ shape, material }) => ({
    attributes: {
      POSITION: add(shape.position, 'VEC3', POINTS, { min: shape.min, max: shape.max }),
      NORMAL: add(shape.normal, 'VEC3', POINTS),
      ...(shape.uv ? { TEXCOORD_0: add(shape.uv, 'VEC2', POINTS) } : {}),
      ...(shape.lightUv ? { TEXCOORD_1: add(shape.lightUv, 'VEC2', POINTS) } : {}),
      ...(shape.color ? { COLOR_0: add(shape.color, 'VEC4', POINTS) } : {}),
    },
    indices: add(shape.index, 'SCALAR', CORNERS),
    material,
  }))
  const json = JSON.stringify({
    asset: { version: '2.0', generator: 'walled_city_sim chunks' },
    scene: 0, scenes: [{ nodes: [0] }], nodes: [{ mesh: 0 }], meshes: [{ primitives }],
    buffers: [{ byteLength: length }], bufferViews: views, accessors, ...extras,
  })
  const text = new TextEncoder().encode(json + ' '.repeat(pad(new TextEncoder().encode(json).length)))
  const file = new Uint8Array(12 + 8 + text.length + 8 + length), view = new DataView(file.buffer)
  // 'glTF', version 2, whole length; then the JSON block and the binary block, each with its length and name.
  view.setUint32(0, 0x46546c67, true)
  view.setUint32(4, 2, true)
  view.setUint32(8, file.length, true)
  view.setUint32(12, text.length, true)
  view.setUint32(16, 0x4e4f534a, true)
  file.set(text, 20)
  let at = 20 + text.length
  view.setUint32(at, length, true)
  view.setUint32(at + 4, 0x004e4942, true)
  at += 8
  for (const block of blocks) {
    file.set(block, at)
    at += block.length
  }
  return file
}

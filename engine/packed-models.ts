import { GLTFLoader as PlainLoader } from 'three/examples/jsm/loaders/GLTFLoader.js'

// The Three.js model loader, for files that the build packed (tools/pack-models.ts). The build puts it in the
// place of the plain loader, so code imports GLTFLoader from three/addons as usual.
export const isPacked = (data: unknown): data is ArrayBuffer => {
  if (!(data instanceof ArrayBuffer) || data.byteLength < 2) return false
  const [first, second] = new Uint8Array(data, 0, 2)
  return first === 0x1f && second === 0x8b
}

export const unpack = (data: ArrayBuffer) =>
  new Response(new Blob([data]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer()

// For code that reads a model file itself.
export const plainModel = async (data: ArrayBuffer) => isPacked(data) ? unpack(data) : data

export class GLTFLoader extends PlainLoader {
  override parse(...[data, path, onLoad, onError]: Parameters<PlainLoader['parse']>) {
    if (!isPacked(data)) return super.parse(data, path, onLoad, onError)
    const read = (plain: ArrayBuffer) => super.parse(plain, path, onLoad, onError)
    unpack(data).then(read).catch(error => onError?.(error))
  }
}
export * from 'three/examples/jsm/loaders/GLTFLoader.js'

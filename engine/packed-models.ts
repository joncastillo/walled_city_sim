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

// A model file is a short description and then one long body of numbers. The Three.js loader copies the body out of the
// file, so a phone held it twice. This unpacks the body straight into a buffer of its own and hands that over instead.
export async function unpackModel(data: ArrayBuffer) {
  const reader = new Blob([data]).stream().pipeThrough(new DecompressionStream('gzip')).getReader()
  let start = new Uint8Array(0), head: Uint8Array<ArrayBuffer> | undefined, body: Uint8Array<ArrayBuffer> | undefined, filled = 0
  const fill = (part: Uint8Array) => {
    // Anything after the body is left out: Three.js reads nothing there.
    if (filled < body!.length) body!.set(part.subarray(0, body!.length - filled), filled)
    filled += part.length
  }
  for (;;) {
    const { done, value } = await reader.read()
    if (done) break
    if (head) { fill(value); continue }
    const joined = new Uint8Array(start.length + value.length)
    joined.set(start)
    joined.set(value, start.length)
    start = joined
    // 12 bytes for the file, 8 for the description, the description, and 8 for the body.
    const view = new DataView(start.buffer), bodyAt = start.length < 20 ? Infinity : 28 + view.getUint32(12, true)
    if (start.length < bodyAt) continue
    head = start.slice(0, bodyAt)
    body = new Uint8Array(view.getUint32(bodyAt - 8, true))
    fill(start.subarray(bodyAt))
  }
  // One without a body.
  if (!head || !body) return start.buffer as ArrayBuffer
  if (filled < body.length) throw Error('The model file is not complete')
  new DataView(head.buffer).setUint32(8, head.length + body.length, true)
  const file = head.buffer, bodyAt = head.length, whole = body.buffer
  return Object.assign(file, { slice: (from: number, to?: number) =>
    from === bodyAt ? whole : ArrayBuffer.prototype.slice.call(file, from, to) })
}

// For code that reads a model file itself.
export const plainModel = async (data: ArrayBuffer) => isPacked(data) ? unpack(data) : data

// Milliseconds before each new try of a download. A phone can be offline for a moment, and most callers keep what they
// were first given, so a failure they are told of stays until the page is loaded again.
const waits = [1000, 3000, 6000]
// The browser may keep the answer "not found" for a year, like the files themselves (public/_headers): one visit while a
// release is being uploaded is enough. So each new try asks under a new address.
const afresh = (url: string) => /^(data|blob):/.test(url) ? url : url + (url.includes('?') ? '&' : '?') + 'again=' + Date.now().toString(36)

export class GLTFLoader extends PlainLoader {
  override load(...[url, onLoad, onProgress, onError]: Parameters<PlainLoader['load']>) {
    let arrived = false, tries = 0
    const attempt = () => super.load(tries ? afresh(url) : url, model => { arrived = true; onLoad(model) }, onProgress, error => {
      // An error after its arrival comes from the caller.
      if (arrived || tries >= waits.length) return onError?.(error)
      setTimeout(attempt, waits[tries++])
    })
    attempt()
  }

  override parse(...[data, path, onLoad, onError]: Parameters<PlainLoader['parse']>) {
    if (!isPacked(data)) return super.parse(data, path, onLoad, onError)
    const read = (plain: ArrayBuffer) => super.parse(plain, path, onLoad, onError)
    unpackModel(data).then(read).catch(error => onError?.(error))
  }
}
export * from 'three/examples/jsm/loaders/GLTFLoader.js'

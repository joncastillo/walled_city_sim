import { gunzipSync } from 'three/addons/libs/fflate.module.js'
import { isPacked } from '../packed-models'
import { readPiece, type ReadPiece } from './read-piece'
import type { Unzipped, Zipped } from './unzip-worker'

// Not with the browser's own unpacking: Safari hands that out in blocks of 16 KB and is slow to take them back. After 400
// pieces they came to 400 MB, on 2026-12-26. This writes into one list of the right size.
// It took a twentieth of all script time on a walk, in bursts between two frames, so a worker does it.
let worker: Worker | null | undefined, count = 0
const waiting = new Map<number, { done: (data: ArrayBuffer | ReadPiece) => void, failed: (error: Error) => void }>()

function start() {
  try { worker = new Worker(new URL('./unzip-worker.ts', import.meta.url), { type: 'module' }) } catch { worker = null }
  if (!worker) return
  worker.onmessage = ({ data: { number, data } }: MessageEvent<Unzipped>) => {
    const one = waiting.get(number)
    waiting.delete(number)
    if (data) one?.done(data)
    else one?.failed(Error('A piece of the street is damaged'))
  }
  // What it had is lost, so those pieces are asked for again (engine/areas.ts). Later ones are unzipped here.
  worker.onerror = () => {
    worker = null
    for (const one of waiting.values()) one.failed(Error('The unzipping stopped'))
    waiting.clear()
  }
}

// The caller gives the data away. Plain block files only need decompression.
async function request(data: ArrayBuffer, piece: boolean): Promise<ArrayBuffer | ReadPiece> {
  const compressed = isPacked(data)
  if (!piece && !compressed) return data
  if (worker === undefined) start()
  if (!worker) return compressed ? gunzipSync(new Uint8Array(data)).buffer as ArrayBuffer : data
  const number = count++, order: Zipped = { number, data, compressed, piece }
  return new Promise((done, failed) => {
    waiting.set(number, { done, failed })
    try { worker!.postMessage(order, [data]) } catch (error) {
      waiting.delete(number)
      failed(error)
    }
  })
}

export async function unzipped(data: ArrayBuffer) {
  const result = await request(data, false)
  if (!(result instanceof ArrayBuffer)) throw Error('Expected plain block data')
  return result
}

const background = new URLSearchParams(globalThis.location?.search).get('pieceWorker') !== 'off'
export async function readGeometry(data: ArrayBuffer) {
  const result = await request(data, background)
  return result instanceof ArrayBuffer ? readPiece(result) : result
}

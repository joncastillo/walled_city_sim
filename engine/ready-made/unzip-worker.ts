import { gunzipSync } from 'three/addons/libs/fflate.module.js'

import { readPiece, pieceBuffers, type ReadPiece } from './read-piece'

// Unzips a finished part of the world away from the page's own thread (unzip.ts), so that no frame waits for it.
export type Zipped = { number: number, data: ArrayBuffer, compressed: boolean, piece: boolean }
export type Unzipped = { number: number, data: ArrayBuffer | ReadPiece | null }
const post = (answer: Unzipped, move: Transferable[]) =>
  (self as unknown as { postMessage(what: unknown, move: Transferable[]): void }).postMessage(answer, move)

addEventListener('message', ({ data: { number, data, compressed, piece } }: MessageEvent<Zipped>) => {
  try {
    const buffer = compressed ? gunzipSync(new Uint8Array(data)).buffer as ArrayBuffer : data
    if (piece) {
      const result = readPiece(buffer)
      post({ number, data: result }, pieceBuffers(result))
    } else post({ number, data: buffer }, [buffer])
  } catch { post({ number, data: null }, []) }
})

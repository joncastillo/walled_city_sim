import { gunzipSync } from 'three/addons/libs/fflate.module.js'

// Unzips a finished part of the world away from the page's own thread (unzip.ts), so that no frame waits for it.
export type Zipped = { number: number, data: ArrayBuffer }
export type Unzipped = { number: number, data: ArrayBuffer | null }
const post = (answer: Unzipped, move: Transferable[]) =>
  (self as unknown as { postMessage(what: unknown, move: Transferable[]): void }).postMessage(answer, move)

addEventListener('message', ({ data: { number, data } }: MessageEvent<Zipped>) => {
  try {
    const { buffer } = gunzipSync(new Uint8Array(data))
    post({ number, data: buffer as ArrayBuffer }, [buffer as ArrayBuffer])
  } catch { post({ number, data: null }, []) }
})

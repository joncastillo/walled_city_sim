// Four wall and floor pictures of 1/F are painted in code, texel by texel. On 2026-12-24 that took 30 s of the
// loading screen. The game starts them in workers while it downloads and builds everything else; the building
// takes maps that fill when a picture arrives. Tools that start no workers get every picture at once, as before.
import * as T from 'three'
import { names, pictures, type PictureName } from './list'
import { paintWall, type Painted } from './paint'

type Maps = { map: T.DataTexture, roughnessMap: T.DataTexture, normalMap: T.DataTexture }
const waiting = new Map<PictureName, Promise<Painted>>(), filled: Promise<void>[] = []

function maps(): Maps {
  const [map, roughnessMap, normalMap] = [0, 1, 2].map(() => {
    const one = new T.DataTexture(null, 1, 1)
    one.wrapS = one.wrapT = T.RepeatWrapping
    one.magFilter = T.LinearFilter
    one.minFilter = T.LinearMipmapLinearFilter
    one.generateMipmaps = true
    one.anisotropy = 8
    return one
  })
  map.colorSpace = T.SRGBColorSpace
  return { map, roughnessMap, normalMap }
}
function fill({ map, roughnessMap, normalMap }: Maps, { width, height, color, shape, normals }: Painted) {
  for (const [one, data] of [[map, color], [roughnessMap, shape], [normalMap, normals]] as const) {
    one.image = { data, width, height }
    one.needsUpdate = true
  }
}

// Start painting. Call once, before the downloads. 'told' hears how many pictures are finished. One core is left to the page and one to the browser.
export function paintWallsAhead(told?: (done: number, of: number) => void) {
  if (typeof Worker === 'undefined' || waiting.size) return
  const queue = [...names], count = Math.max(1, Math.min(names.length, (navigator.hardwareConcurrency || 4) - 2))
  const done = new Map<PictureName, (painted: Painted) => void>()
  let finished = 0
  told?.(0, names.length)
  for (const name of names) waiting.set(name, new Promise(resolve => done.set(name, painted => {
    told?.(++finished, names.length)
    resolve(painted)
  })))
  for (let i = 0; i < count; i++) {
    const worker = new Worker(new URL('./worker.ts', import.meta.url), { type: 'module' })
    let busy: PictureName | undefined
    const next = () => {
      busy = queue.shift()
      if (busy) worker.postMessage(busy)
      else worker.terminate()
    }
    worker.onmessage = ({ data }: MessageEvent<{ name: PictureName, painted: Painted }>) => {
      done.get(data.name)!(data.painted)
      next()
    }
    // A worker that cannot start or fails leaves its picture to the page.
    worker.onerror = event => {
      event.preventDefault()
      worker.terminate()
      for (const name of [busy, ...queue.splice(0)]) if (name) done.get(name)!(paintWall(pictures[name]))
    }
    next()
  }
}

export function wallMaps(name: PictureName) {
  const own = maps(), coming = waiting.get(name)
  if (coming) filled.push(coming.then(painted => fill(own, painted)))
  else fill(own, paintWall(pictures[name]))
  return own
}

// Resolves once every map handed out has its picture. Wait for it before the first frame.
export async function wallsPainted() { await Promise.all(filled) }

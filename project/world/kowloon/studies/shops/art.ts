import { textureURL } from '../../../../../engine/quality'
import * as T from 'three'

// Finished shop graphics: Krea img2img redraws of crops from the reference photos.
// See art/README.md for the source photo of each. Call loadArt() before building a shop.
const sources = import.meta.glob<string>('./art/*.webp', { eager: true, query: '?url', import: 'default' })
const maps = new Map<string, T.Texture>()
const finishes = new Map<string, T.MeshStandardMaterial>()

export async function loadArt() {
  const loader = new T.TextureLoader()
  await Promise.all(Object.entries(sources).map(async ([path, url]) => {
    const map = await loader.loadAsync(textureURL(path.slice('./art/'.length), url))
    map.colorSpace = T.SRGBColorSpace
    map.anisotropy = 8
    map.wrapS = T.RepeatWrapping
    maps.set(path.replace(/^.*\/|\.webp$/g, ''), map)
  }))
}

export function artMaterial(name: string, repeat = 1, tint = '#ffffff') {
  const key = name + repeat + tint
  if (!finishes.has(key)) {
    const source = maps.get(name)
    if (!source) throw Error('Missing shop art: ' + name)
    const map = source.clone()
    map.repeat.x = repeat
    // On a tin, put the middle of the label at the front.
    if (repeat > 1) map.offset.x = .5
    map.needsUpdate = true
    finishes.set(key, new T.MeshStandardMaterial({ map, color: tint, roughness: .55 }))
  }
  return finishes.get(key)!
}

export const art = (name: string, width: number, height: number, tint?: string) =>
  new T.Mesh(new T.PlaneGeometry(width, height), artMaterial(name, 1, tint))

// The loaded picture itself, for surfaces that lift part of it into their own canvas.
export function artImage(name: string) {
  const map = maps.get(name)
  if (!map) throw Error('Missing shop art: ' + name)
  return map.image as CanvasImageSource
}

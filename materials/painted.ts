import * as T from 'three'
import { grime } from '../engine/objects'

// Full size pictures would exhaust a phone's texture memory.
const phone = matchMedia('(pointer:coarse)').matches
function shrink(image: HTMLImageElement) {
  const small = document.createElement('canvas')
  small.width = small.height = 512
  small.getContext('2d')!.drawImage(image, 0, 0, 512, 512)
  return small
}

const files = import.meta.glob<string>('./painted/*.webp', { eager: true, query: '?url', import: 'default' })
type Surface = 'gate' | 'teal' | 'iron' | 'roof' | 'plaster' | 'stairplaster' | 'oldhall' | 'hollowblock' | 'papersack' | 'flourfloor' | 'litter' | 'sacking' | 'filmwrap' | 'carton' | 'grimycream' | 'lanefloor' | 'porkflesh' | 'pigskin' | 'redtile' | 'barecement' | 'patchwork'
const loading: Promise<void>[] = []
const maps = new Map<string, T.Texture>()
const pictures = new Map<string, Promise<HTMLImageElement | HTMLCanvasElement>>()

function picture(file: string) {
  const path = './painted/painted-' + file + '.webp'
  if (!pictures.has(path)) pictures.set(path, new T.ImageLoader().loadAsync(files[path]).then(image => phone ? shrink(image) : image))
  return pictures.get(path)!
}

function ready(map: T.Texture, file: string, color: boolean) {
  map.wrapS = map.wrapT = T.RepeatWrapping
  map.anisotropy = 4
  if (color) map.colorSpace = T.SRGBColorSpace
  loading.push(picture(file).then(image => {
    map.image = image
    map.needsUpdate = true
  }))
  return map
}

export function paintedMap(name: Surface | 'grime', kind: 'color' | 'normal') {
  const file = name + '-' + kind
  if (!maps.has(file)) maps.set(file, ready(new T.Texture(), file, kind === 'color'))
  return maps.get(file)!
}

// Draw on a canvas once a painted picture arrives.
export function onceLoaded(name: Surface, draw: (image: HTMLImageElement | HTMLCanvasElement) => void) {
  loading.push(picture(name + '-color').then(draw))
}

const cache = new Map<string, T.MeshStandardMaterial>()
// Tiling surface with a tile width in metres. Boxes and rods map it at true scale.
export function painted(name: Surface, tint = '#ffffff', tile = 1.1) {
  const key = name + tint + tile
  if (!cache.has(key)) {
    const made = new T.MeshStandardMaterial({ map: paintedMap(name, 'color'), normalMap: paintedMap(name, 'normal'),
      color: tint, roughness: .8, envMapIntensity: .35 })
    made.userData.grain = tile
    cache.set(key, made)
  }
  return cache.get(key)!
}

// Let other pictures join the wait before the first frame.
export const hold = (arriving: Promise<void>) => { loading.push(arriving) }

ready(grime, 'grime-color', true)
export async function loadPainted() {
  await Promise.all(loading)
}

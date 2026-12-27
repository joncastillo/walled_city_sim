import { sceneImage } from '../../engine/scene-image'
import * as T from 'three'
import { pictureInView, picturesInView } from '../../engine/view-pictures'
import { fallbackMap } from '../../engine/phone-textures'
import { grime } from '../../engine/objects'

import { lightGraphics, textureURL } from '../../engine/quality'

const files = import.meta.glob<string>('./painted/*.webp', { eager: true, query: '?url', import: 'default' })
type Surface = 'gate' | 'teal' | 'iron' | 'roof' | 'plaster' | 'stairplaster' | 'oldhall' | 'hollowblock' | 'papersack' | 'flourfloor' | 'litter' | 'sacking' | 'filmwrap' | 'carton' | 'grimycream' | 'lanefloor' | 'porkflesh' | 'pigskin' | 'redtile' | 'barecement' | 'patchwork' | 'comic1' | 'comic2' | 'comic3' | 'eggshell' | ShopSurface | ArtSurface
// Printed faces and skins from single painted pictures, colour maps only.
type ArtSurface = 'appleskin' | 'stairbills' | 'doorluck' | 'stairsigns' | 'landtablet' | 'bagwinglok' | 'biscuitlid' | 'cardgamngau' | 'cardhaamai' | 'cardhagon' | 'cardsmokes' | 'cigsign' | 'milklabel' | 'crackers' | 'fruitcrate' | 'galvtin' | 'gingerskin' | 'kamkee' | 'kamkeeboard' | 'longjing' | 'onionskin' | 'peanutbag' | 'pearskin' | 'chipbag' | 'ricecard' | 'soapwrap' | 'stripecloth' | 'circuit'
// Small shop fittings and goods, colour maps only.
type ShopSurface = 'rosewood' | 'oldbrass' | 'ledgercloth' | 'pageedges' | 'tinart' | 'tinplate' | 'mugenamel' | 'sweetwrap' | 'manila' | 'greyboard' | 'zinc' | 'hessian' | 'redpaper' | 'orangepeel' | 'polythene' | 'castiron' | 'granite' | 'newsprint' | 'oilstain' | 'pinkplaster' | 'magcovers' | 'mouldplastic' | 'flourprint' | 'wornbrass' | 'zahuosign' | 'chippedenamel' | 'marblelam' | 'soapbox' | 'signpaint' | 'estateconcrete' | 'wornenamel' | 'fruitcrate' | 'galvtin' | 'stripecloth' | 'chipbag' | 'peanutbag' | 'crackers' | 'circuit' | 'ricecard' | 'kamkee' | 'onionskin' | 'cardgamngau' | 'cardhaamai' | 'cardhagon' | 'cardsmokes' | 'soapwrap' | 'woolknit'
const loading: Promise<void>[] = []
const maps = new Map<string, T.Texture>()
const pictures = new Map<string, Promise<HTMLImageElement | HTMLCanvasElement>>()

function picture(file: string) {
  const path = './painted/painted-' + file + '.webp'
  if (!pictures.has(path)) pictures.set(path, sceneImage(textureURL('painted-'+file+'.webp',files[path])))
  return pictures.get(path)!
}

// A surface that is only worn, never drawn from, waits until the player sees it.
function worn(file: string, color: boolean) {
  if (!picturesInView()) return ready(new T.Texture(), file, color)
  const name = 'painted-' + file + '.webp', map = pictureInView(name, textureURL(name, files['./painted/' + name]))
  map.wrapS = map.wrapT = T.RepeatWrapping
  map.anisotropy = 4
  if (color) map.colorSpace = T.SRGBColorSpace
  return map
}

function ready(map: T.Texture, file: string, color: boolean) {
  map.wrapS = map.wrapT = T.RepeatWrapping
  map.anisotropy = 4
  if (color) map.colorSpace = T.SRGBColorSpace
  hold(picture(file).then(image => {
    map.image = image
    map.needsUpdate = true
  }))
  return map
}

export function paintedMap(name: Surface | 'grime', kind: 'color' | 'normal' | 'rough') {
  if (lightGraphics && !picturesInView() && kind !== 'color') return fallbackMap(kind)
  const file = name + '-' + kind
  if (!maps.has(file)) maps.set(file, worn(file, kind === 'color'))
  return maps.get(file)!
}

// A picture that need not tile: it is mirrored at every edge, so no join shows.
export function mirroredMap(name: string) {
  const file = name + '-color'
  if (!maps.has('mirrored ' + file)) {
    const map = worn(file, true)
    map.wrapS = map.wrapT = T.MirroredRepeatWrapping
    maps.set('mirrored ' + file, map)
  }
  return maps.get('mirrored ' + file)!
}

// A colour picture laid over an existing finish by materials/art-wash.ts.
export function artMap(name: string) {
  if (!maps.has(name)) maps.set(name, worn(name + '-color', true))
  return maps.get(name)!
}

// Draw on a canvas once a painted picture arrives.
export function onceLoaded(name: Surface, draw: (image: HTMLImageElement | HTMLCanvasElement) => void) {
  hold(picture(name + '-color').then(draw))
}

// The same finish with a painted picture in place of its map.
export function repaint(mesh: T.Object3D, name: Surface) {
  const part = mesh as T.Mesh, made = (part.material as T.MeshStandardMaterial).clone()
  if (made.emissiveMap) made.emissiveMap = paintedMap(name, 'color')
  made.map = paintedMap(name, 'color')
  made.color.set('#ffffff')
  part.material = made
}

const cache = new Map<string, T.MeshStandardMaterial>()
// Tiling surface with a tile width in metres. Boxes and rods map it at true scale.
export function painted(name: Surface, tint = '#ffffff', tile = 1.1) {
  const key = name + tint + tile
  if (!cache.has(key)) {
    const made = new T.MeshStandardMaterial({ map: paintedMap(name, 'color'), normalMap: paintedMap(name, 'normal'), roughnessMap: paintedMap(name, 'rough'),
      color: tint, roughness: 1, envMapIntensity: .35 })
    made.userData.grain = tile
    cache.set(key, made)
  }
  return cache.get(key)!
}

// Lay a painted surface over a lettered canvas once its picture arrives: grain, dirt and fine cracks.
export function weathered(map: T.Texture, name: 'signpaint', strength = 1) {
  onceLoaded(name, picture => {
    const canvas = map.image as HTMLCanvasElement, c = canvas.getContext('2d')!
    // A tall board takes the middle of the picture, so its grain is not squashed.
    const share = Math.min(1, Math.max(.25, canvas.width / canvas.height))
    c.save(); c.setTransform(1, 0, 0, 1, 0, 0)
    c.globalCompositeOperation = 'multiply'; c.globalAlpha = strength
    c.drawImage(picture, picture.width * (1 - share) / 2, 0, picture.width * share, picture.height, 0, 0, canvas.width, canvas.height)
    c.restore()
    map.needsUpdate = true
  })
  return map
}

// Let other pictures join the wait before the first frame.
export function hold(arriving: Promise<void>) {
  // An image can fail before the scene reaches loadPainted. Observe it
  // immediately and let Promise.all surface the original failure at startup.
  arriving.catch(() => {})
  loading.push(arriving)
}

ready(grime, 'grime-color', true)
export async function loadPainted() {
  await Promise.all(loading)
}

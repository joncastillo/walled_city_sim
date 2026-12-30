import * as T from 'three'
import { textureURL, phoneDetail, phoneDetailCap, textureTier, originalPicture } from './quality'
import { detailBitmap, detailBudget, detailBytes, detailLimit, NearbyDetail } from './phone-detail'
import { sceneImage } from './scene-image'
import { canSharpen, sharpLevels, sharperFile, turnedOver, wearLevels, type Levels } from './sharp-pictures'

// Downloads a surface's picture only when the player gets to see it.
//
// Each picture starts as a tiny copy, 4 by 4 pixels, that comes with the page (tools/texture_previews.py).
// Three.js tells a texture when it is first sent to the graphics card, and that happens the first time something
// wearing it is drawn. Things behind walls are not drawn, so that is the sign that the player can see it, and the
// real picture is fetched then. Pictures close to the player are fetched a little earlier, so turning round does
// not show the tiny copies. Pictures far away and out of view for a minute go back to the tiny copy.
//
// Nothing changes until a game calls 'fetchPicturesInView' before it builds its scene. Code that reads the pixels
// of a picture must load it directly instead.
declare const __TEXTURE_PREVIEWS__: Record<string, string> | undefined

type Picture = {
  key: string, file: string, state: 'tiny' | 'asked' | 'full' | 'sharp'
  // Squeezed, once it was near enough. 'tried' is one that has no sharper picture, or is on its way to it.
  levels?: Levels, tried?: boolean
  original?: string, near?: number, distance?: number, retry?: number, colour?: boolean
  request?: DetailRequest, highDetail?: boolean
  tiny: T.Source, wearers: Set<T.Texture>
  // A painting that came inside a finished piece, whether it is turned over, and how to get its small copy again.
  own?: { blob: Blob, over: boolean, small: () => Promise<T.Source> }
  // Finished desktop chunks hold a small picture while their full picture downloads.
  detail?: () => Promise<ImageBitmap>
  // When something wearing it was last near or in view. 0 while no pass has found it on an object.
  last: number
}
const pictures = new WeakMap<T.Texture, Picture>(), all = new Set<Picture>()
const asked: Picture[] = [], arrived: { picture: Picture, image: HTMLImageElement | HTMLCanvasElement | ImageBitmap | null }[] = []
let on = false, sharpen = false, largest = Infinity, fetching = 0, quiet = false, detailInPlay = false
const glimpsed = new Set<T.Texture>()
// Downloads at the same time, and pixels handed to the graphics card in one frame.
const together = 6, pixelsAFrame = 1.5e6

export const picturesInView = () => on
// 'limit' caps the longest side of a picture, as fitTextures does for those there from the start.
// 'sharp' swaps the pictures near the player for squeezed ones with more points (sharp-pictures.ts).
export function fetchPicturesInView(limit = Infinity, sharp = false) { on = true; largest = limit; sharpen = sharp }

export const pictureInfo = () => {
  const count = { tiny: 0, asked: 0, full: 0, sharp: 0 }
  for (const picture of all) count[closeUps.has(picture) ? 'sharp' : picture.state]++
  return count
}
export const isTiny = (map: T.Texture) => { const picture = pictures.get(map); return !!picture && (picture.state === 'tiny' || picture.state === 'asked') }

function tinyCopy(key: string) {
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = 4
  const pixels = new ImageData(4, 4), known = typeof __TEXTURE_PREVIEWS__ === 'undefined' ? undefined : __TEXTURE_PREVIEWS__[key]
  const flat = /normal|nor_gl/i.test(key) ? [128, 128, 255] : [128, 128, 128]
  const bytes = known ? atob(known) : ''
  for (let i = 0; i < 16; i++) {
    for (let c = 0; c < 3; c++) pixels.data[i * 4 + c] = known ? bytes.charCodeAt(i * 3 + c) : flat[c]
    pixels.data[i * 4 + 3] = 255
  }
  canvas.getContext('2d')!.putImageData(pixels, 0, 0)
  return canvas
}

// 'key' names the picture in the list of tiny copies and 'file' is its address. The caller sets wrapping and
// colour space on the texture as usual.
export function pictureInView(key: string, file: string, original = originalPicture(key)) {
  const map = new T.Texture(tinyCopy(key))
  // Its size on a phone is seen to here (phone-textures.ts leaves it).
  map.userData.inView = true
  const picture: Picture = { key, file, original, state: 'tiny', tiny: map.source, wearers: new Set(), last: 0 }
  all.add(picture)
  wear(map, picture)
  map.needsUpdate = true
  return map
}

// A copy of the texture shares its picture, so it must also ask for it and get it.
function wear(map: T.Texture, picture: Picture) {
  picture.wearers.add(map)
  pictures.set(map, picture)
  map.clone = function (this: T.Texture) {
    const copy = T.Texture.prototype.clone.call(this) as T.Texture
    wearLevels(copy, picture.state === 'sharp' ? picture.levels! : null)
    wear(copy, picture)
    return copy
  }
  if (picture.state === 'tiny' || picture.state === 'asked') map.onUpdate = seen
}

// A finished part of the world (engine/ready-made/) names such a picture and does not hold it.
export const pictureAddress = (map: T.Texture) => {
  const picture = pictures.get(map)
  return picture && !picture.detail ? { key: picture.key, file: picture.file, ...picture.original && picture.original !== picture.file && { original: picture.original } } : undefined
}
const byFile = new Map<string, T.Texture>()
export function pictureAt(key: string, file: string, original?: string) {
  // A smaller copy has another name once the script that makes them changes, and a finished part can be older than that.
  const size = /^\/tiers\/(low|mid)-/.exec(file)?.[1] as 'low' | 'mid' | undefined
  if (size) file = textureURL(key, file, size)
  let map = byFile.get(file)
  if (!map) byFile.set(file, map = pictureInView(key, file, original))
  return map.clone()
}
// For a texture that is not coming back.
export function forgetPicture(map: T.Texture) {
  const picture = pictures.get(map)
  picture?.wearers.delete(map)
  if (!picture?.own && !picture?.detail) return false
  if (picture.wearers.size) return true
  all.delete(picture)
  blunt.delete(picture)
  picture.levels = undefined
  const base = closeUps.release(picture)
  if (base) shut(base)
  shut(map.source)
  if (picture.detail && picture.tiny !== map.source) shut(picture.tiny)
  return true
}

export function stagePicture(map: T.Texture, detail: () => Promise<ImageBitmap>) {
  const picture: Picture = { key: '', file: '', state: 'tiny', tiny: map.source, wearers: new Set(), last: 0, detail }
  all.add(picture)
  wear(map, picture)
}
// A painting that is there already, small. It gets all its points while she is near.
export function ownPicture(map: T.Texture, blob: Blob, over: boolean, small: () => Promise<T.Source>) {
  if (!sharpen) return
  const picture: Picture = { key: '', file: '', state: 'full', tiny: map.source, wearers: new Set(), last: 0, own: { blob, over, small } }
  all.add(picture)
  wear(map, picture)
}
// The browser sees no need to clear up unpacked pictures by itself for a long while.
function shut(source: T.Source) {
  const image = source.data as unknown
  if (typeof ImageBitmap !== 'undefined' && image instanceof ImageBitmap) image.close()
}
async function shrink(picture: Picture) {
  picture.last = 0
  const source = await picture.own!.small().catch(() => null)
  if (!source) return
  if (!picture.wearers.size) return shut(source)
  dress(picture, source, 'full')
  picture.tried = false
}

function seen(map: T.Texture) {
  if (quiet) { glimpsed.add(map); return }
  const picture = pictures.get(map)
  if (picture) ask(picture)
}

function ask(picture: Picture) {
  if (picture.detail && !detailInPlay) return
  picture.last = performance.now()
  if (picture.state !== 'tiny') return
  picture.state = 'asked'
  asked.push(picture)
  fetchNext()
}

function fetchNext() {
  while (fetching < together && asked.length) {
    const picture = asked.shift()!
    if (picture.detail && !picture.wearers.size) continue
    fetching++
    fetchOne(picture).catch(() => {
      // Keep the tiny copy, and ask again when it is next near.
      setTimeout(() => { picture.state = 'tiny' }, 10000)
    }).finally(() => { fetching--; fetchNext() })
  }
}

async function fetchOne(picture: Picture) {
  if (picture.detail) {
    const image = await picture.detail()
    if (picture.wearers.size) arrived.push({ picture, image })
    else image.close()
    return
  }
  const image = await sceneImage(picture.file)
  // Unpack it away from the page's own thread, so that sending it to the card does not hold up a frame.
  await image.decode?.().catch(() => {})
  const scale = largest / Math.max(image.width, image.height)
  if (scale >= 1) { arrived.push({ picture, image }); return }
  const small = document.createElement('canvas')
  small.width = Math.max(1, Math.round(image.width * scale))
  small.height = Math.max(1, Math.round(image.height * scale))
  small.getContext('2d')!.drawImage(image, 0, 0, small.width, small.height)
  arrived.push({ picture, image: small })
}

// Opted-in phones use the same nearest-first queue as Auto. Only one decoded
// upgrade may wait for the next frame, even when the tab is in the background.
const closeUps = new NearbyDetail<Picture, T.Source>()
type DetailRequest = { high: boolean, eye: T.Vector3, view: T.Frustum, until: number, loaded: number }
let requested: DetailRequest | undefined
let upgrade: { picture: Picture, image: ImageBitmap, base: T.Source, freshBase: boolean, high: boolean, request?: DetailRequest } | undefined

export function requestNearbyDetail(camera: T.Camera, high: boolean, done: (count: number) => void) {
  if (!sharpen || phoneDetailCap === 'low' || (high && phoneDetailCap !== 'high')) return false
  const request: DetailRequest = {
    high,
    eye: camera.getWorldPosition(new T.Vector3()),
    view: new T.Frustum().setFromProjectionMatrix(new T.Matrix4().multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse)),
    until: performance.now() + 15000,
    loaded: 0,
  }
  requested = request
  setTimeout(() => { if (requested === request) done(request.loaded) }, 15000)
  return true
}

function detailFile(picture: Picture, high: boolean) {
  if (picture.own) return picture.own.blob
  if (high && picture.original) return picture.original
  return sharperFile(picture.key, true) ?? picture.original
}

function restore(picture: Picture, base: T.Source) {
  const previous = picture.wearers.values().next().value?.source
  picture.tried = false
  picture.highDetail = false
  if (!previous) { shut(base); return }
  dress(picture, base, 'full')
  if (previous !== base) shut(previous)
}

async function improve(picture: Picture, map: T.Texture, high: boolean, request?: DetailRequest) {
  const file = detailFile(picture, high)
  if (!file || picture.near === undefined || performance.now() - picture.near > 3500) {
    picture.tried = !file
    return
  }
  const limit = detailLimit(high, !!picture.colour)
  if (Math.max(map.image.width, map.image.height) >= limit) return
  // Static original URLs may change between releases. Only fetch local image
  // paths. If this is an older export, the normal Mid file is still useful.
  let data: Blob
  if (typeof file === 'string') {
    if (!/^\/(?!\/).+\.(webp|png|jpe?g)$/i.test(file) || new URL(file, location.href).origin !== location.origin) return
    const response = await fetch(file)
    if (!response.ok || !response.headers.get('Content-Type')?.startsWith('image/')) throw Error('Picture unavailable')
    data = await response.blob()
  } else data = file
  const image = await detailBitmap(data, picture.own?.over ?? turnedOver(map), limit)
  if (image.width <= map.image.width && image.height <= map.image.height || !picture.wearers.size || picture.state !== 'full') {
    image.close()
    return
  }
  // The small image embedded in a sign may have been released after its first
  // upload. Recreate just that one small copy before promoting it.
  const savedBase = closeUps.base(picture)
  let base = savedBase ?? map.source
  if (picture.own && !map.image.width) {
    try { base = await picture.own.small() } catch { image.close(); return }
  }
  upgrade = { picture, image, base, freshBase: !savedBase && base !== map.source, high, request }
}

function showUpgrade() {
  if (!upgrade) return
  const { picture, image, base, freshBase, high, request } = upgrade
  upgrade = undefined
  const now = performance.now()
  if (request && (requested !== request || now > request.until) ||
    !picture.wearers.size || picture.state !== 'full' || !base.data.width || now - (picture.near ?? 0) > 3500 ||
    !closeUps.keep(picture, base, detailBytes(image), picture.distance!, now, detailBudget(high), restore)) {
    image.close()
    if (freshBase) shut(base)
    picture.tried = false
    picture.retry = now + 6000
    return
  }
  picture.highDetail = high
  if (request) request.loaded++
  const previous = picture.wearers.values().next().value?.source
  dress(picture, new T.Source(image), 'full')
  if (previous && previous !== base) shut(previous)
}

// Those near the player that have a sharper picture, with how far away they are. One is fetched at a time, the nearest first.
const blunt = new Map<Picture, number>()
let sharpening = false
function askSharper(picture: Picture, away: number, colour: boolean, pass: number, request?: DetailRequest) {
  if (!sharpen || picture.detail || picture.state !== 'full') return
  if (phoneDetailCap !== 'low' || phoneDetail()) {
    if (request && picture.request !== request) {
      picture.request = request
      picture.tried = false
      picture.retry = undefined
    }
    const high = request?.high ?? textureTier === 'high'
    if (closeUps.touch(picture, away, pass)) {
      if (!request?.high || picture.highDetail || !detailFile(picture, true)) return
    }
    if (!request && !phoneDetail()) return
    picture.distance = picture.near === pass ? Math.min(away, picture.distance!) : away
    picture.near = pass
    picture.colour ||= colour
    if (picture.retry && pass < picture.retry) return
    if (!detailFile(picture, high)) picture.tried = true
  } else if (picture.own ? !canSharpen() : !sharperFile(picture.key)) {
    picture.tried = true
  }
  if (picture.tried) return
  blunt.set(picture, Math.min(away, blunt.get(picture) ?? Infinity))
  if (phoneDetailCap === 'low' && !phoneDetail()) sharpenNext()
}
function sharpenNext() {
  if (sharpening || upgrade || !blunt.size) return
  const [picture] = [...blunt].reduce((a, b) => b[1] < a[1] ? b : a), [map] = picture.wearers, { own } = picture, file = own?.blob ?? sharperFile(picture.key)
  blunt.delete(picture)
  picture.tried = true
  if ((phoneDetailCap !== 'low' || phoneDetail()) && map) {
    const request = picture.request && picture.request === requested && performance.now() < picture.request.until ? picture.request : undefined
    if (!request && !phoneDetail()) return
    sharpening = true
    improve(picture, map, request?.high ?? textureTier === 'high', request).catch(() => {
      // A missing extra picture must not interrupt the walk or discard its base.
      picture.retry = performance.now() + 60000
      picture.tried = false
    }).finally(() => { sharpening = false })
    return
  }
  if (!file || !map) return
  sharpening = true
  sharpLevels(file, own ? own.over : turnedOver(map)).then(levels => {
    if (levels && picture.state === 'full' && picture.wearers.size) {
      picture.levels = levels
      arrived.push({ picture, image: null })
    }
    // Squeezing works on the same chip as drawing.
    setTimeout(() => { sharpening = false; sharpenNext() }, 80)
  })
}

// A picture of another size needs a new place on the card, so give each wearer a new source and let the old one go.
function dress(picture: Picture, source: T.Source, state: 'tiny' | 'full' | 'sharp') {
  picture.state = state
  if (state !== 'sharp') picture.levels = undefined
  if (state === 'tiny') { picture.tried = false; blunt.delete(picture) }
  const previous = picture.wearers.values().next().value?.source
  for (const map of picture.wearers) {
    map.dispose()
    if (closeUps.has(picture)) map.userData.nearbyDetail = true
    else if (map.userData.nearbyDetail) delete map.userData.nearbyDetail
    map.source = source
    wearLevels(map, picture.levels ?? null)
    map.onUpdate = state === 'tiny' ? seen : state === 'sharp' && picture.own && picture.wearers.size === 1 ? sent : null
    map.needsUpdate = true
  }
  if (previous && previous !== source && (picture.own && phoneDetailCap === 'low' && !phoneDetail() || picture.detail && previous !== picture.tiny)) shut(previous)
}

// The graphics card has it now. A painting is not copied to other textures, so its points need not stay here too.
function sent(map: T.Texture) {
  map.onUpdate = null
  map.mipmaps = []
  const picture = pictures.get(map)
  if (picture) picture.levels = undefined
}

function show(pixels: number) {
  while (arrived.length && pixels > 0) {
    const { picture, image } = arrived.shift()!
    if (picture.detail && !picture.wearers.size) {
      if (image instanceof ImageBitmap) image.close()
      continue
    }
    if (image) {
      pixels -= image.width * image.height
      dress(picture, new T.Source(image), 'full')
    } else if (picture.state === 'full' && picture.levels) {
      const { width, height } = picture.levels[0]
      pixels -= width * height
      dress(picture, new T.Source({ width, height }), 'sharp')
    }
  }
}

// While shaders are tried out ahead of play, things are drawn that the player cannot see. Run that inside this.
export function withoutFetching(work: () => void) {
  quiet = true
  try { work() } finally {
    quiet = false
    for (const map of glimpsed) if (isTiny(map)) map.needsUpdate = true
    glimpsed.clear()
  }
}

// Call once a frame. Walks the scene a little at a time, half a millisecond a frame.
export function picturesAround(scene: T.Scene, camera: T.Camera, near = 7, far = 45, keepMs = 60000) {
  const waiting: T.Object3D[] = [], eye = new T.Vector3(), sphere = new T.Sphere(), view = new T.Frustum(), clip = new T.Matrix4()
  let nextPass = 0, pass = 0
  return (now: number) => {
    detailInPlay = true
    const nearby = phoneDetailCap !== 'low' || phoneDetail()
    const request = requested && now < requested.until ? requested : undefined
    if (nearby && upgrade && !arrived.length) showUpgrade()
    else show(pixelsAFrame)
    if (nearby && !fetching && !arrived.length && !document.hidden) sharpenNext()
    if (!waiting.length) {
      if (now < nextPass) return
      pass = performance.now()
      waiting.push(scene)
      eye.setFromMatrixPosition(camera.matrixWorld)
      view.setFromProjectionMatrix(clip.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse))
    }
    const until = performance.now() + .5
    do {
      const object = waiting.pop()!
      if (!object.visible) continue
      for (const child of object.children) waiting.push(child)
      const mesh = object as T.Mesh
      if (!mesh.material || !mesh.geometry || !mesh.layers.mask) continue
      let away = -1
      for (const material of Array.isArray(mesh.material) ? mesh.material : [mesh.material]) for (const name of slots) {
        const map = (material as unknown as Record<string, T.Texture | null | undefined>)[name], picture = map && pictures.get(map)
        if (!picture) continue
        if (away < 0) {
          if (!mesh.geometry.boundingSphere) mesh.geometry.computeBoundingSphere()
          sphere.copy(mesh.geometry.boundingSphere!).applyMatrix4(mesh.matrixWorld)
          away = Math.max(0, sphere.distanceToPoint(eye))
        }
        if (away < near) {
          ask(picture)
          const colour = coloured.has(name)
          if (nearby ? view.intersectsSphere(sphere) : colour) {
            const picked = request && request.view.intersectsSphere(sphere) && sphere.distanceToPoint(request.eye) < near
            askSharper(picture, away, colour, pass, picked ? request : undefined)
          }
        }
        else if (away < far || view.intersectsSphere(sphere)) picture.last = performance.now()
      }
    } while (waiting.length && performance.now() < until)
    if (waiting.length) return
    nextPass = now + 250
    for (const picture of all)
      if ((picture.state === 'full' || picture.state === 'sharp') && picture.last && performance.now() - picture.last > keepMs) {
        const base = closeUps.release(picture)
        if (base) restore(picture, base)
        if (!picture.own) dress(picture, picture.tiny, 'tiny')
        else if (picture.state === 'sharp') void shrink(picture)
      }
  }
}
// Auto sharpens colour only. Mid and Ultra also bring back nearby relief and roughness.
const coloured = new Set(['map', 'emissiveMap', 'alphaMap'])
const slots = ['map', 'normalMap', 'roughnessMap', 'metalnessMap', 'aoMap', 'bumpMap', 'alphaMap', 'emissiveMap', 'lightMap']

// Behind the loading screen: wait for what the first view asked for, but not longer than 'forMs'.
export async function picturesArrived(forMs: number, told?: (here: number, of: number) => void) {
  const until = performance.now() + forMs
  let most = 0
  while ((fetching || asked.length) && performance.now() < until) {
    const left = fetching + asked.length
    most = Math.max(most, left)
    told?.(most - left, most)
    await new Promise(resolve => setTimeout(resolve, 30))
  }
  if (most) told?.(most - fetching - asked.length, most)
  show(Infinity)
}

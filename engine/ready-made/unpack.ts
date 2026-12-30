import * as T from 'three'
import { forgetPicture, ownPicture, pictureAddress, pictureAt, stagePicture } from '../view-pictures'
import { far, type Corners, type Finish, type Node, type Numbers, type Picture, type Values } from './format'
import { keptBlob } from '../kept-files'
import { finishes, type FinishName } from './finishes'
import { uniformNamed } from './live-uniforms'
import { sharedPictures } from './picture-cost'
import { timings } from '../stream-timing'
import { readGeometry } from './unzip'
import { readValues, setValues } from './values'

// Reads a finished part of the world (pack.ts). Nothing is built, painted or merged here: the numbers go to the
// graphics card straight from the file, so a phone needs little more memory than what it then shows.

export async function unpack(data: ArrayBuffer, pictureLimit = far, previews?: Record<string, string>, full = false): Promise<T.Group> {
  const at = timings ? performance.now() : 0
  const { contents, arrays, pictures } = await readGeometry(data)
  const read = timings ? performance.now() : 0
  const list = (numbers: Numbers) => arrays.get(numbers)!
  const corners = ({ numbers, size, normalized, half }: Corners) => {
    const Kind = half ? T.Float16BufferAttribute : T.BufferAttribute
    // Float16BufferAttribute copies what it is given.
    const one = new Kind(half ? 0 as never : list(numbers), size, normalized)
    if (half) Object.assign(one, { array: list(numbers), count: numbers[2] / size })
    return one
  }

  const shapes = contents.shapes.map(({ corners: all, order, groups, bounds }) => {
    const shape = new T.BufferGeometry()
    for (const name in all) shape.setAttribute(name, corners(all[name]))
    if (order) shape.setIndex(new T.BufferAttribute(list(order), 1))
    for (const group of groups ?? []) shape.addGroup(...group)
    if (bounds) {
      shape.boundingBox = new T.Box3(new T.Vector3().fromArray(bounds), new T.Vector3().fromArray(bounds, 3))
      shape.boundingSphere = new T.Sphere(new T.Vector3().fromArray(bounds, 6), bounds[9])
    }
    return shape
  })

  const shaped = timings ? performance.now() : 0
  // All at once: a busy phone may take a frame to answer for each, and a part has up to dozens (2026-12-26).
  const names: string[] = [], coming: Promise<T.Texture>[] = []
  for (const { picture, values } of contents.textures) {
    const from = contents.pictures[picture], name = pictureLimit + ':' + ('file' in from ? from.file : from.hash) + JSON.stringify(values)
    let one = shared.get(name)
    if (!one) {
      const texture = textureOf(from, values).catch(error => {
        if (shared.get(name)?.texture === texture) shared.delete(name)
        throw error
      })
      shared.set(name, one = { users: 0, texture })
    }
    one.users++
    names.push(name)
    coming.push(one.texture)
  }
  const textures = await Promise.all(coming).catch(error => {
    // One picture failed. Give back this request's share of the others,
    // including those that are still decoding or also used next door.
    for (const [i, name] of names.entries()) releasePicture(name, coming[i])
    throw error
  })
  const painted = timings ? performance.now() : 0
  async function textureOf(from: Picture, { flipY, ...values }: Values) {
    // A decoded picture cannot be turned over by WebGL, so it is decoded that way.
    const over = !!flipY && ('bytes' in from || 'ready' in from)
    const texture = 'file' in from ? pictureAt(from.key, from.file, from.original) : new T.Texture()
    setValues(texture, values, { texture: () => { throw Error('A picture cannot hold a picture') }, live })
    texture.flipY = !!flipY && !over
    // Only what differs from a usual texture is in the file, so this starts as one. Rows of plain numbers have no gaps.
    if ('numbers' in from) Object.assign(texture, { isDataTexture: true, unpackAlignment: 1 })
    if ('numbers' in from) texture.source = new T.Source({ data: list(from.numbers), width: from.width, height: from.height })
    else if ('bytes' in from) await paint(texture, pictures.get(from.start)!, from.type, from.size, over, pictureLimit)
    else if ('ready' in from) {
      if (!/^(?:mid|high)-[0-9a-f]{16}\.png$/.test(from.ready)) throw Error('Invalid prebuilt picture name')
      await paintReady(texture, from.ready, previews?.[from.ready], from.size, over, pictureLimit, full)
    }
    texture.needsUpdate = true
    return texture
  }
  const reader = { texture: (number: number) => textures[number], live }

  // The same finish in many parts is one material: the renderer sets up a frame's materials one by one, and 2,300 things in
  // the alley had 1,800 of them where 1,060 differ. '?finishes=own' gives each part its own again, to compare.
  const looks: string[] = []
  const materials = contents.finishes.map(finish => {
    const look = apart ? String(made++) : JSON.stringify([finish, finish.shader !== undefined && contents.shaders[finish.shader].key],
      (key, value) => key === 'shader' ? undefined : typeof value?.texture === 'number' ? names[value.texture] : value)
    let one = alike.get(look)
    if (!one) {
      alike.set(look, one = { users: 0, material: materialOf(finish) })
      worn.add(one.material)
    }
    one.users++
    looks.push(look)
    return one.material
  })
  function materialOf({ type, values, shader, uniforms, notes }: Finish) {
    const material: T.Material = finishes[type as FinishName].make()
    setValues(material, values, reader)
    if (notes) material.userData = readValues(notes, reader)
    if (shader !== undefined) {
      const { key, vertex, fragment } = contents.shaders[shader]
      const own: Record<string, T.IUniform> = {}
      for (const [name, value] of Object.entries(uniforms ?? {})) {
        const isLive = value !== null && typeof value === 'object' && 'live' in value
        own[name] = isLive ? live(value.live) : { value: readValues({ value }, reader).value }
      }
      wearShader(material, once(key), once(vertex), once(fragment), own)
    }
    return material
  }

  const nodes: T.Object3D[] = []
  for (const from of contents.nodes) {
    const one = make(from)
    nodes.push(one)
    if (from.name) one.name = from.name
    if (from.matrix) {
      one.matrix.fromArray(from.matrix)
      one.matrix.decompose(one.position, one.quaternion, one.scale)
    }
    if (from.still) one.matrixAutoUpdate = false
    if (from.hidden) one.visible = false
    if (from.shadows) [one.castShadow, one.receiveShadow] = from.shadows
    if (from.order) one.renderOrder = from.order
    if (from.layers) one.layers.mask = from.layers
    if (from.notes) one.userData = readValues(from.notes, reader)
    if ('partsOwner' in one.userData) one.userData.partsOwner = one.uuid
    nodes[from.parent]?.add(one)
  }
  function make(from: Node) {
    if (from.type === 'Group') return new T.Group()
    if (from.type === 'PointLight' || from.type === 'SpotLight') {
      const lamp = new T[from.type]()
      setValues(lamp, from.values!, reader)
      return lamp
    }
    const shape = shapes[from.shape!]
    const finish = Array.isArray(from.finish) ? from.finish.map(one => materials[one]) : materials[from.finish!]
    if (from.type === 'Mesh') return new T.Mesh(shape, finish)
    const { numbers, size } = from.copies!, copies = new T.InstancedMesh(shape, finish, numbers[2] / size)
    copies.instanceMatrix = new T.InstancedBufferAttribute(list(numbers), size)
    if (from.tints) copies.instanceColor = new T.InstancedBufferAttribute(list(from.tints.numbers), from.tints.size)
    return copies
  }
  held.set(nodes[0], { names, looks, shared: pictureLimit > far ? sharedPictures(contents, names, pictureLimit) : undefined })
  timings?.piece({ at, read: read - at, geometry: shaped - read, pictures: painted - shaped,
    assemble: performance.now() - painted, meshes: shapes.length })
  return nodes[0] as T.Group
}

// Stands by itself and not inside 'unpack': a function made in there keeps everything around it, so each material held the
// whole file of its part, 136 MB for the 187 parts at the start of the alley (2026-12-26).
function wearShader(material: T.Material, key: string, vertex: string, fragment: string, own: Record<string, T.IUniform>) {
  material.customProgramCacheKey = () => key
  material.onBeforeCompile = made => {
    made.vertexShader = vertex
    made.fragmentShader = fragment
    Object.assign(made.uniforms, own)
  }
}

// Many parts bring the same long shader texts. Only one of each is kept.
const texts = new Map<string, string>()
function once(text: string) {
  const known = texts.get(text)
  if (known === undefined) texts.set(text, text)
  return known ?? text
}

function live(name: string): T.IUniform {
  const uniform = uniformNamed(name)
  if (!uniform) throw Error('No live uniform is called ' + name)
  return uniform
}

// Files that hold the same picture show one texture, which is sent to the graphics card once. Its points are given back
// after that, so a second texture of the same points would come out black.
const shared = new Map<string, { users: number, texture: Promise<T.Texture> }>()
// Only a full-size, immutable file has a single upload for its entire lifetime.
// All its owners share the same texture. A later visit decodes the file again.
const originalBitmaps = new WeakMap<T.Texture, ImageBitmap>()

export function releaseUploadedPicture(texture: T.Texture) {
  const bitmap = originalBitmaps.get(texture)
  if (!bitmap || texture.image !== bitmap || texture.onUpdate || !bitmap.width) return
  originalBitmaps.delete(texture)
  const { width, height } = bitmap
  texture.source.data = { width, height }
  bitmap.close()
}
// Materials by all that is said of them in the files. One goes with its last part, as its pictures do.
const alike = new Map<string, { users: number, material: T.Material }>()
// Those that a part still wears, also one that is ready but not in the scene yet.
const worn = new Set<T.Material>()
export const isWorn = (material: T.Material) => worn.has(material)
const held = new WeakMap<T.Object3D, { names: string[], looks: string[], shared?: ReturnType<typeof sharedPictures> }>()
export const pictureCost = (root: T.Object3D) => held.get(root)?.shared
const apart = new URLSearchParams(globalThis.location?.search).get('finishes') === 'own'
let made = 0

// For a part that was taken out of the scene. It is read from its file again when it returns.
export function forget(root: T.Object3D, disposeMaterials = false) {
  for (const look of held.get(root)?.looks ?? []) {
    const one = alike.get(look)!
    if (--one.users) continue
    alike.delete(look)
    worn.delete(one.material)
    if (disposeMaterials) one.material.dispose()
  }
  for (const name of held.get(root)?.names ?? []) releasePicture(name)
  held.delete(root)
}

function releasePicture(name: string, acquired?: Promise<T.Texture>) {
  const one = shared.get(name)
  if (!one || acquired && acquired !== one.texture || --one.users) return
  shared.delete(name)
  void one.texture.then(texture => {
    texture.dispose()
    if (!forgetPicture(texture) && !pictureAddress(texture) && typeof ImageBitmap !== 'undefined' && texture.image instanceof ImageBitmap)
      texture.image.close()
  }, () => { /* The failed request already reported this error to unpack. */ })
}

// Also by itself, for the same reason as wearShader: held inside 'unpack', every painting kept the whole file of its part, and
// an iPhone went from 1,280 to 2,080 MB on one walk (2026-12-26).
async function paint(texture: T.Texture, bytes: Uint8Array<ArrayBuffer>, type: string, size: [number, number], over: boolean, limit: number) {
  const blob = new Blob([bytes], { type })
  texture.source = await decoded(blob, size, over, limit)
  if (Math.max(...size) > limit) keepOwn(texture, blob, size, over, limit)
}
async function paintReady(texture: T.Texture, file: string, preview: string | undefined, size: [number, number],
  over: boolean, limit: number, full: boolean) {
  const blob = async (name: string) => {
    const data = await keptBlob('/ready/' + name)
    return data.type === 'image/png' ? data : data.slice(0, data.size, 'image/png')
  }
  const finish = async () => {
    const data = await blob(file)
    texture.source = await decoded(data, size, over, limit)
    if (Math.max(...size) > limit) keepOwn(texture, data, size, over, limit)
    else if (full && limit === Infinity && typeof ImageBitmap !== 'undefined' && texture.image instanceof ImageBitmap)
      originalBitmaps.set(texture, texture.image)
  }
  // During preload, decode the real picture once. If its request fails, still
  // show the piece with its preview and let the usual in-view queue try again.
  if (full && preview) {
    try { await finish(); return } catch { /* try the preview */ }
  }
  if (preview && /^(?:mid|high)-[0-9a-f]{16}\.png$/.test(preview)) {
    // Use the small file's native dimensions. It already had the right aspect ratio when it was made.
    const small = await blob(preview).then(file => decodedBitmap(file, size, over, Infinity)).catch(() => null)
    if (small) {
      texture.source = new T.Source(small)
      stagePicture(texture, async () => decodedBitmap(await blob(file), size, over, limit))
      return
    }
  }
  await finish()
}
function keepOwn(texture: T.Texture, blob: Blob, size: [number, number], over: boolean, limit: number) {
  ownPicture(texture, blob, over, () => decoded(blob, size, over, limit))
}
async function decoded(blob: Blob, [wide, high]: [number, number], over: boolean, limit: number) {
  return new T.Source(await decodedBitmap(blob, [wide, high], over, limit))
}
function decodedBitmap(blob: Blob, [wide, high]: [number, number], over: boolean, limit: number) {
  const part = Math.min(1, limit / Math.max(wide, high)), side = (long: number) => Math.max(1, Math.round(long * part))
  return createImageBitmap(blob, { imageOrientation: over ? 'flipY' : 'none', premultiplyAlpha: 'none',
    colorSpaceConversion: 'none', ...part < 1 && { resizeWidth: side(wide), resizeHeight: side(high), resizeQuality: 'high' } })
}

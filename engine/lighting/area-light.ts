// Path traced light maps for chosen places : walls, floors, ceilings and everything standing in them.
// Made by tools-project/bake-area.mjs (npm run bake:area), which exports a place as the game builds it. A mesh is
// matched by the shape and place of its triangles, so a part changed since the bake just keeps its live light until
// the next bake. A map's picture is fetched when the player comes near. Lamp switching scales the baked light with
// everything else (switching.ts). Compare with ?arealight=off (these maps only) or ?bake=off (every light map).
import * as T from 'three'
import { bakedFinish } from './surface-bake'
import { sceneImage } from '../scene-image'
import { tier, lightGraphics } from '../quality'

export type Area = {
  name: string
  // What takes the baked light lies inside these; what shades it may stand a little further out.
  inside: T.Box3[]
  // Left out: places with a switch of their own.
  apart: T.Box3[]
  // Where the drawn lamps are. Glass within reach of one shines in the bake.
  lamps: T.Vector3[]
  // For a place lit by more than its own tubes: every drawn glow shines this strongly (in its own colour), the game's
  // lamps and these further ones shine as they do live, and this much sky comes down.
  open?: { glow: number, sky: [number, number, number], more: { at: T.Vector3, colour: string, power: number }[] }
  // How strongly this place's map is drawn.
  strength?: number
  // A wide place: meshes reaching out of it are cut so that the part inside can take the light.
  cut?: boolean
  // Meshes, by their name in the hierarchy, too small and many to be worth a place in the map. They keep live light.
  skip?: RegExp
  // Meshes no wider than this, in metres, keep live light too.
  tiny?: number
}
// The files tools-project/bake-area.mjs writes for a set of places, by file name: each picture's address and each
// table of the meshes it covers.
export type AreaFiles = { urls: Record<string, string>, infos: Record<string, Info> }

type Info = { scale: number, median: number, meshes: [string, number, number][] }
// How strongly the maps are drawn, set by eye against the game's exposure. ?arealightstrength= tries another (dev only).
let strength = 5
// How near, in metres, a place's picture is fetched.
const reach = 9

type Loaded = { files: Record<string, string>, area: Area, info: Info, places: Uint32Array, map: T.Texture, wanted: boolean, pending?: Promise<void> }
const loaded: Loaded[] = []

// How each place differs from its bake, for tools-project/bake-areas.mjs: meshes taking its light that the bake does
// not know (counted by what they belong to), baked meshes that are gone, or no bake at all.
export const areaChanges: Record<string, { baked: boolean, missed: Record<string, number>, gone: number }> = {}

// The name of the area being exported for a bake, in the dev server.
const exporting = () => import.meta.env.DEV ? (window as any).__areaExport as string | undefined : undefined

export async function loadAreaLight(areas: Area[], { urls: files, infos }: AreaFiles) {
  const query = new URLSearchParams(location.search)
  if (query.get('bake') === 'off' || query.get('arealight') === 'off' || exporting()) return
  if (import.meta.env.DEV && query.get('arealightstrength')) {
    strength = Number(query.get('arealightstrength'))
    for (const area of areas) area.strength = strength
  }
  await Promise.all(areas.map(async area => {
    const info = infos['./area-light/' + area.name + '-light.json']
    if (!info) return
    const packed = await fetch(files['./area-light/' + area.name + '-light.bin'])
    const places = new Uint32Array(await new Response(packed.body!.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer())
    // Until the picture arrives the whole place has its middling light.
    const flat = document.createElement('canvas')
    flat.width = flat.height = 1
    const context = flat.getContext('2d')!, linear = info.median / info.scale
    const shade = Math.round(255 * (linear <= .0031308 ? linear * 12.92 : 1.055 * linear ** (1 / 2.4) - .055))
    context.fillStyle = `rgb(${shade},${shade},${shade})`
    context.fillRect(0, 0, 1, 1)
    const map = new T.Texture(flat)
    map.colorSpace = T.SRGBColorSpace
    map.generateMipmaps = false
    map.minFilter = T.LinearFilter
    map.channel = 1
    // Do not let the phone texture cap shrink the copy that is already small.
    map.userData.keepSize = !lightGraphics
    map.needsUpdate = true
    loaded.push({ files, area, info, places, map, wanted: false })
  }))
}

// Call every frame with where the player stands.
export function updateAreaLight(pos: T.Vector3) {
  for (const one of loaded) {
    if (one.wanted || !one.area.inside.some(box => box.distanceToPoint(pos) < reach)) continue
    fetchLight(one)
  }
}

// Fetches the light of every place, for a page that writes the finished street into files (engine/ready-made/).
export async function allAreaLight(required = false) {
  await Promise.all(loaded.map(fetchLight))
  if (required) {
    const missing = loaded.filter(one => !one.wanted).map(one => one.area.name)
    if (missing.length) throw new Error('Area lightmaps could not be loaded: ' + missing.join(', '))
  }
}

function fetchLight(one: Loaded) {
  if (one.pending) return one.pending
  if (one.wanted) return Promise.resolve()
  one.wanted = true
  // Phones and middling cards take the half size copy. ?<name>map= names another for comparison (dev only).
  const url = (import.meta.env.DEV && new URLSearchParams(location.search).get(one.area.name + 'map'))
    || one.files['./area-light/' + one.area.name + (tier === 'high' ? '-light.webp' : '-light-1024.webp')]
  return one.pending = sceneImage(url).then(image => {
    one.map.dispose()
    one.map.image = image
    one.map.needsUpdate = true
  }).catch(() => { one.wanted = false }).finally(() => { one.pending = undefined })
}

const label = (mesh: T.Object3D) => {
  for (let p: T.Object3D | null = mesh; p; p = p.parent) if (p.userData.doc || p.userData.furnishing) return String(p.userData.doc ?? p.userData.furnishing)
  return mesh.name
}

// The same triangles with only the corners they use.
function subset(source: T.BufferGeometry, picked: number[]) {
  const seen = new Map<number, number>(), from: number[] = []
  const index = picked.map(old => {
    let made = seen.get(old)
    if (made === undefined) { seen.set(old, made = from.length); from.push(old) }
    return made
  })
  const geometry = new T.BufferGeometry()
  for (const [name, attribute] of Object.entries(source.attributes)) {
    const size = attribute.itemSize, values = new Float32Array(from.length * size)
    for (const [to, old] of from.entries()) for (let c = 0; c < size; c++) values[to * size + c] = attribute.getComponent(old, c)
    geometry.setAttribute(name, new T.BufferAttribute(values, size))
  }
  geometry.setIndex(index)
  geometry.userData = { ...source.userData }
  return geometry
}

// A pavement or a long pipe reaches far past a wide place. Split such a mesh, the part inside becoming its neighbour.
function cutOut(roots: T.Object3D[], area: Area) {
  const boxes = area.inside.map(box => box.clone().expandByScalar(.12))
  const long: T.Mesh[] = [], bounds = new T.Box3(), v = new T.Vector3()
  for (const root of roots) {
    root.updateWorldMatrix(true, true)
    root.traverse(o => {
      const mesh = o as T.Mesh
      if (!mesh.isMesh || Array.isArray(mesh.material) || mesh.material.transparent || (mesh.material as T.MeshBasicMaterial).isMeshBasicMaterial) return
      if ((mesh as T.SkinnedMesh).isSkinnedMesh || (mesh as T.InstancedMesh).isInstancedMesh || mesh.children.length || area.skip?.test(label(mesh))) return
      for (let p: T.Object3D | null = mesh; p; p = p.parent) if (p.userData.live) return
      bounds.setFromObject(mesh)
      if (boxes.some(box => box.intersectsBox(bounds)) && !boxes.some(box => box.containsBox(bounds))) long.push(mesh)
    })
  }
  for (const mesh of long) {
    const g = mesh.geometry, p = g.attributes.position, count = g.index ? g.index.count : p.count
    const within: number[] = [], without: number[] = []
    for (let i = 0; i < count; i += 3) {
      const three = [0, 1, 2].map(k => g.index ? g.index.getX(i + k) : i + k)
      const held = three.every(n => {
        v.fromBufferAttribute(p, n).applyMatrix4(mesh.matrixWorld)
        return boxes.some(box => box.containsPoint(v))
      })
      ;(held ? within : without).push(...three)
    }
    if (!within.length) continue
    const piece = new T.Mesh(subset(g, within), mesh.material)
    piece.position.copy(mesh.position)
    piece.quaternion.copy(mesh.quaternion)
    piece.scale.copy(mesh.scale)
    piece.matrix.copy(mesh.matrix)
    piece.matrixAutoUpdate = mesh.matrixAutoUpdate
    piece.userData = { ...mesh.userData }
    piece.castShadow = mesh.castShadow
    piece.receiveShadow = mesh.receiveShadow
    piece.renderOrder = mesh.renderOrder
    mesh.geometry = subset(g, without)
    mesh.parent!.add(piece)
    piece.updateWorldMatrix(false, false)
  }
}

// The meshes of a place and, around it, what shades it or shines into it.
function survey(roots: T.Object3D[], area: Area) {
  const near = area.inside.map(box => box.clone().expandByScalar(1.2)), kept = area.inside.map(box => box.clone().expandByScalar(.12))
  const found: { mesh: T.Mesh, receives: boolean, shines: boolean }[] = []
  const bounds = new T.Box3(), centre = new T.Vector3(), size = new T.Vector3()
  function visit(object: T.Object3D) {
    // Moving things neither take nor throw a fixed shadow.
    if (object.userData.live || object.userData.excludeFromBake && !object.userData.lampFitting || !object.visible) return
    object.children.forEach(visit)
    const mesh = object as T.Mesh
    if (!mesh.isMesh || (mesh as T.SkinnedMesh).isSkinnedMesh || (mesh as T.InstancedMesh).isInstancedMesh) return
    bounds.setFromObject(mesh)
    if (!near.some(box => box.intersectsBox(bounds))) return
    const materials = [mesh.material].flat() as T.MeshStandardMaterial[]
    if (materials.some(m => !m.visible || m.transparent || m.alphaTest)) return
    bounds.getCenter(centre)
    const basic = materials.some(m => (m as T.Material as T.MeshBasicMaterial).isMeshBasicMaterial)
    const shines = basic && (area.open ? brightness(materials[0]) > .2 : area.lamps.some(at => centre.distanceTo(at) < .12))
    if (basic && !shines) return
    found.push({ mesh, shines, receives: !basic && materials.every(m => m.isMeshStandardMaterial || (m as T.Material as T.MeshLambertMaterial).isMeshLambertMaterial || (m as T.Material as T.MeshPhongMaterial).isMeshPhongMaterial) && !area.skip?.test(label(mesh)) && !(area.tiny && Math.max(...bounds.getSize(size).toArray()) < area.tiny) && kept.some(box => box.containsBox(bounds)) && !area.apart.some(box => box.containsPoint(centre)) })
  }
  for (const root of roots) {
    root.updateWorldMatrix(true, true)
    visit(root)
  }
  return found
}

// The world position of every triangle corner.
function corners(mesh: T.Mesh) {
  const g = mesh.geometry, p = g.attributes.position, index = g.index
  const count = index ? index.count : p.count
  const out = new Float32Array(count * 3), v = new T.Vector3()
  for (let i = 0; i < count; i++) v.fromBufferAttribute(p, index ? index.getX(i) : i).applyMatrix4(mesh.matrixWorld).toArray(out, i * 3)
  return out
}

function name(points: Float32Array) {
  let a = 2166136261, b = 5381
  for (let i = 0; i < points.length; i++) {
    const n = Math.round(points[i] * 500)
    a = Math.imul(a ^ n, 16777619)
    b = Math.imul(b, 33) + n | 0
  }
  return points.length / 3 + ':' + (a >>> 0).toString(36) + (b >>> 0).toString(36)
}

const base64 = (data: Float32Array) => {
  const bytes = new Uint8Array(data.buffer)
  let text = ''
  for (let i = 0; i < bytes.length; i += 32768) text += String.fromCharCode(...bytes.subarray(i, i + 32768))
  return btoa(text)
}

// The colour a finish throws back: its own, times the average of its picture.
function colourOf(m: T.MeshStandardMaterial) {
  const colour = m.color ? m.color.clone() : new T.Color('#808080')
  const image = m.map?.image as any
  if (image?.width) {
    const small = document.createElement('canvas')
    small.width = small.height = 16
    const context = small.getContext('2d', { willReadFrequently: true })!
    if (image.data) {
      const full = document.createElement('canvas')
      full.width = image.width; full.height = image.height
      const channels = image.data.length / image.width / image.height
      if (channels === 4) {
        full.getContext('2d')!.putImageData(new ImageData(new Uint8ClampedArray(image.data), image.width, image.height), 0, 0)
        context.drawImage(full, 0, 0, 16, 16)
      }
    } else context.drawImage(image, 0, 0, 16, 16)
    const { data } = context.getImageData(0, 0, 16, 16), sum = [0, 0, 0]
    let weight = 0
    for (let i = 0; i < data.length; i += 4) {
      const alpha = data[i + 3] / 255
      for (let c = 0; c < 3; c++) sum[c] += data[i + c] * alpha
      weight += alpha
    }
    if (weight) colour.multiply(new T.Color().setRGB(sum[0] / weight / 255, sum[1] / weight / 255, sum[2] / weight / 255, T.SRGBColorSpace))
  }
  return colour.toArray()
}

const brightness = (m: T.MeshStandardMaterial) => {
  const [r, g, b] = colourOf(m)
  return Math.max(r, g, b)
}

// The lamps of the game that stand in or beside a place.
function shining(roots: T.Object3D[], area: Area) {
  const near = area.inside.map(box => box.clone().expandByScalar(1)), at = new T.Vector3()
  const lamps = area.open!.more.map(one => ({ at: one.at.toArray(), colour: new T.Color(one.colour).toArray(), power: one.power }))
  const seen = new Set<T.Object3D>()
  for (const root of roots) root.traverse(o => {
    const light = o as T.PointLight
    if (!light.isPointLight && !(light as T.Light as T.SpotLight).isSpotLight || seen.has(light) || !light.intensity) return
    seen.add(light)
    light.getWorldPosition(at)
    if (near.some(box => box.containsPoint(at))) lamps.push({ at: at.toArray(), colour: light.color.toArray(), power: light.intensity })
  })
  return lamps
}

type Part = { table: number, code: number, corners: number, unique: number }

// The same triangles in the same order with a second set of places, a corner split only where the map is cut.
function mapped(source: T.BufferGeometry, data: Uint32Array, part: Part) {
  const index = source.index, seen = new Map<number, number>(), from: number[] = [], place: number[] = []
  const corner = new Uint32Array(part.corners)
  for (let i = 0, next = 0; i < part.corners; i++) {
    const code = data[part.code + i], at = next - code
    if (!code) next++
    const old = index ? index.getX(i) : i, key = old * part.unique + at
    let made = seen.get(key)
    if (made === undefined) {
      seen.set(key, made = from.length)
      from.push(old)
      place.push(data[part.table + at])
    }
    corner[i] = made
  }
  const geometry = new T.BufferGeometry()
  for (const [name, attribute] of Object.entries(source.attributes)) {
    if (name === 'uv1') continue
    const size = attribute.itemSize, values = new Float32Array(from.length * size)
    for (const [to, old] of from.entries()) for (let c = 0; c < size; c++) values[to * size + c] = attribute.getComponent(old, c)
    geometry.setAttribute(name, new T.BufferAttribute(values, size))
  }
  const uv = new Float32Array(from.length * 2)
  for (const [i, packed] of place.entries()) {
    uv[i * 2] = (packed & 65535) / 65535
    uv[i * 2 + 1] = (packed >>> 16) / 65535
  }
  geometry.setAttribute('uv1', new T.BufferAttribute(uv, 2))
  geometry.setIndex(new T.BufferAttribute(from.length > 65535 ? corner : Uint16Array.from(corner), 1))
  for (const group of source.groups) geometry.addGroup(group.start, group.count, group.materialIndex)
  geometry.userData = { ...source.userData }
  return geometry
}

// Call once, after everything in these places has been built and before its meshes are merged.
export function applyAreaLight(areas: Area[], ...roots: T.Object3D[]) {
  const wanted = exporting()
  if (wanted) {
    const area = areas.find(one => one.name === wanted)
    if (!area) return
    // Cut as the game will: the places listed before this one cut first.
    for (const one of areas.slice(0, areas.indexOf(area) + 1)) if (one.cut) cutOut(roots, one)
    const parts = survey(roots, area).map(({ mesh, receives, shines }) => {
      const points = corners(mesh), m = [mesh.material].flat()[0] as T.MeshStandardMaterial
      const colour = colourOf(m)
      return { id: name(points), receives, shines, points: base64(points), colour,
        metal: m.metalness > .6, rough: m.roughness ?? .8, label: label(mesh),
        // A lamp's own tube is warm white, at its own size and place: its length is what softens the shadows.
        glow: shines ? area.open ? [...colour, area.open.glow] : [1, .87, .66, 60] : undefined }
    })
    ;(window as any).__areaData = { parts, lamps: area.open ? shining(roots, area) : [], sky: area.open?.sky ?? [.05, .065, .09] }
    return
  }
  for (const area of areas) areaChanges[area.name] = { baked: false, missed: {}, gone: 0 }
  // In the order listed, which is the order the bake cut them in. Their files arrive in any order.
  for (const listed of areas) {
    const one = loaded.find(one => one.area.name === listed.name)
    if (!one) continue
    const { area, info, places: data, map } = one
    if (area.cut) cutOut(roots, area)
    const parts = new Map<string, Part>()
    let table = 0, code = info.meshes.reduce((n, [, , unique]) => n + unique, 0)
    for (const [id, corners, unique] of info.meshes) {
      parts.set(id, { table, code, corners, unique })
      table += unique
      code += corners
    }
    const finished = new Map<T.Material, T.Material>()
    const finish = (source: T.Material) => {
      let material = finished.get(source)
      if (!material) finished.set(source, material = bakedFinish(source, map, info.scale * (area.strength ?? strength)))
      return material
    }
    const missed: Record<string, number> = {}
    const met = new Set<Part>()
    for (const { mesh, receives } of survey(roots, area)) {
      if (!receives) continue
      const part = parts.get(name(corners(mesh)))
      if (part) met.add(part)
      // Where two places meet, the first one's map stays.
      if (mesh.userData.areaLit) continue
      if (!part) { missed[label(mesh)] = (missed[label(mesh)] ?? 0) + 1; continue }
      mesh.geometry = mapped(mesh.geometry, data, part)
      mesh.material = Array.isArray(mesh.material) ? mesh.material.map(finish) : finish(mesh.material)
      mesh.userData.areaLit = true
    }
    // The tables are done with, and a phone needs the room.
    one.places = new Uint32Array(0)
    info.meshes = []
    areaChanges[area.name] = { baked: true, missed, gone: parts.size - met.size }
    const count = Object.values(missed).reduce((sum, n) => sum + n, 0)
    if (count) console.warn('The ' + area.name + ' light bake is out of date for ' + count + ' meshes. Run npm run bake:area -- ' + area.name)
  }
}

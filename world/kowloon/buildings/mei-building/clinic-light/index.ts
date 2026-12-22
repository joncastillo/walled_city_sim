// The acupuncture clinic's own path-traced light map, for the walls, floor, ceiling and everything standing in it.
// Made by tools-project/bake-clinic.mjs (npm run bake:clinic), which exports the room as the game builds it. A mesh
// is matched by the shape and place of its triangles, so a part changed since the bake just keeps its live light
// until the next bake. Lamp switching scales the baked light with everything else (switching.ts).
// Compare with ?clinic=off (this map only) or ?bake=off (every light map).
import * as T from 'three'
import { bakedFinish } from '../../../../../engine/lighting/surface-bake'
import { sceneTexture } from '../../../../../engine/scene-image'
import { tier, lightGraphics } from '../../../../../engine/quality'
import { floorPlan, rect } from '../layout'
import { floorY, toilets } from '../plan'
import { fittedLamps } from '../lights'

const files = import.meta.glob<string>('./*.{webp,bin}', { eager: true, query: '?url', import: 'default' })
const infos = import.meta.glob<{ scale: number, meshes: [string, number, number][] }>('./clinic-light.json', { eager: true, import: 'default' })
// How strongly the map is drawn, set by eye against the game's exposure. ?clinicstrength= tries another (dev only).
let strength = 5
let map: T.Texture | undefined, places: Uint32Array | undefined

const exporting = () => import.meta.env.DEV && !!(window as any).__clinicExport

export async function loadClinicLight() {
  const query = new URLSearchParams(location.search)
  if (query.get('bake') === 'off' || query.get('clinic') === 'off' || exporting() || !infos['./clinic-light.json']) return
  if (import.meta.env.DEV) strength = Number(query.get('clinicstrength')) || strength
  // Phones and middling cards take the half size copy. ?clinicmap= names another for comparison (dev only).
  const url = (import.meta.env.DEV && query.get('clinicmap')) || files[tier === 'high' ? './clinic-light.webp' : './clinic-light-1024.webp']
  const unpacked = fetch(files['./clinic-light.bin']).then(r => new Response(r.body!.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer())
  const [texture, bytes] = await Promise.all([sceneTexture(url), unpacked])
  texture.colorSpace = T.SRGBColorSpace
  texture.generateMipmaps = false
  texture.minFilter = T.LinearFilter
  texture.channel = 1
  // Do not let the phone texture cap shrink the copy that is already small.
  texture.userData.keepSize = !lightGraphics
  map = texture
  places = new Uint32Array(bytes)
}

function room() {
  const clinic = floorPlan(1).find(p => p.name === 'Acupuncture clinic')!, a = rect(clinic)
  return new T.Box3(new T.Vector3(a.west, floorY(1), a.north), new T.Vector3(a.east, floorY(2) - .2, a.south))
}

// The meshes of the clinic and, around it, what shades it or shines into it.
function survey(root: T.Object3D) {
  const inside = room(), near = inside.clone().expandByScalar(1.2), kept = inside.clone().expandByScalar(.12)
  // The washroom has its own bulb and switch, so it keeps its own light.
  const wc = toilets[1], washroom = new T.Box3(
    new T.Vector3(wc.west - .08, inside.min.y - .2, wc.north + .02), new T.Vector3(wc.east - .02, inside.max.y + .2, wc.south + .2))
  const lamp = fittedLamps().find(one => one.place === 'room' && inside.containsPoint(new T.Vector3(...one.at)))!
  const found: { mesh: T.Mesh, receives: boolean, shines: boolean }[] = []
  const bounds = new T.Box3(), centre = new T.Vector3()
  root.updateMatrixWorld(true)
  function visit(object: T.Object3D) {
    // Moving things neither take nor throw a fixed shadow.
    if (object.userData.live || object.userData.excludeFromBake && !object.userData.lampFitting || !object.visible) return
    object.children.forEach(visit)
    const mesh = object as T.Mesh
    if (!mesh.isMesh || (mesh as T.SkinnedMesh).isSkinnedMesh || (mesh as T.InstancedMesh).isInstancedMesh) return
    bounds.setFromObject(mesh)
    if (!bounds.intersectsBox(near)) return
    const materials = [mesh.material].flat() as T.MeshStandardMaterial[]
    if (materials.some(m => !m.visible || m.transparent || m.alphaTest)) return
    bounds.getCenter(centre)
    const basic = materials.some(m => (m as T.Material as T.MeshBasicMaterial).isMeshBasicMaterial)
    const shines = basic && centre.distanceTo(new T.Vector3(...lamp.at)) < .12
    if (basic && !shines) return
    found.push({ mesh, shines, receives: !basic && kept.containsBox(bounds) && !washroom.containsPoint(centre) })
  }
  visit(root)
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

// Call once, after the building is furnished and before its meshes are merged.
export function applyClinicLight(root: T.Object3D) {
  if (exporting()) {
    ;(window as any).__clinicData = survey(root).map(({ mesh, receives, shines }) => {
      const points = corners(mesh), m = [mesh.material].flat()[0] as T.MeshStandardMaterial
      return { id: name(points), receives, shines, points: base64(points), colour: colourOf(m),
        metal: m.metalness > .6, rough: m.roughness ?? .8, label: mesh.userData.doc ?? mesh.parent?.userData.furnishing ?? mesh.name }
    })
    return
  }
  const info = infos['./clinic-light.json']
  if (!map || !places || !info) return
  const data = places, parts = new Map<string, Part>()
  let table = 0, code = info.meshes.reduce((n, [, , unique]) => n + unique, 0)
  for (const [id, corners, unique] of info.meshes) {
    parts.set(id, { table, code, corners, unique })
    table += unique
    code += corners
  }
  const finished = new Map<T.Material, T.Material>()
  const finish = (source: T.Material) => {
    let material = finished.get(source)
    if (!material) finished.set(source, material = bakedFinish(source, map!, info.scale * strength))
    return material
  }
  let missed = 0
  for (const { mesh, receives } of survey(root)) {
    if (!receives) continue
    const part = parts.get(name(corners(mesh)))
    if (!part) { missed++; continue }
    mesh.geometry = mapped(mesh.geometry, data, part)
    mesh.material = Array.isArray(mesh.material) ? mesh.material.map(finish) : finish(mesh.material)
  }
  if (missed) console.warn('Clinic light bake is out of date for ' + missed + ' meshes. Run npm run bake:clinic.')
}

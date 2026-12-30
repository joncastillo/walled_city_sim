import * as T from 'three'
import type { Stand } from './spots'
import type { Panel } from '../batch-visibility'
import { pack } from './pack'
import { piecesOf } from './pieces'
import { stillsOf, type Still } from './still'
import { weigh } from '../areas'
import { far, type Contents, type ReadyPicture } from './format'
import { takeAlive } from './alive'
import { pressed, previewPicture } from './pictures'
import type { Listed, WalkFootprint, World } from './index'
import type { Tier } from '../quality'

// Writes all that was built into files: lamps and still things. tools/make-ready.mjs opens the finished game
// with ?make, calls this and saves the files beside the game. 'kept' stay whole and keep their names, as the game moves
// them by itself.
export async function make(roots: T.Object3D[], walls: Panel[], notes: unknown, spots: Stand[], kept: T.Object3D[],
  said?: (text: string) => void, tier: Tier = 'low', writeFile?: (name: string, file: Blob, digest: string) => Promise<void>, walkSolids?: Record<string, WalkFootprint[][]>) {
  const alive = takeAlive(weigh), whole = new T.Group()
  for (const one of kept) whole.attach(one)
  const lamps = new T.Group(), left = new Map<string, number>(), lost = new Set<string>()
  const missed = (what: string) => { left.set(what, (left.get(what) ?? 0) + 1) }
  const phone = tier === 'low', pictureLimit = phone ? far : tier === 'mid' ? 1024 : Infinity
  said?.('collecting static meshes and lamps')
  const collect = (root: T.Object3D) => stillsOf(root, one => {
    if (one instanceof T.PointLight || one instanceof T.SpotLight) lamps.add(lamp(one))
    else missed(one.type)
  })
  const stills: Still[] = []
  if (phone) {
    for (const root of roots) for (const still of collect(root)) stills.push(still)
  } else {
    while (roots.length) {
      const root = roots.shift()!
      for (const still of collect(root)) stills.push(still)
      root.removeFromParent()
    }
  }
  const heavy = weights(stills)
  if (phone) said?.('matching texture copies')
  const { pieces, pictures, odd, found } = await piecesOf(stills, spots, said, phone)
  const stillCount = stills.length
  if (!phone) stills.length = 0
  for (const [type, count] of odd) left.set(type, count)

  const files = new Map<string, Blob>()
  async function save(file: Blob, suffix = '') {
    const sum = new Uint8Array(await crypto.subtle.digest('SHA-256', await file.arrayBuffer()))
    const digest = Array.from(sum, one => one.toString(16).padStart(2, '0')).join('')
    const hash = digest.slice(0, 16)
    const name = (phone ? hash : tier + '-' + hash) + suffix
    if (writeFile) await writeFile(name, file, digest)
    else files.set(name, file)
    return name
  }
  const textureFiles = new Set<string>(), savedPictures = new Map<string, Promise<ReadyPicture | undefined>>()
  const previews: Record<string, string> = {}
  async function writePicture(source: T.Source, hash: string): Promise<ReadyPicture | undefined> {
    const file = await pressed(source, 'lossless')
    if (!file) return
    const ready = await save(file, '.png')
    textureFiles.add(ready)
    if (Math.max(source.data.width, source.data.height) > far * 2) {
      const preview = await save(await previewPicture(file, far), '.png')
      previews[ready] = preview
      textureFiles.add(preview)
    }
    return { hash, ready, size: [source.data.width, source.data.height] }
  }
  function sharePicture(source: T.Source, hash: string) {
    let found = savedPictures.get(hash)
    if (!found) savedPictures.set(hash, found = writePicture(source, hash))
    return found
  }
  async function write(root: T.Object3D) {
    const { file, contents, left: out, notes: said } = await pack(root, phone ? undefined : 'lossless', phone ? undefined : sharePicture)
    for (const why of out.values()) missed(why)
    for (const note of said) lost.add(note)
    const pixels = contents.pictures.reduce((sum, picture) => {
      if (!('ready' in picture)) return sum
      const limit = Math.min(1, pictureLimit / Math.max(...picture.size))
      return sum + picture.size[0] * picture.size[1] * limit ** 2 * 4
    }, 0)
    return { name: await save(file), mb: (file.size - spared(contents, pictureLimit) + pixels) / 2 ** 20, meshes: contents.nodes.length - 1 }
  }
  const listed: Listed[] = [], rough: Int16Array[] = []
  for (const { root, box, seen, boxes } of pieces()) {
    rough.push(boxes)
    const { name, mb, meshes } = await write(root)
    listed.push({ file: name, mb: round(mb), box: [...box.min.toArray(), ...box.max.toArray()].map(round), meshes, seen: ranges(seen),
      boxes: boxes.length / 8 })
  }
  const world: World = {
    tier, notes, spots: spots.flatMap(({ x, y, z }) => [x, y, z].map(round)),
    lamps: (await write(lamps)).name, kept: (await write(whole)).name, alive, pieces: listed,
    blocks: await save(new Blob(rough as BlobPart[])),
    walkSolids,
    walls: walls.map(({ axis, bounds, area }) => [axis, area, ...bounds.min.toArray(), ...bounds.max.toArray()]),
  }
  if (!phone) {
    world.textures = [...textureFiles].sort()
    world.previews = previews
  }
  const report = { ...found, stills: stillCount, lamps: lamps.children.length,
    alive: alive.map(({ name, mb }) => name + ' ' + round(mb)), heavy, pictures,
    boxes: rough.reduce((sum, list) => sum + list.length / 8, 0),
    left: Object.fromEntries(left), notes: [...lost] }
  return { world, files, report }
}
// Bytes of the paintings that a phone mostly does not unpack, or they would take the room of things that it could show.
const spared = ({ pictures }: Contents, limit: number) => [...new Set(pictures)].reduce((sum, one) =>
  'bytes' in one ? sum + one.bytes * (1 - Math.min(1, (limit / Math.max(...one.size)) ** 2)) : sum, 0)

// 1, 2, 3, 7 is kept as 1, 3, 7, 1: where a run starts and how long it is.
function ranges(list: number[]) {
  const out: number[] = []
  for (const [i, one] of list.entries()) if (i && list[i - 1] === one - 1) out[out.length - 1]++
    else out.push(one, 1)
  return out
}
const round = (value: number) => Math.round(value * 100) / 100

// A lamp where it hangs, without the code that makes it flicker.
function lamp(from: T.PointLight | T.SpotLight) {
  const one = from instanceof T.SpotLight ? new T.SpotLight() : new T.PointLight()
  one.color.copy(from.color)
  Object.assign(one, { intensity: from.intensity, distance: from.distance, decay: from.decay })
  if (one instanceof T.SpotLight && from instanceof T.SpotLight) Object.assign(one, { angle: from.angle, penumbra: from.penumbra })
  from.getWorldPosition(one.position)
  const plain = Object.entries(from.userData).filter(([, value]) => typeof value !== 'function' && typeof value !== 'object')
  one.userData = Object.fromEntries(plain)
  return one
}

// The names that weigh most: megabytes, thousands of triangles, and how many there are of each.
function weights(stills: Still[]) {
  const sums = new Map<string, [mb: number, thousands: number, count: number]>()
  for (const { shape, names } of stills) {
    const faces = shape.index!.count / 3
    const each = Object.values(shape.attributes).reduce((sum, list) => sum + list.array.length * 2, faces * 6)
    let from = 0
    for (const { id = '?', end } of names) {
      const sum = sums.get(id) ?? [0, 0, 0], share = (end - from) / faces
      sums.set(id, [sum[0] + each * share / 2 ** 20, sum[1] + (end - from) / 1000, sum[2] + 1])
      from = end
    }
  }
  return [...sums].sort((a, b) => b[1][0] - a[1][0]).slice(0, 40).map(([id, sum]) => id + ' ' + sum.map(Math.round).join(' '))
}

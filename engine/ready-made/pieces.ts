import * as T from 'three'
import { mergeStatic } from '../static-batch'
import { packBatchPositions, releaseGeometry } from '../release-geometry'
import { finishName } from './finishes'
import { finishSharer, type Shared } from './same-finish'
import { samePictures } from './pictures'
import type { Stand } from './spots'
import { divide } from './divide'
import { bytesOf, partsOf, type Part } from './parts'
import { lookAround, type Sight } from './sight'
import type { Still } from './still'
import { roughOf, writeBoxes } from './rough'
import { nearest, trimmer, type Trimmed } from './trim'

// Cuts still shapes into pieces of the world by where they are seen from, and merges each piece as far as it goes.
export type Piece = { root: T.Group, box: T.Box3, seen: number[], boxes: Int16Array }

export async function piecesOf(stills: Still[], spots: Stand[], said?: (text: string) => void, compact = true) {
  const pictures = await samePictures(new Set(stills.map(still => still.material))), share = finishSharer()
  const odd = new Map<string, number>()
  const parts = stills.filter(({ material, shape }) => {
    if (!shape.index!.count) return false
    if (finishName(material)) return true
    odd.set(material.type, (odd.get(material.type) ?? 0) + 1)
    return false
  }).flatMap(partsOf)
  said?.(parts.length + ' parts')
  const sight = await lookAround(parts, spots, said)
  const unseen = parts.filter((_, i) => !sight.seen[i].length)
  if (!compact) placeUnseen(sight, spots)
  const groups = divide(sight, spots.length)
  // Where not everything fits, the pieces that fill the most of the picture for their size come first.
  const sum = (group: number[], of: (i: number) => number) => group.reduce((all, i) => all + of(i), 0)
  const worth = new Map(groups.map(group => [group, sum(group, i => sight.share[i]) / sum(group, i => bytesOf(parts[i]))]))
  groups.sort((a, b) => worth.get(b)! - worth.get(a)!)
  said?.(groups.length + ' pieces')
  const weigh = (list: Part[]) => Math.round(list.reduce((sum, part) => sum + bytesOf(part), 0) / 2 ** 20)
  const away = nearest(sight, spots), trim = await trimmer(compact ? undefined : true), triangles = { before: 0, after: 0 }
  const found = { spots: spots.length, parts: parts.length, unseen: unseen.length,
    triangles, mb: weigh(parts), unseenMb: weigh(unseen) }
  function* pieces(): Generator<Piece> {
    for (const group of groups) {
      const all = new Set<number>()
      for (const i of group) for (const [w, bits] of sight.seen[i].entries())
        for (let s = 0; s < 32; s++) if (bits >>> s & 1) all.add(w * 32 + s)
      const list = group.map(i => parts[i]), shapes = group.map(i => trim(parts[i], away[i]))
      for (const [i, { ends }] of shapes.entries()) {
        triangles.before += list[i].faces.length
        triangles.after += ends.at(-1) ?? 0
      }
      yield { ...merged(list, shapes, share, compact), boxes: writeBoxes(roughOf(list)), seen: [...all].sort((a, b) => a - b) }
    }
  }
  return { pieces, pictures, odd, found }
}

// Keep details the sampled camera positions missed. The closest route position will ask for them.
function placeUnseen({ parts, seen, words }: Sight, spots: Stand[]) {
  if (!spots.length) return
  for (const [index, { middle }] of parts.entries()) {
    if (seen[index].length) continue
    let nearest = 0, least = Infinity
    for (const [i, at] of spots.entries()) {
      const distance = (at.x - middle.x) ** 2 + (at.y + 1.5 - middle.y) ** 2 + (at.z - middle.z) ** 2
      if (distance < least) { nearest = i; least = distance }
    }
    const bits = seen[index] = new Uint32Array(words)
    bits[nearest >> 5] |= 1 << (nearest & 31)
  }
}

function merged(parts: Part[], trimmed: Trimmed[], share: (material: T.Material) => Shared, compact: boolean) {
  type Bucket = Shared & { shapes: T.BufferGeometry[], colours: (T.Color | undefined)[], parts: Part[], ends: number[][] }
  const buckets = new Map<string, Bucket>(), root = new T.Group(), box = new T.Box3()
  for (const [i, part] of parts.entries()) {
    const { still } = part, shared = share(still.material), { shape, ends } = trimmed[i]
    if (!shape.index!.count) continue
    if (!(still.material as T.MeshStandardMaterial).vertexColors) shape.deleteAttribute('color')
    else if (!shape.attributes.color) paint(shape, new T.Color(1, 1, 1))
    const lists = Object.keys(shape.attributes).sort().map(name => name + shape.attributes[name].itemSize).join()
    // See-through things are sorted by distance, each by itself.
    const alone = still.material.transparent ? buckets.size : ''
    const key = [(shared.white ?? shared.material).uuid, lists, still.cast, still.receive, still.order, still.layers, alone].join()
    let bucket = buckets.get(key)
    if (!bucket) buckets.set(key, bucket = { ...shared, shapes: [], colours: [], parts: [], ends: [] })
    bucket.shapes.push(shape)
    bucket.colours.push(shared.colour)
    bucket.parts.push(part)
    bucket.ends.push(ends)
  }
  for (const { material, white, shapes, colours, parts: from, ends } of buckets.values()) {
    const mixed = white && colours.some(colour => !colour!.equals(colours[0]!))
    if (mixed) shapes.forEach((shape, i) => paint(shape, colours[i]!))
    const mesh = new T.Mesh(mergeStatic(shapes), mixed ? white : material), { cast, receive, order, layers } = from[0].still
    mesh.castShadow = cast
    mesh.receiveShadow = receive
    mesh.renderOrder = order
    mesh.layers.mask = layers
    mesh.userData.docs = names(from, shapes, ends)
    mesh.userData.partsOwner = mesh.uuid
    mesh.geometry.computeBoundingBox()
    box.union(mesh.geometry.boundingBox!)
    root.add(mesh)
    if (compact) packBatchPositions(mesh)
    mesh.matrixAutoUpdate = false
  }
  if (compact) releaseGeometry(root, true, true)
  return { root, box }
}

function paint(shape: T.BufferGeometry, colour: T.Color) {
  const list = new Float32Array(shape.attributes.position.count * 3)
  for (let i = 0; i < list.length; i += 3) colour.toArray(list, i)
  shape.setAttribute('color', new T.BufferAttribute(list, 3))
}

// The names along the triangles of a merged shape (engine/tag.ts), and the middle of what each name stands for.
function names(parts: Part[], shapes: T.BufferGeometry[], ends: number[][]) {
  const out: [number, string | undefined, T.Vector3, string[] | undefined][] = [], at = new T.Vector3()
  let end = 0
  for (const [i, { still }] of parts.entries()) {
    const points = shapes[i].attributes.position, order = shapes[i].index!.array
    let from = 0
    for (const [n, name] of still.names.entries()) {
      let to = from
      const box = new T.Box3()
      while (to < ends[i][n]) {
        for (let k = 0; k < 3; k++) box.expandByPoint(at.fromBufferAttribute(points, order[to * 3 + k]))
        to++
      }
      if (to === from) continue
      const before = out.at(-1), middle = box.getCenter(new T.Vector3())
      if (name.id || name.references || before?.[1] || before?.[3] || !before) out.push([end + to, name.id, middle, name.references])
      else before[0] = end + to
      from = to
    }
    end += ends[i].at(-1) ?? 0
  }
  return out
}

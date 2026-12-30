import type { Object3D } from 'three'
import { docOf } from './tag.ts'

// What stands in a scene, by name: people, animals, objects and scenes. A builder calls 'describe' on what it
// makes. 'entities' then lists them for tools and for the running game, with the reference photographs each was
// made from. A mesh merged from many parts keeps a short record of each part, unless 'forgetParts' was called.
export type EntityKind = 'person' | 'animal' | 'object' | 'scene'
type Filter = EntityKind | 'character'
type Metadata = { kind: EntityKind, name: string, references?: string[] }
export type Entity = Metadata & { id: string, node?: Object3D, instance?: number }
type Part = Omit<Entity, 'node' | 'instance'>

// Every person built so far, so that conversations can find who is near without walking the whole scene.
export const people = new Set<Object3D>()

function together(one: Object3D) {
  const kind = one.userData.entity?.kind
  return kind === 'person' || kind === 'animal' || one.userData.drawTogether
}

// Prefer the person to the larger crew or street group that contains them.
export function drawingRoot(node: Object3D) {
  for (let one: Object3D | null = node; one; one = one.parent) if (together(one)) return one
}

// Parts that need to draw together, including props attached to a person or a live streamed crew.
export function drawingGroup(node: Object3D) {
  let protectedArea = false
  for (let one: Object3D | null = node; one; one = one.parent) {
    if (together(one)) return 'together'
    if (one.userData.keepDrawn) protectedArea = true
  }
  return protectedArea ? 'structure' : 'ordinary'
}

export function drawsTogether(node: Object3D) {
  return drawingGroup(node) !== 'ordinary'
}

export function describe(node: Object3D, kind: EntityKind, name: string, references?: string[]) {
  if (kind === 'person') people.add(node)
  node.userData.entity = { kind, name, references } satisfies Metadata
  if (kind === 'person' || kind === 'animal') node.userData.live = true
}

// A figure built from another one is described itself, and the body inside it is then no person of its own.
export function onlyBody(node: Object3D) {
  people.delete(node)
  delete node.userData.entity
  delete node.userData.live
}

export function identity(node: Object3D): Part {
  const own = node.userData.entity as Metadata | undefined
  let references = own?.references
  for (let p = node.parent; p && !references; p = p.parent) references = p.userData.entity?.references
  return { id: node.uuid, kind: own?.kind ?? (node.type === 'Scene' ? 'scene' : 'object'),
    name: own?.name || node.name || docOf(node) || node.type, references }
}

// Scene study scripts use the records of merged parts. Phone and full WebGPU
// loading can omit them. Picking still has its triangle ranges in tag.ts.
let keeping = true
export function forgetParts() { keeping = false }
export const keepsParts = () => keeping

// Keep only metadata for source meshes after a static bake, including earlier bakes.
export function bakedParts(node: Object3D): Part[] {
  if (!keeping) return []
  const parts = storedParts(node)
  return parts.length ? parts : [identity(node)]
}

// Three.js clones userData along with a mesh. Give the copied parts their own IDs.
export function storedParts(node: Object3D): Part[] {
  const parts: Part[] = node.userData.parts ?? []
  if (!parts.length || node.userData.partsOwner === node.uuid) return parts
  return parts.map(part => ({ ...part, id: node.uuid + '/' + part.id }))
}

export function* entities(root: Object3D, filter?: Filter): Generator<Entity> {
  const pending = [root]
  while (pending.length) {
    const node = pending.pop()!
    for (const child of node.children) pending.push(child)
    const kind: EntityKind = node.userData.entity?.kind ?? (node.type === 'Scene' ? 'scene' : 'object')
    if (!filter || filter === kind || (filter === 'character' && (kind === 'person' || kind === 'animal'))) {
      const info = identity(node)
      if (node.type === 'Mesh' && 'isInstancedMesh' in node && 'count' in node) {
        for (let i = 0; i < Number(node.count); i++)
          yield { ...info, id: info.id + '/' + i, node, instance: i }
      } else yield { ...info, node }
    }
    if (filter !== 'character' && filter !== 'animal' && filter !== 'person') {
      for (const part of storedParts(node)) if (!filter || filter === part.kind) yield part
    }
  }
}

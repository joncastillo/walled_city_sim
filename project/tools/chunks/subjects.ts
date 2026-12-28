import { docOf, docParts } from '../../../engine/tag.ts'
import type { Mesh } from 'three'
import type { Piece } from './merge.ts'

// An optional index into the existing public catalogue. Do not include paths to evidence or other authoring metadata.
type Caption = { title: string, triggered: { text: string }[], narrations: { text: string }[] }
export type Narration = (id: string) => Caption | undefined
export type Subjects = string | ReturnType<typeof docParts>
export const subjectsOf = (mesh: Mesh): Subjects => docParts(mesh) ?? docOf(mesh)
export type Subject = { id: string, title?: string, caption?: string }

export function catalogue(read?: Narration) {
  const ids = new Map<string, number>(), objects: Subject[] = []
  function number(id: string) {
    const found = ids.get(id)
    if (found !== undefined) return found
    const item = read?.(id)
    const words = item && [...item.triggered, ...item.narrations].map(line => line.text)
    const caption = words?.length ? [...new Set(words)].join('\n\n') : undefined
    const index = objects.push({ id, title: item?.title, caption }) - 1
    ids.set(id, index)
    return index
  }
  return { number, objects }
}

// Each triple records the first collision face, the one past the last, and the catalogue entry.
// Count the same faces as ChunkMesh::Describe and GetPhysicsTriMeshData, in material order.
export function faceIndex(number: (id: string) => number) {
  const ranges: number[] = []
  let face = 0
  function add(pieces: Piece[], corners: Uint32Array) {
    let offset = 0
    for (const { start, count, subjects } of pieces) {
      const from = start / 3, until = from + count / 3
      let at = from
      function span(end: number, id?: string) {
        const first = face
        const stop = offset + (end - at) * 3
        for (; offset < stop; offset += 3) {
          const a = corners[offset], b = corners[offset + 1], c = corners[offset + 2]
          if (a !== b && b !== c && c !== a) face++
        }
        at = end
        if (!id || first === face || !/^[a-zA-Z0-9][a-zA-Z0-9_./:-]{0,179}$/.test(id)) return
        const index = number(id)
        if (ranges.at(-1) === index && ranges.at(-2) === first) ranges[ranges.length - 2] = face
        else ranges.push(first, face, index)
      }
      if (Array.isArray(subjects)) {
        for (const [end, id] of subjects) {
          if (end > at && Number.isInteger(end)) span(Math.min(end, until), id)
          if (at === until) break
        }
      }
      if (at < until) span(until, typeof subjects === 'string' ? subjects : undefined)
    }
  }
  return { add, ranges }
}

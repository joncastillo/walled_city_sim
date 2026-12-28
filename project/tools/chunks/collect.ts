import * as T from 'three'
import { lookKey, lookOf, type Look } from './look.ts'
import { pictureId } from './pictures.ts'
import { subjectsOf } from './subjects.ts'
import type { Piece } from './merge.ts'

// Sorts everything that stands still in the scene into cubes of 'size' metres, and within a cube by look.
// People, animals and objects positioned while drawing are left out. The game's own 'live' mark is no guide to
// that: it means 'do not merge', and caged balconies and whole ready-made blocks carry it (2026-12-27).
export type Group = { look: Look, pieces: Piece[] }
export type Cell = { id: string, at: number[], groups: Map<string, Group>, triangles: number }
type Any = Record<string, any>

export function collect(root: T.Object3D, size: number, keep: (centre: T.Vector3) => boolean = () => true) {
  const cells = new Map<string, Cell>(), box = new T.Box3(), centre = new T.Vector3(), looks = new Map<T.Material, [Look, string] | null>()
  const tintedLooks = new Map<T.Material, [Look, string] | null>()
  function lookFor(material: T.Material, tinted: boolean) {
    const known = tinted ? tintedLooks : looks
    if (!known.has(material)) {
      const look = lookOf(material)
      if (look && tinted) look.vertexColors = true
      known.set(material, look ? [look, lookKey(look, pictureId)] : null)
    }
    return known.get(material)
  }
  function place(mesh: T.Mesh, matrix: T.Matrix4, tint?: T.Color) {
    const geometry = mesh.geometry, all = geometry.index ? geometry.index.count : geometry.attributes.position.count
    if (!geometry.boundingBox) geometry.computeBoundingBox()
    box.copy(geometry.boundingBox!).applyMatrix4(matrix).getCenter(centre)
    if (!keep(centre)) return
    const at = centre.toArray().map(v => Math.floor(v / size)), id = at.join('_')
    if (!cells.has(id)) cells.set(id, { id, at, groups: new Map(), triangles: 0 })
    const cell = cells.get(id)!, materials = [mesh.material].flat(), range = geometry.drawRange
    const subjects = subjectsOf(mesh)
    const spans = Array.isArray(mesh.material) && geometry.groups.length ? geometry.groups : [{ start: 0, count: all, materialIndex: 0 }]
    for (const span of spans) {
      const material = materials[span.materialIndex ?? 0]
      const found = material && lookFor(material, !!tint)
      if (!found) continue
      const start = Math.max(span.start, range.start), end = Math.min(span.start + span.count, range.start + range.count, all)
      const count = Math.floor((end - start) / 3) * 3
      if (count <= 0) continue
      if (!cell.groups.has(found[1])) cell.groups.set(found[1], { look: found[0], pieces: [] })
      cell.groups.get(found[1])!.pieces.push({ geometry, matrix, start, count, tint, subjects, vertexColors: material.vertexColors })
      cell.triangles += count / 3
    }
  }
  function walk(node: T.Object3D) {
    const kind = node.userData.entity?.kind
    const material = (node as T.Mesh).material
    const reflector = material && !Array.isArray(material) && (material.userData.chunkWaterTiles > 0 || material.userData.chunkMirror)
    // Browser reflectors can be hidden when dry or far away. The native client still needs their surfaces.
    if ((!node.visible && !reflector) || node.userData.movedInDraw || kind === 'person' || kind === 'animal') return
    const mesh = node as T.Mesh & Any
    if (mesh.isMesh && !mesh.isSkinnedMesh && mesh.geometry?.attributes.position) {
      if (!mesh.isInstancedMesh) place(mesh, mesh.matrixWorld)
      else for (let i = 0; i < mesh.count; i++) {
        const copy = new T.Matrix4()
        mesh.getMatrixAt(i, copy)
        const tint = mesh.instanceColor ? new T.Color() : undefined
        if (tint) mesh.getColorAt(i, tint)
        place(mesh, copy.premultiply(mesh.matrixWorld), tint)
      }
    }
    for (const child of node.children) walk(child)
  }
  root.updateMatrixWorld(true)
  walk(root)
  return cells
}

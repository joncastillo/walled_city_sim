import * as T from 'three'

// Name what an object is, so a tap on it can be narrated. See game/documentary/README.md.
export function tag<O extends T.Object3D>(object: O, id: string): O {
  object.userData.doc = id
  return object
}

// Tag everything a builder adds to a group. Inner tags win over outer ones.
export function about<R>(group: T.Object3D, id: string, build: () => R): R {
  const from = group.children.length
  const result = build()
  for (const child of group.children.slice(from)) child.userData.doc ??= id
  return result
}

// Triangle ranges keep the original objects addressable after static meshes are joined.
export type Subject = { id?: string, references?: string[], name?: string }
type Part = [end: number, id: string | undefined, center: T.Vector3, references?: string[], name?: string]

export function subjectOf(node: T.Object3D): Subject {
  const id = docOf(node)
  let name = node.name || undefined
  for (let p: T.Object3D | null = node; p; p = p.parent) {
    const entity = p.userData.entity
    if (entity?.kind === 'scene') break
    name ??= entity?.name
    if (entity?.references?.length) return { id, references: entity.references, name }
  }
  return { id, name }
}

export function docParts(node: T.Object3D): Part[] | undefined {
  return node.userData.docs
}

export function subjectAt(node: T.Object3D, face?: number): Subject {
  const part = face == null ? undefined : docParts(node)?.find(([end]) => face < end)
  return part ? { id: part[1], references: part[3], name: part[4] } : subjectOf(node)
}

export function docAt(object: T.Object3D, face?: number) {
  return subjectAt(object, face).id
}

// The geometry is already transformed into the destination frame. Older batches
// have several centres of their own, still in the source frame.
export function sourceParts(node: T.Mesh, transform: T.Matrix4) {
  const previous = docParts(node)
  if (!previous) return subjectOf(node)
  return previous.map(([end, id, center, refs, name]): Part =>
    [end, id, new T.Vector3().copy(center).applyMatrix4(transform), refs, name])
}

export function mergeSubjects(mesh: T.Mesh, geometry: T.BufferGeometry[], sources: ReturnType<typeof sourceParts>[]) {
  if (!sources.some(s => Array.isArray(s) || s.id || s.references || s.name)) return
  let offset = 0
  const parts: Part[] = []
  sources.forEach((source, i) => {
    const g = geometry[i]
    const end = offset + (g.index ?? g.attributes.position).count / 3
    if (Array.isArray(source)) {
      for (const [face, id, center, refs, name] of source) parts.push([offset + face, id, center, refs, name])
    } else {
      if (!g.boundingBox) g.computeBoundingBox()
      parts.push([end, source.id, g.boundingBox!.getCenter(new T.Vector3()), source.references, source.name])
    }
    offset = end
  })
  mesh.userData.docs = parts
}

export function docOf(object: T.Object3D | null): string | undefined {
  for (; object; object = object.parent) if (object.userData.doc) return object.userData.doc
}

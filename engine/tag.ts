import type * as T from 'three'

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

// The same, for a hit on triangle `face`. Batched meshes list [end triangle, id] for each part.
export function docAt(object: T.Object3D, face?: number): string | undefined {
  const parts = object.userData.docs as [number, string | undefined][] | undefined
  if (parts && face != null) return parts.find(([end]) => face < end)?.[1]
  return docOf(object)
}

export function docOf(object: T.Object3D | null): string | undefined {
  for (; object; object = object.parent) if (object.userData.doc) return object.userData.doc
}

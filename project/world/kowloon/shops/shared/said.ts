import type * as T from 'three'

// Name what a long builder has just added. Call the returned function after each block:
// everything added to the group since the last call gets that narration id, unless it already has one.
export function sections(group: T.Object3D) {
  let from = group.children.length
  return (id: string) => {
    for (const child of group.children.slice(from)) child.userData.doc ??= id
    from = group.children.length
  }
}

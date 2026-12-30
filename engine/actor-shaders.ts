import { Mesh, Object3D, type Material } from 'three'

// Prepare streamed actors out of view. A turn can always draw the complete actor
// immediately, even when this queue has not reached it yet.
export function actorShaders(areas: Object3D) {
  const pending = new Map<Object3D, Mesh[]>()
  function add(root: Object3D) {
    if (!root.userData.drawTogether) return
    const meshes: Mesh[] = []
    root.traverseVisible(one => {
      if (one instanceof Mesh && !Array.isArray(one.material) &&
          one.onBeforeRender === Object3D.prototype.onBeforeRender &&
          one.onAfterRender === Object3D.prototype.onAfterRender) meshes.push(one)
    })
    if (meshes.length) pending.set(root, meshes.reverse())
  }
  areas.addEventListener('childadded', event => add(event.child))
  areas.addEventListener('childremoved', event => pending.delete(event.child))
  let last = -1
  return (frame: number, sent: (mesh: Mesh) => boolean, build: (mesh: Mesh, material: Material) => void) => {
    if (!pending.size || last === frame) return
    last = frame
    const until = performance.now() + 1
    for (const [root, meshes] of pending) {
      while (meshes.length) {
        const mesh = meshes.pop()!
        let parent = mesh.parent
        while (parent && parent !== root) parent = parent.parent
        const finish = mesh.material
        if (parent && !Array.isArray(finish) && finish.visible && !sent(mesh)) build(mesh, finish)
        if (performance.now() >= until) return
      }
      pending.delete(root)
    }
  }
}

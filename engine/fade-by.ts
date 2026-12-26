import * as T from 'three'
import { mixNext, plain } from './three-internals.ts'
import { cloneFinish } from './lighting/surface-bake.ts'

// Shows a moving thing at a strength from 0 to 1, for one that would else vanish or appear at once. Nothing is made for
// it: the card mixes the finished colours, as in fade-in.ts. Glass and other see-through parts, and those with a draw
// hook of their own, are left out below half.
const own = T.Object3D.prototype

export function fadeBy(object: T.Object3D, useMaterialOpacity = false) {
  const finishes = new Map<T.Mesh, { original: T.Material | T.Material[], copies: T.Material[] }>()
  function fadeMaterials(mesh: T.Mesh, share: number) {
    let finish = finishes.get(mesh)
    if (!finish) {
      const original = mesh.material
      const copies = [original].flat().map(material => {
        const copy = cloneFinish(material)
        copy.transparent = true
        return copy
      })
      finishes.set(mesh, finish = { original, copies })
    }
    if (share === 1) {
      mesh.material = finish.original
      return
    }
    const original = [finish.original].flat()
    finish.copies.forEach((material, i) => { material.opacity = original[i].opacity * share })
    mesh.material = Array.isArray(finish.original) ? finish.copies : finish.copies[0]
  }
  const mixed: T.Mesh[] = [], others: T.Object3D[] = [], orders = new Map<T.Mesh, number>()
  let share = 1, ready = false
  const before = (renderer: T.WebGLRenderer) => mixNext(renderer, share), after = (renderer: T.WebGLRenderer) => plain(renderer)
  function sort() {
    ready = true
    object.traverse(one => {
      const mesh = one as T.Mesh
      if (!mesh.isMesh || !mesh.visible) return
      const solid = [mesh.material].flat().every(one => !one.transparent && one.blending === T.NormalBlending)
      if (solid && mesh.onBeforeRender === own.onBeforeRender && mesh.onAfterRender === own.onAfterRender) mixed.push(mesh)
      else others.push(mesh)
    })
  }
  return (to: number) => {
    const was = share
    share = to > .99 ? 1 : Math.max(0, to)
    if (share === was) return
    if (!ready) sort()
    object.visible = share > .01
    for (const part of others) part.visible = share > .5
    if (useMaterialOpacity) {
      for (const mesh of mixed) fadeMaterials(mesh, share)
      return
    }
    if (share < 1 === was < 1) return
    for (const mesh of mixed) {
      if (share < 1) {
        orders.set(mesh, mesh.renderOrder)
        mesh.renderOrder++
        mesh.onBeforeRender = before
        mesh.onAfterRender = after
      } else {
        mesh.renderOrder = orders.get(mesh)!
        mesh.onBeforeRender = own.onBeforeRender
        mesh.onAfterRender = own.onAfterRender
      }
    }
  }
}

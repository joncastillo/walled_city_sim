import * as T from 'three'
import { people } from '../../../../engine/entities'
import type { Footprint } from '../../../../engine/passing'

type NearbyPerson = Footprint & { height: number }

export function nearbyPeople(scene: T.Scene, walker: T.Object3D) {
  const bodies = new WeakMap<T.Object3D, T.Object3D | null>()
  const root = new T.Vector3(), torso = new T.Vector3()
  const near: NearbyPerson[] = []
  function visible(node: T.Object3D) {
    for (let at: T.Object3D | null = node; at; at = at.parent) {
      if (!at.visible) return false
      if (at === scene) return true
    }
    return false
  }
  return () => {
    near.length = 0
    const at = walker.position
    for (const node of people) {
      if (node === walker || !node.parent || !node.visible) continue
      node.getWorldPosition(root)
      if (Math.abs(root.y - at.y) > .54 || Math.hypot(root.x - at.x, root.z - at.z) > 1.55 || !visible(node)) continue
      if (!bodies.has(node)) bodies.set(node, node.getObjectByName('torso') ?? null)
      const body = bodies.get(node)
      if (!body) continue
      body.getWorldPosition(torso)
      // On-foot people have a torso near Mei's shoulder. Skip seated
      // people and workers on different levels or above her on a ladder.
      const height = torso.y - at.y
      if (height < .75 || height > 1.28) continue
      near.push({ key: node, x: torso.x, z: torso.z, height: torso.y })
    }
    return near
  }
}

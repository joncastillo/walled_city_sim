import * as T from 'three'
import { random } from '../../../../engine/objects'

// Scraps of paper and leaves that a storm carries past, in a box that travels with the viewer.
export function windblown(scene: T.Object3D, count = 70) {
  const r = random(907)
  const material = new T.MeshBasicMaterial({ side: T.DoubleSide, transparent: true, opacity: .8 })
  const scraps = new T.InstancedMesh(new T.PlaneGeometry(.05, .032), material, count)
  scraps.frustumCulled = false
  scraps.visible = false
  const tones = ['#6f6857', '#56544e', '#4b3a24', '#343b27', '#655c50']
  const list = Array.from({ length: count }, (_, i) => {
    scraps.setColorAt(i, new T.Color(tones[i % tones.length]))
    return { x: (r() - .5) * 2.2, z: r() * 16, y: r(), speed: 2.6 + r() * 3.4, turn: r() * 6.3, size: .6 + r() * 1.1 }
  })
  scene.add(scraps)
  const pose = new T.Object3D()
  return (time: number, at: T.Vector3, floor: number, force: number) => {
    scraps.visible = force > .05
    if (!scraps.visible) return
    const shown = Math.ceil(count * Math.min(1, force))
    scraps.count = shown
    for (let i = 0; i < shown; i++) {
      const p = list[i]
      const along = (p.z + time * p.speed) % 16 - 8
      // Most scud along the ground; a few are thrown head high.
      const lift = p.y * p.y * p.y * 1.1 + .03 + Math.abs(Math.sin(time * 3.1 + p.turn)) * .28 * p.y
      pose.position.set(at.x + p.x + .25 * Math.sin(time * 2.3 + p.turn), floor + lift, at.z + along)
      pose.rotation.set(time * p.speed * 1.7 + p.turn, time * 2.1 + p.turn * 2, p.turn + time * 4)
      pose.scale.setScalar(p.size)
      pose.updateMatrix()
      scraps.setMatrixAt(i, pose.matrix)
    }
    scraps.instanceMatrix.needsUpdate = true
  }
}

import * as T from 'three'
import { random } from '../../../../engine/objects'
import { canvasMap } from '../../../materials/canvas-map'

// The two helpers every road object is built with. They stand apart from the block's own build so that the original
// scene's road (world/kowloon/ground/tung-tau-tsuen) can use the same objects without loading the block.
const made = new Map<string, T.MeshStandardMaterial>()
// A worn, grained surface in one colour: no part is left a flat tone.
export function tone(color: string, rough = .8, grain = 1) {
  const key = color + rough + grain
  let m = made.get(key)
  if (!m) made.set(key, m = new T.MeshStandardMaterial({ roughness: rough, map: canvasMap(128, 128, c => {
    c.fillStyle = color; c.fillRect(0, 0, 128, 128)
    const r = random(color.charCodeAt(1) * 7 + color.charCodeAt(3))
    for (let i = 0; i < 260 * grain; i++) { c.fillStyle = r() < .5 ? 'rgba(255,250,235,.07)' : 'rgba(30,24,16,.1)'; c.fillRect(r() * 128, r() * 128, 1 + r() * 9, 1 + r() * 2) }
  }) }))
  return m
}

export function kit(g: T.Group) {
  const add = (geo: T.BufferGeometry, m: T.Material, x: number, y: number, z: number) => { const mesh = new T.Mesh(geo, m); mesh.position.set(x, y, z); g.add(mesh); return mesh }
  const box = (m: T.Material, x: number, y: number, z: number, w: number, h: number, d: number) => add(new T.BoxGeometry(w, h, d), m, x, y, z)
  const tube = (m: T.Material, x: number, y: number, z: number, top: number, bottom: number, h: number, open = false) => add(new T.CylinderGeometry(top, bottom, h, 20, 1, open), m, x, y, z)
  // Many of one small thing (fruit, buns, tins, packets) in a single draw.
  const many = (geo: T.BufferGeometry, m: T.Material, at: [number, number, number][], squash = 1) => {
    const mesh = new T.InstancedMesh(geo, m, at.length), d = new T.Object3D()
    at.forEach(([x, y, z], i) => { d.position.set(x, y, z); d.scale.set(1, squash, 1); d.rotation.y = i * 2.4; d.updateMatrix(); mesh.setMatrixAt(i, d.matrix) })
    g.add(mesh)
    return mesh
  }
  return { group: g, add, box, tube, many }
}

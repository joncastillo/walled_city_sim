import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { canvasMap } from '../../../materials/canvas-map'
import { noise } from './hewn'

// One strip per flat. Water collects at the fasteners and under the rolled edge.
function flatIron(length: number, joints: number[], seed: number) {
  const map = canvasMap(768, 32, c => {
    const pixels = c.createImageData(768, 32)
    for (let i = 0; i < 768; i++) {
      const x = ((i + .5) / 768 - .5) * length
      const distance = Math.min(...joints.map(j => Math.abs(x - j)))
      for (let j = 0; j < 32; j++) {
        const y = (j - 16) * .018 / 32
        const ring = Math.hypot(distance, y)
        const grain = noise(i, j, seed)
        const scale = noise(i / 12, j / 9, seed) * .5 + noise(i / 4, j / 3, seed) * .3 + grain * .2
        const wet = Math.exp(-ring * 78) + .21 * (j / 32) ** 4
        const rust = T.MathUtils.smoothstep(scale + wet, .6, .82)
        const light = (ring < .0056 ? .5 : 1) * (.55 + grain * .6 + noise(i / 70, j / 20, seed) * .35)
        const k = 4 * (768 * j + i)
        pixels.data[k] = (66 + 63 * rust) * light
        pixels.data[k + 1] = (60 + 9 * rust) * light
        pixels.data[k + 2] = (54 - 21 * rust) * light
        pixels.data[k + 3] = 255
      }
    }
    c.putImageData(pixels, 0, 0)
  })
  map.wrapS = map.wrapT = T.ClampToEdgeWrapping
  return new T.MeshStandardMaterial({ map, bumpMap: map, bumpScale: .65, roughness: .76, metalness: .22 })
}

// Work in the tilted flat's coordinates. Its back face is just ahead of the round bars.
export function guardFlat(o: T.Object3D, half: number, y: number, tilt: number, joints: number[],
  iron: T.Material, seed: number, depth: (x: number, y: number) => number) {
  const flat = new T.Group()
  flat.position.set(0, y, .143)
  flat.rotation.z = tilt
  o.add(flat)
  const ends = [.009 - half, half - .009]
  const fixings = [...joints, ...ends]
  const rail = new RoundedBoxGeometry(half * 2, .018, .006, 1, .0012)
  flat.add(new T.Mesh(rail, flatIron(half * 2, fixings, seed)))

  for (const x of fixings) {
    const head = new T.SphereGeometry(.005, 12, 5, 0, Math.PI * 2, 0, Math.PI / 2)
    head.scale(1, .72, 1).rotateX(Math.PI / 2)
    const uv = head.attributes.uv, vertices = head.attributes.position
    for (let i = 0; i < uv.count; i++) {
      uv.setXY(i, (vertices.getX(i) + x) / .12, (vertices.getY(i) + y) / .24)
    }
    const rivet = new T.Mesh(head, iron)
    rivet.position.set(x, 0, .0032)
    flat.add(rivet)
  }

  for (const x of ends) {
    // Trim the wall end to the highest point under its footprint, including loose brick.
    let seat = -.0042
    const centre = new T.Vector3(x, 0, 0).applyEuler(flat.rotation)
    for (let i = -5; i <= 5; i++) for (let j = -5; j <= 5; j++) {
      if (i * i + j * j > 25) continue
      seat = Math.max(seat, depth(centre.x + i * .001, y + centre.y + j * .001))
    }
    const length = flat.position.z - .0032 - (seat + .0006)
    const pin = new T.CylinderGeometry(.0045, .0045, length, 12)
    const uv = pin.attributes.uv
    for (let i = 0; i < uv.count; i++) {
      uv.setXY(i, uv.getX(i) * .236 + x, uv.getY(i) * length / .24 + y)
    }
    pin.rotateX(Math.PI / 2).translate(x, 0, -.0032 - length / 2)
    flat.add(new T.Mesh(pin, iron))
  }
}

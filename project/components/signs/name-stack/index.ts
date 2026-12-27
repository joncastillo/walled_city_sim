import * as T from 'three'
import { canvasMap } from '../../../materials/canvas-map'
import { random } from '../../../../engine/objects'
import { enamelPlate } from '../enamel/plate'
import { contactShadow } from '../../vehicles/contact-shadow'

// A name spelled down a steel post, one enamel square to a character. The post stands at the origin with its foot on
// the ground; the squares hang toward -z, read from +x and -x, and the ties run back to a wall at z = .34.
export type NameStack = { name: string, side?: number, first?: number }

const brush = '"SignBrushShop", "SignBrush", "DFKai-SB", "KaiTi", serif'

// Old grey paint, v running from the foot (0) to the top (1): rust at the foot and under each clamp, chips, drips.
function paintedSteel(height: number, clamps: number[]) {
  const map = canvasMap(64, 1024, c => {
    const r = random(41), y = (at: number) => 1024 * (1 - at / height)
    c.fillStyle = '#747a77'; c.fillRect(0, 0, 64, 1024)
    for (let i = 0; i < 1400; i++) { c.fillStyle = r() < .5 ? 'rgba(40,40,34,.2)' : 'rgba(205,208,200,.16)'; c.fillRect(r() * 64, r() * 1024, 1 + r() * 2, 1 + r() * 5) }
    for (const at of clamps) {
      const run = c.createLinearGradient(0, y(at), 0, y(at - .22))
      run.addColorStop(0, 'rgba(125,62,26,.75)'); run.addColorStop(1, 'rgba(125,62,26,0)')
      c.fillStyle = run
      for (let i = 0; i < 4; i++) c.fillRect(r() * 60, y(at), 2 + r() * 4, y(at - .22) - y(at))
    }
    const foot = c.createLinearGradient(0, y(.55), 0, 1024)
    foot.addColorStop(0, 'rgba(90,52,28,0)'); foot.addColorStop(.7, 'rgba(105,54,24,.75)'); foot.addColorStop(1, 'rgba(45,30,18,.95)')
    c.fillStyle = foot; c.fillRect(0, y(.55), 64, 1024 - y(.55))
    for (let i = 0; i < 90; i++) {
      const low = r() < .6 ? r() * .8 : r() * height
      c.fillStyle = r() < .6 ? '#6f3c1e' : '#35251b'
      c.beginPath(); c.ellipse(r() * 64, y(low), 1 + r() * 4, 2 + r() * 7, 0, 0, Math.PI * 2); c.fill()
    }
  })
  return new T.MeshStandardMaterial({ map, roughness: .55, metalness: .35 })
}

export function nameStack({ name, side = .42, first = 3.1 }: NameStack) {
  const g = new T.Group(), signs = [...name], top = first + side * signs.length + .26
  const levels = signs.map((_, i) => first + (signs.length - 1 - i) * side + side / 2)
  const steel = paintedSteel(top, levels.map(y => y + side * .34))
  const iron = new T.MeshStandardMaterial({ color: '#4e4238', roughness: .6, metalness: .5 })
  const add = (geometry: T.BufferGeometry, material: T.Material, x: number, y: number, z: number) => {
    const mesh = new T.Mesh(geometry, material)
    mesh.position.set(x, y, z)
    mesh.castShadow = mesh.receiveShadow = true
    g.add(mesh)
    return mesh
  }
  add(new T.CylinderGeometry(.032, .036, top, 16), steel, 0, top / 2, 0)
  add(new T.SphereGeometry(.039, 16, 8, 0, Math.PI * 2, 0, Math.PI / 2), iron, 0, top, 0)

  // Set into a rough patch of cement, with a welded collar and the damp mark round it.
  const cement = new T.MeshStandardMaterial({ roughness: .95, map: canvasMap(128, 128, c => {
    const r = random(7)
    c.fillStyle = '#85827a'; c.fillRect(0, 0, 128, 128)
    for (let i = 0; i < 900; i++) { c.fillStyle = r() < .6 ? 'rgba(35,30,22,.3)' : 'rgba(200,196,184,.25)'; c.fillRect(r() * 128, r() * 128, 1 + r() * 4, 1 + r() * 4) }
  }) })
  add(new T.CylinderGeometry(.085, .12, .045, 11), cement, 0, .022, 0)
  add(new T.CylinderGeometry(.048, .052, .05, 16), iron, 0, .065, 0)
  add(contactShadow(.42, .42).geometry, contactShadow(.42, .42).material as T.Material, 0, .004, 0).rotation.x = -Math.PI / 2

  for (const [i, sign] of signs.entries()) {
    const y = levels[i], r = random(sign.charCodeAt(0))
    // One plate, hung back to back so it reads from both ways along the road; none of them hangs quite true.
    const plate = enamelPlate({ text: sign, width: side - .022, height: side - .022, ground: '#e6e1d2', ink: '#17171a', border: '#2b2b2c', font: brush, seed: 11 + i * 7 })
    const square = new T.Group()
    for (const turn of [1, -1]) {
      const face = turn > 0 ? plate : plate.clone()
      face.rotation.y = turn * Math.PI / 2
      square.add(face)
    }
    square.name = 'square-' + i
    square.position.set(0, y, -.3)
    square.rotation.x = (r() - .5) * .045
    g.add(square)
    // Two lugs to the post, a clamp band round it, and a flat tie back to the shop front.
    for (const dy of [-.34, .34]) {
      add(new T.BoxGeometry(.012, .028, .075), iron, 0, y + dy * side, -.064)
      add(new T.CylinderGeometry(.041, .041, .032, 16, 1, true), iron, 0, y + dy * side, 0)
    }
    add(new T.BoxGeometry(.022, .016, .31), iron, 0, y + side * .34, .185)
    add(new T.BoxGeometry(.07, .06, .012), iron, 0, y + side * .34, .34)
  }
  return g
}

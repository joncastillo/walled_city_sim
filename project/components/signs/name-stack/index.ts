import * as T from 'three'
import { canvasMap } from '../../../materials/canvas-map'
import { random } from '../../../../engine/objects'
import { enamelPlate } from '../enamel/plate'
import { contactShadow } from '../../vehicles/contact-shadow'

// A name spelled down a steel post, one enamel square to a character. The post stands at the origin with its foot on
// the ground; the squares hang toward -z, read from +x and -x, and the ties run back to a wall at z = .34.
export type NameStack = { name: string, side?: number, first?: number, wallTies?: boolean }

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

export function nameStack({ name, side = .42, first = 3.1, wallTies = true }: NameStack) {
  const g = new T.Group(), signs = [...name], top = first + side * signs.length + .26
  const levels = signs.map((_, i) => first + (signs.length - 1 - i) * side + side / 2)
  const steel = paintedSteel(top, levels.flatMap(y => [y - side * .34, y + side * .34]))
  const iron = new T.MeshStandardMaterial({ color: '#4e4238', roughness: .6, metalness: .5 })
  const add = (geometry: T.BufferGeometry, material: T.Material, x: number, y: number, z: number) => {
    const mesh = new T.Mesh(geometry, material)
    mesh.position.set(x, y, z)
    mesh.castShadow = mesh.receiveShadow = true
    g.add(mesh)
    return mesh
  }
  const shaftFoot = .096
  const shaft = new T.CylinderGeometry(.032, .036, top - shaftFoot, 24)
  const uv = shaft.attributes.uv
  for (let i = 0; i < uv.count; i++) {
    uv.setY(i, (shaft.attributes.position.getY(i) + (top + shaftFoot) / 2) / top)
  }
  add(shaft, steel, 0, (top + shaftFoot) / 2, 0)
  add(new T.SphereGeometry(.039, 16, 8, 0, Math.PI * 2, 0, Math.PI / 2), iron, 0, top, 0)

  // Set into a rough patch of cement, with a welded collar and the damp mark round it.
  const cement = new T.MeshStandardMaterial({ roughness: .95, map: canvasMap(128, 128, c => {
    const r = random(7)
    c.fillStyle = '#85827a'; c.fillRect(0, 0, 128, 128)
    for (let i = 0; i < 900; i++) { c.fillStyle = r() < .6 ? 'rgba(35,30,22,.3)' : 'rgba(200,196,184,.25)'; c.fillRect(r() * 128, r() * 128, 1 + r() * 4, 1 + r() * 4) }
  }) })
  // Leave the centre out of the shadow so it clears the sloping mortar.
  const shadow = contactShadow(.42, .42)
  const ring = new T.RingGeometry(.12, .21, 32)
  const points = ring.attributes.position
  for (let i = 0; i < points.count; i++) {
    ring.attributes.uv.setXY(i, .5 + points.getX(i) / .42, .5 + points.getY(i) / .42)
  }
  const patch = add(ring, shadow.material, 0, .002, 0)
  patch.rotation.x = -Math.PI / 2
  patch.castShadow = patch.receiveShadow = false
  patch.userData.contact = true
  add(new T.CylinderGeometry(.085, .12, .044, 15), cement, 0, .023, 0)
  add(new T.CylinderGeometry(.046, .055, .05, 20), iron, 0, .0705, 0)

  // A hollow band with bevelled edges. The bore clears the taper of the shaft.
  function clamp(at: number) {
    const bore = .036 - .004 * (at - shaftFoot - .016) / (top - shaftFoot) + .0003
    return new T.LatheGeometry([
      [bore, -.016], [.041, -.016], [.043, -.014], [.043, .014],
      [.041, .016], [bore, .016], [bore, -.016],
    ].map(([radius, height]) => new T.Vector2(radius, height)), 24)
  }
  const size = side * .975
  const offset = Math.max(.3, size / 2 + .06)
  const nearEdge = offset - size / 2
  const lugStart = .0433
  const lugEnd = nearEdge - .0004
  const lug = new T.BoxGeometry(.008, .024, lugEnd - lugStart)
  for (const [i, sign] of signs.entries()) {
    const y = levels[i]
    const plate = enamelPlate({
      text: sign, width: size, height: size, ground: '#e6e1d2', ink: '#17171a',
      border: '#2b2b2c', font: brush, seed: 11 + i * 7, nameSquare: true,
    })
    plate.rotation.y = Math.PI / 2
    plate.name = 'square-' + i
    plate.position.set(0, y, -offset)
    plate.traverse(child => { child.castShadow = child.receiveShadow = true })
    g.add(plate)
    for (const dy of [-.34, .34]) {
      const at = y + dy * side
      add(clamp(at), iron, 0, at, 0)
      add(lug, iron, 0, at, -(lugStart + lugEnd) / 2)
    }
    if (wallTies) {
      const at = y + side * .34
      add(new T.BoxGeometry(.022, .016, .29), iron, 0, at, .1885)
      add(new T.BoxGeometry(.07, .06, .012), iron, 0, at, .34)
    }
  }
  return g
}

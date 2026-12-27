import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { box, rod, random } from '../../../../../engine/objects'
import { canvasMap } from '../../../../materials/canvas-map'
import { tag } from '../../../../../engine/tag'

// Gloss paint on timber, brushed, chipped at the edges and scuffed dark round the foot.
const paints = new Map<string, T.Material>()
export function doorPaint(colour: string) {
  let made = paints.get(colour)
  if (made) return made
  const r = random(parseInt(colour.slice(1), 16))
  const map = canvasMap(512, 1024, c => {
    c.fillStyle = colour; c.fillRect(0, 0, 512, 1024)
    for (let i = 0; i < 2600; i++) { c.fillStyle = i % 2 ? 'rgba(0,0,0,.045)' : 'rgba(255,245,225,.03)'; c.fillRect(r() * 512, r() * 1024, 1 + r() * 2, 12 + r() * 90) }
    for (let i = 0; i < 170; i++) {
      const edge = r() < .5, x = edge ? (r() < .5 ? r() * r() * 50 : 512 - r() * r() * 50) : r() * 512, y = edge ? r() * 1024 : 1024 - r() * r() * 190
      c.fillStyle = i % 3 ? '#8a7454' : '#3a2a1c'
      c.beginPath(); c.ellipse(x, y, 1 + r() * r() * 9, 1 + r() * r() * 18, r(), 0, 7); c.fill()
    }
    const foot = c.createLinearGradient(0, 780, 0, 1024)
    foot.addColorStop(0, 'rgba(30,22,14,0)'); foot.addColorStop(1, 'rgba(30,22,14,.6)')
    c.fillStyle = foot; c.fillRect(0, 780, 512, 244)
  })
  made = new T.MeshStandardMaterial({ map, bumpMap: map, bumpScale: .5, roughness: .42 })
  paints.set(colour, made)
  return made
}

// Knob, rose, keyhole, hinges, mouldings and letter flap for one leaf. The lane is toward -z; the face is at z + .079.
export function doorHardware(g: T.Group, x: number, z: number, handle: number, paint: string) {
  const brass = new T.MeshStandardMaterial({ color: '#b08d47', roughness: .28, metalness: .9 })
  const dark = new T.MeshStandardMaterial({ color: '#17120d', roughness: .8 })
  const knob = (mesh: T.Mesh) => { g.add(tag(mesh, 'lane-door-knob')); return mesh }
  const rose = knob(new T.Mesh(new T.CylinderGeometry(.038, .042, .008, 24), brass))
  rose.position.set(handle, .94, z + .047); rose.rotation.x = Math.PI / 2
  tag(rod(g, [handle, .94, z + .047], [handle, .94, z + .014], .011, brass, 14), 'lane-door-knob')
  const ball = knob(new T.Mesh(new T.SphereGeometry(.031, 24, 18), brass))
  ball.position.set(handle, .94, z + .007); ball.scale.z = .72
  const lock = knob(new T.Mesh(new T.CylinderGeometry(.02, .022, .012, 18), brass))
  lock.position.set(handle, 1.085, z + .046); lock.rotation.x = Math.PI / 2
  tag(box(g, [handle, 1.085, z + .0395], [.004, .016, .002], dark), 'lane-door-knob')
  const from = g.children.length
  const hinge = x - Math.sign(handle - x) * .448
  for (const y of [.24, 1.02, 1.8]) {
    rod(g, [hinge, y - .065, z + .07], [hinge, y + .065, z + .07], .011, brass, 10)
    for (const end of [-.072, .072]) rod(g, [hinge, y + end - .007, z + .07], [hinge, y + end + .007, z + .07], .013, dark, 10)
  }
  const bead = doorPaint(paint)
  for (const y of [.515, 1.515]) {
    for (const s of [-1, 1]) {
      const rail = new T.Mesh(new RoundedBoxGeometry(.71, .02, .02, 2, .009), bead)
      rail.position.set(x, y + s * .384, z + .043)
      const stile = new T.Mesh(new RoundedBoxGeometry(.02, .78, .02, 2, .009), bead)
      stile.position.set(x + s * .345, y, z + .043)
      g.add(rail, stile)
    }
  }
  const flap = new T.Mesh(new RoundedBoxGeometry(.24, .058, .012, 2, .005), brass)
  flap.position.set(x, 1.02, z + .074)
  g.add(flap)
  box(g, [x, 1.024, z + .067], [.19, .01, .002], dark)
  for (const s of [-1, 1]) rod(g, [x + s * .105, 1.02, z + .07], [x + s * .105, 1.02, z + .064], .005, dark, 8)
  for (const part of g.children.slice(from)) tag(part, 'lane-house-door')
}

import * as T from 'three'
import { box, rod } from '../../../../engine/objects'
import { canvasMap } from '../../../materials/canvas-map'

// A square boxed lamp: milk glass in a dark iron frame, a shallow cap with a bright fitting on top and a stem to
// the ceiling. The origin is the middle of the glass; `drop` is how far below the ceiling that is.
export function boxLantern({ size = .2, drop = .2 } = {}) {
  const g = new T.Group(), s = size / 2, tall = size * 1.15 / 2
  const map = canvasMap(128, 128, c => {
    const glow = c.createRadialGradient(64, 70, 4, 64, 64, 90)
    glow.addColorStop(0, '#fffdf2'); glow.addColorStop(.6, '#dfe4d8'); glow.addColorStop(1, '#8b8a78')
    c.fillStyle = glow; c.fillRect(0, 0, 128, 128)
    for (let i = 0; i < 90; i++) { c.fillStyle = 'rgba(60,48,28,.2)'; c.fillRect((i * 53) % 128, (i * i * 7) % 128, 1 + i % 4, 2 + i % 7) }
  })
  const glass = new T.MeshStandardMaterial({ map, emissive: '#ffffff', emissiveMap: map, emissiveIntensity: .38, roughness: .2 })
  for (let i = 0; i < 4; i++) {
    const pane = new T.Mesh(new T.PlaneGeometry(size - .012, tall * 2 - .012), glass), a = i * Math.PI / 2
    pane.position.set(Math.sin(a) * (s - .006), 0, Math.cos(a) * (s - .006))
    pane.rotation.y = a
    g.add(pane)
  }
  const iron = '#1b1a17'
  for (const x of [-s, s]) for (const z of [-s, s]) box(g, [x, 0, z], [.016, tall * 2, .016], iron)
  for (const y of [-tall, 0, tall]) {
    const t = y ? .016 : .007
    for (const z of [-s, s]) box(g, [0, y, z], [size - .016, t, t], iron)
    for (const x of [-s, s]) box(g, [x, y, 0], [t, t, size - .016], iron)
  }
  const floor = new T.Mesh(new T.PlaneGeometry(size - .014, size - .014), glass)
  floor.rotation.x = Math.PI / 2; floor.position.y = -tall + .004
  g.add(floor)
  const cap = new T.Mesh(new T.ConeGeometry(s * 1.6, .055, 4).rotateY(Math.PI / 4), new T.MeshStandardMaterial({ color: iron, roughness: .5, metalness: .6 }))
  cap.position.y = tall + .036
  g.add(cap)
  const bright = new T.Mesh(new T.SphereGeometry(.017, 12, 8), glass)
  bright.position.y = tall + .074
  g.add(bright)
  rod(g, [0, tall + .085, 0], [0, drop, 0], .005, iron, 8)
  return g
}

// An enamel mug with a blue rim, and the timing of a drink from it.
import * as T from 'three'

const enamel = new T.MeshStandardMaterial({ color: '#efeee8', emissive: '#33322e', roughness: .35, side: T.DoubleSide })
const blue = new T.MeshStandardMaterial({ color: '#2f4a7a', roughness: .4 })
const ease = (t: number) => { const c = Math.min(1, Math.max(0, t)); return c * c * (3 - 2 * c) }

// Centred on the middle of the cup, .09 tall.
export function mug() {
  const g = new T.Group()
  const wall = new T.Mesh(new T.CylinderGeometry(.042, .038, .09, 16, 1, true), enamel)
  const base = new T.Mesh(new T.CircleGeometry(.038, 16).rotateX(Math.PI / 2), enamel)
  base.position.y = -.045
  const rim = new T.Mesh(new T.TorusGeometry(.042, .005, 6, 16).rotateX(Math.PI / 2), blue)
  rim.position.y = .045
  const ear = new T.Mesh(new T.TorusGeometry(.026, .006, 6, 14), enamel)
  ear.position.x = .05
  g.add(wall, base, rim, ear)
  return g
}

// Seconds into a drink of 4.4: the hand goes to the mug, lifts it, tips it to the mouth, and sets it back.
export const drinking = (t: number) => ({
  reach: ease((t - .1) / .8) * ease((4.4 - t) / .5),
  lift: ease((t - 1) / .9) * ease((3.7 - t) / .8),
  tip: ease((t - 1.8) / .4) * ease((3 - t) / .4),
  held: t > .95 && t < 3.72,
  // The fingers close round it before it is lifted and open again once it is down.
  grip: ease((t - .62) / .33) * ease((4.05 - t) / .33),
})

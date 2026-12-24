import * as T from 'three'
import { random } from '../../../engine/objects'
import { canvasMap } from '../../../materials/canvas-map'

const finishes = new Map<string, T.MeshStandardMaterial[]>()

// Perforated moulded plastic, with the perm lotion and hair oil of years on it.
function plastic(colour: string) {
  let found = finishes.get(colour)
  if (found) return found
  const sheet = (holes: boolean) => canvasMap(256, 128, c => {
    const r = random(colour.length * 97 + parseInt(colour.slice(1), 16) % 911)
    c.fillStyle = colour
    c.fillRect(0, 0, 256, 128)
    for (let i = 0; i < 700; i++) {
      c.fillStyle = i % 3 ? 'rgba(70,40,14,.16)' : 'rgba(255,246,224,.2)'
      c.fillRect(r() * 256, r() * 128, 1 + r() * 7, 1 + r() * 3)
    }
    if (!holes) return
    c.globalCompositeOperation = 'destination-out'
    c.fillStyle = '#000'
    for (let row = 0; row < 4; row++) for (let i = 0; i < 9; i++) {
      c.beginPath()
      c.ellipse(i * 28.4 + (row % 2) * 14 + 7, 24 + row * 27, 7, 9, 0, 0, Math.PI * 2)
      c.fill()
    }
  })
  found = [
    new T.MeshStandardMaterial({ map: sheet(true), alphaTest: .5, side: T.DoubleSide, roughness: .42 }),
    new T.MeshStandardMaterial({ map: sheet(false), roughness: .38 }),
  ]
  finishes.set(colour, found)
  return found
}

/** A hollow perforated hair curler lying along x, centred on the origin. */
export function hairCurler(colour: string, length = .06, radius = .014) {
  const g = new T.Group(), [barrel, solid] = plastic(colour)
  const tube = new T.Mesh(new T.CylinderGeometry(radius, radius, length, 16, 1, true), barrel)
  tube.rotation.z = Math.PI / 2
  g.add(tube)
  for (const s of [-1, 1]) {
    const rim = new T.Mesh(new T.TorusGeometry(radius, radius * .13, 6, 16), solid)
    rim.rotation.y = Math.PI / 2
    rim.position.x = s * length / 2
    g.add(rim)
  }
  // The core the hair is wound on.
  const core = new T.Mesh(new T.CylinderGeometry(radius * .36, radius * .36, length * .96, 8), solid)
  core.rotation.z = Math.PI / 2
  g.add(core)
  return g
}

let wrap: T.MeshStandardMaterial | undefined
// Wet hair drawn tight round the barrel, the combed strands running round it.
function woundHair() {
  if (wrap) return wrap
  const map = canvasMap(256, 128, c => {
    const r = random(889)
    c.fillStyle = '#21160f'
    c.fillRect(0, 0, 256, 128)
    for (let i = 0; i < 1100; i++) {
      c.fillStyle = i % 9 ? i % 2 ? '#0c0806b0' : '#4a3222a0' : '#8b6e55a0'
      c.fillRect(r() * 256 - 30, r() * 128, 20 + r() * 90, .6 + r() * 1.2)
    }
  })
  wrap = new T.MeshStandardMaterial({ map, roughness: .36 })
  return wrap
}

/** A curler with a section of hair wound on it and a pin through, lying along x, centred on the origin. */
export function setRoller(colour: string, length = .046, radius = .017) {
  const g = hairCurler(colour, length, radius)
  // Thicker in the middle of the wind, leaving the perforated ends bare.
  const profile = [[radius * 1.02, -.34], [radius * 1.14, -.24], [radius * 1.2, 0], [radius * 1.14, .24], [radius * 1.02, .34]]
    .map(([r, along]) => new T.Vector2(r, along * length))
  const hair = new T.Mesh(new T.LatheGeometry(profile, 18), woundHair())
  hair.rotation.z = Math.PI / 2
  g.add(hair)
  // The plastic setting pin that holds it, run through under the rim.
  const pin = new T.Mesh(new T.CylinderGeometry(.0013, .0013, radius * 3, 6), new T.MeshStandardMaterial({ color: '#d9b7a8', roughness: .35 }))
  pin.position.set(length * .39, radius * .35, 0)
  pin.rotation.x = 1.15
  g.add(pin)
  return g
}

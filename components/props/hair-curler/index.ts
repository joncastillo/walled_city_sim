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

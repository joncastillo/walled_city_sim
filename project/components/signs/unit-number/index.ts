import * as T from 'three'
import { box, random, rod } from '../../../../engine/objects'
import { canvasMap } from '../../../materials/canvas-map'

// The enamelled street number of a unit: white figures on blue, chipped to the iron at the edges.
export function enamelNumber(label: string | number) {
  const n = Number.parseInt(String(label)), text = String(label)
  return new T.MeshStandardMaterial({ roughness: .35, metalness: .25, map: canvasMap(128, 96, c => {
    const r = random(n * 31 + text.length)
    c.fillStyle = '#1f3f6e'; c.fillRect(0, 0, 128, 96)
    c.strokeStyle = '#e8e4d4'; c.lineWidth = 5; c.strokeRect(7, 7, 114, 82)
    c.fillStyle = '#efebdc'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = 'bold 56px Arial'
    c.fillText(text, 64, 51, 104)
    for (let i = 0; i < 90; i++) {
      c.fillStyle = i % 5 ? 'rgba(46,36,20,.3)' : 'rgba(120,58,24,.8)'
      const edge = i % 5 ? r() * 96 : (r() < .5 ? r() * 9 : 87 + r() * 9)
      c.fillRect(r() * 128, edge, 1 + r() * 4, 1 + r() * 3)
    }
  }) })
}

// A pressed number plate screwed to a wall, with the rust its screws have wept down the render.
// The wall face is at z 0 and the plate looks toward +z. The origin is the middle of the plate.
export function unitNumberPlate(label: string, seed = 1) {
  const g = new T.Group(), r = random(seed * 733 + 11), wide = .17, high = .128
  const rim = new T.MeshStandardMaterial({ color: '#1a3155', roughness: .4, metalness: .45 })
  const plate = new T.Group()
  box(plate, [0, 0, .006], [wide, high, .01], rim)
  const face = new T.Mesh(new T.PlaneGeometry(wide - .006, high - .006), enamelNumber(label))
  face.position.z = .0114
  plate.add(face)
  const screw = new T.MeshStandardMaterial({ color: '#6a5138', roughness: .6, metalness: .5 })
  for (const s of [-1, 1]) rod(plate, [s * (wide / 2 - .012), 0, .011], [s * (wide / 2 - .012), 0, .016], .006, screw, 8)
  // No plate hangs quite level.
  plate.rotation.z = (r() - .5) * .07
  g.add(plate)
  const run = new T.Mesh(new T.PlaneGeometry(wide + .02, .34), new T.MeshLambertMaterial({ transparent: true, depthWrite: false, map: canvasMap(128, 256, c => {
    for (const x of [13, 115, 30 + r() * 68]) for (let i = 0; i < 4; i++) {
      const long = 40 + r() * 200, fade = c.createLinearGradient(0, 0, 0, long)
      fade.addColorStop(0, 'rgba(96,52,24,.5)'); fade.addColorStop(1, 'rgba(96,52,24,0)')
      c.fillStyle = fade
      c.fillRect(x + (r() - .5) * 10, 0, 2 + r() * 5, long)
    }
  }) }))
  run.position.set(0, -high / 2 - .17, .001)
  g.add(run)
  return g
}

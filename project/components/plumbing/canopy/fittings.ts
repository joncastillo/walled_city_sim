import * as T from 'three'
import { random, rod, type XYZ } from '../../../../engine/objects'
import { canvasMap } from '../../../materials/canvas-map'
import { aged } from '../../../materials/oxidation'

// Screwed sockets and tape repairs along a straight length of overhead pipe.
let lagging: T.Material | undefined
function tape() {
  if (lagging) return lagging
  const r = random(613)
  const map = canvasMap(64, 256, c => {
    c.fillStyle = '#8e8570'
    c.fillRect(0, 0, 64, 256)
    // Cloth tape wound on a slant, each turn lapping the last.
    for (let y = -40; y < 260; y += 17) {
      c.strokeStyle = '#3b342a90'
      c.lineWidth = 2 + r() * 2
      c.beginPath(); c.moveTo(0, y); c.lineTo(64, y + 24); c.stroke()
      c.strokeStyle = '#d5ccb438'
      c.beginPath(); c.moveTo(0, y + 4); c.lineTo(64, y + 28); c.stroke()
    }
    for (let i = 0; i < 500; i++) {
      c.fillStyle = i % 4 ? '#1d171045' : '#7a421c66'
      c.fillRect(r() * 64, r() * 256, 1 + r() * 4, 1 + r() * 9)
    }
  })
  return lagging = new T.MeshStandardMaterial({ map, roughness: .95 })
}

export function lengthFittings(g: T.Object3D, from: T.Vector3, to: T.Vector3, radius: number, sides: number) {
  const span = to.clone().sub(from), length = span.length()
  if (length < .75 || radius < .014) return
  const along = span.divideScalar(length)
  // Seeded by place, so a caller's own random draws are not disturbed.
  const r = random(Math.abs(Math.round(from.x * 731 + from.y * 1297 + from.z * 389 + to.y * 211)) + 7)
  const at = (d: number): XYZ => from.clone().addScaledVector(along, d).toArray()
  const sleeve = aged('#4b443c'), rust = aged('#7a4b2c')
  for (let d = .35 + r() * .5; d < length - .2; d += 1 + r() * .9) {
    rod(g, at(d - .028), at(d + .028), radius * 1.2, sleeve, sides)
    for (const end of [-1, 1]) rod(g, at(d + end * .028), at(d + end * .036), radius * 1.13, rust, sides)
  }
  if (radius > .055 || r() > .22) return
  const size = .14 + r() * .16, start = .1 + r() * (length - size - .2)
  rod(g, at(start), at(start + size), radius * 1.14, tape(), sides)
  for (const d of [start + .015, start + size - .02]) rod(g, at(d), at(d + .006), radius * 1.22, sleeve, sides)
}

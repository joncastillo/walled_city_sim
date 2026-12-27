import * as T from 'three'
import { random, rod } from '../../../../engine/objects'
import { canvasMap } from '../../../materials/canvas-map'

// The cloth fringe hung along the front of a shop awning, its foot cut in scallops and bound with a second colour,
// as over the ice room in public/references/study-5.jpg. Faces -z or +z; origin at the middle of its top edge.
export type Valance = { width?: number, drop?: number, ground?: string, trim?: string, seed?: number }

export function valance({ width = 2.4, drop = .24, ground = '#6b4327', trim = '#c99a2e', seed = 9 }: Valance = {}) {
  const g = new T.Group(), r = random(seed)
  const scallops = Math.max(3, Math.round(width / .2)), px = 1024, py = 128
  const map = canvasMap(px, py, c => {
    const q = random(seed * 17 + 1), step = px / scallops
    c.fillStyle = ground; c.fillRect(0, 0, px, py)
    for (let i = 0; i < scallops; i++) {
      const x = (i + .5) * step
      // The bound edge of each scallop and the painted half round above it.
      c.strokeStyle = trim; c.lineWidth = 13
      c.beginPath(); c.ellipse(x, py * .62, step * .47, py * .34, 0, 0, Math.PI); c.stroke()
      c.fillStyle = trim; c.beginPath(); c.arc(x, py * .6, step * .17, 0, Math.PI); c.fill()
    }
    c.fillStyle = trim; c.fillRect(0, 8, px, 9)
    for (let i = 0; i < px; i += 3) { c.fillStyle = 'rgba(20,12,6,.14)'; c.fillRect(i, 0, 1, py) }
    for (let i = 0; i < 150; i++) {
      c.fillStyle = i % 3 ? 'rgba(30,20,10,.22)' : 'rgba(225,210,180,.16)'
      c.fillRect(q() * px, q() * py * .7, 2 + q() * 14, 6 + q() * q() * 90)
    }
    // Cut the scallops out of the foot.
    c.globalCompositeOperation = 'destination-out'
    c.beginPath(); c.moveTo(0, py)
    for (let i = 0; i < scallops; i++) {
      c.lineTo(i * step, py * .66)
      c.ellipse((i + .5) * step, py * .66, step / 2, py * .33, 0, Math.PI, 0, true)
    }
    c.lineTo(px, py); c.closePath(); c.fill()
    c.globalCompositeOperation = 'source-over'
  })
  const geometry = new T.PlaneGeometry(width, drop, scallops * 8, 4), at = geometry.attributes.position
  const phase = r() * 6
  for (let i = 0; i < at.count; i++) {
    const x = at.getX(i), y = at.getY(i), low = .5 - y / drop
    at.setXYZ(i, x, y - drop / 2 - low * .008 * Math.sin(x * 4 + phase), low * (.016 * Math.sin(x * 13 + phase) + .008 * Math.sin(x * 31)))
  }
  geometry.computeVertexNormals()
  g.add(new T.Mesh(geometry, new T.MeshStandardMaterial({ map, roughness: .95, side: T.DoubleSide, alphaTest: .5 })))
  rod(g, [-width / 2 - .02, .004, 0], [width / 2 + .02, .004, 0], .009, '#4d463a', 8)
  return g
}

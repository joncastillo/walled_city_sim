import * as T from 'three'
import { box, paint, random, rod } from '../../../../engine/objects'
import { canvasMap } from '../../../materials/canvas-map'
import { aged } from '../../../materials/oxidation'

// Sockets, a stopcock and the wet foot of a wall riser. The wall is x = 0 and the pipe stands at x = axis.
const axis = .042

export function riserFittings(g: T.Group, height: number, seed: number) {
  const r = random(Math.abs(Math.round(seed * 977)) + 31)
  const sleeve = aged('#4b443c'), rust = aged('#7a4b2c'), brass = aged('#8a6a34')
  const collar = (y: number, half: number, radius: number, finish: T.Material, sides = 16) =>
    rod(g, [axis, y - half, 0], [axis, y + half, 0], radius, finish, sides)
  for (const y of [.9, 2.46].filter(y => y < height)) {
    collar(y, .032, .043, sleeve, 8)
    for (const end of [-1, 1]) collar(y + end * .037, .005, .0395, rust)
  }
  // A tee with a short branch along the wall, ending in a stopcock with its wheel.
  const y = 1.02 + r() * .3, side = r() < .5 ? -1 : 1
  collar(y, .045, .044, sleeve)
  rod(g, [axis, y, side * .03], [axis, y, side * .13], .019, rust, 12)
  rod(g, [axis, y, side * .085], [axis, y, side * .12], .027, brass, 8)
  rod(g, [axis, y, side * .103], [axis + .058, y, side * .103], .008, brass, 8)
  const wheel = new T.Mesh(new T.TorusGeometry(.032, .0055, 8, 24), aged('#7c2a1c'))
  wheel.position.set(axis + .06, y, side * .103)
  wheel.rotation.y = Math.PI / 2
  g.add(wheel)
  for (const turn of [0, 1]) rod(g, [axis + .06, y - (turn ? 0 : .03), side * .103 - (turn ? .03 : 0)],
    [axis + .06, y + (turn ? 0 : .03), side * .103 + (turn ? .03 : 0)], .0035, brass, 6)
  rod(g, [axis, y, side * .13], [axis, y, side * .142], .023, sleeve, 6)
  // A lumpy mortar haunch where it goes into the paving, and a collar rusted by the wet.
  const haunch = new T.CylinderGeometry(.043, .072, .06, 18, 3, true)
  const at = haunch.attributes.position
  for (let i = 0; i < at.count; i++) {
    const a = Math.atan2(at.getZ(i), at.getX(i)), k = 1 + .14 * Math.sin(a * 5 + seed) + .08 * Math.sin(a * 11 + at.getY(i) * 90)
    at.setXYZ(i, at.getX(i) * k, at.getY(i), at.getZ(i) * k)
  }
  haunch.computeVertexNormals()
  const mortar = new T.Mesh(haunch, paint('#8b867a'))
  mortar.position.set(axis + .012, .042, 0)
  g.add(mortar)
  collar(.082, .018, .042, rust)
  // Damp and rust on the wall behind and below the branch, and shade beside the pipe.
  const wall = new T.Mesh(new T.PlaneGeometry(.17, height - .1), stain(Math.min(height, 3.2), y, side))
  wall.position.set(.0025, (height - .1) / 2, 0)
  wall.rotation.y = Math.PI / 2
  g.add(wall)
  // The packing piece behind the branch.
  box(g, [.008, y, 0], [.016, .07, .12], sleeve)
}

function stain(height: number, tap: number, side: number) {
  const r = random(Math.round(tap * 1000)), w = 64, h = 768
  const map = canvasMap(w, h, c => {
    const y = (m: number) => h * (1 - m / height)
    const shade = c.createLinearGradient(0, 0, w, 0)
    for (const [t, a] of [[0, 0], [.34, .5], [.5, .62], [.66, .5], [1, 0]]) shade.addColorStop(t, `rgba(8,6,4,${a})`)
    c.fillStyle = shade
    c.fillRect(0, 0, w, h)
    // The plane's +x runs toward the wall's -z.
    const run = w / 2 - side * w * .3
    for (let i = 0; i < 70; i++) {
      const from = i < 46 ? tap - r() * .06 : [.9, 2.46][i % 2] - r() * .05
      const x = i < 46 ? run + (r() - .5) * 16 : w / 2 + (r() - .5) * 34
      c.fillStyle = i % 3 ? '#6b351738' : '#1a140e40'
      c.fillRect(x, y(from), 1 + r() * 3, (.05 + r() ** 2 * .5) * h / height)
    }
    for (let i = 0; i < 240; i++) {
      c.fillStyle = i % 5 ? '#0d0a0750' : '#3f4a2450'
      const up = r() ** 2 * .34
      c.fillRect(r() * w, y(up), 2 + r() * 6, 2 + r() * 8)
    }
  })
  return new T.MeshLambertMaterial({ map, transparent: true, depthWrite: false })
}

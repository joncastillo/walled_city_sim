import * as T from 'three'
import { bakedMap } from '../../../materials/pbr/maps'
import { canvasMap } from '../../../materials/canvas-map'
import { random, rod, wire } from '../../../engine/objects'

// A small pressed enamel sign for bottled drinks: shallow dome, rolled rim, four screws, chips gone to rust and
// the runs below them. .36 by .2; the origin is at the middle of its back, its face toward +Z.

const maps = import.meta.glob<string>('./textures/*.webp', { eager: true, query: '?url', import: 'default' })
const WIDE = .36, HIGH = .2

let face: T.Material | undefined, rim: T.Material | undefined, chips: T.Material | undefined

// Height of the pressed face above the back.
const dome = (x: number, y: number) => .002 + .006 * (1 - (2 * x / WIDE) ** 6) * (1 - (2 * y / HIGH) ** 6)

// Where the enamel has been knocked off the steel: black at the break, rust round it and running down.
function damage() {
  return canvasMap(720, 400, c => {
    const r = random(4021)
    const spots = [[18, 30], [702, 24], [24, 372], [694, 378], [388, 4], [6, 212], [560, 392], [716, 150], [128, 396], [300, 138]]
    for (const [i, [x, y]] of spots.entries()) {
      const size = i === 9 ? 5 : 9 + r() * 13
      const run = c.createLinearGradient(0, y, 0, y + 40 + r() * 70)
      run.addColorStop(0, 'rgba(112,54,18,.55)'); run.addColorStop(1, 'rgba(112,54,18,0)')
      c.fillStyle = run
      c.fillRect(x - size * .3, y, size * .6, 110)
      for (const [grow, colour] of [[1.6, 'rgba(120,60,22,.9)'], [1, '#2c1c12'], [.45, '#5a3a22']] as const) {
        c.fillStyle = colour
        c.beginPath()
        for (let a = 0; a < 6.3; a += .5) {
          const reach = size * grow * (.55 + .7 * r())
          c.lineTo(x + Math.cos(a) * reach, y + Math.sin(a) * reach * .8)
        }
        c.fill()
      }
    }
  }, false)
}

export function iceColdSign() {
  const g = new T.Group()
  face ??= new T.MeshPhongMaterial({ map: bakedMap(maps, 'ice-cold-plate', true), emissive: '#ffffff', emissiveMap: bakedMap(maps, 'ice-cold-plate', true),
    emissiveIntensity: .07, shininess: 70, specular: '#4a4640' })
  chips ??= new T.MeshLambertMaterial({ map: damage(), transparent: true, depthWrite: false })
  rim ??= new T.MeshPhongMaterial({ color: '#8e2a1e', shininess: 60, specular: '#6a5a50' })
  const sheet = new T.PlaneGeometry(WIDE, HIGH, 30, 18), at = sheet.attributes.position
  for (let i = 0; i < at.count; i++) at.setZ(i, dome(at.getX(i), at.getY(i)))
  sheet.computeVertexNormals()
  const worn = new T.Mesh(sheet, chips)
  worn.position.z = .0004
  g.add(new T.Mesh(sheet, face), worn)
  const w = WIDE / 2, h = HIGH / 2
  for (const [a, b] of [[[-w, -h], [w, -h]], [[w, -h], [w, h]], [[w, h], [-w, h]], [[-w, h], [-w, -h]]])
    rod(g, [a[0], a[1], .002], [b[0], b[1], .002], .0038, rim, 8)
  for (const x of [-w, w]) for (const y of [-h, h]) {
    const corner = new T.Mesh(new T.SphereGeometry(.0042, 8, 6), rim)
    corner.position.set(x, y, .002)
    g.add(corner)
    const sx = x * .91, sy = y * .84, z = dome(sx, sy)
    rod(g, [sx, sy, z - .002], [sx, sy, z + .0022], .0062, '#8a8478', 12)
    rod(g, [sx - .004, sy - .0012, z + .0026], [sx + .004, sy + .0012, z + .0026], .0008, '#3a2c1c', 5)
  }
  // It also hangs by a wire from a nail, in case the screws give.
  wire(g, [[-.12, h + .004, .004], [0, h + .085, .002], [.12, h + .004, .004]], .0018, '#4a453c')
  rod(g, [0, h + .085, -.004], [0, h + .085, .008], .004, '#5a5044', 8)
  return g
}

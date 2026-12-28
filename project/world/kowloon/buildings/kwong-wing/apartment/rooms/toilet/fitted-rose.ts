import * as T from 'three'
import { random } from '../../../../../../../../engine/objects'
import { canvasMap } from '../../../../../../../materials/canvas-map'
import { tarnishedBrass } from './shower-pipe'
import { outlets, platedBell, sprayDisc } from './spray-plate'

// Provisional 1A fitting. Profiles use millimetres from the bell seat.
type Profile = [number, number][]

function turn(parent: T.Group, name: string, profile: Profile, finish: T.Material, sides = 64) {
  const points = profile.map(([r, h]) => new T.Vector2(r / 1000, h / 1000))
  const mesh = new T.Mesh(new T.LatheGeometry(points, sides), finish)
  mesh.name = name
  parent.add(mesh)
  return mesh
}

// Cut six flats through the high points, leaving circular seats at both ends.
function hexFitting(parent: T.Group, name: string, profile: Profile, brass: T.Material, flatRadius: number) {
  const mesh = turn(parent, name, profile, brass, 60)
  const p = mesh.geometry.attributes.position
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), z = p.getZ(i)
    const angle = (Math.floor(i / profile.length) % 10 - 5) * Math.PI / 30
    const limit = flatRadius / (1000 * Math.cos(angle))
    const radius = Math.hypot(x, z)
    if (radius > limit) p.setXYZ(i, x * limit / radius, p.getY(i), z * limit / radius)
  }
}

function faceFinish() {
  const map = canvasMap(384, 384, c => {
    const r = random(592)
    const scale = 384 / .118
    c.translate(192, 192)
    const wash = c.createRadialGradient(0, 0, 0, 0, 0, 192)
    wash.addColorStop(0, '#554635')
    wash.addColorStop(.19, '#a19b88')
    wash.addColorStop(.44, '#bdbbae')
    wash.addColorStop(.89, '#aca896')
    wash.addColorStop(1, '#5c5140')
    c.fillStyle = wash
    c.fillRect(-192, -192, 384, 384)
    // Broken polishing marks follow the spun plate.
    for (let i = 0; i < 2400; i++) {
      const start = r() * Math.PI * 2
      c.strokeStyle = i % 3 ? '#fffbe61c' : '#49362324'
      c.lineWidth = .3 + r() * .8
      c.beginPath()
      c.arc(0, 0, Math.sqrt(r()) * 192, start, start + .01 + r() ** 3 * .48)
      c.stroke()
    }
    for (const [radius, count] of outlets) {
      for (let i = 0; i < count; i++) {
        const angle = -2 * Math.PI * i / count
        const x = Math.cos(angle) * radius * scale, y = Math.sin(angle) * radius * scale
        const crust = r() ** 2
        const stain = c.createRadialGradient(x, y, 3.5, x, y, 8 + crust * 10)
        stain.addColorStop(0, '#5c4127')
        stain.addColorStop(.36, 'rgba(245,235,207,' + (.13 + .64 * crust) + ')')
        stain.addColorStop(1, '#b3935f00')
        c.fillStyle = stain
        c.fillRect(x - 18, y - 18, 36, 36)
        const start = r() * Math.PI * 2
        for (let j = 0; j < 12 + 85 * crust; j++) {
          const a = start + r() * 4, d = 5 + r() ** 2 * (2 + crust * 8)
          c.fillStyle = j % 4 ? '#fff5d982' : '#6941246e'
          c.fillRect(x + d * Math.cos(a), y + d * Math.sin(a), .5 + r(), .5 + r())
        }
      }
    }
  })
  return new T.MeshPhongMaterial({ map, vertexColors: true, specular: '#ada796', shininess: 45 })
}

// Preview from below the bend in the first bay. The disc spans -1.8 to -0.4 mm.
export function fittedRose(g: T.Group, x: number, y: number, z: number) {
  const head = new T.Group()
  head.position.set(x, y, z)
  g.add(head)
  const face = new T.Mesh(sprayDisc(), faceFinish())
  face.name = 'Perforated spray plate'
  face.rotation.x = Math.PI / 2
  face.position.y = -.0007
  head.add(face)

  // Leave the bores open onto a dark recess. The bevel reaches 59.36 mm.
  const bell = platedBell()
  turn(head, 'Spray chamber', [[0, 2], [54, 2], [57, -.4], [59.7, 0]], new T.MeshLambertMaterial({ color: '#211d16' }))
  turn(head, 'Shower rose', [
    [59.7, 0], [59.7, -2], [60.1, -2.6], [61, -2.9], [64.6, -2.9],
    [66.2, -2.5], [67.5, -1.3], [68, .4], [68, 5.8], [67.6, 7.4], [66.5, 8.6],
    [65, 9.1], [64, 9.1], [63.7, 9.5], [63.7, 10.4], [64, 10.8], [65.6, 11.2],
    [66, 12], [65.6, 14.6], [64.5, 17], [61, 22], [55, 28], [28, 45],
    [23, 49], [20.7, 52], [20, 54], [20, 56], [19.5, 56.6], [17, 57],
  ], bell, 60)

  // Open rings meet the underside at their edges only.
  for (const r of [23, 37.5, 52]) {
    turn(head, 'Pressed bead', [
      [r - 1, -1.8], [r - .6, -2.22], [r, -2.42], [r + .6, -2.22], [r + 1, -1.8],
    ], bell)
  }
  turn(head, 'Dished washer', [[6, -2.8], [7, -2.8], [8.5, -2.5], [9, -1.8]], bell, 60)
  const brass = tarnishedBrass().clone() as T.MeshPhongMaterial
  brass.flatShading = true
  hexFitting(head, 'Plate bolt', [[0, -6.4], [5.7, -6.4], [6.7, -5.6], [6.7, -3.4], [6, -2.8]], brass, 6.05)

  // Hollow union clears the 13 mm riser, which ends at 62 mm.
  hexFitting(head, 'Shower union', [
    [17, 57], [21, 58.8], [21, 67.5], [16, 69],
  ], brass, 18.3)
  turn(head, 'Union lip', [[16, 69], [15.9, 69.6], [15.4, 70], [13.8, 70]], bell, 60)
}

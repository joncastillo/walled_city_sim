import { plumRack } from './plum-ware'
import * as T from 'three'
import { random, rod } from '../../../../../../../../engine/objects'
import { canvasMap } from '../../../../../../../materials/canvas-map'
import { bend, metal, turned } from '../../../../../../../components/household/fittings'

const patterns = new Map<number, T.Material>()

// Inferred household transferware. Project the print across the dish so the
// branch runs into the sloping side and the bands follow the glazed rim.
function transfer(style: number) {
  if (patterns.has(style)) return patterns.get(style)!
  const ink = ['#224467', '#8d392e', '#31534a'][style]
  const map = canvasMap(256, 256, c => {
    const r = random(67 + style)
    c.fillStyle = '#ddd9bf'
    c.fillRect(0, 0, 256, 256)
    c.translate(128, 128)
    c.strokeStyle = ink
    for (const radius of [84, 90, 117, 122]) {
      c.lineWidth = radius === 117 ? 4 : 1.5
      c.beginPath()
      c.arc(0, 0, radius, 0, Math.PI * 2)
      c.stroke()
    }
    for (let i = 0; i < 32; i++) {
      c.rotate(Math.PI / 16)
      c.fillStyle = ink
      c.beginPath()
      c.ellipse(0, 103, 4, 9, -.6, 0, Math.PI * 2)
      c.fill()
    }
    c.lineWidth = 4
    c.beginPath()
    c.moveTo(-72, 45)
    c.bezierCurveTo(-8, 31, -40, -18, 42, -49)
    c.moveTo(-27, 13)
    c.lineTo(28, 5)
    c.lineTo(60, 23)
    c.moveTo(-11, -15)
    c.lineTo(-40, -49)
    c.stroke()
    for (const [x, y] of [[26, 5], [-39, -44], [40, -46], [48, 20], [-24, 21], [4, -26]]) {
      c.save()
      c.translate(x, y)
      for (let j = 0; j < 5; j++) {
        c.rotate(2 * Math.PI / 5)
        c.fillStyle = style === 2 ? '#9b443d' : ink
        c.beginPath()
        c.ellipse(0, 8, 5, 8, 0, 0, Math.PI * 2)
        c.fill()
      }
      c.fillStyle = '#dcb870'
      c.fillRect(-3, -3, 6, 6)
      c.restore()
    }
    for (let i = 0; i < 2600; i++) {
      c.fillStyle = i % 2 ? '#3a281514' : '#fff9c733'
      c.fillRect(r() * 256 - 128, r() * 256 - 128, 1, r() * 3)
    }
  })
  const m = new T.MeshPhongMaterial({ map, shininess: 44, specular: '#71644e' })
  patterns.set(style, m)
  return m
}

function print(mesh: T.Mesh, radius: number) {
  const { position, uv } = mesh.geometry.attributes
  for (let i = 0; i < uv.count; i++)
    uv.setXY(i, .5 + position.getX(i) / (2 * radius), .5 - position.getZ(i) / (2 * radius))
}

export function riceBowls(g: T.Group, x: number, y: number, z: number, count: number, style: number) {
  // Each foot ring rests on the flat centre of the bowl beneath it.
  for (let j = 0; j < count; j++) {
    const bowl = turned(g, 'Glazed rice bowl', [x, y + .012 * j, z], [
      [0, .006], [.024, .006], [.025, 0], [.03, 0], [.031, .006],
      [.045, .014], [.057, .029], [.066, .051], [.063, .052], [.054, .032],
      [.043, .019], [.031, .012], [0, .012],
    ], transfer(style), 24)
    bowl.rotation.y = j * 1.7
    print(bowl, .067)
  }
}

export function plateRack(g: T.Group, x: number, y: number, z: number, bay: number) {
  if (bay === 2) return plumRack(g, x, y, z)
  // Rails sit on the drainboard ribs. The rolled lip rests on both rails.
  const chrome = metal('#797668'), height = y + .02
  for (const dx of [-.036, .036])
    rod(g, [x + dx, height, z - .13], [x + dx, height, z + .13], .006, chrome)
  const centre = height + Math.sqrt(.099 ** 2 - .036 ** 2)
  for (let i = 0; i <= 8; i++) {
    const at = z - .111 + i * .027
    const high = i < [6, 4][bay] ? .111 : .047
    bend(g, 'Drying rack wire', [
      [x - .036, height, at], [x - .036, height + high - .012, at], [x - .03, height + high, at],
      [x + .03, height + high, at], [x + .036, height + high - .012, at], [x + .036, height, at],
    ], .003, chrome)
    if (i >= [6, 4][bay]) continue
    const dish = turned(g, 'Plum blossom plate', [x, centre, at + .003], [
      [0, 0], [.06, 0], [.093, .015], [.092, .019], [.059, .004], [0, .004],
    ], transfer(bay), 32)
    print(dish, .095)
    dish.rotation.x = Math.PI / 2
  }
}

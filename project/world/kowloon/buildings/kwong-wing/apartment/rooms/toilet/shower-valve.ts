import { tarnishedBrass } from './shower-pipe'
import { canvasMap } from '../../../../../../../materials/canvas-map'
import * as T from 'three'
import { random, rod } from '../../../../../../../../engine/objects'
import { metal, turned } from '../../../../../../../components/household/fittings'
import { tier } from '../../../../../../../../engine/quality'

export function handwheel(g: T.Group) {
  const paint = enamel()
  const low = tier === 'low'
  const wheel = new T.Mesh(new T.TorusGeometry(.028, .0055, low ? 7 : 12, low ? 30 : 80), paint)
  const points = wheel.geometry.attributes.position
  for (let i = 0; i < points.count; i++) {
    const angle = Math.atan2(points.getY(i), points.getX(i))
    const lobes = 1 - .054 * Math.cos(angle * 5)
    points.setXY(i, points.getX(i) * lobes, points.getY(i) * lobes)
  }
  wheel.geometry.computeVertexNormals()
  wheel.rotation.x = Math.PI / 2
  wheel.name = 'Cast stopcock wheel'
  g.add(wheel)
  for (let i = 0; i < 3; i++) {
    const angle = i * Math.PI * 2 / 3
    rod(g, [0, 0, 0], [.028 * Math.cos(angle), 0, .028 * Math.sin(angle)], .004, paint, 12)
  }
  rod(g, [0, -.008, 0], [0, .006, 0], .011, paint, 20)
  rod(g, [0, .006, 0], [0, .01, 0], .007, tarnishedBrass(), 6)
  // Leave room to grip the wheel between the packing nut and the spokes.
  const bronze = tarnishedBrass()
  rod(g, [0, -.045, 0], [0, -.007, 0], .006, bronze, 16)
  rod(g, [0, -.047, 0], [0, -.037, 0], .012, bronze, 6)
  turned(g, 'Valve bonnet', [0, 0, 0], [
    [0, -.083], [.017, -.083], [.019, -.079], [.019, -.061], [.018, -.059], [.014, -.059],
    [.014, -.052], [.014, -.051], [.013, -.046], [0, -.046],
  ], metal('#827f70'), 24)
  rod(g, [0, -.059, 0], [0, -.052, 0], .019, bronze, 6)
}

let green: T.Material
function enamel() {
  if (green) return green
  const map = canvasMap(256, 96, c => {
    const r = random(819)
    c.fillStyle = '#345f58'
    c.fillRect(0, 0, 256, 96)
    for (let i = 0; i < 2200; i++) {
      c.fillStyle = i % 2 ? '#8bc4b235' : '#152d2c45'
      c.fillRect(r() * 256, r() * 96, 1, 1)
    }
    for (let i = 0; i < 74; i++) {
      const x = (i % 5 * 51 + r() ** 2 * 40) % 256, y = r() * 96
      for (let j = 0; j < 9; j++) {
        const a = x + r() * 4, b = y + r() * 6
        c.fillStyle = '#abc6ac92'
        c.fillRect(a, b + 1, 1, 2)
        c.fillStyle = j % 3 ? '#483526' : '#905f3d'
        c.fillRect(a, b, 1.3, 2)
      }
    }
  })
  green = new T.MeshPhongMaterial({ map, specular: '#738c7c', shininess: 18 })
  return green
}

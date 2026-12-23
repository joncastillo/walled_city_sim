import * as T from 'three'
import { random, rod } from '../../../../../../../engine/objects'
import { metal } from '../../../../../../../components/household/fittings'
import { canvasMap } from '../../../../../../../materials/canvas-map'

let plate: T.BufferGeometry
let nickel: T.Material
function sprayFace() {
  if (plate) return
  const disc = new T.Shape()
  for (let i = 0; i < 64; i++) {
    const angle = i * Math.PI / 32
    disc[i ? 'lineTo' : 'moveTo'](.059 * Math.cos(angle), .059 * Math.sin(angle))
  }
  disc.closePath()
  const outlets = [[.016, 9], [.03, 17], [.045, 25]]
  for (const [radius, count] of outlets) {
    for (let i = 0; i < count; i++) {
      const angle = i * Math.PI * 2 / count
      const aperture = new T.Path()
      aperture.absarc(radius * Math.cos(angle), radius * Math.sin(angle), .00145, 0, Math.PI * 2, true)
      disc.holes.push(aperture)
    }
  }
  plate = new T.ExtrudeGeometry(disc, {
    depth: .0008, bevelSize: .00035, bevelThickness: .0003, bevelSegments: 1, curveSegments: 5,
  })
  const { position, uv } = plate.attributes
  for (let i = 0; i < position.count; i++)
    uv.setXY(i, .5 + position.getX(i) / .118, .5 + position.getY(i) / .118)
  // Shade the inside of each bore, leaving the outer rolled edge bright.
  const color = new T.BufferAttribute(new Float32Array(position.count * 3), 3)
  for (let i = 0; i < position.count; i++) {
    const inside = Math.hypot(position.getX(i), position.getY(i)) < .056
    const v = inside && plate.attributes.normal.getZ(i) < .95 ? .09 : 1
    color.setXYZ(i, v, v, v)
  }
  plate.setAttribute('color', color)
  const map = canvasMap(192, 192, c => {
    c.fillStyle = '#b8b5a7'
    c.fillRect(0, 0, 192, 192)
    c.translate(96, 96)
    const r = random(592)
    for (let i = 0; i < 2100; i++) {
      c.fillStyle = i % 3 ? '#fff6e12a' : '#47352133'
      c.fillRect(r() * 192 - 96, r() * 192 - 96, 1 + r() ** 5 * 6, .7)
    }
    for (const [radius, count] of outlets) {
      for (let i = 0; i < count; i++) {
        const a = -i * Math.PI * 2 / count
        const x = Math.cos(a) * radius * 192 / .118
        const y = Math.sin(a) * radius * 192 / .118
        const lime = c.createRadialGradient(x, y, 2, x, y, 4 + r() * 5)
        lime.addColorStop(0, '#745331')
        lime.addColorStop(.32, '#fffbdbbc')
        lime.addColorStop(1, '#e0dcc300')
        c.fillStyle = lime
        c.fillRect(x - 9, y - 9, 18, 18)
        for (let j = 0; j < 16; j++) {
          c.fillStyle = j % 3 ? '#fffdee93' : '#64402d5e'
          c.fillRect(x + r() * 10 - 5, y + r() * 10 - 5, 1, 1)
        }
      }
      c.strokeStyle = '#797564'
      c.beginPath()
      c.arc(0, 0, radius * 192 / .118 + 10, 0, Math.PI * 2)
      c.stroke()
    }
  })
  nickel = new T.MeshPhongMaterial({ map, vertexColors: true, shininess: 27, specular: '#aea591' })
}

export function sprayPlate(g: T.Group, x: number, y: number, z: number) {
  sprayFace()
  const face = new T.Mesh(plate, nickel)
  face.name = 'Perforated spray plate'
  face.rotation.x = Math.PI / 2
  face.position.set(x, y - .0007, z)
  g.add(face)
  rod(g, [x, y - .00035, z], [x, y, z], .058, '#201d17', 32)
  rod(g, [x, y - .005, z], [x, y - .0015, z], .007, metal('#6b624e'), 6)
}

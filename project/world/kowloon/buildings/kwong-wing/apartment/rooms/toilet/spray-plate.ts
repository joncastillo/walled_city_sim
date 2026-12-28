import * as T from 'three'
import { random, rod } from '../../../../../../../../engine/objects'
import { metal } from '../../../../../../../components/household/fittings'
import { canvasMap } from '../../../../../../../materials/canvas-map'

export const outlets = [[.016, 9], [.03, 17], [.045, 25]]

let plate: T.BufferGeometry
let nickel: T.Material
export function sprayDisc() {
  if (plate) return plate
  const disc = new T.Shape()
  for (let i = 0; i < 64; i++) {
    const angle = i * Math.PI / 32
    disc[i ? 'lineTo' : 'moveTo'](.059 * Math.cos(angle), .059 * Math.sin(angle))
  }
  disc.closePath()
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
  return plate
}

function sprayFace() {
  if (nickel) return
  sprayDisc()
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
        lime.addColorStop(.32, 'rgba(255,251,219,' + (.08 + r() ** 2 * .85) + ')')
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

let shell: T.Material
export function platedBell() {
  if (shell) return shell
  const map = canvasMap(384, 192, c => {
    const r = random(176)
    const sheen = c.createLinearGradient(0, 0, 384, 0)
    for (const [i, tint] of ['#817969', '#aba698', '#8e856d', '#d5d1c3', '#918b7d',
      '#858070', '#b8b3a5', '#ada28d', '#817969'].entries()) sheen.addColorStop(i / 8, tint)
    c.fillStyle = sheen
    c.fillRect(0, 0, 384, 192)
    for (let i = 0; i < 3100; i++) {
      c.fillStyle = i % 2 ? '#5047351d' : '#fff8dd1e'
      c.fillRect(r() * 384, r() * 192, r() ** 4 * 32 + 1, .75)
    }
    // Plating breaks through around the lower rolled edge.
    for (let i = 0; i < 120; i++) {
      const x = r() * 384, y = 108 + r() * 52
      for (let j = 0; j < 17; j++) {
        c.fillStyle = j % 3 ? '#73503366' : '#eee8d278'
        c.fillRect(x + r() * 8, y + r() * 5, 1, 1)
      }
    }
  })
  shell = new T.MeshPhongMaterial({ map, specular: '#928b79', shininess: 33 })
  return shell
}

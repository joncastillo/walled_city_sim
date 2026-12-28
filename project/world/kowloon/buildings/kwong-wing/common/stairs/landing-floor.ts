import * as T from 'three'
import { random } from '../../../../../../../engine/objects'
import { canvasMap } from '../../../../../../materials/canvas-map'
import { turnMosaic, turnWear } from './turn-mosaic'

// Preserve the old concrete edges and underside. Separate the existing
// two top triangles without adding another surface to the walking plane.
export function landingFloor(slab: T.Mesh, tileStep: (step: T.Mesh, direction: 0) => void, half = false) {
  const shell = slab.clone()
  const relief = half ? turnMosaic((shell.geometry as T.BoxGeometry).parameters) : undefined
  const { uv, normal, position } = shell.geometry.attributes
  const indices = Array.from(shell.geometry.index!.array)
  if (!relief) {
    const top = indices.filter(i => normal.getY(i) > .5)
    const corners = Array.from(new Set(top))
    const face = new T.BufferGeometry()
    face.setAttribute('position', new T.Float32BufferAttribute(corners.flatMap(i =>
      [position.getX(i), position.getY(i), position.getZ(i)]), 3))
    face.setAttribute('normal', new T.Float32BufferAttribute(corners.flatMap(() => [0, 1, 0]), 3))
    face.setAttribute('uv', new T.Float32BufferAttribute(corners.flatMap(i =>
      [uv.getX(i), 1 - (1 - uv.getY(i)) * 990 / 1024]), 2))
    face.setIndex(top.map(i => corners.indexOf(i)))
    slab.geometry = face
  }
  tileStep(shell, 0)
  shell.geometry.setIndex(indices.filter(i => normal.getY(i) <= .5))
  shell.geometry.clearGroups()
  slab.parent!.add(shell)
  const columns = half ? 32 : 48, width = 16 * columns
  const r = random(half ? 1921 : 1916)
  const map = canvasMap(width, 1024, c => {
    c.fillStyle = '#746d61'
    c.fillRect(0, 0, width, 1024)
    for (let j = 0; j < 66; j++) for (let i = 0; i < columns; i++) {
      const edge = Math.min(i, j, columns - 1 - i, 65 - j)
      const x = i * 16 + .55 + r() * .4, y = j * 15 + .55 + r() * .4
      const path = Math.exp(-(((i - (half ? 10 : 35)) / 11) ** 2))
      const worn = half ? turnWear(i, j) : path * (.58 + .42 * Math.sin(j * .14))
      const wall = half ? Math.min(j, 65 - j, columns - 1 - i) : Math.min(i, 65 - j, columns - 1 - i)
      const value = (edge === 1 ? (half ? 112 : 94) : 160) + 26 * (r() - .5) + 23 * worn - 43 * Math.exp(-wall / 3.3)
      const replaced = half ? (i === 9 && j === 27) || (i === 13 && j === 41) : (i === 26 && j === 34) || (i === 20 && j === 26) ||
        (i > 38 && i < 42 && j === 24) || (i === 40 && j === 23) || (i === 15 && j > 58 && j < 62)
      const chip = r() < (edge < 3 ? .29 : .055) ? r() * 6 : .7
      const joint = 70 + 50 * r() + worn * 14
      c.fillStyle = 'rgb(' + joint + ',' + (joint - 8) + ',' + (joint - 16) + ')'
      c.fillRect(x, y, 15.1 + r() * .8, 14.1 + r() * .8)
      c.save()
      c.translate(x + 7.3, y + 6.8)
      const sx = r() < .5 ? 1 : -1, sy = r() < .5 ? 1 : -1
      relief?.tile(i, j, x, y, chip, sx, sy, worn)
      c.scale(sx, sy)
      c.translate(-x - 7.3, -y - 6.8)
      c.beginPath()
      c.moveTo(x + chip, y)
      c.lineTo(x + 14.6, y)
      c.lineTo(x + 14.6, y + 13.6)
      c.lineTo(x, y + 13.6)
      c.lineTo(x, y + chip * .75)
      c.lineTo(x + chip * .23, y + chip * .63)
      c.lineTo(x + chip * .35, y + chip * .17)
      c.closePath()
      c.fillStyle = 'rgb(' + value + ',' + (value - (half ? 3 : 4)) + ',' + (value - (half ? 8 : 12)) + ')'
      if (replaced) c.fillStyle = (half ? i < 10 : j % 2) ? '#797974' : '#b6b4a8'
      c.fill()
      c.restore()
      c.fillStyle = '#fff4cf48'
      if (!half) c.fillRect(x + chip, y, 14 - chip, .85)
      const pits = half ? 2 + 26 * r() ** 2 + 9 * Math.exp(-edge / 4) : 4 + 18 * (1 - worn)
      for (let k = 0; k < pits; k++) {
        c.fillStyle = r() < .54 ? '#3d2c1e3d' : '#faf1de47'
        c.fillRect(x + r() * 14, y + r() * 13, .5 + r(), .6 + r())
      }
    }
    for (const [i, j] of half ? [[9, 27]] : [[26, 34], [20, 26], [39, 24], [15, 60]]) {
      const x = 16 * i, y = 15 * j
      c.fillStyle = '#514b41'
      c.beginPath()
      c.moveTo(x, y + 9)
      c.lineTo(x + 3, y + 12)
      c.lineTo(x + 8, y + 13)
      c.lineTo(x + 10, y + 15)
      c.strokeStyle = '#dcd4b9'
      c.lineWidth = 1.6
      c.stroke()
      c.lineTo(x, y + 15)
      c.fill()
      c.fillStyle = '#857762'
      c.fillRect(x + 1, y + 12, 1.5, 2)
      c.fillRect(x + 3, y + 13.4, 3, .8)
    }
    for (let k = 0; k < (half ? 3150 : 4400); k++) {
      const x = k % 3 ? r() * width : (k % 2 ? width - 110 * r() ** 2 : 110 * r() ** 2)
      const y = k % 5 ? r() * 1024 : 999 - 90 * r() ** 2
      const radius = 1.5 + (x < 85 || x > width - 83 || y > 900 ? 30 : 11) * r() ** 3
      const stain = c.createRadialGradient(x, y, 0, x, y, radius)
      stain.addColorStop(0, k % 6 ? '#2c29243c' : '#f5e2c02b')
      stain.addColorStop(1, '#402e1900')
      c.fillStyle = stain
      c.fillRect(x - radius, y - radius, radius * 2, radius * 2)
    }
    if (half) {
      const socket = c.createRadialGradient(30, 495, 8, 30, 495, 48)
      socket.addColorStop(0, '#361e12ba')
      socket.addColorStop(.26, '#6939177a')
      socket.addColorStop(1, '#50332700')
      c.fillStyle = socket
      for (let i = 0; i < 5; i++) for (let j = 29; j < 37; j++) {
        const x = 16 * i, y = 15 * j
        c.globalAlpha = .32 + .68 * Math.abs(Math.sin(i * 23 + j * 5))
        c.fillRect(x, y, 16, 1.6)
        c.fillRect(x, y, 1.6, 15)
        if ((i + j) % 3) c.fillRect(x, y, 11 + (j % 6), 14)
      }
      c.globalAlpha = 1
    }
  })
  const roughnessMap = canvasMap(width, 1024, c => {
    c.fillStyle = '#eeeeee'
    c.fillRect(0, 0, width, 1024)
    for (let j = 0; j < 66; j++) for (let i = 0; i < columns; i++) {
      const distance = (i - (half ? 12 : 30) - 6 * Math.cos(j * .1)) / 10
      const shade = half ? 182 + 36 * r() - 78 * turnWear(i, j) : 176 + 45 * r() - 75 * Math.exp(-(distance ** 2))
      c.fillStyle = 'rgb(' + shade + ',' + shade + ',' + shade + ')'
      c.fillRect(i * 16 + 1, j * 15 + 1, 14, 13)
    }
  })
  roughnessMap.colorSpace = T.NoColorSpace
  if (relief) {
    slab.geometry = relief.geometry()
    slab.material = new T.MeshStandardMaterial({ map, roughnessMap, roughness: .86 })
  } else {
    slab.material = new T.MeshStandardMaterial({ map, bumpMap: map, bumpScale: 1.04, roughnessMap, roughness: .59 })
  }
}

import { courses, returnRiser, returnRoughness } from './return-riser'
import * as T from 'three'
import { random } from '../../../../../../../engine/objects'
import { canvasMap } from '../../../../../../materials/canvas-map'

// Both flights expose the short ends of the treads toward the centre.
// Keep the nosing and underside on the existing stair finish.
export function flightTiles(ascending: boolean, rise: number) {
  const r = random(ascending ? 4906 : 4862)
  const map = canvasMap(768, 1024, c => {
    c.fillStyle = '#716c62'
    c.fillRect(0, 0, 768, 1024)
    for (let i = 0; i < 8; i++) {
      const row = 128 * i
      for (let j = 0; j < 34; j++) for (let k = 0; k < 8; k++) {
        const x = j * 16 + .4 + r() * .6, y = row + k * 16 + .4 + r() * .6
        const edge = Math.min(j, 33 - j, k + .6)
        const wear = Math.exp(-(((j - 16 - 2 * Math.sin(i)) / 8) ** 2))
        const tone = (ascending ? 21 : 12) * wear + 163 + (r() - .5) * 24 - 55 * Math.exp(-edge / 2)
        c.fillStyle = 'rgb(' + tone + ',' + (tone - 4) + ',' + (tone - 13) + ')'
        c.fillRect(x, y, 14.7, 14.7)
        c.fillStyle = '#f1e8cf65'
        c.fillRect(x, y, 14, .7)
        const pits = 1 + r() ** 2 * (21 - 12 * wear) + 8 * Math.exp(-edge)
        for (let h = 0; h < pits; h++) {
          c.fillStyle = r() < .6 ? '#33272236' : '#efece826'
          c.fillRect(x + r() * 14, y + r() * 14, .75 + r(), .75 + r())
        }
      }
      // Three inset grip lines stop short of the rounded stone lip.
      c.fillStyle = '#948975'
      c.fillRect(0, row + 103, 544, 25)
      for (let k = 0; k < 3; k++) {
        const y = row + 107 + 6 * k
        c.fillStyle = '#302e28'
        c.fillRect(0, y, 544, 2.8)
        c.fillStyle = '#dacbae'
        c.fillRect(0, y + 3, 544, .9)
      }
      c.fillStyle = '#7f796e'
      c.fillRect(548, row, 220, 128)
      c.fillStyle = '#544d41'
      c.fillRect(548, row + 7, 220, 2)
      for (let j = 0; j < 11; j++) {
        c.fillStyle = j % 2 ? '#9f9a89' : '#a8a28f'
        c.fillRect(560 + j * 20.5, row, 19.5, 6)
      }
      // Dark mortar below the tile course, with fines at the joint
      // between each tread and the sloping concrete waist.
      const edge = c.createLinearGradient(0, row + 68, 0, row + 128)
      edge.addColorStop(0, '#322d2600')
      edge.addColorStop(1, '#322d26ad')
      c.fillStyle = edge
      c.fillRect(548, row + 68, 220, 60)
      for (let j = 0; j < 90; j++) {
        const x = 552 + r() * 185
        const depth = 3 + r() * 16
        c.fillStyle = r() < .6 ? '#2d272326' : '#b4a28818'
        c.fillRect(x, row + 128 - depth, r() * 5, depth)
      }
      for (let k = 0; k < 640; k++) {
        const x = r() * 768, y = row + r() * 128
        const radius = 1 + r() ** 3 * (x > 548 ? 26 : 10)
        const dirt = c.createRadialGradient(x, y, 0, x, y, radius)
        dirt.addColorStop(0, k % 6 === 0 ? '#ddd2b039' : '#362d1d32')
        dirt.addColorStop(1, '#35291c00')
        c.fillStyle = dirt
        c.fillRect(x - radius, y - radius, radius * 2, radius * 2)
      }
      if (ascending && (i === 0 || i === 3 || i === 7)) {
        const base = c.createRadialGradient(527, row + 64, 13, 527, row + 64, 41)
        base.addColorStop(0, '#311f14bb')
        base.addColorStop(.3, '#61301866')
        base.addColorStop(1, '#63381900')
        c.fillStyle = base
        c.fillRect(480, row + 16, 64, 96)
        for (let k = 2; k <= 5; k++) {
          c.fillRect(494 + k, row + 16 * k, 44, 1.5)
          c.fillRect(511, row + 16 * k, 1.8, 16)
          c.fillRect(527, row + 16 * k, 1.7, 15)
        }
      }
      for (let k = 0; k < 8500; k++) {
        c.fillStyle = r() < .5 ? '#3a332724' : '#ece8d81c'
        c.fillRect(548 + r() * 220, row + r() * 128, .6 + r() * 2, .5 + r() * 2)
      }
    }
  })
  const finish = new T.MeshStandardMaterial({ map, bumpMap: map, bumpScale: .53, roughness: .49 })
  const riser = riserPaint(ascending)
  return (step: T.Mesh, i: number) => {
    const { position, normal } = step.geometry.attributes
    const { width, height, depth } = (step.geometry as T.BoxGeometry).parameters
    const indices = Array.from(step.geometry.index!.array)
    const tread = (n: number) => normal.getY(n) > .5 || (ascending ? normal.getZ(n) > .5 : normal.getZ(n) < -.5)
    const front = (n: number) => ascending ? normal.getX(n) < -.5 : normal.getX(n) > .5
    const panels = [indices.filter(tread), indices.filter(front)]
    step.geometry.setIndex(indices.filter(n => !tread(n) && !front(n)))
    step.geometry.clearGroups()
    for (const [kind, visible] of panels.entries()) {
      if (kind && !ascending) {
        const face = new T.Mesh(returnRiser(step.geometry as T.BoxGeometry, rise, i), riser)
        face.position.copy(step.position)
        face.name = 'Return riser ' + i
        step.parent!.add(face)
        continue
      }
      const corners = Array.from(new Set(visible))
      const surface = new T.BufferGeometry()
      const uv: number[] = []
      for (const n of corners) {
        const x = .5 + (ascending ? -1 : 1) * position.getX(n) / width, y = .5 - position.getY(n) / height
        const z = .5 + position.getZ(n) / depth, top = normal.getY(n) > .5
        if (kind) uv.push((1 + z * 542) / 544, 1 - (96 * i + 1 + 94 * y) / 768)
        else uv.push((top ? 1 + z * 542 : 560 + x * 164) / 768, 1 - (128 * i + 1 + 126 * (top ? x : y)) / 1024)
      }
      for (const attr of ['position', 'normal']) {
        const a = step.geometry.attributes[attr]
        surface.setAttribute(attr, new T.Float32BufferAttribute(corners.flatMap(n => [a.getX(n), a.getY(n), a.getZ(n)]), 3))
      }
      surface.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
      surface.setIndex(visible.map(n => corners.indexOf(n)))
      const face = new T.Mesh(surface, kind ? riser : finish)
      face.position.copy(step.position)
      face.name = (ascending ? 'Ascending ' : 'Return ') + (kind ? 'riser ' : 'tread ') + i
      step.parent!.add(face)
    }
  }
}

// Vertical faces have their own grout, glaze and streaks under the lip.
function riserPaint(ascending: boolean) {
  const r = random(ascending ? 7643 : 3167)
  const map = canvasMap(544, 768, c => {
    c.fillStyle = '#655f54'
    c.fillRect(0, 0, 544, 768)
    for (let i = 0; i < 8; i++) {
      const row = 96 * i
      const rows = ascending ? 6 : courses
      const pitch = 96 / rows
      for (let j = 0; j < 34; j++) for (let k = 0; k < rows; k++) {
        const x = 16 * j + .4 + .5 * r(), y = row + k * pitch + .6
        const value = 150 + (r() - .5) * 22 - 25 * Math.exp(-Math.min(j, 33 - j) / 3)
        c.fillStyle = 'rgb(' + value + ',' + (value - 3) + ',' + (value - 8) + ')'
        c.fillRect(x, y, 14.7, pitch - 1.1)
        c.fillStyle = '#f7e5c242'
        if (ascending) c.fillRect(x + .6, y, 13.3, .75)
        const specks = 4 + r() ** 2 * 21
        for (let n = 0; n < specks; n++) {
          c.fillStyle = r() < .6 ? '#1c100b2e' : '#eee4ce32'
          c.fillRect(x + r() * 14, y + r() * (pitch - 2), .5 + r(), .6 + r())
        }
      }
      for (let k = 0; k < 900; k++) {
        const x = r() * 544, y = row + 78 + 4 * Math.sin(2 * i + x / 61) - r() ** 3 * 72
        const size = 1 + r() ** 3 * 9
        const spot = c.createRadialGradient(x, y, 0, x, y, size)
        spot.addColorStop(0, k % 7 ? '#34291e3a' : '#e2d8c149')
        spot.addColorStop(1, '#34291e00')
        c.fillStyle = spot
        c.fillRect(x - size, y - size, size * 2, size * 2)
      }
      for (let k = 0; k < 4; k++) {
        const left = 123 + r() * 257, high = row + 47 + r() * 25
        for (let n = 0; n < 18; n++) {
          c.fillStyle = n % 5 ? '#29231b20' : '#e1d8bf30'
          const x = r() * 25
          c.fillRect(left + x, high + r() * 5 - x * .15, r() * 11, .5 + r())
        }
      }
      if (!ascending) {
        // Grit gathers in the toe joint, especially against the south wall.
        for (let n = 0; n < 450; n++) {
          const x = 544 * (1 - r() ** 2)
          c.fillStyle = n % 4 ? '#30281b73' : '#c7b89c60'
          c.fillRect(x, row + 95 - r() ** 3 * (4 + 11 * (x / 544) ** 6), .5 + r() * 1.6, .4 + r())
        }
      }
      const edge = c.createLinearGradient(0, row, 0, row + 96)
      edge.addColorStop(0, '#241b14b9')
      edge.addColorStop(.25, '#49332514')
      edge.addColorStop(.61 + .09 * Math.sin(i * 2), '#49332500')
      edge.addColorStop(.88 + .06 * Math.cos(i), '#32211654')
      c.fillStyle = edge
      c.fillRect(0, row, 544, 96)
    }
  })
  if (!ascending) return new T.MeshStandardMaterial({ map, roughnessMap: returnRoughness() })
  return new T.MeshStandardMaterial({ map, bumpMap: map, bumpScale: 2.2, roughness: .32 })
}

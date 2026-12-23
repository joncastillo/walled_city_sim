import * as T from 'three'
import { random } from '../../../../../../engine/objects'
import { canvasMap } from '../../../../../../materials/canvas-map'

// The return exposes the short end of every tread to the lower flight.
// Keep the riser, nosing and underside on the existing stair finish.
export function returnTreads() {
  const r = random(4862)
  const map = canvasMap(768, 1024, c => {
    c.fillStyle = '#716c62'
    c.fillRect(0, 0, 768, 1024)
    for (let i = 0; i < 8; i++) {
      const row = 128 * i
      for (let j = 0; j < 34; j++) for (let k = 0; k < 8; k++) {
        const x = j * 16 + .4 + r() * .6, y = row + k * 16 + .4 + r() * .6
        const edge = Math.min(j, 33 - j, k + .6)
        const wear = Math.exp(-(((j - 16 - 2 * Math.sin(i)) / 8) ** 2))
        const tone = 12 * wear + 163 + (r() - .5) * 24 - 55 * Math.exp(-edge / 2)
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
      for (let k = 0; k < 8500; k++) {
        c.fillStyle = r() < .5 ? '#3a332724' : '#ece8d81c'
        c.fillRect(548 + r() * 220, row + r() * 128, .6 + r() * 2, .5 + r() * 2)
      }
    }
  })
  const finish = new T.MeshStandardMaterial({ map, bumpMap: map, bumpScale: .53, roughness: .49 })
  return (step: T.Mesh, i: number) => {
    const { position, normal } = step.geometry.attributes
    const { width, height, depth } = (step.geometry as T.BoxGeometry).parameters
    const take = (n: number) => normal.getY(n) > .5 || normal.getZ(n) < -.5
    const indices = Array.from(step.geometry.index!.array)
    const visible = indices.filter(take)
    const corners = Array.from(new Set(visible))
    const surface = new T.BufferGeometry()
    const uv: number[] = []
    for (const n of corners) {
      const x = .5 + position.getX(n) / width, y = .5 - position.getY(n) / height
      const z = .5 + position.getZ(n) / depth, top = normal.getY(n) > .5
      uv.push((top ? 1 + z * 542 : 560 + x * 164) / 768, 1 - (128 * i + 1 + 126 * (top ? x : y)) / 1024)
    }
    for (const attr of ['position', 'normal']) {
      const a = step.geometry.attributes[attr]
      surface.setAttribute(attr, new T.Float32BufferAttribute(corners.flatMap(n => [a.getX(n), a.getY(n), a.getZ(n)]), 3))
    }
    surface.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
    surface.setIndex(visible.map(n => corners.indexOf(n)))
    step.geometry.setIndex(indices.filter(n => !take(n)))
    step.geometry.clearGroups()
    const face = new T.Mesh(surface, finish)
    face.position.copy(step.position)
    face.name = 'Return tread ' + i
    step.parent!.add(face)
  }
}

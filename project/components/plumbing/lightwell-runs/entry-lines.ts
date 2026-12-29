import * as T from 'three'
import { box, random, wire, type XYZ } from '../../../../engine/objects'
import { canvasMap } from '../../../materials/canvas-map'

// Three twisted strands, with dirt in the grooves. One repeat per 12 cm.
function cord(seed: number) {
  const r = random(seed)
  const map = canvasMap(256, 96, c => {
    c.fillStyle = '#b5a27c'
    c.fillRect(0, 0, 256, 96)
    for (let y = -256; y < 96; y += 32) {
      const twist = c.createLinearGradient(0, y, -16, y + 16)
      twist.addColorStop(0, '#4c3927')
      twist.addColorStop(.18, '#92805e')
      twist.addColorStop(.52, '#cebe9c')
      twist.addColorStop(1, '#4c3927')
      c.fillStyle = twist
      c.beginPath()
      c.moveTo(0, y)
      c.lineTo(256, y + 256)
      c.lineTo(256, y + 288)
      c.lineTo(0, y + 32)
      c.fill()
    }
    for (let i = 0; i < 1800; i++) {
      const x = r() * 256, y = r() * 96, length = r() * 9
      c.strokeStyle = i % 3 ? '#31241640' : '#fff4d54a'
      c.beginPath()
      c.moveTo(x, y)
      c.lineTo(x + length, y + length)
      c.stroke()
    }
  })
  return new T.MeshStandardMaterial({ map, bumpMap: map, bumpScale: .35, roughness: .93 })
}

// Two groups above the passage. Keep each line in its own vertical plane
// between the shutter frame and the end wall. All distances in metres.
export function entryLines(group: T.Group, hw: number, hd: number, head: number, plate: T.Material, seed: number) {
  const material = cord(seed)
  const span = hw - .0115
  for (const high of [false, true]) {
    const centre = hd - (high ? .119 : .214)
    const left = head + (high ? 1.39 : .8), right = head + (high ? 1.16 : .48)
    for (const side of [-1, 1]) {
      box(group, [side * (hw - .006), side < 0 ? left : right, centre], [.009, .052, .078], plate)
    }
    for (const [offset, slack, radius] of [[-.024, .04, .008], [0, 0, .009], [.024, .135, .006]]) {
      const sag = (high ? .255 : .21) + slack
      const path: XYZ[] = []
      for (let j = 0; j <= 8; j++) {
        const t = j / 8
        path.push([span * (2 * t - 1), left + (right - left) * t - 4 * sag * t * (1 - t), centre + offset])
      }
      const line = wire(group, path, radius, material)
      const geometry = line.geometry as T.TubeGeometry
      const { position, uv } = geometry.attributes
      const turns = geometry.parameters.path.getLength() / .12
      // Trim both ends parallel to the plates, leaving a millimetre clear.
      for (let i = 0; i < position.count; i++) {
        const u = uv.getX(i)
        if (u === 0 || u === 1) position.setX(i, u === 0 ? -span : span)
        uv.setX(i, u * turns)
      }
      geometry.computeVertexNormals()
    }
  }
}

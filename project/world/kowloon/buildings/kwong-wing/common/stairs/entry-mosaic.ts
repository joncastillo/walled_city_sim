import * as T from 'three'
import { random } from '../../../../../../../engine/objects'
import { canvasMap } from '../../../../../../materials/canvas-map'

// P38 shows grit in the junction of the riser and the tread. The lower
// flight has a shorter going and a deeper concrete box than the upper one.
// Keep the shared stair tiles but map them by distance on both faces.
const top = 5, front = 113, density = 512 / 1.05

export function streetMosaic(source: T.Texture) {
  const image = source.image as HTMLCanvasElement
  const s = image.width / 1024
  const map = canvasMap(512, 1024, c => {
    const r = random(381)
    for (let i = 0; i < 4; i++) {
      c.save()
      c.translate(0, i * 256)
      c.fillStyle = '#6c675c'
      c.fillRect(0, 0, 512, 256)
      // Take the last six and a half courses before the profiled edge.
      c.drawImage(image, 0, (i * 256 + 21) * s, 512 * s, 97 * s, 0, top, 512, 97)
      // Five courses and a cut tile are visible. Continue into the overlap
      // hidden behind the preceding tread instead of stretching the riser.
      const start = (i * 256 + 153) * s
      c.drawImage(image, 0, start, 512 * s, 102 * s, 0, front, 512, 73)
      c.drawImage(image, 0, start, 512 * s, 51 * s, 0, front + 73, 512, 37)
      c.fillStyle = '#5d584125'
      c.fillRect(0, top, 512, 97)
      const dirt = c.createLinearGradient(0, top, 0, top + 97)
      dirt.addColorStop(0, '#24251ed6')
      dirt.addColorStop(.27, '#24261c40')
      dirt.addColorStop(.87, '#37332300')
      dirt.addColorStop(1, '#30291a40')
      c.fillStyle = dirt
      c.fillRect(0, top, 512, 97)
      for (let j = 0; j < 125; j++) {
        const side = r() > .5 ? 0 : 512
        const x = side + (side ? -1 : 1) * 250 * r() ** 2
        const y = j % 3 ? top + 95 * r() ** 2 : front + 74 * r()
        const radius = 4 + 24 * r()
        const patch = c.createRadialGradient(x, y, 0, x, y, radius)
        patch.addColorStop(0, j % 4 ? '#20211960' : '#b6a88456')
        patch.addColorStop(1, '#28281d00')
        c.fillStyle = patch
        c.fillRect(x - radius, y - radius, radius * 2, radius * 2)
      }
      for (let j = 0; j < 2700; j++) {
        const x = r() * 512, y = top + r() * 97
        c.fillStyle = j % 3 ? '#362e2173' : '#ddc9a36d'
        c.fillRect(x, y, .6 + 1.6 * r(), .7 + r())
      }
      c.drawImage(image, 520 * s, 860 * s, 490 * s, 152 * s, 0, 227, 512, 29)
      c.restore()
    }
  })
  return new T.MeshStandardMaterial({ map, bumpMap: map, bumpScale: .38, roughness: .77 })
}

// Called after the profile was cut. Only the visible rise sets tile pitch.
// Both the 180 mm first box and 240 mm later boxes start under the same lip.
export function streetTileUV(step: T.BoxGeometry, seed: number, drop: number) {
  const { position, normal, uv } = step.attributes
  const { width, height, depth } = step.parameters
  for (let i = 0; i < position.count; i++) {
    const x = position.getX(i), y = position.getY(i), z = position.getZ(i)
    const side = Math.abs(normal.getZ(i)) > .5
    const u = .5 + (side ? x / width : (Math.floor(seed / 4) % 2 ? z : -z) / depth)
    let v = 229 + (normal.getY(i) < -.5 ? .5 + x / width : .5 - y / height) * 24
    if (normal.getY(i) > .5) v = top + (x + width / 2) * density
    if (normal.getX(i) > .5) v = front + (height / 2 - drop - y) * density
    uv.setXY(i, u, 1 - (256 * (seed % 4) + v) / 1024)
  }
}

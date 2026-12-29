import * as T from 'three'
import { random } from '../../../../engine/objects'
import { canvasMap } from '../../../materials/canvas-map'

// Provisional folded returns on the P38 solid lights. The rim sits just behind the retaining bead.
// All dimensions in metres. Each sheet takes its own patch of the same paint map.
export function solidPanels(o: T.Object3D, posts: number[], rails: number[], seed: number) {
  const width = posts[2] - posts[0], height = rails[3]
  const panels: { left: number, right: number, bottom: number, top: number }[] = []
  for (let column = 0; column < 2; column++) {
    for (let row = 0; row < 2 + column; row++) {
      panels.push({
        left: posts[column] + .0165, right: posts[column + 1] - .0165,
        bottom: rails[row] + .0155, top: rails[row + 1] - .0155
      })
    }
  }

  const q = random(seed)
  const scale = 800
  const map = canvasMap(Math.ceil(width * scale), Math.ceil(height * scale), c => {
    c.fillStyle = '#35432e'
    c.fillRect(0, 0, c.canvas.width, c.canvas.height)
    for (const panel of panels) {
      const w = (panel.right - panel.left) * scale, h = (panel.top - panel.bottom) * scale
      c.save()
      c.translate((panel.left - posts[0]) * scale, (height - panel.top) * scale)
      c.beginPath()
      c.rect(0, 0, w, h)
      c.clip()
      // Old oil paint fades in patches. Water carries rust from the top screws down the folds.
      for (let i = 0; i < w * h / 1500; i++) {
        const x = q() * w, y = q() * h, radius = 6 + q() * 58
        const bloom = c.createRadialGradient(x, y, 0, x, y, radius)
        bloom.addColorStop(0, i % 2 ? 'rgba(174,170,129,.19)' : 'rgba(18,22,12,.38)')
        bloom.addColorStop(1, 'rgba(64,70,42,0)')
        c.fillStyle = bloom
        c.fillRect(x - radius, y - radius, radius * 2, radius * 2)
      }
      for (let i = 0; i < w / 6; i++) {
        const x = i < 8 ? (i % 2 ? 12 : w - 12) + q() * 6 - 3 : q() * w
        const run = c.createLinearGradient(0, 8, 0, 22 + q() * h)
        run.addColorStop(0, i < 8 ? 'rgba(111,57,27,.7)' : 'rgba(18,22,10,.45)')
        run.addColorStop(1, 'rgba(42,36,20,0)')
        c.fillStyle = run
        c.fillRect(x, 8, .5 + q() * q() * 5, h)
      }
      const dirt = c.createLinearGradient(0, h - (panel.bottom < .1 ? 75 : 38), 0, h - 7)
      dirt.addColorStop(0, 'rgba(46,37,19,0)')
      dirt.addColorStop(1, 'rgba(40,30,16,.85)')
      c.fillStyle = dirt
      c.fillRect(0, 0, w, h)
      for (let i = 0; i < w * 3; i++) {
        const x = q() * w, y = h - 8 - q() ** 3 * (h - 8)
        const chip = Math.min(x, w - x, y, h - y) < 18 && q() < .22
        c.fillStyle = chip ? '#64391e' : i % 3 ? 'rgba(22,19,10,.42)' : 'rgba(188,174,133,.36)'
        c.fillRect(x, y, .5 + q() * (chip ? 4 : 1), .5 + q() * 1.5)
      }
      c.restore()
    }
  })
  const paint = new T.MeshStandardMaterial({ map, roughness: .59, bumpMap: map, bumpScale: .35 })
  // Map seven spans across each axis to a flat lip, two bends and a shallow recessed field.
  const inset = [0, .012, .014, .022]
  const depth = [0, 0, .001, .007]
  for (const { left, right, bottom, top } of panels) {
    const w = right - left, h = top - bottom
    const sheet = new T.BoxGeometry(w, h, .0115, 7, 7)
    const { position, uv } = sheet.attributes
    for (let i = 0; i < position.count; i++) {
      const u = position.getX(i), v = position.getY(i)
      const a = Math.round((.5 - Math.abs(u) / w) * 7), b = Math.round((.5 - Math.abs(v) / h) * 7)
      const x = u < 0 ? left + inset[a] : right - inset[a]
      const y = v < 0 ? bottom + inset[b] : top - inset[b]
      const z = position.getZ(i) < 0 ? -.016 : -.0045 - depth[Math.min(a, b)]
      position.setXYZ(i, x - left - w / 2, y - bottom - h / 2, z + .01025)
      uv.setXY(i, (x - posts[0]) / width, y / height)
    }
    sheet.computeVertexNormals()
    const panel = new T.Mesh(sheet, paint)
    panel.position.set(left + w / 2, bottom + h / 2, -.01025)
    o.add(panel)
  }
}

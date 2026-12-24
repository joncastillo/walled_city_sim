import * as T from 'three'
import { canvasMap } from '../../../materials/canvas-map'
import { random } from '../../../engine/objects'

// Old grey green paint on pressed steel: chips through to rust, weeping runs and greasy hand marks.
export function shutterPaint(seed: number) {
  const r = random(seed + 1)
  const map = canvasMap(512, 512, c => {
    c.scale(2, 1)
    c.fillStyle = '#6f7e73'
    c.fillRect(0, 0, 256, 512)
    for (let i = 0; i < 150; i++) {
      const x = r() * 256, y = r() * 512, rad = 5 + r() * r() * 50, g = c.createRadialGradient(x, y, 0, x, y, rad)
      g.addColorStop(0, ['rgba(52,46,32,.3)', 'rgba(200,206,188,.26)', 'rgba(110,70,36,.24)'][i % 3])
      g.addColorStop(1, 'rgba(90,80,60,0)')
      c.fillStyle = g
      c.fillRect(x - rad, y - rad, rad * 2, rad * 2)
    }
    // Fine scratches where the courses grind past each other.
    for (let i = 0; i < 260; i++) {
      c.fillStyle = i % 2 ? 'rgba(40,34,24,.22)' : 'rgba(214,218,204,.2)'
      c.fillRect(r() * 256, r() * 512, 4 + r() * 30, .7)
    }
    // Chips come in small clusters, the odd one weeping.
    let cx = 0, cy = 0
    for (let i = 0; i < 150; i++) {
      if (i % 10 === 0) { cx = r() * 256; cy = r() * 512 }
      const x = cx + (r() - .5) * r() * 60, y = cy + (r() - .5) * r() * 40, rad = .4 + r() ** 3 * 4
      c.fillStyle = i % 3 ? '#63422a' : '#3e281a'
      c.beginPath()
      for (let a = 0; a < 7; a++) { const d = rad * (.5 + r()); c.lineTo(x + Math.cos(a * .9) * d * .6, y + Math.sin(a * .9) * d * 1.6) }
      c.fill()
      if (i % 9) continue
      const run = c.createLinearGradient(0, y, 0, y + 70)
      run.addColorStop(0, 'rgba(110,58,28,.55)')
      run.addColorStop(1, 'rgba(110,58,28,0)')
      c.fillStyle = run
      c.fillRect(x - 1, y, 1 + r() * 3, 30 + r() * 40)
    }
  })
  map.wrapS = map.wrapT = T.RepeatWrapping
  return new T.MeshStandardMaterial({ map, bumpMap: map, bumpScale: .3, roughness: .55, metalness: .25 })
}

const tile = .6
// Lay the paint by height and run of the opening, so round courses and flat rails share one scale.
export function paintUpright(mesh: T.Mesh) {
  mesh.updateMatrix()
  const { position, uv } = mesh.geometry.attributes, at = new T.Vector3()
  for (let i = 0; i < uv.count; i++) {
    at.fromBufferAttribute(position, i).applyMatrix4(mesh.matrix)
    uv.setXY(i, at.z / tile, (at.y + at.x * .7) / tile)
  }
}

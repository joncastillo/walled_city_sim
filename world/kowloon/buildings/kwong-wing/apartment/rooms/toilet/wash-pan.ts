import * as T from 'three'
import { random } from '../../../../../../../engine/objects'
import { canvasMap } from '../../../../../../../materials/canvas-map'

let china: T.Material

// U15: darker mineral rings in the wet well, worn ridges and marks where
// the pan meets the floor. Use a single projection across all raised parts.
function porcelain() {
  if (china) return china
  const map = canvasMap(384, 384, c => {
    const r = random(76)
    c.fillStyle = '#c5c1b5'
    c.fillRect(0, 0, 384, 384)
    for (let i = 0; i < 16; i++) {
      c.strokeStyle = '#56482c0b'
      c.lineWidth = 1 + i
      c.strokeRect(3, 6, 378, 372)
    }
    for (const y of [58,326]) {
      const stain = c.createRadialGradient(192, y, 4, 192, y, 163)
      stain.addColorStop(0, '#5e574966')
      stain.addColorStop(1, '#72614300')
      c.fillStyle = stain
      c.fillRect(27, y - 50, 330, 100)
    }
    for (let i = 0; i < 5200; i++) {
      c.fillStyle = i % 2 ? '#391e131d' : '#fff4cd38'
      c.fillRect(r() * 384, r() * 384, r() * 3, r() * 2)
    }
    // Deposits follow the inner slope towards the waste. Keep the
    // outside of the lip clear where a vertical face would stretch marks.
    for (let i = 0; i < 210; i++) {
      const angle = r() * 2 * Math.PI
      const radius = .38 + .49 * r()
      const x = 224 + 95 * Math.cos(angle) * radius
      const y = 192 + 55 * Math.sin(angle) * radius
      c.fillStyle = '#64472525'
      for (let j = 0; j < 12; j++)
        c.fillRect(x + 9 * (r() - .5), y + 5 * (r() - .5), 1.8, 1.4)
    }
    const trap = c.createRadialGradient(254, 192, 18, 254, 192, 68)
    trap.addColorStop(0, '#392d20e4')
    trap.addColorStop(.47, '#79624983')
    trap.addColorStop(1, '#87613000')
    c.fillStyle = trap
    c.fillRect(0, 0, 384, 384)
  })
  return china = new T.MeshPhongMaterial({ map, specular: '#827766', shininess: 35 })
}

export function glazePan(g: T.Group) {
  for (const part of g.children) {
    if (!(part instanceof T.Mesh) || part.name === 'Dry trap') continue
    const { position, uv } = part.geometry.attributes
    for (let i = 0; i < position.count; i++) {
      uv.setXY(i, .5 + (position.getX(i) + part.position.x) / .56,
        .5 - (position.getZ(i) + part.position.z) / .56)
    }
    part.material = porcelain()
  }
}

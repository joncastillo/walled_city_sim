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
    c.fillStyle = '#cdc4ab'
    c.fillRect(0, 0, 384, 384)
    for (let i = 0; i < 16; i++) {
      c.strokeStyle = '#56482c0b'
      c.lineWidth = 1 + i
      c.strokeRect(3, 6, 378, 372)
    }
    for (const y of [58,326]) {
      const stain = c.createRadialGradient(192, y, 4, 192, y, 163)
      stain.addColorStop(0, '#7261438c')
      stain.addColorStop(1, '#72614300')
      c.fillStyle = stain
      c.fillRect(27, y - 50, 330, 100)
    }
    for (let i = 0; i < 9600; i++) {
      c.fillStyle = i % 2 ? '#391e1321' : '#fff4cd38'
      c.fillRect(r() * 384, r() * 384, r() * 3, r() * 2)
    }
    for (let i = 0; i < 110; i++) {
      const angle = r() * 2 * Math.PI, scale = .77 + .26 * r()
      const x = 192 + 142 * Math.cos(angle) * scale
      const y = 192 + (73 + 17 * Math.sin((x - 192) / 36)) * Math.sin(angle) * scale
      c.fillStyle = '#61351a43'
      for (let j = 0; j < 11; j++)
        c.fillRect(x + 6 * (r() - .5), y + 6 * (r() - .5), 1.8, 1.4)
    }
    const trap = c.createRadialGradient(254, 192, 24, 254, 192, 88)
    trap.addColorStop(0, '#554736a8')
    trap.addColorStop(.47, '#7f67454a')
    trap.addColorStop(1, '#87613000')
    c.fillStyle = trap
    c.fillRect(0, 0, 384, 384)
  })
  return china = new T.MeshPhongMaterial({ map, specular: '#645744', shininess: 25 })
}

export function glazePan(g: T.Group) {
  for (const part of g.children) {
    if (!(part instanceof T.Mesh) || part.name === 'Trap water' || part.name === 'Anti-slip ridge') continue
    const { position, uv } = part.geometry.attributes
    for (let i = 0; i < position.count; i++) {
      uv.setXY(i, .5 + (position.getX(i) + part.position.x) / .56,
        .5 - (position.getZ(i) + part.position.z) / .56)
    }
    part.material = porcelain()
  }
}

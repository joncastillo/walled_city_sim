import * as T from 'three'
import { random } from '../../../../../../../engine/objects'
import { canvasMap } from '../../../../../../../materials/canvas-map'

let china: T.MeshPhongMaterial

// A thin deposit gathers at the lip and lower return. Leave the centre
// clear enough to read the reflected light on the old glazed surface.
export function tankGlaze() {
  if (china) return china
  const map = canvasMap(512, 320, c => {
    const r = random(151)
    c.fillStyle = '#d9d6c9'
    c.fillRect(0, 0, 512, 320)
    const edge = c.createLinearGradient(0, 0, 0, 320)
    edge.addColorStop(0, '#69502259')
    edge.addColorStop(.07, '#69502200')
    edge.addColorStop(.86, '#69502200')
    edge.addColorStop(1, '#97743e4a')
    c.fillStyle = edge
    c.fillRect(0, 0, 512, 320)
    for (let i = 0; i < 3200; i++) {
      const x = r() * 512
      const y = i % 3 ? 320 * r() : 320 - 42 * r() ** 2
      c.fillStyle = i % 2 ? '#6a4a291c' : '#fff7e526'
      c.fillRect(x, y, 1 + r(), 1 + r())
    }
  })
  china = new T.MeshPhongMaterial({ map, shininess: 52, specular: '#766f60' })
  return china
}

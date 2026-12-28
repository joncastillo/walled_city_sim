import { ochreSurround } from './ochre-surround'
import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { random } from '../../../../../../../../engine/objects'
import { canvasMap } from '../../../../../../../materials/canvas-map'

export function surround(g: T.Group, wall: number, mid: number, z: number, bay: number) {
  if (bay === 2) return ochreSurround(g, wall, mid, z)
  const map = canvasMap(384, 480, c => {
    c.fillStyle = ['#5c776e', '#684634'][bay]
    c.fillRect(0, 0, 384, 480)
    const r = random([612, 733][bay])
    for (let i = 0; i < 600; i++) {
      const edge = i < [0, 100][bay]
      const x = edge ? 370 + r() * 12 : i < 300 ? r() * 384 : [16, 79, 340, 299][i % 4] + (r() - .5) * 46
      const y = i < 300 ? 480 * r() : 480 - r() ** 2 * 22
      c.fillStyle = i % 3 ? '#f3d7a435' : '#2d1c1380'
      c.fillRect(x, y, .4 + r() ** 4 * 5, .4 + r())
    }
  })
  const enamel = new T.MeshPhongMaterial({ map, shininess: [23, 14][bay], specular: '#50483c' })
  const back = new T.Mesh(new RoundedBoxGeometry(.032, .466, .375, 4, .011), enamel)
  back.name = 'Mirror surround'
  back.position.set(wall - .016, mid, z)
  g.add(back)
}

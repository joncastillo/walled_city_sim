import { about } from '../../../../../engine/tag'
import * as T from 'three'
import { box, glow, rod } from '../../../../../engine/objects'

export function dentalWindow(g: T.Group, x: number, z: number) {
  const frame = '#607976'
  const enamel = '#dfdfc8'
  about(g, 'road-dentist-backroom', () => { box(g, [x, 1.24, z + .81], [2.63, 2.45, .06], '#b3c5b8') })
  about(g, 'road-dentist-cabinet', () => { box(g, [x + .48, .43, z + .34], [1.63, .86, .64], enamel) })
  about(g, 'road-dentist-door', () => { box(g, [x - .82, 1.16, z + .11], [.91, 2.32, .06], frame)
  box(g, [x - .82, 1.51, z + .072], [.8, 1.45, .018], '#9cb7a9')
  rod(g, [x - .48, .91, z + .043], [x - .48, 1.22, z + .043], .017, enamel) })
  about(g, 'road-dentist-window', () => { for (const offset of [-.33, .48, 1.29])
    box(g, [x + offset, 1.23, z + .04], [.042, 2.46, .063], frame)
  for (const y of [.86, 1.18, 1.51, 2.09, 2.39])
    box(g, [x + .48, y, z + .24], [1.61, .033, .39], frame) })
  about(g, 'road-dentist-tube', () => { box(g, [x + .48, 2.344, z + .31], [1.53, .052, .085], glow('#dffff7', 2)) })
  const glass = new T.Mesh(new T.PlaneGeometry(1.62, 1.52),
    new T.MeshBasicMaterial({ color: '#c4e7e5', transparent: true, opacity: .14, depthWrite: false }))
  glass.rotation.y = Math.PI
  glass.position.set(x + .48, 1.635, z + .029)
  g.add(glass)
  about(g, 'road-dentures', () => { for (const y of [.878, 1.198, 1.528]) {
    for (const dx of [-.133, .208, .738, 1.085]) {
      const cx = x + dx
      box(g, [cx, y + .027, z + .22], [.177, .054, .139], enamel)
      for (const s of [-1, 1])
        box(g, [cx, y + .087 + .034 * s, z + .203], [.144, .029, .108], '#c98176')
      for (let j = -4; j <= 4; j++)
        box(g, [cx + j * .015, y + .087, z + .134 + j*j*.0021],
          [.014, .041, .034], '#fff6d8').rotation.y = -.21 * j
    }
  } })
}

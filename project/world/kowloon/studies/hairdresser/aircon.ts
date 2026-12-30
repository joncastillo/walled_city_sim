import * as T from 'three'
import { box, rod } from '../../../../../engine/objects'
import { canvasMap } from '../../../../materials/canvas-map'
import { layout } from './layout'

// A window air conditioner set in the transom over the doorway (study-9), with its drip pipe down the jamb.
export function doorAircon(room: T.Object3D, advance: number, exteriorDrain = false) {
  const z = (layout.entryStart + layout.entryEnd) / 2, y = 2.475
  box(room, [advance - .12, y, z], [.05, .4, layout.entryEnd - layout.entryStart + .06], '#5b533c')
  const shell = new T.MeshStandardMaterial({ color: '#3a3128', roughness: .55, metalness: .25 })
  box(room, [advance - .29, y, z], [.3, .36, .74], shell)
  const face = canvasMap(384, 192, c => {
    c.fillStyle = '#4a3f31'
    c.fillRect(0, 0, 384, 192)
    c.fillStyle = '#17130f'
    c.fillRect(116, 14, 254, 164)
    c.fillStyle = '#6a604e'
    for (let line = 20; line < 174; line += 9) c.fillRect(120, line, 246, 3)
    c.fillStyle = '#2a231b'
    for (let x = 176; x < 366; x += 62) c.fillRect(x, 16, 4, 160)
    c.fillStyle = '#a39a84'
    c.fillRect(14, 112, 88, 30)
    c.fillStyle = '#1c1813'
    for (let x = 18; x < 98; x += 9) c.fillRect(x, 117, 5, 20)
    for (const x of [34, 78]) {
      c.beginPath()
      c.arc(x, 160, 13, 0, 7)
      c.fill()
      c.fillStyle = '#c9c0a8'
      c.fillRect(x - 1, 149, 3, 12)
      c.fillStyle = '#1c1813'
    }
    c.fillStyle = '#b9b09a'
    c.fillRect(14, 24, 70, 8)
    c.fillStyle = '#9c352a'
    c.fillRect(14, 40, 40, 6)
  })
  const front = new T.Mesh(new T.PlaneGeometry(.72, .345), new T.MeshStandardMaterial({ map: face, roughness: .5, metalness: .2 }))
  front.rotation.y = -Math.PI / 2
  front.position.set(advance - .442, y, z)
  room.add(front)
  if (exteriorDrain) return
  const pipe = advance - .14, jamb = layout.entryEnd + .055
  rod(room, [advance - .3, 2.3, jamb - .2], [pipe, 2.27, jamb], .012, '#b9b5a4', 8)
  rod(room, [pipe, 2.27, jamb], [pipe, .08, jamb], .012, '#b9b5a4', 8)
}

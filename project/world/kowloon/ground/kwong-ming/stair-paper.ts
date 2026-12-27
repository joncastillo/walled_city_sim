import { tag } from '../../../../../engine/tag'
import * as T from 'three'
import { random } from '../../../../../engine/objects'
import { canvasMap } from '../../../../materials/canvas-map'

export function stairPaper(g: T.Group, wallX: number, y: number, z: number) {
  const rng = random(1402)
  const map = canvasMap(768, 512, c => {
    for (let i = 0; i < 7; i++) {
      c.save()
      c.translate(85 + i * 93, 134 + rng() * 210)
      c.rotate(.22 * rng() - .11)
      c.fillStyle = i % 2 ? '#c3b494' : '#babbb0'
      c.fillRect(-69, -98, 138, 196)
      c.fillStyle = '#595248'
      for (let j = 0; j < 11; j++) c.fillRect(-54, -79 + j * 14, 53 + rng() * 55, 4)
      c.globalCompositeOperation = 'destination-out'
      for (let j = 0; j < 96; j++)
        c.fillRect(rng() * 153 - 96, rng() * 200 - 120, 4 + rng() * 27, 4 + rng() * 52)
      c.restore()
    }
    c.translate(234, 73)
    c.rotate(-.043)
    c.fillStyle = '#d8bc8f'
    c.fillRect(0, 0, 193, 358)
    c.fillStyle = '#952e22'
    c.font = 'bold 106px "Microsoft JhengHei", sans-serif'
    c.fillText('\u4e0a', 40, 112)
    c.fillText('\u6a13', 40, 222)
    c.fillRect(27, 276, 97, 21)
    c.beginPath()
    c.moveTo(111, 248)
    c.lineTo(174, 286)
    c.lineTo(111, 323)
    c.fill()
    c.globalCompositeOperation = 'destination-out'
    for (let i = 0; i < 1600; i++)
      c.fillRect(rng() * 201, 358 - rng() ** 4 * 358, 1 + rng() * 6, 2 + rng() * 10)
  })
  const paper = new T.Mesh(new T.PlaneGeometry(1.02, .68),
    new T.MeshLambertMaterial({map, alphaTest: .48}))
  paper.position.set(wallX + .004, y + 1.44, z)
  paper.rotation.y = Math.PI / 2
  g.add(tag(paper, 'home-stair-flyers'))
}

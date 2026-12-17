import * as T from 'three'
import { broom, type BroomKind } from '../../../../components/household/broom'
import { canvasMap } from '../../../../materials/canvas-map'
import { box, rod } from '../../../../engine/objects'

// Brooms for sale hang head up from a rail across the shop window.
export function broomRack(front: T.Group) {
  rod(front, [1.368, 2.1, 1.52], [1.368, 2.1, 2.36], .007, '#6f675a', 8)
  const stock: [BroomKind, number][] = [['plastic', 1.64], ['grass', 1.93], ['twig', 2.21]]
  for (const [i, [kind, z]] of stock.entries()) {
    const one = broom(31 + i * 17, kind)
    one.position.set(1.337, 2.27 - i * .03, z)
    one.rotation.set(Math.PI, Math.PI / 2, 0)
    front.add(one)
    const y = 1.86
    rod(front, [1.368, 2.1, z], [1.34, y, z + .03], .0015, '#b8452f', 5)
  }
  const card = new T.Mesh(new T.PlaneGeometry(.2, .13), new T.MeshLambertMaterial({ map: canvasMap(256, 166, c => {
    c.fillStyle = '#e8d9ac'
    c.fillRect(0, 0, 256, 166)
    c.fillStyle = '#a52a1c'
    c.textAlign = 'center'
    c.font = 'bold 74px "KaiTi",serif'
    c.fillText('\u{6383}\u{628a}', 128, 74)
    c.font = 'bold 58px Georgia,serif'
    c.fillText('$6', 128, 142)
  }) }))
  box(front, [1.332, 1.66, 1.78], [.003, .136, .206], '#cbb98a')
  card.position.set(1.329, 1.66, 1.78)
  card.rotation.y = -Math.PI / 2
  front.add(card)
}

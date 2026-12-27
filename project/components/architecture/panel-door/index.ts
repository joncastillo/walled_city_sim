import * as T from 'three'
import { box, rod } from '../../../../engine/objects'

export function panelDoor(width: number, height: number, paint: string, inset: string) {
  const leaf = new T.Group()
  box(leaf, [0, height/2, 0], [width, height, .055], paint)
  for (const side of [-1, 1]) {
    for (const level of [.26, .74]) {
      box(leaf, [side*width*.24, height*level, .037], [width*.405, height*.41, .024], inset)
    }
    const hinge = side*height*.33 + height/2
    rod(leaf, [-width/2, hinge-.052, 0], [-width/2, hinge+.052, 0], .012, '#6e573d')
  }
  const x = width*.39
  rod(leaf, [x, .97, .04], [x, .97, .112], .021, '#89632f')
  rod(leaf, [x, .97, .11], [x, .97, .143], .043, '#ddae58', 12)
  return leaf
}

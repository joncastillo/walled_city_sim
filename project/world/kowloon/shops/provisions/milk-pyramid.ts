import * as T from 'three'
import { good } from '../../../../components/retail/goods'
import { canLabel, canMetal } from '../../../../components/retail/goods/can'
import { box } from '../../../../../engine/objects'
import { shelfTag } from '../../../../components/retail/shelf-tag'
import { artMap } from '../../../../materials/painted'
import { tag } from '../../../../../engine/tag'

// Condensed milk is built into a pyramid on top of the drinks cabinet, where it catches the eye.
export function milkPyramid() {
  const g = new T.Group(), top = 1.882
  box(g, [6.34, top + .006, .515], [.3, .012, .5], '#8a6a40')
  const print = canLabel(5, 1).clone() as T.MeshStandardMaterial
  print.map = artMap('milklabel')
  const parts = { Print: print, Metal: canMetal(1) }
  for (const [row, count] of [4, 3, 2, 1].entries())
    for (let i = 0; i < count; i++) good(g, 'can', [6.27, top + .012 + row * .112, .515 + (i - (count - 1) / 2) * .098], -Math.PI / 2 + .12 * (i - row), parts, [1.2, .8, 1.2])
  const slip = shelfTag('\u7149\u5976', '$2 \u7f50', .15)
  slip.position.set(6.19, top - .03, .515)
  slip.rotation.y = -Math.PI / 2
  g.add(slip)
  return tag(g, 'shop-milk')
}

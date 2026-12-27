import * as T from 'three'
import { about, tag } from '../../../../../../engine/tag'
import { box, rod, wire } from '../../../../../../engine/objects'
import { ceilingFan } from '../../../../../components/household/ceiling-fan'
import { aged } from '../../../../../materials/oxidation'
import { flat, homeY } from './plan'

// Things the family added: a washing machine under the ladder, a ceiling fan and a door out to the cage.
export function homeExtras(g: T.Group) {
  const iron = aged('#55514a'), wood = aged('#7a5d42'), patch = aged('#6b665c')
  const fan = ceilingFan(.14, 2.6, 1.8)
  fan.position.set(-9.05, homeY + 2.4, -2.95)
  g.add(tag(fan, 'thing-ceiling-fan'))

  // Under the high end of the ladder.
  washingMachine(g, -12.18, homeY, -3.04)

  // A plank door cut into the north wall beside the window, patched with tin, for getting out to the cage.
  about(g, 'home-balcony-door', () => {
    const x = -8.27, z = flat[2] + .052, y = homeY + .006
    for (const dx of [-.29, .29]) box(g, [x + dx, y + 1, z], [.05, 2, .07], wood)
    box(g, [x, y + 2.02, z], [.67, .05, .082], wood)
    for (let i = 0; i < 4; i++)
      box(g, [x - .195 + i * .13, y + .99 + (i % 2) * .008, z], [.124, 1.96, .03], ['#6d7a63', '#5f6e5a', '#72806a', '#667257'][i])
    for (const high of [.3, 1.62]) box(g, [x, y + high, z + .025], [.52, .09, .02], wood)
    box(g, [x + .06, y + .66, z + .03], [.36, .42, .006], patch)
    for (const high of [.34, 1.62]) box(g, [x - .25, y + high, z + .04], [.09, .035, .012], iron)
    rod(g, [x + .17, y + 1.04, z + .02], [x + .17, y + 1.04, z + .09], .016, iron, 8)
    wire(g, [[x + .17, y + 1.04, z + .085], [x + .24, y + 1.12, z + .07], [x + .31, y + 1.1, z + .03]], .004, '#2b2b28')
  })
}

export function washingMachine(g: T.Group, x: number, y: number, z: number) {
  const iron = aged('#55514a')
  about(g, 'home-washer', () => {
    box(g, [x, y + .44, z], [.56, .8, .52], '#d9dad4')
    box(g, [x - .22, y + .9, z], [.12, .12, .52], '#c4c6c0')
    box(g, [x + .04, y + .85, z], [.34, .02, .42], '#8d9a9c')
    for (const dz of [-.1, .05]) rod(g, [x - .16, y + .9, z + dz], [x - .14, y + .9, z + dz], .022, '#55565a', 10)
    for (const dx of [-.23, .23]) for (const dz of [-.21, .21]) rod(g, [x + dx, y, z + dz], [x + dx, y + .04, z + dz], .03, iron, 8)
    wire(g, [[x, y + .2, z + .26], [x + .1, y + .04, z + .38], [x + .3, y + .02, z + .42]], .02, '#8b8d86')
  })
}

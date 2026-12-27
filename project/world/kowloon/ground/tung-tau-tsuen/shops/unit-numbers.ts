import * as T from 'three'
import { box } from '../../../../../../engine/objects'
import { tag } from '../../../../../../engine/tag'
import { wallFinish } from '../../../../../materials/wall-finish'
import { unitNumberPlate } from '../../../../../components/signs/unit-number'
import { bayCenter, bayWidth } from './plan'

// The ten units on the road front either side of the passage, as the resident plan (public/references/study-3.png)
// numbers them: 5, 6 to 8, 9 and 13 running west of the mouth, and 4, 3, 2, 1B and 1A east of it. Which bay of the
// game holds which number follows the plan's order; the bays' equal widths do not follow its lot widths.
export const roadUnitNumbers = ['5', '6', '8', '9', '13', '4', '3', '2', '1B', '1A']
// Each building's wall face, from the passage outward.
const faces = [.09, .01, .23, .12, .26]

export function roadUnits(g: T.Group) {
  const foot = [wallFinish('cement', 23, '#5f5b52'), wallFinish('bare', 29, '#6e665a')]
  for (const [i, label] of roadUnitNumbers.entries()) {
    const unit = new T.Group(), face = faces[i % 5]
    // The pier at the bay's left edge from the road; the drain pipe climbs the other one.
    const x = bayCenter(i) - bayWidth / 2 + .095
    // The two units at the passage carry their numbers on the corners of the mouth (alley-mouth.ts).
    if (i % 5) {
      const plate = unitNumberPlate(label, i + 1)
      plate.position.set(x, 2.02, face)
      plate.rotation.y = Math.PI
      unit.add(plate)
    }
    // A rendered foot, patched and darker with splashed gutter water, where the pier meets the pavement.
    box(unit, [x, .14, face - .012], [.2, .28, .024], foot[i % 2])
    box(unit, [x, .288, face - .015], [.2, .018, .032], foot[i % 2])
    g.add(tag(unit, 'road-walled-city-block'))
  }
}

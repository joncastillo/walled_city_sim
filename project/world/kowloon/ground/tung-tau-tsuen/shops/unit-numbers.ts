import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { tag } from '../../../../../../engine/tag'
import { wallFinish } from '../../../../../materials/wall-finish'
import { unitNumberPlate } from '../../../../../components/signs/unit-number'
import { bayCenter, bayWidth } from './plan'

// The ten units on the road front either side of the passage, as the resident plan (public/references/study-3.png)
// numbers them: 5, 6 to 8, 9 and 13 running west of the mouth, and 4, 3, 2, 1B and 1A east of it. Which bay of the
// game holds which number follows the plan's order; the bays' equal widths do not follow its lot widths.
export const roadUnitNumbers = ['5', '6', '8', '9', '13', '4', '3', '2', '1B', '1A']
export function roadUnits(g: T.Group, pierFaces: readonly number[]) {
  const foot = [wallFinish('cement', 23, '#5f5b52'), wallFinish('bare', 29, '#6e665a')]
  const patch = new RoundedBoxGeometry(.154, .286, .016, 2, .005)
  for (const [i, label] of roadUnitNumbers.entries()) {
    const unit = new T.Group(), face = pierFaces[i]
    // Centre on the narrower 157 mm return in frontage.ts.
    const x = bayCenter(i) - bayWidth / 2 + .083
    // The two units at the passage carry their numbers on the corners of the mouth (alley-mouth.ts).
    if (i % 5) {
      // Clear the striped post at 9 and fit 1B between the papers and white plate (study5-fronts.ts).
      const height = i === 3 ? 2.22 : i === 8 ? 1.91 : 2.02
      const plate = unitNumberPlate(label, i + 1, i === 3 ? .02 : i === 8 ? .12 : .24)
      plate.position.set(x, height, face)
      plate.rotation.y = Math.PI
      unit.add(plate)
    }
    // Leave the two post sockets clear. The patch starts 2 mm above the pavement.
    if (i !== 3 && i !== 5) {
      const base = new T.Mesh(patch, foot[i % 2])
      base.position.set(x, .145, face - .009)
      unit.add(base)
    }
    g.add(tag(unit, 'road-walled-city-block'))
  }
}

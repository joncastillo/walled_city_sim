import { tag } from '../../../../engine/tag'
import { notice } from './notices'
import * as T from 'three'
import { wallWriting } from '../../../../components/signs/wall-writing'
import { start, near } from './stair-plan'
import { projections } from './plan'

// City of Darkness shows building names and red arrows brushed on the walls at stair foots.
// These names are fictional and point to the rooms in this study.
export function wallAdverts(g: T.Group) {
  const red = '#641912', black = '#1c1715'
  const stair = wallWriting(2, 1.5, [
    { text: '\u{6c38}\u{5b89}\u{6a13}', size: 96, x: 160, y: 72, color: red },
    { text: '\u{4e8c}\u{6a13}\u{9152}\u{5427}', size: 50, x: 320, y: 178, color: black },
    { text: '\u{4e00}\u{6a13}\u{4e94}\u{91d1}', size: 46, x: 130, y: 190, color: black },
    { text: '\u{6d17}\u{8863}\u{4e8c}\u{6a13}', size: 40, x: 318, y: 244, color: red },
  ], [{ x: 372, y: 84, length: 110, angle: -.6 }, { x: 130, y: 262, length: 110, angle: -.6 }], 31)
  stair.rotation.y = Math.PI
  stair.position.set(-start - 1.42, 2.05, near - .006)
  notice(g,stair,'stairs','Wing On Building. Metalworks on 1/F. Bar and laundry on 2/F.',2,1.5)
  g.add(tag(stair, 'stairs'))

  const entry = wallWriting(2, 2, [
    { text: '\u{6c38}\u{5b89}\u{6a13}', size: 124, x: 78, y: 220, vertical: true, color: red },
    { text: '\u{5149}\u{660e}\u{8857}', size: 62, x: 280, y: 60, color: red },
    { text: '\u{7f8e}\u{9aee} \u{96dc}\u{8ca8}', size: 46, x: 285, y: 222, color: black },
    { text: '\u{4e8c}\u{6a13}\u{9152}\u{5427}', size: 50, x: 280, y: 290, color: black },
    { text: '\u{4e00}\u{6a13}\u{4e94}\u{91d1}\u{5de5}\u{5834}', size: 38, x: 285, y: 356, color: black },
  ], [{ x: 285, y: 140, length: 190, angle: 0 }], 57)
  entry.rotation.y = Math.PI / 2
  // Painted on the blank wall beside the junction, read on the way into Kwong Ming Street.
  const bay = projections[0]
  entry.rotation.y = Math.PI / 2
  entry.scale.setScalar(.9)
  entry.position.set(bay.side * (1.4 - bay.depth) + .004, 1.36, bay.z)
  notice(g,entry,'entry','Wing On Building / Kwong Ming Street. Barber and provisions this way.',2,2)
  g.add(tag(entry, 'entry'))
}

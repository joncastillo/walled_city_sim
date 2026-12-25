// What the photograph public/references/study-5.jpg shows above and between the name boards at the two ends of its
// upper floors and at its left edge. Places along the road follow the boards' own mapping (road-city4-boards.ts);
// heights are not measured.
import * as T from 'three'
import { about } from '../../../../../../engine/tag'
import { weather } from '../../../../../../materials/weathering'
import { finishes } from './kit'
import { leftEdge } from './left'
import { rightTower } from './tower'
import { thirdFloor } from './third'

// Front cells these pieces take over, by 'bay:floor': the stretch of x they need. The cages and flats of that cell
// keep to what is left of it (frontage.ts).
const leftEnd: [number, number] = [15.9, 17.2]
export const study5Taken = new Map<string, [number, number]>([
  ['7:2', [8.54, 10.8]], ['8:2', [10.7, 14.1]],
  ['9:0', leftEnd], ['9:1', leftEnd], ['9:2', leftEnd], ['9:3', leftEnd], ['9:4', leftEnd],
])

export function study5Front(g: T.Group) {
  const o = new T.Group(), f = finishes()
  o.name = 'study5-front'
  leftEdge(o, f)
  rightTower(o, f)
  thirdFloor(o, f)
  weather(o, { grime: .75, wet: .25 })
  about(g, 'road-walled-city-block', () => { g.add(o) })
}

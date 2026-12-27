// What the photograph public/references/study-5.jpg shows at the two ends of its first storeys: the strip of the next
// tenement at its left edge and the foot of the tower at its right. Places along the road follow the boards' own
// mapping (city4-boards.ts); heights are not measured. The floors above are built by ../study5-front.ts.
import * as T from 'three'
import { about } from '../../../../../../../engine/tag'
import { weather } from '../../../../../../materials/weathering'
import { finishes } from './kit'
import { leftEdge } from './left'
import { rightTower } from './tower'

// Front cells the left strip takes part of, by 'bay:floor': the stretch of x it needs. The cages and flats of that
// cell keep to what is left of it (frontage.ts).
const leftEnd: [number, number] = [15.9, 17.2]
export const study5Taken = new Map<string, [number, number]>([['9:0', leftEnd], ['9:1', leftEnd]])

export function study5Edges(g: T.Group) {
  const o = new T.Group(), f = finishes()
  o.name = 'study5-edges'
  leftEdge(o, f)
  rightTower(o, f)
  weather(o, { grime: .75, wet: .25 })
  about(g, 'road-walled-city-block', () => { g.add(o) })
}

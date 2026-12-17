import * as T from 'three'
import { box, rod } from '../../../../engine/objects'
import { wallFinish } from '../../../../materials/wall-finish'
import { homeWall, washroomPlan } from './home-plan'

export function residentialFront(g: T.Group, left: number, right: number, z: number, west: boolean) {
  const plaster = wallFinish('paint', west ? 34 : 69, west ? '#a6bdb2' : '#d8c496', west ? .38 : .59)
  const wood = west ? '#4d5648' : '#663e2c'
  const trim = '#49352b'
  function wall(a: number, b: number, low: number, high: number) {
    box(g, [(a+b)/2, (low+high)/2, z+.085], [b-a, high-low, .17], plaster)
  }

  // The washroom owns its outer wall. Only close the gap above it.
  if (!west) {
    const end = washroomPlan.far + homeWall
    wall(left, end, 3.1, 3.2)
    for (const x of [left, end])
      box(g, [x,1.596,z-.009], [.054,3.18,.04], '#806f58')
    left = end
  }
  const count = west ? 1 : 2
  const span = (right-left)/count
  for (let i=0; i<count; i++) {
    const a = left + span*i
    const x = a + (west ? span-.86 : i ? 1.36 : .78)
    wall(a, x-.51, 0, 3.2)
    wall(x+.51, a+span, 0, 3.2)
    wall(x-.51, x+.51, 2.44, 3.2)
    for (const side of [-1,1])
      box(g, [x+side*.482,1.22,z+.058], [.056,2.44,.11], trim)
    for (const y of [2.054,2.412])
      box(g, [x,y,z+.058], [.908,.056,.11], trim)
    box(g, [x,2.233,z+.127], [.908,.302,.028], '#302f28')
    for (let j=-3; j<=3; j++)
      rod(g,[x+j*.119,2.082,z+.065],[x+j*.119,2.384,z+.065],.009,'#67665b',8)
    const paint = i ? '#535f62' : wood
    box(g, [x,1.013,z+.105], [.908,2.026,.052], paint)
    for (const y of [.515,1.515]) {
      box(g, [x,y,z+.07], [.745,.837,.018], trim)
      box(g, [x,y,z+.052], [.699,.788,.02], paint)
    }
    const handle = x + (west || i ? -.388 : .388)
    rod(g, [handle,.94,z+.08],[handle,.94,z+.007],.031,'#c39c61',16)
    box(g,[x,.013,z+.059],[.91,.026,.118],trim)
  }
}

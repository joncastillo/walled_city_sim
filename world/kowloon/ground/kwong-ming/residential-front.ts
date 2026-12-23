import { tag } from '../../../../engine/tag'
import * as T from 'three'
import { wornSill } from '../../../../components/props/worn-stone'
import { box, rod } from '../../../../engine/objects'
import { wallFinish } from '../../../../materials/wall-finish'

export function residentialFront(g: T.Group, left: number, right: number, z: number, west: boolean, finish?: T.Material) {
  const plaster = finish ?? wallFinish('paint', west ? 34 : 69, west ? '#a6bdb2' : '#d8c496', west ? .38 : .59)
  const wood = west ? '#4d5648' : '#663e2c'
  const trim = '#49352b'
  function wall(a: number, b: number, low: number, high: number) {
    tag(box(g, [(a+b)/2, (low+high)/2, z+.085], [b-a, high-low, .17], plaster), 'lane-house-wall')
  }

  const count = west ? 1 : 2
  const span = (right-left)/count
  for (let i=0; i<count; i++) {
    const a = left + span*i
    const x = a + (west ? span-.86 : i ? 1.36 : .78)
    wall(a, x-.51, 0, 3.2)
    wall(x+.51, a+span, 0, 3.2)
    wall(x-.51, x+.51, 2.44, 3.2)
    const frame = g.children.length
    for (const side of [-1,1])
      box(g, [x+side*.482,1.22,z+.058], [.056,2.44,.11], trim)
    for (const y of [2.054,2.412])
      box(g, [x,y,z+.058], [.908,.056,.11], trim)
    for (const part of g.children.slice(frame)) tag(part, 'lane-house-door')
    const transom = g.children.length
    box(g, [x,2.233,z+.127], [.908,.302,.028], '#302f28')
    for (let j=-3; j<=3; j++)
      rod(g,[x+j*.119,2.082,z+.065],[x+j*.119,2.384,z+.065],.009,'#67665b',8)
    for (const part of g.children.slice(transom)) tag(part, 'lane-transom')
    const door = g.children.length
    const paint = i ? '#535f62' : wood
    box(g, [x,1.013,z+.105], [.908,2.026,.052], paint)
    for (const y of [.515,1.515]) {
      box(g, [x,y,z+.07], [.745,.837,.018], trim)
      box(g, [x,y,z+.052], [.699,.788,.02], paint)
    }
    const handle = x + (west || i ? -.388 : .388)
    for (const part of g.children.slice(door)) tag(part, 'lane-house-door')
    tag(rod(g, [handle,.94,z+.08],[handle,.94,z+.007],.031,'#c39c61',16), 'lane-door-knob')
    const sill = wornSill(.99, .034, .2, i + (west ? 7 : 3))
    sill.position.set(x, 0, z+.03)
    // The house faces +Z, so turn the worn edge to the street.
    sill.rotation.y = Math.PI
    g.add(tag(sill, 'lane-doorstep'))
  }
}

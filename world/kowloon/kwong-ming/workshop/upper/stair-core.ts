import { concreteSteps } from '../../../../../components/architecture/concrete-step'
import * as T from 'three'
import { box, glow, rod } from '../../../../../engine/objects'
import { enamel } from '../../../../../components/signs/enamel'
import { aged } from '../../../../../materials/oxidation'
import { wallFinish } from '../../../../../materials/wall-finish'
import { firstY, hall, nextFlight } from './plan'
import { roof, sideWall, centerWall } from './ascent'

const { start: east, end: west, tread, rise, steps } = nextFlight
const count = steps / 2
const mid = (west + east) / 2
const [mouth, south] = hall
const turn = mouth - count * tread
const north = turn - 1.3
const shell = .12
const spine = centerWall
const pitch = steps * rise
const thickness = .21

export function stairCore(g: T.Group, concrete: T.Material) {
  const step = concreteSteps()
  const paint = wallFinish('exterior', 57, '#a8a79a', .53)
  const lime = paint
  const rail = aged('#785342')
  const metal = '#44504b'
  const tube = glow('#ecffdb', 2.4)
  const base = firstY - thickness
  const cap = roof.y + pitch - thickness

  function span(a: number, b: number, c: number, d: number,
    low: number, high: number, finish: T.Material) {
    box(g, [(a+b)/2, (low+high)/2, (c+d)/2], [b-a, high-low, d-c], finish)
  }

  function lamp(y: number, z: number) {
    const ceiling = y + pitch - thickness
    box(g, [mid, ceiling-.062, z], [1.04, .124, .13], metal)
    rod(g, [mid-.47, ceiling-.14, z], [mid+.47, ceiling-.14, z], .026, tube)
  }

  function flight(a: number, b: number, y: number, direction: number) {
    const z = direction < 0 ? mouth : turn
    const wallX = direction < 0 ? b : a
    const railX = wallX + direction * .11
    for (let i = 0; i < count; i++) {
      const h = y + (i+1)*rise
      const edge = z + direction*i*tread
      step(g,[(a+b)/2,h,edge],b-a,tread,thickness,direction<0 ? 0 : Math.PI)
      if (i % 3 === 0)
        rod(g, [wallX,h+.79,edge], [railX,h+.79,edge], .016, rail)
    }
    rod(g, [railX,y+.79+rise,z], [railX,y+.79+(count+1)*rise,z+direction*count*tread], .033, rail)
  }

  span(west, east, north-shell, north, base, cap, paint)
  span(west, east, south, south+shell, base, cap, lime)
  span(west, west+sideWall, north, mouth, base, cap, paint)
  span(east-sideWall, east, north, mouth, base, cap, paint)
  span(mid-spine, mid+spine, turn, mouth, base, cap, lime)
  span(west, east, north-shell, south+shell, cap, cap+.17, concrete)

  // Close the unused half of the stairwell at the lowest and highest stops.
  span(west+sideWall, mid-spine, mouth-.12, mouth, base, firstY+pitch-thickness, paint)
  span(mid+spine, east-sideWall, mouth-.12, mouth, roof.y-thickness, cap, paint)
  for (let level = 0; level <= 5; level++) {
    const y = firstY + level * pitch
    const exitWest = level === 1 || level === 5
    const entryEast = level < 5
    const left = exitWest ? west : west + shell
    const right = entryEast ? east : east - shell
    span(left, right, mouth, south, y-thickness, y, concrete)
    if (!exitWest) span(west, left, mouth, south, y-thickness, y+pitch-thickness, lime)
    if (!entryEast) span(right, east, mouth, south, y-thickness, y+pitch-thickness, lime)
    const label = enamel(level === 5 ? 'R / F' : (level+1)+' / F', .48, .22, '#d2c4a2', '#34413d', .54)
    label.position.set(mid, y+1.62, south-.012)
    label.rotation.y = Math.PI
    g.add(label)
    lamp(y, (mouth+south)/2)
    if (level === 5) break
    const half = y + count * rise
    flight(mid+spine, east-sideWall, y, -1)
    flight(west+sideWall, mid-spine, half, 1)
    span(west+sideWall, east-sideWall, north, turn, half-thickness, half, concrete)
    lamp(half, (north+turn)/2)
    if (level === 4) {
      for (const x of [mid-.38, mid+.38])
        rod(g, [x,half+pitch-thickness,(north+turn)/2], [x,cap,(north+turn)/2], .012, metal)
    }
    const h = half+.79+rise
    rod(g, [west+sideWall, h, turn], [west+sideWall+.11, h, turn], .016, rail)
    rod(g, [east-sideWall, h, turn], [east-sideWall-.11, h, turn], .016, rail)
    rod(g, [west+sideWall+.11,h,north+.1], [east-sideWall-.11,h,north+.1], .033, rail)
    for (const x of [west+sideWall+.11, east-sideWall-.11])
      rod(g, [x,h,north+.1], [x,h,turn], .033, rail)
  }
}

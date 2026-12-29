import { firstFloorRender } from './common/stairs/first-floor-render'
import { northWallWear } from './common/corridor/north-wall'
import { landingFloor } from './common/stairs/landing-floor'
import { landingCeiling } from './common/stairs/landing-ceiling'
import { entranceGate, stairServices } from './common/stairs/stair-services'
import { headerTank } from './header-tank'
import { roofStair } from './common/stairs/roof-stair'
import { link } from '../../crossing'
import { bridge } from './bridge'
import { patchedFront, patchedHall } from './extension'
import * as T from 'three'
import { rod } from '../../../../../engine/objects'
import { about, tag } from '../../../../../engine/tag'
import { wallFinish } from '../../../../materials/wall-finish'
import { enamel } from '../../../../components/signs/enamel'
import {
  frontReturn, bays, firstFloorLampZ, corridor, door, doorZ, floors, floorY, kitchen, lot, middle, openFlat, shell, stair, toiletEnd, top,
} from './plan'
import { solids } from './walk'
import { lightwell, wellDoor } from './lightwell'
import { passageFinish } from './common/corridor/passage-finish'
import { bathDado } from './apartment/bath-dado'
import { washerDado } from './apartment/washer-dado'
import { flatFinish } from './flat-finish'
import { flatATube } from './apartment/rooms/living/tube-light'
import { batten } from './common/corridor/passage'
import { northBatten } from './common/corridor/north-batten'
import { createKit } from './kit'
import { apartment } from './apartment/index'
import { ceiling1A } from './apartment/ceiling'
import { flights } from './common/stairs/index'
import { passage } from './common/corridor/index'

// Without 'only' the whole building. With it just that storey (1 to top), which has the ground below it too. The storey's
// baked light also covers the ledges of the lightwell and the top steps of the flight below, so those come first, and
// ./storeys.ts takes the rest of them out again. Give the same kit each time, so that the finishes are painted once.
export function wingOn(parent: T.Group, only?: number, kit = createKit(parent)) {
  const wanted = (n: number) => only === undefined || only === n
  const { g, bare, concrete, outer, stairPaint, commonWall, inner, wood, iron, rail, tube, span, perimeter, solid, put, wallZ, front, washing, stairDetails } = kit
  function borrow(build: () => void) {
    const from = g.children.length
    build()
    for (const piece of g.children.slice(from)) piece.userData.borrowed = true
  }
  for (const [n, list] of solids.entries()) if (wanted(Math.max(1, n))) list.length = 0
  if (wanted(1)) {
    // Carry the entrance and stair down to the lane subgrade, leaving shop floors to their owners.
    about(g, 'wing-walls', () => {
      perimeter(lot.west - shell, lot.east, stair.inner - .05, lot.south + shell - .004, -.14, 0, concrete)
      span(lot.east, -1.5, door.from, door.to, -.14, 0, concrete)
    })
    // The ground floor: shops behind the street wall, and the stair up from the door.
    about(g, 'wing-walls', () => {
      const high = floorY(1) - .2
      perimeter(lot.west - shell, lot.east + shell, lot.north - shell, lot.north, 0, high, outer)
      // The south wall, with a door into the lightwell.
      for (const [a, b, low] of [[lot.west - shell, wellDoor.from, 0], [wellDoor.from, wellDoor.to, wellDoor.head], [wellDoor.to, lot.east + shell, 0]])
        perimeter(a, b, lot.south, lot.south + shell - .004, low, high, outer)
      for (const x of [wellDoor.from, wellDoor.to - .05]) span(x, x + .05, lot.south, lot.south + .02, 0, wellDoor.head - .05, wood)
      span(wellDoor.from, wellDoor.to, lot.south - .012, lot.south + .02, wellDoor.head - .05, wellDoor.head, wood)
      perimeter(lot.west - shell, lot.west, lot.north, lot.south, 0, high, outer)
      // The street wall of the older lane stops short of this corner.
      span(lot.east, lot.east + .188, lot.north, frontReturn, 0, floorY(1), outer)
      // Turn from the plan entrance into the street flight. Close the
      // underside beside the stair without running a divider across the door.
      span(stair.foot - .1, stair.foot, stair.inner + .05, stair.divide - .05, 0, high, stairPaint)
      span(stair.turn, stair.foot, stair.divide - .05, stair.divide + .05, 0, 2.4, stairPaint)
      perimeter(lot.west, lot.east, stair.inner - .05, stair.inner + .05, 0, high, stairPaint)
    })
    about(g, 'wing-stair', () => flights(kit, 0))
    lightwell(g)
  } else if (only) borrow(() => lightwell(g, false))

  for (let n = 1; n <= top; n++) {
    if (!wanted(n)) {
      if (n + 1 === only) borrow(() => about(g, 'wing-stair', () => flights(kit, n)))
      continue
    }
    const y = floorY(n), h = n < top ? floorY(n + 1) - y : 1.1
    const added = n === top - 1
    const facade = added ? bare : outer
    const partition = added ? bare : inner
    // The floor slab, open over the stair.
    about(g, n === top ? 'wing-roof' : 'wing-walls', () => {
      const deck = n === 1 ? passageFinish('floor') : n === 2 ? ceiling1A(concrete) : concrete
      perimeter(lot.west, lot.east, lot.north, stair.inner, y - .2, y, deck)
      const landing = perimeter(lot.west, stair.landing, stair.inner, lot.south, y - .2, y, concrete)
      if (n === 1) landingFloor(landing, kit.tileStep)
      if (n === 2) landing.material = landingCeiling()
      span(stair.end, lot.east, stair.inner, lot.south, y - .2, y, concrete)
    })
    about(g, n === top ? 'wing-roof' : 'wing-walls', () => {
      const low = y - .2, high = n === top ? y + h : floorY(n + 1) - .2
      const north = perimeter(lot.west - shell, lot.east + shell, lot.north - shell, lot.north, low, high, facade)
      if (n === 1) northWallWear(north)
      if (n === link.floor) {
        perimeter(lot.west - shell, link.from, lot.south, link.a, low, high, facade)
        perimeter(link.to, lot.east + shell, lot.south, link.a, low, high, facade)
        perimeter(link.from, link.to, lot.south, link.a, y + link.head, high, facade)
        g.add(bridge())
      } else perimeter(lot.west - shell, lot.east + shell, lot.south, lot.south + shell - .004, low, high, facade)
      perimeter(lot.west - shell, lot.west, lot.north, lot.south, low, high, facade)
      if (added) patchedFront(g, low, high, bare)
      else if (n < top) front(low, high - low, n)
      else span(lot.east, lot.east + shell - .006, lot.north, lot.south, low, high, facade)
    })
    if (n === top) break
    const ceiling = floorY(n + 1) - .2
    about(g, 'wing-stair', () => flights(kit, n))
    about(g, 'wing-walls', () => {
      const wall = added ? bare : n === 1 ? firstFloorRender() : commonWall
      span(stair.landing, lot.east, stair.inner - .05, stair.inner + .05, y, ceiling, wall)
      span(stair.end, stair.end + .1, stair.inner + .05, lot.south, y, ceiling, wall)
    })
    about(g, 'wing-walls', () => {
      // Line the end bay flush with the same datum used for the other partitions.
      const dividing = added ? partition : flatFinish('plaster')
      span(corridor + .05, lot.east, lot.north, lot.north + .05, y, ceiling, dividing)
      wallZ(corridor, lot.north, stair.inner - .05, y, ceiling - y, .1, added ? bare : commonWall,
        bays.map((_, b) => [doorZ(b), .42, n === 1 && b === 0 ? '1A' : undefined]))
      for (const [b, [, south]] of bays.entries()) {
        if (b < 2) span(corridor + .05, lot.east, south - .05, south + .05, y, ceiling, dividing)
        if (added) continue
        const tint = ['#6f7f73', '#7d8a94', '#8c7a63'][(n + b) % 3]
        const dado = flatFinish('paint', tint)
        span(toiletEnd + .03, kitchen, bays[b][0] + .05, bays[b][0] + .062, y, y + 1.1, dado)
        if (n === 1 && b === 0) g.add(bathDado(y, south - .05, dado))
        else if (n === 1 && b === 1) g.add(washerDado(y, south - .05, dado))
        else span(corridor + .05, lot.east, south - .062, south - .05, y, y + 1.1, dado)
      }
    })
    for (const [b, kind] of floors[n].entries()) {
      if (!openFlat(n, b)) about(g, 'wing-walls', () => {
        const at = doorZ(b)
        span(corridor - .022, corridor + .022, at - .42, at + .42, y, y + 2.05, wood)
        for (const side of [-1, 1]) {
          const face = corridor + side * .022
          span(face + Math.min(0, side * .028), face + Math.max(0, side * .028), at + .28, at + .33, y + .98, y + 1.03, iron)
          span(face + Math.min(0, side * .006), face + Math.max(0, side * .006), at - .09, at + .09, y + 1.45, y + 1.72, '#a3241c')
        }
      })
      apartment(kit, n, b, kind, y, ceiling)
    }
    if (added) about(g, 'wing-walls', () => patchedHall(g, y, ceiling))
    else passage(kit, n, y, ceiling)
    about(g, 'wing-lamp', () => {
      if (n === 1) {
        for (const b of [0, 1, 2]) {
          const fitting = b === 0 ? flatATube(tube) : batten(.8, tube)
          put(n, fitting, 'wing-lamp', -5.8, ceiling, firstFloorLampZ(b), Math.PI / 2)
        }
        put(n, northBatten(tube), 'wing-lamp', -8.62, ceiling, -15)
        for (const z of [-11.5, -7.6]) put(n, batten(.7, tube), 'wing-lamp', -8.62, ceiling, z)
        return
      }
      if (!added) for (const b of [0, 1, 2]) span(-6.2, -5.4, middle(b) - .035, middle(b) + .035, ceiling - .04, ceiling, tube)
      for (const z of [-15, -11.5, -7.6]) span(-8.66, -8.58, z - .35, z + .35, ceiling - .04, ceiling, tube)
    })
  }

  if (wanted(top)) {
    // The roof: a rail round the stair, a brick hut for the water tank and lines of washing.
    const roof = floorY(top)
    about(g, 'wing-roof', () => {
      for (const fixture of [roofStair(), headerTank()]) {
        fixture.position.y = roof
        g.add(fixture)
      }
      rod(g, [stair.landing, roof + .95, stair.inner], [stair.end, roof + .95, stair.inner], .025, rail, 8)
      for (const x of [stair.landing, stair.turn, stair.end]) rod(g, [x, roof, stair.inner], [x, roof + .95, stair.inner], .022, rail, 8)
      span(-3.6, -2.0, -17.8, -16.2, roof, roof + 1.7, wallFinish('cement', 90, '#9c6a52', .4))
      for (const z of [-14.4, -11.4]) {
        for (const x of [-7.8, -2.4]) {
          rod(g, [x, roof, z], [x, roof + 2.3, z], .03, iron, 8)
          solid(top, x - .03, x + .03, z - .03, z + .03)
        }
        washing(-7.8, -2.4, roof + 2.2, z, Math.round(-z * 10))
      }
    })
    solid(top, -3.6, -2.0, -17.8, -16.2)
    about(g, 'home-aerials', () => {
      for (let i = 0; i < 9; i++) {
        const x = -8.6 + i * .55, z = lot.north - shell / 2, h = 1.6 + (i * 37 % 10) / 8
        rod(g, [x, roof + 1.1, z], [x, roof + 1.1 + h, z], .012, iron, 5)
        for (let k = 0; k < 4; k++) rod(g, [x - .22, roof + 1.1 + h - k * .14, z], [x + .22, roof + 1.1 + h - k * .14, z], .007, iron, 4)
      }
    })
  }

  if (wanted(1)) {
    // The street door the plan shows, near the south end of the frontage.
    about(g, 'wing-street-door', () => {
      for (const z of [door.from, door.to - .06]) span(-1.72, -1.47, z, z + .06, 0, 2.2, wood)
      span(-1.72, -1.47, door.from + .06, door.to - .06, 2.14, 2.2, wood)
      // Two straps fix the sign to the timber head, clear of the lane lintel.
      const centre = (door.from + door.to) / 2
      for (const z of [centre - .18, centre + .18]) span(-1.5, -1.488, z - .012, z + .012, 2.2, 2.52, iron)
      const sign = enamel('\u5149\u69ae\u6a13', .5, .2, '#f5f0dc', '#304638', .5)
      sign.position.set(-1.485, 2.42, centre)
      sign.rotation.y = Math.PI / 2
      g.add(tag(sign, 'wing-door-sign'))
    })
    g.add(tag(entranceGate(), 'wing-street-door'))
    g.add(tag(stairServices(), 'wing-stair'))
    g.add(tag(stairDetails, 'wing-stair'))
  }
  for (const part of g.children) part.userData.doc ??= 'wing-walls'
  return g
}

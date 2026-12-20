import * as T from 'three'
import { box, rod } from '../../../engine/objects'
import { about, tag } from '../../../engine/tag'
import { wallFinish } from '../../../materials/wall-finish'
import { aged } from '../../../materials/oxidation'
import { enamel } from '../../../components/signs/enamel'
import { aerials } from './aerials'
import { roofMast } from '../../../components/electrical/roof-mast'
import { pigeonLoft } from '../../../components/architecture/pigeon-loft'
import { floorY, inner, lot, rooms, stair, stairDoor, top, wall } from './plan'

// The bare building: outer walls, floors and one stair. Nothing is furnished.
export function meiBuilding(parent: T.Group) {
  const g = new T.Group()
  parent.add(g)
  const concrete = wallFinish('cement', 33, '#8f8c84', .9)
  const outer = wallFinish('plaster', 41, '#a7a294', 1.1)
  const inside = wallFinish('plaster', 58, '#b9b3a0', .7)
  const rail = aged('#6b5142'), iron = aged('#55514a')
  const { west, east, north, south } = lot

  function span(a: number, b: number, c: number, d: number, low: number, high: number, finish: T.Material) {
    box(g, [(a + b) / 2, (low + high) / 2, (c + d) / 2], [b - a, high - low, d - c], finish)
  }
  // The lane face, with openings [from, to, sill, head].
  function front(low: number, high: number, floor: number, openings: [number, number, number, number][]) {
    let at = north
    for (const [from, to, sill, head] of openings) {
      span(inner.east, east, at, from, low, high, outer)
      if (sill > 0) span(inner.east, east, from, to, low, floor + sill, outer)
      span(inner.east, east, from, to, floor + head, high, outer)
      at = to
    }
    span(inner.east, east, at, south, low, high, outer)
  }
  function shell(low: number, high: number) {
    span(west, east, north, inner.north, low, high, outer)
    span(west, east, inner.south, south, low, high, outer)
    span(west, inner.west, inner.north, inner.south, low, high, outer)
  }

  // Two flights and the half landing between floor n and the one above.
  function flights(n: number) {
    const low = floorY(n), h = floorY(n + 1) - low, rise = h / 16
    for (let i = 0; i < 8; i++) {
      const up = stair.entry - i * stair.tread
      span(up - stair.tread, up, inner.north + .004, stair.mid - .05, Math.max(0, low + (i + 1) * rise - .2), low + (i + 1) * rise, concrete)
      const back = stair.turn + i * stair.tread, at = low + h / 2 + (i + 1) * rise
      span(back, back + stair.tread, stair.mid + .05, stair.south - .004, at - .2, at, concrete)
    }
    span(stair.west, stair.turn, inner.north + .002, stair.south - .002, low + h / 2 - .18, low + h / 2, concrete)
    about(g, 'home-core-rail', () => {
      rod(g, [stair.entry, low + .9, stair.mid - .09], [stair.turn, low + h / 2 + .9, stair.mid - .09], .024, rail, 8)
      rod(g, [stair.turn, low + h / 2 + .9, stair.mid + .09], [stair.entry, low + h + .9, stair.mid + .09], .024, rail, 8)
      rod(g, [stair.turn, low + h / 2, stair.mid], [stair.turn, low + h / 2 + .95, stair.mid], .03, rail, 8)
    })
  }

  // The stair's own walls: a doorway on to each floor, and a wall behind the half landing.
  function well(low: number, high: number, floor: number) {
    const s = stair.south
    span(stair.west - .12, stairDoor.from, s, s + .12, low, high, inside)
    span(stairDoor.to, inner.east, s, s + .12, low, high, inside)
    span(stairDoor.from, stairDoor.to, s, s + .12, floor + 2.05, high, inside)
    span(stair.west - .12, stair.west, inner.north, s, low, high, inside)
  }

  // Street level.
  about(g, 'home-walls', () => {
    const high = floorY(1) - .2
    span(west, east, north, south, -.14, .004, concrete)
    shell(.004, high)
    front(.004, high, 0, [[inner.north, stair.south - .05, 0, 2.3], ...rooms.map((r): [number, number, number, number] => [r.north, r.south, 0, 2.3])])
    span(stair.west - .12, inner.east, stair.south, stair.south + .12, .004, high, inside)
    span(stair.west - .12, stair.west, inner.north, stair.south, .004, high, inside)
    for (const room of rooms) {
      span(room.west - .12, room.west, room.north, room.south, .004, high, inside)
      for (const [from, to] of [[room.north - .1, room.north], [room.south, room.south + .1]])
        span(room.west - .12, inner.east, from, to, .004, high, inside)
    }
  })
  about(g, 'home-core-steps', () => flights(0))

  for (let n = 1; n <= top; n++) {
    const y = floorY(n), roof = n === top
    // The floor, open over the flights.
    about(g, roof ? 'home-roof-floor' : 'home-walls', () => {
      span(inner.west, inner.east, stair.south, inner.south, y - .2, y, concrete)
      span(inner.west, stair.west, inner.north, stair.south, y - .2, y, concrete)
      span(stair.entry, inner.east, inner.north, stair.south, y - .2, y, concrete)
    })
    if (roof) {
      about(g, 'home-roof-parapet', () => { shell(y - .2, y + 1); front(y - .2, y + 1, y, []) })
      // The stair head.
      about(g, 'home-walls', () => {
        well(y, y + 2.3, y)
        span(stair.west - .12, inner.east, inner.north, stair.south + .12, y + 2.3, y + 2.42, concrete)
      })
      // The roof objects from the old building: aerials, the lashed mast and the pigeon loft.
      aerials(g, y)
      const mast = roofMast()
      mast.position.set(-5.2, y, 1.3)
      mast.rotation.y = Math.PI
      g.add(tag(mast, 'home-aerials'))
      const loft = pigeonLoft(61)
      loft.position.set(-7.22, y, -3.5)
      g.add(tag(loft, 'home-pigeon-loft'))
      break
    }
    const high = floorY(n + 1) - .2
    about(g, 'home-walls', () => {
      shell(y - .2, high)
      front(y - .2, high, y, [[-3.6, -2.7, 1, 2.1], [-1.3, .1, .9, 2.15], [1.1, 2.5, .9, 2.15]])
      well(y, high, y)
    })
    about(g, 'home-window-flat', () => { for (const [from, to, sill, head] of [[-3.6, -2.7, 1, 2.1], [-1.3, .1, .9, 2.15], [1.1, 2.5, .9, 2.15]])
      for (let z = from + .12; z < to - .05; z += .17) rod(g, [lot.east - .07, y + sill, z], [lot.east - .07, y + head, z], .011, iron, 6) })
    about(g, 'home-core-steps', () => flights(n))
    const label = enamel(n + ' / F', .4, .19, '#d2c4a2', '#34413d', .54)
    label.position.set(inner.east - .012, y + 1.75, -2.75)
    label.rotation.y = -Math.PI / 2
    g.add(tag(label, 'home-floor-number'))
  }
  // Close the gaps to the neighbouring lane walls.
  about(g, 'lane-wall-return', () => {
    span(-1.7, -1.5, -6, lot.north - .002, 0, 3.4, outer)
    span(-1.7, -1.5, lot.south + .002, 4, 0, 3.4, outer)
  })
  return g
}

import * as T from 'three'
import { box, rod } from '../../../engine/objects'
import { about, tag } from '../../../engine/tag'
import { wallFinish } from '../../../materials/wall-finish'
import { aged } from '../../../materials/oxidation'
import { aerials } from './aerials'
import { roofMast } from '../../../components/electrical/roof-mast'
import { pigeonLoft } from '../../../components/architecture/pigeon-loft'
import { floorY, inner, lot, stack, stair, stairDoor, toilets, top } from './plan'
import { atticFrom, doorWall, fitted, doorway, floorPlan, ladder, rect, street, toiletWalls, windowsOn, type Placed } from './layout'
import { doorHead } from './rooms/module'

// The bare building: outer walls, floors and one stair. Nothing is furnished.
export function meiBuilding(parent: T.Group) {
  const g = new T.Group()
  parent.add(g)
  const concrete = wallFinish('cement', 33, '#8f8c84', .9)
  const outer = wallFinish('plaster', 41, '#a7a294', 1.1)
  const inside = wallFinish('plaster', 58, '#b9b3a0', .7)
  const rail = aged('#6b5142'), iron = aged('#55514a')
  const porcelain = wallFinish('plaster', 77, '#d8d6cc', .4), drain = aged('#4d4a45')
  const { west, east, north, south } = lot

  function span(a: number, b: number, c: number, d: number, low: number, high: number, finish: T.Material) {
    box(g, [(a + b) / 2, (low + high) / 2, (c + d) / 2], [b - a, high - low, d - c], finish)
  }
  type Hole = { from: number, to: number, sill: number, head: number }
  // An outer wall with its openings. It runs along z on the east face, along x on the north and south.
  function face(side: 'north' | 'south' | 'east', low: number, high: number, floor: number, holes: Hole[]) {
    const [start, end] = side === 'east' ? [north, south] : [west, inner.east]
    const piece = (a: number, b: number, from: number, to: number) =>
      side === 'east' ? span(inner.east, east, a, b, from, to, outer)
        : side === 'north' ? span(a, b, north, inner.north, from, to, outer)
          : span(a, b, inner.south, south, from, to, outer)
    let at = start
    for (const { from, to, sill, head } of holes) {
      piece(at, from, low, high)
      if (sill > 0) piece(from, to, low, floor + sill)
      piece(from, to, floor + head, high)
      at = to
    }
    piece(at, end, low, high)
  }
  // The walls all round, then bars across every window.
  function shell(low: number, high: number, floor: number, rooms: Placed[], stairWindow: Hole[] = []) {
    span(west, inner.west, inner.north, inner.south, low, high, outer)
    const holes = { north: windowsOn('north', rooms), south: [...windowsOn('south', rooms), ...(rooms.length ? toilets.map(t => ({ ...t.vent, sill: 1.7, head: 2.05 })) : [])].sort((a, b) => a.from - b.from), east: [...stairWindow, ...windowsOn('east', rooms)] }
    for (const side of ['north', 'south', 'east'] as const) {
      face(side, low, high, floor, holes[side])
      about(g, 'home-window-flat', () => { for (const { from, to, sill, head } of holes[side])
        for (let v = from + .12; v < to - .05; v += .17) {
          const [x, z] = side === 'east' ? [east - .07, v] : [v, side === 'north' ? north + .07 : south - .07]
          rod(g, [x, floor + sill, z], [x, floor + head, z], .011, iron, 6)
        } })
    }
  }

  // Each room's wall on its door side.
  function partitions(low: number, high: number, floor: number, rooms: Placed[]) {
    for (const placed of fitted.rooms ? rooms : []) {
      if (placed.wall === 'none') continue
      const [a, b, c, d] = doorWall(placed)
      if (placed.wall === 'closed') { span(a, b, c, d, low, high, inside); continue }
      const door = doorway(placed)
      if (door.along === 'x') {
        span(a, door.west, c, d, low, high, inside)
        span(door.east, b, c, d, low, high, inside)
      } else {
        span(a, b, c, door.north, low, high, inside)
        span(a, b, door.south, d, low, high, inside)
      }
      span(door.west, door.east, door.north, door.south, floor + doorHead, high, inside)
    }
  }

  // Both toilets on a floor: the cubicle, a squat pan, the cistern on the wall with its chain, and the drain out.
  function lavatories(floor: number, high: number, fittings = toilets) {
    about(g, 'home-walls', () => {
      for (const [a, b, c, d] of toiletWalls(fittings)) span(a, b, c, d, floor, high, inside)
      for (const t of fittings) span(t.door.from, t.door.to, t.north, t.north + .07, floor + doorHead, high, inside)
    })
    about(g, 'shop-squat-pan', () => {
      for (const t of fittings) {
        const x = (t.west + t.east) / 2
        span(x - .2, x + .2, t.south - .62, t.south - .1, floor, floor + .06, porcelain)
        span(x - .09, x + .09, t.south - .52, t.south - .2, floor + .061, floor + .064, iron)
        span(x - .2, x + .2, t.south - .16, t.south, floor + 1.95, floor + 2.2, porcelain)
        rod(g, [x, floor + 1.95, t.south - .08], [x, floor + .12, t.south - .08], .018, iron, 6)
        rod(g, [x + .17, floor + 1.95, t.south - .15], [x + .17, floor + 1.2, t.south - .15], .006, iron, 4)
        // A sink by the door on the stack side, and a shower head on the other wall.
        const s = x < stack.x ? 1 : -1, near = x + s * ((t.east - t.west) / 2 - .07), far = x - s * ((t.east - t.west) / 2 - .07)
        const bz = t.north + .36
        span(...[near - s * .24, near].sort((a, b) => a - b) as [number, number], bz - .19, bz + .19, floor + .74, floor + .86, porcelain)
        span(...[near - s * .2, near - s * .04].sort((a, b) => a - b) as [number, number], bz - .14, bz + .14, floor + .861, floor + .864, iron)
        rod(g, [near - s * .03, floor + 1.05, bz], [near - s * .1, floor + 1.05, bz], .012, iron, 6)
        rod(g, [near - s * .03, floor + 1.05, bz], [near - s * .03, floor + .86, bz], .012, iron, 6)
        rod(g, [near - s * .12, floor + .74, bz], [near - s * .03, floor + .1, bz], .022, drain, 6)
        const sz = t.south - .4
        rod(g, [far + s * .025, floor + .15, sz], [far + s * .025, floor + 2.05, sz], .011, iron, 6)
        rod(g, [far + s * .025, floor + 2.05, sz], [far + s * .2, floor + 2, sz], .011, iron, 6)
        rod(g, [far + s * .2, floor + 2.015, sz], [far + s * .2, floor + 1.965, sz], .055, iron, 12)
        rod(g, [far + s * .025, floor + 1.1, sz - .05], [far + s * .025, floor + 1.1, sz + .05], .018, iron, 8)
        // Through the wall and along to the stack.
        rod(g, [x, floor + .08, stack.z], [stack.x, floor - .08, stack.z], .045, drain, 8)
      }
    })
  }

  function ladderUp(n: number) {
    const low = floorY(n), h = floorY(n + 1) - low
    about(g, 'home-core-rail', () => {
      for (const x of [ladder.west + .12, ladder.east - .12])
        rod(g, [x, low, ladder.bottom], [x, low + h + .5, ladder.top - .26], .028, rail, 8)
      for (let i = 1; i < 10; i++) {
        const z = ladder.bottom + (ladder.top - ladder.bottom) * i / 10, y = low + h * i / 10
        rod(g, [ladder.west + .12, y, z], [ladder.east - .12, y, z], .018, iron, 6)
      }
    })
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

  // Street level: the stair door and the open fronts.
  about(g, 'home-walls', () => {
    const high = floorY(1) - .2
    span(west, east, north, south, -.14, .004, concrete)
    span(west, inner.west, inner.north, inner.south, .004, high, outer)
    span(west, inner.east, north, inner.north, .004, high, outer)
    span(west, inner.east, inner.south, south, .004, high, outer)
    const fronts = street.map(p => ({ from: p.z, to: p.z + p.room.depth, sill: 0, head: 2.3 }))
    face('east', .004, high, 0, [{ from: inner.north, to: stair.south - .05, sill: 0, head: 2.3 }, ...fronts])
    span(stair.west - .12, inner.east, stair.south, stair.south + .12, .004, high, inside)
    span(stair.west - .12, stair.west, inner.north, stair.south, .004, high, inside)
    for (const p of street) {
      const a = rect(p)
      span(a.west - .12, a.west, a.north, a.south, .004, high, inside)
      // A room that reaches the lane wall needs no wall of its own there.
      for (const [from, to] of [[a.north - .1, a.north], [a.south, a.south + .1]]) if (from < inner.south - .01)
        span(a.west - .12, inner.east, from, to, .004, high, inside)
    }
  })
  // The shop's toilet, on the same stack.
  lavatories(.004, floorY(1) - .2, [toilets[1]])
  about(g, 'home-core-steps', () => flights(0))

  for (let n = 1; n <= top; n++) {
    const y = floorY(n), roof = n === top
    // The floor, open over the flights.
    about(g, roof ? 'home-roof-floor' : 'home-walls', () => {
      span(inner.west, inner.east, stair.south, inner.south, y - .2, y, concrete)
      // Above a ladder the floor is cut open.
      if (fitted.rooms && atticFrom.includes(n - 1)) {
        span(inner.west, stair.west, inner.north, ladder.top, y - .2, y, concrete)
        span(inner.west, stair.west, ladder.bottom, stair.south, y - .2, y, concrete)
        span(ladder.east, stair.west, ladder.top, ladder.bottom, y - .2, y, concrete)
      } else span(inner.west, stair.west, inner.north, stair.south, y - .2, y, concrete)
      span(stair.entry, inner.east, inner.north, stair.south, y - .2, y, concrete)
    })
    if (roof) {
      about(g, 'home-roof-parapet', () => {
        for (const [a, b, c, d] of [[west, inner.east, north, inner.north], [west, inner.east, inner.south, south],
          [west, inner.west, inner.north, inner.south], [inner.east, east, north, south]]) span(a, b, c, d, y - .2, y + 1, outer)
      })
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
    const high = floorY(n + 1) - .2, rooms = floorPlan(n)
    if (fitted.rooms && atticFrom.includes(n)) ladderUp(n)
    about(g, 'home-walls', () => {
      shell(y - .2, high, y, rooms, [{ from: -3.6, to: -2.7, sill: 1, head: 2.1 }])
      well(y, high, y)
      partitions(y, high, y, rooms)
      lavatories(y, high)
    })
    about(g, 'home-core-steps', () => flights(n))
  }
  // The drain stack, from the lane up past the roof where it vents.
  about(g, 'shop-drainpipe', () => rod(g, [stack.x, 0, stack.z], [stack.x, floorY(top) + 1.5, stack.z], .065, drain, 10))
  // Close the gaps to the neighbouring lane walls.
  about(g, 'lane-wall-return', () => {
    span(-1.7, -1.5, -6, lot.north - .002, 0, 3.4, outer)
    span(-1.7, -1.5, lot.south + .002, 4, 0, 3.4, outer)
  })
  return g
}

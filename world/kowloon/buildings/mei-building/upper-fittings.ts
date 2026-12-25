import { brassNosings } from '../../../../components/architecture/brass-nosing'
import { stoneFinish } from '../../../../components/props/worn-stone'
import * as T from 'three'
import { box, random, rod, wire } from '../../../../engine/objects'
import { about } from '../../../../engine/tag'
import { clothesPeg, loosePeg } from '../../../../components/household/clothes-peg'
import { roofScreed } from '../../../../components/architecture/roof-screed'
import { pipeBand, pipeRuns, pipeStay, roofOutlet, tarPatch, ventHead } from '../../../../components/plumbing/roof-drain'
import { aged } from '../../../../materials/oxidation'
import { floorY, inner, lot, stack, stair, stairDoor, toilets, top } from './plan'

// Small fittings and wear for the brush workshop floor and the roof. All are
// invented. Appended after the building so the mesh order the light bakes rely on is unchanged up to here.
type Sill = { side: 'north' | 'south' | 'east', from: number, to: number, sill: number }

// An open tin, rusted at the foot and rim, with spare pegs standing in it at all angles.
function pegTin(g: T.Group, x: number, y: number, z: number) {
  const tin = new T.MeshStandardMaterial({ color: '#8d8a7c', roughness: .55, metalness: .5, side: T.DoubleSide })
  const rusty = new T.MeshStandardMaterial({ color: '#6b4128', roughness: .85, metalness: .2 })
  const piece = (geometry: T.BufferGeometry, finish: T.Material, lift: number) => {
    const mesh = new T.Mesh(geometry, finish)
    mesh.position.set(x, y + lift, z)
    g.add(mesh)
    return mesh
  }
  piece(new T.CylinderGeometry(.052, .052, .1, 20, 1, true), tin, .052)
  piece(new T.CircleGeometry(.051, 20).rotateX(-Math.PI / 2), rusty, .003)
  piece(new T.CylinderGeometry(.0528, .0528, .016, 20, 1, true), rusty, .009)
  piece(new T.TorusGeometry(.052, .0028, 6, 24).rotateX(Math.PI / 2), rusty, .102)
  for (let i = 0; i < 9; i++) {
    const a = i * 2.4, out = .012 + (i % 3) * .011
    const peg = clothesPeg(i + 11)
    peg.position.set(x + Math.cos(a) * out, y + .072 + (i % 4) * .009, z + Math.sin(a) * out)
    peg.rotation.set(Math.sin(a) * .32, a, -Math.cos(a) * .32 + (i % 2) * Math.PI, 'YXZ')
    g.add(peg)
  }
}

export function upperFittings(parent: T.Group, sills: Sill[]) {
  const iron = '#3a342e', rust = '#6a432b', wood = '#5b4330'
  const added: T.Group[] = []
  const storey = (n: number) => {
    const g = new T.Group()
    g.userData.storey = n
    added.push(g)
    parent.add(g)
    return g
  }
  // The brush floor: brass nosings on the stair, a skirting and a surface conduit on the west wall, window sills.
  {
    const n = 9, g = storey(n), y = floorY(n), h = floorY(n + 1) - y, rise = h / 16
    // Each angle covers the front edge of its tiles or plank. The lane is where feet have worn the flight.
    about(g, 'home-core-steps', () => {
      const low = (inner.north + stair.mid - .05) / 2, high = (stair.mid + .05 + stair.south) / 2
      g.add(brassNosings(Array.from({ length: 8 }, (_, i) => [
        { at: [stair.entry - i * stair.tread + .0148, y + (i + 1) * rise + .0045, low] as [number, number, number], yaw: Math.PI / 2,
          long: .912 - (i * 5 % 3) * .007, seed: 9100 + i, trod: low + 3.67, seat: .0015 },
        { at: [stair.turn + i * stair.tread - .011, y + h / 2 + (i + 1) * rise + .019, high] as [number, number, number], yaw: -Math.PI / 2,
          long: .876 - (i * 7 % 3) * .008, seed: 9200 + i, trod: -2.63 - high, seat: .001 },
      ]).flat()))
    })
    about(g, 'home-core-rail', () => {
      for (const [x, at, z] of [[stair.entry, y + .9, stair.mid - .09], [stair.turn, y + h / 2 + .9, stair.mid - .09], [stair.turn, y + h / 2 + .9, stair.mid + .09], [stair.entry, y + h + .9, stair.mid + .09]])
        rod(g, [x, at - .028, z], [x, at + .028, z], .034, iron, 10)
    })
    // Old varnished timber and rusting steel, not flat paint.
    const timber = aged('#6b5142'), pipe = aged('#77756c'), case_ = aged('#4a362a')
    about(g, 'home-walls', () => {
      box(g, [inner.west + .006, y + .055, (stair.south + inner.south) / 2], [.012, .11, inner.south - stair.south - .004], timber)
      rod(g, [inner.west + .012, y + 2.25, stair.south + .1], [inner.west + .012, y + 2.25, inner.south - .1], .011, pipe, 8)
      for (let z = stair.south + .4; z < inner.south - .2; z += .9) box(g, [inner.west + .012, y + 2.25, z], [.026, .032, .018], iron)
      rod(g, [inner.west + .012, y + 1.35, stair.south + 1.2], [inner.west + .012, y + 2.25, stair.south + 1.2], .009, pipe, 8)
      box(g, [inner.west + .022, y + 1.31, stair.south + 1.2], [.044, .11, .085], case_)
      box(g, [inner.west + .048, y + 1.31, stair.south + 1.2], [.012, .04, .016], '#c9c2ae')
    })
    about(g, 'home-window-flat', () => {
      for (const { side, from, to, sill } of sills) {
        if (sill <= 0) continue
        // The window beside the east washroom starts at its wall: that end of the sill stops 2 mm short of it.
        const start = side === 'south' && Math.abs(from - toilets[1].east) < .01 ? from + .002 : from - .048, end = to + .048
        const mid = (start + end) / 2, long = end - start, at = y + sill + .016
        if (side === 'east') box(g, [inner.east - .045, at, mid], [.11, .032, long], timber)
        else box(g, [mid, at, side === 'north' ? inner.north + .045 : inner.south - .045], [long, .032, .11], timber)
      }
    })
  }
  // The roof.
  const g = storey(top), y = floorY(top), rng = random(311)
  const stone = [stoneFinish('#96918a', .8), stoneFinish('#7d7a70', .85)]
  about(g, 'home-roof-parapet', () => {
    // Coping stones with open joints, a few knocked out of line.
    const run = (a: number, b: number, at: number, alongX: boolean, wide: number) => {
      const count = Math.ceil((b - a) / .62), step = (b - a) / count
      for (let i = 0; i < count; i++) {
        const c = a + (i + .5) * step, skew = (rng() - .5) * .012
        // The stone behind the vent stack is dressed back to let the pipe by.
        const cut = alongX && at > 0 && Math.abs(c - stack.x) < step / 2 + .07
        const depth = cut ? wide - .032 : wide, z = cut ? stack.z - .073 - depth / 2 : at + skew
        box(g, alongX ? [c, y + 1.028, z] : [at + skew, y + 1.027, c], alongX ? [step - .012, .056, depth] : [wide, .052, step - .012],
          stone[i % 4 === 1 ? 1 : 0])
      }
    }
    run(lot.west, inner.east, (lot.north + inner.north) / 2, true, .2)
    run(lot.west, inner.east, (lot.south + inner.south) / 2, true, .2)
    run(inner.north, inner.south, (lot.west + inner.west) / 2, false, .2)
    run(lot.north, lot.south, (inner.east + lot.east) / 2, false, .2)
  })
  about(g, 'home-roof-floor', () => {
    const west = stair.west - .12, south = stair.south + .12
    type Foot = [number, number, number, number]
    // The fillet stops at the stair door and at each scupper spout (roof-fittings.ts).
    const walls: Foot[] = [
      [inner.west, inner.south, inner.east, inner.south],
      [inner.west, inner.north, inner.west, 1.05], [inner.west, 1.25, inner.west, inner.south],
      [inner.east, south, inner.east, -.65], [inner.east, -.45, inner.east, 2.1], [inner.east, 2.3, inner.east, inner.south],
      [inner.west, inner.north, west, inner.north], [west, inner.north, west, south],
      [west, south, stairDoor.from - .05, south], [stairDoor.to + .05, south, inner.east, south],
    ]
    const screed = roofScreed([[inner.west, inner.east, south, inner.south], [inner.west, west, inner.north, south]],
      { bounds: [inner.west, inner.east, inner.north, inner.south], outlet: [stack.x, inner.south - .17], walls }, 311)
    screed.position.y = y
    g.add(screed)
  })
  about(g, 'shop-drainpipe', () => {
    const outlet = roofOutlet(.105, .17)
    outlet.position.set(stack.x, y + .002, inner.south - .17)
    g.add(outlet)
    // Bands back to the parapet, a stay down on to the coping (its top is at y + 1.056), a tarred repair above that,
    // the rust run off the head and the open head of the vent.
    for (const h of [y - .3, y + .62]) {
      const band = pipeBand(.065, stack.z - lot.south)
      band.position.set(stack.x, h, stack.z)
      g.add(band)
    }
    const stay = pipeStay(.065, .032)
    stay.position.set(stack.x, y + 1.088, stack.z)
    const patch = tarPatch(.065)
    patch.position.set(stack.x, y + 1.205, stack.z)
    const wash = pipeRuns(.065, .35)
    wash.position.set(stack.x, y + 1.24, stack.z)
    const head = ventHead(.065)
    head.position.set(stack.x, y + 1.5, stack.z)
    g.add(stay, patch, wash, head)
  })
  about(g, 'home-pigeon-loft', () => {
    // A water tin, spilt grain and droppings before the loft.
    rod(g, [-6.45, y, -2.7], [-6.45, y + .07, -2.7], .09, '#8b8c84', 14)
    rod(g, [-6.45, y + .068, -2.7], [-6.45, y + .072, -2.7], .08, '#5d7074', 14)
    for (let i = 0; i < 90; i++) {
      const x = -7.9 + rng() * 1.6, z = -2.85 + rng() * .55
      box(g, [x, y + .003, z], [.008 + rng() * .014, .006, .008], i % 3 ? '#a98f55' : '#cfccc0')
    }
  })
  about(g, 'home-clothes-pegs', () => {
    // A rusty milk-powder tin of spares on the south coping, two left beside it, and dropped ones below the line.
    pegTin(g, -3.62, y + 1.056, lot.south - .09)
    for (const [x, turn] of [[-3.46, .5], [-3.38, 2.1]]) g.add(loosePeg(x * 13, x, y + 1.056, lot.south - .1, turn))
    for (const [x, z, turn] of [[-4.62, 2.7, .3], [-3.9, 2.52, 2.4], [-3.82, 2.58, 4], [-2.75, 2.82, 1.3], [-2.4, 2.35, 5.2]])
      g.add(loosePeg(x * 17, x, y + .003, z, turn))
  })
  // The stair head's roof gets a drip edge.
  about(g, 'home-walls', () => {
    const a = stair.west - .12, b = inner.east, c = inner.north, d = stair.south + .12, at = y + 2.445
    box(g, [(a + b) / 2, at, d + .02], [b - a + .08, .05, .05], '#77736a')
    box(g, [a - .02, at, (c + d) / 2], [.05, .046, d - c], '#77736a')
  })
  // Added after the light was baked, and the bake reads this flag mesh by mesh.
  for (const group of added) group.traverse(o => { o.userData.excludeFromBake = true })
}

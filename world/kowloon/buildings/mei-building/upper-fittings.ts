import * as T from 'three'
import { box, random, rod, wire } from '../../../../engine/objects'
import { about } from '../../../../engine/tag'
import { pipeBand, roofOutlet, tarPatch, ventHead } from '../../../../components/plumbing/roof-drain'
import { clothesPeg, loosePeg } from '../../../../components/household/clothes-peg'
import { floorY, inner, lot, stack, stair, toilets, toiletDoor, top } from './plan'

// Small fittings and wear for the brush workshop floor, the wash rooms above the modelled ones and the roof. All are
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

export function upperFittings(parent: T.Group, seated: (floor: number, t: typeof toilets[number]) => boolean, sills: Sill[]) {
  const iron = '#3a342e', rust = '#6a432b', brass = '#8f7134', soap = '#c9b27a', damp = '#4b473e', wood = '#5b4330'
  const added: T.Group[] = []
  const storey = (n: number) => {
    const g = new T.Group()
    g.userData.storey = n
    added.push(g)
    parent.add(g)
    return g
  }
  for (let n = 5; n < top; n++) {
    const g = storey(n), y = floorY(n)
    for (const t of toilets) {
      const x = (t.west + t.east) / 2, wall = t.east - .05, bz = t.north + .36, mid = x
      about(g, 'washroom-basin', () => {
        for (const s of [-1, 1]) rod(g, [wall, y + .58, bz + s * .09], [wall - .2, y + .718, bz + s * .09], .008, rust, 6)
        rod(g, [wall - .13, y + .5, bz], [wall - .13, y + .58, bz], .03, iron, 10)
        box(g, [wall - .05, y + .836, bz + .08], [.05, .022, .075], soap)
        box(g, [wall - .001, y + .52, bz - .02], [.002, .36, .03], damp)
      })
      about(g, 'shop-shower', () => {
        box(g, [wall - .045, y + 1.32, t.south - .24], [.08, .012, .12], iron)
        box(g, [wall - .045, y + 1.34, t.south - .24], [.05, .028, .08], soap)
      })
      // The door's hinges and its hook.
      about(g, 'shop-washroom', () => {
        for (const h of [.35, 1.65]) rod(g, [mid - toiletDoor / 2 + .006, y + h, t.north - .006], [mid - toiletDoor / 2 + .006, y + h + .09, t.north - .006], .009, iron, 8)
        rod(g, [mid + toiletDoor / 2 + .03, y + 1.12, t.north], [mid + toiletDoor / 2 + .03, y + 1.12, t.north - .02], .007, iron, 6)
        wire(g, [[mid + toiletDoor / 2 + .03, y + 1.12, t.north - .018], [mid + toiletDoor / 2 + .02, y + 1.075, t.north - .02], [mid + toiletDoor / 2 - .005, y + 1.05, t.north - .016]], .003, brass)
      })
      if (seated(y, t)) about(g, 'home-seated-toilet', () => {
        for (const s of [-1, 1]) rod(g, [x + s * .085, y, t.south - .36], [x + s * .085, y + .016, t.south - .36], .012, brass, 8)
        rod(g, [x - .14, y + .62, t.south - .08], [x - .14, y + .42, t.south - .012], .006, iron, 6)
      })
      else about(g, 'shop-squat-pan', () => {
        wire(g, [[x + .17, y + 1.2, t.south - .15], [x + .172, y + 1.1, t.south - .15]], .002, iron)
        rod(g, [x + .172, y + 1.03, t.south - .15], [x + .172, y + 1.1, t.south - .15], .012, wood, 8)
        for (const s of [-1, 1]) box(g, [x + s * .15, y + .064, t.south - .36], [.075, .008, .22], '#8d8a80')
      })
    }
  }
  // The brush floor: brass nosings on the stair, a skirting and a surface conduit on the west wall, window sills.
  {
    const n = 9, g = storey(n), y = floorY(n), h = floorY(n + 1) - y, rise = h / 16
    about(g, 'home-core-steps', () => {
      for (let i = 0; i < 8; i++) {
        box(g, [stair.entry - i * stair.tread - .012, y + (i + 1) * rise + .022, (inner.north + stair.mid - .05) / 2], [.026, .008, stair.mid - .15 - inner.north], brass)
        box(g, [stair.turn + i * stair.tread + .012, y + h / 2 + (i + 1) * rise + .022, (stair.mid + .05 + stair.south) / 2], [.026, .008, stair.south - stair.mid - .15], brass)
      }
    })
    about(g, 'home-core-rail', () => {
      for (const [x, at, z] of [[stair.entry, y + .9, stair.mid - .09], [stair.turn, y + h / 2 + .9, stair.mid - .09], [stair.turn, y + h / 2 + .9, stair.mid + .09], [stair.entry, y + h + .9, stair.mid + .09]])
        rod(g, [x, at - .028, z], [x, at + .028, z], .034, iron, 10)
    })
    about(g, 'home-walls', () => {
      box(g, [inner.west + .006, y + .055, (stair.south + inner.south) / 2], [.012, .11, inner.south - stair.south - .004], wood)
      rod(g, [inner.west + .012, y + 2.25, stair.south + .1], [inner.west + .012, y + 2.25, inner.south - .1], .011, '#77756c', 8)
      for (let z = stair.south + .4; z < inner.south - .2; z += .9) box(g, [inner.west + .012, y + 2.25, z], [.026, .032, .018], iron)
      rod(g, [inner.west + .012, y + 1.35, stair.south + 1.2], [inner.west + .012, y + 2.25, stair.south + 1.2], .009, '#77756c', 8)
      box(g, [inner.west + .022, y + 1.31, stair.south + 1.2], [.044, .11, .085], '#3b2c22')
      box(g, [inner.west + .048, y + 1.31, stair.south + 1.2], [.012, .04, .016], '#c9c2ae')
    })
    about(g, 'home-window-flat', () => {
      for (const { side, from, to, sill } of sills) {
        if (sill <= 0) continue
        const mid = (from + to) / 2, long = to - from + .096, at = y + sill + .016
        if (side === 'east') box(g, [inner.east - .045, at, mid], [.11, .032, long], wood)
        else box(g, [mid, at, side === 'north' ? inner.north + .045 : inner.south - .045], [long, .032, .11], wood)
      }
    })
  }
  // The roof.
  const g = storey(top), y = floorY(top), rng = random(311)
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
          i % 4 === 1 ? '#8a867a' : '#9b978b')
      }
    }
    run(lot.west, inner.east, (lot.north + inner.north) / 2, true, .2)
    run(lot.west, inner.east, (lot.south + inner.south) / 2, true, .2)
    run(inner.north, inner.south, (lot.west + inner.west) / 2, false, .2)
    run(lot.north, lot.south, (inner.east + lot.east) / 2, false, .2)
  })
  about(g, 'home-roof-floor', () => {
    // Patches of tar over cracks, grit, and the outlet by the drain stack.
    for (let i = 0; i < 7; i++) {
      const x = inner.west + .4 + rng() * (inner.east - inner.west - .8), z = -1.6 + rng() * 4
      // Ragged strips, each a few overlapping dabs along the crack.
      const turn = rng() * Math.PI
      for (let k = -2; k <= 2; k++) {
        const px = x + Math.cos(turn) * k * .07, pz = z + Math.sin(turn) * k * .07 + (rng() - .5) * .04
        rod(g, [px, y, pz], [px, y + .002 + (i * 5 + k + 2) * .0001, pz], .03 + rng() * .035, '#4a4c4c', 7)
      }
    }
    for (let i = 0; i < 110; i++) {
      const x = inner.west + rng() * (inner.east - inner.west), z = stair.south + .15 + rng() * (inner.south - stair.south - .2)
      box(g, [x, y + .006, z], [.01 + rng() * .025, .012, .01 + rng() * .025], i % 3 ? '#77736a' : '#8d5f45')
    }
  })
  about(g, 'shop-drainpipe', () => {
    const outlet = roofOutlet(.105)
    outlet.position.set(stack.x, y, inner.south - .17)
    g.add(outlet)
    // Bands back to the parapet, a tarred repair above the coping and the open head of the vent.
    for (const h of [y - .3, y + .62]) {
      const band = pipeBand(.065, .08)
      band.position.set(stack.x, h, stack.z)
      g.add(band)
    }
    const patch = tarPatch(.065)
    patch.position.set(stack.x, y + 1.19, stack.z)
    const head = ventHead(.065)
    head.position.set(stack.x, y + 1.5, stack.z)
    g.add(patch, head)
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
      g.add(loosePeg(x * 17, x, y, z, turn))
  })
  // The stair head's roof gets a drip edge.
  about(g, 'home-walls', () => {
    const a = stair.west - .12, b = inner.east, c = inner.north, d = stair.south + .12, at = y + 2.445
    box(g, [(a + b) / 2, at, d + .02], [b - a + .08, .05, .05], '#77736a')
    box(g, [a - .02, at, (c + d) / 2], [.05, .046, d - c], '#77736a')
    for (let i = 0; i < 6; i++) box(g, [a + .2 + rng() * (b - a - .4), y + 2.22 - i % 3 * .05, d + .002], [.02 + rng() * .03, .36 + i % 3 * .1, .003], '#5d5a50')
  })
  // Added after the light was baked, and the bake reads this flag mesh by mesh.
  for (const group of added) group.traverse(o => { o.userData.excludeFromBake = true })
}

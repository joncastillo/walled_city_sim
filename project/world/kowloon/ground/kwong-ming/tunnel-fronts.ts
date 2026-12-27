// Dressing for the rooms built across the lane (tunnels.ts): what hangs on their two outer walls and what shows
// from underneath. None of it is surveyed; it follows the usual fittings of rooms of this kind and period.
import * as T from 'three'
import { about, tag } from '../../../../../engine/tag'
import { box, random, rod, wire } from '../../../../../engine/objects'
import { corrugatedSheet } from '../../../../components/architecture/corrugated-sheet'
import { downpipe } from '../../../../components/plumbing/downpipe'
import { doorUnit } from '../../../../components/household/window-aircon'
import { potPlant } from '../../../../components/household/balcony-things'
import { hangingShirt } from '../../../../components/household/clothesline/shirt'
import { stain } from '../../../../materials/stains'
import { aged } from '../../../../materials/oxidation'
import { wallFinish, withRelief } from '../../../../materials/wall-finish'
import { coverSides } from './tunnel-plan'

type Span = { north: number, south: number, clear: number, top: number }
// x is in world metres. `lit` windows get a welded grille, barred ones a pot on the sill.
export type Front = {
  window: { x: number, width: number, height: number, lit: boolean }
  pipe: number
  aircon?: number
  washing?: number
}

const beam = .07, slab = .1
// The side walls of the lane that the joists bear on.
const sideWall = 1.5

// An irregular flat patch, facing +z: repaired render or render that has fallen away.
function patch(g: T.Object3D, at: [number, number, number], w: number, h: number, material: T.Material, seed: number) {
  const r = random(seed), shape = new T.Shape()
  for (let i = 0; i < 14; i++) {
    const a = i / 14 * Math.PI * 2, far = .65 + r() * .35
    shape[i ? 'lineTo' : 'moveTo'](Math.cos(a) * w / 2 * far, Math.sin(a) * h / 2 * far)
  }
  const mesh = new T.Mesh(new T.ExtrudeGeometry(shape, {
    depth: .004, bevelEnabled: true, bevelThickness: .002, bevelSize: .006, bevelSegments: 1,
  }), material)
  mesh.position.set(...at)
  g.add(mesh)
  return mesh
}

// Built in a frame that faces +z out of the wall face at z = 0.
function face(front: Front, c: Span, out: 1 | -1, z: number, seed: number) {
  const g = new T.Group(), r = random(seed)
  const centre = (coverSides.east + coverSides.west) / 2
  g.position.set(centre, 0, z)
  g.rotation.y = out > 0 ? 0 : Math.PI
  const at = (x: number) => out * (x - centre)
  const floor = c.clear + beam + slab
  const iron = aged('#453c33'), tin = aged('#6f6c63').clone(), bamboo = '#8d7a48'
  const concrete = withRelief(wallFinish('cement', 77 + seed, '#8b867b'))
  const repair = withRelief(wallFinish('cement', 91 + seed, '#6f6d66'))

  // A lip of roof iron over the wall, and the weep it leaves down the render.
  about(g, 'lane-overhang', () => {
    const lip = corrugatedSheet(-1.54, 1.54, c.top + .016, -.07, .1, .03, tin, { pitch: .076, rise: .011, seed })
    g.add(lip)
    // Battens under the sheet.
    for (const x of [-1.2, -.4, .45, 1.22]) box(g, [x, c.top - .022, .03], [.035, .035, .11], '#4a3c2c')
  })

  const { window: w, pipe: pipeAt } = front
  const wx = at(w.x), sill = floor + .045
  about(g, 'lane-upper-block', () => {
    box(g, [wx, sill, .075], [w.width + .16, .036, .15], concrete)
    box(g, [wx, sill - .022, .14], [w.width + .152, .012, .016], concrete)
    // The slab's edge has its own drip nib.
    // It hangs 2 mm below the slab.
    box(g, [0, c.clear + beam + .01, .05], [2.96, .024, .018], concrete)
    patch(g, [at(w.x) + (w.width / 2 + .24) * (r() < .5 ? -1 : 1), floor + .5 + r() * .15, -.002], .28, .34, repair, seed + 3)
    patch(g, [-1.05 + r() * 2.1, floor - .05, .041], .34, .085, repair, seed + 4)
  })

  if (w.lit) about(g, 'lane-upper-block', () => {
    // Welded grille standing off the casement, as nearly every window here had.
    const bottom = sill + .02, top = sill + w.height + .015, half = w.width / 2
    const bars = Math.round(w.width / .095)
    for (let i = 0; i <= bars; i++) {
      const x = wx - half + i * w.width / bars
      rod(g, [x, bottom, .128], [x, top, .128], .0065, iron, 6)
    }
    for (const y of [bottom, bottom + w.height * .36, top]) {
      box(g, [wx, y, .128], [w.width + .03, .022, .008], iron)
      for (const s of [-1, 1]) rod(g, [wx + s * half, y, 0], [wx + s * half, y, .128], .007, iron, 6)
    }
  })
  else {
    for (const [dx, kind] of [[-.26, 'onions'], [.22, 'leafy']] as const) {
      const pot = potPlant(kind, seed + Math.round(dx * 10))
      pot.scale.setScalar(kind === 'leafy' ? .62 : .8)
      pot.position.set(wx + dx * (w.width / .82), sill + .018, .11)
      g.add(tag(pot, 'lane-upper-block'))
    }
  }

  // Rainwater from the roof, turned out over the slab's edge.
  about(g, 'pipe', () => {
    const x = at(pipeAt)
    const drop = downpipe(c.top - floor - .045, .03)
    drop.position.set(x, floor + .045, .034)
    g.add(drop)
    wire(g, [[x, floor + .06, .034], [x, floor + .02, .045], [x, floor - .02, .09], [x, floor - .07, .1]], .03, '#4b4843')
    rod(g, [x, floor - .065, .1], [x, c.clear - .03, .1], .028, iron, 10)
    stain(g, 'run', [x + .02, floor + .18, .003], [.16, .42], 'z+', '#4a2f1c', .55)
  })

  if (front.aircon !== undefined) {
    const x = at(front.aircon), unit = doorUnit(seed)
    unit.position.set(x, floor + .43, 0)
    g.add(unit)
    about(g, 'shop-aircon', () => {
      // The drain hose trails over the edge and drips into the lane.
      wire(g, [[x + .24, floor + .26, .12], [x + .3, floor + .08, .1], [x + .31, floor - .02, .075], [x + .29, c.clear - .04, .07]],
        .009, '#8f9288')
      for (const s of [-.26, .26]) stain(g, 'run', [x + s, floor + .02, .003], [.07, .16], 'z+', '#6a3a1d', .7)
    })
  }

  if (front.washing !== undefined) about(g, 'lane-upper-block', () => {
    const x = at(front.washing!), y = floor + .7, reach = .2
    for (const s of [-.37, .37]) {
      box(g, [x + s, y - .06, .008], [.03, .18, .012], iron)
      rod(g, [x + s, y, .006], [x + s, y, reach + .02], .009, iron, 6)
      rod(g, [x + s, y - .13, .012], [x + s, y - .006, reach * .8], .007, iron, 6)
    }
    rod(g, [x - .43, y + .024, reach], [x + .43, y + .024, reach], .016, bamboo, 8)
    for (const [i, dx] of [-.17, .19].entries()) {
      const shirt = hangingShirt(['#8f9a9c', '#b9ac92', '#6d3b34', '#45566b'][(seed + i) % 4], seed * 7 + i)
      shirt.position.set(x + dx, y + .024, reach)
      shirt.scale.setScalar(.84)
      shirt.rotation.y = (r() - .5) * .3
      g.add(tag(shirt, 'lane-upper-block'))
    }
  })

  // Surface wiring: a flex stapled under the roof and down to a joint box beside the window.
  about(g, 'wires', () => {
    const side = pipeAt < w.x ? 1 : -1, x = wx + out * side * (w.width / 2 + .16), y = floor + .6
    wire(g, [[at(out * side * 1.46), c.top - .09, .012], [(x + at(out * side * 1.46)) / 2, c.top - .115, .012],
      [x, c.top - .11, .012], [x, y + .06, .012]], .006, '#1b1a17')
    box(g, [x, y, .02], [.085, .11, .04], '#59564c')
    box(g, [x, y, .043], [.07, .095, .008], '#77725f')
    wire(g, [[x, y - .055, .012], [x - .02 * out * side, floor + .2, .012], [wx + out * side * (w.width / 2 + .05), floor + .12, .012]],
      .005, '#22201b')
    for (const s of [-1.36, 1.36]) {
      box(g, [s, c.top - .17, .02], [.022, .05, .04], iron)
      rod(g, [s, c.top - .2, .045], [s, c.top - .13, .045], .018, '#cfc9b8', 10)
    }
  })

  // Water off the roof and the sill, and the soot of the lane.
  about(g, 'lane-upper-block', () => {
    for (let i = 0; i < 6; i++) {
      const x = -1.35 + i * .53 + (r() - .5) * .2
      if (Math.abs(x - wx) < w.width / 2 + .08) continue
      const long = .28 + r() * .42
      stain(g, 'run', [x, c.top - .045 - long / 2, .0035], [.1 + r() * .16, long], 'z+', '#2d281f', .5)
    }
    for (const s of [-1, 1]) stain(g, 'run', [wx + s * (w.width / 2 + .02), floor - .03, .044], [.11, .13], 'z+', '#211e18', .65)
    stain(g, 'smudge', [-.9 + r() * 1.8, floor + .1, .0045], [.9, .28], 'z+', '#343a26', .5)
  })
  return g
}

// Seen from the lane: the angle irons carrying the joists, the damp and the decay of the slab.
function underside(g: T.Group, c: Span, timber: boolean, seed: number) {
  const r = random(seed + 31), iron = aged('#4d3527'), rust = aged('#6b3d24')
  const { north, south, clear } = c, length = south - north - .1, mid = (north + south) / 2
  const soffit = clear + beam - .0015
  about(g, 'lane-overhang', () => {
    for (const s of [-1, 1]) {
      box(g, [s * (sideWall - .006), clear - .031, mid], [.012, .062, length], iron)
      box(g, [s * (sideWall - .032), clear - .006, mid], [.054, .011, length - .006], iron)
      for (let z = north + .2; z < south - .1; z += .34) {
        rod(g, [s * (sideWall - .012), clear - .034, z], [s * (sideWall - .026), clear - .034, z], .013, rust, 6)
        stain(g, 'run', [s * (sideWall - .0015), clear - .2, z + (r() - .5) * .1], [.07, .2 + r() * .14], s > 0 ? 'x-' : 'x+', '#5a3018', .6)
      }
    }
    // Damp spreading through the slab, with its pale salts.
    for (let i = 0; i < 9; i++) {
      const x = -1.25 + r() * 2.5, z = north + .25 + r() * (length - .4), size = .22 + r() * .36
      stain(g, 'smudge', [x, soffit - i * .0001, z], [size, size * (.6 + r() * .5)], 'y-',
        i % 3 ? '#17140e' : '#b9b4a0', i % 3 ? .8 : .45, r() * 6)
    }
    if (timber) {
      // Gaps between the boards, and the nails that hold them to each joist.
      for (let x = -1.56; x < 1.45; x += .17 + r() * .05) box(g, [x, soffit, mid], [.006 + r() * .006, .002, south - north - .02], '#17100a')
      const bays = Math.max(1, Math.round((south - north - .18) / .42))
      for (let i = 0; i <= bays; i++) {
        const z = north + .09 + i * (south - north - .18) / bays
        for (let x = -1.3; x < 1.35; x += .21) rod(g, [x + r() * .05, clear - .003, z], [x + r() * .05, clear + .004, z], .007, rust, 6)
      }
    } else {
      // Spalled patches where the cover has dropped off and the reinforcement rusts.
      const broken = new T.MeshStandardMaterial({ color: '#3f372c', roughness: 1 })
      for (const [x, z, w, h] of [[.12, north + .39, .46, .34], [-.95, south - .42, .38, .3], [1.05, south - .35, .3, .22]]) {
        const hole = patch(g, [x, soffit + .004, z], w, h, broken, seed + Math.round(x * 10))
        hole.rotation.x = Math.PI / 2
        for (let k = -1; k <= 1; k++)
          wire(g, [[x - w * .34, soffit - .003, z + k * h * .2], [x, soffit - .009 - r() * .008, z + k * h * .21],
            [x + w * .34, soffit - .003, z + k * h * .19]], .0055, k ? '#5b2f1a' : '#6d3a1e')
        stain(g, 'smudge', [x, soffit - .002, z], [w * 1.4, h * 1.4], 'y-', '#6a3b1f', .55)
      }
    }
  })
}

export function tunnelFronts(g: T.Group, c: Span, fronts: [Front, Front], timber: boolean, seed: number) {
  // The wall faces sit 42 mm inside the slab's two edges (see room() in tunnels.ts).
  g.add(face(fronts[0], c, -1, c.north + .042, seed), face(fronts[1], c, 1, c.south - .042, seed + 1))
  underside(g, c, timber, seed)
}

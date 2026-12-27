import * as T from 'three'
import { zone } from '../plan'
import { Parts, cost, mix, random, type V3 } from './lot-3-kit'
import { iron, render, screed } from './lot-3-finishes'
import { aerialLeads, barShape, cells, cooler, details, dim, drip, risers, roofTop, soilPipe, wallWithOpenings } from './lot-3-fittings'
import { board, doctorCell, teaShop } from './lot-4-shop'
import { cage, doctorSign } from './lot-4-cages'

// Lot 4: a flat-fronted tenement of thirteen storeys over a shop, a cage of iron bolted on at every floor, some
// boarded with sheet, and a doctor's board five metres tall standing out over the pavement. The type is that of
// the caged fronts in public/references/study-5.jpg, where unlicensed doctors' and dentists' boards of just this
// kind line the road; this building, its doctor (Dr Cheng Tak Ming, third floor) and its shops are invented.
const W = zone.lotWidth, G = 3.2, S = zone.storey, FLOORS = 13, H = G + FLOORS * S
const BASE = '#bfc2b8'
const cageTints = ['#7f9a86', '#8a8a80', '#7a4a30', '#7a94a4', '#b0a888', '#5a6e60']
const SIGN = { x: 2.74, y0: 6.2, y1: 11.25 }

export function build(): T.Object3D {
  const p = new Parts(), bars: T.Matrix4[] = [], barTints: string[] = [], wall = render(), r = random(1500)
  teaShop(p, BASE)
  p.span(wall, [0, G, .18], [W, H, 8], { tint: [dim(BASE, .8), BASE] })
  for (let k = 0; k < FLOORS; k++) {
    const y = G + k * S, tint = mix(BASE, ['#a8b8b0', '#c8c0a8', '#9aa8a8', '#b8b0a0'][k % 4], .35 + r() * .4)
    const at = wallWithOpenings(p, 0, W, y, S, 0, 1600 + k * 29, dim(tint, .92))
    // The floor slab shows as a band standing 2 cm proud, with the dirt that runs off it.
    p.span(wall, [.002, y - .09, -.022], [W - .002, y + .05, 0], { tint: dim(BASE, .78) })
    drip(p, .002, W - .002, y - .09, -.005, .55 + r() * .5, k * 5 + 2)
    // The sign takes the east end of two floors; one household in three built a narrower cage.
    const beside = y + 2.4 > SIGN.y0 - .8 && y < SIGN.y1 + .1, narrow = r() < .3
    const x0 = !beside && narrow && r() < .5 ? .9 : .12, x1 = beside ? 2.42 : narrow && x0 < .5 ? 2.2 : W - .12
    const boarded = [0, 1, 0, 2, 0, 3, 1, 0, 2, 0, 1, 3, 0][(k * 5 + 3) % 13]
    // Where the cage stops short of the window, a cooler sits in the wall over it.
    if ((at.window < x0 - .5 || at.window > x1 + .5) && k > 1) cooler(p, [at.window, y + 2.2, 0], k)
    cage(p, bars, barTints, { x0, x1, y, deep: k % 4 === 2 ? .62 : .8, seed: 1700 + k * 7, tint: cageTints[(k * 2 + 1) % cageTints.length], boarded })
  }
  doctorSign(p, board(), doctorCell, SIGN.x, SIGN.y0, SIGN.y1)
  // Roof edge: a coping course, then the parapet and the clutter of the roof.
  p.span(wall, [0, H - .04, -.05], [W, H + .05, .2], { tint: dim(BASE, .8) })
  drip(p, 0, W, H - .04, -.006, .9, 7)
  p.span(screed(), [.14, H, .16], [2.96, H + .012, 7.84], { tint: '#8f8b80' })
  roofTop(p, H, 47, BASE)
  soilPipe(p, .07, -.075, 0, H - .2, '#4f4c46')
  risers(p, 2.95, -.03, 3.0, H - .4, 5, 53)
  westWall(p)
  aerialLeads(p, { z: -.86, top: H + .9, ground: G, storey: S, floors: FLOORS, seed: 1907 })
  p.repeat(iron(), barShape(), bars, barTints)
  const lot = p.build('lot-4')
  lot.userData.cost = cost(lot)
  return lot
}

// The west wall stands clear above lot 3's roof: three small windows, soot below their sills, a vent pipe.
function westWall(p: Parts) {
  const metal = iron()
  for (let k = 10; k < FLOORS; k++) {
    const y = G + k * S + 1.2, z = 1.6 + (k % 2) * 2.4
    p.place([-.004, y, z], Math.PI / 2, () => {
      p.card(details(), [0, 0, 0], .7, .8, cells.glass[k % 3])
      for (const s of [-1, 1]) { p.box(metal, [s * .35, 0, -.01], [.03, .86, .03], { tint: '#6a7a70' }); p.box(metal, [0, s * .4, -.01], [.73, .03, .03], { tint: '#6a7a70' }) }
      p.box(metal, [0, 0, -.01], [.02, .8, .02], { tint: '#6a7a70' })
      p.box(render(), [0, -.45, -.03], [.8, .05, .08], { tint: dim(BASE, .8) })
      drip(p, -.4, .4, -.47, -.004, 1.1, k)
    })
  }
  weathering(p, -.0012, Math.PI / 2, G + 10 * S, 8)
  weathering(p, W + .0012, -Math.PI / 2, G + 12 * S, 31)
  const pipe: V3[] = [[-.05, G + 10.3 * S, 5.2], [-.05, H + .9, 5.2]]
  p.rod(metal, pipe[0], pipe[1], .04, { tint: '#5a564e', sides: 8 })
}

// A party wall where it stands clear of the lower neighbour, from y0 up to the coping: never painted, so every
// storey's pour shows as a line with its own tone, rain has run down from the coping and from each line, damp has
// spread in blooms, and two patches of newer render stand a few millimetres proud. `side` is the wall's x and
// `turn` faces the work outward (west wall: pi/2, east wall: -pi/2). Invented, as the wall itself is.
function weathering(p: Parts, side: number, turn: number, y0: number, seed: number) {
  // Stain kinds of soot, damp and moss only: a bare wall has no iron to rust.
  const r = random(seed), wall = render(), kinds = [0, 2, 3, 4, 7], kind = (i: number) => kinds[i % kinds.length]
  p.place([side, 0, 4], turn, () => {
    // Soot and rain from the coping, in overlapping lengths, then weaker runs from each pour line.
    for (let i = 0; i < 7; i++) drip(p, -4 + i * 1.15 - r() * .2, -4 + i * 1.15 + 1.2 + r() * .3, H - .02, -.004, 1.6 + r() * 2.4, kind(i + seed))
    for (let y = y0 + S; y < H - .5; y += S) {
      p.span(wall, [-3.99, y - .02, -.0045], [3.99, y + .012, 0], { tint: dim(BASE, .62 + r() * .1) })
      for (let i = 0; i < 5; i++) drip(p, -4 + i * 1.6 + r() * .3, -4 + i * 1.6 + 1.1 + r() * .6, y - .02, -.0045 - i * .0002, .5 + r() * 1.2, kind(i * 3 + seed), '#d8d4c8')
    }
    // Each pour took a slightly different mix.
    for (let y = y0, k = 0; y < H - .1; y += S, k++) p.span(wall, [-3.995, y, -.002], [3.995, Math.min(H - .05, y + S - .02), 0], { tint: mix(dim(BASE, .84), ['#a8a89a', '#b4ac98', '#9ea49a'][k % 3], .25 + r() * .3) })
    // Patches where the render was hacked off and made good, and the damp below them.
    for (let i = 0; i < 2; i++) {
      const x = -2.8 + i * 3.4 + r(), y = y0 + .6 + r() * (H - y0 - 2.4), w = .7 + r() * .9, h = .5 + r() * .7
      p.span(wall, [x, y, -.0038], [x + w, y + h, 0], { tint: mix(BASE, '#d0ccc0', .5) })
      drip(p, x - .05, x + w + .05, y + .01, -.0052, .9 + r(), kind(1 + i + seed))
    }
  })
}

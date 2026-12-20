import { T, box, rod, shell, plaster, tube, place, glass, label, light, random, wire, type Shop } from './kit'
import { wares, tinStack, cartons, jar, bottle, board, print } from './wares'
import { cigaretteCase } from '../../../../components/retail/cigarette-case'
import { boxFan } from '../../../../components/household/box-fan'
import { telephone } from '../../../../components/props/telephone'
import { glossy } from '../../../../materials/shop-reflection'
import { aged } from '../../../../materials/oxidation'
import { reclaimed } from '../../../../materials/reclaimed'
import { glassCase } from './kit'

// Tobacco and tinned goods counter, after P15. Heights come from the photograph at about 570 px a metre.
export function tobacco(): Shop {
  const g = new T.Group(), wood = reclaimed(2), back = -1.7, wall = plaster('#a98a66', 4, 1.5)
  shell(g, 2.6, 1.8, 2.45, wall)

  // Corner shelving on slotted uprights.
  const shelf = back + .11
  for (const x of [-.56, -.14, .17, .62]) box(g, [x, 1.3, back + .008], [.022, 1.25, .012], '#c8c0ac')
  for (const y of [1.07, 1.33, 1.6, 1.79]) board(g, -.64, .66, y, shelf, .22)
  const z = shelf + .03
  // Top shelf: pink and blue tissue packs, then paper rolls.
  cartons(g, wares.rose, -.68, 1.79, z, 1, 2, [.165, .062, .13], 2)
  cartons(g, wares.rose, -.45, 1.79, z, 1, 1, [.16, .05, .12], 3)
  cartons(g, wares.mint, -.27, 1.79, z, 2, 2, [.11, .058, .13], 4)
  cartons(g, wares.tissue, -.03, 1.79, z, 2, 3, [.11, .062, .13], 5)
  for (const [i, [x, levels]] of ([[.24, 2], [.33, 3], [.42, 2], [.51, 3], [.59, 2]] as const).entries())
    for (let j = 0; j < levels; j++)
      tinStack(g, [wares.rose, wares.mint, wares.milk][(i + j) % 3], x - .043, 1.79 + j * .092, z, 1, 1, .043, .088, i * 7 + j)
  // Second shelf.
  tinStack(g, wares.dace, -.64, 1.6, z, 3, 3, .026, .044, 6)
  tinStack(g, wares.pork, -.46, 1.6, z, 1, 1, .03, .05, 7)
  for (let i = 0; i < 4; i++) bottle(g, -.3 + i * .045, 1.6, z, .135, '#241208', wares.sauce, '#b3281c')
  tinStack(g, wares.tomato, -.04, 1.6, z, 3, 2, .037, .064, 8)
  tinStack(g, wares.tomato, .3, 1.6, z, 4, 1, .027, .062, 9)
  box(g, [.56, 1.636, z], [.13, .072, .1], print(wares.pork))
  // Third shelf: tall yellow and red stacks, blue and white tins, papers.
  tinStack(g, wares.beans, -.65, 1.33, z, 3, 5, .034, .041, 10)
  tinStack(g, wares.tomato, -.4, 1.33, z, 1, 2, .03, .058, 11)
  tinStack(g, wares.tomato, -.31, 1.33, z + .01, 2, 4, .026, .05, 12)
  tinStack(g, wares.dace, -.18, 1.33, z, 5, 3, .027, .046, 13)
  tinStack(g, wares.beans, .17, 1.33, z, 2, 3, .025, .045, 14)
  for (let i = 0; i < 9; i++) {
    const paper = box(g, [.35 + (i % 4) * .065, 1.34 + i * .007, z + (i % 3) * .02], [.12, .01, .1], ['#cfc4a4', '#b9a47c', '#8f8470', '#c2b79c'][i % 4])
    paper.rotation.set(0, i * .7, (i % 3 - 1) * .12)
  }
  // Fourth shelf.
  tinStack(g, wares.milk, -.4, 1.07, z, 3, 5, .034, .034, 15)
  tinStack(g, wares.dace, -.17, 1.07, z, 4, 3, .036, .038, 16)
  tinStack(g, wares.milk, .14, 1.07, z, 2, 2, .034, .04, 17)
  for (let i = 0; i < 4; i++) box(g, [.3, 1.09 + i * .04, z], [.11, .037, .1], glossy({ color: '#8d8c84' }, .4))
  tinStack(g, wares.tomato, .38, 1.07, z, 3, 2, .033, .045, 18)
  cartons(g, wares.pork, .6, 1.07, z, 1, 3, [.12, .044, .09], 19)
  // The corner bay turns towards the room.
  const corner = place(g, new T.Group(), -.66, 0, shelf + .05, .5)
  for (const [i, y] of [1.07, 1.33, 1.6, 1.79].entries()) {
    board(corner, -.34, 0, y, 0, .2)
    tinStack(corner, [wares.milk, wares.beans, wares.dace, wares.rose][i], -.32, y, .02, 4, i === 3 ? 1 : 3, .036, .046, 90 + i)
  }
  // Dust and rubbed patches on the wall above the stock.
  for (let i = 0; i < 6; i++) place(g, label('\u{8a18}', .05, .07, '#b59c74', '#6a4a30', 95 + i), -.2 + i * .13, 2.0 + (i % 3) * .06, back + .004)

  // Lower shelves behind the counter stay dim and busy.
  for (const [i, y] of [.34, .66].entries()) {
    board(g, -.64, .66, y, shelf, .22)
    cartons(g, i ? wares.soap : wares.snack, -.6, y, z, 7, 2, [.15, .09, .13], 20 + i)
  }

  // Tall dark wooden case at the right.
  const caseZ = back + .2
  for (const x of [.67, 1.14]) box(g, [x, .95, caseZ], [.03, 1.9, .24], wood)
  box(g, [.905, .95, back + .085], [.44, 1.9, .01], '#3b2a1c')
  for (const y of [.55, .9, 1.02, 1.18, 1.33, 1.48, 1.64, 1.87]) board(g, .685, 1.125, y, caseZ, .23, '#4a3424')
  for (let i = 0; i < 5; i++) bottle(g, .94 + i * .04, 1.64, caseZ + .03, .1, '#2e1c10', wares.sauce, '#c6a53c')
  cartons(g, wares.gum, .7, 1.64, caseZ + .03, 2, 1, [.08, .1, .1], 30)
  cartons(g, wares.candy, .72, 1.48, caseZ + .02, 3, 1, [.1, .05, .12], 31)
  cartons(g, wares.pork, .7, 1.33, caseZ + .02, 4, 2, [.06, .03, .1], 32)
  cartons(g, wares.tomato, .9, 1.18, caseZ + .02, 2, 2, [.09, .035, .1], 33)
  cartons(g, wares.soap, .7, 1.02, caseZ + .02, 3, 2, [.11, .045, .1], 34)
  for (let i = 0; i < 6; i++) bottle(g, .72 + i * .05, .9, caseZ + .03, .1, '#c9c4b0', wares.milk, '#b3281c')
  // Biscuit tin and a garden sprayer on top.
  tinStack(g, { name: '\u{725b}\u{6cb9}\u{9905}', caption: 'GOLDEN BISCUIT', ground: '#1d3a7a', ink: '#f1d27a' }, .66, 1.87, caseZ + .02, 1, 1, .11, .09, 35)
  const green = glossy({ color: '#5fa23c' }, .2)
  rod(g, [1.01, 1.87, caseZ], [1.01, 2.01, caseZ], .055, green, 14)
  rod(g, [1.01, 2.01, caseZ], [1.01, 2.09, caseZ], .018, green, 8)
  box(g, [1.0, 2.1, caseZ + .015], [.035, .035, .09], '#26201a')

  // Glazed cigarette cabinet on the left, with a notice strip and two figurines.
  place(g, cigaretteCase(.56, .84, 88), -.93, 1.02, -1.45, .12)
  for (const [i, x] of [-1.0, -.86].entries()) {
    rod(g, [x, 1.86, -1.38], [x, 1.89 + i * .01, -1.38], .03, i ? '#9a7b32' : '#7a3a24', 10)
    place(g, new T.Mesh(new T.SphereGeometry(.026, 10, 8), glossy({ color: '#8d6a2a' }, .3)), x, 1.93, -1.38)
  }
  const scrawl = label('\u{8a18}\u{5e33} \u{56db}\u{6a13} \u{967b}\u{4f2f} \u{6c7d}\u{6c34}\u{5169}\u{6a3d}', .56, .14, '#c9bb9c', '#4a3020', 41)
  place(g, scrawl, -.92, .9, -1.4, .12)

  // Chest freezer with sliding glass lids, standing left of the counter.
  const steel = glossy({ color: '#6d706a' }, .3), bright = glossy({ color: '#c2c4bc' }, .45)
  box(g, [-.57, .4, -.92], [.7, .8, .6], '#c9c6b4')
  box(g, [-.57, .815, -.92], [.74, .03, .64], steel)
  for (const x of [-.73, -.41]) {
    box(g, [x, .842, -.91], [.3, .006, .5], glass())
    for (const e of [-.15, .15]) box(g, [x + e, .842, -.91], [.014, .012, .52], bright)
  }
  box(g, [-.57, .842, -.63], [.66, .016, .02], bright)
  const cola = label('SUNNY COLA', .26, .085, '#e4ddc8', '#a8221c', 43)
  place(g, cola, -.55, .73, -.618)
  place(g, new T.Mesh(new T.CircleGeometry(.075, 28), print({ name: '\u{6a02}', caption: 'COLA', ground: '#c2322a', ink: '#f4ecd8' })), -.77, .7, -.617)
  telephone(g, -.62, .86, -1.08)

  // Front counter: an ice cream chest with sweets and gum on a shelf board.
  box(g, [.33, .36, -.72], [.98, .72, .42], '#b9b6a6')
  box(g, [.33, .745, -.72], [1.02, .05, .46], steel)
  box(g, [.33, .774, -.49], [1.02, .014, .02], bright)
  const plate = label('Snow Peak Ices', .3, .07, '#d8d2bc', '#3a3024', 44)
  place(g, plate, .12, .68, -.508)
  jar(g, .25, .77, -.72, .068, .16, '#7a4a20', '#a92a1e', 2)
  jar(g, .42, .77, -.7, .064, .14, '#a8682a', '#a92a1e', 3)
  const mug = new T.MeshStandardMaterial({ color: '#2f9aa8', roughness: .35 })
  rod(g, [.57, .77, -.66], [.57, .85, -.66], .038, mug, 18)
  place(g, new T.Mesh(new T.TorusGeometry(.022, .007, 8, 16), mug), .528, .81, -.66)
  cartons(g, wares.gum, .0, .77, -.74, 1, 6, [.11, .035, .075], 50)
  cartons(g, wares.tissue, -.005, .98, -.74, 1, 1, [.12, .055, .08], 51)
  for (let i = 0; i < 3; i++) tinStack(g, [wares.candy, wares.gum, wares.beans][i], .11 + i * .038, .77, -.68, 1, 4, .017, .042, 52 + i)
  box(g, [-.1, .8, -.66], [.16, .055, .12], '#8d744c')
  cartons(g, wares.gum, -.08, .77, -.54, 1, 1, [.13, .025, .08], 55)

  // Box fan on a crate at the right.
  box(g, [.93, .4, -1.12], [.34, .8, .3], wood)
  const fan = boxFan(.42)
  place(g, fan, .89, .81, -1.08, -.12)

  place(g, glassCase(.22, .1, .2), -.02, .86, -1.15)
  // Loose flex and paper slips pinned to the shelf lips.
  wire(g, [[.62, 1.07, -1.45], [.5, .9, -1.4], [.68, .78, -1.3]], .004, '#c8c2ae')
  wire(g, [[-.64, 2.3, -1.66], [-.5, 2.0, -1.5], [-.66, 1.8, -1.5]], .004, '#1d1a15')
  for (const [i, [x, y]] of ([[-.45, 1.31], [.02, 1.58], [.42, 1.05]] as const).entries())
    place(g, label('\u{4e94}\u{6bdb}', .07, .045, '#e4dcc0', '#8a1c14', 60 + i), x, y - .02, shelf + .124)
  tube(g, -.1, 2.2, -.75, .8, 1.1, '#ffd29a')
  light(g, [.7, 1.5, .1], '#ff8a32', 1.7, 3)
  light(g, [-.5, 1.1, .2], '#ffb060', .5, 2)
  // Loose stock that fills the gaps between stacks.
  const r = random(404), loose = [wares.tomato, wares.beans, wares.dace, wares.milk, wares.pork]
  for (const [row, y] of [1.07, 1.33, 1.6].entries()) for (let i = 0; i < 24; i++) {
    const x = -.6 + i * .05 + r() * .02
    tinStack(g, loose[(i + row * 2) % loose.length], x, y, shelf - .05, 1, 1 + Math.floor(r() * 3), .024, .044, row * 31 + i)
  }
  return { group: g, footprint: { width: 2.6, depth: 1.8 }, solids: [[-.95, .85, -1.25, -.48], [-1.3, 1.3, -1.8, -1.45]] }
}

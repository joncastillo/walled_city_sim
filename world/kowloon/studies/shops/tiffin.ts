import { T, box, rod, plaster, tube, place, label, bag, basket, random, light, glow, drum, wire, type Shop } from './kit'
import { art } from './art'
import { wares, cartons, bottle, board, print } from './wares'
import { concreteFloor } from '../../../../materials/concrete'
import { glossy } from '../../../../materials/shop-reflection'
import { aged } from '../../../../materials/oxidation'
import { reclaimed } from '../../../../materials/reclaimed'

// A food packer's bench along a wall beside a stepped doorway, after P35. The people in the photograph are left out.
export function tiffin(): Shop {
  const g = new T.Group(), r = random(355), wall = plaster('#565044', 15, 2), wood = reclaimed(1)
  const floor = concreteFloor()
  floor.color.set('#3d3831')
  floor.roughness = .35
  box(g, [-.24, -.04, -1.1], [3.32, .08, 2.2], floor)
  // One back wall, two side walls and a ceiling close the whole footprint.
  box(g, [-.06, 1.3, -2.26], [3.92, 2.6, .12], wall)
  box(g, [-1.96, 1.3, -1.1], [.12, 2.6, 2.2], wall)
  box(g, [-.06, 2.66, -1.16], [3.92, .12, 2.32], plaster('#34302a', 20, 2))

  // Timber posts and boards between the bench and the doorway.
  for (const [x, w, z] of [[-.18, .09, -.03], [-.07, .11, -.06], [.06, .1, -.04]]) box(g, [x, 1.25, z], [w, 2.5, .08], wood)
  box(g, [-.03, 1.25, -.6], [.14, 2.5, 1.04], wall)

  // Partition behind the bench, running back and to the left.
  const run = place(g, new T.Group(), -.22, 0, -.12, -1.02)
  // Local +X runs along the partition towards the back; local +Z faces the lane.
  box(run, [.95, 1.2, -.07], [1.9, 2.4, .1], wall)
  for (const x of [.02, .5, 1.25]) box(run, [x, 1.2, .0], [.05, 2.4, .05], wood)
  // A chalked slate; the writing in the photograph cannot be read, so it stays as strokes.
  box(run, [.36, 1.62, .0], [.32, .46, .02], '#1f2622')
  for (let i = 0; i < 34; i++) box(run, [.24 + (i % 5) * .055 + r() * .02, 1.8 - Math.floor(i / 5) * .06 - r() * .015, .012], [.012 + r() * .026, .004, .002], '#9ea39a')
  for (const y of [1.3, 1.78]) board(run, .55, 1.6, y, .09, .2)
  for (let i = 0; i < 9; i++) {
    if (i % 3) bag(run, .62 + i * .11, 1.3, .1, .06, .1 + r() * .1, ['#b9b4a2', '#8a7a5a', '#cfccc0'][i % 3], i + 40)
    else bottle(run, .62 + i * .11, 1.3, .1, .22, '#3a2410', wares.sauce, '#b3281c')
  }
  cartons(run, wares.soap, .58, 1.78, .09, 5, 2, [.18, .11, .15], 352)
  for (let i = 0; i < 5; i++) {
    rod(run, [.2 + i * .3, 2.3, .06], [.2 + i * .3, 1.95 + r() * .2, .06], .003, '#1c1914', 4)
    bag(run, .2 + i * .3, 1.75 + r() * .2, .09, .07, .2, ['#8d2f2a', '#cfccc0', '#5a554a'][i % 3], i + 60)
  }
  rod(run, [0, 2.3, .06], [1.8, 2.3, .06], .012, '#3a2a1c')

  // Steel bench with two rice cookers and a tin box.
  const steel = aged('#7d807a'), bright = glossy({ color: '#b6b8b0' }, .45), cream = new T.MeshStandardMaterial({ color: '#c3bfa4', roughness: .4 })
  const bench = place(run, new T.Group(), .48, 0, .2)
  box(bench, [0, .72, 0], [.66, .035, .34], steel)
  for (const x of [-.31, .31]) for (const z of [-.15, .15]) rod(bench, [x, 0, z], [x, .72, z], .016, steel, 8)
  box(bench, [0, .26, 0], [.62, .02, .3], steel)
  for (const [i, x] of [-.15, .17].entries()) {
    drum(bench, x, .74, 0, .12, .18, cream, cream)
    drum(bench, x, .92, 0, .125, .025, bright, bright)
    drum(bench, x, .945, 0, .03, .03, bright, bright)
    box(bench, [x, .8, .122], [.09, .05, .008], '#8d2f22')
    rod(bench, [x + .08, .75, .1], [x + .2 + i * .1, .2, .2], .006, '#17150f', 5)
  }
  bag(bench, -.3, .73, .05, .08, .14, '#cfd0c4', 4)
  bag(bench, .0, .28, .02, .12, .24, '#b9b4a2', 7)
  drum(bench, -.19, .28, 0, .09, .16, print(wares.knorr, 2), bright)

  // Stacks of lidded aluminium dishes.
  const alloy = new T.MeshStandardMaterial({ color: '#b9bbb5', metalness: .75, roughness: .38 })
  const stack = (p: T.Object3D, x: number, y: number, z: number, count: number, radius: number) => {
    for (let i = 0; i < count; i++) {
      const dx = (r() - .5) * .012, dz = (r() - .5) * .012
      drum(p, x + dx, y + i * .052, z + dz, radius, .042, alloy, alloy)
      drum(p, x + dx, y + i * .052 + .042, z + dz, radius * 1.07, .009, bright, bright)
    }
  }
  stack(run, .98, 0, .3, 8, .11)
  stack(run, 1.2, 0, .2, 6, .095)
  stack(run, .86, .72, .16, 5, .08)
  drum(run, .86, .0, .16, .13, .72, wood as T.Material, wood as T.Material)
  stack(run, 1.55, .9, .1, 4, .09)
  box(run, [1.55, .45, .1], [.3, .9, .2], wood)
  // Wrapped containers, banded with string.
  const wrap = new T.MeshStandardMaterial({ color: '#d4d2c6', roughness: .5 })
  for (const [x, z, n] of [[1.42, .34, 3], [1.62, .3, 2]] as const) for (let i = 0; i < n; i++) {
    drum(run, x, i * .14, z, .09, .13, wrap, wrap)
    place(run, new T.Mesh(new T.TorusGeometry(.091, .003, 4, 24), new T.MeshBasicMaterial({ color: '#8d897a' })), x, i * .14 + .065, z).rotation.x = Math.PI / 2
  }
  // Blue tub under the bench.
  drum(run, .76, 0, .36, .12, .18, glossy({ color: '#1f4f9a' }, .2), glossy({ color: '#163a70' }, .2))

  // Built with +X away from the post, then mirrored so the run goes back and left.
  for (const child of run.children) child.position.x = -child.position.x

  // Tied white bags and a cooking oil tin at the post.
  const oil = new T.Group()
  place(g, oil, -.34, 0, .1, .15)
  box(oil, [0, .15, 0], [.2, .3, .2], glossy({ color: '#b9bbb0' }, .35))
  place(oil, art('oil', .13, .28), 0, .15, .102)
  bag(g, -.34, .3, .1, .1, .27, '#a9a79c', 2)
  bag(g, -.13, .0, .16, .13, .24, '#b4b2a8', 5)
  bag(g, -.15, .2, .1, .11, .26, '#9d9b90', 9)
  const low = basket(.24, .4)
  place(g, low, -1.3, 0, .0)

  // The far end of the bench run: pot shelves, hung washing and stacked dishes.
  for (const y of [.55, .92, 1.3]) {
    board(g, -1.9, -1.0, y, -2.04, .28)
    for (let i = 0; i < 6; i++) {
      const rad = .045 + r() * .03, h = .08 + r() * .12
      drum(g, -1.82 + i * .15, y, -2.04, rad, h, alloy, alloy)
      drum(g, -1.82 + i * .15, y + h, -2.04, rad * 1.05, .012, bright, bright)
    }
  }
  rod(g, [-1.9, 1.86, -1.75], [-.6, 1.86, -1.75], .006, '#2a2620', 4)
  for (let i = 0; i < 8; i++) {
    const cloth = box(g, [-1.82 + i * .16, 1.66 - r() * .08, -1.75], [.12, .3 + r() * .14, .012], ['#3b4356', '#5a4a42', '#8a8678', '#2c2c30'][i % 4])
    cloth.rotation.z = (r() - .5) * .2
  }
  stack(g, -.98, 0, -.55, 9, .1)
  stack(g, -.86, 0, -.3, 4, .085)
  stack(g, -1.16, 0, -.75, 7, .09)

  // Doorway: two worn steps up into a dark room with one tube.
  box(g, [.76, .07, -.22], [1.28, .14, .44], plaster('#4a463c', 16, 2))
  box(g, [.76, .14, -.66], [1.28, .28, .44], plaster('#3f3b33', 17, 2))
  box(g, [.12 + .02, 1.3, -1.35], [.04, 2.6, .94], wall)
  box(g, [.64, 1.3, -.98], [.4, 2.6, .08], plaster('#2a271f', 18, 2))
  box(g, [1.36, 1.25, -.06], [.13, 2.5, .12], '#1c1a15')
  for (let i = 0; i < 6; i++) rod(g, [1.13 + i * .035, .14, -.05], [1.13 + i * .035, 2.2, -.05], .006, '#24221c', 5)
  box(g, [.76, 2.55, -.05], [1.34, .14, .12], '#1c1a15')
  box(g, [1.14, 1.3, -1.86], [1.3, 2.6, .08], plaster('#7c7d72', 19, 1.6))
  box(g, [1.84, 1.3, -1.1], [.12, 2.6, 2.2], wall)
  box(g, [1.38, .42, -1.62], [.6, .56, .32], '#2a241c')
  for (let i = 0; i < 4; i++) drum(g, 1.18 + i * .13, .7, -1.62, .05, .1 + (i % 2) * .08, alloy, alloy)
  box(g, [1.35, 2.02, -1.79], [.62, .04, .05], glow('#eef2e4', 2))
  light(g, [1.3, 1.9, -1.55], '#e8f0e0', 2.0, 3)
  // Wrapped containers waiting on the step, carried in pairs.
  for (const [x, z] of [[.34, -.6], [.62, -.56]]) {
    for (let i = 0; i < 2; i++) drum(g, x, .28 + i * .15, z, .11, .14, wrap, wrap)
    for (const h of [.35, .5]) place(g, new T.Mesh(new T.TorusGeometry(.112, .004, 4, 28), new T.MeshBasicMaterial({ color: '#6d6a5e' })), x, h, z).rotation.x = Math.PI / 2
    wire(g, [[x - .1, .57, z], [x, .7, z], [x + .1, .57, z]], .004, '#8a8678')
  }
  // Pans hung on the post and a red bag above.
  const iron = aged('#3b3830')
  for (let i = 0; i < 3; i++) {
    const y = 1.05 + i * .24
    place(g, new T.Mesh(new T.SphereGeometry(.085 - i * .008, 20, 10, 0, 6.3, 0, 1.1), iron), -.36, y, -.02).rotation.x = -Math.PI / 2
    rod(g, [-.36, y + .06, .02], [-.36, y + .14, .02], .008, iron, 6)
  }
  // A bundle of pipes and flex dropping beside the door, and wet patches on the floor.
  for (let i = 0; i < 5; i++) wire(g, [[.16 + i * .025, 2.6, -.05], [.2 + i * .03, 1.6 - i * .1, -.02 - i * .01], [.15 + i * .012, .14, .0]], .006 + (i % 2) * .005, '#1a1813')
  const wet = new T.MeshStandardMaterial({ color: '#15130f', roughness: .08, metalness: .3, transparent: true, opacity: .55, depthWrite: false })
  for (let i = 0; i < 9; i++) {
    const pool = place(g, new T.Mesh(new T.CircleGeometry(.08 + r() * .16, 20), wet), -1.5 + r() * 1.3, .003 + i * .0002, -1.6 + r() * 1.8)
    pool.rotation.x = -Math.PI / 2
    pool.scale.y = .5 + r() * .5
  }
  bag(g, -.3, 1.95, .06, .09, .26, '#7d2a26', 15)

  tube(g, -.9, 2.3, -.7, .7, 1.1, '#f4ecd8')
  light(g, [.3, 2.0, .9], '#ffe6c4', 1.1, 4)
  light(g, [-.5, 1.9, -.2], '#f0ead8', 1.4, 3.5)
  return { group: g, footprint: { width: 3.9, depth: 2.3 }, solids: [[-1.9, -.1, -2.2, .25], [.1, 1.9, -2.2, -.05]] }
}

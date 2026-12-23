import type * as T from 'three'
import { box, random, rod } from '../../../../engine/objects'
import { tag } from '../../../../engine/tag'
import { spall } from '../../../../components/architecture/wall-decay'
import { plinth } from '../../../../components/architecture/wall-decay/plinth'
import { mortar } from '../../../../components/architecture/wall-decay/finishes'
import { aged } from '../../../../materials/oxidation'

// A concrete pier: cast footing, a cap block, and cover blown off the steel where the drain beside it leaks.
export function pierWear(g: T.Group, pier: T.Mesh, side: number, z: number) {
  const x = pier.position.x, seed = Math.round(Math.abs(z * 37 + side * 11))
  const r = random(seed), concrete = mortar('#8f897d'), rust = aged('#7a4a30')
  tag(box(g, [x, .075, z], [.2, .15, .23], concrete), 'lane-wall-pier')
  tag(box(g, [x, 3.2, z], [.2, .12, .22], concrete), 'lane-wall-pier')
  // The drain stands before the lane face, so the damage is on the flanks seen walking past.
  for (const way of [-1, 1]) {
    const flank = way > 0 ? '+z' : '-z', low = .5 + r() * .8, long = .34 + r() * .3, face = z + way * .09
    plinth(pier, flank, -.078, .078, -pier.position.y + .15, .14, seed + way, '#8a857a')
    spall(pier, flank, { u: (r() - .5) * .024, v: low + long / 2 - pier.position.y, w: .1, h: long, seed: seed + 2 + way, tint: '#8f877a' }, .009)
    for (const s of [-.02, .022])
      tag(rod(g, [x + s, low + .04, face + way * .004], [x + s + (r() - .5) * .008, low + long - .04, face + way * .004], .0055, rust, 8), 'lane-wall-pier')
    for (let y = low + .08; y < low + long - .05; y += .11)
      tag(rod(g, [x - .034, y, face + way * .006], [x + .034, y + (r() - .5) * .012, face + way * .006], .0032, rust, 6), 'lane-wall-pier')
  }
}

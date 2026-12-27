import * as T from 'three'
import { box, rod, random, type XYZ } from '../../../../engine/objects'
import { shopFinish } from '../../../materials/shop-finish'

/**
 * A low two leaf casement behind a rusty iron guard, with a concrete sill.
 * It faces +z, is centred on the opening and stands on a solid wall at z = 0.
 */
export function guardedCasement(o: T.Object3D, { width = .88, height = .55, seed = 3 } = {}) {
  const r = random(seed)
  const frame = shopFinish('zinc', .75, .1, '#5f7268', .8)
  const iron = shopFinish('castiron', .7, .45, '#a2775a', 1)
  const stone = shopFinish('granite', .9, 0, '#8f8b80', 1)
  const glass = new T.MeshStandardMaterial({ color: '#11181a', roughness: .08, metalness: .5 })
  const blind = shopFinish('manila', .9, 0, '#6f6650', .4)
  const w = width / 2, h = height / 2
  box(o, [0, 0, .004], [width, height, .008], glass)
  // A blind drawn part way down behind each leaf.
  for (const s of [-1, 1]) {
    const drop = height * (.28 + r() * .34)
    box(o, [s * w / 2, h - drop / 2, .0095], [w - .05, drop, .002], blind)
  }
  for (const y of [-h, h]) box(o, [0, y, .022], [width + .05, .045, .044], frame)
  for (const x of [-w, -.018, .018, w]) box(o, [x, 0, .024], [.03, height, .034], frame)
  for (const s of [-1, 1]) box(o, [s * w / 2, height * .12, .018], [w - .04, .016, .016], frame)
  box(o, [0, -h - .045, .045], [width + .1, .045, .09], stone)
  box(o, [0, h + .048, .035], [width + .12, .05, .07], stone)
  // The guard: round bars threaded through two flat rails that are leaded into the wall.
  for (const y of [-h * .62, h * .62]) {
    box(o, [0, y, .085], [width + .03, .022, .007], iron)
    for (const x of [-w - .01, w + .01]) box(o, [x, y, .048], [.012, .022, .08], iron)
  }
  for (let i = 0; i < 8; i++) {
    const x = -w + .035 + i * (width - .07) / 7
    const foot: XYZ = [x, -h - .01, .085], head: XYZ = [x + (r() - .5) * .014, h + .012, .085]
    rod(o, foot, head, .0075, iron, 8)
    rod(o, head, [head[0], head[1] + .024, head[2]], .0035, iron, 6)
  }
}

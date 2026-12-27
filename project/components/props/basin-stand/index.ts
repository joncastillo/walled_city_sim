import * as T from 'three'
import { box, rod } from '../../../../engine/objects'
import { shopFinish } from '../../../materials/shop-finish'
import { aged } from '../../../materials/oxidation'

// A wide red plastic basin set on a tall four-legged wooden stand, as outside food shops. Metres, standing on y 0.
export function basinStand(radius = .27, height = .74) {
  const g = new T.Group(), plastic = shopFinish('mouldplastic', .4, 0, '#b4241c', .25), timber = aged('#5a4129')
  const profile = [[0, .008], [radius * .7, .008], [radius * .74, 0], [radius * .8, .012], [radius * .97, .12], [radius * 1.07, .128],
    [radius * 1.06, .14], [radius * .95, .132], [radius * .76, .022], [0, .02]]
  const shell = new T.Mesh(new T.LatheGeometry(profile.map(([x, y]) => new T.Vector2(x, y)), 40), plastic)
  shell.position.y = height
  g.add(shell)
  const water = new T.Mesh(new T.CircleGeometry(radius * .86, 32).rotateX(-Math.PI / 2),
    new T.MeshStandardMaterial({ color: '#9aa29a', roughness: .05, transparent: true, opacity: .35, depthWrite: false }))
  water.position.y = height + .075
  g.add(water)
  const half = radius * .6
  for (const x of [-1, 1]) for (const z of [-1, 1]) rod(g, [x * half * 1.2, 0, z * half * 1.2], [x * half, height, z * half], .019, timber, 8)
  for (const [y, at] of [[height - .025, half + .006], [.26, half * 1.14]]) for (const s of [-1, 1]) {
    box(g, [0, y, s * at], [at * 2, .04, .022], timber)
    box(g, [s * at, y - .042, 0], [.022, .04, at * 2], timber)
  }
  return g
}

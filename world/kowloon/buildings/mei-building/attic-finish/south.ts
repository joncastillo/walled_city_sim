// The south wall: a plank on iron brackets with her school books, a biscuit tin and a cloth doll, a school
// certificate and a family photograph over the bed's foot.
import * as T from 'three'
import { add, bar, block, finish, onWall, papers, photo, sheet } from '../flat-kit'
import { walls } from './plan'

export function south(g: T.Object3D) {
  const w = onWall(g, walls.south), plank = finish('#7a5a38', .75, 0, 'wood'), iron = finish('#37312b', .5, .6)
  // u runs from the east corner: the drawers stand round 1.13, so the shelf is toward the west corner.
  const u = 1.76, y = 1.36
  block(w, [u, y, .085], [.62, .022, .17], plank)
  for (const s of [-.24, .24]) {
    block(w, [u + s, y - .08, .006], [.018, .15, .01], iron)
    bar(w, [u + s, y - .15, .012], [u + s, y - .014, .14], .006, iron)
  }
  let at = u - .28
  for (const [thick, tall, colour] of [[.026, .2, '#3f6c8c'], [.018, .19, '#a5402f'], [.032, .21, '#587a5e'], [.022, .17, '#c9a866'], [.028, .2, '#6b4a6e']] as const) {
    block(w, [at + thick / 2, y + .011 + tall / 2, .075], [thick - .002, tall, .13], finish(colour, .8))
    block(w, [at + thick / 2, y + .011 + tall * .7, .141], [thick * .7, .03, .001], finish('#e2dcc6', .9))
    at += thick + .002
  }
  const tin = finish('#274a6e', .35, .4, 'china')
  add(w, new T.CylinderGeometry(.065, .065, .11, 28), tin, [u + .03, y + .066, .085])
  add(w, new T.CylinderGeometry(.068, .068, .018, 28), finish('#b4a878', .3, .8), [u + .03, y + .128, .085])
  // The doll: a stuffed body, round head, black yarn hair and button eyes, propped at the end.
  const dress = finish('#b23a34', .95, 0, 'cloth'), skin = finish('#e0bc98', .9), hair = finish('#1c1612', .9)
  const x = u + .21
  add(w, new T.ConeGeometry(.055, .12, 18), dress, [x, y + .07, .09])
  add(w, new T.SphereGeometry(.038, 18, 14), skin, [x, y + .15, .09])
  add(w, new T.SphereGeometry(.041, 18, 14, 0, Math.PI * 2, 0, Math.PI * .5).rotateX(-.45), hair, [x, y + .152, .088])
  for (const s of [-1, 1]) {
    add(w, new T.SphereGeometry(.0045, 8, 6), hair, [x + s * .013, y + .152, .127])
    bar(w, [x + s * .025, y + .105, .095], [x + s * .075, y + .05, .11], .011, dress)
    bar(w, [x + s * .02, y + .022, .1], [x + s * .04, y + .02, .165], .012, skin)
    add(w, new T.SphereGeometry(.015, 10, 8), hair, [x + s * .04, y + .15, .085])
  }
  sheet(w, .36, 1.34, .34, .25, -.02, papers.award, 0)
  photo(w, .4, 1.04, .22, .17, 3, -.02)
}

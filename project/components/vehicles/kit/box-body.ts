import * as T from 'three'
import { chrome, finish, lettering, paint, trim, type Vehicle } from '.'

// The ribbed cargo box both box lorries carry, from x = rear to x = front, with a rear roll door. sign paints the
// hirer's name on both flanks, and key tells one firm's picture from another.
export function boxBody(v: Vehicle, rear: number, front: number, skin: string, key: string,
  sign: (c: CanvasRenderingContext2D, w: number, h: number) => void) {
  const long = front - rear, mid = (front + rear) / 2
  const panel = paint(skin), rail = finish('#8d908a', .45, .6)
  v.box(panel, mid, 1.84, 0, long, 1.98, 2.02, .035)
  for (const s of [-1, 1]) {
    for (let x = rear + .2; x < front - .1; x += .34) v.box(panel, x, 1.84, s * 1.016, .045, 1.86, .018, .008)
    for (const y of [.87, 2.82]) v.box(rail, mid, y, s * 1.022, long + .03, .08, .036, .012)
    for (const x of [rear + .03, front - .03]) v.box(rail, x, 1.84, s * 1.0, .09, 2.02, .08, .02)
    // Side under-run rails between the axles.
    for (const y of [.52, .7]) v.box(rail, .1, y, s * .9, 1.9, .06, .03, .01)
    for (const x of [-.8, 1]) v.box(trim(), x, .66, s * .86, .04, .36, .04)
    for (let k = 0; k < 5; k++) v.box(finish(k % 2 ? '#c9331d' : '#d8d4c4', .3), rear + .25 + k * .1, .93, s * 1.042, .1, .05, .006)
    lettering(v, key + s, mid, 1.9, s * 1.034, 2.9, .9, s > 0 ? 0 : Math.PI, sign)
  }
  // Rear frame, roll door slats, lock bar and step.
  v.box(rail, rear - .012, 2.79, 0, .05, .12, 1.98, .01)
  for (const s of [-1, 1]) v.box(rail, rear - .012, 1.82, s * .95, .05, 1.96, .09, .01)
  // The roll door: broad curtain slats close together, running in a channel at each side, with a pull strap.
  const curtain = paint('#a9a99c')
  v.box(trim(), rear + .002, 1.82, 0, .012, 1.92, 1.82)
  for (let y = .9; y < 2.72; y += .13) v.box(curtain, rear - .01, y + .062, 0, .018, .122, 1.8, .007)
  for (const s of [-1, 1]) v.box(trim(), rear - .016, 1.82, s * .885, .03, 1.92, .035, .006)
  v.box(finish('#6b5a3c', .95), rear - .03, .92, -.35, .012, .2, .045, .004)
  v.box(trim(), rear - .03, 1.06, 0, .03, .05, .5, .01)
  v.box(chrome(), rear - .045, 1.06, .2, .03, .09, .06, .012)
  v.box(rail, rear - .07, .78, 0, .16, .05, 1.5, .012)
  // Roof seam and cab to body gap seals.
  for (let x = rear + .5; x < front - .2; x += .9) v.box(rail, x, 2.835, 0, .04, .016, 1.92)
  // Rivet heads down the corner posts and along the rails.
  const rivet = finish('#6f716c', .5, .6)
  for (const s of [-1, 1]) {
    for (let x = rear + .2; x < front - .1; x += .17) for (const y of [.87, 2.82]) v.add(new T.SphereGeometry(.011, 6, 4), rivet, x, y, s * 1.041)
    for (let y = 1.0; y < 2.75; y += .16) for (const x of [rear + .03, front - .03]) v.add(new T.SphereGeometry(.011, 6, 4), rivet, x, y, s * 1.043)
  }
}

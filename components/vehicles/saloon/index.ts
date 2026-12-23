import { archLip, chrome, finish, lamp, mirror, paint, plate, rubber, screen, shell, sidePane, trim, vehicle, wheel, type Taper, type UV } from '../kit'

// 1980s private cars, 1.65 wide: a three-box saloon 4.3 long or a two-box hatchback 3.8 long. No maker's model
// is copied.
export function saloon(color = '#8b9296', hatch = false, number = 'DK 4418') {
  const v = vehicle(), skin = paint(color), half = .825, length = hatch ? 3.8 : 4.3
  const rear = -length / 2, nose = length / 2, axles = hatch ? [-1.18, 1.2] : [-1.36, 1.3]
  const taper: Taper = { from: .92, to: 1.42, factor: .84 }
  // Lower body to the waist, then the cabin, both leaning in above it.
  shell(v, skin, [[rear + .06, .36], [nose - .1, .36], [nose, .5], [nose, .72], [nose - .12, .8], [nose - 1.05, .93], [hatch ? rear + .2 : rear + .95, .95],
    [hatch ? rear + .04 : rear + .06, .9], [rear, .7], [rear, .48]], 1.65, { floor: .36, arches: axles, radius: .365, wheel: .3, bevel: .09 })
  const tail: UV[] = hatch ? [[rear + .34, 1.38], [rear + .08, .93]] : [[rear + 1.34, 1.38], [rear + .86, .93]]
  shell(v, skin, [[tail[1][0], .9], [nose - 1.05, .9], [nose - 1.62, 1.37], [nose - 1.85, 1.43], [hatch ? rear + .55 : rear + 1.6, 1.43], tail[0]],
    1.6, { taper, bevel: .06 })
  v.box(finish('#111110', .95), 0, .36, 0, length - .5, .14, 1.0)
  for (const x of axles) v.rod(trim(), [x, .3, -.7], [x, .3, .7], .04)
  const b = nose - 2.3
  for (const s of [-1, 1]) {
    const waist = half - .025
    sidePane(v, [[b + .05, 1.0], [nose - 1.22, 1.0], [nose - 1.7, 1.34], [b + .05, 1.35]], s, waist, taper, .014)
    sidePane(v, [[hatch ? rear + .42 : rear + 1.22, 1.0], [b - .05, 1.0], [b - .05, 1.35], [hatch ? rear + .56 : rear + 1.55, 1.34]], s, waist, taper, .014)
    for (const x of [nose - 1.14, b, hatch ? rear + .8 : rear + 1.12]) v.box(trim(), x, .66, s * (half + .001), .01, .5, .004)
    for (const x of [b + .14, (hatch ? rear + .8 : rear + 1.12) + .14]) v.box(chrome(), x, .84, s * (half + .012), .13, .03, .022, .01)
    v.box(rubber(), 0, .66, s * (half + .008), Math.abs(axles[1] - axles[0]) - .82, .06, .022, .01)
    v.box(chrome(), -.05, .945, s * (half - .006), length - 1.1, .014, .012)
    for (const x of axles) { wheel(v, x, s * .72, s, .3, .18); archLip(v, skin, x, s * .815, .372, .3) }
    lamp(v, '#e4e2d0', nose + .004, .65, s * .56, .075, true)
    v.box(finish('#c2761d', .25), nose - .005, .65, s * .72, .035, .09, .12, .012)
    v.box(finish('#8f1d15', .22), rear - .004, .76, s * .62, .03, .14, .28, .012)
    mirror(v, nose - 1.2, 1.02, s * .79, s, .11)
  }
  screen(v, nose - 1.04, .965, 1.42, nose - 1.62, 1.4, 1.24, .018)
  screen(v, tail[1][0] - .004, .97, 1.36, tail[0][0] - .006, 1.37, 1.22, .018)
  for (const z of [-.45, .1]) v.rod(trim(), [nose - 1.03, .99, z], [nose - 1.25, 1.14, z + .38], .007, 5)
  v.box(trim(), nose + .004, .65, 0, .02, .16, .76, .008)
  for (let i = 0; i < 3; i++) v.box(chrome(), nose + .018, .605 + i * .048, 0, .01, .012, .72)
  for (const [x, s] of [[nose + .02, 1], [rear - .02, -1]]) {
    v.box(trim(), x, .45, 0, .12, .13, 1.67, .05)
    v.box(chrome(), x + s * .061, .47, 0, .006, .02, 1.6)
  }
  plate(v, nose + .082, .45, 0, true, number)
  plate(v, rear - .02, .67, 0, false, number)
  v.rod(chrome(), [rear + .3, .94, .66], [rear + .12, 1.55, .66], .004, 5)
  v.rod(trim(), [rear - .14, .28, -.45], [rear + .2, .28, -.45], .028, 10)
  return v.done(length + .1, 1.7)
}

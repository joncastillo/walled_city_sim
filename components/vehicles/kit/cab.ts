import { archLip, chrome, finish, lamp, mirror, paint, plate, rubber, screen, shell, sidePane, trim, wheel, type Taper, type Vehicle } from '.'

// The forward-control cab both lorries share: front axle at x = axle, cab 1.75 long ending at x = nose.
export function lorryCab(v: Vehicle, color: string, nose: number, number: string) {
  const skin = paint(color), back = nose - 1.62, axle = nose - .78, half = .94
  const taper: Taper = { from: 1.3, to: 2.36, factor: .9 }
  shell(v, skin, [[back, .5], [nose - .05, .5], [nose, .66], [nose, 1.34], [nose - .2, 2.16], [nose - .4, 2.34], [back + .08, 2.36], [back, 2.24]],
    1.88, { floor: .5, arches: [axle], radius: .48, wheel: .39, taper, bevel: .1 })
  for (const s of [-1, 1]) {
    sidePane(v, [[back + .42, 1.44], [nose - .09, 1.44], [nose - .25, 2.1], [back + .42, 2.1]], s, half, taper, .022)
    for (const x of [back + .3, nose - .06]) v.box(trim(), x, 1.0, s * (half + .001), .016, .9, .006)
    v.box(chrome(), back + .48, 1.3, s * (half + .014), .15, .04, .024, .012)
    v.box(rubber(), back + .85, .74, s * (half + .006), .9, .08, .02, .008)
    mirror(v, nose - .12, 1.55, s * (half - .02), s, .34)
    wheel(v, axle, s * .82, s, .39, .22)
    archLip(v, trim(), axle, s * .93, .485, .39)
    v.box(trim(), axle - .34, .42, s * .86, .2, .05, .2)
    lamp(v, '#e4e2d0', nose + .06, .72, s * .68, .085, true)
    v.box(finish('#c2761d', .25), nose + .005, .96, s * .74, .03, .09, .2, .012)
  }
  // The glass lies just proud of the sloping cab front; any further back and the paint shows through its foot.
  screen(v, nose + .006, 1.42, 1.64, nose - .174, 2.14, 1.52, .03)
  v.rod(rubber(), [nose + .014, 1.43, 0], [nose - .168, 2.14, 0], .02)
  for (const z of [-.55, .2]) v.rod(trim(), [nose + .02, 1.45, z], [nose - .074, 1.82, z + .45], .01, 5)
  v.box(trim(), nose + .006, 1.12, 0, .02, .24, 1.1, .008)
  for (let i = 0; i < 4; i++) v.box(chrome(), nose + .02, 1.035 + i * .055, 0, .012, .016, 1.04)
  v.box(trim(), nose + .03, .54, 0, .16, .2, 1.9, .06)
  plate(v, nose + .115, .54, 0, true, number)
  // Sun visor and three clearance lamps over the screen.
  v.box(trim(), nose - .24, 2.22, 0, .2, .035, 1.62, .012, -.25)
  for (const z of [-.6, 0, .6]) v.box(finish('#c2761d', .25), nose - .46, 2.375, z, .06, .04, .12, .015)
  return { back, axle }
}

// Ladder chassis, fuel tank, battery box and twin rear tyres under a lorry's load bed.
export function lorryFrame(v: Vehicle, rear: number, front: number, axle: number, number: string) {
  const black = finish('#1a1a18', .7, .4)
  for (const s of [-1, 1]) {
    v.box(black, (rear + front) / 2, .66, s * .42, front - rear, .16, .09, .01)
    wheel(v, axle, s * .86, s, .39, .22)
    wheel(v, axle, s * .62, s, .39, .2)
    v.box(rubber(), axle - .56, .38, s * .76, .03, .42, .46)
    v.box(finish('#8f1d15', .22), rear - .02, .62, s * .8, .06, .11, .22, .012)
  }
  v.rod(black, [axle, .39, -.8], [axle, .39, .8], .07)
  v.rod(black, [front - .85, .56, .68], [front - .25, .56, .68], .18, 18)
  for (const x of [front - .75, front - .35]) v.rod(chrome(), [x - .02, .56, .68], [x + .02, .56, .68], .186, 18)
  v.box(black, front - .6, .55, -.68, .46, .3, .36, .03)
  v.box(black, rear + .04, .44, 0, .09, .09, 1.7, .015)
  for (const s of [-1, 1]) v.box(black, rear + .08, .55, s * .5, .05, .26, .07)
  plate(v, rear - .02, .5, 0, false, number)
}

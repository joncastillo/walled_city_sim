import * as T from 'three'
import { archLip, chrome, clearGlass, finish, lamp, mirror, paint, pillar, plate, rubber, screen, shell, sidePane, tread, trim, wheel, type Taper, type Vehicle } from '.'

// Wheels of a working lorry: painted steel gone dull, not chrome.
const hub = () => finish('#a7a89f', .55, .4)

// The forward-control cab both lorries share: front axle at x = axle, cab 1.75 long ending at x = nose.
export function lorryCab(v: Vehicle, color: string, nose: number, number: string) {
  const skin = paint(color), back = nose - 1.62, axle = nose - .78, half = .94
  const taper: Taper = { from: 1.48, to: 2.36, factor: .92 }
  // A tub up to the sills and a roof over the glass, joined by pillars, so the seats and wheel can be seen.
  shell(v, skin, [[back, .5], [nose - .05, .5], [nose, .66], [nose, 1.36], [nose - .04, 1.47], [back, 1.47]],
    1.88, { floor: .5, arches: [axle], radius: .48, wheel: .39, taper, bevel: .07 })
  shell(v, skin, [[back, 2.11], [nose - .18, 2.11], [nose - .2, 2.16], [nose - .4, 2.34], [back + .08, 2.36], [back, 2.24]], 1.88, { taper, bevel: .08 })
  v.box(skin, back + .04, 1.79, 0, .06, .7, 1.72, .01)
  cabInterior(v, back, nose)
  for (const s of [-1, 1]) {
    pillar(v, skin, [back + .21, 1.42], [back + .21, 2.16], .42, s, half, taper)
    pillar(v, skin, [nose - .07, 1.42], [nose - .22, 2.16], .08, s, half, taper)
    v.box(trim(), (back + nose) / 2, 1.425, s * (half * .985), 1.56, .026, .03, .008)
    sidePane(v, [[back + .42, 1.44], [nose - .09, 1.44], [nose - .25, 2.1], [back + .42, 2.1]], s, half, taper, .022, clearGlass())
    // The quarter light's bar and the roof drip rail.
    v.box(trim(), nose - .44, 1.76, s * (half * .955 + .006), .022, .64, .012)
    v.box(chrome(), back + .72, 2.18, s * (half * .91 + .006), 1.32, .018, .022, .006)
    for (const x of [back + .3, nose - .06]) v.box(trim(), x, 1.0, s * (half + .001), .016, .9, .006)
    v.box(chrome(), back + .48, 1.3, s * (half + .014), .15, .04, .024, .012)
    v.box(rubber(), back + .85, .74, s * (half + .006), .9, .08, .02, .008)
    mirror(v, nose - .12, 1.55, s * (half - .02), s, .34)
    wheel(v, axle, s * .82, s, .39, .22, hub())
    tread(v, axle, s * .82, s, .39, .22)
    archLip(v, trim(), axle, s * .93, .485, .39)
    v.box(trim(), axle - .34, .42, s * .86, .2, .05, .2)
    lamp(v, '#b9bcae', nose + .06, .72, s * .68, .085, true)
    for (const r of [.058, .03]) v.add(new T.TorusGeometry(r, .004, 4, 24), chrome(), nose + .089, .72, s * .68, 0, Math.PI / 2)
    v.add(new T.SphereGeometry(.017, 12, 8), finish('#f1ead0', .1, .3), nose + .088, .72, s * .68)
    v.box(finish('#c2761d', .25), nose + .005, .96, s * .74, .03, .09, .2, .012)
  }
  // The glass lies just proud of the sloping cab front; any further back and the paint shows through its foot.
  screen(v, nose + .006, 1.42, 1.64, nose - .174, 2.14, 1.52, .03, clearGlass())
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

// Behind the glass: a dark deck at sill height, the bench seat with a towel over it, the wheel on the right, the
// dashboard with a flask and a folded newspaper.
function cabInterior(v: Vehicle, back: number, nose: number) {
  const deck = finish('#1b1a18', .95), vinyl = finish('#3a332c', .55)
  v.box(deck, (back + nose) / 2 - .02, 1.455, 0, nose - back - .1, .02, 1.7)
  v.box(vinyl, back + .2, 1.66, 0, .14, .4, 1.66, .06)
  for (const z of [-.5, .5]) v.box(vinyl, back + .2, 1.93, z, .12, .14, .36, .05)
  v.box(finish('#d9d3c0', .95), back + .225, 1.83, .5, .15, .15, .24, .02)
  v.box(deck, nose - .22, 1.5, 0, .24, .1, 1.66, .04)
  v.add(new T.TorusGeometry(.21, .019, 8, 28), trim(), nose - .42, 1.6, .46, 0, Math.PI / 2, 0)
  v.rod(trim(), [nose - .42, 1.6, .26], [nose - .42, 1.6, .66], .013)
  v.rod(trim(), [nose - .42, 1.6, .46], [nose - .22, 1.48, .46], .027)
  v.rod(finish('#8f3a2a', .35, .3), [nose - .22, 1.54, -.5], [nose - .22, 1.74, -.5], .045, 14)
  v.rod(chrome(), [nose - .22, 1.74, -.5], [nose - .22, 1.78, -.5], .03, 12)
  v.box(finish('#c4beab', .95), nose - .2, 1.56, -.18, .17, .018, .26, .004, -.05)
}

// Ladder chassis, fuel tank, battery box and twin rear tyres under a lorry's load bed.
export function lorryFrame(v: Vehicle, rear: number, front: number, axle: number, number: string) {
  const black = finish('#1a1a18', .7, .4)
  for (const s of [-1, 1]) {
    v.box(black, (rear + front) / 2, .66, s * .42, front - rear, .16, .09, .01)
    wheel(v, axle, s * .86, s, .39, .22, hub())
    wheel(v, axle, s * .62, s, .39, .2, hub())
    tread(v, axle, s * .86, s, .39, .22)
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

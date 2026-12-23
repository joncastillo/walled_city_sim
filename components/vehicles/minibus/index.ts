import { archLip, chrome, finish, lamp, lettering, mirror, paint, plate, rubber, screen, shell, sidePane, trim, vehicle, wheel, type Taper } from '../kit'

// A 1980s public light bus, 6.2 long, 2.05 wide, 2.65 high: cream body, red or green roof and waist band,
// a lit destination box over the screen. Route boards are invented.
export function minibus(green = false, number = 'CF 8261') {
  const v = vehicle(), cream = paint('#d8d0ae'), band = paint(green ? '#2d6247' : '#a62a1c'), half = 1.02, axles = [-1.75, 2.05]
  const taper: Taper = { from: 1.35, to: 2.6, factor: .91 }
  shell(v, cream, [[-3.02, .5], [3.0, .5], [3.1, .68], [3.1, 1.32], [2.98, 1.52], [2.74, 2.36], [2.55, 2.5], [-2.86, 2.5], [-3.04, 2.34], [-3.1, .7]],
    2.04, { floor: .5, arches: axles, radius: .46, wheel: .37, taper, bevel: .11 })
  shell(v, band, [[-2.92, 2.46], [2.56, 2.46], [2.45, 2.6], [2.0, 2.68], [-2.5, 2.68], [-2.85, 2.6]], 1.82, { bevel: .09 })
  v.box(finish('#141412', .95), 0, .5, 0, 5.4, .18, 1.3)
  for (const x of axles) v.rod(trim(), [x, .37, -.86], [x, .37, .86], .055)
  for (const s of [-1, 1]) {
    v.box(band, -.02, 1.3, s * (half + .004), 6.1, .2, .012)
    // Five side windows with sliding top lights, the driver's quarter and on the near side the folding door.
    for (let k = 0; k < 5; k++) {
      const x = -2.74 + k * .9
      if (s < 0 && k === 4) continue
      sidePane(v, [[x, 1.5], [x + .8, 1.5], [x + .8, 2.24], [x, 2.24]], s, half, taper, .024)
      v.box(chrome(), x + .4, 2.0, s * (half * .945 + .012), .8, .022, .01)
      v.box(trim(), x + .55, 2.12, s * (half * .935 + .014), .018, .22, .008)
    }
    sidePane(v, [[1.92, 1.5], [2.88, 1.5], [2.66, 2.24], [1.92, 2.24]], s, half, taper, .024)
    for (const x of axles) { wheel(v, x, s * .9, s, .37, .21); archLip(v, trim(), x, s * 1.015, .465, .37) }
    v.box(rubber(), 0, .86, s * (half + .012), 2.7, .09, .03, .012)
    v.box(rubber(), axles[0] - .52, .36, s * .9, .03, .34, .26)
    lamp(v, '#e4e2d0', 3.12, .86, s * .74, .09, true)
    v.box(finish('#c2761d', .25), 3.11, 1.06, s * .78, .03, .08, .18, .012)
    v.box(finish('#8f1d15', .22), -3.11, 1.02, s * .84, .03, .34, .13, .014)
    mirror(v, 2.96, 1.66, s * .95, s, .32)
  }
  // The passenger door: two folding leaves with tall glass and a step.
  for (const x of [1.0, 1.42]) {
    v.box(trim(), x + .2, 1.34, -half - .002, .4, 1.86, .014)
    sidePane(v, [[x + .05, 1.2], [x + .35, 1.2], [x + .35, 2.16], [x + .05, 2.16]], -1, half + .006, taper, .018)
  }
  v.rod(chrome(), [1.38, 1.0, -half - .05], [1.38, 1.5, -half - .05], .016)
  v.box(trim(), 1.4, .46, -.98, .8, .07, .2, .02)
  screen(v, 3.06, 1.58, 1.82, 2.82, 2.24, 1.68, .034)
  v.rod(rubber(), [3.07, 1.58, 0], [2.83, 2.25, 0], .024)
  for (const z of [-.6, .25]) v.rod(trim(), [3.09, 1.6, z], [2.98, 1.92, z + .48], .01, 5)
  screen(v, -3.105, 1.5, 1.66, -3.07, 2.24, 1.56, .03)
  // Grille, bumpers, plates, vents, exhaust and the roof sign.
  v.box(trim(), 3.1, .94, 0, .03, .24, 1.04, .01)
  for (let i = 0; i < 5; i++) v.box(chrome(), 3.12, .86 + i * .042, 0, .012, .014, .98)
  v.box(chrome(), 3.12, .57, 0, .16, .17, 2.02, .06)
  v.box(chrome(), -3.12, .57, 0, .13, .16, 2.0, .05)
  plate(v, 3.205, .57, 0, true, number)
  plate(v, -3.19, .76, 0, false, number)
  for (const x of [-1.6, .5]) v.box(cream, x, 2.7, 0, .7, .08, .8, .03)
  v.box(finish('#e9e4cf', .35), 2.34, 2.73, 0, .2, .2, 1.1, .04)
  for (const s of [-1, 1]) lettering(v, 'plb' + green + s, s * .103 + 2.34, 2.73, 0, 1.02, .16, s > 0 ? Math.PI / 2 : -Math.PI / 2, (c, w, h) => {
    c.fillStyle = '#141310'; c.textAlign = 'center'; c.textBaseline = 'middle'
    c.font = 'bold ' + h * .76 + 'px "Noto Sans CJK TC",sans-serif'
    c.fillText(green ? '\u9ec3\u5927\u4ed9 \u2194 \u6771\u982d' : '\u65fa\u89d2 \u2194 \u4e5d\u9f8d\u57ce', w / 2, h / 2, w * .96)
  })
  for (const s of [-1, 1]) lettering(v, 'plbs' + green + s, -.2, 1.09, s * (half + .012), 2.4, .2, s > 0 ? 0 : Math.PI, (c, w, h) => {
    c.fillStyle = '#8d2118'; c.textAlign = 'center'; c.textBaseline = 'middle'
    c.font = 'bold ' + h * .7 + 'px "Noto Sans CJK TC",sans-serif'
    c.fillText('\u516c\u5171\u5c0f\u578b\u5df4\u58eb  PUBLIC LIGHT BUS  16', w / 2, h / 2, w * .96)
  })
  v.rod(trim(), [-3.2, .42, .62], [-2.8, .42, .62], .04, 10)
  return v.done(6.4, 2.15)
}

import * as T from 'three'
import { roadFilm } from '../road-film'
import { archLip, chrome, clearGlass, drips, finish, lamp, lettering, mirror, paint, pillar, plate, rubber, screen, shell, sidePane, tread, trim, vehicle, wheel, type Taper, type Vehicle } from '../kit'

// A 1980s public light bus, 6.2 long, 2.05 wide, 2.65 high: cream body, red or green roof and waist band,
// a lit destination box over the screen. Route boards are invented.
export function minibus(green = false, number = 'CF 8261') {
  const v = vehicle(), cream = paint('#d8d0ae'), band = paint(green ? '#2d6247' : '#a62a1c'), half = 1.02, axles = [-1.75, 2.05]
  const taper: Taper = { from: 1.55, to: 2.6, factor: .92 }
  // The body is a tub up to the sills and a roof above the window heads, joined by pillars, so the saloon is hollow.
  shell(v, cream, [[-3.02, .5], [3.0, .5], [3.1, .68], [3.1, 1.32], [2.97, 1.54], [-3.08, 1.54], [-3.1, .7]],
    2.04, { floor: .5, arches: axles, radius: .46, wheel: .37, taper, bevel: .08 })
  shell(v, cream, [[-3.06, 2.21], [2.79, 2.21], [2.74, 2.36], [2.55, 2.5], [-2.86, 2.5], [-3.04, 2.34]], 2.04, { taper, bevel: .08 })
  shell(v, band, [[-2.92, 2.46], [2.56, 2.46], [2.45, 2.6], [2.0, 2.68], [-2.5, 2.68], [-2.85, 2.6]], 1.82, { bevel: .09 })
  v.box(finish('#141412', .95), 0, .5, 0, 5.4, .18, 1.3)
  for (const x of axles) v.rod(trim(), [x, .37, -.86], [x, .37, .86], .055)
  for (const s of [-1, 1]) {
    v.box(band, -.02, 1.3, s * (half + .004), 6.1, .2, .012)
    // Window pillars, the sill rail and the drip rail over the glass.
    for (const x of s > 0 ? [-1.89, -.99, -.09, .81, 1.79] : [-1.89, -.99, -.09]) pillar(v, cream, [x, 1.48], [x, 2.27], .1, s, half, taper)
    if (s < 0) for (const x of [.88, 1.87]) pillar(v, cream, [x, 1.48], [x, 2.27], x < 1 ? .24 : .1, s, half, taper)
    pillar(v, cream, [-2.9, 1.48], [-2.9, 2.27], .34, s, half, taper)
    pillar(v, cream, [2.93, 1.48], [2.74, 2.27], .09, s, half, taper)
    v.box(trim(), -.06, 1.492, s * (half * .987), 5.9, .026, .03, .008)
    v.box(chrome(), -.16, 2.3, s * (half * .935 + .008), 5.7, .02, .025, .006)
    // Five side windows with sliding top lights, the driver's quarter and on the near side the folding door.
    for (let k = 0; k < 5; k++) {
      const x = -2.74 + k * .9
      if (s < 0 && k === 4) continue
      sidePane(v, [[x, 1.5], [x + .8, 1.5], [x + .8, 2.24], [x, 2.24]], s, half, taper, .024, clearGlass())
      v.box(chrome(), x + .4, 2.0, s * (half * .945 + .012), .8, .022, .01)
      v.box(chrome(), x + .42, 1.75, s * (half * .972 + .012), .016, .48, .012)
      v.box(trim(), x + .55, 2.12, s * (half * .935 + .014), .018, .22, .008)
    }
    sidePane(v, [[1.92, 1.5], [2.88, 1.5], [2.66, 2.24], [1.92, 2.24]], s, half, taper, .024, clearGlass())
    for (const x of axles) { wheel(v, x, s * .9, s, .37, .21, finish('#b4b5ac', .5, .35)); archLip(v, trim(), x, s * 1.015, .465, .37) }
    v.box(rubber(), 0, .86, s * (half + .012), 2.7, .09, .03, .012)
    v.box(rubber(), axles[0] - .52, .36, s * .9, .03, .34, .26)
    lamp(v, '#e4e2d0', 3.12, .86, s * .74, .09, true)
    // The reflector's bulb and the moulded rings of the lens.
    for (const [r, m] of [[.062, chrome()], [.034, chrome()]] as const) v.add(new T.TorusGeometry(r, .004, 4, 24), m, 3.149, .86, s * .74, 0, Math.PI / 2)
    v.add(new T.SphereGeometry(.018, 12, 8), finish('#f1ead0', .1, .3), 3.148, .86, s * .74)
    v.box(finish('#c2761d', .25), 3.11, 1.06, s * .78, .03, .08, .18, .012)
    v.box(finish('#8f1d15', .22), -3.11, 1.02, s * .84, .03, .34, .13, .014)
    mirror(v, 2.96, 1.66, s * .95, s, .32)
  }
  // The passenger door: two folding leaves, painted below and glazed above, in a dark surround.
  v.box(trim(), 1.4, .41, -half - .002, .9, .07, .03)
  for (const x of [1.0, 1.41]) {
    v.box(cream, x + .2, .9, -half - .004, .37, .9, .016, .006)
    for (const e of [.012, .388]) v.box(rubber(), x + e, 1.36, -half - .012, .024, 1.86, .02)
    for (const y of [.45, 1.36, 2.27]) v.box(rubber(), x + .2, y, -half * (y > 2 ? .935 : 1) - .012, .4, .034, .02)
    sidePane(v, [[x + .03, 1.38], [x + .37, 1.38], [x + .37, 2.25], [x + .03, 2.25]], -1, half + .006, taper, .012, clearGlass())
    v.box(chrome(), x + .2, .7, -half - .016, .3, .02, .01)
  }
  v.rod(chrome(), [1.38, 1.0, -half - .05], [1.38, 1.5, -half - .05], .016)
  v.box(trim(), 1.4, .46, -.98, .8, .07, .2, .02)
  screen(v, 3.01, 1.52, 1.82, 2.79, 2.24, 1.68, .034, clearGlass())
  interior(v)
  v.rod(rubber(), [3.01, 1.52, 0], [2.79, 2.24, 0], .024)
  v.box(cream, 3.0, 1.51, 0, .16, .06, 1.9, .02)
  for (const z of [-.6, .25]) v.rod(trim(), [3.04, 1.55, z], [2.92, 1.9, z + .48], .01, 5)
  screen(v, -3.085, 1.52, 1.66, -3.06, 2.22, 1.56, .03, clearGlass())
  for (const s of [-1, 1]) pillar(v, cream, [-3.04, 1.48], [-3.02, 2.27], .07, s, .99, taper, .18)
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
  for (const x of axles) for (const s of [-1, 1]) tread(v, x, s * .9, s, .37, .21)
  // Drips from the sump and gearbox on the asphalt where it stands.
  drips(v, 2.0, .05, .62)
  drips(v, 1.15, -.12, .3)
  const model = v.done(6.4, 2.15)
  roadFilm(model, { length: 5.9, side: half + .006, low: .5, high: 1.1, wheels: axles, wheel: .47 }, 17)
  return model
}

// What shows through the glass: a dark deck at sill height, vinyl seat backs with their grab rails, the driver's
// wheel and dashboard, and the cards a red minibus carried in its screen. The route and fare are invented.
function interior(v: Vehicle) {
  const deck = finish('#1d1a17', .95), vinyl = finish('#2e4a3c', .55), worn = finish('#3f5c4c', .5), cover = finish('#cfc8b2', .9)
  v.box(deck, -.12, 1.53, 0, 5.8, .02, 1.82)
  v.box(finish('#8d8874', .9), -.15, 2.2, 0, 5.6, .02, 1.7)
  // Pairs on the off side, singles by the door side and a bench across the back.
  const seat = (x: number, z: number, wide: number) => {
    v.box(vinyl, x, 1.72, z, .11, .42, wide, .05)
    v.box(worn, x, 1.93, z, .13, .08, wide - .04, .04)
    v.box(cover, x + .005, 1.9, z, .135, .12, wide * .5, .02)
    v.rod(chrome(), [x - .07, 1.97, z - wide * .36], [x - .07, 1.97, z + wide * .36], .013)
  }
  for (let k = 0; k < 5; k++) {
    seat(-2.25 + k * .72, .48, .8)
    if (k < 4) seat(-2.25 + k * .72, -.62, .44)
  }
  seat(-2.82, 0, 1.7)
  for (const z of [-.25, .02]) v.rod(chrome(), [-2.6, 2.16, z], [1.2, 2.16, z], .014)
  v.rod(chrome(), [.95, 1.5, -.7], [.95, 2.2, -.7], .018)
  // The driver sits on the right.
  seat(1.95, .52, .5)
  v.box(deck, 2.8, 1.6, 0, .28, .14, 1.78, .05)
  v.add(new T.TorusGeometry(.2, .018, 8, 28), trim(), 2.55, 1.7, .52, 0, Math.PI / 2, 0)
  v.rod(trim(), [2.55, 1.7, .33], [2.55, 1.7, .71], .012)
  v.rod(trim(), [2.55, 1.7, .52], [2.78, 1.56, .52], .025)
  v.rod(chrome(), [2.5, 1.55, .05], [2.42, 1.86, .08], .012)
  v.add(new T.SphereGeometry(.03, 10, 8), trim(), 2.42, 1.87, .08)
  v.box(finish('#b9b4a2', .95), 2.8, 1.685, -.45, .2, .03, .3, .006)
  // Two destination cards behind the windscreen, on the passenger side.
  for (const [i, [text, z, wide]] of ([['\u4e5d\u9f8d\u57ce', -.5, .46], ['$3', -.14, .2]] as const).entries())
    lettering(v, 'plbcard' + i, 2.99 - .035, 1.66, z, wide, .17, Math.PI / 2, (c, w, h) => {
      c.fillStyle = '#efe8d2'; c.fillRect(0, 0, w, h)
      c.strokeStyle = '#8d2118'; c.lineWidth = h * .05; c.strokeRect(h * .04, h * .04, w - h * .08, h * .92)
      c.fillStyle = '#a3221a'; c.textAlign = 'center'; c.textBaseline = 'middle'
      c.font = '900 ' + h * .66 + 'px "Noto Serif CJK TC",serif'
      c.fillText(text, w / 2, h * .54, w * .9)
    })
}

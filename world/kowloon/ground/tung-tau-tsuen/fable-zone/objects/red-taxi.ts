import * as T from 'three'
import { contactShadow } from '../../../../../../components/vehicles/contact-shadow'
import { collector, gloss, matte, metal, type P3, type Parts } from './double-decker-bus-kit'
import { cabin, type Skins } from './red-taxi-cabin'
import { carGlass, cells, coachwork, lettering } from './red-taxi-paint'
import { ARCH, COWL, DECK, DOORS, HUB, NOSE, TAIL, alongFlank, axles, halfAt, outline, profile, roundEnd, shell, skinAt, sweep, topAt,
  type Station } from './red-taxi-shell'

// A Hong Kong urban taxi of the 1980s: a square-cut Japanese saloon of the Toyota Crown kind, red below the windows
// and silver above, 4.7 m long and 1.69 m wide. Origin: the middle of the car on the road, nose toward -x; the
// driver sits on the off side (-z).
// Sources: the brief in ../plan.ts and the taxi colours the Transport Department lays down. The body is drawn by eye
// from the general shape of the type, not measured from one car, and is provisional.
const CHROME = '#cfd1ce', BLACK = '#121110', RUBBER = '#171615'

// A station of the flank at any x, for parts that must lie on the skin.
const flankAt = (x: number): Station => ({ x, z: halfAt(x), nx: 0, nz: 1, along: 0 })
const onSkin = (x: number, y: number, side: number, proud = .002): P3 => {
  const st = flankAt(x), rows = profile(st)
  for (let i = 1; i < rows.length; i++) if (y <= rows[i][0]) {
    // Rows gathered at the edge of a wheel opening have no height between them.
    const t = T.MathUtils.clamp((y - rows[i - 1][0]) / Math.max(rows[i][0] - rows[i - 1][0], 1e-6), 0, 1)
    return skinAt(st, [y, rows[i - 1][1] + (rows[i][1] - rows[i - 1][1]) * t], side, proud)
  }
  return skinAt(st, rows[rows.length - 1], side, proud)
}

// Shut lines, handles, the filler flap, mouldings and wheel-opening trims along both flanks.
function flanks(k: Parts, sk: Skins, ring: Station[]) {
  for (const side of [-1, 1]) {
    // Shut lines. A door edge that meets a wheel opening starts at the opening: rows gathered there are dropped.
    for (const x of DOORS) k.pipe(matte(), profile(flankAt(x)).filter((row, i, rows) => !i || row[0] > rows[i - 1][0] + .001)
      .map(row => skinAt(flankAt(x), row, side, .001)), .0035, { color: '#150d0b', sides: 4 })
    // The sill line under the doors.
    k.pipe(matte(), [DOORS[0], -.3, .5, DOORS[2]].map(x => onSkin(x, .335, side, .001)), .003, { color: '#150d0b', sides: 4 })
    for (const x of [-.03, .9]) {
      const [hx, hy, hz] = onSkin(x, .845, side, .004)
      k.box(matte(), hx, hy, hz, .15, .05, .006, { color: BLACK, round: .003 })
      k.box(metal(), hx, hy + .004, hz + side * .008, .12, .026, .012, { color: CHROME, round: .005 })
      if (x < 0) k.rod(metal(), [hx + .01, hy - .06, hz], [hx + .01, hy - .06, hz + side * .006], .013, { color: CHROME, sides: 10 })
    }
    for (const run of alongFlank(ring, side, NOSE, TAIL, .57)) sweep(k, metal(), run, [[0, .552], [.012, .556], [.012, .584], [0, .588]], CHROME)
    for (const run of alongFlank(ring, side, NOSE, TAIL, .57)) sweep(k, matte(), run, [[.011, .562], [.016, .564], [.016, .576], [.011, .578]], RUBBER)
    // The bright strip along the waist under the windows.
    const waist = ring.filter(st => st.x >= COWL - .02 && st.x <= DECK + .04).map(st => ({ st, side }))
    sweep(k, metal(), waist, [[-.03, -.014], [-.017, -.008], [-.03, .009], [-.052, .007]], CHROME, st => topAt(st.x))
    for (const x of axles) {
      k.add(new T.TorusGeometry(ARCH, .011, 5, 26, Math.PI), metal(), { at: [x, HUB, side * (halfAt(x) + .001)], color: CHROME })
      k.add(new T.CylinderGeometry(ARCH, ARCH, .34, 20, 1, true, Math.PI / 2, Math.PI), matte(),
        { scale: [-1, 1, 1], turn: [Math.PI / 2, 0, 0], at: [x, HUB, side * (halfAt(x) - .17)], color: '#0c0c0b' })
      k.box(matte(), x, .5, side * (halfAt(x) - .345), .8, .56, .01, { color: '#0c0c0b' })
      k.box(matte(), x + ARCH + .03, .27, side * (halfAt(x) - .11), .012, .2, .2, { color: RUBBER })
      wheel(k, x, side * (halfAt(x) - .1), side)
    }
  }
  // The filler flap on the near-side rear wing: a square shut line and a finger notch.
  const flap: P3[] = [[1.86, .72], [2.0, .72], [2.0, .84], [1.86, .84], [1.86, .72]].map(([x, y]) => onSkin(x, y, 1, .001))
  for (let i = 0; i < 4; i++) k.rod(matte(), flap[i], flap[i + 1], .003, { color: '#150d0b', sides: 4 })
}

// A 14 inch wheel: tyre, a steel rim and a bright dished cover with a ring of slots.
function wheel(k: Parts, x: number, z: number, out: number) {
  const r = HUB, w = .085, turn: P3 = [out * Math.PI / 2, 0, 0]
  k.lathe(matte(), [[r * .62, -w * .9], [r * .9, -w], [r * .975, -w * .8], [r, -w * .5], [r, -w * .15], [r * .97, -w * .1], [r * .97, w * .1], [r, w * .15], [r, w * .5], [r * .975, w * .8], [r * .9, w], [r * .62, w * .9]],
    { turn, at: [x, r, z], color: '#201f1d', sides: 24 })
  k.lathe(matte(), [[r * .64, w * .7], [r * .61, w * .95], [r * .57, w * .7]], { turn, at: [x, r, z], color: '#3b3a37', sides: 24 })
  k.lathe(metal(), [[r * .575, w * .72], [r * .54, w * .98], [r * .46, w * 1.02], [r * .4, w * .82], [r * .26, w * .9], [r * .2, w * 1.2], [r * .1, w * 1.3], [.001, w * 1.32]],
    { turn, at: [x, r, z], color: CHROME, sides: 24 })
  for (let i = 0; i < 12; i++) {
    const a = i * Math.PI / 6, c = Math.cos(a) * r * .43, s = Math.sin(a) * r * .43
    k.box(matte(), x + c, r + s, z + out * w * .96, .03, .012, .006, { color: BLACK, turn: [0, 0, a + Math.PI / 2] })
  }
}

// A lamp lens facing +x, h high and w wide, moulded in level flutes that each catch the light on their own.
function fluted(h: number, w: number, flutes: number, deep = .004) {
  const at: number[] = [], step = h / flutes, z = w / 2
  for (let i = 0; i < flutes; i++) {
    const y0 = -h / 2 + i * step, ym = y0 + step / 2, y1 = y0 + step
    at.push(0, y0, z, 0, y0, -z, deep, ym, -z, 0, y0, z, deep, ym, -z, deep, ym, z)
    at.push(deep, ym, z, deep, ym, -z, 0, y1, -z, deep, ym, z, 0, y1, -z, 0, y1, z)
  }
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.Float32BufferAttribute(at, 3))
  g.computeVertexNormals()
  return g
}

// The nose: bumper, grille, four square lamps, corner lamps and the plate.
function nose(k: Parts, sk: Skins, ring: Station[]) {
  const path = roundEnd(ring, true, 1.32), x = NOSE
  sweep(k, metal(), path, [[0, .36], [.058, .366], [.074, .4], [.074, .47], [.058, .504], [0, .51]], CHROME)
  sweep(k, matte(), path, [[.073, .418], [.084, .422], [.084, .452], [.073, .456]], RUBBER)
  k.box(matte(), x - .004, .645, 0, .03, .2, .84, { color: '#0b0b0a' })
  for (const y of [.545, .745]) k.box(metal(), x - .012, y, 0, .034, .016, .86, { color: CHROME })
  for (let i = 0; i < 7; i++) k.box(metal(), x - .016, .57 + i * .025, 0, .012, .008, .84, { color: CHROME })
  k.box(metal(), x - .02, .645, 0, .012, .2, .022, { color: CHROME })
  k.card(sk.letters, .07, .07, { at: [x - .028, .655, 0], turn: [0, -Math.PI / 2, 0], cell: cells.emblem })
  for (const s of [-1, 1]) {
    for (const z of [.515, .7]) {
      const back = z > .6 ? .018 : 0
      k.box(metal(), x + back - .002, .645, s * z, .05, .135, .18, { color: CHROME, round: .01 })
      k.box(gloss(), x + back - .028, .645, s * z, .012, .105, .15, { color: '#dfe4e3', round: .005 })
      k.card(sk.letters, .146, .1, { at: [x + back - .0345, .645, s * z], turn: [0, -Math.PI / 2, 0], cell: cells.lens })
    }
    // The amber corner lamp, in a bright surround, with a fluted lens.
    k.box(metal(), x + .1, .645, s * .782, .112, .112, .022, { color: CHROME, round: .008, turn: [0, -s * .68, 0] })
    k.box(gloss(), x + .1 - .63 * .004, .645, s * (.782 + .78 * .004), .096, .096, .024, { color: '#b96a16', turn: [0, -s * .68, 0] })
    k.add(fluted(.094, .094, 9, .0035), gloss(), { turn: [0, -s * (Math.PI - .68), 0], at: [x + .1 - .63 * .0165, .645, s * (.782 + .78 * .0165)], color: '#d98524' })
    k.box(gloss(), x - .07, .435, s * .52, .016, .04, .13, { color: '#e2dfd0', round: .005 })
    k.box(matte(), x - .082, .44, s * .3, .03, .12, .05, { color: RUBBER, round: .012 })
    // Wing mirrors on stalks, as on every Japanese saloon of the time.
    const wing = topAt(-1.75)
    k.rod(metal(), [-1.75, wing - .01, s * .66], [-1.73, wing + .1, s * .7], .008, { color: CHROME, sides: 6 })
    k.box(metal(), -1.74, wing + .13, s * .71, .07, .065, .11, { color: CHROME, round: .025, smooth: 2 })
    k.box(matte(), -1.702, wing + .13, s * .71, .004, .05, .095, { color: '#5c6468' })
    // Wipers parked across the foot of the screen.
    k.rod(matte(), [COWL - .01, topAt(COWL) + .02, s * .3 - .32], [COWL + .01, topAt(COWL) + .03, s * .3 + .26], .006, { color: BLACK, sides: 5 })
  }
  k.card(sk.letters, .42, .114, { at: [x - .086, .435, 0], turn: [0, -Math.PI / 2, 0], cell: cells.plateFront })
  k.box(matte(), COWL - .045, topAt(COWL) + .004, 0, .07, .008, 1.34, { color: BLACK })
  k.rod(metal(), [-1.05, topAt(-1.05), .7], [-.85, topAt(-1.05) + .75, .72], .003, { color: CHROME, sides: 4 })
}

// The tail: bumper, wide lamp clusters, the plate between them, badges, the lock and the exhaust.
function tail(k: Parts, sk: Skins, ring: Station[]) {
  const path = roundEnd(ring, false, 1.25), x = TAIL, turn: P3 = [0, Math.PI / 2, 0]
  sweep(k, metal(), path, [[0, .37], [.058, .376], [.074, .41], [.074, .48], [.058, .514], [0, .52]], CHROME)
  sweep(k, matte(), path, [[.073, .428], [.084, .432], [.084, .462], [.073, .466]], RUBBER)
  for (const s of [-1, 1]) {
    k.box(metal(), x - .012, .69, s * .57, .05, .15, .5, { color: CHROME, round: .012 })
    // Three lamps in the cluster: reversing, stop and tail, and the amber indicator. Each lens stands in a dark
    // housing a little behind the bright surround, with a brighter patch where the bulb sits behind it.
    k.box(matte(), x + .011, .69, s * .565, .006, .128, .47, { color: '#1a1716' })
    ;[['#b3211b', .5, .2], ['#cc7a1e', .715, .16], ['#dedfd8', .37, .07]].forEach(([color, z, w]) => {
      const wide = (w as number) - .014, lit = new T.Color(color as string).multiplyScalar(1.22).getStyle()
      k.box(gloss(), x + .016, .69, s * (z as number), .006, .118, wide, { color: color as string })
      // The lens in three strips side by side, the middle one brighter.
      const strip = (wide - .002) / 3
      for (const i of [-1, 0, 1]) k.add(fluted(.116, strip, 10), gloss(), { at: [x + .0195, .69, s * (z as number) + i * strip], color: i ? color as string : lit })
    })
    // The lamp wraps round the corner as a red side marker.
    k.box(gloss(), x - .075, .69, s * .805, .09, .12, .02, { color: '#a51d18', round: .006, turn: [0, s * .5, 0] })
    k.add(fluted(.112, .082, 10, .0035), gloss(), { turn: [0, -s * (Math.PI / 2 - .5), 0], at: [x - .075 + .48 * .0105, .69, s * (.805 + .88 * .0105)], color: '#b3211b' })
    k.box(matte(), x + .082, .45, s * .3, .03, .12, .05, { color: RUBBER, round: .012 })
  }
  k.box(metal(), x + .002, .69, 0, .012, .15, .5, { color: '#8f918e' })
  k.card(sk.letters, .42, .114, { at: [x + .009, .69, 0], turn, cell: cells.plateRear })
  k.card(sk.letters, .2, .05, { at: [x - .004, .835, .5], turn, cell: cells.toyota })
  k.card(sk.letters, .19, .05, { at: [x - .004, .835, -.36], turn, cell: cells.crown })
  k.card(sk.letters, .17, .045, { at: [x - .004, .835, -.6], turn, cell: cells.diesel })
  k.rod(metal(), [x - .006, .835, 0], [x + .008, .835, 0], .016, { color: CHROME, sides: 12 })
  // The boot lid's shut line across the tail panel and up over the deck.
  k.rod(matte(), [x - .012, .79, -.74], [x - .012, .79, .74], .0035, { color: '#150d0b', sides: 4 })
  for (const s of [-1, 1]) k.rod(matte(), [DECK + .12, topAt(DECK + .12) + .004, s * .7], [TAIL - .1, topAt(TAIL - .1) + .003, s * .7], .0035, { color: '#150d0b', sides: 4 })
  for (const s of [-1, 1]) k.rod(matte(), [COWL - .08, topAt(COWL - .08) + .004, s * .69], [NOSE + .16, topAt(NOSE + .16) + .003, s * .66], .0035, { color: '#150d0b', sides: 4 })
  k.rod(metal(), [1.9, .24, -.5], [2.4, .23, -.5], .024, { color: '#4a433b', sides: 8, open: true })
}

// The lamp on the roof: a cream lens lettered in red on a black foot. It was lit when the cab was for hire.
function roofSign(k: Parts, sk: Skins) {
  const x = -.12, y = 1.46
  k.box(matte(), x, y - .07, 0, .1, .03, .3, { color: BLACK, round: .01 })
  k.box(gloss(), x, y, 0, .09, .12, .32, { color: '#e9e0bc', round: .025, smooth: 2 })
  k.card(sk.letters, .29, .113, { at: [x - .0465, y, 0], turn: [0, -Math.PI / 2, 0], cell: cells.sign })
  k.card(sk.letters, .29, .113, { at: [x + .0465, y, 0], turn: [0, Math.PI / 2, 0], cell: cells.sign })
}

export function build(): T.Object3D {
  const k = collector(), ring = outline()
  const skins: Skins = { paint: coachwork(), letters: lettering(), glass: carGlass() }
  shell(k, skins.paint, ring)
  flanks(k, skins, ring)
  nose(k, skins, ring)
  tail(k, skins, ring)
  const seatDriver = cabin(k, skins)
  roofSign(k, skins)
  // The floor pan and the dark under the car.
  k.box(matte(), 0, .3, 0, 3.9, .14, 1.36, { color: '#0e0e0d' })
  const car = k.done('red-taxi')
  car.add(contactShadow(4.7 * 1.2, 1.7 * 1.5))
  seatDriver(car)
  return car
}

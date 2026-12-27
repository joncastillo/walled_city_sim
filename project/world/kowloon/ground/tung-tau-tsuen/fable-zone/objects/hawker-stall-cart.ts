import * as T from 'three'
import { col, Parts, rng, type P3, type Tint } from './lot-1-kit'
import type { Skins } from './hawker-stall-paint'

// The barrow itself: a deal frame clad in galvanised sheet on two bicycle wheels and two legs, pushed by a bar at
// its west end. On top a gas ring and a pot of fish balls in curry, an enamel tray of skewers behind glass, a tin
// of bamboo sticks; on a flap toward the shops the sauces. A pressure lamp and the price card hang from a bar.
// Units are metres; x runs along the kerb, +z is toward the shops, where the customers stand.
export const X0 = -.9, X1 = .52, Z0 = -.2, Z1 = .3, Y0 = .46, TOP = .88, BAR = 1.8
export const POT = { x: .2, z: .04, rad: .17, foot: TOP + .082, rim: TOP + .27 }
// Where the bowl of the wire ladle lies in the pot; the hawker's hand holds the other end.
export const LADLE: P3 = [POT.x - .05, POT.rim - .005, POT.z - .04]
export const BUCKET: P3 = [-.03, 0, -.44]
export const POLE = { x: -.3, z: -.222, top: 2.42 }

// A tint that darkens toward the bottom of a part, where splashes and hands leave their dirt.
const soiled = (hex: string, y0: number, y1: number, depth = .4): Tint => {
  const base = col(hex), out = new T.Color()
  return (_x, y) => out.copy(base).multiplyScalar(1 - depth * (1 - T.MathUtils.smoothstep(y, y0, y1)))
}
// Turn a shape inside out, for the inner face of a pot or bucket.
function inside(geo: T.BufferGeometry) {
  const index = geo.index!.array as Uint16Array, n = geo.attributes.normal
  for (let i = 0; i < index.length; i += 3) { const a = index[i]; index[i] = index[i + 2]; index[i + 2] = a }
  for (let i = 0; i < n.count; i++) n.setXYZ(i, -n.getX(i), -n.getY(i), -n.getZ(i))
  return geo
}
const lathe = (pts: [number, number][], sides = 16) => new T.LatheGeometry(pts.map(([x, y]) => new T.Vector2(x, y)), sides)

type Kit = { tin: Parts, wood: Parts, iron: Parts, plain: Parts, pics: Parts, glass: Parts, cloth: Parts, s: Skins, r: () => number }

// Frame, cladding, top, legs, handle and the low shelf.
function body(k: Kit) {
  const { tin, wood, iron, plain, pics, s } = k
  // Corner posts of the frame show below the cladding; the two at the handle end run down to the ground as legs.
  for (const x of [X0 + .025, X1 - .025]) for (const z of [Z0 + .025, Z1 - .025])
    wood.span(x - .022, x + .022, x < 0 ? 0 : Y0 - .05, Y0, z - .022, z + .022, soiled('#8f7a5c', 0, .3, .5))
  wood.span(X0 + .01, X0 + .04, .2, .245, Z0 + .04, Z1 - .04, '#857052')
  // The clad box. Three sheets a side, lapped; the laps and the corner angles stand proud and are nailed.
  tin.span(X0, X1, Y0, TOP, Z0, Z1, soiled('#f2f2ee', Y0, Y0 + .3, .32), undefined, [6, 4, 1])
  for (const z of [Z0 - .002, Z1 + .002]) {
    for (const x of [-.44, .04]) tin.box(x, (Y0 + TOP) / 2, z, .022, TOP - Y0, .003, '#dcdcd6')
    for (const y of [Y0 + .012, TOP - .012]) tin.box((X0 + X1) / 2, y, z, X1 - X0 + .006, .024, .004, y < .6 ? '#b9b6aa' : '#e4e4de')
    for (let x = X0 + .03; x < X1; x += .083) for (const y of [Y0 + .012, TOP - .012]) iron.add(new T.CylinderGeometry(.0045, .0045, .004, 6).rotateX(Math.PI / 2).translate(x, y, z + Math.sign(z) * .003), '#77706a')
  }
  for (const x of [X0 - .002, X1 + .002]) {
    for (const z of [Z0 + .012, Z1 - .012]) tin.box(x, (Y0 + TOP) / 2, z, .004, TOP - Y0, .028, '#d2d2cc')
    for (let y = Y0 + .04; y < TOP; y += .09) for (const z of [Z0 + .012, Z1 - .012]) iron.add(new T.CylinderGeometry(.0045, .0045, .004, 6).rotateZ(Math.PI / 2).translate(x + Math.sign(x) * .003, y, z), '#77706a')
  }
  // A door to the store in the front, on two strap hinges, with a hasp and a small brass padlock.
  const d0 = -.4, d1 = -.0, dz = Z1 + .0035
  tin.span(d0, d1, Y0 + .04, TOP - .04, Z1, dz, soiled('#e2e2dc', Y0, TOP, .25))
  for (const y of [Y0 + .11, TOP - .11]) iron.box(d0 + .05, y, dz + .002, .12, .022, .004, '#6a4a34')
  iron.box(d1 + .005, .67, dz + .003, .07, .02, .005, '#7a705e'); iron.box(d1 + .02, .645, dz + .009, .026, .03, .012, '#b0903e')
  iron.add(new T.TorusGeometry(.011, .003, 5, 10, Math.PI).translate(d1 + .02, .66, dz + .009), '#b8b4a8')
  pics.face(.27, .68, Z1 + .006, .3, .125, s.rect('name'), Math.PI)
  // The top: a sheet dished by years of pots, with a deal rail round three sides to stop things sliding off.
  tin.span(X0 - .015, X1 + .015, TOP, TOP + .012, Z0 - .015, Z1 + .015, (x, _y, z) => col('#eeeeea').clone().multiplyScalar(.8 + .2 * Math.min(1, Math.hypot(x - POT.x, z - POT.z) * 3)), undefined, [12, 1, 6])
  wood.span(X0 - .015, X1 + .015, TOP + .012, TOP + .042, Z0 - .015, Z0 + .008, '#9a8463')
  wood.span(X0 - .015, X0 + .008, TOP + .012, TOP + .042, Z0 + .008, Z1 + .015, '#927c5c')
  // The push bar: two shafts bolted under the top, a length of water pipe between them, a rag drying on it.
  for (const z of [Z0 + .035, Z1 - .035]) { wood.span(X0 - .1, X0 + .0, TOP - .11, TOP - .07, z - .02, z + .02, '#7f6a4c'); iron.add(new T.CylinderGeometry(.006, .006, .05, 6).translate(X0 - .03, TOP - .09, z), '#5a524a') }
  iron.rod([X0 - .075, TOP - .09, Z0 - .01], [X0 - .075, TOP - .09, Z1 + .01], .013, '#8a8880', 8)
  // Two legs braced to the box, and the low shelf slung under it on four straps.
  for (const z of [Z0 + .025, Z1 - .025]) iron.rod([X0 + .04, .08, z], [X0 + .3, Y0, z], .006, '#5f574d', 5)
  for (let i = 0; i < 4; i++) wood.span(X0 + .06, -.14, .12, .138, Z0 + .04 + i * .108, Z0 + .135 + i * .108, soiled(['#8a7658', '#7c6a50', '#927e60', '#84704f'][i], 0, .2, .2))
  for (const x of [X0 + .08, -.16]) { wood.span(x - .02, x + .02, .1, .12, Z0 + .03, Z1 - .03, '#6f5d45'); for (const z of [Z0 + .03, Z1 - .03]) iron.box(x, (.1 + Y0) / 2, z, .022, Y0 - .1, .004, '#5a4a3c') }
  // The axle on two hangers, east of the middle so the legs carry little.
  const ax = .12, ay = .262
  iron.rod([ax, ay, Z0 - .06], [ax, ay, Z1 + .06], .011, '#4f4a44', 8)
  for (const z of [Z0 + .03, Z1 - .03]) { iron.box(ax, (ay + Y0) / 2, z, .035, Y0 - ay + .03, .006, '#5a4a3c'); iron.rod([ax + .24, Y0, z], [ax, ay + .01, z], .005, '#5f574d', 5) }
  for (const z of [Z0 - .038, Z1 + .038]) wheel(k, ax, ay, z)
  // A wedge of wood kicked under one wheel.
  wood.add(new T.CylinderGeometry(.05, .05, .05, 3).rotateX(Math.PI / 2).rotateZ(-.52).scale(1.6, .7, 1).translate(ax + .13, .016, Z1 + .038), '#7a6648')
  // On the low shelf: the gas bottle, a carton of paper bags, a kettle of water.
  const gx = -.66, gz = .06
  iron.add(lathe([[0, 0], [.1, 0], [.118, .02], [.12, .2], [.1, .255], [.05, .285], [0, .29]], 16).translate(gx, .14, gz), soiled('#a3442f', .14, .3, .3))
  iron.add(new T.CylinderGeometry(.07, .07, .03, 12, 1, true).translate(gx, .43, gz), '#8c3a28')
  iron.add(new T.CylinderGeometry(.016, .02, .05, 8).translate(gx, .44, gz), '#b09a50'); iron.rod([gx, .455, gz], [gx + .05, .455, gz], .008, '#b09a50', 6)
  plain.box(-.32, .23, .07, .26, .18, .3, soiled('#b08d5a', .14, .3, .25)); plain.box(-.32, .321, .07, .262, .003, .05, '#c9b88e')
  // The rubber hose from the bottle out at the back, up the cladding and over the rail to the burner's tap.
  const hose = new T.CatmullRomCurve3(([[gx + .05, .455, gz], [gx + .1, .44, gz - .12], [gx + .16, .42, Z0 - .03], [gx + .3, .6, Z0 - .022], [POT.x - .22, TOP - .04, Z0 - .024], [POT.x - .12, TOP + .06, Z0 - .02], [POT.x - .06, TOP + .054, Z0 - .004], [POT.x - .05, TOP + .048, POT.z - .222]] as P3[]).map(p => new T.Vector3(...p)))
  plain.add(new T.TubeGeometry(hose, 40, .007, 6), '#b9622c')
}

// A 20 inch roadster wheel: grey rubber, a rusted steel rim, thin spokes crossed to the hub.
function wheel(k: Kit, x: number, y: number, z: number) {
  const { iron, plain } = k, R = .262
  plain.add(new T.TorusGeometry(R - .017, .017, 8, 28).translate(x, y, z), '#2b2a28')
  iron.add(new T.TorusGeometry(R - .036, .008, 5, 28).translate(x, y, z), '#8c7a66')
  iron.add(new T.CylinderGeometry(.022, .022, .06, 10).rotateX(Math.PI / 2).translate(x, y, z), '#5f5a52')
  for (let i = 0; i < 16; i++) {
    const a = i * Math.PI / 8, b = a + (i % 2 ? .5 : -.5), side = i % 2 ? .02 : -.02
    iron.rod([x + Math.cos(b) * .022, y + Math.sin(b) * .022, z + side], [x + Math.cos(a) * (R - .04), y + Math.sin(a) * (R - .04), z], .0016, '#b0aca2', 4)
  }
}

// The gas ring, its wind collar and the pot, and the bars over the top with what hangs from them.
function cooking(k: Kit) {
  const { tin, iron, plain, pics, wood, s, r } = k, { x, z, rad, foot, rim } = POT, y0 = TOP + .012
  // The burner: a cast ring with a row of ports round its top, a mixing tube running out to a brass tap where the
  // hose is clipped on, three feet, and a pot stand of bent rod.
  iron.add(new T.TorusGeometry(.07, .013, 10, 32).rotateX(Math.PI / 2).translate(x, y0 + .04, z), '#3a3632')
  for (let i = 0; i < 24; i++) { const a = i / 24 * 6.283; iron.add(new T.CylinderGeometry(.0028, .0028, .003, 5).translate(x + Math.cos(a) * .07, y0 + .0535, z + Math.sin(a) * .07), '#14110f') }
  iron.add(new T.CylinderGeometry(.02, .03, .04, 12).translate(x, y0 + .02, z), '#3a3632')
  iron.rod([x - .06, y0 + .036, z - .03], [x - .05, y0 + .036, z - .2], .009, '#45403a', 8)
  iron.rod([x - .05, y0 + .036, z - .2], [x - .05, y0 + .036, z - .225], .0065, '#9a8648', 8)
  iron.add(new T.BoxGeometry(.008, .022, .012).translate(x - .05, y0 + .056, z - .212), '#9a8648')
  iron.add(new T.BoxGeometry(.034, .005, .012).translate(x - .05, y0 + .069, z - .212), '#8a2a22')
  for (let i = 0; i < 3; i++) { const a = i * 2.094 + .4; iron.rod([x + Math.cos(a) * .07, y0, z + Math.sin(a) * .07], [x + Math.cos(a) * .13, foot, z + Math.sin(a) * .13], .006, '#4a4038', 6); iron.rod([x + Math.cos(a) * .13, foot - .004, z + Math.sin(a) * .13], [x + Math.cos(a) * .02, foot - .004, z + Math.sin(a) * .02], .005, '#4a4038', 6) }
  // A wind collar bent from one strip of sheet: open toward the hawker, a little out of round, its top edge
  // turned over, soot-black where the flame licks it.
  const sooty: Tint = (_x, y) => col('#a09c92').clone().lerp(col('#4a443c'), T.MathUtils.smoothstep(y, y0, y0 + .08))
  const strip = (grow: number) => {
    const geo = new T.CylinderGeometry(rad + .024 + grow, rad + .03 + grow, .075, 44, 2, true, Math.PI + .42, 5.44), at = geo.attributes.position
    for (let i = 0; i < at.count; i++) { const a = Math.atan2(at.getZ(i), at.getX(i)), w = 1 + .018 * Math.sin(a * 3 + 1) + .008 * Math.sin(a * 7); at.setXYZ(i, at.getX(i) * w, at.getY(i), at.getZ(i) * w) }
    geo.computeVertexNormals()
    return geo
  }
  tin.add(strip(0).translate(x, y0 + .0375, z), sooty)
  tin.add(inside(strip(-.002)).translate(x, y0 + .0375, z), '#3a3530')
  // The pot: spun aluminium with a rolled rim, knocked about (a flat and two dents), its foot blackened by the flame.
  const burnt: Tint = (_x, y) => col('#2a2622').clone().lerp(col('#d9dbd8'), T.MathUtils.smoothstep(y, foot, foot + .11))
  const pot = lathe([[0, foot], [rad - .03, foot], [rad - .012, foot + .004], [rad - .003, foot + .014], [rad, foot + .03], [rad, rim - .006], [rad + .004, rim - .001], [rad + .0075, rim + .004], [rad + .006, rim + .009], [rad, rim + .0105], [rad - .004, rim + .008]], 48), at = pot.attributes.position
  for (let i = 0; i < at.count; i++) {
    const px = at.getX(i), pz = at.getZ(i), py = at.getY(i), a = Math.atan2(pz, px), up = (py - foot) / (rim - foot)
    if (up < .1 || up > .9) continue
    const dent = Math.exp(-(((a - 1.9) / .22) ** 2) - ((up - .45) / .22) ** 2) * .006 + Math.exp(-(((a + 1.1) / .3) ** 2) - ((up - .6) / .3) ** 2) * .004
    at.setXYZ(i, px * (1 - dent / rad), py, pz * (1 - dent / rad))
  }
  pot.computeVertexNormals()
  tin.add(pot.translate(x, 0, z), burnt)
  tin.add(inside(new T.CylinderGeometry(rad - .004, rad - .004, .1, 48, 1, true)).translate(x, rim - .042, z), '#b9b4a0')
  for (const side of [-1, 1]) {
    // Riveted lugs and their loop handles.
    tin.add(new T.TorusGeometry(.03, .006, 7, 16, Math.PI).rotateZ(-side * Math.PI / 2).translate(x + side * (rad + .004), rim - .04, z), '#c9cbc8')
    for (const dy of [-.03, .03]) tin.add(new T.BoxGeometry(.004, .022, .03).translate(x + side * (rad + .002), rim - .04 + dy, z), '#bfc1be')
  }
  pics.add(new T.CircleGeometry(rad - .005, 48).rotateX(-Math.PI / 2).translate(x, rim - .035, z), '#ffffff', { rect: s.rect('curry') })
  // The wire ladle's bowl in the sauce.
  iron.add(new T.TorusGeometry(.045, .003, 4, 14).rotateX(Math.PI / 2 - .25).translate(...LADLE), '#b9b6ac')
  // Uprights at the back corners and the bar across them; wire stays keep it square.
  for (const px of [X0 + .03, X1 - .03]) { wood.span(px - .018, px + .018, TOP + .012, BAR + .02, Z0 + .002, Z0 + .038, '#8a7455'); iron.rod([px, BAR - .32, Z0 + .02], [px + (px < 0 ? .3 : -.3), BAR, Z0 + .02], .002, '#6a645c', 4) }
  wood.span(X0, X1, BAR - .015, BAR + .015, Z0 + .005, Z0 + .035, '#8f7959')
  // The price card on a ply board, hung by two wires and leaning toward the customers.
  const tilt = new T.Matrix4().makeRotationX(.16).setPosition(-.36, BAR - .2, Z0 + .05)
  wood.place = pics.place = iron.place = tilt
  wood.box(0, 0, -.006, .46, .3, .008, '#a08a66'); pics.face(0, 0, .0005, .44, .275, s.rect('card'), Math.PI)
  wood.place = pics.place = iron.place = null
  for (const dx of [-.18, .18]) iron.rod([-.36 + dx, BAR - .055, Z0 + .03], [-.36 + dx, BAR - .015, Z0 + .02], .0015, '#6a645c', 4)
  // Paper bags threaded on a string and hung from a nail in the east upright.
  pics.add(new T.BoxGeometry(.022, .19, .115).rotateX(.06).translate(X1 - .062, 1.36, Z0 + .09), '#d8c8a4', { rect: s.rect('bag') })
  for (let i = 0; i < 3; i++) pics.add(new T.PlaneGeometry(.118, .195).rotateY(Math.PI / 2 + (r() - .5) * .2).rotateX(.06 + (r() - .5) * .12).translate(X1 - .076 - i * .003, 1.357, Z0 + .09), '#c9b892', { rect: s.rect('bag') })
  iron.rod([X1 - .03, 1.5, Z0 + .04], [X1 - .06, 1.45, Z0 + .09], .0012, '#c9c0a8', 4)
}

// A paraffin pressure lamp hung by its bail: brass tank, glass, a mantle, an enamelled hood. Unlit by day.
function lamp(k: Kit, x: number, top: number, z: number) {
  const { tin, iron, plain, glass } = k, y = top - .36
  tin.add(lathe([[0, 0], [.07, 0], [.078, .012], [.078, .05], [.06, .07], [.022, .078], [.022, .1]], 16).translate(x, y, z), '#c9a44e')
  tin.add(new T.CylinderGeometry(.008, .008, .05, 6).rotateZ(1.1).translate(x + .08, y + .05, z), '#b8943e'); tin.add(new T.SphereGeometry(.012, 6, 5).translate(x + .105, y + .062, z), '#8f7430')
  iron.add(new T.CylinderGeometry(.058, .058, .012, 14).translate(x, y + .104, z), '#8a8474')
  glass.add(new T.CylinderGeometry(.052, .052, .1, 14, 1, true).translate(x, y + .16, z))
  plain.add(new T.SphereGeometry(.022, 8, 6).scale(1, 1.3, 1).translate(x, y + .165, z), '#f2efe2')
  for (let i = 0; i < 4; i++) { const a = i * 1.571 + .4; iron.rod([x + Math.cos(a) * .056, y + .1, z + Math.sin(a) * .056], [x + Math.cos(a) * .056, y + .215, z + Math.sin(a) * .056], .0025, '#a8a498', 4) }
  iron.add(lathe([[.07, .21], [.062, .225], [.05, .26], [.03, .275], [0, .28]], 14).translate(x, y, z), '#2c4638')
  iron.add(lathe([[.058, .212], [.05, .214]], 14).translate(x, y, z), '#2c4638')
  // The bail, up to an S hook over the bar.
  for (const side of [-1, 1]) iron.rod([x + side * .066, y + .215, z], [x + side * .03, top - .03, z], .0022, '#8a867a', 4)
  iron.rod([x - .03, top - .03, z], [x + .03, top - .03, z], .0022, '#8a867a', 4)
  iron.add(new T.TorusGeometry(.016, .003, 4, 8, 4.2).rotateY(Math.PI / 2).translate(x, top - .014, z), '#5a5248')
}

// One fish ball, a metre across, taking its skin from the picture sheet. Scale it to size.
export function ballShape(s: Skins) {
  const ball = new T.SphereGeometry(1, 9, 7), [u0, v0, u1, v1] = s.rect('ball'), uv = ball.attributes.uv
  for (let i = 0; i < uv.count; i++) uv.setXY(i, u0 + uv.getX(i) * (u1 - u0), v0 + uv.getY(i) * (v1 - v0))
  ball.setAttribute('color', new T.BufferAttribute(new Float32Array(ball.attributes.position.count * 3).fill(1), 3))
  return ball
}

// A small paper bag held open in the hand, two sticks and a fish ball showing. Origin: its middle.
export function paperBag(s: Skins) {
  const g = new T.Group(), pics = new Parts(s.sheet), wood = new Parts(s.wood, .5)
  const sack = new T.CylinderGeometry(.05, .034, .13, 8, 3, true).scale(1, 1, .62), p = sack.attributes.position
  // Crumpled: every ring of the paper is pushed in and out a little.
  for (let i = 0; i < p.count; i++) { const w = 1 + .1 * Math.sin(i * 2.4) ; p.setXYZ(i, p.getX(i) * w, p.getY(i), p.getZ(i) * w) }
  sack.computeVertexNormals()
  pics.add(sack, '#ffffff', { rect: s.rect('bag') })
  pics.add(new T.CircleGeometry(.033, 8).rotateX(Math.PI / 2).scale(1, 1, .62).translate(0, -.064, 0), '#c9b48a', { rect: s.rect('bag') })
  wood.rod([.01, -.03, 0], [.03, .12, .01], .0016, '#d8c08a', 4); wood.rod([-.012, -.03, .004], [-.03, .11, -.012], .0016, '#d8c08a', 4)
  const ball = new T.Mesh(ballShape(s), s.sheet)
  ball.scale.setScalar(.0155); ball.position.set(.012, .05, .002)
  g.add(pics.mesh('hawker-bag'), wood.mesh('hawker-bag-sticks'), ball)
  return g
}

// Food and what it is served with. Fish balls and siu mai are one small sphere copied many times.
function food(k: Kit, g: T.Group) {
  const { tin, wood, iron, plain, pics, glass, s, r } = k, y = TOP + .012
  const balls: [number, number, number, number, string][] = []
  // In the pot: fish balls afloat in the curry, crowded to one side by the ladle.
  for (let i = 0; i < 26; i++) { const a = r() * 6.28, d = Math.sqrt(r()) * (POT.rad - .03); if (Math.hypot(Math.cos(a) * d + .05, Math.sin(a) * d + .04) < .05) continue; balls.push([POT.x + Math.cos(a) * d, POT.rim - .034 + r() * .004, POT.z + Math.sin(a) * d, .017, ['#d99a3a', '#c98a2e', '#e0a646'][i % 3]]) }
  for (let i = 0; i < 4; i++) balls.push([LADLE[0] + (i % 2 - .5) * .034, LADLE[1] + .008, LADLE[2] + (i > 1 ? .017 : -.017), .017, '#dca040'])
  // The tray: white enamel with a turned rim, grease in the corners.
  const t0 = -.66, t1 = -.2, tz0 = -.1, tz1 = .22
  pics.add(new T.PlaneGeometry(t1 - t0, tz1 - tz0).rotateX(-Math.PI / 2).translate((t0 + t1) / 2, y + .004, (tz0 + tz1) / 2), '#f0ead8', { rect: s.rect('enamel') })
  for (const [a, b, c, d] of [[t0, t1, tz0 - .006, tz0], [t0, t1, tz1, tz1 + .006], [t0 - .006, t0, tz0, tz1], [t1, t1 + .006, tz0, tz1]]) plain.span(a, b, y, y + .028, c, d, '#e9e6da')
  for (const [a, b, c, d] of [[t0 - .01, t1 + .01, tz0 - .012, tz0 - .004], [t0 - .01, t1 + .01, tz1 + .004, tz1 + .012], [t0 - .012, t0 - .004, tz0 - .01, tz1 + .01], [t1 + .004, t1 + .012, tz0 - .01, tz1 + .01]]) plain.span(a, b, y + .026, y + .031, c, d, '#31508a')
  // Skewers laid in two overlapping rows: fish balls (pale gold), a few of siu mai (yellow), sticks toward the hawker.
  for (let i = 0; i < 15; i++) {
    const row = i % 2, sx = t0 + .035 + i * .027, lift = y + .022 + row * .014, lean = (r() - .5) * .08, siu = i % 5 === 3
    const z0 = tz0 + .02 + row * .05 + r() * .01, z1 = z0 + .2
    wood.rod([sx - lean * .1, lift + .004, z0], [sx + lean * .1, lift, z1], .0016, '#d8c08a', 4)
    for (let b = 0; b < 5; b++) { const f = .36 + b * .15; balls.push([sx + lean * (f - .5) * .2, lift + .004 * (1 - f), z0 + (z1 - z0) * f, siu ? .0145 : .0155, siu ? ['#e3b62e', '#d8a926'][b % 2] : ['#e9cf94', '#dcbb78', '#e4c486'][(i + b) % 3]]) }
  }
  const ball = ballShape(s)
  const mesh = new T.InstancedMesh(ball, s.sheet, balls.length), d = new T.Object3D()
  balls.forEach(([bx, by, bz, rad, tone], i) => { d.position.set(bx, by, bz); d.scale.set(rad, rad * .92, rad); d.rotation.set(r() * 3, r() * 3, 0); d.updateMatrix(); mesh.setMatrixAt(i, d.matrix); mesh.setColorAt(i, col(tone)) })
  mesh.name = 'hawker-fish-balls'
  g.add(mesh)
  // Glass on the customers' side and the west end of the tray, in a frame of folded tin.
  const g0 = X0 + .0, g1 = -.14, gh = .26, gz = Z1 + .004
  glass.span(g0, g1, y, y + gh, gz - .003, gz); glass.span(g0 - .003 + .006, g0 + .006, y + .03, y + gh, Z0 + .01, gz)
  for (const x of [g0, g1]) tin.box(x, y + gh / 2, gz, .014, gh, .014, '#cfcfc8')
  tin.box((g0 + g1) / 2, y + gh, gz, g1 - g0 + .014, .014, .014, '#cfcfc8'); tin.box(g0 + .003, y + gh, (Z0 + gz) / 2, .014, .014, gz - Z0, '#cfcfc8')
  // A cut-down oil tin of bamboo sticks, and a brush standing in a jar of sweet sauce.
  tin.add(new T.CylinderGeometry(.045, .045, .12, 12, 1, true).translate(-.8, y + .06, .2), '#d8c06a'); tin.add(new T.CircleGeometry(.045, 12).rotateX(Math.PI / 2).translate(-.8, y + .001, .2), '#8a7a4a')
  for (let i = 0; i < 26; i++) { const a = r() * 6.28, d2 = r() * .035; wood.rod([-.8 + Math.cos(a) * d2 * .5, y + .004, .2 + Math.sin(a) * d2 * .5], [-.8 + Math.cos(a) * d2 * 1.6, y + .2 + r() * .01, .2 + Math.sin(a) * d2 * 1.6], .0015, '#dcc590', 4) }
  plain.add(new T.CylinderGeometry(.04, .036, .09, 12).translate(-.79, y + .045, .02), '#5a2f16'); glass.add(new T.CylinderGeometry(.043, .039, .1, 12, 1, true).translate(-.79, y + .05, .02))
  wood.rod([-.79, y + .05, .02], [-.74, y + .2, -.01], .006, '#9a7a4c', 5)
  // The flap for customers: a plank on two brackets, the sauces standing on it.
  const fy = TOP - .075
  wood.span(.0, X1, fy - .018, fy, Z1 + .004, Z1 + .125, '#978060')
  for (const x of [.06, X1 - .06]) { iron.rod([x, fy - .018, Z1 + .11], [x, fy - .13, Z1 + .006], .005, '#5a4a3c', 4) }
  const bottle = (x: number, z: number, tone: string, cell: 'soy' | 'chilli' | 'sweet', cap: string) => {
    plain.add(lathe([[0, 0], [.03, 0], [.031, .005], [.031, .12], [.014, .16], [.013, .2], [0, .2]], 12).translate(x, fy, z), tone)
    plain.add(new T.CylinderGeometry(.015, .015, .016, 8).translate(x, fy + .207, z), cap)
    pics.add(new T.CylinderGeometry(.0318, .0318, .075, 12, 1, true, -1.5, 3).translate(x, fy + .065, z), '#ffffff', { rect: s.rect(cell) })
  }
  bottle(.1, Z1 + .06, '#2a1a12', 'soy', '#b3261e'); bottle(.19, Z1 + .075, '#9a2c18', 'chilli', '#d8c23a'); bottle(.27, Z1 + .055, '#5a2c14', 'sweet', '#e4e0d0')
  // Two soft squeeze bottles, mustard and chilli, their spouts crusted.
  for (const [x, z, tone] of [[.36, Z1 + .07, '#d9b030'], [.44, Z1 + .06, '#c2382a']] as [number, number, string][]) {
    plain.add(lathe([[0, 0], [.027, 0], [.029, .01], [.027, .12], [.012, .135], [.004, .19], [0, .19]], 10).translate(x, fy, z), tone)
  }
  // Used sticks and a screw of paper dropped at the kerb.
  for (let i = 0; i < 5; i++) { const x = .55 + r() * .35, z = -.2 - r() * .3, a = r() * 6; wood.rod([x, .004, z], [x + Math.cos(a) * .2, .004, z + Math.sin(a) * .2], .0016, '#cdb682', 4) }
}

// A galvanised bucket of washing water with a ladle hooked on its rim, at the hawker's feet.
function bucket(k: Kit) {
  const { tin, iron, plain, cloth } = k, [x, , z] = BUCKET, wall: [number, number][] = [[0, .004], [.105, .004], [.11, 0], [.115, .012], [.142, .262], [.148, .262], [.148, .27]]
  tin.add(lathe(wall, 18).translate(x, 0, z), soiled('#e6e8e6', 0, .14, .35))
  tin.add(inside(lathe([[.112, .014], [.14, .262]], 18)).translate(x, 0, z), '#a9aca8')
  for (const y of [.09, .19]) tin.add(new T.TorusGeometry(.115 + y * .108, .004, 4, 18).rotateX(Math.PI / 2).translate(x, y, z), '#d0d2d0')
  plain.add(new T.CircleGeometry(.133, 18).rotateX(-Math.PI / 2).translate(x, .2, z), '#56605a')
  iron.add(new T.TorusGeometry(.146, .0035, 4, 16, Math.PI).rotateX(-1.25).translate(x, .262, z), '#7a766c')
  cloth.add(new T.PlaneGeometry(.2, .16, 4, 2).rotateX(-.2).translate(x + .02, .2, z - .152), '#9c8f78')
  cloth.add(new T.PlaneGeometry(.2, .05, 4, 1).rotateX(-Math.PI / 2).translate(x + .02, .277, z - .14), '#a89a80')
}

export function cart(g: T.Group, s: Skins) {
  const k: Kit = { tin: new Parts(s.tin, .6), wood: new Parts(s.wood, .5), iron: new Parts(s.iron, .5), plain: new Parts(s.plain, .6), pics: new Parts(s.sheet), glass: new Parts(s.glass), cloth: new Parts(s.cloth, .4), s, r: rng(907) }
  body(k); cooking(k); lamp(k, -.76, BAR - .015, Z0 + .02); food(k, g); bucket(k)
  // The umbrella's pole: water pipe stood in a paint tin of cement and lashed to the bar and the back rail.
  const { iron, plain, tin } = k, { x, z, top } = POLE
  iron.rod([x, .05, z - .03], [x, top - .62, z], .016, '#8f8c84', 8)
  tin.add(new T.CylinderGeometry(.1, .1, .2, 14, 1, true).translate(x, .1, z - .03), '#9aa6b0'); plain.add(new T.CircleGeometry(.098, 14).rotateX(-Math.PI / 2).translate(x, .185, z - .03), '#9a988e')
  for (const y of [BAR - .02, BAR, BAR + .02, TOP + .02, TOP + .035]) plain.add(new T.TorusGeometry(.024, .005, 4, 10).rotateX(Math.PI / 2).scale(1, 1, 1.5).translate(x, y, z + .012), '#b5a27a')
  // A rag on the push bar.
  k.cloth.add(new T.PlaneGeometry(.22, .2, 3, 3).translate(0, -.1, 0).rotateY(Math.PI / 2).translate(X0 - .09, TOP - .078, .03), '#b9b2a2')
  k.cloth.add(new T.PlaneGeometry(.22, .16, 3, 3).translate(0, -.08, 0).rotateY(Math.PI / 2).translate(X0 - .061, TOP - .078, .03), '#a9a292')
  for (const [name, parts] of Object.entries({ tin: k.tin, wood: k.wood, iron: k.iron, plain: k.plain, pictures: k.pics, glass: k.glass, cloth: k.cloth })) g.add(parts.mesh('hawker-' + name))
}

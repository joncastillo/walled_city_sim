import * as T from 'three'
import { vehicle, finish, paint, chrome, rubber, trim, plate, type UV, type Vehicle } from '../kit'

// A small motorbike of the period on its side stand, 1.85 long, nose toward +X, leaning a little to -Z.
// `step` is the step-through with leg shields; without it, a tank and bench seat. No maker's model is copied.
export function motorbike(color = '#7d1f1c', step = true, number = 'AM 2740') {
  const v = vehicle(), skin = paint(color), steel = chrome(), black = trim()
  const engine = finish('#77766e', .5, .75), seat = finish('#191614', .55)
  const R = .29, front = .64, rear = -.6
  for (const x of [front, rear]) spoked(v, x, R)
  // Forks with their covers, yoke, bars with grips and levers, and the headlamp shell.
  for (const s of [-1, 1]) {
    v.rod(steel, [front, R, s * .075], [.5, .66, s * .075], .018, 10)
    v.rod(step ? skin : black, [.52, .6, s * .075], [.41, .93, s * .075], .028, 10)
    v.rod(steel, [rear, R, s * .085], [-.14, .42, s * .06], .019, 8)
    // Sprung rear legs.
    v.rod(black, [rear + .03, R + .03, s * .11], [-.47, .66, s * .11], .016, 8)
    for (let k = 0; k < 7; k++) v.rod(steel, [-.56 + k * .012, .4 + k * .032, s * .11], [-.556 + k * .012, .412 + k * .032, s * .11], .027, 10)
    v.rod(steel, [.39, .97, s * .03], [.34, 1.01, s * .32], .012, 8)
    v.rod(rubber(), [.352, 1.0, s * .22], [.34, 1.01, s * .34], .021, 10)
    v.rod(steel, [.4, .99, s * .2], [.43, .99, s * .31], .005, 5)
    // Mirrors.
    v.rod(steel, [.38, 1.0, s * .2], [.34, 1.14, s * .27], .006, 5)
    v.rod(black, [.335, 1.15, s * .27], [.355, 1.15, s * .27], .048, 16)
  }
  lathe(v, skin, [[.001, -.11], [.07, -.085], [.098, -.02], [.1, .05]], [.45, .93, 0], -Math.PI / 2)
  v.rod(steel, [.5, .93, 0], [.515, .93, 0], .104, 20)
  v.rod(finish('#e8e4cc', .1, .3), [.512, .93, 0], [.524, .93, 0], .088, 20)
  v.rod(black, [.34, .99, 0], [.41, .99, 0], .045, 14)
  guard(v, skin, front, R, .325, .25, 2.4)
  guard(v, skin, rear, R, .335, .55, 2.75)
  // Engine: finned barrel leaning forward, crankcase with its round covers, carburettor.
  v.box(engine, -.03, .31, 0, .3, .17, .17, .07)
  for (const s of [-1, 1]) v.rod(steel, [-.05, .31, s * .08], [-.05, .31, s * .112], .075, 20)
  for (let k = 0; k < 7; k++) v.box(engine, .09 + k * .016, .36 + k * .011, 0, .022, .12, .15, .008, -.95)
  v.box(engine, -.02, .42, 0, .09, .07, .08, .02)
  // Frame spine from the head down and back under the seat.
  v.rod(step ? skin : black, [.43, .84, 0], [.12, step ? .42 : .6, 0], .045, 12)
  v.rod(black, [.12, step ? .42 : .6, 0], [-.14, .44, 0], .04, 10)
  v.rod(black, [-.14, .44, 0], [-.62, .66, 0], .03, 8)
  if (step) {
    // Leg shields curve round in front of the rider, a floor under them and a deep pressed rear body.
    side(v, skin, [[.33, .83], [.45, .84], [.47, .7], [.36, .34], [.26, .28], [.24, .34], [.31, .6]], .34, .03)
    v.box(black, .13, .25, 0, .28, .03, .34, .012)
    side(v, skin, [[-.72, .66], [-.64, .52], [-.34, .34], [-.12, .36], [-.04, .5], [-.1, .7], [-.6, .72]], .2, .055)
    side(v, seat, [[-.58, .72], [-.1, .7], [-.05, .76], [-.14, .8], [-.48, .79], [-.6, .76]], .2, .04)
  } else {
    side(v, skin, [[-.04, .7], [.28, .72], [.39, .86], [.32, .93], [.08, .92], [-.08, .8]], .22, .07)
    v.rod(steel, [.16, .93, 0], [.16, .955, 0], .04, 14)
    side(v, seat, [[-.66, .72], [-.08, .72], [-.04, .8], [-.18, .83], [-.62, .81], [-.7, .77]], .21, .04)
    side(v, skin, [[-.42, .5], [-.1, .52], [-.08, .68], [-.46, .7]], .17, .04)
    side(v, skin, [[-.84, .7], [-.62, .68], [-.62, .75], [-.8, .77]], .13, .03)
  }
  // Carrier, tail lamp, plates, exhaust, pegs, kick start and chain case.
  for (const s of [-1, 1]) v.rod(steel, [-.56, .76, s * .1], [-.92, .78, s * .1], .011, 6)
  for (const x of [-.72, -.82, -.92]) v.rod(steel, [x, .777, -.1], [x, .777, .1], .009, 6)
  v.box(finish('#8f1d15', .2), -.87, .69, 0, .05, .065, .1, .016)
  plate(v, -.9, .59, 0, false, number)
  v.rod(steel, [.06, .25, .1], [-.3, .24, .13], .024, 10)
  v.rod(steel, [-.3, .24, .13], [-.86, .3, .13], .044, 14)
  v.rod(black, [-.86, .3, .13], [-.9, .305, .13], .026, 10)
  v.rod(black, [-.02, .26, -.2], [-.02, .26, .2], .012, 8)
  for (const s of [-1, 1]) v.rod(rubber(), [-.02, .26, s * .13], [-.02, .26, s * .22], .022, 8)
  v.rod(steel, [-.1, .34, .12], [-.2, .46, .17], .01, 6)
  v.rod(black, [-.08, .29, -.09], [rear, R, -.095], .032, 8)
  const body = v.done(1.85, .55, false)
  // Tipped onto the side stand, which reaches the ground.
  body.rotation.x = -.1
  const out = new T.Group(), stand = vehicle()
  stand.rod(black, [-.14, .28, -.08], [-.2, .008, -.24], .014, 8)
  stand.box(black, -.2, .007, -.245, .07, .014, .045, .004)
  // A scuffed open-face helmet left on the carrier, its chin strap hanging.
  const shell = new T.MeshStandardMaterial({ color: '#d8d2bc', roughness: .3, side: T.DoubleSide })
  const lid = new T.Mesh(new T.SphereGeometry(.125, 24, 12, 0, Math.PI * 2, 0, Math.PI * .56), shell)
  lid.position.set(-.8, .81, 0)
  lid.scale.set(1.1, .95, .95)
  lid.rotation.z = .12
  const trim = new T.Mesh(new T.TorusGeometry(.123, .008, 6, 28).rotateX(Math.PI / 2), new T.MeshStandardMaterial({ color: '#191816', roughness: .7 }))
  trim.position.set(0, -.023, 0)
  const stripe = new T.Mesh(new T.TorusGeometry(.126, .009, 5, 24, Math.PI), new T.MeshStandardMaterial({ color: '#7a241c', roughness: .35 }))
  const strap = new T.Mesh(new T.TorusGeometry(.055, .006, 5, 16, Math.PI), trim.material)
  strap.position.set(.02, -.03, .115)
  strap.rotation.z = Math.PI
  lid.add(trim, stripe, strap)
  body.add(lid)
  out.add(body, stand.done(1.9, .55))
  return out
}

function lathe(v: Vehicle, m: T.Material, profile: UV[], at: [number, number, number], rz: number) {
  v.add(new T.LatheGeometry(profile.map(([r, h]) => new T.Vector2(r, h)), 20), m, ...at, 0, 0, rz)
}

// A pressed panel: a side outline given thickness across the bike with soft edges.
function side(v: Vehicle, m: T.Material, points: UV[], width: number, bevel: number) {
  const s = new T.Shape(points.map(([x, y]) => new T.Vector2(x, y)))
  const inner = width - bevel * 1.2
  v.add(new T.ExtrudeGeometry(s, { depth: inner, bevelThickness: bevel * .6, bevelSize: bevel * .5, bevelOffset: -bevel * .5,
    bevelSegments: 3 }).translate(0, 0, -inner / 2), m)
}

function guard(v: Vehicle, m: T.Material, x: number, y: number, radius: number, from: number, to: number) {
  const g = new T.TorusGeometry(radius, .022, 6, 28, to - from).rotateZ(from)
  g.scale(1, 1, 3)
  v.add(g, m, x, y, 0)
}

function spoked(v: Vehicle, x: number, R: number) {
  v.add(new T.TorusGeometry(R - .045, .045, 10, 32), rubber(), x, R, 0)
  v.add(new T.TorusGeometry(R - .09, .012, 6, 32), chrome(), x, R, 0)
  v.rod(chrome(), [x, R, -.055], [x, R, .055], .05, 14)
  for (let k = 0; k < 18; k++) {
    const a = k * Math.PI / 9, lead = a + (k % 2 ? .5 : -.5), z = k % 2 ? .045 : -.045
    v.rod(chrome(), [x + Math.cos(lead) * .045, R + Math.sin(lead) * .045, z], [x + Math.cos(a) * (R - .095), R + Math.sin(a) * (R - .095), z * .1], .0032, 4)
  }
}

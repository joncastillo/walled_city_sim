import * as T from 'three'
import { random, rod, type XYZ } from '../../../../engine/objects'
import { tier } from '../../../../engine/quality'
import { canvasMap } from '../../../materials/canvas-map'
import { paintedMap } from '../../../materials/painted'

// A small screwed brass gate valve on a pipe that runs along z, in metres, with its centre at the origin:
// hexagon ends, a swollen body, bonnet, gland nut, spindle and a painted cast handwheel. It has wept for years,
// so lime has crusted under it and a drop hangs from the longest tail. A stamped brass tag hangs on a wire.
export type GateValve = {
  radius: number   // the pipe's radius
  turn: number     // where the stem points, as an angle about z from straight up
  wheel: string    // the handwheel's paint
  number?: string  // stamped on the tag; no tag where none is given
  tag?: 1 | -1     // which end of the body the tag hangs at
  dry?: boolean    // no lime or drop, where something hangs close under it
  seed: number
}

const low = () => tier === 'low'
const around = () => low() ? 12 : 28

export function gateValve({ radius, turn, wheel, number, tag = 1, dry, seed }: GateValve) {
  const g = new T.Group(), r = random(seed)
  const brass = brassSkin(), paint = wheelPaint(wheel)
  // Body: a lathed shell along the pipe, necked between the hexagon ends and the middle.
  const R = radius
  const shell = lathe(g, [[R * 1.12, -.05], [R * 1.14, -.04], [R * 1.3, -.03], [R * 1.52, -.016], [R * 1.56, 0],
    [R * 1.52, .016], [R * 1.3, .03], [R * 1.14, .04], [R * 1.12, .05]], brass)
  shell.rotation.x = Math.PI / 2
  for (const s of [-1, 1]) {
    rod(g, [0, 0, s * .046], [0, 0, s * .07], R * 1.36, brass, 6)
    // The bright lip of each hexagon and the thread left showing past it.
    rod(g, [0, 0, s * .07], [0, 0, s * .074], R * 1.2, brass, 20)
    for (let k = 0; k < 3; k++) ring(g, [0, 0, s * (.078 + k * .0045)], R * 1.02, .0017, brass)
  }

  // Everything on the stem is built upward and then turned to where a hand can reach it.
  const stem = new T.Group()
  stem.rotation.z = turn
  g.add(stem)
  const top = R * 1.45, wide = .02 + R * .22
  rod(stem, [0, R * .5, 0], [0, top + .008, 0], wide * 1.12, brass, 20)
  rod(stem, [0, top + .008, 0], [0, top + .022, 0], wide * 1.28, brass, 6)
  lathe(stem, [[wide, top + .022], [wide * .86, top + .032], [wide * .6, top + .037], [wide * .5, top + .04]], brass)
  rod(stem, [0, top + .038, 0], [0, top + .05, 0], wide * .62, brass, 6)
  ring(stem, [0, top + .051, 0], wide * .42, .0022, verdigris()).rotation.x = Math.PI / 2
  rod(stem, [0, top + .048, 0], [0, top + .084, 0], .0062, brass, 10)

  // The handwheel: a round rim, four dished spokes, a boss and the nut that holds it on.
  const wheelAt = top + .07, rim = .03 + R * .38
  const hand = new T.Group()
  hand.position.y = wheelAt
  hand.rotation.y = r() * Math.PI
  stem.add(hand)
  const hoop = new T.Mesh(new T.TorusGeometry(rim, .0064, low() ? 6 : 10, around() + 12), paint)
  hoop.rotation.x = Math.PI / 2
  hoop.position.y = .006
  hand.add(hoop)
  for (let k = 0; k < 4; k++) {
    const a = k * Math.PI / 2, c = Math.cos(a), s = Math.sin(a)
    const path = new T.CatmullRomCurve3([.008, rim * .45, rim * .75, rim].map((d, i) =>
      new T.Vector3(c * d, [0, -.004, 0, .006][i], s * d)))
    hand.add(new T.Mesh(new T.TubeGeometry(path, low() ? 4 : 10, .0042, low() ? 5 : 8), paint))
  }
  lathe(hand, [[.0001, -.009], [.012, -.008], [.014, 0], [.011, .006], [.0001, .007]], paint)
  rod(hand, [0, .006, 0], [0, .013, 0], .0085, brass, 6)

  if (!dry) crust(g, R, r)
  if (number) brassTag(g, R, tag * .128, number, r)
  return g
}

// Lime left by the weep: a ragged collar under the joint, nodules, tails of different lengths and the drop.
function crust(g: T.Group, R: number, r: () => number) {
  const lime = limeSkin(), at = (r() < .5 ? -1 : 1) * .056, under = -R * 1.3
  // Nodules bed into the underside of the hexagon and creep along the body.
  for (let k = 0; k < (low() ? 12 : 30); k++) {
    const a = -Math.PI / 2 + (r() - .5) * 1.7, z = at + (r() - .5) * (r() - .5) * .11
    const depth = R * (Math.abs(z) > .044 ? 1.24 : 1.42), size = .0035 + r() ** 2 * .0075
    lump(g, [Math.cos(a) * depth, Math.sin(a) * depth, z], [size, size * (.45 + r() * .4), size * (1 + r() * .5)], lime, r)
  }
  let lowest: XYZ = [0, under, at]
  for (const [dx, dz, long] of [[.002, 0, .036], [-.008, .012, .019], [.009, -.011, .013], [-.003, -.019, .008]]) {
    const length = long * (.75 + r() * .5), wide = .0028 + length * .09, z = at + dz
    const tail = lathe(g, [[.0001, -length], [wide * .3, -length * .86], [wide * .42, -length * .6], [wide * .7, -length * .42],
      [wide * .66, -length * .28], [wide, -length * .12], [wide * 1.5, .004]], lime, low() ? 6 : 10)
    tail.position.set(dx, under, z)
    if (under - length < lowest[1]) lowest = [dx, under - length, z]
  }
  const drop = lathe(g, [[.0001, -.0165], [.0036, -.0152], [.0054, -.0118], [.0048, -.0078], [.0026, -.004],
    [.0011, -.0012], [.0001, .001]], water(), low() ? 8 : 16)
  drop.position.set(...lowest)
}

// A round brass check stamped with its number, hung from a turn of tie wire round the pipe.
function brassTag(g: T.Group, R: number, z: number, number: string, r: () => number) {
  const tie = wireSkin()
  ring(g, [0, 0, z], R + .0022, .0014, tie)
  const hang = -R - .034, x = .006 + r() * .008, size = .023
  const path = new T.CatmullRomCurve3([[R * .25, -R * .98, z], [x, -R - .007, z + .002], [x, hang + size * .72, z]]
    .map(p => new T.Vector3(...p as XYZ)))
  g.add(new T.Mesh(new T.TubeGeometry(path, 8, .0012, 5), tie))
  const disc = new T.Group()
  disc.position.set(x, hang, z)
  // Turned toward the lane and tipped down to the walker, each one swung a little differently.
  disc.rotation.set((r() - .5) * .3, (r() - .5) * .5, -.22)
  g.add(disc)
  rod(disc, [-.0013, 0, 0], [.0011, 0, 0], size, brassSkin(), around())
  const face = new T.Mesh(new T.CircleGeometry(size * .97, around()), tagFace(number))
  face.rotation.y = Math.PI / 2
  face.position.x = .0015
  disc.add(face)
}

function lathe(o: T.Object3D, profile: [number, number][], material: T.Material, sides = around()) {
  const mesh = new T.Mesh(new T.LatheGeometry(profile.map(([x, y]) => new T.Vector2(x, y)), sides), material)
  o.add(mesh)
  return mesh
}
// A torus round the z axis.
function ring(o: T.Object3D, at: XYZ, radius: number, thick: number, material: T.Material) {
  const mesh = new T.Mesh(new T.TorusGeometry(radius, thick, low() ? 4 : 6, around()), material)
  mesh.position.set(...at)
  o.add(mesh)
  return mesh
}
function lump(o: T.Object3D, at: XYZ, size: XYZ, material: T.Material, r: () => number) {
  const geometry = new T.SphereGeometry(1, low() ? 6 : 9, low() ? 4 : 7)
  const points = geometry.attributes.position, a = r() * 6, b = r() * 6
  for (let i = 0; i < points.count; i++) {
    const x = points.getX(i), y = points.getY(i), z = points.getZ(i)
    // By position, so the seam of the sphere stays closed.
    const k = 1 + .32 * Math.sin(x * 5 + a) * Math.sin(y * 6 + b) + .18 * Math.sin(z * 9 + a + b)
    points.setXYZ(i, x * k, y * k, z * k)
  }
  geometry.computeVertexNormals()
  const mesh = new T.Mesh(geometry, material)
  mesh.position.set(...at)
  mesh.scale.set(...size)
  o.add(mesh)
}

// One material for each finish, so every valve joins the same draw. A little self-light keeps the colour
// readable under the dark soffit.
const made = new Map<string, T.MeshStandardMaterial>()
function once(key: string, make: () => T.MeshStandardMaterial) {
  if (!made.has(key)) made.set(key, make())
  return made.get(key)!
}
function mottled(seed: number, base: string, blots: [color: string, count: number, size: number][]) {
  return canvasMap(256, 256, c => {
    const r = random(seed)
    c.fillStyle = base
    c.fillRect(0, 0, 256, 256)
    for (const [color, count, size] of blots) {
      c.fillStyle = color
      for (let i = 0; i < count; i++) {
        c.beginPath()
        c.ellipse(r() * 256, r() * 256, size * (.3 + r()), size * (.3 + r() * .7), r() * 3, 0, 7)
        c.fill()
      }
    }
  })
}
// Dull yellow metal, browned by tarnish, rubbed bright in flecks and green where water has sat.
const brassSkin = () => once('brass', () => {
  const map = mottled(311, '#836a39', [['rgba(52,36,16,.3)', 90, 15], ['rgba(40,28,14,.4)', 260, 4],
    ['rgba(196,166,96,.4)', 160, 2.5], ['rgba(78,128,104,.55)', 46, 6], ['rgba(150,184,160,.5)', 130, 1.6]])
  return new T.MeshStandardMaterial({ map, bumpMap: map, bumpScale: .8, roughness: .42, metalness: .7,
    emissive: '#ffffff', emissiveMap: map, emissiveIntensity: .06 })
})
// Old gloss on cast iron, chipped to rust.
const wheelPaint = (color: string) => once('wheel ' + color, () => {
  const map = mottled(337, color, [['rgba(20,14,10,.22)', 70, 17], ['rgba(230,214,190,.12)', 90, 8],
    ['#5c3018', 80, 5], ['#8a5328', 120, 2.2], ['#2b1a10', 90, 1.6]])
  return new T.MeshStandardMaterial({ map, bumpMap: paintedMap('wornenamel', 'color'), bumpScale: 1.5, roughness: .48,
    metalness: .3, emissive: '#ffffff', emissiveMap: map, emissiveIntensity: .07 })
})
const limeSkin = () => once('lime', () => {
  const map = mottled(353, '#b4ae99', [['rgba(232,229,214,.65)', 260, 5], ['rgba(108,94,70,.32)', 180, 6],
    ['rgba(142,82,36,.45)', 40, 9], ['rgba(74,66,50,.45)', 380, 1.4]])
  return new T.MeshStandardMaterial({ map, bumpMap: map, bumpScale: 2.5, roughness: .9,
    emissive: '#ffffff', emissiveMap: map, emissiveIntensity: .07 })
})
const verdigris = () => once('verdigris', () => new T.MeshStandardMaterial({ color: '#5f8a72', roughness: .85 }))
const wireSkin = () => once('wire', () => new T.MeshStandardMaterial({ color: '#8d877a', roughness: .45, metalness: .7 }))
const water = () => once('water', () => new T.MeshStandardMaterial({ color: '#c4d2d0', roughness: .03, metalness: .25,
  transparent: true, opacity: .62, depthWrite: false, envMapIntensity: 1.6, emissive: '#5a6664', emissiveIntensity: .12 }))
const tagFace = (number: string) => once('tag ' + number, () => {
  const map = canvasMap(128, 128, c => {
    const r = random(Number(number) + 379)
    c.fillStyle = '#b08f4a'; c.fillRect(0, 0, 128, 128)
    for (let i = 0; i < 220; i++) { c.fillStyle = i % 3 ? 'rgba(74,50,20,.28)' : 'rgba(226,200,134,.3)'; c.fillRect(r() * 128, r() * 128, 1 + r() * 7, 1 + r() * 2) }
    c.strokeStyle = 'rgba(50,34,12,.8)'; c.lineWidth = 3; c.beginPath(); c.arc(64, 64, 55, 0, 7); c.stroke()
    // The hole the wire passes through.
    c.fillStyle = '#1b130a'; c.beginPath(); c.arc(64, 19, 6, 0, 7); c.fill()
    // Struck figures: a light edge under a dark cut.
    c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = 'bold 54px Arial'
    c.fillStyle = 'rgba(238,218,160,.85)'; c.fillText(number, 65.5, 74)
    c.fillStyle = '#2a1c0a'; c.fillText(number, 64, 72)
  })
  return new T.MeshStandardMaterial({ map, bumpMap: map, roughness: .38, metalness: .55,
    emissive: '#ffffff', emissiveMap: map, emissiveIntensity: .08 })
})

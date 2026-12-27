import * as T from 'three'
import { box, random, rod, wire } from '../../../../engine/objects'
import { canvasMap } from '../../../materials/canvas-map'
import { contactShadow } from '../../vehicles/contact-shadow'

// A pavement eating place (U22-04): a folding table under checked oilcloth, folding stools, an enamel kettle,
// chopsticks in a holder, bowls, sauce bottles and a paper menu. Metres, on y 0, long side along X.
const made = new Map<string, T.Material>()
function mat(key: string, make: () => T.Material) {
  let m = made.get(key)
  if (!m) made.set(key, m = make())
  return m
}
const std = (color: string, roughness = .7, metalness = 0) => mat(color + roughness,
  () => new T.MeshStandardMaterial({ color, roughness, metalness }))

const oilcloth = (ground: string, check: string) => mat('cloth' + check, () => new T.MeshStandardMaterial({ roughness: .38,
  map: canvasMap(512, 320, c => {
    const r = random(211)
    c.fillStyle = ground; c.fillRect(0, 0, 512, 320)
    c.fillStyle = check
    for (let x = 0; x < 512; x += 32) c.fillRect(x, 0, 16, 320)
    for (let y = 0; y < 320; y += 32) c.fillRect(0, y, 512, 16)
    for (let i = 0; i < 26; i++) {
      c.strokeStyle = 'rgba(92,64,26,.3)'; c.lineWidth = 2
      c.beginPath(); c.arc(r() * 512, r() * 320, 8 + r() * 14, 0, 2 + r() * 4.2); c.stroke()
    }
    for (let i = 0; i < 1600; i++) { c.fillStyle = 'rgba(70,54,30,.2)'; c.fillRect(r() * 512, r() * 320, 1 + r() * 3, 1 + r() * 2) }
  }) }))

function lathe(g: T.Object3D, m: T.Material, profile: [number, number][], x: number, y: number, z: number) {
  const o = new T.Mesh(new T.LatheGeometry(profile.map(([r, h]) => new T.Vector2(r, h)), 24), m)
  o.position.set(x, y, z)
  g.add(o)
}
function bowl(g: T.Object3D, x: number, y: number, z: number) {
  const china = mat('china', () => new T.MeshStandardMaterial({ color: '#dfdccf', roughness: .2, side: T.DoubleSide }))
  lathe(g, china, [[.001, .008], [.026, .006], [.03, 0], [.036, .004], [.05, .02], [.066, .055], [.062, .056], [.047, .024], [.001, .016]], x, y, z)
  const ring = new T.Mesh(new T.TorusGeometry(.0645, .0022, 5, 28), std('#2f5a86', .25))
  ring.rotation.x = Math.PI / 2
  ring.position.set(x, y + .051, z)
  g.add(ring)
}

function stool(g: T.Group, x: number, z: number, yaw: number, seat: string) {
  const s = new T.Group(), tin = std('#8a8d86', .45, .7), h = .44
  for (const side of [-1, 1]) {
    rod(s, [-.13, .012, side * .12], [.11, h - .02, side * .12], .012, tin, 8)
    rod(s, [.13, .012, side * .105], [-.11, h - .02, side * .105], .012, tin, 8)
    for (const end of [-.13, .13]) box(s, [end, .01, side * (end < 0 ? .12 : .105)], [.035, .02, .03], std('#1d1c1a', .9))
  }
  rod(s, [-.1, .06, -.12], [-.1, .06, .12], .008, tin, 6)
  rod(s, [0, h / 2 + .002, -.13], [0, h / 2 + .002, .13], .008, tin, 6)
  const top = new T.Mesh(new T.CylinderGeometry(.155, .148, .036, 28), std(seat, .55))
  top.position.y = h
  const rim = new T.Mesh(new T.TorusGeometry(.152, .009, 6, 32), tin)
  rim.rotation.x = Math.PI / 2
  rim.position.y = h - .012
  s.add(top, rim)
  s.position.set(x, 0, z)
  s.rotation.y = yaw
  g.add(s)
}

export function diningTable(seed: number) {
  const g = new T.Group(), r = random(seed), W = 1.3, D = .68, H = .72
  const tin = std('#777a73', .45, .7)
  box(g, [0, H - .03, 0], [W, .045, D], std('#6c5138', .85))
  const cloth = oilcloth('#d8d2bc', seed % 2 ? '#a4463a' : '#3f6b62')
  box(g, [0, H - .004, 0], [W + .012, .01, D + .012], cloth)
  // The cloth's skirt, hanging unevenly on all four sides.
  for (const [x, z, w, yaw] of [[0, D / 2 + .008, W + .016, 0], [0, -D / 2 - .008, W + .016, Math.PI], [W / 2 + .008, 0, D + .016, Math.PI / 2], [-W / 2 - .008, 0, D + .016, -Math.PI / 2]]) {
    const flap = new T.PlaneGeometry(w, .13, 20, 3), p = flap.attributes.position
    for (let i = 0; i < p.count; i++) {
      const down = (.065 - p.getY(i)) / .13
      p.setZ(i, down * down * (.012 + .014 * Math.sin(p.getX(i) * 29 + seed)))
    }
    flap.computeVertexNormals()
    const skirt = new T.Mesh(flap, cloth)
    skirt.position.set(x, H - .065, z)
    skirt.rotation.y = yaw
    g.add(skirt)
  }
  for (const x of [-W / 2 + .14, W / 2 - .14]) for (const s of [-1, 1]) {
    rod(g, [x, .012, s * (D / 2 - .06)], [x, H - .05, -s * (D / 2 - .1)], .016, tin, 8)
    box(g, [x, .01, s * (D / 2 - .06)], [.045, .02, .045], std('#1d1c1a', .9))
  }
  for (const s of [-1, 1]) rod(g, [-W / 2 + .14, .2, s * .15], [W / 2 - .14, .2, s * .15], .009, tin, 6)
  // Kettle: a squat enamel belly, a lid with a knob, a spout and a bail handle.
  const enamel = std(seed % 2 ? '#c7c9c2' : '#6f93a0', .22, .1), kx = -.38, kz = -.08
  lathe(g, enamel, [[.001, 0], [.085, .002], [.105, .04], [.1, .11], [.07, .15], [.045, .16], [.04, .172], [.001, .18]], kx, H, kz)
  lathe(g, std('#22262a', .4), [[.001, 0], [.012, .004], [.014, .022], [.001, .03]], kx, H + .175, kz)
  wire(g, [[kx + .09, H + .06, kz], [kx + .15, H + .11, kz], [kx + .185, H + .165, kz]], .014, enamel)
  wire(g, [[kx - .07, H + .14, kz], [kx - .045, H + .235, kz], [kx + .045, H + .235, kz], [kx + .07, H + .14, kz]], .0055, '#2d2c28')
  // Chopsticks standing in a bamboo holder.
  lathe(g, std('#a88a4e', .65), [[.001, 0], [.04, 0], [.042, .11], [.037, .11], [.036, .01], [.001, .01]], -.05, H, .02)
  for (let k = 0; k < 14; k++) {
    const a = r() * 6.28, d = r() * .022
    rod(g, [-.05 + Math.cos(a) * d * .5, H + .012, .02 + Math.sin(a) * d * .5], [-.05 + Math.cos(a) * d * 1.9, H + .22 + r() * .02, .02 + Math.sin(a) * d * 1.9], .0032, std(k % 3 ? '#b99b62' : '#8a3326', .5), 5)
  }
  for (const [x, z] of [[.2, .17], [.43, -.14], [-.22, .2], [.1, -.2]]) if (r() < .85) {
    bowl(g, x, H, z)
    for (const s of [-1, 1]) rod(g, [x + .08 + s * .007, H + .008, z - .1], [x + .09 + s * .009, H + .008, z + .11], .0032, std('#b99b62', .5), 5)
  }
  for (const [x, c] of [[.04, '#3a170e'], [.12, '#8e2a16']] as const) {
    lathe(g, std(c, .15), [[.001, 0], [.024, 0], [.026, .09], [.011, .12], [.01, .14], [.001, .14]], x, H, -.04)
    lathe(g, std('#b3271a', .4), [[.001, 0], [.012, 0], [.012, .016], [.001, .018]], x, H + .138, -.04)
  }
  const seats = ['#8a3b2c', '#2f5f74', '#7a6a45']
  stool(g, -.38, .58, r() * 6, seats[0])
  stool(g, .3, .6 + r() * .08, r() * 6, seats[1])
  stool(g, .82 + r() * .05, .02, r() * 6, seats[2])
  stool(g, -.05, -.55, r() * 6, seats[(seed + 1) % 3])
  g.add(contactShadow(1.7, 1.0))
  return g
}

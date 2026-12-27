import * as T from 'three'
import { box, random, rod, wire, type XYZ } from '../../../../engine/objects'
import { aged } from '../../../materials/oxidation'
import { reclaimed } from '../../../materials/reclaimed'

// What a hawker keeps about the table. Each builder returns a group in the stall's frame (market-stall/index.ts)
// or about its own origin on the floor. Metres, customers at -Z.
const matte = (color: string, roughness = .7, metalness = 0) => new T.MeshStandardMaterial({ color, roughness, metalness })
const lathe = (profile: number[][], material: T.Material, sides = 24) =>
  new T.Mesh(new T.LatheGeometry(profile.map(([r, y]) => new T.Vector2(r, y)), sides), material)

// A steelyard balance hung from the awning frame: brass pan on three cords, notched beam and sliding weight.
export function handBalance(x: number, top: number, z: number) {
  const g = new T.Group(), brass = matte('#b08a3a', .32, .85), cord = matte('#4a3a28', .9), wood = matte('#6a4522', .55)
  const beam = top - .28
  wire(g, [[x, top, z], [x + .004, top - .14, z], [x, beam, z]], .003, cord)
  rod(g, [x - .09, beam, z], [x + .27, beam + .012, z], .0065, wood, 8)
  for (let i = 0; i < 14; i++) rod(g, [x + .02 + i * .016, beam + .001, z - .0068], [x + .02 + i * .016, beam + .012, z - .0068], .0011, brass, 4)
  wire(g, [[x + .19, beam + .012, z], [x + .19, beam - .1, z]], .0018, cord)
  const weight = lathe([[0, 0], [.022, .004], [.026, .03], [.014, .045], [.006, .052]], aged('#4a4238'), 14)
  weight.position.set(x + .19, beam - .15, z)
  g.add(weight)
  const pan = beam - .42, hook: XYZ = [x - .075, beam - .02, z]
  const dish = lathe([[0, 0], [.07, .004], [.11, .022], [.122, .036], [.116, .036], [.104, .025], [.065, .01], [0, .008]], brass)
  dish.position.set(x - .075, pan, z)
  g.add(dish)
  for (let i = 0; i < 3; i++) {
    const a = i / 3 * Math.PI * 2 + .5
    wire(g, [hook, [x - .075 + Math.cos(a) * .116, pan + .036, z + Math.sin(a) * .116]], .0018, cord)
  }
  return g
}

// A bare bulb under an enamel shade on its flex, clipped to the awning rail.
export function stallLamp(x: number, top: number, z: number) {
  const g = new T.Group(), green = matte('#2e4c3c', .28, .3), white = matte('#e6e0ca', .3)
  wire(g, [[x, top, z], [x + .015, top - .12, z - .006], [x, top - .2, z]], .004, '#1a1814')
  const shade = lathe([[.012, .075], [.035, .07], [.06, .045], [.125, .006], [.13, 0]], green)
  const lining = lathe([[.128, .001], [.122, .006], [.058, .04], [.012, .068]], white)
  shade.position.set(x, top - .272, z)
  lining.position.copy(shade.position)
  g.add(shade, lining)
  rod(g, [x, top - .197, z], [x, top - .235, z], .018, aged('#3a342a'), 10)
  const bulb = new T.Mesh(new T.SphereGeometry(.032, 14, 10), new T.MeshBasicMaterial({ color: '#f2e6c4', userData: { lamp: true } }))
  bulb.position.set(x, top - .265, z)
  g.add(bulb)
  return g
}

// A low round stool, its seat worn pale in the middle.
export function stool(seed: number) {
  const g = new T.Group(), r = random(seed * 17 + 2)
  const seat = lathe([[0, .026], [.142, .026], [.152, .018], [.152, .006], [.144, 0], [0, 0]], reclaimed(seed))
  seat.position.y = .4
  g.add(seat)
  const patch = new T.Mesh(new T.CircleGeometry(.045 + r() * .015, 20), matte('#6e5334', .4))
  patch.rotation.x = -Math.PI / 2
  patch.position.set(r() * .03, .4265, r() * .03)
  g.add(patch)
  const feet: XYZ[] = []
  for (let i = 0; i < 4; i++) {
    const a = i * Math.PI / 2 + .6, c = Math.cos(a), s = Math.sin(a)
    rod(g, [c * .155, 0, s * .155], [c * .095, .41, s * .095], .017, reclaimed(seed + 1), 10)
    feet.push([c * .132, .14, s * .132])
  }
  for (let i = 0; i < 4; i++) rod(g, feet[i], feet[(i + 1) % 4], .008, reclaimed(seed + 2), 8)
  return g
}

// The takings: a dented biscuit tin with coins, an abacus and an enamel mug, laid along the back of the table.
export function counterThings(seed: number) {
  const g = new T.Group(), r = random(seed * 71 + 5), tin = aged('#8a2e22'), frame = matte('#4a2614', .45)
  box(g, [-.3, .008, 0], [.17, .016, .12], tin)
  for (const s of [-1, 1]) { box(g, [-.3, .048, s * .056], [.17, .064, .008], tin); box(g, [-.3 + s * .081, .048, 0], [.008, .064, .104], tin) }
  const gold = matte('#a8843c', .35, .85), silver = matte('#a8a8a0', .35, .85)
  for (let i = 0; i < 24; i++) rod(g, [-.36 + r() * .12, .016 + i * .0007, -.038 + r() * .076], [-.36 + r() * .12, .019 + i * .0007, -.038 + r() * .076], .011, i % 3 ? silver : gold, 10)
  for (const s of [-1, 1]) { box(g, [0, .012, s * .055], [.25, .018, .012], frame); box(g, [s * .12, .012, 0], [.012, .018, .098], frame) }
  box(g, [0, .012, -.022], [.228, .012, .006], frame)
  const bead = new T.SphereGeometry(.0085, 10, 6), dark = matte('#2a1710', .3)
  for (let c = 0; c < 11; c++) {
    const x = -.1 + c * .02
    rod(g, [x, .012, -.052], [x, .012, .052], .0016, gold, 5)
    for (const at of [-.043, c % 3 ? -.033 : -.012, .004, .016, .028, c % 2 ? .04 : .046]) {
      const piece = new T.Mesh(bead, dark)
      piece.scale.z = .62; piece.position.set(x, .012, at)
      g.add(piece)
    }
  }
  const mug = lathe([[0, 0], [.038, 0], [.042, .085], [.0395, .087], [.036, .012], [0, .01]], matte('#e4e0d2', .25))
  mug.position.set(.24, 0, .005)
  const rim = new T.Mesh(new T.TorusGeometry(.0408, .0028, 6, 24), matte('#1f3a66', .3))
  rim.rotation.x = Math.PI / 2; rim.position.set(.24, .086, .005)
  const handle = new T.Mesh(new T.TorusGeometry(.022, .006, 8, 16, Math.PI * 1.2), matte('#e4e0d2', .25))
  handle.rotation.z = -Math.PI * .6; handle.position.set(.278, .046, .005)
  g.add(mug, rim, handle)
  return g
}

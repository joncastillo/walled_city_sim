// A treadle sewing machine on its iron stand, base at the origin, its worker sitting on the +Z side.
import * as T from 'three'
import { random } from '../../../../engine/objects'
import { flat, Parts, type XYZ } from '../../props/parts'
import { bench, print } from './finishes'
import { head } from './head'
import { stand } from './stand'

// The cloth in work: flat on the bed under the needle, then over the front edge to hang in folds.
function work() {
  const shape = new T.PlaneGeometry(.3, .56, 24, 40), at = shape.attributes.position, uv = shape.attributes.uv
  for (let i = 0; i < at.count; i++) {
    const x = at.getX(i), y = at.getY(i), over = Math.max(0, -y - .11)
    const rumple = .006 * Math.sin(x * 55 + y * 24) + .004 * Math.sin(y * 61 - x * 13)
    const falls = Math.min(1, over / .08)
    at.setXYZ(i, x * (1 + over * .35) + .012 * Math.sin(y * 30), .794 + Math.abs(rumple) * (1 - falls) - falls * over * .98 - .012 * falls,
      .1 - y - falls * (over * .85 - .02) + Math.sin(x * 48 + 1) * .022 * falls)
    uv.setXY(i, x / .24, y / .24)
  }
  shape.computeVertexNormals()
  return shape
}

export function sewingMachine(wood: T.Material | string = '#6e4527', seed = 1) {
  const p = new Parts(), r = random(seed * 331 + 7)
  const top = typeof wood === 'string' ? bench(wood) : wood
  const brass = flat('#a88c4a', .3, .75), steel = flat('#c4c6be', .22, .8)
  // Table with a moulded edge, brass rule along the front, and two drawers under the right hand end.
  p.box(top, [.84, .036, .44], [0, .742, 0], .012)
  p.box(top, [.8, .02, .4], [0, .716, 0], .004)
  p.box(brass, [.4, .0015, .016], [-.1, .7606, .196], .0005)
  for (let i = 0; i <= 40; i++) p.box(flat('#3a2a14'), [.001, .0004, i % 5 ? .006 : .011], [-.3 + i * .01, .7616, .199], .0001)
  for (const y of [.674, .622]) {
    p.box(top, [.22, .048, .33], [.245, y, 0], .005)
    p.box(top, [.206, .036, .008], [.245, y, .168], .003)
    p.ball(brass, [.022, .022, .022], [.245, y, .182], 10)
  }
  stand(p)
  head(p)

  // Shelf under the top with cut pieces folded, each pile its own cottons.
  p.box(top, [.66, .022, .3], [0, .36, -.06], .004)
  const cottons = [print('flower', '#e6dcc2', '#b03a2c'), print('check', '#d8d4c4', '#2f5a86'), print('plain', '#9a8f70', '#5a5040'),
    print('stripe', '#cfc8b4', '#3f6a58'), print('flower', '#7f9ab0', '#e8e2d0')]
  for (const [x, n] of [[-.2, 4], [.07, 3]] as const) {
    let y = .372
    for (let i = 0; i < n; i++) {
      const cloth = cottons[(i + n + seed) % cottons.length], w = .22 - i * .012 - r() * .012, high = .022 + r() * .014
      const at: XYZ = [x + (r() - .5) * .016, y + high / 2, -.06 + (r() - .5) * .024]
      p.box(cloth, [w, high, .22], at, high * .45)
      // The turned fold showing along the front.
      p.box(cloth, [w - .012, high * .3, .012], [at[0], at[1] + high * .18, at[2] + .112], .003)
      y += high
    }
  }
  // Work in hand, with the seam being sewn and the pins left to reach.
  const fed = cottons[(seed + 1) % 2]
  p.add(fed, work(), [-.2, 0, -.06])
  for (let i = 0; i < 12; i++) p.box(flat('#efeade'), [.0016, .0006, .006], [-.186, .8, -.03 + i * .014], .0002)
  for (let i = 0; i < 5; i++) {
    const x = -.31 + r() * .06, z = .0 + i * .024
    p.bar(steel, [x, .802, z], [x + .028, .803, z + .006], .0007, .0004, 4)
    p.ball(flat(['#b8342a', '#d8d2c0', '#2f5a86'][i % 3], .3), [.005, .005, .005], [x, .803, z], 6)
  }
  // On the table: tailor's shears, a pincushion, a tape measure trailing over the edge and a tin of buttons.
  const black = flat('#1d1b18', .35, .4)
  for (const s of [-1, 1]) {
    p.add(black, new T.TorusGeometry(.017, .004, 8, 20).rotateX(Math.PI / 2).scale(1, 1, 1.3), [.33 + s * .022, .764, .14])
    p.bar(black, [.33 + s * .018, .764, .118], [.33, .766, .08], .0045)
    p.bar(steel, [.33, .766, .08], [.33 - s * .012, .764, -.005], .0042, .001)
  }
  p.ball(brass, [.008, .006, .008], [.33, .769, .08], 8)
  p.ball(flat('#a02c26', .9), [.064, .044, .064], [.35, .782, -.14], 16)
  for (let i = 0; i < 9; i++) {
    const a = i * 2.4, out = .006 + (i % 3) * .008, x = .35 + Math.cos(a) * out, z = -.14 + Math.sin(a) * out
    p.bar(steel, [x, .8, z], [x + Math.cos(a) * .008, .822, z + Math.sin(a) * .008], .0006, .0006, 4)
    p.ball(flat(['#e8e2d0', '#2f5a86', '#d8a52e'][i % 3], .3), [.006, .006, .006], [x + Math.cos(a) * .008, .823, z + Math.sin(a) * .008], 6)
  }
  p.turned(flat('#3f6a58', .35, .6), [[0, 0], [.036, 0], [.036, .032], [.033, .032], [.033, .006], [0, .006]], [.24, .761, -.15])
  for (let i = 0; i < 16; i++) p.ball(flat(['#e8e2d0', '#1f1c18', '#8a5a30', '#b8342a'][i % 4], .3), [.012, .005, .012], [.24 + (r() - .5) * .046, .77 + r() * .008, -.15 + (r() - .5) * .046], 8)
  const tape: XYZ[] = [[.18, .764, .06], [.12, .764, .14], [.19, .765, .19], [.14, .763, .222], [.13, .69, .232], [.15, .56, .228], [.135, .47, .232]]
  p.cord(flat('#d9bc52', .6), tape, .0028)
  return p.group()
}

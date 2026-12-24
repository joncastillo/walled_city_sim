// The trimming wheel of a scrubbing brush works: a belt driven wheel set with stiff fibre, under a folded tin hood,
// on a heavy timber stand with its motor below. Back at z = 0, floor at y = 0, .56 wide, .42 deep and .89 high, so
// it stands under a .9 m window sill. Inferred: the section drawing labels the works but shows no machine close up.
import * as T from 'three'
import { parts, type Parts, type XYZ } from './kit'

const axle = { y: .72, z: .22 }, motor = { y: .3, z: .21 }, pulleyX = .19, wheelX = -.14

function stand({ box, rod }: Parts) {
  // Four legs splayed a little, a thick top and a low shelf, each rail stopping at the legs' inner faces.
  for (const x of [-1, 1]) for (const z of [-1, 1]) {
    box('plank', [.055, .61, .055], [x * .2, .305, .21 + z * .13], [-z * .03, 0, x * .045], .006)
    box('iron', [.062, .012, .062], [x * .214, .007, .21 + z * .139])
  }
  for (const [x, z] of [[-.1, .07], [-.1, .19], [-.1, .31]]) box('plank', [.3, .034, .112], [x + .1, .626, z + .02], [0, 0, 0], .006)
  for (const x of [-.2, .2]) box('darkwood', [.03, .05, .215], [x, .2, .21])
  for (const z of [.105, .175, .245, .315]) box('plank', [.366, .02, .064], [0, .235, z], [0, .012, 0])
  box('darkwood', [.345, .045, .02], [0, .555, .082])
  for (const x of [-.19, .19]) for (const z of [.07, .21, .35]) rod('iron', [x, .643, z], [x, .647, z], .007, 8)
}

// A plain induction motor on the shelf, its shaft along x.
function drive({ box, rod, tube }: Parts) {
  const { y, z } = motor
  box('iron', [.19, .016, .14], [-.01, .253, z])
  rod('green', [-.095, y + .012, z], [.075, y + .012, z], .058, 20)
  for (let i = 0; i < 12; i++) {
    const a = i / 12 * Math.PI * 2
    box('green', [.14, .007, .012], [-.01, y + .012 + Math.sin(a) * .06, z + Math.cos(a) * .06], [-a, 0, 0])
  }
  rod('iron', [-.12, y + .012, z], [-.095, y + .012, z], .052, 20)
  rod('iron', [.075, y + .012, z], [.096, y + .012, z], .046, 20)
  rod('steel', [.096, y + .012, z], [pulleyX + .02, y + .012, z], .011, 10)
  rod('iron', [pulleyX - .017, y + .012, z], [pulleyX + .017, y + .012, z], .042, 24)
  box('black', [.07, .032, .05], [-.02, y + .086, z])
  tube('black', [[-.05, y + .09, z], [-.12, y + .11, z - .05], [-.17, .28, .09], [-.2, .06, .045], [-.28, .012, .05], [-.3, .011, .012]], .006)
}

// The flat leather belt over both pulleys, with its laced joint.
function belt({ add, box }: Parts) {
  const low = { y: motor.y + .012, z: motor.z, r: .045 }, high = { y: axle.y, z: axle.z, r: .061 }
  const path: [number, number][] = []
  for (let i = 0; i <= 10; i++) { const a = i / 10 * Math.PI; path.push([high.z + Math.cos(a) * high.r, high.y + Math.sin(a) * high.r]) }
  for (let i = 0; i <= 10; i++) { const a = Math.PI + i / 10 * Math.PI; path.push([low.z + Math.cos(a) * low.r, low.y + Math.sin(a) * low.r]) }
  path.push(path[0])
  const at: number[] = []
  for (let i = 1; i < path.length; i++) {
    const [z0, y0] = path[i - 1], [z1, y1] = path[i]
    const a = pulleyX - .013, b = pulleyX + .013
    at.push(a, y0, z0, b, y0, z0, b, y1, z1, a, y0, z0, b, y1, z1, a, y1, z1)
  }
  const shape = new T.BufferGeometry()
  shape.setAttribute('position', new T.Float32BufferAttribute(at, 3))
  shape.computeVertexNormals()
  add('leather', shape)
  for (let i = -2; i <= 2; i++) box('cord', [.003, .014, .002], [pulleyX + i * .005, .5, .273])
}

// Axle in two plummer blocks, the pulley, and the wheel: two boards clamped round tufts of fibre.
function wheel({ box, rod, rng }: Parts) {
  const { y, z } = axle
  rod('steel', [-.2, y, z], [.225, y, z], .012, 12)
  for (const x of [-.045, .115]) {
    box('iron', [.045, .014, .13], [x, .65, z])
    box('iron', [.034, .055, .06], [x, .684, z])
    rod('iron', [x - .02, y, z], [x + .02, y, z], .032, 16)
    rod('brass', [x, y + .028, z], [x, y + .052, z], .007, 8)
    for (const s of [-.048, .048]) rod('rust', [x, .657, z + s], [x, .668, z + s], .009, 6)
  }
  rod('rust', [pulleyX - .019, y, z], [pulleyX + .019, y, z], .058, 28)
  for (const s of [-.022, .022]) rod('iron', [pulleyX + s - .003, y, z], [pulleyX + s + .003, y, z], .067, 28)
  rod('iron', [pulleyX + .025, y, z], [pulleyX + .042, y, z], .022, 8)
  for (const s of [-.03, .03]) {
    rod('darkwood', [wheelX + s - .008, y, z], [wheelX + s + .008, y, z], .082, 28)
    rod('iron', [wheelX + s * 1.27 - .004, y, z], [wheelX + s * 1.27 + .004, y, z], .034, 6)
    for (let i = 0; i < 6; i++) {
      const a = i / 6 * Math.PI * 2, at = [y + Math.sin(a) * .06, z + Math.cos(a) * .06]
      rod('steel', [wheelX + s * 1.25, at[0], at[1]], [wheelX + s * 1.33, at[0], at[1]], .006, 8)
    }
  }
  for (let i = 0; i < 620; i++) {
    const a = i * 2.39996, x = wheelX + (rng() - .5) * .046, far = .126 + rng() * .012, lean = (rng() - .5) * .14
    rod(i % 7 ? 'bristle' : 'fibre', [x, y + Math.sin(a) * .07, z + Math.cos(a) * .07],
      [x + (rng() - .5) * .012, y + Math.sin(a + lean) * far, z + Math.cos(a + lean) * far], .0022, 3, .0012)
  }
}

// Folded tin over the back and top of the wheel, open to the worker, with its chute down to a dust tray.
function hood({ add, box, rod, tube }: Parts) {
  const { y, z } = axle, r = .158, from = Math.PI * .33, to = Math.PI * 1.08
  const shell = new T.CylinderGeometry(r, r, .104, 24, 1, true, Math.PI + from, to - from).rotateZ(Math.PI / 2)
  add('tin', shell.translate(wheelX, y, z))
  for (const x of [wheelX - .055, wheelX + .055]) {
    add('tin', new T.RingGeometry(.045, r - .002, 24, 1, from, to - from).rotateY(-Math.PI / 2).translate(x, y, z))
    const rim: XYZ[] = []
    for (let i = 0; i <= 12; i++) {
      const a = from + (to - from) * i / 12
      rim.push([x, y + Math.sin(a) * r, z + Math.cos(a) * r])
    }
    tube('iron', rim, .004, 5)
  }
  box('tin', [.108, .004, .07], [wheelX, .647, z - .135], [.5, 0, 0], 0)
  rod('iron', [wheelX + .06, .64, z - .13], [wheelX + .06, y, z - .156], .006, 6)
  // The tool rest the back of a brush is steadied on.
  box('iron', [.03, .02, .055], [wheelX, .655, .392])
  rod('iron', [wheelX, .66, .392], [wheelX, .69, .39], .01, 8)
  box('steel', [.12, .008, .03], [wheelX, .694, .385])
}

// Switch box, oil can, brush backs waiting their turn, and the sawdust and clippings the wheel throws.
function things({ box, rod, tube, lathe, ball, rng }: Parts) {
  box('cream', [.022, .085, .06], [.243, .575, .35])
  rod('red', [.254, .59, .35], [.262, .59, .35], .009, 10)
  rod('black', [.254, .562, .35], [.262, .562, .35], .009, 10)
  tube('black', [[.243, .532, .35], [.25, .42, .33], [.21, .34, .25], [.09, .34, .24], [.02, .39, .22]], .005)
  lathe('rust', [[0, 0], [.03, 0], [.033, .045], [.012, .065], [0, .068]], [.225, .645, .08], 14)
  tube('rust', [[.225, .71, .08], [.235, .75, .085], [.19, .77, .11]], .0035)
  for (let k = 0; k < 4; k++) box(k % 2 ? 'wood' : 'darkwood', [.13, .022, .055], [.04, .655 + k * .023, .09], [0, (rng() - .5) * .35, 0], .009)
  box('plank', [.19, .012, .24], [wheelX, .006, .28])
  for (const s of [-1, 1]) box('plank', [.012, .04, .24], [wheelX + s * .102, .02, .28])
  ball('dust', .08, [wheelX, .008, .27], [1, .3, 1.25])
  for (let i = 0; i < 190; i++) {
    const x = wheelX + (rng() - .5) * .46, z = .2 + rng() * .36, turn = rng() * Math.PI, long = .01 + rng() * .022
    const h = .0025 + (i % 5) * .0004
    rod(i % 4 ? 'bristle' : 'fibre', [x, h, z], [x + Math.cos(turn) * long, h, z + Math.sin(turn) * long], .0014, 3)
  }
}

export function brushWheel(seed = 1) {
  const p = parts(seed)
  stand(p); drive(p); belt(p); wheel(p); hood(p); things(p)
  return p.build('brush-wheel')
}

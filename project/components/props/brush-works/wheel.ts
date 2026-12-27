// The trimming wheel of a scrubbing brush works: a belt driven wheel set with stiff fibre, under a folded tin hood,
// on a heavy timber stand with its motor below, plugged in low on the wall. Back at z = 0, floor at y = 0, .56 wide, .42 deep and .89 high, so
// it stands under a .9 m window sill. Inferred: the section drawing labels the works but shows no machine close up.
import * as T from 'three'
import { parts, type Parts, type XYZ } from './kit'

const axle = { y: .72, z: .22 }, motor = { y: .3, z: .21 }, pulleyX = .19, wheelX = -.14

// The top stops short of the wheel, which hangs in the open end with its offcuts falling clear.
function stand({ box, rod }: Parts) {
  // Four legs splayed a little, rails under the top and a low shelf, each rail stopping at the legs' inner faces.
  for (const x of [-1, 1]) for (const z of [-1, 1]) {
    box('plank', [.055, .61, .055], [x * .2, .305, .21 + z * .13], [-z * .03, 0, x * .045], .006)
    box('iron', [.062, .012, .062], [x * .214, .007, .21 + z * .139])
    // A coach bolt through each rail joint.
    rod('rust', [x * .188, .585, .21 + z * .158], [x * .188, .585, .21 + z * .165], .009, 6)
  }
  for (const z of [.082, .338]) box('darkwood', [.33, .048, .026], [0, .585, z])
  for (const z of [.096, .21, .324]) box('worn', [.228, .034, .11], [.036, .626, z], [0, 0, 0], .006)
  for (const x of [-.2, .2]) box('darkwood', [.03, .05, .215], [x, .2, .21])
  for (const z of [.105, .175, .245, .315]) box('plank', [.366, .02, .064], [0, .235, z], [0, .012, 0])
  for (const x of [-.055, .135]) for (const z of [.075, .345]) rod('iron', [x, .642, z], [x, .647, z], .007, 8)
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
  for (const x of [-.085, .065]) for (const s of [-.05, .05]) rod('rust', [x, .261, z + s], [x, .267, z + s], .008, 6)
  // The flex sags along the floor to a bakelite socket low on the wall.
  tube('black', [[-.05, y + .09, z], [-.12, y + .11, z - .05], [-.17, .28, .09], [-.2, .06, .05], [-.235, .008, .075], [-.262, .02, .05], [-.25, .17, .034]], .006)
  box('black', [.072, .072, .016], [-.25, .19, .008])
  box('black', [.042, .044, .026], [-.25, .188, .028], [0, 0, 0], .008)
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

// Axle in two plummer blocks, the pulley, and the wheel: two boards clamped round rows of fibre tufts.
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
  // The packed core the tufts are drawn into.
  rod('fibre', [wheelX - .022, y, z], [wheelX + .022, y, z], .086, 28)
  // Three staggered rows of tufts, trimmed nearly level, with a few strays.
  for (let row = -1; row <= 1; row++) for (let i = 0; i < 38; i++) {
    const a = (i + (row ? .5 : 0)) / 38 * Math.PI * 2, x = wheelX + row * .015
    for (let k = 0; k < 7; k++) {
      const root = a + (rng() - .5) * .07, lean = root + (rng() - .5) * .17
      const far = rng() < .025 ? .141 + rng() * .006 : .129 + rng() * .008, side = x + (rng() - .5) * .008
      rod((i + row * 3 + k) % 8 ? 'bristle' : 'fibre', [side, y + Math.sin(root) * .082, z + Math.cos(root) * .082],
        [side + (rng() - .5) * .014 + row * .003, y + Math.sin(lean) * far, z + Math.cos(lean) * far], .0015, 3, .001)
    }
  }
}

// Folded tin over the back and top of the wheel, open to the worker, and an apron below that throws the offcuts down.
function hood({ add, box, rod, tube }: Parts) {
  const { y, z } = axle, r = .158, from = Math.PI * .33, to = Math.PI * 1.08
  // Turned on its side, the cylinder's angle runs the same way as the end plates'.
  const shell = new T.CylinderGeometry(r, r, .11, 24, 1, true, from, to - from).rotateZ(Math.PI / 2)
  add('tin', shell.translate(wheelX, y, z))
  for (const x of [wheelX - .055, wheelX + .055]) {
    add('tin', new T.RingGeometry(.045, r, 24, 1, from, to - from).rotateY(-Math.PI / 2).translate(x, y, z))
    const rim: XYZ[] = []
    for (let i = 0; i <= 12; i++) {
      const a = from + (to - from) * i / 12
      rim.push([x, y + Math.sin(a) * r, z + Math.cos(a) * r])
    }
    tube('iron', rim, .004, 5)
  }
  // The rolled lips across the mouth, riveted seam straps, and the stay down to the top.
  for (const a of [from, to]) rod('iron', [wheelX - .055, y + Math.sin(a) * r, z + Math.cos(a) * r], [wheelX + .055, y + Math.sin(a) * r, z + Math.cos(a) * r], .004, 6)
  for (const a of [Math.PI * .55, Math.PI * .85]) for (const x of [-.04, 0, .04])
    rod('rust', [wheelX + x, y + Math.sin(a) * r, z + Math.cos(a) * r], [wheelX + x, y + Math.sin(a) * (r + .004), z + Math.cos(a) * (r + .004)], .004, 6)
  rod('iron', [-.072, .643, .09], [-.072, .71, .066], .006, 6)
  rod('iron', [-.072, .71, .066], [wheelX + .055, .71, .064], .006, 6)
  // The apron slopes to the front under the wheel, its sides turned up, hung from the two rails.
  const slope = .5, mid: XYZ = [wheelX, .515, .235]
  box('tin', [.092, .004, .23], mid, [slope, 0, 0], 0)
  for (const s of [-.046, .046]) box('tin', [.004, .028, .23], [wheelX + s, .528, .235], [slope, 0, 0], 0)
  for (const [at, high] of [[.092, .59], [.328, .462]] as const) rod('iron', [wheelX + .046, high, at], [wheelX + .075, .58, at < .2 ? .085 : .332], .004, 5)
  // The tool rest the back of a brush is steadied on, on an iron arm bolted to the front rail.
  box('iron', [.04, .05, .012], [wheelX, .585, .357])
  rod('iron', [wheelX, .585, .36], [wheelX, .625, .392], .009, 8)
  rod('iron', [wheelX, .622, .392], [wheelX, .69, .39], .01, 8)
  rod('brass', [wheelX + .008, .65, .391], [wheelX + .032, .65, .391], .005, 6)
  box('steel', [.12, .008, .03], [wheelX, .694, .385])
}

// A scrubbing brush as it comes to the wheel: its bored back, and tufts not yet cut level unless 'trim' is set.
function scrubber({ box, rod, rng }: Parts, [x, y, z]: XYZ, turn: number, trim = false) {
  const cos = Math.cos(turn), sin = Math.sin(turn)
  box('wood', [.12, .022, .052], [x, y + .011, z], [0, turn, 0], .009)
  for (let i = 0; i < 9; i++) for (const j of [-1, 0, 1]) for (let k = 0; k < 3; k++) {
    const u = (i - 4) * .012 + (rng() - .5) * .006, v = j * .015 + (rng() - .5) * .006
    const px = x + u * cos + v * sin, pz = z - u * sin + v * cos, high = .046 + (trim ? 0 : rng() * .018)
    rod('bristle', [px, y + .02, pz], [px + (rng() - .5) * .008, y + high, pz + (rng() - .5) * .008], .0014, 3, .001)
  }
}

// A low, lumpy drift of clippings and sawdust.
function heap({ add, rng }: Parts, [x, y, z]: XYZ, wide: number, deep: number, high: number) {
  const shape = new T.ConeGeometry(1, 1, 22, 5, true).translate(0, .5, 0), at = shape.attributes.position
  const lumps = Array.from({ length: 22 }, () => [.9 + rng() * .2, (rng() - .5) * .2])
  for (let i = 0; i < at.count; i++) {
    const up = at.getY(i), a = Math.atan2(at.getX(i), at.getZ(i)), [out, lift] = lumps[(Math.round(a / (Math.PI * 2) * 22) + 22) % 22]
    const rim = up < .01 ? out : 1 + (out - 1) * .5
    at.setXYZ(i, at.getX(i) * rim * wide, Math.max(0, Math.pow(up, 1.3) * (1 + (up < .99 ? lift : 0))) * high, at.getZ(i) * rim * deep)
  }
  shape.computeVertexNormals()
  add('dust', shape.translate(x, y, z))
}

// One cut end of fibre lying on a surface.
function clipping({ rod, rng }: Parts, x: number, y: number, z: number, i: number) {
  const turn = rng() * Math.PI * 2, long = .007 + rng() * rng() * .032
  rod(i % 4 ? 'bristle' : 'fibre', [x, y, z], [x + Math.cos(turn) * long, y + (rng() < .2 ? rng() * .006 : 0), z + Math.sin(turn) * long], .0011, 3, .0008)
}

// Switch box, oil can, brushes waiting their turn, and the sawdust and clippings the wheel throws.
function things(p: Parts) {
  const { box, rod, tube, lathe, rng } = p
  box('cream', [.022, .085, .06], [.227, .575, .35])
  rod('red', [.238, .59, .35], [.246, .59, .35], .009, 10)
  rod('black', [.238, .562, .35], [.246, .562, .35], .009, 10)
  tube('black', [[.227, .532, .35], [.232, .42, .33], [.2, .34, .25], [.09, .34, .24], [.02, .39, .22]], .005)
  lathe('rust', [[0, 0], [.022, 0], [.025, .04], [.009, .058], [0, .061]], [.12, .643, .068], 14)
  tube('rust', [[.12, .7, .068], [.13, .725, .072], [.092, .755, .095]], .003)
  scrubber(p, [.012, .643, .084], .08)
  scrubber(p, [.052, .643, .333], -.14)
  scrubber(p, [-.055, .245, .315], .12, true)
  // Offcuts that have settled on the top, the shelf and along the apron.
  for (let i = 0; i < 90; i++) clipping(p, -.07 + rng() * rng() * .2, .644, .15 + rng() * .14, i)
  for (let i = 0; i < 110; i++) clipping(p, -.17 + rng() * rng() * .3, .247, .09 + rng() * .24, i)
  for (let i = 0; i < 50; i++) { const t = rng(); clipping(p, wheelX + (rng() - .5) * .075, .574 - t * .105 + .004, .134 + t * .2, i) }
  // A shallow tray between the front legs catches the worst of it, heaped and spilling over.
  const tray = { x: wheelX + .045, z: .34 }
  box('plank', [.2, .012, .2], [tray.x, .006, tray.z])
  for (const s of [-1, 1]) box('plank', [.012, .036, .2], [tray.x + s * .106, .018, tray.z])
  box('plank', [.224, .036, .012], [tray.x, .018, tray.z - .106])
  heap(p, [tray.x - .008, .012, tray.z - .01], .085, .085, .055)
  heap(p, [-.125, 0, .175], .06, .048, .02)
  for (let i = 0; i < 260; i++) {
    const a = rng() * Math.PI * 2, far = rng() * .085
    clipping(p, tray.x + Math.cos(a) * far, .014 + .055 * Math.pow(1 - far / .095, 1.3), tray.z + Math.sin(a) * far, i)
  }
  // Thick under the wheel, thinning outwards, and none inside a foot or behind the wall.
  for (let i = 0; i < 520; i++) {
    const a = rng() * Math.PI * 2, far = rng() * rng() * .3
    const x = Math.max(-.27, wheelX + .03 + Math.cos(a) * far * 1.2), z = Math.min(.55, Math.max(.02, .32 + Math.sin(a) * far))
    const inTray = Math.abs(x - tray.x) < .115 && Math.abs(z - tray.z) < .11
    const inFoot = Math.abs(Math.abs(x) - .214) < .04 && Math.min(Math.abs(z - .071), Math.abs(z - .349)) < .04
    if (!inTray && !inFoot) clipping(p, x, .0014 + (i % 6) * .0004, z, i)
  }
}

export function brushWheel(seed = 1) {
  const p = parts(seed)
  stand(p); drive(p); belt(p); wheel(p); hood(p); things(p)
  return p.build('brush-wheel')
}

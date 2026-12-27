import * as T from 'three'
import { box as plainBox, rod, glow, random, type XYZ } from '../../../../engine/objects'
import { usedPaint } from '../../../materials/used-paint'

// Furniture of a small flat, after the section drawings (P60, P65). Each piece is a group in metres with its
// origin on the floor at the middle of its footprint, its back to -Z and its front to +Z. They are drawn with
// the shared plain paints, so a builder's batch merges them.
const cloth = ['#8c4a3c', '#54707c', '#d2cbb4', '#6d7a52', '#8a6f8a', '#b08d57', '#3f5a78']
const wood = '#6e4a30', dark = '#3f2d20', steel = '#8b8c84', enamel = '#d9d6ca'
const pick = (n: number) => cloth[((n % cloth.length) + cloth.length) % cloth.length]
const box = (g: T.Object3D, at: XYZ, size: XYZ, finish: string | T.Material) => plainBox(g, at, size, typeof finish === 'string' ? usedPaint(finish) : finish)

function mesh(g: T.Group, shape: T.BufferGeometry, color: string, at: XYZ) {
  const m = new T.Mesh(shape, usedPaint(color))
  m.position.set(...at)
  g.add(m)
  return m
}
// A soft slab: a box with its edges drawn in, for mattresses, cushions and pillows.
function pad(g: T.Group, at: XYZ, [w, h, d]: XYZ, color: string) {
  const shape = new T.BoxGeometry(w, h, d, 6, 2, 4), p = shape.attributes.position
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i) / w * 2, y = p.getY(i) / h * 2, z = p.getZ(i) / d * 2
    p.setXYZ(i, p.getX(i) * (1 - .04 * y * y), p.getY(i) * (1 - .45 * Math.max(x ** 6, z ** 6)), p.getZ(i) * (1 - .04 * y * y))
  }
  shape.computeVertexNormals()
  return mesh(g, shape, color, at)
}

// A plank bunk on angle iron, head at -X: mattress, pillow, folded quilt and, with a second tier, a ladder.
export function bunkBed(w = 1.8, d = .8, tiers = 2, seed = 1) {
  const g = new T.Group(), high = tiers > 1 ? 1.78 : .8
  for (const x of [-w / 2 + .02, w / 2 - .02]) for (const z of [-d / 2 + .02, d / 2 - .02]) box(g, [x, high / 2, z], [.035, high, .035], steel)
  for (const x of [-w / 2 + .02, w / 2 - .02]) box(g, [x, high - .03, 0], [.03, .03, d], steel)
  for (let k = 0; k < tiers; k++) {
    const y = .34 + k * 1.0
    for (const z of [-d / 2 + .02, d / 2 - .02]) box(g, [0, y, z], [w, .07, .03], wood)
    box(g, [0, y + .02, 0], [w - .06, .025, d - .06], dark)
    pad(g, [0, y + .085, 0], [w - .08, .1, d - .07], '#c4b697')
    pad(g, [-w / 2 + .24, y + .17, 0], [.28, .09, d - .2], '#e2d9c4')
    // The quilt lies folded back over the foot, its stripes across it.
    const colour = pick(seed + k * 3)
    pad(g, [w * .22, y + .155, 0], [w * .46, .075, d - .05], colour)
    for (let i = 0; i < 3; i++) box(g, [w * .08 + i * .15, y + .196, 0], [.035, .006, d - .12], pick(seed + k * 3 + 2))
    if (k) for (const z of [-d / 2 + .02, d / 2 - .02]) box(g, [0, y + .3, z], [w * .62, .03, .02], steel)
  }
  if (tiers > 1) {
    for (const x of [w / 2 - .36, w / 2 - .1]) rod(g, [x, 0, d / 2 + .02], [x, 1.55, d / 2 + .02], .014, steel, 6)
    for (let y = .26; y < 1.4; y += .27) rod(g, [w / 2 - .36, y, d / 2 + .02], [w / 2 - .1, y, d / 2 + .02], .011, steel, 6)
  }
  return g
}

export function sofa(w = 1.6, colour = '#7a4438') {
  const g = new T.Group(), d = .66, seats = w > 1.2 ? 3 : 2, inner = w - .24
  box(g, [0, .22, 0], [w, .2, d], colour)
  for (const x of [-w / 2 + .07, w / 2 - .07]) for (const z of [-d / 2 + .07, d / 2 - .07]) rod(g, [x, 0, z], [x, .12, z], .025, dark, 8)
  for (let i = 0; i < seats; i++) {
    const x = -inner / 2 + (i + .5) * inner / seats
    pad(g, [x, .37, .05], [inner / seats - .012, .14, d - .18], colour)
    pad(g, [x, .61, -d / 2 + .13], [inner / seats - .016, .4, .17], colour).rotation.x = -.14
    box(g, [x, .815, -d / 2 + .1], [.2, .012, .15], '#d8d2c0').rotation.x = -.14
  }
  for (const s of [-1, 1]) {
    box(g, [s * (w / 2 - .06), .42, 0], [.12, .24, d], colour)
    rod(g, [s * (w / 2 - .06), .54, -d / 2], [s * (w / 2 - .06), .54, d / 2], .068, colour, 12)
  }
  return g
}

// A small colour set of the eighties with rabbit ear aerials. Its picture is lit.
const picture = glow('#8fa9b6', .8)
export function tvSet(seed = 1) {
  const g = new T.Group()
  box(g, [0, .17, 0], [.46, .32, .34], ['#3d3b36', '#6b4a30', '#8c8778'][seed % 3])
  box(g, [0, .165, -.19], [.3, .22, .07], '#2c2b27')
  box(g, [-.055, .175, .172], [.3, .25, .008], '#17181a')
  const screen = new T.SphereGeometry(.5, 14, 8, Math.PI / 2 - .28, .56, Math.PI / 2 - .22, .44)
  screen.translate(0, 0, -.5)
  const shown = new T.Mesh(screen, picture)
  shown.position.set(-.055, .175, .19)
  g.add(shown)
  for (const y of [.25, .18]) rod(g, [.16, y, .17], [.16, y, .19], .022, '#b9b4a2', 10)
  for (let y = .06; y < .13; y += .018) box(g, [.16, y, .172], [.08, .007, .006], '#17181a')
  for (const s of [-1, 1]) rod(g, [s * .02, .33, -.05], [s * .2, .66, -.08], .004, steel, 4)
  box(g, [0, .34, -.05], [.09, .025, .06], '#22211e')
  // A lace cloth keeps the dust off the top and hangs over the screen's edge.
  for (const [at, size] of [[[0, .332, .02], [.4, .004, .3]], [[0, .313, .174], [.4, .036, .004]]] as [number[], number[]][]) box(g, at as [number, number, number], size as [number, number, number], '#d8cfb8')
  for (let x = -.18; x < .19; x += .036) box(g, [x, .289, .1745], [.022, .014, .003], '#d8cfb8')
  // Channel numbers round the dials and the maker's strip under the screen.
  for (const y of [.25, .18]) for (let k = 0; k < 8; k++) box(g, [.16 + Math.cos(k * .785) * .03, y + Math.sin(k * .785) * .03, .1715], [.004, .006, .002], '#d8d2c0')
  box(g, [-.055, .032, .172], [.11, .012, .004], steel)
  return g
}

export function wardrobe(w = .9, h = 1.7, d = .44, colour = wood, seed = 1) {
  const g = new T.Group(), r = random(seed)
  box(g, [0, h / 2 + .05, -.01], [w, h - .1, d - .02], colour)
  box(g, [0, h + .015, 0], [w + .04, .035, d + .02], dark)
  for (const x of [-w / 2 + .04, w / 2 - .04]) box(g, [x, .025, 0], [.06, .05, d - .06], dark)
  for (const s of [-1, 1]) {
    box(g, [s * w / 4, h / 2 + .05, d / 2 - .01], [w / 2 - .03, h - .18, .02], colour)
    box(g, [s * w / 4, h * .62, d / 2 + .002], [w / 2 - .14, h * .5, .006], s < 0 ? '#9fb0b4' : dark)
    rod(g, [s * .04, h * .46, d / 2 + .02], [s * .04, h * .56, d / 2 + .02], .009, '#b59a5c', 6)
  }
  // Cases stored on top.
  for (let i = 0, y = h + .033; i < 1 + Math.floor(r() * 2); i++) {
    const cw = w * (.55 + r() * .25), ch = .11 + r() * .05
    box(g, [(r() - .5) * .1, y + ch / 2, 0], [cw, ch, d * .8], pick(seed + i))
    box(g, [0, y + ch / 2, d * .4 + .006], [.09, .02, .012], '#2a2620')
    y += ch + .004
  }
  return g
}

export function drawers(w = .8, h = .75, d = .4, colour = wood) {
  const g = new T.Group()
  box(g, [0, h / 2 + .03, -.008], [w, h - .06, d - .016], colour)
  box(g, [0, h - .008, 0], [w + .03, .025, d + .02], dark)
  for (const x of [-w / 2 + .04, w / 2 - .04]) box(g, [x, .015, 0], [.05, .03, d - .08], dark)
  for (let i = 0; i < 3; i++) for (const s of [-1, 1]) {
    const y = .12 + i * (h - .16) / 3 + (h - .16) / 6 - .02
    box(g, [s * w / 4, y, d / 2 - .004], [w / 2 - .025, (h - .16) / 3 - .016, .016], colour)
    box(g, [s * w / 4, y, d / 2 + .01], [.07, .018, .016], '#b59a5c')
  }
  return g
}

export function riceCooker() {
  const g = new T.Group()
  rod(g, [0, 0, 0], [0, .17, 0], .12, '#c96a5a', 18)
  rod(g, [0, .17, 0], [0, .2, 0], .123, '#d9d6ca', 18)
  rod(g, [0, .2, 0], [0, .23, 0], .022, '#22211e', 8)
  box(g, [0, .06, .122], [.06, .05, .012], '#22211e')
  return g
}

// A gas ring counter with its cylinder, wok, lidded pot and kettle, and shelves of jars above.
export function stoveCounter(w = .66, seed = 1) {
  const g = new T.Group(), d = .5, top = .78, r = random(seed)
  box(g, [0, top, 0], [w, .08, d], '#9a958a')
  for (const x of [-w / 2 + .04, w / 2 - .04]) box(g, [x, (top - .04) / 2, 0], [.07, top - .04, d - .04], '#8f8c84')
  rod(g, [-w / 4, 0, .02], [-w / 4, .48, .02], .12, '#a5402f', 14)
  rod(g, [-w / 4, .48, .02], [-w / 4, .54, .02], .05, steel, 10)
  rod(g, [-w / 4, .54, .02], [-.14, top, -.1], .009, '#22211e', 5)
  box(g, [0, top + .07, .02], [w - .12, .06, .3], '#c8c5ba')
  for (const x of [-.14, .14]) {
    rod(g, [x, top + .1, .02], [x, top + .12, .02], .075, '#22211e', 12)
    rod(g, [x, top + .06, .175], [x, top + .06, .19], .018, '#22211e', 8)
  }
  // The wok, a shallow bowl with a wooden handle.
  const wok = new T.LatheGeometry([[0, 0], [.07, .012], [.12, .045], [.145, .085], [.135, .085], [.11, .05], [0, .012]].map(([x, y]) => new T.Vector2(x, y)), 18)
  mesh(g, wok, '#2b2a27', [-.14, top + .12, .02])
  rod(g, [-.27, top + .2, .05], [-.34, top + .22, .08], .014, wood, 6)
  rod(g, [.14, top + .12, .02], [.14, top + .24, .02], .095, '#b4b5ad', 16)
  rod(g, [.14, top + .24, .02], [.14, top + .252, .02], .102, '#c9cac2', 16)
  rod(g, [.14, top + .252, .02], [.14, top + .28, .02], .016, '#22211e', 8)
  for (const y of [1.42, 1.72]) {
    box(g, [0, y, -d / 2 + .08], [w, .025, .16], wood)
    for (let x = -w / 2 + .07; x < w / 2 - .05; x += .11) {
      const h = .08 + r() * .12
      rod(g, [x, y + .012, -d / 2 + .08], [x, y + .012 + h, -d / 2 + .08], .032 + r() * .012, ['#b8b2a0', '#5f7d70', '#8c5a3a', '#3b3a34'][Math.floor(r() * 4)], 8)
      rod(g, [x, y + .012 + h, -d / 2 + .08], [x, y + .03 + h, -d / 2 + .08], .024, '#a5402f', 8)
    }
  }
  return g
}

// A wall sink on brackets with a brass tap and its pipes, and a basin standing ready.
export function sink() {
  const g = new T.Group(), y = .76
  box(g, [0, y - .06, 0], [.34, .025, .34], enamel)
  for (const s of [-1, 1]) {
    box(g, [s * .165, y, 0], [.022, .13, .34], enamel)
    box(g, [0, y, s * .165], [.31, .13, .022], enamel)
    rod(g, [s * .12, y - .34, -.17], [s * .12, y - .08, .08], .01, steel, 6)
  }
  rod(g, [0, 0, -.1], [0, y - .07, 0], .02, steel, 8)
  rod(g, [-.12, 0, -.16], [-.12, y + .3, -.16], .012, steel, 6)
  rod(g, [-.12, y + .28, -.16], [0, y + .28, -.02], .012, '#b59a5c', 6)
  rod(g, [0, y + .28, -.02], [0, y + .2, -.02], .012, '#b59a5c', 6)
  rod(g, [-.12, y + .28, -.16], [-.12, y + .34, -.16], .022, '#a5402f', 8)
  const basin = new T.LatheGeometry([[0, 0], [.09, 0], [.13, .07], [.14, .072], [.12, .068], [.085, .012], [0, .012]].map(([x, y]) => new T.Vector2(x, y)), 18)
  mesh(g, basin, '#c46a5c', [.02, y - .045, .02])
  return g
}

// A raised squat pan with foot plates, the cistern high above with its pull chain, and a water bucket.
export function squatToilet() {
  const g = new T.Group()
  box(g, [0, .06, 0], [.56, .12, .46], '#a9a69a')
  const rim = new T.Mesh(new T.TorusGeometry(.12, .035, 8, 20), usedPaint(enamel))
  rim.rotation.x = Math.PI / 2
  rim.scale.set(1.45, .85, .5)
  rim.position.set(0, .13, .02)
  g.add(rim)
  mesh(g, new T.CircleGeometry(.11, 18).rotateX(-Math.PI / 2).scale(1.45, 1, .85), '#3a3a34', [0, .122, .02])
  for (const s of [-1, 1]) box(g, [0, .128, .02 + s * .16], [.2, .016, .07], enamel)
  box(g, [-.19, 1.84, -.12], [.2, .24, .2], enamel)
  box(g, [-.19, 1.97, -.12], [.22, .03, .22], enamel)
  rod(g, [-.19, .14, -.14], [-.19, 1.72, -.14], .018, steel, 8)
  for (let y = 1.2; y < 1.72; y += .045) rod(g, [-.1, y, -.04], [-.1, y + .03, -.04], .006, steel, 4)
  rod(g, [-.1, 1.14, -.04], [-.1, 1.2, -.04], .018, wood, 6)
  return g
}

// Washing on hangers along a line from -w/2 to w/2, its height at the origin: shirts, trousers and towels.
const fabrics = new Map<string, T.Material>()
function fabric(color: string) {
  if (!fabrics.has(color)) fabrics.set(color, new T.MeshLambertMaterial({ color, side: T.DoubleSide }))
  return fabrics.get(color)!
}
const outline = (points: number[][]) => new T.ShapeGeometry(new T.Shape(points.map(([x, y]) => new T.Vector2(x, y))))
const garments = [
  outline([[-.05, 0], [-.13, -.04], [-.19, -.2], [-.13, -.22], [-.1, -.14], [-.11, -.46], [.11, -.46], [.1, -.14], [.13, -.22], [.19, -.2], [.13, -.04], [.05, 0], [0, -.035]]),
  outline([[-.1, 0], [-.12, -.6], [-.025, -.6], [0, -.2], [.025, -.6], [.12, -.6], [.1, 0]]),
  outline([[-.11, 0], [-.115, -.4], [.115, -.4], [.11, 0]]),
]
export function washing(w = 1.6, seed = 1) {
  const g = new T.Group(), r = random(seed)
  rod(g, [-w / 2, 0, 0], [w / 2, 0, 0], .006, steel, 5)
  for (let x = -w / 2 + .18; x < w / 2 - .14; x += .27 + r() * .08) {
    const kind = Math.floor(r() * 3), turn = (r() - .5) * .9
    const piece = new T.Mesh(garments[kind], fabric(pick(Math.floor(r() * 40))))
    piece.position.set(x, -.075, 0)
    piece.rotation.y = turn
    piece.scale.setScalar(.85 + r() * .25)
    g.add(piece)
    if (kind === 2) continue
    rod(g, [x, 0, 0], [x, -.04, 0], .004, steel, 4)
    for (const s of [-1, 1]) rod(g, [x, -.04, 0], [x + s * Math.cos(turn) * .11, -.085, -s * Math.sin(turn) * .11], .006, wood, 4)
  }
  return g
}

import * as T from 'three'
import { lightGraphics } from '../../../../engine/quality'
import { random } from '../../../../engine/objects'
import { plain } from '../worn-kit'
import { cloth, footbed, leather, rubber } from './finish'

// One worn shoe, slipper or thong. Its sole rests on y 0, its middle is the origin and its toe points to -Z.
// `side` is -1 for the left foot and 1 for the right. Metres.
type Profile = readonly (readonly [number, number])[]
function at(profile: Profile, t: number) {
  const i = Math.max(1, profile.findIndex(p => p[0] >= t))
  const [a, va] = profile[i - 1], [b, vb] = profile[i]
  return T.MathUtils.lerp(va, vb, T.MathUtils.clamp((t - a) / (b - a), 0, 1))
}

// Half widths from the heel (0) to the toe (1), as shares of the widest.
const last: Profile = [[0, 0], [.006, .34], [.02, .55], [.05, .72], [.12, .83], [.24, .86], [.42, .76], [.56, .88], [.68, 1], [.8, .97], [.9, .8], [.96, .57], [.99, .3], [1, 0]]

export type Foot = { long: number, wide: number, side: -1 | 1 }
const halfWidth = ({ wide }: Foot, t: number) => wide / 2 * at(last, t)
// The big toe is on the inside, so the front of the sole bends towards the other foot.
const bend = ({ long, side }: Foot, t: number) => -side * long * .03 * Math.sin(Math.max(0, t - .35) * 2.4)
const along = ({ long }: Foot, t: number) => long * (.5 - t)

function outline(foot: Foot, grow: number) {
  const steps = lightGraphics ? 11 : 18, points: T.Vector2[] = []
  for (let s = -1; s <= 1; s += 2) for (let i = 0; i < steps; i++) {
    // Closer together at the two ends, where the edge turns.
    const u = (1 - Math.cos(Math.PI * i / steps)) / 2, t = s < 0 ? u : 1 - u
    points.push(new T.Vector2(bend(foot, t) - s * halfWidth(foot, t) * grow, -along(foot, t) * (1 + (grow - 1) * .3)))
  }
  return new T.Shape(points)
}

// A slab cut to the foot, its edges eased. The top carries a footbed picture laid heel to toe.
function slab(g: T.Object3D, foot: Foot, y: number, thick: number, material: T.Material, grow = 1) {
  const ease = Math.min(.0022, thick * .3)
  const geometry = new T.ExtrudeGeometry(outline(foot, grow), { depth: thick - ease * 2, bevelThickness: ease, bevelSize: ease, bevelOffset: -ease, bevelSegments: 1, curveSegments: 1 })
  geometry.rotateX(-Math.PI / 2).translate(0, y + ease, 0)
  const p = geometry.attributes.position, uv = geometry.attributes.uv
  for (let i = 0; i < p.count; i++) uv.setXY(i, p.getX(i) / foot.wide + .5, .5 - p.getZ(i) / foot.long)
  g.add(new T.Mesh(geometry, material))
}

type Upper = {
  from: number, to: number, height: Profile
  // The mouth: its middle and half length along the foot, and its width as a share of the shoe's.
  mouth?: [number, number, number]
}
// Where the upper stands at a place along the foot, `turn` running from the welt (0) over the top (PI / 2).
function skin(foot: Foot, upper: Upper, base: number, t: number, turn: number, shrink: number) {
  const c = Math.cos(turn), rise = Math.abs(Math.sin(turn)) ** .72
  // Creases where the shoe bends at the ball of the foot.
  const crease = 1 - .09 * Math.exp(-(((t - .63) / .06) ** 2)) * Math.max(0, Math.sin(t * 190 + c * 2.5))
  return new T.Vector3(bend(foot, t) + Math.sign(c) * Math.abs(c) ** .8 * halfWidth(foot, t) * .97 * shrink,
    base + rise * at(upper.height, t) * crease * shrink, along(foot, t) * .985)
}
const mouthAt = ({ mouth }: Upper, t: number) => {
  if (!mouth) return 0
  const u = (t - mouth[0]) / mouth[1]
  return Math.abs(u) < 1 ? Math.sqrt(1 - u * u) * mouth[2] : 0
}

// The two walls of the upper, meeting over the top except round the mouth. Dust and scuffs are vertex colours.
function walls(foot: Foot, upper: Upper, base: number, shrink: number, inside: boolean, seed: number) {
  const rows = lightGraphics ? 18 : 30, cols = lightGraphics ? 4 : 6, r = random(seed)
  const position: number[] = [], uv: number[] = [], color: number[] = [], index: number[] = []
  for (const side of [0, 1]) {
    const first = position.length / 3
    for (let i = 0; i <= rows; i++) {
      // Rows crowd towards heel and toe, where the outline turns fastest.
      const t = T.MathUtils.lerp(upper.from, upper.to, (i / rows + (1 - Math.cos(Math.PI * i / rows)) / 2) / 2), stop = Math.acos(Math.min(1, mouthAt(upper, t) ** 1.25))
      for (let k = 0; k <= cols; k++) {
        const share = k / cols, turn = side ? Math.PI - stop * share : stop * share
        const p = skin(foot, upper, base, t, turn, shrink)
        position.push(p.x, p.y, p.z)
        uv.push(t * 2.2 + seed * .13, (side ? 2 - share : share) * .7)
        const dust = Math.max(0, 1 - (p.y - base) / .018), toe = Math.max(0, (t - .86) / .14) * share
        const shade = inside ? .32 + .3 * share : .92 + r() * .08 + toe * .5
        color.push(shade + dust * .45, shade + dust * .36, shade + dust * .22)
      }
    }
    for (let i = 0; i < rows; i++) for (let k = 0; k < cols; k++) {
      const a = first + i * (cols + 1) + k, b = a + cols + 1
      const faces = [a, b, a + 1, a + 1, b, b + 1]
      // t runs towards -Z, so one wall winds opposite to the other.
      if (!!side !== inside) faces.reverse()
      index.push(...faces)
    }
  }
  const geometry = new T.BufferGeometry()
  geometry.setAttribute('position', new T.Float32BufferAttribute(position, 3))
  geometry.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  geometry.setAttribute('color', new T.Float32BufferAttribute(color, 3))
  geometry.setIndex(index)
  geometry.computeVertexNormals()
  // Where the two walls meet over the top, shade them as one skin.
  const normal = geometry.attributes.normal, one = new T.Vector3(), other = new T.Vector3()
  for (let i = 0; i <= rows; i++) {
    const a = i * (cols + 1) + cols, b = a + (rows + 1) * (cols + 1)
    one.fromBufferAttribute(normal, a)
    other.fromBufferAttribute(normal, b)
    if (Math.hypot(position[a * 3] - position[b * 3], position[a * 3 + 1] - position[b * 3 + 1]) > .0005) continue
    one.add(other).normalize()
    for (const at of [a, b]) normal.setXYZ(at, one.x, one.y, one.z)
  }
  return geometry
}

function tube(g: T.Object3D, points: T.Vector3[], radius: number, material: T.Material, closed = false) {
  const geometry = new T.TubeGeometry(new T.CatmullRomCurve3(points, closed), points.length * (lightGraphics ? 1 : 2), radius, lightGraphics ? 3 : 5, closed)
  g.add(new T.Mesh(geometry, material))
}

function upper(g: T.Object3D, foot: Foot, shape: Upper, base: number, material: T.Material, lining: T.Material, seed: number) {
  g.add(new T.Mesh(walls(foot, shape, base, 1, false, seed), material))
  g.add(new T.Mesh(walls(foot, shape, base, .9, true, seed), lining))
}

// The rolled, stitched edge round the mouth.
function collar(g: T.Object3D, foot: Foot, shape: Upper, base: number, radius: number, material: T.Material) {
  const [mid, half] = shape.mouth!, points: T.Vector3[] = []
  for (let i = 0; i < 24; i++) {
    const a = i / 24 * Math.PI * 2, t = mid - Math.cos(a) * half * .995, open = mouthAt(shape, t) ** 1.25
    const turn = Math.sin(a) >= 0 ? Math.acos(open) : Math.PI - Math.acos(open)
    points.push(skin(foot, shape, base, t, turn, .965))
  }
  tube(g, points, radius, material, true)
}

// A stitched line or binding run round the upper at a share of its height.
function seam(g: T.Object3D, foot: Foot, shape: Upper, base: number, turn: number, from: number, to: number, radius: number, material: T.Material) {
  for (const a of [turn, Math.PI - turn])
    tube(g, Array.from({ length: 9 }, (_, i) => skin(foot, shape, base, T.MathUtils.lerp(from, to, i / 8), a, 1.008)), radius, material)
}

function laces(g: T.Object3D, foot: Foot, shape: Upper, base: number, material: T.Material) {
  const p = (t: number, turn: number) => skin(foot, shape, base, t, turn, 1.02)
  for (let i = 0; i < 4; i++) {
    const t = .5 + i * .044
    for (const lean of [-.02, .02]) tube(g, [p(t - lean, 1.12), p(t, Math.PI / 2).add(new T.Vector3(0, .0022, 0)), p(t + lean, Math.PI - 1.12)], .0011, material)
  }
  // The loose ends of the bow, fallen to either side.
  for (const s of [-1, 1]) {
    const knot = p(.5, Math.PI / 2)
    tube(g, [knot, p(.49, Math.PI / 2 - s * .55).add(new T.Vector3(0, .006, 0)), p(.54, Math.PI / 2 - s * 1.05), p(.6, Math.PI / 2 - s * 1.35)], .001, material)
  }
}

// A man's black leather lace-up, its heel stacked and its toe scuffed pale.
export function oxford(foot: Foot, color: string, seed: number) {
  const g = new T.Group(), h = foot.long / .255
  const shape: Upper = { from: 0, to: 1, mouth: [.27, .22, .72], height: [[0, .052 * h], [.06, .064 * h], [.3, .054 * h], [.48, .064 * h], [.62, .046 * h], [.8, .033 * h], [.94, .025 * h], [1, .006]] }
  slab(g, foot, .005, .007, rubber('#2a201a', .6), 1.035)
  slab(g, foot, 0, .0055, rubber('#161310'), 1)
  const skinned = leather(color, .32), base = .011
  upper(g, foot, shape, base, skinned, leather('#8a6440', .7), seed)
  collar(g, foot, shape, base, .0027, plain('#17120f', .45))
  seam(g, foot, shape, base, .42, .04, .42, .0008, plain('#3a3029', .4))
  seam(g, foot, shape, base, .16, .02, .98, .0012, plain('#4a3a2a', .7))
  tube(g, Array.from({ length: 11 }, (_, i) => skin(foot, shape, base, .76 - Math.sin(i / 10 * Math.PI) * .025, .08 + i / 10 * (Math.PI - .16), 1.008)), .0009, plain('#2c241f', .4))
  laces(g, foot, shape, base, plain('#14110f', .6))
  slab(g, foot, .011, .003, footbed('#7a5434'), .86)
  return g
}

// White canvas rubber-soled shoes, the everyday school and work shoe of Hong Kong.
export function canvasShoe(foot: Foot, seed: number) {
  const g = new T.Group(), h = foot.long / .255
  const shape: Upper = { from: 0, to: 1, mouth: [.28, .24, .7], height: [[0, .043 * h], [.08, .052 * h], [.3, .044 * h], [.5, .054 * h], [.66, .038 * h], [.85, .029 * h], [.95, .022 * h], [1, .006]] }
  const sole = rubber('#c9bc98', .7), base = .013
  slab(g, foot, 0, .013, sole, 1.04)
  slab(g, foot, 0, .004, rubber('#8a7658'), 1.045)
  upper(g, foot, shape, base, cloth('#e4e0d2'), cloth('#b8ac90'), seed)
  collar(g, foot, shape, base, .0024, rubber('#d8d2c0', .85))
  seam(g, foot, shape, base, .1, .01, .99, .0021, sole)
  seam(g, foot, shape, base, .5, .52, .76, .0008, plain('#8a8474', .8))
  laces(g, foot, shape, base, plain('#d2cdbd', .85))
  slab(g, foot, .013, .002, footbed('#a89c80'), .87)
  return g
}

// A strap shoe with a round toe and a button, for a woman or a girl.
export function strapShoe(foot: Foot, color: string, seed: number) {
  const g = new T.Group(), h = foot.long / .255
  const shape: Upper = { from: 0, to: 1, mouth: [.36, .31, .8], height: [[0, .044 * h], [.08, .05 * h], [.34, .034 * h], [.55, .042 * h], [.7, .038 * h], [.88, .03 * h], [.96, .022 * h], [1, .005]] }
  const base = .009, skinned = leather(color, .26)
  slab(g, foot, 0, .009, rubber('#1c1714', .65), 1.02)
  upper(g, foot, shape, base, skinned, leather('#a07a58', .7), seed)
  collar(g, foot, shape, base, .0019, plain(color, .3))
  seam(g, foot, shape, base, .13, .02, .98, .001, plain('#2a1a14', .5))
  const open = Math.acos(mouthAt(shape, .46) ** 1.25)
  const p = (turn: number, up: number) => skin(foot, shape, base, .45, turn, 1).add(new T.Vector3(0, up, 0))
  const strap = [p(open * .8, 0), p(open, .006), p(Math.PI / 2, .006 + .014 * h), p(Math.PI - open, .006), p(Math.PI - open * .8, 0)]
  for (const d of [-.0024, .0024]) tube(g, strap.map(v => v.clone().add(new T.Vector3(0, 0, d))), .0024, plain(color, .3))
  const button = new T.Mesh(new T.SphereGeometry(.0042, 10, 8), plain('#a89a78', .3, .7))
  button.position.copy(p(foot.side > 0 ? open : Math.PI - open, .009))
  g.add(button)
  slab(g, foot, .009, .0025, footbed('#9a7452'), .87)
  return g
}

// A moulded plastic house slipper: a thick sole and one broad band over the toes.
export function slipper(foot: Foot, color: string, seed: number) {
  const g = new T.Group()
  const shape: Upper = { from: .47, to: .82, height: [[.47, .037], [.62, .042], [.82, .028]] }
  const plastic = rubber(color, .42), base = .019
  slab(g, foot, 0, .01, rubber('#4a4640'), 1.04)
  slab(g, foot, .01, .009, plastic, 1.05)
  upper(g, foot, shape, base - .003, cloth(color), cloth('#8a867c'), seed)
  for (const t of [.47, .82]) tube(g, Array.from({ length: 13 }, (_, i) => skin(foot, shape, base - .003, t, i / 12 * Math.PI, .99)), .0022, plastic)
  slab(g, foot, .018, .0025, footbed(color), .93)
  return g
}

// A rubber thong: white footbed over a coloured sole, the strap in a Y from between the toes.
export function thong(foot: Foot, color: string) {
  const g = new T.Group(), strap = rubber(color, .55)
  slab(g, foot, 0, .008, strap, 1.02)
  slab(g, foot, .008, .009, footbed('#d6d0bc'), 1)
  const x = (t: number, across: number) => bend(foot, t) + across * halfWidth(foot, t)
  const v = (t: number, across: number, y: number) => new T.Vector3(x(t, across), y, along(foot, t))
  const toe = -foot.side * .22
  for (const s of [-1, 1]) tube(g, [v(.48, s * .86, .017), v(.6, s * .72 + toe * .2, .034), v(.71, (s * .24 + toe) / 1.3, .038), v(.79, toe, .033)], .0036, strap)
  tube(g, [v(.79, toe, .034), v(.8, toe, .017)], .0032, strap)
  return g
}

// A painted two-door almirah of framed timber: fielded panels in mitred mouldings, one glazed light with a faded
// curtain behind, two drawers on turned feet, a shirt hung on its front and luggage stored on top. .91 wide,
// about .45 deep and 2.2 m to the top of the load. Own frame: floor at y 0, back toward -z. Make and wear inferred.
import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { random, type XYZ } from '../../../../engine/objects'
import { hangingShirt } from '../clothesline/shirt'
import { finish, type Finish } from './finishes'

const back = -.205, front = .19, half = .43, foot = .09, head = 1.66
// The doors: their back face, thickness and extent. 'face' is the front of the frame.
const thick = .022, face = front + thick, sill = .385, top = 1.635, lockRail = .93

function collector(seed: number) {
  const sorted = new Map<Finish, T.BufferGeometry[]>()
  const rng = random(seed)
  let frame = new T.Matrix4()
  // Lays the map at true scale on whichever face a triangle shows, grain upright unless 'along' turns it.
  function add(name: Finish, source: T.BufferGeometry, along = false) {
    const shape = source.index ? source.toNonIndexed() : source
    const at = shape.attributes.position, up = shape.attributes.normal
    const uv = new Float32Array(at.count * 2), shift = rng()
    for (let i = 0; i < at.count; i += 3) {
      const n = [0, 1, 2].map(k => Math.abs(up.getComponent(i, k) + up.getComponent(i + 1, k) + up.getComponent(i + 2, k)))
      const flat = n.indexOf(Math.max(...n))
      let [u, v] = flat === 0 ? [2, 1] : flat === 1 ? [0, 2] : [0, 1]
      if (along) [u, v] = [v, u]
      for (let k = i; k < i + 3; k++) {
        uv[k * 2] = at.getComponent(k, u) / .8 + shift
        uv[k * 2 + 1] = at.getComponent(k, v) / .8 + shift * 2.7
      }
    }
    shape.setAttribute('uv', new T.BufferAttribute(uv, 2))
    shape.applyMatrix4(frame)
    if (!sorted.has(name)) sorted.set(name, [])
    sorted.get(name)!.push(shape)
  }
  function box(name: Finish, size: XYZ, at: XYZ, ease = .003, turn: XYZ = [0, 0, 0]) {
    const r = Math.min(ease, Math.min(...size) * .4)
    const shape = r > .0008 ? new RoundedBoxGeometry(...size, 1, r) : new T.BoxGeometry(...size)
    shape.applyMatrix4(new T.Matrix4().makeRotationFromEuler(new T.Euler(...turn))).translate(...at)
    add(name, shape, size[0] > size[1] * 2)
  }
  function rod(name: Finish, a: XYZ, b: XYZ, radius: number, sides = 10) {
    const from = new T.Vector3(...a), along = new T.Vector3(...b).sub(from), length = along.length()
    const shape = new T.CylinderGeometry(radius, radius, length, sides)
    shape.applyQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 1, 0), along.normalize()))
    add(name, shape.translate((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2))
  }
  function tube(name: Finish, points: XYZ[], radius: number) {
    const path = new T.CatmullRomCurve3(points.map(p => new T.Vector3(...p)), false, 'catmullrom', .3)
    add(name, new T.TubeGeometry(path, points.length * 8, radius, 6))
  }
  // A turned shape from [radius, distance] pairs, standing along y, or out of a face along z.
  function lathe(name: Finish, profile: [number, number][], at: XYZ, outward = false) {
    const shape = new T.LatheGeometry(profile.map(([r, y]) => new T.Vector2(r, y)), 20)
    if (outward) shape.rotateX(Math.PI / 2)
    add(name, shape.translate(...at))
  }
  // Runs a profile of [inset, depth] pairs round a rectangle with mitred corners: a moulding, or with 'field' a
  // raised panel closed by its flat middle.
  function moulding(name: Finish, wide: number, high: number, at: XYZ, profile: [number, number][], field = false, turn = 0) {
    const points: number[] = []
    const ring = ([inset, z]: [number, number]) => {
      const x = wide / 2 - inset, y = high / 2 - inset
      return [[-x, -y, z], [x, -y, z], [x, y, z], [-x, y, z]]
    }
    const quad = (a: number[], b: number[], c: number[], d: number[]) => points.push(...a, ...b, ...c, ...a, ...c, ...d)
    for (let i = 1; i < profile.length; i++) {
      const outer = ring(profile[i - 1]), inner = ring(profile[i])
      for (let k = 0; k < 4; k++) quad(outer[k], outer[(k + 1) % 4], inner[(k + 1) % 4], inner[k])
    }
    if (field) { const [a, b, c, d] = ring(profile[profile.length - 1]); quad(a, b, c, d) }
    const shape = new T.BufferGeometry()
    shape.setAttribute('position', new T.Float32BufferAttribute(points, 3))
    shape.computeVertexNormals()
    add(name, shape.rotateY(turn).translate(...at))
  }
  // A sheet that keeps its own UVs: a picture laid once across it.
  function sheet(name: Finish, shape: T.BufferGeometry) {
    const flat = shape.toNonIndexed().applyMatrix4(frame)
    if (!sorted.has(name)) sorted.set(name, [])
    sorted.get(name)!.push(flat)
  }
  // A flat patch of wear lying just proud of a face.
  function patch(name: Finish, wide: number, high: number, at: XYZ, roll = 0, turn = 0) {
    sheet(name, new T.PlaneGeometry(wide, high).rotateZ(roll).rotateY(turn).translate(...at))
  }
  // Whatever 'draw' adds is swung about an upright axis through 'pivot'.
  function swung(pivot: XYZ, angle: number, draw: () => void) {
    const was = frame
    frame = new T.Matrix4().makeTranslation(...pivot).multiply(new T.Matrix4().makeRotationY(angle))
      .multiply(new T.Matrix4().makeTranslation(-pivot[0], -pivot[1], -pivot[2]))
    draw()
    frame = was
  }
  function build(group: T.Group) {
    for (const [name, shapes] of sorted) {
      const mesh = new T.Mesh(mergeGeometries(shapes), finish(name))
      const wear = name === 'chips' || name === 'grime'
      mesh.castShadow = !wear && name !== 'glass'
      mesh.receiveShadow = true
      if (wear) mesh.userData.excludeFromBake = true
      group.add(mesh)
    }
  }
  return { add, box, rod, tube, lathe, moulding, sheet, patch, swung, build, rng }
}
type Kit = ReturnType<typeof collector>

// The cornice and the plinth rail are one section each, lofted round the case from [overhang, height] pairs.
function band(kit: Kit, steps: [number, number][]) {
  for (let i = 1; i < steps.length; i++) {
    const [a, low] = steps[i - 1], [b, high] = steps[i]
    const corner = (out: number, y: number) => [[-half - out, y, back], [-half - out, y, face + out * .6], [half + out, y, face + out * .6], [half + out, y, back]]
    const under = corner(a, low), over = corner(b, high), points: number[] = []
    for (let k = 0; k < 4; k++) {
      const n = (k + 1) % 4
      points.push(...under[k], ...under[n], ...over[n], ...under[k], ...over[n], ...over[k])
    }
    const shape = new T.BufferGeometry()
    shape.setAttribute('position', new T.Float32BufferAttribute(points, 3))
    shape.computeVertexNormals()
    kit.add('paint', shape, true)
  }
}

function carcass(kit: Kit) {
  const { box, moulding, lathe, add } = kit
  const deep = front - back, mid = (front + back) / 2, tall = head - foot
  for (const s of [-1, 1]) {
    box('paint', [.022, tall, deep], [s * (half - .011), foot + tall / 2, mid], .002)
    // Framed sides: two stiles and three rails standing on the side board, a bead inside each opening.
    const x = s * (half + .004), turn = s * Math.PI / 2
    for (const z of [back + .028, front - .028]) box('paint', [.008, tall, .056], [x, foot + tall / 2, z], .002)
    for (const [y, high] of [[foot + .05, .1], [lockRail, .07], [head - .04, .08]]) box('paint', [.008, high, deep - .112], [x, y, mid], .002)
    for (const [low, high] of [[foot + .1, lockRail - .035], [lockRail + .035, head - .08]])
      moulding('paint', deep - .112, high - low, [s * half, (low + high) / 2, mid], [[0, .0085], [.006, .011], [.012, .004], [.018, .0005]], false, turn)
  }
  box('inside', [half * 2 - .044, tall, .008], [0, foot + tall / 2, back + .004], 0)
  for (const y of [foot + .012, sill - .016, head - .012]) box('paint', [half * 2 - .044, .022, deep - .006], [0, y, mid], .002)
  // Posts beside the doors and the rails above and below them.
  for (const s of [-1, 1]) box('paint', [.024, tall, thick], [s * (half - .012), foot + tall / 2, front + thick / 2], .004)
  box('paint', [half * 2 - .048, head - top - .003, thick], [0, (head + top) / 2, front + thick / 2], .002)
  box('paint', [half * 2 - .048, .03, thick], [0, sill - .019, front + thick / 2], .002)
  band(kit, [[.001, head - .012], [.008, head], [.008, head + .012], [.02, head + .02], [.032, head + .04], [.034, head + .048], [.026, head + .052], [.026, head + .064], [-.01, head + .064]])
  box('paint', [half * 2 + .04, .006, deep + .04], [0, head + .062, mid + .012], .002)
  // A scalloped apron between turned feet.
  const apron = new T.Shape()
  apron.moveTo(-half + .03, foot + .012)
  apron.lineTo(-half + .03, .045)
  apron.quadraticCurveTo(-.32, .09, -.2, .068)
  apron.quadraticCurveTo(-.1, .052, 0, .036)
  apron.quadraticCurveTo(.1, .052, .2, .068)
  apron.quadraticCurveTo(.32, .09, half - .03, .045)
  apron.lineTo(half - .03, foot + .012)
  add('paint', new T.ExtrudeGeometry(apron, { depth: .012, bevelEnabled: true, bevelSize: .003, bevelThickness: .003, bevelSegments: 2 }).translate(0, 0, front + .003), true)
  for (const x of [-half + .035, half - .035]) for (const z of [back + .04, face - .035]) {
    lathe('wood', [[0, 0], [.02, 0], [.022, .01], [.016, .018], [.024, .04], [.031, .062], [.026, .072], [.033, .08], [.033, foot + .002], [0, foot + .002]], [x, 0, z])
  }
}

// A plate with a keyhole, screwed to the face.
function escutcheon({ box, rod, patch }: Kit, x: number, y: number, z: number) {
  patch('grime', .09, .13, [x, y, z + .0006])
  box('brass', [.022, .052, .004], [x, y, z + .002], .0018)
  rod('inside', [x, y + .003, z + .003], [x, y + .003, z + .0046], .0045)
  box('inside', [.0035, .012, .0012], [x, y - .006, z + .004], 0)
  for (const s of [-1, 1]) rod('brass', [x, y + s * .019, z + .003], [x, y + s * .019, z + .0052], .0028, 8)
}

function door(kit: Kit, side: -1 | 1) {
  const { box, rod, tube, lathe, moulding, sheet, patch, add } = kit
  const inner = side * .0015, outer = side * (half - .026), wide = Math.abs(outer - inner), x = (inner + outer) / 2
  const stile = .052, open = wide - stile * 2
  for (const s of [-1, 1]) box('paint', [stile, top - sill, thick], [x + s * (wide - stile) / 2, (sill + top) / 2, front + thick / 2], .0035)
  const rails: [number, number][] = [[sill, sill + .075], [lockRail - .045, lockRail + .045], [top - .06, top]]
  for (const [low, high] of rails) box('paint', [open, high - low, thick - .001], [x, (low + high) / 2, front + thick / 2 - .0005], .0015)
  const bead: [number, number][] = [[-.007, face - .001], [-.003, face + .005], [.003, face + .006], [.008, face], [.012, face - .009]]
  for (const [i, [low, high]] of [[rails[0][1], rails[1][0]], [rails[1][1], rails[2][0]]].entries()) {
    const tall = high - low, y = (low + high) / 2
    moulding('paint', open, tall, [x, y, 0], bead)
    if (side < 0 && i === 1) {
      // Reeded glass, its flutes upright, with a curtain gathered on a wire behind.
      const pane = new T.PlaneGeometry(open - .016, tall - .016, 96, 1), at = pane.attributes.position
      for (let k = 0; k < at.count; k++) at.setZ(k, Math.abs(Math.sin(at.getX(k) * Math.PI / .012)) * .0022)
      pane.computeVertexNormals()
      add('glass', pane.translate(x, y, front + .009))
      const cloth = new T.PlaneGeometry(open + .02, tall, 60, 12), hang = cloth.attributes.position
      for (let k = 0; k < hang.count; k++) {
        const u = hang.getX(k), down = .5 - hang.getY(k) / tall
        hang.setZ(k, Math.sin(u * 190 + Math.sin(u * 41) * 2) * (.003 + down * .006))
      }
      cloth.computeVertexNormals()
      sheet('curtain', cloth.translate(x, y - .012, front - .012))
      rod('brass', [x - open / 2, high - .028, front - .006], [x + open / 2, high - .028, front - .006], .003, 6)
    } else {
      moulding('panel', open - .02, tall - .02, [x, y, 0], [[0, front + .008], [.012, front + .008], [.034, front + .017], [.04, front + .0185]], true)
    }
  }
  // Butt hinges: three knuckles on the pin and the screwed leaf beside them.
  for (const y of [sill + .13, top - .13]) {
    for (const k of [-1, 0, 1]) rod('iron', [outer + side * .002, y + k * .021 - .0095, face + .003], [outer + side * .002, y + k * .021 + .0095, face + .003], .0055, 10)
    for (const end of [-.033, .033]) rod('iron', [outer + side * .002, y + end - .003, face + .003], [outer + side * .002, y + end + .003, face + .003], .0035, 8)
    box('iron', [.016, .064, .002], [outer - side * .009, y, face + .0008], 0)
    for (const k of [-.02, 0, .02]) rod('rust', [outer - side * .011, y + k, face + .001], [outer - side * .011, y + k, face + .0028], .0028, 8)
    patch('grime', .035, .12, [outer - side * .012, y - .07, face + .0012])
  }
  // One knob beside the meeting edge, with the keyhole under it.
  const reach = side * .028
  lathe('brass', [[0, 0], [.012, 0], [.012, .003], [.0055, .006], [.0055, .013], [.012, .019], [.014, .025], [.009, .031], [0, .032]], [reach, lockRail + .085, face], true)
  patch('grime', .1, .17, [reach, lockRail + .08, face + .0005])
  escutcheon(kit, reach, lockRail + .006, face)
  if (side > 0) {
    // The key left in its lock, a red tassel on its ring.
    const y = lockRail + .006
    rod('brass', [reach, y + .003, face + .004], [reach, y + .003, face + .02], .0028, 8)
    add('brass', new T.TorusGeometry(.009, .0022, 6, 18).rotateY(Math.PI / 2).translate(reach, y + .003, face + .028))
    tube('red', [[reach, y - .006, face + .028], [reach + .002, y - .024, face + .025], [reach, y - .034, face + .018]], .0012)
    lathe('red', [[0, 0], [.009, .002], [.006, .034], [.0042, .042], [.0048, .048], [0, .053]], [reach, y - .087, face + .018])
  }
  // Paint knocked off where the doors meet and at the foot.
  patch('chips', .03, .16, [side * .014, lockRail - .1 - side * .09, face + .0007])
  patch('chips', .2, .05, [x + side * .05, sill + .022, face + .0007], side * .04)
}

function drawer(kit: Kit, side: -1 | 1, out: number) {
  const { box, lathe, moulding, patch } = kit
  const x = side * .2015, y = .246, wide = .399, high = .2, z = face + out
  box('paint', [wide, high, thick], [x, y, z - thick / 2], .004)
  if (out > 0) for (const s of [-1, 1]) box('wood', [.01, high - .04, out + .02], [x + s * (wide / 2 - .016), y - .008, front - .01 + out / 2], .001)
  moulding('paint', wide - .05, high - .05, [x, y, 0], [[-.006, z - .0005], [-.002, z + .0045], [.004, z + .005], [.008, z - .0005]])
  lathe('wood', [[0, 0], [.014, 0], [.008, .007], [.008, .012], [.018, .02], [.018, .027], [.011, .032], [0, .033]], [x, y - .012, z], true)
  escutcheon(kit, x, y + .042, z)
  patch('grime', .13, .1, [x, y - .012, z + .0006])
  patch('chips', .17, .045, [x - side * .07, y - high / 2 + .021, z + .0007])
}

// A suitcase on its back: two shells with a seam, strap, catches, corner caps and a carrying handle.
function suitcase({ box, rod, tube }: Kit, name: Finish, x: number, y: number, wide: number, high: number, deep: number, turn: number) {
  const z = .005, cos = Math.cos(turn), sin = Math.sin(turn)
  const at = (u: number, v: number, w: number): XYZ => [x + u * cos + w * sin, y + v, z - u * sin + w * cos]
  const rot: XYZ = [0, turn, 0]
  box(name, [wide, high * .44, deep], at(0, high * .22, 0), .022, rot)
  box(name, [wide, high * .54, deep], at(0, high * .73, 0), .022, rot)
  box('inside', [wide - .016, high * .04, deep - .016], at(0, high * .45, 0), 0, rot)
  for (const s of [-1, 1]) {
    box('leather', [.026, high + .006, .004], at(s * wide * .31, high / 2, deep / 2 + .002), .0015, rot)
    box('brass', [.032, .022, .005], at(s * wide * .31, high * .46, deep / 2 + .006), .002, rot)
    for (const v of [.018, high - .018]) box('leather', [.042, .034, .042], at(s * (wide / 2 - .018), v, deep / 2 - .018), .012, rot)
    rod('brass', at(s * .055, high * .57, deep / 2), at(s * .055, high * .57, deep / 2 + .012), .007)
  }
  tube('leather', [at(-.055, high * .57, deep / 2 + .012), at(-.035, high * .5, deep / 2 + .03), at(.035, high * .5, deep / 2 + .03), at(.055, high * .57, deep / 2 + .012)], .0075)
}

function load(kit: Kit, seed: number) {
  const { box, tube, rng } = kit
  const y = head + .065
  const cases: Finish[] = ['leather', 'vinyl', 'canvas']
  suitcase(kit, cases[seed % 3], -.08, y, .62, .2, .36, (rng() - .5) * .1)
  suitcase(kit, cases[(seed + 1) % 3], -.11, y + .202, .5, .15, .31, (rng() - .5) * .22)
  // A carton tied with string beside them, its flaps not quite level.
  box('card', [.17, .19, .3], [.335, y + .095, -.01], .006)
  for (const s of [-1, 1]) box('card', [.082, .005, .296], [.335 + s * .042, y + .194, -.01], .001, [0, 0, s * .06])
  tube('cord', [[.248, y + .002, .03], [.246, y + .19, .03], [.3, y + .202, .032], [.37, y + .203, .028], [.424, y + .19, .03], [.422, y + .002, .03]], .0022)
  tube('cord', [[.33, y + .002, .143], [.334, y + .186, .144], [.335, y + .204, .06], [.334, y + .204, -.08]], .0022)
}

export function almirah(seed = 1) {
  const kit = collector(seed), { box, rod, rng, patch } = kit
  const group = new T.Group()
  group.name = 'almirah'
  carcass(kit)
  door(kit, -1)
  // The right door has sagged and stands a little open. The rail for the hanger is screwed to it and swings too.
  const pivot: XYZ = [half - .026, 0, face], ajar = .035 + rng() * .04
  const rail = face + .055, hang = .235, height = 1.6
  kit.swung(pivot, ajar, () => {
    door(kit, 1)
    for (const x of [hang - .075, hang + .075]) {
      box('iron', [.014, .038, .004], [x, height + .004, face + .002], .001)
      rod('iron', [x, height, face + .002], [x, height, rail], .004, 8)
    }
    rod('iron', [hang - .085, height, rail], [hang + .085, height, rail], .005, 10)
  })
  drawer(kit, -1, 0)
  drawer(kit, 1, .012)
  load(kit, seed)
  // Kicks and mop water along the foot, rubbed corners and dust run down from the cornice.
  for (const s of [-1, 1]) {
    patch('grime', .42, .2, [s * .2, .11, face + .009])
    patch('chips', .03, .3, [s * (half - .012), .2 + rng() * .15, face + .0008])
    patch('chips', .025, .2, [s * (half - .012), .85 + rng() * .4, face + .0008])
    patch('chips', .05, .24, [s * (half + .0088), .22, face - .05], 0, s * Math.PI / 2)
    patch('grime', .36, .3, [s * (half + .0086), .2, 0], 0, s * Math.PI / 2)
  }
  kit.build(group)
  const shirt = hangingShirt(['#d6d2c4', '#8fa3ad', '#b9a58a'][seed % 3], 11 + seed % 17)
  shirt.position.set(hang - pivot[0], height, rail - pivot[2]).applyAxisAngle(new T.Vector3(0, 1, 0), ajar)
  shirt.position.x += pivot[0]
  shirt.position.z += pivot[2]
  shirt.rotation.y = ajar
  group.add(shirt)
  return group
}

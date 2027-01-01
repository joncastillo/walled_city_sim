import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { rod, wire } from '../../../../engine/objects'
import { canvasMap } from '../../../materials/canvas-map'
import { frameUV, grilleFinish } from './grille-finish'
import { hewnStone, noise } from './hewn'
import { hangingPaper } from './paper'

// P33: a fine close mesh in a thin iron frame, rough stone to one side and a drain pipe with a rusty box to the other.
// Built facing +z on a solid wall: nothing here reaches behind z = .002.
export function grilleWindow(o: T.Object3D, w: number, h: number, r: () => number) {
  const paint = (base: string, rust: number, streak: string, metal = 0, rough = .75) => new T.MeshStandardMaterial({
    metalness: metal, roughness: rough, map: canvasMap(128, 512, c => {
      c.fillStyle = base; c.fillRect(0, 0, 128, 512)
      for (let i = 0; i < 2600; i++) { c.fillStyle = i % 3 ? 'rgba(14,10,8,.22)' : 'rgba(205,198,186,.13)'; c.fillRect(r() * 128, r() * 512, 1 + r() * 3, 1 + r() * 3) }
      // Rust breaks through in ragged patches, each running down into a stain.
      for (let i = 0; i < rust; i++) {
        const x = r() * 128, y = r() * 512, s = 3 + r() * r() * 16
        const run = c.createLinearGradient(0, y, 0, y + s * 7)
        run.addColorStop(0, streak + 'a0'); run.addColorStop(1, streak + '00')
        c.fillStyle = run; c.fillRect(x - s * .3, y, s * .6, s * 7)
        for (let k = 0; k < 22; k++) { c.fillStyle = ['#5c2c14d0', '#3a1c10e0', '#7e4a22a0'][k % 3]; c.beginPath(); c.arc(x + (r() - .5) * s * 2, y + (r() - .5) * s, .6 + r() * s * .3, 0, 7); c.fill() }
      }
    })
  })
  const iron = paint('#2b2b28', 26, '#4a2410', .25, .65), steel = paint('#6a665c', 18, '#54290f', .4, .55)
  const cast = paint('#69665d', 30, '#4c2a16', .2, .7), boxed = paint('#4f463a', 34, '#3c1c0c', .2, .72)
  const lead = new T.MeshStandardMaterial({ color: '#151311', roughness: .55 })
  const add = <G extends T.BufferGeometry>(g: G, m: T.Material, x: number, y: number, z: number) => {
    const mesh = new T.Mesh(g, m); mesh.position.set(x, y, z); o.add(mesh); return mesh
  }
  const plate = (x: number, y: number, z: number, sx: number, sy: number, sz: number, m: T.Material) =>
    add(new RoundedBoxGeometry(sx, sy, sz, 2, Math.min(sx, sy, sz) * .3), m, x, y, z)
  const screw = (x: number, y: number, z: number, size = .0055) => {
    add(new T.SphereGeometry(size, 8, 4, 0, Math.PI * 2, 0, Math.PI / 2), steel, x, y, z).rotation.x = Math.PI / 2
  }
  const top = h / 2

  // The sides of the reveal, in shadow, stopping short of the frame.
  const shade = new T.MeshStandardMaterial({ color: '#0d0b09', roughness: 1 })
  for (const s of [-1, 1]) { plate(s * (w / 2 - .007), 0, .039, .012, h, .046, shade); plate(0, s * (top - .007), .039, w - .0264, .012, .046, shade) }

  // Angle iron: uprights run through, rails and the middle bar fit between them; bolted at corners and middle.
  const bolts = [-top + .016, -h * .17, h * .2, top - .016]
  const railWidth = w - .0644, frame = grilleFinish(h, railWidth, bolts)
  for (const s of [-1, 1]) {
    const x = s * (w / 2 - .016)
    const post = plate(x, 0, .075, .032, h, .022, frame)
    const rail = plate(0, s * (top - .016), .075, railWidth, .032, .022, frame)
    frameUV(post.geometry, s < 0 ? 0 : 1, h)
    frameUV(rail.geometry, s < 0 ? 2 : 3, railWidth)
    for (const y of bolts) screw(x, y, .086)
  }
  plate(-w * .12, 0, .0784, .012, h - .0644, .008, iron)

  // Welded mesh, knocked in low on the right and never quite true.
  const dent = (x: number, y: number) => -.008 * Math.exp(-(((x - w * .2) / .09) ** 2 + ((y + h * .24) / .13) ** 2)) + (noise(x * 17, y * 17, 3) - .5) * .0016
  const strand = (ax: number, ay: number, bx: number, by: number, z: number, radius: number) => {
    const points = Array.from({ length: 13 }, (_, i) => {
      const x = T.MathUtils.lerp(ax, bx, i / 12), y = T.MathUtils.lerp(ay, by, i / 12)
      return new T.Vector3(x, y, z + dent(x, y))
    })
    add(new T.TubeGeometry(new T.CatmullRomCurve3(points), 16, radius, 4), steel, 0, 0, 0)
  }
  // Stop at the inside edges of the angle iron. The brace sits on the lane side of both layers.
  const span = w / 2 - .0322, rise = top - .0322
  for (let x = -w / 2 + .045; x < span; x += .034) {
    strand(x, -rise, x + (r() - .5) * .004, rise, .0688, .0011)
  }
  for (let y = -top + .04; y < rise; y += .022) {
    strand(-span, y, span, y + (r() - .5) * .004, .0717, .0016)
  }

  // Old paper still wired up behind the mesh, and what has dropped from it onto the foot of the reveal.
  hangingPaper(o, w, h, r, steel, dent)

  // The stone jamb: rough courses, long and short, bedded in mortar that feathers out over the wall.
  const edge = -w / 2 - .012, foot = -top - .2, head = top + .2
  const courses: { y: number, tall: number, long: number }[] = []
  for (let y = foot; y < head - .03;) {
    const tall = Math.min(.065 + r() * .085, head - y)
    // The last stones at each end are stubs, so the jamb dies into the wall instead of stopping square.
    const end = Math.min(1, .5 + Math.min(y + tall / 2 - foot, head - y - tall / 2) / .2)
    const long = .103 + .061 * noise(y * 4, 8, 13) + .022 * r()
    courses.push({ y, tall, long: long * end })
    y += tall
  }
  const tones = ['#6a6458', '#575248', '#766c58', '#4c4a43'].map((tone, i) => stoneSkin(tone, 31 + i, true))
  const set = (x0: number, x1: number, y0: number, y1: number, z0: number, z1: number, m: T.Material, rough = .75) =>
    add(hewnStone(x1 - x0, y1 - y0, z1 - z0, r() * 97, rough), m, (x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2)
  // Rake the bed just behind the faces. Carry the same small tilt across both sides of each joint.
  const seat = .074
  const joint = (x: number, y: number) => (edge - x) * .11 * (noise(y * 8, 4, 13) - .5)
  for (const { y, tall, long } of courses) {
    const split = r() < .35 && long > .13 ? .4 + r() * .25 : 1
    for (const [from, to] of split < 1 ? [[0, split], [split, 1]] : [[0, 1]]) {
      const left = edge - to * long, right = edge - from * long - (from ? .011 : 0)
      const face = .094 + r() * .016
      const stone = set(left, right, y + .002, y + tall - .002, seat, face, tones[Math.floor(r() * 4)], .54)
      outOfSquare(stone, r() * 97, joint)
    }
  }
  // How far the stones reach at height y, eased between courses.
  const mid = courses.map(c => [c.y + c.tall / 2, c.long])
  const reach = (y: number) => {
    const k = mid.findIndex(m => m[0] > y)
    if (k <= 0) return mid[k ? mid.length - 1 : 0][1]
    return T.MathUtils.lerp(mid[k - 1][1], mid[k][1], (y - mid[k - 1][0]) / (mid[k][0] - mid[k - 1][0]))
  }
  const bed = new T.PlaneGeometry(1, 1, 26, 224), p = bed.attributes.position, uv = bed.attributes.uv
  // The mortar fills the joints to a little behind the stone faces. Its first column is the return beside the
  // frame, which turns back to the wall so that no slot shows behind the stones.
  const inner = edge + .0035
  for (let i = 0; i < p.count; i++) {
    const column = 26 - i % 27, u = Math.max(0, column - 1) / 25, v = p.getY(i) + .5
    const ends = Math.min(1, v / .07, (1 - v) / .07)
    // The head and foot are broken off unevenly across their width, never drawn out to a point.
    const chip = noise(u * 5, v > .5 ? 3 : 9, 8) * .032 + noise(u * 17, v > .5 ? 4 : 12, 8) * .012
    const broken = chip * (v > .5 ? -1 : 1) * (1 - Math.min(1, Math.min(v, 1 - v) / .12))
    const y = T.MathUtils.lerp(foot - .055, head + .055, v) + broken
    // The broken render follows several courses at a time, with smaller chips along the lip.
    const lip = .046 + .043 * (noise(y * 8, 2, 8) - .5)
    const fracture = .011 * (noise(y * 148, 3, 7) - .5) + .012 * (noise(y * 53, 5, 8) - .5)
    // Keep small breaks at the wall, fading them before the shoulder of the render.
    const out = reach(y) + lip * (.6 + .4 * ends) + fracture * u ** 7
    const x = inner - u * (out + inner - edge)
    // Keep the bed behind the blocks. Recess it gradually into the wall along the torn perimeter.
    const margin = Math.min((1 - u) * out, Math.min(v, 1 - v) * (head - foot + .11))
    const grit = .006 * noise(x * 55, y * 55, 4) + .003 * noise(x * 170, y * 170, 6)
    const seating = T.MathUtils.smoothstep(margin, 0, .039 + grit)
    const thick = .0042 + (seat - .0046 - grit * (1 - .88 * seating)) * seating
    p.setXYZ(i, x, y, column ? Math.max(.0042, thick) : .0042)
    // Unwrap the sloping edge so aggregate keeps its scale as the surface turns away.
    const wrap = column ? .7 * (thick - seat) : thick
    uv.setXY(i, (x + wrap) / .3, y / .3)
  }
  bed.computeVertexNormals()
  add(bed, stoneSkin('#60594c', 77), 0, 0, 0)
  // A dressed stone head and a heavy sill, weathered as rough as the jamb and built out from the wall.
  const dressed = stoneSkin('#77736a', 53)
  set(edge + .004, w / 2 + .016, top + .002, top + .038, .004, .112, dressed, .35)
  set(edge + .004, -.008, -top - .098, -top - .003, .004, .146, dressed, .35)
  set(-.004, w / 2 + .034, -top - .104, -top - .006, .004, .139, dressed, .35)
  // Mortar raked back in the sill's one joint.
  plate(-.006, -top - .054, .066, .0036, .08, .124, stoneSkin('#60594c', 77))

  // The drain pipe comes out of the wall above and goes back into it below, held by strapped clips.
  const px = w / 2 + .085, pz = .08
  const run = (a: T.Vector3Like, b: T.Vector3Like, radius: number) => {
    const path = new T.LineCurve3(new T.Vector3().copy(a), new T.Vector3().copy(b))
    add(new T.TubeGeometry(path, 4, radius, 20), cast, 0, 0, 0)
  }
  const elbow = (x: number, y: number, dir: number, radius: number) => {
    const path = new T.CubicBezierCurve3(new T.Vector3(x, y, pz), new T.Vector3(x, y + dir * .045, pz), new T.Vector3(x, y + dir * .075, .05), new T.Vector3(x, y + dir * .075, .006))
    add(new T.TubeGeometry(path, 14, radius, 20), cast, 0, 0, 0)
    add(new T.TorusGeometry(radius + .003, .008, 8, 24), cast, x, y + dir * .075, .012)
  }
  const low = -top - .2, step = h * .28
  run({ x: px, y: low, z: pz }, { x: px, y: step, z: pz }, .045)
  run({ x: px - .012, y: step, z: pz }, { x: px - .012, y: top + .2, z: pz }, .034)
  elbow(px, low, -1, .045); elbow(px - .012, top + .2, 1, .034)
  // The sockets where the lengths joint, the upper one stepping down to the smaller bore.
  const socket = (x: number, y: number, below: number, above: number, tall: number) => add(new T.CylinderGeometry(above, below, tall, 24), cast, x, y, pz)
  socket(px, step, .052, .05, .05); socket(px - .006, step + .036, .05, .036, .022)
  socket(px, -h * .42, .051, .051, .035); socket(px, low + .012, .052, .052, .024)
  for (const [x, y, radius] of [[px, -h * .3, .045], [px - .012, h * .37, .034]]) {
    const strap = add(new T.TorusGeometry(radius + .003, .005, 6, 20, Math.PI), iron, x, y, pz)
    strap.rotation.x = Math.PI / 2; strap.scale.z = 2.2
    plate(x, y, (.004 + pz - radius) / 2, .024, .026, pz - radius - .004, iron)
    for (const s of [-1, 1]) {
      rod(o, [x + s * (radius + .003), y, pz], [x + s * (radius + .018), y, .008], .0045, iron, 6)
      plate(x + s * (radius + .018), y, .008, .02, .03, .008, iron); screw(x + s * (radius + .018), y, .012)
    }
  }

  // The fuse box on its backboard in front of the pipe, hooded, with a hinged lid and hasp.
  const bx = w / 2 + .045, by = -h * .08
  plate(bx, by, .128, .12, .152, .004, lead)
  plate(bx, by, .1515, .106, .128, .044, boxed)
  plate(bx, by - .002, .175, .09, .108, .004, boxed)
  plate(bx, by + .072, .154, .128, .012, .056, iron).rotation.x = .16
  for (const y of [-.034, .034]) rod(o, [bx - .047, by + y - .012, .178], [bx - .047, by + y + .012, .178], .004, iron, 8)
  plate(bx + .036, by, .1805, .012, .024, .005, steel)
  for (const s of [-1, 1]) for (const t of [-1, 1]) screw(bx + s * .034, by + t * .045, .178, .004)
  // Two leads leave by glands in its foot, hang slack behind the basket and pass into the wall.
  for (const [dx, sag] of [[-.034, -.006], [-.014, .012]]) {
    const x = bx + dx
    add(new T.CylinderGeometry(.008, .008, .014, 8), lead, x, by - .07, .14)
    wire(o, [[x, by - .075, .14], [x, -h * .2, .129], [x + sag, -h * .3, .129], [w / 2 + .012 + dx * .2, -h * .39, .11], [w / 2 + .012 + dx * .2, -h * .44, .004]], .0038, lead)
  }
  // A shallow wire basket hung from hooks under the box.
  const lip = -h * .25, base = -h * .34, back = .137, front = .174, x0 = bx - .052, x1 = bx + .052
  for (const y of [lip, base]) for (const [a, b] of [[[x0, back], [x1, back]], [[x1, back], [x1, front]], [[x1, front], [x0, front]], [[x0, front], [x0, back]]])
    rod(o, [a[0], y, a[1]], [b[0], y, b[1]], y === lip ? .003 : .0022, steel, 6)
  for (let i = 0; i <= 6; i++) {
    const x = T.MathUtils.lerp(x0, x1, i / 6)
    wire(o, [[x, lip, front], [x, base + .006, front], [x, base, front - .006], [x, base, back], [x, lip, back]], .0017, steel)
  }
  for (const x of [x0, x1]) wire(o, [[x, lip, front], [x, by - .08, .165], [x + (bx - x) * .2, by - .064, .165]], .002, steel)
}

// Trim the exposed end more than the frame side. Compress the back against the bed without
// letting the face sink through it. The tilt varies continuously between the two mortar joints.
function outOfSquare(stone: T.Mesh<T.BoxGeometry>, seed: number, joint: (x: number, y: number) => number) {
  const g = stone.geometry, p = g.attributes.position
  const { width, height, depth } = g.parameters
  const colors = new T.BufferAttribute(new Float32Array(p.count * 3), 3)
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i)
    const u = x / width, v = y / height, t = z / depth + .5
    const slope = noise(seed, 2, 6) > .5 ? v : -v
    const chip = .47 * T.MathUtils.smoothstep(slope, .04, .62)
    const across = .02 + .12 * noise(v * 3.3 + seed, u > 0 ? 4 : 11, seed) + (u < 0 ? chip : 0)
    const up = .012 + .065 * noise(u * 2.6 + seed, v > 0 ? 7 : 15, seed)
    const px = x * (1 - across * Math.abs(u) * 2)
    const py = y * (1 - up * (v * 2) ** 2)
    const wx = stone.position.x + px, wy = stone.position.y + py
    p.setXYZ(i, px, py + joint(wx, wy), z < 0 ? depth * (4 * t ** 3 - .5) : z)
    // Dirt collects in the joints and damp darkens the courses below the sill.
    const damp = T.MathUtils.smoothstep(-wy + .16 * noise(wx * 41, wy * 6, 3), .52, .76)
    const shade = (.48 + .52 * T.MathUtils.smoothstep(t, .1, .84)) * (1 - .42 * damp)
    colors.setXYZ(i, shade, shade, shade * (1 - .09 * damp))
  }
  g.setAttribute('color', colors)
  g.computeVertexNormals()
}

// Broken stone, mottled and pitted, drawn once for each tone over one shared relief.
const skins = new Map<string, T.MeshStandardMaterial>()
let relief: T.Texture | undefined
function stoneSkin(base: string, seed: number, vertexColors = false) {
  const key = [base, seed, vertexColors].join()
  let skin = skins.get(key)
  if (skin) return skin
  const paint = (tone: { r: number, g: number, b: number }, seed: number, lime: boolean) => canvasMap(256, 256, c => {
    const pixels = c.createImageData(256, 256)
    const broad = tile(4, seed), mid = tile(17, seed + 1), fine = tile(43, seed + 2), grit = tile(128, seed + 3), pale = tile(6, seed + 9)
    for (let y = 0; y < 256; y++) for (let x = 0; x < 256; x++) {
      // Fine aggregate and scattered dark pores break up the soft limewash at arm's length.
      const grain = noise(x, y, 81)
      const fleck = grain < .055 ? -.41 : grain > .96 ? .32 : (grain - .5) * .22
      const k = 1 + fleck + (broad(x, y) - .5) * .7 + (mid(x, y) - .5) * .55 + (fine(x, y) - .5) * .45 + (grit(x, y) - .5) * .3
      // Old limewash hangs on in pale clouds.
      const wash = lime ? Math.min(.6, Math.max(0, pale(x, y) - .62) * 1.4) : 0
      const [red, green, blue] = [tone.r, tone.g, tone.b].map(t => 255 * T.MathUtils.lerp(t * k, .7, wash))
      pixels.data.set([red, green, blue, 255], (y * 256 + x) * 4)
    }
    c.putImageData(pixels, 0, 0)
  })
  if (!relief) {
    relief = paint({ r: .5, g: .5, b: .5 }, 5, false)
    relief.colorSpace = T.NoColorSpace
  }
  skin = new T.MeshStandardMaterial({
    vertexColors, map: paint(new T.Color(base).convertLinearToSRGB(), seed, true), bumpMap: relief, bumpScale: 1.4, roughness: .93
  })
  skins.set(key, skin)
  return skin
}

// Smooth noise on a 256 pixel sheet with so many cells a side, wrapping so that the finish tiles.
function tile(cells: number, seed: number) {
  const values = Array.from({ length: cells * cells }, (_, i) => noise(i % cells * 7.13, Math.floor(i / cells) * 3.71, seed + .5))
  const value = (x: number, y: number) => values[y % cells * cells + x % cells]
  return (px: number, py: number) => {
    const x = px * cells / 256, y = py * cells / 256, X = Math.floor(x), Y = Math.floor(y)
    const u = T.MathUtils.smoothstep(x - X, 0, 1), v = T.MathUtils.smoothstep(y - Y, 0, 1)
    return T.MathUtils.lerp(T.MathUtils.lerp(value(X, Y), value(X + 1, Y), u), T.MathUtils.lerp(value(X, Y + 1), value(X + 1, Y + 1), u), v)
  }
}

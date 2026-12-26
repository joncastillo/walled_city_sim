import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { rod, wire } from '../../../engine/objects'
import { canvasMap } from '../../../materials/canvas-map'
import { hewnStone, noise } from './hewn'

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
  const add = (g: T.BufferGeometry, m: T.Material, x: number, y: number, z: number) => {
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
  for (const s of [-1, 1]) { plate(s * (w / 2 - .007), 0, .039, .012, h, .046, shade); plate(0, s * (top - .007), .039, w - .026, .012, .046, shade) }

  // Angle iron: uprights run through, rails and the middle bar fit between them; bolted at corners and middle.
  for (const s of [-1, 1]) {
    plate(s * (w / 2 - .016), 0, .075, .032, h, .022, iron)
    plate(0, s * (top - .016), .075, w - .063, .032, .022, iron)
    for (const y of [-top + .016, -h * .17, h * .2, top - .016]) screw(s * (w / 2 - .016), y, .086)
  }
  plate(-w * .12, 0, .072, .012, h - .063, .008, iron)

  // Welded mesh, knocked in low on the right and never quite true.
  const dent = (x: number, y: number) => -.008 * Math.exp(-(((x - w * .2) / .09) ** 2 + ((y + h * .24) / .13) ** 2)) + (noise(x * 17, y * 17, 3) - .5) * .0016
  const strand = (ax: number, ay: number, bx: number, by: number, z: number, radius: number) => {
    const points = Array.from({ length: 13 }, (_, i) => {
      const x = T.MathUtils.lerp(ax, bx, i / 12), y = T.MathUtils.lerp(ay, by, i / 12)
      return new T.Vector3(x, y, z + dent(x, y))
    })
    add(new T.TubeGeometry(new T.CatmullRomCurve3(points), 16, radius, 4), steel, 0, 0, 0)
  }
  for (let x = -w / 2 + .045; x < w / 2 - .03; x += .034) strand(x, -top + .02, x + (r() - .5) * .004, top - .02, .0688, .0011)
  for (let y = -top + .04; y < top - .03; y += .022) strand(-w / 2 + .02, y, w / 2 - .02, y + (r() - .5) * .004, .0711, .0016)

  // Old paper gone soft behind the mesh: creased, torn at the edges, browned and water marked.
  const sheetPaint = (base: string) => new T.MeshStandardMaterial({ roughness: 1, side: T.DoubleSide, map: canvasMap(256, 256, c => {
    c.fillStyle = base; c.fillRect(0, 0, 256, 256)
    for (let i = 0; i < 40; i++) {
      const x = r() * 256, y = r() * 256, s = 10 + r() * 60, g = c.createRadialGradient(x, y, s * .3, x, y, s)
      g.addColorStop(0, 'rgba(70,46,20,.16)'); g.addColorStop(.85, 'rgba(52,32,14,.3)'); g.addColorStop(1, 'rgba(52,32,14,0)')
      c.fillStyle = g; c.fillRect(x - s, y - s, s * 2, s * 2)
    }
    for (let i = 0; i < 2500; i++) { c.fillStyle = i % 2 ? 'rgba(30,20,10,.18)' : 'rgba(220,210,180,.1)'; c.fillRect(r() * 256, r() * 256, 1 + r() * 2, 1) }
    // Print too faded and soaked to read: broken grey rules, no words.
    for (let y = 22; y < 236; y += 13) for (let x = 24; x < 226; x += 9 + r() * 12) { c.fillStyle = 'rgba(40,34,28,' + (.12 + r() * .28) + ')'; c.fillRect(x, y + r() * 2, 4 + r() * 9, 3) }
    const low = c.createLinearGradient(0, 130, 0, 256); low.addColorStop(0, 'rgba(30,20,10,0)'); low.addColorStop(1, 'rgba(30,20,10,.65)')
    c.fillStyle = low; c.fillRect(0, 130, 256, 126)
  }) })
  // A torn sheet hung from its head: width and length, where its head is, and how far it swings.
  const hung = (x: number, y: number, wide: number, long: number, lean: number, seed: number, tone: string) => {
    const g = new T.PlaneGeometry(wide, long, 14, 22), p = g.attributes.position
    for (let i = 0; i < p.count; i++) {
      const u = p.getX(i) / wide, v = .5 - p.getY(i) / long
      // Ragged outline: the sides wander in and the foot is torn away on a slant.
      const px = u * wide * (1 - .35 * noise(v * 7, u > 0 ? 3 : 9, seed) - .2 * v) + lean * v * v * long
      const py = -v * long * (1 - .4 * v ** 6 * noise(u * 9, 1, seed + 4))
      const crease = (noise(u * 5, v * 7, seed) - .5) * .016 + (noise(u * 14, v * 18, seed + 1) - .5) * .005
      // Pinned flat at the head, bellying and curling away lower down.
      p.setXYZ(i, px, py, T.MathUtils.clamp(crease * Math.min(1, v * 4) - .022 * Math.sin(v * 2.4) + .012 * u * u * v * 4, -.034, .006))
    }
    g.computeVertexNormals()
    add(g, sheetPaint(tone), x, y, .06)
    rod(o, [x - .012, y - .004, .0645], [x + .012, y + .002, .0715], .0012, steel, 5)
  }
  hung(w * .26, -h * .1, .12, .27, -.12, 5, '#968b70')
  hung(w * .11, -h * .22, .075, .17, .2, 23, '#7a735e')
  // What has dropped off lies crumpled on the foot of the reveal.
  for (let i = 0; i < 4; i++) {
    const g = new T.IcosahedronGeometry(1, 3), p = g.attributes.position, size = .022 + r() * .016
    for (let k = 0; k < p.count; k++) {
      const x = p.getX(k), y = p.getY(k), z = p.getZ(k), f = .55 + noise(x * 2.4 + i * 5, y * 2.4, z * 2.4) * .9
      p.setXYZ(k, x * f * size * 1.5, Math.max(-.35, y * f) * size * .7, z * f * .018)
    }
    g.computeVertexNormals()
    add(g, sheetPaint(i % 2 ? '#857b62' : '#686350'), w * (.04 + i * .09), -top + .014 + size * .25, .04)
  }

  // The stone jamb: rough courses, long and short, bedded in mortar that feathers out over the wall.
  const edge = -w / 2 - .012, foot = -top - .2, head = top + .2
  const courses: { y: number, tall: number, long: number }[] = []
  for (let y = foot, i = 0; y < head - .03; i++) {
    const tall = Math.min(.065 + r() * .085, head - y)
    // The last stones at each end are stubs, so the jamb dies into the wall instead of stopping square.
    const end = Math.min(1, .5 + Math.min(y + tall / 2 - foot, head - y - tall / 2) / .2)
    courses.push({ y, tall, long: ((i % 2 ? .105 : .15) + r() * .035) * end })
    y += tall
  }
  const tones = ['#6a6458', '#575248', '#766c58', '#4c4a43'].map((tone, i) => stoneSkin(tone, 31 + i))
  const set = (x0: number, x1: number, y0: number, y1: number, z0: number, z1: number, m: T.Material, rough = .75) =>
    add(hewnStone(x1 - x0, y1 - y0, z1 - z0, r() * 97, rough), m, (x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2)
  for (const { y, tall, long } of courses) {
    const split = r() < .35 && long > .13 ? .4 + r() * .25 : 1
    for (const [from, to] of split < 1 ? [[0, split], [split, 1]] : [[0, 1]])
      set(edge - to * long, edge - from * long - (from ? .011 : 0), y + .003, y + tall - .003, .022, .092 + r() * .028, tones[Math.floor(r() * 4)])
  }
  // How far the stones reach at height y, eased between courses.
  const reach = (y: number) => {
    const mid = courses.map(c => [c.y + c.tall / 2, c.long])
    const k = mid.findIndex(m => m[0] > y)
    if (k <= 0) return mid[k ? mid.length - 1 : 0][1]
    return T.MathUtils.lerp(mid[k - 1][1], mid[k][1], (y - mid[k - 1][0]) / (mid[k][0] - mid[k - 1][0]))
  }
  const bed = new T.PlaneGeometry(1, 1, 12, 130), p = bed.attributes.position, uv = bed.attributes.uv
  for (let i = 0; i < p.count; i++) {
    const u = .5 - p.getX(i), v = p.getY(i) + .5, y = T.MathUtils.lerp(foot - .055, head + .055, v)
    const ends = Math.min(1, v / .07, (1 - v) / .07)
    const out = (reach(y) + .014 + (noise(y * 23, 2, 8) - .5) * .06 + (noise(y * 80, 5, 8) - .5) * .018) * (.1 + .9 * ends)
    const x = edge - u * Math.max(.012, out)
    // Thick under the stones, thinning to a skin at its broken edge.
    const thick = .004 + .036 * Math.min(1, (1 - u) * 2.6) * ends + (noise(x * 55, y * 55, 4) - .5) * .01 * (1 - u) * ends
    p.setXYZ(i, x, y, Math.max(.0042, thick))
    uv.setXY(i, x / .3, y / .3)
  }
  bed.computeVertexNormals()
  add(bed, stoneSkin('#6e675a', 77), 0, 0, 0)
  // Grit caught on the ledges of the lower courses.
  for (const { y, long } of courses.slice(0, 6)) for (let i = 0; i < 7; i++) {
    const size = .003 + r() * r() * .006
    add(hewnStone(size * 1.5, size, size, r() * 50), tones[i % 4], edge - r() * long * .9, y + .004, .096 + r() * .008)
  }

  // A dressed stone head and a heavy sill, weathered as rough as the jamb and built out from the wall.
  const dressed = stoneSkin('#77736a', 53)
  set(edge + .004, w / 2 + .016, top + .002, top + .038, .004, .112, dressed, .35)
  set(edge + .004, -.008, -top - .098, -top - .003, .004, .146, dressed, .35)
  set(-.004, w / 2 + .034, -top - .104, -top - .006, .004, .139, dressed, .35)
  // Mortar raked back in the sill's one joint.
  plate(-.006, -top - .054, .066, .02, .08, .124, stoneSkin('#6e675a', 77))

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
  // Paint lifting and rust blisters along the angle frame.
  const flake = new T.MeshStandardMaterial({ color: '#59564c', roughness: .9 }), blister = new T.MeshStandardMaterial({ color: '#4a2412', roughness: .95 })
  for (let i = 0; i < 60; i++) {
    const side = i % 2 ? 1 : -1, size = .002 + r() * r() * .008
    const [x, y] = i % 3 ? [side * (w / 2 - .016 + (r() - .5) * .022), (r() - .5) * h * .96] : [(r() - .5) * (w - .08), side * (top - .016 + (r() - .5) * .022)]
    add(hewnStone(size, size * (1 + r()), size * .25, i), i % 5 < 2 ? flake : blister, x, y, .0862)
  }
}

// Broken stone, mottled and pitted, drawn once for each tone over one shared relief.
const skins = new Map<string, T.MeshStandardMaterial>()
let relief: T.Texture | undefined
function stoneSkin(base: string, seed: number) {
  let skin = skins.get(base)
  if (skin) return skin
  const paint = (tone: { r: number, g: number, b: number }, seed: number, lime: boolean) => canvasMap(256, 256, c => {
    const pixels = c.createImageData(256, 256)
    const broad = tile(4, seed), mid = tile(17, seed + 1), fine = tile(43, seed + 2), grit = tile(128, seed + 3), pale = tile(6, seed + 9)
    for (let y = 0; y < 256; y++) for (let x = 0; x < 256; x++) {
      const k = 1 + (broad(x, y) - .5) * .7 + (mid(x, y) - .5) * .55 + (fine(x, y) - .5) * .45 + (grit(x, y) - .5) * .3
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
  skin = new T.MeshStandardMaterial({ map: paint(new T.Color(base).convertLinearToSRGB(), seed, true), bumpMap: relief, bumpScale: 2.5, roughness: .93 })
  skins.set(base, skin)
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

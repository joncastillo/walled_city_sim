import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { rod, wire } from '../../../../engine/objects'
import { canvasMap } from '../../../materials/canvas-map'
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

  // Old paper still wired up behind the mesh, and what has dropped from it onto the foot of the reveal.
  hangingPaper(o, w, h, r, steel, dent)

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
    for (const [from, to] of split < 1 ? [[0, split], [split, 1]] : [[0, 1]]) {
      const stone = set(edge - to * long, edge - from * long - (from ? .011 : 0), y + .003, y + tall - .003, .007, .09 + r() * .022, tones[Math.floor(r() * 4)], 1)
      outOfSquare(stone.geometry, r() * 97)
    }
  }
  // How far the stones reach at height y, eased between courses.
  const reach = (y: number) => {
    const mid = courses.map(c => [c.y + c.tall / 2, c.long])
    const k = mid.findIndex(m => m[0] > y)
    if (k <= 0) return mid[k ? mid.length - 1 : 0][1]
    return T.MathUtils.lerp(mid[k - 1][1], mid[k][1], (y - mid[k - 1][0]) / (mid[k][0] - mid[k - 1][0]))
  }
  const bed = new T.PlaneGeometry(1, 1, 26, 130), p = bed.attributes.position, uv = bed.attributes.uv
  // The mortar fills the joints to a little behind the stone faces. Its first column is the return beside the
  // frame, which turns back to the wall so that no slot shows behind the stones.
  const inner = -w / 2 - .0015
  for (let i = 0; i < p.count; i++) {
    const column = 26 - i % 27, u = Math.max(0, column - 1) / 25, v = p.getY(i) + .5
    const ends = Math.min(1, v / .07, (1 - v) / .07)
    // The head and foot are broken off unevenly across their width, never drawn out to a point.
    const broken = (noise(u * 5, v > .5 ? 3 : 9, 8) * .05 + noise(u * 17, v > .5 ? 4 : 12, 8) * .018) * (v > .5 ? -1 : 1) * (1 - Math.min(1, Math.min(v, 1 - v) / .12))
    const y = T.MathUtils.lerp(foot - .03, head + .03, v) + broken
    const out = (reach(y) + .014 + (noise(y * 23, 2, 8) - .5) * .06 + (noise(y * 80, 5, 8) - .5) * .018) * (.65 + .35 * ends)
    const x = inner - u * Math.max(.012, out + edge - inner)
    // Full between the stones, thinning to a skin at its broken edge.
    // It stands less proud towards the end stones and drops to a skin only beyond them.
    const inside = Math.min(y - foot, head - y)
    const stands = .026 + .04 * T.MathUtils.clamp(inside / .16, 0, 1)
    const full = .004 + stands * T.MathUtils.smoothstep((1 - u) * 2.2, 0, 1) * T.MathUtils.clamp(1 + inside / .025, 0, 1)
    const thick = full + ((noise(x * 55, y * 55, 4) - .5) * .012 + (noise(x * 170, y * 170, 6) - .5) * .005) * (1 - u) * ends
    p.setXYZ(i, x, y, column ? Math.max(.0042, thick) : .0042)
    uv.setXY(i, (column ? x : x + thick) / .3, y / .3)
  }
  bed.computeVertexNormals()
  add(bed, stoneSkin('#7d7565', 77), 0, 0, 0)
  // Crumbs of mortar and grit caught in the lower joints.
  for (const { y, long } of courses.slice(3, 9)) for (let i = 0; i < 7; i++) {
    const size = .004 + r() * r() * .007
    add(hewnStone(size * 1.5, size, size, r() * 50), tones[i % 4], edge - r() * long * .55, y, .072 + r() * .006)
  }

  // A dressed stone head and a heavy sill, weathered as rough as the jamb and built out from the wall.
  const dressed = stoneSkin('#77736a', 53)
  set(edge + .004, w / 2 + .016, top + .002, top + .038, .004, .112, dressed, .35)
  set(edge + .004, -.008, -top - .098, -top - .003, .004, .146, dressed, .35)
  set(-.004, w / 2 + .034, -top - .104, -top - .006, .004, .139, dressed, .35)
  // Mortar raked back in the sill's one joint.
  plate(-.006, -top - .054, .066, .02, .08, .124, stoneSkin('#7d7565', 77))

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

// Pulls a stone's corners and sides in unevenly, so that no two are the same shape. Inward only: it stays
// inside the box it was cut for.
function outOfSquare(g: T.BufferGeometry, seed: number) {
  g.computeBoundingBox()
  const size = g.boundingBox!.getSize(new T.Vector3()), p = g.attributes.position
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), u = x / size.x, v = y / size.y
    const across = .02 + .11 * noise(v * 2.3 + seed, u > 0 ? 4 : 11, seed)
    const up = .02 + .13 * noise(u * 2.6 + seed, v > 0 ? 7 : 15, seed)
    p.setXY(i, x * (1 - across * Math.min(1, Math.abs(u) * 2) ** 2), y * (1 - up * Math.min(1, Math.abs(v) * 2) ** 2))
  }
  g.computeVertexNormals()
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

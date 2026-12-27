import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { Bins, rectUV, type Rect, type V3 } from './lot-5-kit'
import { SIG, signalFinish } from './junction-signals-paint'

// The junction's traffic signals: two poles of the British pattern Hong Kong used in the 1980s, one on the city kerb
// at the origin and one on the estate kerb 12.6 m north. Each carries a black three-lamp head with long hoods on a
// yellow backing board, a two-lamp pedestrian head (red man over green man) and a push button unit.
// Source: the brief's description of a 1980s photograph of this junction (scene database P03), which is not on
// this machine. Sizes follow the British standard of the time (300 mm housings, 200 mm lenses, 114 mm pole).
// Which way each head faces is inferred: vehicle heads face the traffic of the near lane (Hong Kong drives on the
// left), pedestrian heads face each other across the road. Vehicles are held on red and the green man shows.
// One pole is modelled, facing +x with the road toward -z; the estate pole is the same geometry turned half round.
const POLE = .057, HEAD = { y: 2.34, module: .33, deep: .22, out: .2 }, WALK = { y: 2.12, module: .3, deep: .2 }

export function build() {
  const g = new T.Group(), b = new Bins(43), finish = signalFinish()
  pole(b, finish)
  vehicleHead(b, finish)
  pedestrianHead(b, finish)
  pushButton(b, finish)
  b.into(g, 'signal')
  const city = g.children[0] as T.Mesh
  city.name = 'signal-city'
  // The estate pole shares the geometry: turned to face west and the road to its south, leaning a hair.
  const estate = new T.Mesh(city.geometry, finish)
  estate.name = 'signal-estate'
  estate.position.set(0, 0, -12.6)
  estate.rotation.set(0, Math.PI, .012)
  g.add(estate)
  // One controller serves the junction: its cabinet stands by the city pole only, so it is not part of the shared pole.
  const c = new Bins(47)
  cabinet(c, finish)
  c.into(g, 'signal-cabinet')
  return g
}

// The pole: a wider base with its access door, a swage, the shaft, a domed cap, and a concrete footing in the kerb.
function pole(b: Bins, m: T.Material) {
  b.lathe(m, [[.15, 0], [.15, .012], [.13, .02]], SIG.concrete, '#ffffff', [0, 0, 0], 16)
  // Turned in four lengths so each takes its own piece of the paint and none is stretched.
  b.lathe(m, [[.078, .01], [.078, .96], [.072, 1.0], [POLE, 1.06]], SIG.grey, '#f2f2ee', [0, 0, 0], 18)
  b.lathe(m, [[POLE, 1.06], [POLE, 1.95]], SIG.grey, '#ffffff', [0, 0, 0], 18)
  b.lathe(m, [[POLE, 1.95], [POLE, 2.8]], SIG.grey, '#f6f6f2', [0, 0, 0], 18)
  b.lathe(m, [[POLE, 2.8], [POLE, 3.62], [.05, 3.66], [.03, 3.685], [0, 3.69]], SIG.grey, '#ffffff', [0, 0, 0], 18)
  // Rust where the base meets the footing: a low ragged collar over the paint.
  b.shape(m, skirt(48, i => [Math.cos(i / 48 * Math.PI * 2) * .0792, Math.sin(i / 48 * Math.PI * 2) * .0792], .012, .012, .07, b.rnd), SIG.rust, '#8f8478')
  // Access door on the pavement side, rolled to the base's curve and standing 3 mm proud, with its two
  // triangular-headed bolts.
  b.shape(m, new T.CylinderGeometry(.081, .081, .34, 8, 1, true, -.55, 1.1), SIG.grey, '#e2e4e0', [0, .58, 0])
  for (const y of [.45, .71]) b.shape(m, new T.CylinderGeometry(.008, .008, .006, 3).rotateX(Math.PI / 2), SIG.zinc, '#6a6c68', [0, y, .084])
  // Number plate, a torn bill and a band clamp or two on the shaft.
  b.plate(m, SIG.plate, [0, 1.62, POLE + .004], [.09, .045, .003], '#ffffff', [0, Math.PI, 0])
  b.card(m, SIG.bill, [-.035, 1.32, .046], .075, .11, '#ffffff', [0, Math.PI * .8, 0], geo => {
    const p = geo.attributes.position
    for (let i = 0; i < p.count; i++) p.setZ(i, (p.getX(i) / .075) ** 2 * -.035)
  })
  for (const y of [1.9, 3.5]) b.lathe(m, [[POLE + .003, y], [POLE + .005, y + .003], [POLE + .005, y + .022], [POLE + .003, y + .025]], SIG.zinc, '#ffffff', [0, 0, 0], 18)
}

// Rust creeping up from a foot: a band round an outline (points given anticlockwise seen from above) whose top
// edge is ragged, low in most places and climbing here and there, so it does not end on a ruled line.
function skirt(count: number, at: (i: number) => [number, number], y0: number, low: number, high: number, rnd: () => number, closed = true) {
  const points: number[] = [], index: number[] = [], last = closed ? count : count - 1
  let lift = rnd()
  for (let i = 0; i <= last; i++) {
    const [x, z] = at(i % count)
    // The height wanders rather than jumps, and the band closes on the height it began with.
    lift = T.MathUtils.clamp(lift + (rnd() - .5) * .55, 0, 1)
    const top = closed && i === last ? points[4] : y0 + low + (high - low) * lift ** 2
    points.push(x, y0, z, x, top, z)
    if (i) { const a = (i - 1) * 2; index.push(a, a + 1, a + 2, a + 2, a + 1, a + 3) }
  }
  const geo = new T.BufferGeometry()
  geo.setAttribute('position', new T.Float32BufferAttribute(points, 3))
  geo.setAttribute('uv', new T.Float32BufferAttribute(points.length / 3 * 2, 2))
  geo.setIndex(index)
  geo.computeVertexNormals()
  return geo
}

// A point of a head given in the head's own frame (it looks along -z) moved to where the head is mounted.
function mount(at: V3, yaw: number) {
  const cos = Math.cos(yaw), sin = Math.sin(yaw)
  return (x: number, y: number, z: number): V3 => [at[0] + x * cos + z * sin, at[1] + y, at[2] - x * sin + z * cos]
}

// A hood of sheet alloy over one lens: long at the top and cut back to nothing under the lens. It is a shell with
// an outer and an inner skin 4 mm apart, joined round the front lip and at the two cut ends, so the edge has body.
// The inside of a burning lamp's hood takes its own swatch (glow), which the light map lets shine a little.
function hood(radius: number, length: number, glow: Rect | null = null, sides = 22) {
  const spread = Math.PI * .8, thick = .004, inner = (radius - thick) / radius, lining = glow ?? SIG.black
  const points: number[] = [], uvs: number[] = [], index: number[] = []
  for (let i = 0; i <= sides; i++) {
    const a = -spread + i / sides * spread * 2, reach = length * (.22 + .78 * Math.max(0, Math.cos(a * .62)) ** 1.3)
    const x = Math.sin(a) * radius, y = Math.cos(a) * radius, u = i / sides, far = .1 + reach * 2
    const lip: V3 = [x * 1.04 * inner, y * 1.04 * inner - .004, -reach]
    // Five points a station: outer root, outer lip, inner lip (twice: once for the lip, once for the lining), inner root.
    points.push(x, y, 0, x * 1.04, y * 1.04 - .004, -reach, ...lip, ...lip, x * inner, y * inner, 0)
    uvs.push(...rectUV(SIG.black, u, .1), ...rectUV(SIG.black, u, far), ...rectUV(SIG.black, u, far + .02))
    uvs.push(...rectUV(lining, .04 + u * .92, .04 + reach / length * .92), ...rectUV(lining, .04 + u * .92, .04))
    if (i) for (const k of [0, 1, 3]) { const p = (i - 1) * 5 + k, q = i * 5 + k; index.push(p, p + 1, q, q, p + 1, q + 1) }
  }
  // The two cut ends, each closed with its own flat strip.
  for (const i of [0, sides]) {
    const base = points.length / 3
    for (const k of [0, 1, 2, 4]) { points.push(points[(i * 5 + k) * 3], points[(i * 5 + k) * 3 + 1], points[(i * 5 + k) * 3 + 2]); uvs.push(uvs[i * 10], uvs[i * 10 + 1]) }
    index.push(base, base + 1, base + 2, base, base + 2, base + 3)
  }
  const geo = new T.BufferGeometry()
  geo.setAttribute('position', new T.Float32BufferAttribute(points, 3))
  geo.setAttribute('uv', new T.Float32BufferAttribute(uvs, 2))
  geo.setIndex(index)
  geo.computeVertexNormals()
  return geo
}

// A cable gland screwed into the pole: a hexagon nut, a neck and the sleeve the lead leaves by. It points along +x.
function gland(b: Bins, m: T.Material, at: V3) {
  b.lathe(m, [[.017, 0], [.017, .01], [.012, .012], [.012, .026], [.0095, .032]], SIG.zinc, '#77797a', at, 6, [0, 0, -Math.PI / 2])
}

// A lens as a shallow dome, its picture laid on flat from the front.
function dome(rect: Rect, radius: number) {
  const geo = new T.SphereGeometry(radius * 1.7, 20, 5, 0, Math.PI * 2, 0, Math.asin(1 / 1.7)).rotateX(-Math.PI / 2)
  const p = geo.attributes.position, uv = geo.attributes.uv
  geo.translate(0, 0, radius * 1.7 * Math.cos(Math.asin(1 / 1.7)))
  for (let i = 0; i < p.count; i++) uv.setXY(i, ...rectUV(rect, .5 - p.getX(i) / radius * .47, .5 + p.getY(i) / radius * .47))
  return geo
}

// The backing board: a sheet with rounded corners, its picture on the face toward the traffic and zinc elsewhere.
function board(wide: number, high: number, corner: number) {
  const x = wide / 2, y = high / 2, outline = new T.Shape()
  outline.moveTo(-x + corner, -y); outline.lineTo(x - corner, -y); outline.quadraticCurveTo(x, -y, x, -y + corner)
  outline.lineTo(x, y - corner); outline.quadraticCurveTo(x, y, x - corner, y); outline.lineTo(-x + corner, y)
  outline.quadraticCurveTo(-x, y, -x, y - corner); outline.lineTo(-x, -y + corner); outline.quadraticCurveTo(-x, -y, -x + corner, -y)
  const geo = new T.ExtrudeGeometry(outline, { depth: .005, bevelEnabled: false, curveSegments: 5 })
  const p = geo.attributes.position, n = geo.attributes.normal, uv = geo.attributes.uv
  for (let i = 0; i < p.count; i++) {
    const front = n.getZ(i) < -.5
    uv.setXY(i, ...rectUV(front ? SIG.board : SIG.zinc, .5 - p.getX(i) / wide * (front ? 1 : .9), .5 + p.getY(i) / high * (front ? 1 : .9)))
  }
  return geo
}

// The three-lamp head on its backing board, held off the pole on two cast brackets. It faces +x.
function vehicleHead(b: Bins, m: T.Material) {
  const yaw = -Math.PI / 2, at = mount([POLE + HEAD.out + HEAD.deep, HEAD.y, 0], yaw), turn: V3 = [0, yaw, 0]
  const lenses = [SIG.green, SIG.amber, SIG.red], size = HEAD.module
  for (let i = 0; i < 3; i++) {
    const y = size * (i + .5)
    // Housing, its door a shade proud, the hinge side and the catch.
    b.shape(m, new RoundedBoxGeometry(size, size - .006, HEAD.deep, 2, .028), SIG.black, '#ffffff', at(0, y, HEAD.deep / 2), turn)
    b.shape(m, new RoundedBoxGeometry(size - .03, size - .036, .02, 2, .009), SIG.black, '#e9e9e4', at(0, y, -.006), turn)
    for (const dy of [-.09, .09]) b.box(m, at(size / 2 - .004, y + dy, .012), [.014, .045, .022], SIG.black, '#d0d0c8', turn)
    b.box(m, at(-size / 2 + .004, y, .012), [.016, .03, .026], SIG.zinc, '#9a9c98', turn)
    // Lens in its rubber ring, and the hood.
    b.shape(m, new T.TorusGeometry(.107, .011, 6, 24), SIG.black, '#8a8a84', at(0, y, -.018), turn)
    b.shape(m, dome(lenses[i], .102), null, '#ffffff', at(0, y, -.019), turn)
    b.shape(m, hood(.122, .27, i === 2 ? SIG.glowRed : null), null, '#ffffff', at(0, y, -.014), turn)
  }
  // Backing board with rounded corners, yellow to the traffic and bare zinc behind, the head passing through it.
  const wide = .72, high = 1.3, mid = size * 1.5
  b.shape(m, board(wide, high, .07), null, '#ffffff', at(0, mid, .05), turn)
  // Stiffening angles on the back of the board.
  for (const dy of [-.5, .5]) b.box(m, at(0, mid + dy, .066), [wide - .06, .03, .024], SIG.zinc, '#b3b5b0', turn)
  // Brackets: a cast arm top and bottom from pole to head, each with a clamp band round the pole and a cable gland.
  for (const y of [-.035, size * 3 + .035]) {
    b.box(m, at(0, y, HEAD.deep + HEAD.out / 2 - .02), [.07, .05, HEAD.out + .12], SIG.black, '#d8d8d0', turn)
    b.lathe(m, [[POLE + .004, -.03], [POLE + .012, -.026], [POLE + .012, .026], [POLE + .004, .03]], SIG.black, '#c9c9c2', [0, HEAD.y + y, 0], 18)
    b.shape(m, new T.CylinderGeometry(.034, .034, .03, 12), SIG.black, '#bdbdb6', at(0, y + (y < 0 ? .04 : -.04), HEAD.deep / 2), turn)
  }
  // The lead from a gland in the pole up into the bottom of the head.
  gland(b, m, [POLE - .003, HEAD.y - .3, 0])
  b.tube(m, [at(0, -.3, HEAD.deep + HEAD.out), at(0, -.2, HEAD.deep + HEAD.out - .05), at(.02, -.12, HEAD.deep * .7), at(0, -.01, HEAD.deep / 2)], .009, SIG.black, '#4a4a46', 6)
}

// The pedestrian head on the road side of the pole: red man over green man, square hoods.
function pedestrianHead(b: Bins, m: T.Material) {
  const yaw = 0, at = mount([0, WALK.y, -POLE - .07 - WALK.deep], yaw), turn: V3 = [0, yaw, 0], size = WALK.module
  const men = [SIG.greenMan, SIG.redMan]
  for (let i = 0; i < 2; i++) {
    const y = size * (i + .5)
    b.shape(m, new RoundedBoxGeometry(size, size - .006, WALK.deep, 2, .024), SIG.black, '#ffffff', at(0, y, WALK.deep / 2), turn)
    b.shape(m, new RoundedBoxGeometry(size - .028, size - .034, .018, 2, .008), SIG.black, '#e9e9e4', at(0, y, -.005), turn)
    b.card(m, men[i], at(0, y, -.0155), .215, .215, '#ffffff', turn)
    // Hood: a top sheet and two cheeks, each tapering toward the front.
    b.box(m, at(0, y + .118, -.09), [.24, .003, .17], SIG.black, '#ffffff', [.06, yaw, 0])
    for (const side of [-1, 1]) {
      const cheek = new T.Shape([new T.Vector2(0, .118), new T.Vector2(-.17, .108), new T.Vector2(-.06, -.1), new T.Vector2(0, -.118)])
      // Drawn out to the sheet's thickness, so the cheek has an edge.
      const geo = new T.ExtrudeGeometry(cheek, { depth: .003, bevelEnabled: false }).translate(0, 0, -.0015).rotateY(-Math.PI / 2)
      const p = geo.attributes.position, uv = geo.attributes.uv
      for (let k = 0; k < p.count; k++) uv.setXY(k, ...rectUV(SIG.black, .2 - p.getZ(k) * 2, .5 + p.getY(k) * 2))
      b.shape(m, geo, null, '#ffffff', at(side * .119, y, -.012), turn)
    }
    for (const dy of [-.08, .08]) b.box(m, at(size / 2 - .004, y + dy, .012), [.012, .04, .02], SIG.black, '#d0d0c8', turn)
  }
  // Its lead comes out of the pole through a gland and loops up into the lower lamp.
  gland(b, m, [POLE - .003, WALK.y - .22, -.01])
  b.tube(m, [[POLE, WALK.y - .22, -.01], [POLE + .03, WALK.y - .24, -.05], [.03, WALK.y - .12, -POLE - .09], at(0, .01, WALK.deep / 2)], .008, SIG.black, '#4a4a46', 6)
  for (const y of [.05, size * 2 - .05]) {
    b.box(m, at(0, y, WALK.deep + .03), [.06, .045, .1], SIG.black, '#d8d8d0', turn)
    b.lathe(m, [[POLE + .004, -.026], [POLE + .011, -.022], [POLE + .011, .022], [POLE + .004, .026]], SIG.black, '#c9c9c2', [0, WALK.y + y, 0], 18)
  }
}

// The push button unit at hand height on the pavement side: a yellow case, black face, steel button, lit WAIT.
function pushButton(b: Bins, m: T.Material) {
  const at = mount([0, 1.08, POLE + .012], Math.PI), turn: V3 = [0, Math.PI, 0]
  b.shape(m, new RoundedBoxGeometry(.125, .25, .085, 2, .012), SIG.yellow, '#ffffff', at(0, 0, .042), turn)
  b.plate(m, SIG.button, at(0, -.03, -.002), [.105, .16, .004], '#ffffff', turn)
  b.plate(m, SIG.wait, at(0, .088, -.002), [.1, .05, .004], '#ffffff', turn)
  b.shape(m, new T.CylinderGeometry(.021, .024, .016, 16).rotateX(Math.PI / 2), SIG.zinc, '#d8dad6', at(0, -.058, -.012), turn)
  b.shape(m, new T.TorusGeometry(.028, .005, 6, 18), SIG.zinc, '#8a8c88', at(0, -.058, -.005), turn)
  b.lathe(m, [[POLE + .004, -.02], [POLE + .01, -.016], [POLE + .01, .016], [POLE + .004, .02]], SIG.zinc, '#ffffff', [0, 1.08, 0], 18)
}

// The controller cabinet on the city pavement behind the pole: a grey steel cupboard on a concrete plinth, its door
// to the pavement (+z) with a pressed louvre, a swing handle with a padlock and a lifting eye on top. Its place and
// pattern are invented.
function cabinet(b: Bins, m: T.Material) {
  const x = -.85, z = .5, w = .62, h = 1.12, d = .38, foot = .1, face = z + d / 2
  // Plinth, cast a little out of square.
  b.shape(m, new RoundedBoxGeometry(w + .12, foot, d + .12, 2, .012), SIG.concrete, '#ffffff', [x, foot / 2, z], [0, .02, 0])
  // The case: folded sheet with soft corners, and rust along its foot where water stands on the plinth.
  b.shape(m, new RoundedBoxGeometry(w, h, d, 2, .012), SIG.caseGrey, '#e6e7e2', [x, foot + h / 2, z])
  {
    // The ragged rust runs round the four sides a millimetre and a half outside the paint.
    const hw = w / 2 + .0015, hd = d / 2 + .0015, steps = 22, corners: [number, number][] = [[-hw, hd], [hw, hd], [hw, -hd], [-hw, -hd]]
    const round = (i: number): [number, number] => { const side = Math.floor(i / steps) % 4, t = i % steps / steps, a = corners[side], c = corners[(side + 1) % 4]; return [x + a[0] + (c[0] - a[0]) * t, z + a[1] + (c[1] - a[1]) * t] }
    b.shape(m, skirt(steps * 4, round, foot, .012, .085, b.rnd), SIG.rust, '#9a8f84')
  }
  // A shallow cap pitched to the back, overhanging all round, with a turned-down drip edge on each side.
  const top = foot + h, over = .03, pitch = .035
  b.box(m, [x, top + .016, z], [w + over * 2, .004, d + over * 2], SIG.caseGrey, '#d2d4ce', [-pitch, 0, 0])
  for (const s of [-1, 1]) {
    b.box(m, [x + s * (w / 2 + over), top + .004, z], [.004, .028, d + over * 2], SIG.grey, '#c4c6c0', [-pitch, 0, 0])
    b.box(m, [x, top + .004 + s * (d / 2 + over) * pitch, z + s * (d / 2 + over)], [w + over * 2, .028, .004], SIG.grey, '#c4c6c0')
  }
  b.box(m, [x, top + .006, z], [w - .02, .014, d - .02], SIG.grey, '#9a9c98')
  b.shape(m, new T.TorusGeometry(.018, .005, 6, 12), SIG.zinc, '#8f918d', [x, top + .034, z])
  // The door: a dark shut line all round it, then the leaf standing 7 mm proud with eased edges.
  const dw = w - .06, dh = h - .08, dy = foot + h / 2
  b.box(m, [x, dy, face + .0006], [dw + .014, dh + .014, .0012], SIG.dark, '#3a3a38')
  b.shape(m, new RoundedBoxGeometry(dw, dh, .007, 1, .003), SIG.caseGrey, '#f2f3ee', [x, dy, face + .0045])
  const skin = face + .008
  // Three hinge knuckles on the left edge, each with its pin head.
  for (const y of [.2, .58, .96]) {
    b.rod(m, [x - dw / 2 - .006, foot + y - .035, skin - .002], [x - dw / 2 - .006, foot + y + .035, skin - .002], .008, SIG.zinc, '#a2a49f', 8, true)
    b.rod(m, [x - dw / 2 - .006, foot + y + .035, skin - .002], [x - dw / 2 - .006, foot + y + .04, skin - .002], .0095, SIG.zinc, '#7c7e7a', 8, true)
  }
  // The louvre: a pressed frame round a dark opening, six slats tipped to shed rain.
  const lw = w - .2, ly = foot + h - .23, lh = .19
  b.box(m, [x, ly, skin + .0004], [lw, lh, .0008], SIG.dark, '#ffffff')
  for (const s of [-1, 1]) {
    b.box(m, [x + s * (lw / 2 + .007), ly, skin + .005], [.014, lh + .028, .01], SIG.grey, '#dcdeda')
    b.box(m, [x, ly + s * (lh / 2 + .007), skin + .005], [lw, .014, .01], SIG.grey, '#dcdeda')
  }
  for (let i = 0; i < 6; i++) b.box(m, [x, ly + lh / 2 - .02 - i * .03, skin + .007], [lw, .024, .0025], SIG.grey, i % 2 ? '#c9cbc5' : '#d2d4ce', [.75, 0, 0])
  // Swing handle on the lock side: an escutcheon, the lever hanging down, a staple and a brass padlock through it.
  const hx = x + dw / 2 - .06, hy = foot + .62
  b.box(m, [hx, hy, skin + .002], [.036, .15, .004], SIG.zinc, '#8d8f8b')
  b.shape(m, new T.CylinderGeometry(.014, .016, .02, 12).rotateX(Math.PI / 2), SIG.zinc, '#b8bab6', [hx, hy + .045, skin + .012])
  b.shape(m, new RoundedBoxGeometry(.02, .115, .012, 1, .004), SIG.zinc, '#c4c6c2', [hx, hy, skin + .024], [0, 0, .03])
  b.shape(m, new T.TorusGeometry(.011, .003, 5, 10, Math.PI).rotateY(Math.PI / 2), SIG.zinc, '#9a9c98', [hx, hy - .075, skin + .003], [Math.PI / 2, 0, 0])
  b.shape(m, new T.TorusGeometry(.011, .0028, 5, 12), SIG.zinc, '#d0d2ce', [hx + .002, hy - .092, skin + .012], [.2, Math.PI / 2 - .3, 0])
  b.shape(m, new RoundedBoxGeometry(.03, .026, .012, 1, .003), SIG.yellow, '#b89a58', [hx + .004, hy - .114, skin + .011], [.2, -.3, .05])
  b.plate(m, SIG.plate, [x - .02, foot + .62, skin + .0015], [.11, .05, .003], '#ffffff', [0, Math.PI, 0])
  b.card(m, SIG.bill, [x - .12, foot + .42, skin + .0008], .11, .16, '#e9e5d8', [0, Math.PI, .06])
}

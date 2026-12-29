// Shelving and stock of the corner store after study-1: a white shelf unit on the left, a framed cabinet on the
// right, snacks clipped to a rod in front and a tower of yoghurt bottles on the counter.
// Built in true metres: u runs 0 to .825 from the store's left wall, so the holder is stretched twice as wide
// for the half-width placement. Every printed face comes from one picture, an 8 x 8 grid (art/corner-goods).
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { T, box, rod, random, canvasMap } from './kit'
import { artMaterial } from './art'

const BACK = -1.048
// Cells of the picture, counted along the rows.
const METAL = 37

// Moves a geometry's picture coordinates into one cell, or part of it.
function cellUV(geometry: T.BufferGeometry, cell: number, wide = 1, from = 0, to = 1, low = 0, high = 1) {
  const uv = geometry.attributes.uv, inset = .012
  for (let i = 0; i < uv.count; i++) {
    const u = from + Math.min(1, Math.max(0, uv.getX(i))) * (to - from), v = low + uv.getY(i) * (high - low)
    uv.setXY(i, (cell % 8 + inset + u * (wide - 2 * inset)) / 8, 1 - (Math.floor(cell / 8) + 1 - inset - v * (1 - 2 * inset)) / 8)
  }
  return geometry
}

// Collects printed goods, so the whole stock is one mesh.
function printer() {
  const parts: T.BufferGeometry[] = [], films: T.BufferGeometry[] = []
  const turn = new T.Matrix4(), one = new T.Vector3(1, 1, 1)
  const put = (geometry: T.BufferGeometry, x: number, y: number, z: number, yaw = 0, roll = 0, list = parts) => {
    turn.compose(new T.Vector3(x, y, z), new T.Quaternion().setFromEuler(new T.Euler(0, yaw, roll, 'YXZ')), one)
    list.push(geometry.applyMatrix4(turn))
  }
  // A carton standing on y. The sides and top take the label's plain margins.
  const pack = (cell: number, u: number, y: number, z: number, w: number, h: number, d: number, yaw = 0, wide = 1) => {
    const geometry = new T.BoxGeometry(w, h, d), uv = geometry.attributes.uv
    for (let face = 0; face < 6; face++) {
      const part = new T.BufferGeometry().setAttribute('uv', new T.BufferAttribute((uv.array as Float32Array).subarray(face * 8, face * 8 + 8), 2))
      if (face === 4) cellUV(part, cell, wide)
      else if (face === 2 || face === 3) cellUV(part, cell, wide, .02, .98, .01, .08)
      else cellUV(part, cell, wide, .02, .2)
    }
    put(geometry, u, y + h / 2, z, yaw)
  }
  // A tin or bottle: the label sits on the front half and a ringed lid closes the top.
  const tin = (cell: number, u: number, y: number, z: number, radius: number, h: number, lid = METAL) => {
    const body = new T.CylinderGeometry(radius, radius, h, 14, 1, true, Math.PI), uv = body.attributes.uv
    for (let i = 0; i < uv.count; i++) uv.setX(i, (uv.getX(i) - .5) * 1.8 + .5)
    put(cellUV(body, cell), u, y + h / 2, z)
    put(cellUV(new T.CircleGeometry(radius, 14).rotateX(-Math.PI / 2), lid), u, y + h, z)
  }
  // A necked bottle. Its label lies in the middle band of the cell, which wraps the front half.
  const flask = (cell: number, u: number, y: number, z: number, radius: number, h: number, cap = METAL) => {
    const profile = [[0, 0], [.92, 0], [1, .05], [1, .62], [.86, .7], [.42, .79], [.38, .93], [.46, .94], [.46, 1]]
    const body = new T.LatheGeometry(profile.map(([a, b]) => new T.Vector2(a * radius, b * h)), 12, Math.PI)
    const uv = body.attributes.uv, at = body.attributes.position
    for (let i = 0; i < uv.count; i++) uv.setXY(i, (uv.getX(i) - .5) * 1.8 + .5, at.getY(i) / h)
    put(cellUV(body, cell), u, y, z)
    put(cellUV(new T.CircleGeometry(radius * .46, 10).rotateX(-Math.PI / 2), cap), u, y + h, z)
  }
  // A soft packet, puffed in front and flat behind, with crimped ends. y is its middle.
  const skin = (w: number, h: number, puff: number) => {
    const front = new T.PlaneGeometry(w, h, 6, 8), at = front.attributes.position
    for (let i = 0; i < at.count; i++) {
      const s = at.getX(i) / w * 2, t = at.getY(i) / h * 2
      at.setZ(i, puff * Math.sqrt(Math.max(0, 1 - s * s) * Math.max(0, 1 - (t / .84) ** 2)))
      if (Math.abs(t) > .99) at.setY(i, at.getY(i) + (Math.round((s + 1) * 3) % 2 ? .0022 : -.001))
    }
    front.computeVertexNormals()
    return front
  }
  const bag = (cell: number, u: number, y: number, z: number, w: number, h: number, yaw = 0, roll = 0) => {
    put(cellUV(skin(w, h, .009), cell), u, y, z, yaw, roll)
    put(cellUV(new T.PlaneGeometry(w, h).rotateY(Math.PI), cell), u, y, z - .0025, yaw, -roll)
  }
  // Cellophane standing clear of what it holds.
  const film = (u: number, y: number, z: number, w: number, h: number, yaw = 0, roll = 0) => put(skin(w, h, .017), u, y, z + .002, yaw, roll, films)
  return { parts, films, pack, tin, flask, bag, film }
}

// Gloss paint brushed along a board, gone yellow and knocked through to the wood at a few places.
function paintedTimber(tone: string, seed: number, lip = false) {
  const map = canvasMap(256, 256, c => {
    const r = random(seed)
    c.fillStyle = tone
    c.fillRect(0, 0, 256, 256)
    for (let i = 0; i < 260; i++) {
      c.fillStyle = i % 2 ? '#ffffff12' : '#4a3c2414'
      c.fillRect(r() * 256, r() * 256, 20 + r() * 90, 1 + r() * 2)
    }
    // Stock sliding off the shelf takes the paint off the top arris first.
    for (let i = 0; i < (lip ? 72 : 28); i++) {
      const x = r() * 256, y = lip ? r() ** 3 * 48 : r() * 256
      const width = 1 + r() * 5, depth = lip ? 3 + r() * 17 : 1 + r() * 2
      c.fillStyle = '#57412db0'
      c.beginPath()
      c.moveTo(x, y)
      c.lineTo(x + width, y + depth * .24)
      c.lineTo(x + width * .36, y + depth)
      c.fill()
      c.fillStyle = '#dab782aa'
      c.fillRect(x, y, width * .68, depth * .35)
    }
  })
  return new T.MeshStandardMaterial({ map, bumpMap: map, bumpScale: .00045, roughness: lip ? .52 : .42 })
}

// Keep the wood grain along each piece and batch the two finishes separately.
function shelfFrame(g: T.Group) {
  const boards: T.BufferGeometry[] = [], lips: T.BufferGeometry[] = []
  const gap = .0005
  function timber(x: number, y: number, z: number, w: number, h: number, d: number, lip = false) {
    const part = new RoundedBoxGeometry(w, h, d, 1, lip ? .0016 : .001)
    const uv = part.attributes.uv
    for (let i = 0; i < uv.count; i++) {
      const u = uv.getX(i), v = uv.getY(i)
      if (h > w) uv.setXY(i, v * h / .48, u * .1 + x)
      else uv.setX(i, u * w / .48 + y * 1.73)
    }
    const pieces = lip ? lips : boards
    pieces.push(part.translate(x, y, BACK + z))
  }

  // Leave clearance between board, rounded nosing and face posts.
  const depth = .211, nose = .006
  for (const y of [.1, .35, .6, .86, 1.07, 1.33, 1.535, 1.735, 1.93]) {
    timber(.26, y - .012, depth / 2, .512, .022, depth)
    timber(.26, y - .014, depth + gap + nose / 2, .51, .027, nose, true)
  }
  for (const u of [.008, .115, .511]) timber(u, .98, depth + nose + 2 * gap + .006, .015, 1.958, .012)

  // The cabinet boards fit between the back and front posts. Only the lip runs between the front pair.
  const left = .53, right = .815, post = .016, front = .226
  for (const u of [left, right]) {
    for (const z of [.006, front + .006]) timber(u, 1, z, post, 1.999, .012)
  }
  for (const y of [.1, .35, .6, .86, 1.05, 1.17, 1.29, 1.545, 1.645, 1.765, 1.855, 1.99]) {
    const middle = (left + right) / 2
    timber(middle, y - .0055, (.012 + front) / 2, .297, .009, front - .012 - 2 * gap)
    timber(middle, y - .0065, front + .003, right - left - post - 2 * gap, .012, .006, true)
  }
  g.add(new T.Mesh(mergeGeometries(boards), paintedTimber('#b4b7a8', 74)))
  g.add(new T.Mesh(mergeGeometries(lips), paintedTimber('#8d8f80', 75, true)))
}

export function cornerStock() {
  const g = new T.Group(), r = random(1951)
  const { parts, films, pack, tin, flask, bag, film } = printer()
  const jitter = (span: number) => (r() - .5) * span
  shelfFrame(g)
  rod(g, [.68, 1.71, BACK + .246], [.68, 1.985, BACK + .246], .004, '#b8bcbc', 8)

  const front = BACK + .165, rear = BACK + .08
  // Top shelf: white jars two deep, a crinkled bag among them, the Sunkist carton and small goods.
  for (const [z, count, start] of [[rear, 7, .027], [front, 7, .047]] as const) for (let i = 0; i < count; i++) {
    const u = start + i * .051, h = .085 + r() * .055
    if (z === front && (i === 2 || i === 3)) continue
    tin(0, u, 1.93, z + jitter(.008), .02 + r() * .003, h, 0)
    tin(0, u, 1.93 + h + .002, z, .014, .014, 0)
  }
  bag(33, .167, 1.983, front + .004, .082, .1, .1, .06)
  film(.167, 1.987, front + .004, .09, .11, .1, .06)
  pack(25, .427, 1.93, front, .074, .098, .07, -.08)
  pack(3, .49, 1.93, front, .042, .068 + r() * .012, .05, jitter(.2))
  pack(3, .488, 1.93, rear, .038, .068 + r() * .012, .05, jitter(.2))
  // On top of the cabinet.
  pack(20, .578, 1.99, front, .062, .075, .06, .12)
  for (let i = 0; i < 5; i++) {
    const u = .632 + i * .034, z = front + (i % 2) * .016
    tin(15, u, 1.99, z, .0135, .04)
    tin(0, u, 2.032, z, .008, .012, 0)
  }

  // Second shelf: cartons, stacked tins and two printed bags.
  for (let j = 0; j < 2; j++) pack(j ? 5 : 4, .173, 1.735 + j * .068, front, .046, .066, .07, jitter(.12))
  for (let i = 0; i < 6; i++) for (let j = 0; j < 2; j++) tin(i % 3 === 2 ? 2 : 1, .212 + i * .0208, 1.735 + j * .07, front + jitter(.006), .0099, .067)
  for (let i = 0; i < 5; i++) for (let j = 0; j < 2; j++) tin(3, .342 + i * .025, 1.735 + j * .066, front + jitter(.006) - (i % 2) * .012, .0118, .063)
  for (let j = 0; j < 2; j++) bag(6, .49, 1.775 + j * .068, front + j * .006, .048, .078, jitter(.3), jitter(.15))

  // Third shelf: packets, small jars, dark tins, a blue bag, two gold boxes and a red ornament.
  for (let j = 0; j < 4; j++) pack(7, .157 + jitter(.006), 1.535 + j * .035, front, .056, .033, .075, jitter(.25))
  for (let i = 0; i < 3; i++) for (let j = 0; j < 2; j++) j ? tin(8, .212 + i * .021, 1.607, front, .0095, .042) : pack(8, .212 + i * .021, 1.535, front, .019, .07, .045, jitter(.15))
  // The higher packets hang on threads from the board above.
  for (let i = 0; i < 3; i++) {
    const u = .264 + i * .019, y = 1.672 - (i % 2) * .012, z = front + .03 + i * .004
    bag(6, u, y, z, .028, .058, jitter(.4), jitter(.2))
    rod(g, [u, y + .026, z - .001], [u, 1.713, z - .001], .0006, '#4a463a', 3)
  }
  for (let i = 0; i < 4; i++) for (let j = 0; j < 2; j++) j ? tin(23, .31 + i * .018, 1.587, front, .0083, .044) : pack(9, .31 + i * .018, 1.535, front, .0165, .05, .045, jitter(.15))
  bag(10, .387, 1.592, front + .012, .032, .11, .15, -.05)
  for (let i = 0; i < 2; i++) pack(11, .428 + i * .033, 1.535, front, .03, .11, .042, jitter(.15))
  bag(12, .49, 1.59, front + .014, .042, .09, -.2, .1)
  film(.49, 1.592, front + .014, .048, .1, -.2, .1)

  // Fourth shelf: nine flat tins in three stacks, then plainer stock.
  for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) tin(13, .142 + i * .027, 1.33 + j * .036, front, .0125, .034)
  for (let i = 0; i < 9; i++) pack([14, 21, 18, 17, 20][i % 5], .235 + i * .03, 1.33, rear + jitter(.012), .027, .09 + r() * .065, .045, jitter(.12))

  // Left bay: medicine and sauce bottles, a round-label box, red-lidded pots and packets.
  for (let i = 0; i < 6; i++) {
    const u = .026 + i * .0142 + (i > 2 ? .012 : 0), z = front + (i % 2) * .018 - .009
    tin(i % 3 ? 15 : 34, u, 1.33, z, .0068, .095)
    tin(15, u, 1.427, z, .0035, .026)
  }
  for (let i = 0; i < 4; i++) tin(34, .03 + i * .019, 1.33, rear, .0085, .11)
  pack(35, .066, 1.33, front + .016, .024, .045, .02)
  for (let i = 0; i < 3; i++) {
    tin(36, .035 + i * .029, .86, front, .0125, .055, 4)
    pack([19, 12, 16][i], .035 + i * .029, .86, rear, .026, .08 + r() * .04, .03, jitter(.2))
  }
  for (let i = 0; i < 6; i++) flask(40, .03 + i * .0158, 1.735, front - (i % 2) * .004, .0074, .135 + r() * .012, 4)
  for (let i = 0; i < 3; i++) flask(40, .042 + i * .025, 1.735, rear, .0085, .15, 4)
  for (let i = 0; i < 4; i++) {
    tin(0, .033 + i * .023, 1.535, front, .0108, .082 + r() * .014, 0)
    tin(18, .044 + i * .021, 1.535, rear, .0095, .13)
  }
  for (let i = 0; i < 6; i++) {
    const u = .031 + i * .0152, z = front + (i % 2) * .012 - .008
    if (i === 2) pack(41, u + .002, 1.07, front + .012, .019, .15, .03, .08)
    else flask(i % 3 ? 41 : 42, u, 1.07, z, .0072, .19 + r() * .025)
  }
  for (let i = 0; i < 4; i++) for (let j = 0; j < 2 + i % 2; j++) pack(43, .037 + i * .0232, .6 + j * .058, front, .0215, .056, .05, jitter(.12))
  for (let i = 0; i < 4; i++) pack([22, 10, 43, 23][i], .037 + i * .0232, .35, front, .0215, .09 + r() * .07, .05, jitter(.1))

  // Below and behind the counter the same shelves carry bulk stock.
  for (const [k, y] of [.1, .35, .6, .86, 1.07].entries()) for (let i = k >= 1 ? 3 : 0; i < 11; i++) {
    const u = .032 + i * .045, cell = [1, 5, 22, 3, 16, 6, 23, 2][(i + k * 3) % 8]
    if ((i + k) % 3 === 0) for (let j = 0; j < 2; j++) tin(cell, u, y + j * .085, front - .02, .019, .083)
    else for (let j = 0; j < 1 + (i + k) % 3; j++) pack(cell, u, y + j * .062, front - .02 + jitter(.02), .039, .06, .07, jitter(.14))
  }

  // Cabinet rows, top to bottom.
  for (let i = 0; i < 6; i++) pack(14, .567 + (i % 3) * .034, 1.855 + Math.floor(i / 3) * .045, front + .02, .031, .043, .06, jitter(.1))
  tin(15, .71, 1.855, front, .018, .062)
  bag(21, .752, 1.892, front + .01, .036, .07, -.15, .05)
  for (let i = 0; i < 8; i++) pack(16, .59 + (i % 2) * .062, 1.765 + (i >> 1) * .0198, front + .01, .056, .0193, .08, jitter(.1))
  for (let i = 0; i < 6; i++) {
    const u = .71 + (i % 3) * .022, z = front + (i < 3 ? -.012 : .02)
    tin(15, u, 1.765, z, .0092, .05)
    tin(15, u, 1.817, z, .0048, .014, 24)
  }
  pack(17, .787, 1.765, front, .024, .072, .04)
  tin(18, .572, 1.645, front + .02, .022, .082, 0)
  for (let i = 0; i < 4; i++) bag(i % 2 ? 19 : 21, .622 + i * .027, 1.676 + (i % 2) * .006, front + .02 + i * .003, .034, .056, jitter(.5), jitter(.2))
  for (let i = 0; i < 3; i++) pack(20, .737 + i * .027, 1.645, front + .016, .025, .08, .045, jitter(.12))
  for (let i = 0; i < 6; i++) pack(21, .736 + (i % 2) * .044, 1.545 + (i >> 1) * .0298, front + .02, .041, .0293, .07, jitter(.08))
  for (const [k, y] of [1.29, 1.545].entries()) for (let i = 0; i < 5; i++) pack([20, 14, 9][(i + k) % 3], .555 + i * .034, y, front - .03, .03, .06 + r() * .025, .045, jitter(.1))
  for (let i = 0; i < 12; i++) pack(i % 5 ? 22 : 23, .64 + (i % 6) * .029, 1.29 + Math.floor(i / 6) * .068, front + .024, .027, .066, .045, jitter(.07))
  for (let i = 0; i < 14; i++) pack(i % 3 ? 23 : 22, .558 + (i % 7) * .037, 1.17 + Math.floor(i / 7) * .051, front + .022, .034, .049, .045, jitter(.07))
  for (let i = 0; i < 10; i++) pack(i % 4 ? 24 : 9, .56 + i * .0258, 1.05, front + .022, .023, .075, .04, jitter(.1))
  for (const [k, y] of [.1, .35, .6, .86].entries()) for (let i = 0; i < 5; i++) for (let j = 0; j < 2; j++)
    pack([24, 9, 22, 5][(i + k) % 4], .566 + i * .052, y + j * .062, front - .01 + jitter(.03), .046, .06, .09, jitter(.12))

  // The black rod on two wires, and the printed header card tied under it.
  const hang = BACK + .7
  rod(g, [.312, 1.875, hang], [.55, 1.868, hang], .0065, '#121210', 10)
  for (const u of [.325, .535]) rod(g, [u, 1.87, hang], [u, 2.15, hang], .0012, '#24211c', 5)
  pack(30, .357, 1.552, hang + .012, .222, .048, .004, .03, 2)
  for (const u of [.29, .43]) rod(g, [u, 1.596, hang + .008], [u + .028, 1.872, hang], .001, '#3a362c', 4)
  // Sachet strips of red and white, then the brown, clear and blue packets, each under a black peg.
  // A sprung clothes peg: two thin black jaws that part below the bright wire spring.
  const jaw = new T.MeshStandardMaterial({ color: '#242428', roughness: .3 })
  const peg = (u: number, y: number, z: number) => {
    for (const side of [-1, 1]) box(g, [u + side * .0017, y, z + .006], [.0024, .024, .008], jaw).rotation.z = side * .09
    rod(g, [u - .0036, y + .004, z + .0108], [u + .0036, y + .004, z + .0108], .0009, '#8c8c86', 5)
    rod(g, [u, y + .008, z], [u, 1.552, hang + .012], .0008, '#55503f', 4)
  }
  for (let s = 0; s < 4; s++) {
    const u = .209 + s * .024, z = hang + .03 + (s % 2) * .012, lean = jitter(.12), top = 1.5 - (s % 3) * .012
    peg(u, top + .006, z)
    for (let i = 0; i < 6 - (s % 2); i++) bag(26, u + lean * i * .025, top - .019 - i * .037, z, .022, .036, jitter(.6), lean)
  }
  bag(27, .315, 1.42, hang + .03, .036, .13, .1, -.04)
  film(.315, 1.425, hang + .03, .044, .145, .1, -.04)
  peg(.315, 1.497, hang + .036)
  bag(28, .384, 1.425, hang + .022, .072, .115, -.12, .05)
  film(.384, 1.43, hang + .022, .084, .135, -.12, .05)
  peg(.38, 1.498, hang + .03)
  bag(29, .469, 1.405, hang + .034, .078, .17, -.06, -.03)
  film(.469, 1.41, hang + .034, .084, .182, -.06, -.03)
  peg(.466, 1.498, hang + .044)
  for (const [u, cell, z] of [[.428, 36, .004], [.508, 12, .012]]) {
    bag(cell, u, 1.488, hang + z, .034, .074, jitter(.3), jitter(.12))
    peg(u, 1.527, hang + z + .006)
  }

  // The bunch of cellophane bags, tied at the neck and hanging from the rod.
  const knot = { u: .62, y: 1.665, z: hang + .03 }
  rod(g, [.54, 1.87, hang], [knot.u, knot.y, knot.z], .0012, '#55503f', 4)
  for (let i = 0; i < 26; i++) {
    const angle = (i / 25 - .5) * 1.9 + jitter(.3), reach = .07 + (i % 3) * .072 + r() * .04, z = knot.z + (i % 3) * .018 - .02 + jitter(.012)
    const u = knot.u + Math.sin(angle) * reach * .36, y = knot.y - Math.cos(angle) * reach, yaw = jitter(1.1), roll = angle * .7 + jitter(.3)
    const cell = [12, 29, 27, 26, 19, 12, 36, 27][i % 8]
    bag(cell, u, y, z, .052, .098, yaw, roll)
    film(u, y + .004, z, .064, .118, yaw, roll)
    if (i % 3 === 0) rod(g, [knot.u, knot.y, knot.z], [u - Math.sin(roll) * .055, y + Math.cos(roll) * .055, z], .0006, '#4a463a', 3)
  }

  // The yoghurt bottles stacked in tiers on the long counter of redsign-store.ts, whose top is at .82.
  const counterTop = .8204, stackZ = -.231
  const drink = (u: number, y: number, z: number) => {
    flask(32, u, y, z, .0108, .048, 4)
    tin(4, u, y + .048, z, .0062, .0028, 4)
  }
  for (const [tier, [across, deep]] of [[6, 3], [6, 3], [6, 2], [5, 2], [5, 2], [4, 2], [4, 2], [3, 2]].entries())
    for (let i = 0; i < across; i++) for (let j = 0; j < deep; j++) {
      const u = .34 + (i - (across - 1) / 2) * .0245, y = counterTop + tier * .051, z = stackZ + (j - (deep - 1) / 2) * .025
      drink(u, y, z)
    }

  const printed = new T.Mesh(mergeGeometries(parts), artMaterial('corner-goods'))
  const wrap = new T.Mesh(mergeGeometries(films), new T.MeshStandardMaterial({ color: '#dfeae6', transparent: true, opacity: .08, roughness: .12, metalness: .1, depthWrite: false }))
  g.add(printed, wrap)
  return g
}

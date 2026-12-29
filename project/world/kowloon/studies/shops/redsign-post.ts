import { T, rod, canvasMap, random, place } from './kit'
import { characters, inside, type Dab } from './redsign-post-name'
import { lightGraphics } from '../../../../../engine/quality'

// The dark lacquered door post of P28 (public/references/study-1.jpg) with the shop's name cut into it and
// filled red inside a pale line. The wear and the unseen sides are inferred.
// The placed shop is at half width, so x here is half as long in the street. WIDE is that factor.
const WIDE = 2
const HALF = .19, DEEP = .199, FOOT = .1105, HEAD = 2.1295, HIGH = HEAD - FOOT
// The pier behind the post's left side stands this far into it, so the timber is scribed round it.
const NOTCH = -.11, SCRIBE = -.017

const smooth = (t: number) => t * t * (3 - 2 * t)
// Value noise in one direction, for chipped edges that run.
const knots = Array.from({ length: 256 }, (_, i) => Math.abs(Math.sin(i * 127.1) * 43758.5453) % 1)
const noise = (t: number) => {
  const i = Math.floor(t), a = knots[i & 255], b = knots[i + 1 & 255]
  return a + (b - a) * smooth(t - i)
}

// Drying splits in the timber: [x, from, to, half width, depth].
const splits = [[-.112, .11, .66, .0042, .006], [.075, 1.9, 2.13, .0036, .005], [-.05, .3, .58, .0026, .003], [.138, 1.3, 1.55, .0024, .0025]] as const

const splitAt = (s: typeof splits[number], y: number) => s[0] + (noise(y * 23 + s[0] * 90) - .5) * .012

// How far the front face stands behind z = 0 at a point of the post.
function sunk(x: number, y: number) {
  // The cuts, rounded in the hollow. Averaged over the grid's own spacing so the walls do not band.
  let cut = 0
  for (const [dx, dy] of [[-.0007, -.0007], [.0007, -.0007], [-.0007, .0007], [.0007, .0007]]) {
    const t = Math.max(0, Math.min(1, inside(x / WIDE + dx, y + dy) / .0075))
    cut += t * (1.6 - .6 * t)
  }
  let deep = cut / 4 * .0075
  for (const s of splits) {
    if (y < s[1] || y > s[2]) continue
    const taper = Math.min(1, (y - s[1]) / .07, (s[2] - y) / .07), off = Math.abs(x - splitAt(s, y))
    deep = Math.max(deep, s[4] * taper * Math.max(0, 1 - off / s[3]))
  }
  // The right arris is eased round and knocked about, most at trolley and ankle height.
  const edge = HALF - x, knock = y < .7 ? 1.7 : y < 1.2 ? 1.3 : .7
  const ease = .012 + .02 * knock * Math.max(0, noise(y * 31) - .55)
  if (edge < ease * WIDE) deep = Math.max(deep, ease * (1 - Math.sin(Math.acos(1 - Math.max(0, edge) / (ease * WIDE)))))
  // Old timber is never flat.
  return deep + .0007 * noise(x * 40 + y * 9) + .0005 * noise(y * 17 + 40)
}

// Columns and rows of the carved face: close where there is cutting, open elsewhere.
function rows() {
  const fine = lightGraphics ? .0048 : .0028, out: number[] = [FOOT]
  const busy = (y: number) => characters.some(c => Math.abs(y - c.y) < .12)
  while (out[out.length - 1] < HEAD) {
    const y = out[out.length - 1]
    out.push(Math.min(HEAD, y + (busy(y) || busy(y + .012) ? fine : .012)))
  }
  return out
}

function columns() {
  const n = lightGraphics ? 56 : 96
  // Closer at the right arris, where the edge turns.
  return [...Array.from({ length: n }, (_, i) => -HALF + i / n * (HALF * 2 - .03)),
    ...Array.from({ length: 11 }, (_, i) => HALF - .03 + .03 * i / 10)]
}

// A sheet through the points of a grid, row by row from the bottom.
function sheet(ys: number[], across: (y: number) => [x: number, z: number, u: number][]) {
  const at: number[] = [], uv: number[] = [], index: number[] = []
  let n = 0
  for (const y of ys) {
    const line = across(y)
    n = line.length
    for (const [x, z, u] of line) {
      at.push(x, y, z)
      uv.push(u, (y - FOOT) / HIGH)
    }
  }
  for (let j = 0; j < ys.length - 1; j++) for (let i = 0; i < n - 1; i++) {
    const a = j * n + i
    index.push(a, a + 1, a + n + 1, a, a + n + 1, a + n)
  }
  const geometry = new T.BufferGeometry()
  geometry.setAttribute('position', new T.Float32BufferAttribute(at, 3))
  geometry.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  geometry.setIndex(index)
  geometry.computeVertexNormals()
  return geometry
}

// Face texture: `TW` x `TH` pixels over the post's front.
const TW = 640, TH = 3400
const px = (x: number) => (x / (HALF * 2) + .5) * TW
const py = (y: number) => (HEAD - y) / HIGH * TH
// Pixels to a metre in the street, across and down.
const PX = TW / (HALF * 2 / WIDE), PY = TH / HIGH

function brush(c: CanvasRenderingContext2D, list: Dab[], colour: string, grow = 0) {
  c.fillStyle = colour
  c.beginPath()
  for (const d of list) {
    const x = TW / 2 + d.x * PX, y = py(d.y), rx = (d.r + grow) * PX
    c.moveTo(x + rx, y)
    c.ellipse(x, y, rx, (d.r + grow) * PY, 0, 0, 6.3)
  }
  c.fill()
}

// Black lacquer over fir: the grain telling through, rubbed to brown where hands and loads go by.
function lacquer(c: CanvasRenderingContext2D, seed: number, relief = false) {
  const r = random(seed)
  c.fillStyle = relief ? '#805e00' : '#292522'
  c.fillRect(0, 0, TW, TH)
  // Long grain, wandering a little.
  for (let i = 0; i < 300; i++) {
    let x = r() * TW, y = r() * TH - 200
    const grain = i % 3 ? '#08070760' : '#6a554420'
    c.strokeStyle = relief ? (i % 3 ? '#58900060' : '#a5670040') : grain
    c.lineWidth = 1 + r() * 3.5
    c.beginPath()
    c.moveTo(x, y)
    for (let k = 0; k < 8; k++) c.lineTo(x += (r() - .5) * 7, y += 30 + r() * 60)
    c.stroke()
  }
  const patch = (x: number, y: number, rx: number, ry: number, colour: string) => {
    c.fillStyle = colour
    c.beginPath()
    for (let k = 0; k < 14; k++) {
      const a = k / 14 * 6.283, d = .5 + r() * .8
      c.lineTo(x + Math.cos(a) * rx * d, y + Math.sin(a) * ry * d)
    }
    c.fill()
  }
  // Soft clouding where the coats are uneven.
  for (let i = 0; i < 70; i++) {
    const x = r() * TW, y = r() * TH, reach = 40 + r() * 160, cloud = c.createRadialGradient(x, y, 0, x, y, reach)
    const cloudColour = i % 2 ? '#4a403828' : '#05050560'
    cloud.addColorStop(0, relief ? (i % 2 ? '#80990070' : '#80380070') : cloudColour)
    cloud.addColorStop(1, '#211f1e00')
    c.fillStyle = cloud
    c.fillRect(x - reach, y - reach, reach * 2, reach * 2)
  }
  // Rubbed through: thickest at the arrises, at the shoulder and at the foot.
  for (let i = 0; i < 520; i++) {
    const side = r() < .5, x = i % 3 ? (side ? r() ** 3 * 60 : TW - r() ** 3 * 70) : r() * TW
    const y = i % 5 === 0 ? py(1.05 + (r() - .5) * .5) : i % 5 === 1 ? TH - r() ** 2.4 * 560 : r() * TH
    const size = 1.5 + r() ** 3 * (i % 3 ? 14 : 6)
    const colour = ['#6b4a2e90', '#8a6a46a0', '#4a3222c0'][i % 3]
    patch(x, y, size, size * (1.5 + r() * 2.5), relief ? '#48cc00cc' : colour)
  }
  // Scuffs from crates and bicycles, low down.
  for (let i = 0; i < 46; i++) {
    const x = r() * TW, y = py(.2 + r() * .75)
    c.strokeStyle = relief ? '#529e0090' : '#a8906c55'
    c.lineWidth = .8 + r() * 1.6
    c.beginPath()
    c.moveTo(x, y)
    c.lineTo(x + 20 + r() * 90, y + (r() - .5) * 36)
    c.stroke()
  }
  // Dust, fly specks and the mud splashed up from the lane.
  for (let i = 0; i < 5200; i++) {
    const low = i % 3 === 0, y = low ? TH - r() ** 2.8 * 620 : r() * TH
    c.fillStyle = relief ? '#97bc0060' : low ? '#8a7a624c' : i % 2 ? '#b0a08c1c' : '#05040355'
    c.fillRect(r() * TW, y, 1 + r() * 4, 1 + r() * 3)
  }
  const mud = c.createLinearGradient(0, py(.42), 0, TH)
  mud.addColorStop(0, '#5a4c3a00')
  mud.addColorStop(1, relief ? '#84cf00be' : '#5a4c3a8c')
  c.fillStyle = mud
  c.fillRect(0, py(.42), TW, TH - py(.42))
}

// Figures of the chalk notes as runs of points in a box 2 wide and 3 high.
const figures: Record<string, number[][][]> = {
  K: [[[0, 0], [0, 3]], [[1.9, 0], [.1, 1.7]], [[.7, 1.2], [2, 3]]],
  W: [[[0, 0], [.5, 3], [1, 1.2], [1.5, 3], [2, 0]]],
  1: [[[.5, .6], [1.1, 0], [1.1, 3]]],
  2: [[[.2, .6], [.9, 0], [1.8, .5], [1.6, 1.3], [.1, 3], [2, 2.9]]],
  5: [[[1.8, 0], [.3, .1], [.2, 1.4], [1.3, 1.2], [1.9, 2], [1.3, 2.9], [.1, 2.7]]],
  6: [[[1.6, 0], [.6, 1], [.1, 2.2], [.8, 3], [1.8, 2.4], [1.3, 1.5], [.3, 1.9]]],
  8: [[[1, 1.4], [.3, .7], [1, 0], [1.7, .6], [1, 1.4], [.1, 2.3], [1, 3], [1.9, 2.2], [1, 1.4]]],
}

// Short lines chalked one above another on the right of the post, half rubbed out.
function chalk(c: CanvasRenderingContext2D) {
  const r = random(825)
  const dust = (from: [number, number], to: [number, number]) => {
    const long = Math.hypot(to[0] - from[0], to[1] - from[1]), n = Math.ceil(long * 2400)
    for (let i = 0; i < n; i++) {
      const t = i / n, x = from[0] + (to[0] - from[0]) * t, y = from[1] + (to[1] - from[1]) * t
      // Chalk skips on the grain, so it is a scatter of grains and not a solid line.
      for (let k = 0; k < 3; k++) {
        if (r() < .3) continue
        c.fillStyle = ['#d8d4c6a0', '#c4c0b080', '#efece0b0'][k]
        c.fillRect(TW / 2 + (x + (r() - .5) * .0028) * PX, py(y + (r() - .5) * .0028), 1 + r() * 2.4, 1 + r() * 1.6)
      }
    }
  }
  // The unit is in metres in the street; the notes sit right of the middle.
  const unit = .0085
  for (const [line, word] of ['KW', '8', '25', '16'].entries()) {
    const wide = word.length * unit * 2.7 - unit * .7
    const x = .056 - wide / 2 + (r() - .5) * .006, y = 1.11 - line * .048, lean = (r() - .5) * .12
    for (const [i, ch] of [...word].entries()) for (const run of figures[ch]) {
      const points = run.map(([u, v]): [number, number] => {
        const across = i * unit * 2.7 + u * unit + (r() - .5) * unit * .3
        return [x + across, y - v * unit + across * lean]
      })
      for (let k = 1; k < points.length; k++) dust(points[k - 1], points[k])
    }
    dust([x - .003, y - unit * 4], [x + wide + .003, y - unit * 4 + wide * lean])
  }
  // A sleeve has been over part of it.
  c.strokeStyle = '#211f1e38'
  c.lineWidth = 16
  for (let i = 0; i < 9; i++) {
    c.beginPath()
    c.moveTo(TW / 2 + (.02 + r() * .03) * PX, py(.96 + r() * .14))
    c.lineTo(TW / 2 + (.05 + r() * .04) * PX, py(.95 + r() * .14))
    c.stroke()
  }
}

// Red filled into the cuts, with a pale line round each. The mesh already carries the depth of the cuts.
function lettering(c: CanvasRenderingContext2D, relief = false) {
  const r = random(1929)
  const [xing, heung, zaai] = characters
  for (const { dabs } of [xing, heung]) {
    brush(c, dabs, relief ? '#869300' : '#c2b08c', .0038)
    brush(c, dabs, relief ? '#807c00' : '#9c2416')
  }
  // 齋, at hand and load height, has almost faded out.
  brush(c, zaai.dabs, relief ? '#80a600' : '#5c2015')
  // Flaked filling and paint, dirt lying in the foot of each cut.
  for (const { dabs, y } of characters) {
    const faded = y === zaai.y
    for (let i = 0; i < (faded ? 300 : 130); i++) {
      const d = dabs[Math.floor(r() * dabs.length)], size = .0006 + r() ** 3 * .0042
      const x = TW / 2 + (d.x + (r() - .5) * d.r * 2.6) * PX, top = py(d.y + (r() - .5) * d.r * 2.6)
      c.fillStyle = relief ? '#50c800bc' : ['#211f1ec0', '#6b4a2e90', '#5a160ed0', '#211f1ec0'][i % 4]
      c.beginPath()
      for (let k = 0; k < 8; k++) c.lineTo(x + Math.cos(k * .785) * size * PX * (.4 + r()), top + Math.sin(k * .785) * size * PY * (.4 + r()))
      c.fill()
    }
    if (relief) continue
    // One fill for the whole character, so the overlaps do not stack into stripes.
    c.fillStyle = '#1a100a40'
    c.beginPath()
    for (let i = 0; i < dabs.length; i += 2) {
      const d = dabs[i]
      c.rect(TW / 2 + (d.x - d.r * .7) * PX, py(d.y - d.r * .55), d.r * 1.4 * PX, d.r * .4 * PY)
    }
    c.fill()
  }
}

function faces() {
  const map = canvasMap(TW, TH, c => {
    lacquer(c, 1928)
    lettering(c)
    // Dark in the splits.
    for (const s of splits) {
      c.strokeStyle = '#0c0807'
      c.lineWidth = s[3] * PX / WIDE
      c.lineCap = 'round'
      c.beginPath()
      for (let y: number = s[1] + .03; y < s[2] - .03; y += .01) c.lineTo(px(splitAt(s, y)), py(y))
      c.stroke()
    }
    chalk(c)
  }, false, 1024)
  const sides = canvasMap(TW, TH, c => lacquer(c, 1931), false, 512)
  // Replay the seeded wear at half resolution. Red holds fine relief, green holds roughness.
  // Keep chalk and painted shadows out of the height field.
  const finish = (skin: T.CanvasTexture, seed: number, carved: boolean) => {
    const detail = canvasMap(TW / 2, TH / 2, c => {
      c.scale(.5, .5)
      lacquer(c, seed, true)
      if (carved) lettering(c, true)
    }, false, carved ? 512 : 256)
    detail.colorSpace = T.NoColorSpace
    if (carved) {
      skin.wrapS = skin.wrapT = T.ClampToEdgeWrapping
      detail.wrapS = detail.wrapT = T.ClampToEdgeWrapping
    }
    return new T.MeshStandardMaterial({
      map: skin, bumpMap: detail, bumpScale: .001, roughnessMap: detail, roughness: 1,
      // The study's lamps are dropped in the street, so the post carries a little of its own colour.
      emissive: '#ffffff', emissiveMap: skin, emissiveIntensity: .12,
    })
  }
  return [finish(map, 1928, true), finish(sides, 1931, false)]
}

// Dressed granite: a speckle of feldspar and mica, blackened and splashed.
function granite() {
  const map = canvasMap(256, 256, c => {
    const r = random(1933)
    c.fillStyle = '#5e5850'
    c.fillRect(0, 0, 256, 256)
    for (let i = 0; i < 5000; i++) {
      c.fillStyle = ['#1c1a18b0', '#b8b0a080', '#8a7466a0'][i % 3]
      c.fillRect(r() * 256, r() * 256, 1 + r() * 3, 1 + r() * 2)
    }
    const foot = c.createLinearGradient(0, 80, 0, 256)
    foot.addColorStop(0, '#1a140e00')
    foot.addColorStop(1, '#1a140ed0')
    c.fillStyle = foot
    c.fillRect(0, 80, 256, 176)
  })
  return new T.MeshStandardMaterial({ map, bumpMap: map, bumpScale: 1.4, roughness: .62 })
}

// A block with the post's scribed plan: out to `over` beyond the timber at the front and sides, from y0 to y1.
function block(over: number, y0: number, y1: number, material: T.Material) {
  const bevel = .004, side = HALF + over * WIDE, front = over, back = -DEEP + .001
  const plan: [number, number][] = [[-side, front], [side, front], [side, back], [NOTCH, back], [NOTCH, SCRIBE], [-side, SCRIBE]]
  // The shape is drawn in x and -z and stood up, and pulled in by the bevel that grows it again.
  const inset = plan.map(([x, z], i) => new T.Vector2(x + (i === 1 || i === 2 ? -bevel : bevel), -z + (i < 2 ? bevel : -bevel)))
  const geometry = new T.ExtrudeGeometry(new T.Shape(inset), { depth: y1 - y0 - bevel * 2, bevelThickness: bevel, bevelSize: bevel, bevelSegments: 2 })
  geometry.rotateX(-Math.PI / 2).translate(0, y0 + bevel, 0)
  const uv = geometry.attributes.uv, at = geometry.attributes.position
  for (let i = 0; i < uv.count; i++) uv.setXY(i, (at.getX(i) / WIDE - at.getZ(i)) * 4, (at.getY(i) - y0) / (y1 - y0))
  return new T.Mesh(geometry, material)
}

// Origin on the floor under the middle of the post; the lettered face looks along +Z.
export function namePost() {
  const g = new T.Group()
  const [front, side] = faces()
  const ys = rows(), xs = columns()
  g.add(new T.Mesh(sheet(ys, y => xs.map(x => [x, -sunk(x, y), x / (HALF * 2) + .5])), front))
  // The other faces, met to the carved one along its two edges. Each is its own sheet so the corners stay sharp.
  const wall = (from: (y: number) => [number, number], to: (y: number) => [number, number]) =>
    g.add(new T.Mesh(sheet(ys, y => [[...from(y), 0], [...to(y), 1]]), side))
  wall(y => [HALF, -sunk(HALF, y)], () => [HALF, -DEEP])
  wall(() => [HALF, -DEEP], () => [NOTCH, -DEEP])
  wall(() => [NOTCH, -DEEP], () => [NOTCH, SCRIBE])
  wall(() => [NOTCH, SCRIBE], () => [-HALF, SCRIBE])
  wall(() => [-HALF, SCRIBE], y => [-HALF, -sunk(-HALF, y)])
  // A granite block keeps the timber out of the wet; a stepped cap meets the lintel.
  const stone = granite()
  g.add(block(.003, .0008, .11, stone))
  g.add(block(.004, 2.13, 2.145, side), block(.008, 2.1455, 2.158, side))
  const iron = new T.MeshStandardMaterial({ color: '#3c2a1c', roughness: .62, metalness: .55 })
  // Fold the sheet around the corner in street metres. The inside bend clears the timber.
  const fold = new T.Shape()
  fold.moveTo(.009, -.0023)
  fold.absarc(.001, .001, .0033, -Math.PI / 2, -Math.PI, true)
  fold.lineTo(-.0023, .012)
  fold.lineTo(-.0011, .012)
  fold.absarc(.001, .001, .0021, Math.PI, Math.PI * 1.5, false)
  fold.lineTo(.009, -.0011)
  fold.closePath()
  const tin = new T.MeshStandardMaterial({ color: '#77736a', roughness: .48, metalness: .7 })
  const r = random(1934)
  for (const [y0, y1] of [[.16, .66], [.662, 1.52], [1.522, 2.1]]) {
    const strip = new T.ExtrudeGeometry(fold, { depth: y1 - y0, bevelEnabled: false, curveSegments: 4 })
    strip.rotateX(-Math.PI / 2).scale(WIDE, 1, 1).translate(-HALF, y0, 0)
    g.add(new T.Mesh(strip, tin))
    for (let y = y0 + .03; y < y1 - .005; y += .16 + r() * .04) {
      const x = -HALF + .005 * WIDE
      rod(g, [x, y, .0024], [x, y, .004], .0034, iron, 10).scale.x = WIDE
    }
  }
  // Compensate for the shop's width so the washers stay round. Leave the heads clear of their caps.
  for (const y of [.19, 2.075]) for (const x of [-.135, .14]) {
    rod(g, [x, y, .0002], [x, y, .002], .011, iron, 20).scale.x = WIDE
    rod(g, [x, y, .0021], [x, y, .0074], .0055, iron, 6).scale.x = WIDE
  }
  // Flakes of lacquer lifting at the foot, curled off the wood.
  const flake = new T.MeshStandardMaterial({ color: '#17110e', roughness: .34, side: T.DoubleSide })
  for (let i = 0; i < 16; i++) {
    const size = .006 + r() * .012
    const geometry = new T.PlaneGeometry(size * 1.5, size, 3, 2), at = geometry.attributes.position
    for (let k = 0; k < at.count; k++) {
      const u = at.getX(k) / (size * 1.5) + .5
      at.setXYZ(k, at.getX(k) * (1 - .4 * Math.abs(at.getY(k)) / size), at.getY(k) * (1 + .5 * Math.sin(k * 7 + i)), u * u * (.003 + r() * .002))
    }
    geometry.computeVertexNormals()
    // Stagger the curls in separate bands so their lifted tips cannot cross.
    const x = -.14 + r() * .28, y = .24 + i * .032 + r() * .003
    place(g, new T.Mesh(geometry, flake), x, y, .00015).rotation.z = (r() - .5) * .65
  }
  return g
}

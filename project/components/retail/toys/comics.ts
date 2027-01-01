import * as T from 'three'
import { random, rod, wire } from '../../../../engine/objects'
import { canvasMap } from '../../../materials/canvas-map'
import { paintedMap } from '../../../materials/painted'

// Thumbed comic books pegged by their top edges to a sagging string along X, covers towards +Z.
// Each book is a back cover, a block of newsprint leaves, a stapled fold and a loose front cover.
// Nothing reaches behind z = 0, so the line can hang close to a wall.

const WIDE = .128, HIGH = .18, STRING_Z = .008, SAG = .016
// Heights in the book's own depth: back cover, the two faces of the leaves, front cover.
const BACK = -.0024, LEAF_BACK = -.0021, LEAF_FRONT = .0018, FRONT = .0024

const CARD = .00022
// Distance along each edge to the worn diagonal, in metres.
const creases = [.032, .042, .037]

type Point = [number, number, number, number, number]
// A bent sheet of nx by ny cells. It faces the way (along s) x (along t) points.
function sheet(nx: number, ny: number, at: (s: number, t: number) => Point) {
  const position: number[] = [], uv: number[] = [], index: number[] = []
  for (let j = 0; j <= ny; j++) for (let i = 0; i <= nx; i++) {
    const [x, y, z, u, v] = at(i / nx, j / ny)
    position.push(x, y, z)
    uv.push(u, v)
  }
  for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
    const a = j * (nx + 1) + i, b = a + 1, c = a + nx + 1, d = c + 1
    index.push(a, b, d, a, d, c)
  }
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.Float32BufferAttribute(position, 3))
  g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  g.setIndex(index)
  g.computeVertexNormals()
  return g
}

type Looks = { covers: T.Material[], wear: T.Material[], leaf: T.Material, edges: T.Material, cord: T.Material, wood: T.Material, steel: T.Material }
let looks: Looks | undefined

// Cheap paper gone brown: fibre specks and foxing.
function paper(c: CanvasRenderingContext2D, w: number, h: number, r: () => number) {
  c.fillStyle = '#c4b48e'
  c.fillRect(0, 0, w, h)
  for (let i = 0; i < 900; i++) {
    c.fillStyle = i % 9 ? `rgba(${i % 2 ? '96,74,40' : '236,226,196'},.22)` : 'rgba(132,86,34,.3)'
    const d = i % 9 ? 1 + r() : 2 + r() * 3
    c.fillRect(r() * w, r() * h, d, d)
  }
}

// An inside page, seen where a cover has curled up: inked frames with hatching and speech balloons.
function inkedPage() {
  return canvasMap(256, 360, c => {
    const r = random(811)
    paper(c, 256, 360, r)
    for (const [x, y, w, h] of [[14, 14, 228, 104], [14, 126, 106, 118], [128, 126, 114, 118], [14, 252, 140, 94], [162, 252, 80, 94]]) {
      c.save()
      c.beginPath(); c.rect(x, y, w, h); c.clip()
      c.strokeStyle = 'rgba(38,32,28,.75)'
      c.lineWidth = 1
      const cx = x + w * (.3 + r() * .4), cy = y + h * .7
      for (let i = 0; i < 44; i++) {
        const a = r() * Math.PI * 2, near = 30 + r() * 30
        c.beginPath(); c.moveTo(cx + Math.cos(a) * near, cy + Math.sin(a) * near); c.lineTo(cx + Math.cos(a) * 220, cy + Math.sin(a) * 220); c.stroke()
      }
      // A figure in solid ink: head and shoulders.
      c.fillStyle = 'rgba(34,28,26,.85)'
      c.beginPath(); c.arc(cx, cy - 8, 13, 0, Math.PI * 2); c.fill()
      c.beginPath(); c.moveTo(cx - 34, y + h); c.quadraticCurveTo(cx - 24, cy, cx, cy + 4); c.quadraticCurveTo(cx + 26, cy, cx + 36, y + h); c.fill()
      c.fillStyle = '#d3c6a2'
      c.beginPath(); c.ellipse(x + w * .74, y + h * .24, w * .2, h * .16, 0, 0, Math.PI * 2); c.fill(); c.stroke()
      c.restore()
      c.strokeStyle = '#2a241e'
      c.lineWidth = 2.5
      c.strokeRect(x, y, w, h)
    }
  })
}

// What years of small hands leave on a cover: a fold worn white, rubbed corners, creases and a grey thumb mark.
function coverWear(seed: number) {
  return canvasMap(256, 360, c => {
    const r = random(seed * 977 + 13)
    const line = (x: number, y: number, dx: number, dy: number, tone: string, width: number) => {
      c.strokeStyle = tone; c.lineWidth = width
      c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x + dx / 2 + (r() - .5) * 9, y + dy / 2 + (r() - .5) * 9, x + dx, y + dy); c.stroke()
    }
    for (let i = 0; i < 110; i++) line(r() ** 3 * 10, r() * 360, 1 + r() * 5, (r() - .5) * 4, `rgba(232,224,200,${.15 + r() * .4})`, .6 + r())
    for (let i = 0; i < 220; i++) {
      const left = r() < .5, top = r() < .35
      const x = left ? r() ** 2 * 44 : 256 - r() ** 2 * 44, y = top ? r() ** 3 * 34 : 360 - r() ** 3 * 34
      line(x, y, (r() - .5) * 11, (r() - .5) * 11, `rgba(228,218,190,${.2 + r() * .45})`, .8 + r() * 1.4)
    }
    // The open corner has been bent back more than once: a pale crease with its shadow beside it.
    const span = creases[seed] * 2000
    for (let i = 0; i < span; i += 2) {
      const x = 256 - i, y = 360 - span + i + r()
      c.fillStyle = 'rgba(58,40,26,.28)'
      c.fillRect(x, y - 2, 2, 2)
      c.fillStyle = `rgba(243,231,197,${.25 + r() * .55})`
      c.fillRect(x, y, 2, 1 + r() * 2)
    }
    for (let i = 0; i < 3; i++) line(r() * 200, r() * 320, 30 + r() * 60, (r() - .5) * 60, 'rgba(238,232,212,.3)', 1)
    const thumb = c.createRadialGradient(218, 250, 2, 218, 250, 46)
    thumb.addColorStop(0, 'rgba(72,52,30,.3)')
    thumb.addColorStop(1, 'rgba(72,52,30,0)')
    c.fillStyle = thumb
    c.fillRect(172, 204, 84, 92)
    for (let i = 0; i < 40; i++) {
      c.fillStyle = `rgba(120,76,30,${.15 + r() * .25})`
      c.beginPath(); c.arc(r() * 256, r() * 360, .6 + r() * 2.2, 0, Math.PI * 2); c.fill()
    }
  })
}

function makeLooks(): Looks {
  // Covers painted with P-H3-Image; some have yellowed in the daylight. A faint sheen on the printed card.
  // Broken gloss along the rubbed fold and cut edges. Share the paper
  // grain across issues without repainting the original artwork.
  const finish = canvasMap(256, 360, c => {
    const r = random(329)
    const pixels = c.createImageData(256, 360)
    for (let y = 0; y < 360; y++) for (let x = 0; x < 256; x++) {
      const margin = Math.min(x * .55, 255 - x, y, 359 - y)
      const gloss = T.MathUtils.smoothstep(margin + r() * 4, 1, 9)
      const value = 90 + gloss * 100 + (r() - .5) * 66
      const i = (y * 256 + x) * 4
      pixels.data.fill(value, i, i + 3)
      pixels.data[i + 3] = 255
    }
    c.putImageData(pixels, 0, 0)
  })
  finish.colorSpace = T.NoColorSpace
  const covers = (['#ffffff', '#e6d6b0'] as const).flatMap(tone => (['comic1', 'comic2', 'comic3'] as const).map(name =>
    new T.MeshPhongMaterial({
      map: paintedMap(name, 'color'), color: tone, shininess: 28, specular: '#343434',
      specularMap: finish, bumpMap: finish, bumpScale: .00012,
    })))
  const wear = [0, 1, 2].map(i => new T.MeshPhongMaterial({ map: coverWear(i), transparent: true, depthWrite: false,
    shininess: 8, specular: '#141414', polygonOffset: true, polygonOffsetFactor: -2 }))
  // The leaves seen edge on: one line to each, uneven and browned.
  const edges = canvasMap(128, 64, c => {
    const r = random(523)
    c.fillStyle = '#c9ba93'
    c.fillRect(0, 0, 128, 64)
    for (let y = 1; y < 64; y += 4) { c.fillStyle = `rgba(92,70,38,${.3 + r() * .4})`; c.fillRect(0, y, 128, 1.5) }
    for (let i = 0; i < 90; i++) { c.fillStyle = 'rgba(110,80,36,.3)'; c.fillRect(r() * 128, r() * 64, 2 + r() * 7, 2) }
  })
  const grain = canvasMap(32, 128, c => {
    const r = random(619)
    c.fillStyle = '#ad8a58'
    c.fillRect(0, 0, 32, 128)
    for (let i = 0; i < 46; i++) { c.fillStyle = i % 3 ? 'rgba(98,64,30,.35)' : 'rgba(226,196,146,.4)'; c.fillRect(r() * 32, r() * 40, .6 + r() * 1.4, 60 + r() * 80) }
    for (let i = 0; i < 60; i++) { c.fillStyle = 'rgba(54,40,24,.3)'; c.fillRect(r() * 32, r() * 128, 2, 2) }
  })
  // Two-ply cotton string, its twist showing.
  const twist = canvasMap(32, 32, c => {
    c.fillStyle = '#b0a183'
    c.fillRect(0, 0, 32, 32)
    c.strokeStyle = 'rgba(74,58,36,.6)'
    c.lineWidth = 5
    for (let x = -32; x <= 32; x += 16) { c.beginPath(); c.moveTo(x, 0); c.lineTo(x + 32, 32); c.stroke() }
  })
  twist.repeat.set(150, 1)
  return {
    covers, wear,
    cord: new T.MeshLambertMaterial({ map: twist }),
    leaf: new T.MeshLambertMaterial({ map: inkedPage() }),
    edges: new T.MeshLambertMaterial({ map: edges }),
    wood: new T.MeshStandardMaterial({ map: grain, roughness: .7 }),
    steel: new T.MeshStandardMaterial({ color: '#77736a', roughness: .42, metalness: .8 }),
  }
}

// One book, its origin at the middle of its top edge.
function comic(look: Looks, cover: number, r: () => number) {
  const g = new T.Group()
  const swing = .005 + r() * .014, side = r() < .5 ? -1 : 1, curl = .002 + r() * .006, angle = .22 + r() * .94
  // The clamped strip stays flat. Below it the loose fore-edge takes a wave.
  const phase = angle * 7
  const wave = (u: number, down: number) =>
    u ** 3 * down ** 2 * (.006 + .002 * Math.sin(phase + down * 16) + .001 * Math.sin(down * 31))
  // The foot swings off the wall, the sides cup and one lower corner turns up.
  const bend = (x: number, y: number) => {
    const across = 2 * x / WIDE, down = Math.max(0, -y / HIGH)
    const cup = .0022 * across * across * T.MathUtils.smoothstep(down, .06, .36)
    return swing * Math.max(0, down - .06) ** 2 + cup + Math.max(0, across * side) ** 3 * down ** 4 * curl
  }
  // Roll the corner round a short arc, then continue on its tangent.
  // The print, exposed paper and cut edges follow the same fold.
  const card = (u: number, v: number, offset: number): Point => {
    const distance = Math.max(0, creases[cover % 3] - (1 - u) * WIDE - v * HIGH) / Math.SQRT2
    const radius = .009 / angle, turn = Math.min(distance / radius, angle)
    const tail = Math.max(0, distance - .009)
    const retreat = (distance - radius * Math.sin(turn) - tail * Math.cos(turn)) / Math.SQRT2
    const x = (u - .5) * WIDE - retreat, y = (v - 1) * HIGH + retreat
    const lift = radius * (1 - Math.cos(turn)) + tail * Math.sin(turn)
    return [x, y, bend(x, y) + FRONT + lift + wave(u, 1 - v) + offset, u, v]
  }
  const put = (geometry: T.BufferGeometry, material: T.Material) => g.add(new T.Mesh(geometry, material))
  put(sheet(16, 20, (u, v) => card(u, v, 0)), look.covers[cover])
  put(sheet(16, 20, (u, v) => card(u, v, .00025)), look.wear[cover % 3])
  put(sheet(20, 16, (v, u) => card(u, v, -CARD)), look.leaf)
  const rim = (u: number, v: number, t: number): Point => {
    const [x, y, z] = card(u, v, (t - 1) * CARD)
    return [x, y, z, u + v, t * .08]
  }
  put(sheet(20, 1, (v, t) => rim(1, v, t)), look.edges)
  put(sheet(16, 1, (u, t) => rim(u, 0, t)), look.edges)
  put(sheet(16, 1, (u, t) => rim(u, 1, 1 - t)), look.edges)
  put(sheet(20, 16, (v, u) => {
    const x = (u - .5) * WIDE, y = (v - 1) * HIGH
    return [x, y, bend(x, y) + BACK, u, v]
  }), look.leaf)
  // The leaves stop short of the cover on three sides.
  const inX = .0014, inY = .0015, half = WIDE / 2 - inX, top = -inY, foot = -HIGH + inY
  // Fan the folded sections towards the loose corner. Keep the printed
  // page and both cut edges on the same grid so the ripples join.
  const edge = [0, .00036, .00026, .00061, .00048, .00074, .00039, .00044, 0]
  const bands = edge.length - 1
  function pages(u: number, v: number, t: number): Point {
    const proud = edge[Math.round(t * bands)] * u * (1 - v)
    const x = (u - .5) * 2 * half + proud, y = foot + v * (top - foot)
    const depth = LEAF_BACK + t * (LEAF_FRONT - LEAF_BACK)
    const spread = wave(u, 1 - v) * t ** 2 * .62
    return [x, y, bend(x, y) + depth + spread, u, v]
  }
  put(sheet(16, 20, (u, v) => pages(u, v, 1)), look.leaf)
  function cut(u: number, v: number, t: number): Point {
    const [x, y, z] = pages(u, v, t)
    return [x, y, z, u * 1.5 + v * 2, t]
  }
  put(sheet(20, bands, (v, t) => cut(1, v, t)), look.edges)
  put(sheet(16, 1, (u, t) => cut(u, 1, 1 - t)), look.edges)
  put(sheet(16, bands, (u, t) => cut(u, 0, t)), look.edges)
  // The rounded fold, printed with the edge of the cover.
  const fold = (s: number, y: number): [number, number] => {
    const a = s * Math.PI, x = -WIDE / 2 - Math.sin(a) * .0017
    return [x, bend(-WIDE / 2, y) + BACK + (FRONT - BACK) * (1 - Math.cos(a)) / 2]
  }
  put(sheet(6, 20, (s, t) => {
    const y = -HIGH + t * HIGH, [x, z] = fold(s, y)
    return [x, y, z, .004 + (1 - s) * .03, t]
  }), look.covers[cover])
  for (const y of [-.052, -.128]) {
    const [x, z] = fold(.5, y)
    rod(g, [x - .0006, y - .006, z], [x - .0006, y + .006, z], .0005, look.steel, 5)
  }
  return g
}

// A spring peg whose jaws close on the book's top edge, the string caught between them.
function peg(look: Looks) {
  const g = new T.Group()
  // Side profile in mm. The jaws pinch the card below the cord,
  // seat the spring in a hollow and flare apart at the finger tabs.
  for (const s of [-1, 1]) {
    const bite = s > 0 ? 2.73 : 2.47
    const outline = [
      [bite + .5, -14], [bite, -13], [bite, -3.5], [1.36, -2], [1.36, 1.5],
      [2.2, 3], [2.2, 6], [2.95, 7.4], [3.1, 8.5], [2.95, 9.6], [2.2, 11],
      [4.35, 21.5], [5, 22], [7.2, 22], [7.75, 21], [6.5, 13],
      [6.5, -6], [5.3, -13.5], [4.8, -14],
    ]
    const profile = new T.Shape(outline.map(([z, y]) => new T.Vector2(s * z, y)))
    const jaw = new T.Mesh(new T.ExtrudeGeometry(profile, {
      depth: 8.5, bevelEnabled: false,
    }), look.wood)
    // Map the wood along the full length of the peg.
    const uv = jaw.geometry.getAttribute('uv')
    const pos = jaw.geometry.getAttribute('position')
    for (let i = 0; i < pos.count; i++) {
      uv.setXY(i, (pos.getZ(i) + pos.getX(i)) / 10, (pos.getY(i) + 14) / 36)
    }
    jaw.geometry.translate(0, 0, -4.25)
    jaw.geometry.scale(.001, .001, .001)
    jaw.rotation.y = -Math.PI / 2
    g.add(jaw)
    // The arm of the spring lying along the outside of the jaw.
    rod(g, [0, .002, s * .0072], [0, .012, s * .0072], .00065, look.steel, 6)
  }
  // The coil, above the string.
  for (let i = 0; i < 5; i++) {
    const turn = new T.Mesh(new T.TorusGeometry(.0024, .0006, 5, 14), look.steel)
    turn.position.set(-.0036 + i * .0018, .0085, 0)
    turn.rotation.y = Math.PI / 2
    g.add(turn)
  }
  return g
}

// The hook centres are at x = -.012 and length + .012, at y = 0 and z = .008.
export function comicLine(length: number, seed = 1) {
  const g = new T.Group(), r = random(seed * 61 + 5), look = looks ??= makeLooks()
  const span = length + .024
  const sag = (x: number) => -SAG * Math.sin(Math.PI * (x + .012) / span)
  // Stop at the sides of the 2.2 mm radius hook shafts.
  const inset = .0023
  wire(g, Array.from({ length: 9 }, (_, i) => {
    const x = -.012 + inset + i / 8 * (span - 2 * inset)
    return [x, sag(x), STRING_Z] as [number, number, number]
  }), .0012, look.cord)
  const n = Math.floor(length / .145)
  for (let i = 0; i < n; i++) {
    const x = (i + .5) * length / n, y = sag(x)
    // Each hangs along the slope of the string, a little crooked.
    const roll = Math.atan((sag(x + WIDE / 2) - sag(x - WIDE / 2)) / WIDE) + (r() - .5) * .03
    // No two neighbours are the same issue.
    const book = comic(look, (i + seed) % 3 + (r() < .4 ? 3 : 0), r)
    book.position.set(x, y - .0046, STRING_Z)
    book.rotation.z = roll
    g.add(book)
    const clip = peg(look), off = (r() - .5) * .03
    clip.position.set(x + off, sag(x + off), STRING_Z)
    clip.rotation.z = roll + (r() - .5) * .14
    g.add(clip)
  }
  return g
}

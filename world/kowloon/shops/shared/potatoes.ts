import * as T from 'three'
import { random, wire } from '../../../../engine/objects'
import { lightGraphics } from '../../../../engine/quality'
import { priceCard } from '../../../../components/retail/price-card'
import { canvasMap } from '../../../../materials/canvas-map'

let skin: T.MeshStandardMaterial | undefined

// The close grain of the skin: russet netting, corky freckles and dried earth, near white so that
// each tuber's own colour (held in its vertices) shows through.
function skinMaterial() {
  if (skin) return skin
  const r = random(1913)
  const map = canvasMap(512, 512, c => {
    c.fillStyle = '#e6e0d6'
    c.fillRect(0, 0, 512, 512)
    const blot = (size: number, colour: string) => {
      const x = r() * 512, y = r() * 512
      // Drawn again across each edge it touches, so the picture tiles.
      for (const dx of [-512, 0, 512]) for (const dy of [-512, 0, 512]) {
        if (Math.abs(x + dx - 256) > 256 + size || Math.abs(y + dy - 256) > 256 + size) continue
        const g = c.createRadialGradient(x + dx, y + dy, 0, x + dx, y + dy, size)
        g.addColorStop(0, colour); g.addColorStop(1, colour.slice(0, 7) + '00')
        c.fillStyle = g; c.fillRect(x + dx - size, y + dy - size, size * 2, size * 2)
      }
    }
    for (let i = 0; i < 260; i++) blot(10 + r() * 46, ['#8a6c4a55', '#fffaee60', '#a88a6050'][i % 3])
    for (let i = 0; i < 9000; i++) {
      c.fillStyle = i % 4 ? '#7456383a' : '#fff6e466'
      c.fillRect(r() * 512, r() * 512, 1 + r() * 3, 1 + r() * 1.5)
    }
    // Lenticels: small raised corky dots, each with a shaded rim.
    for (let i = 0; i < 620; i++) {
      const x = r() * 512, y = r() * 512, size = .8 + r() * r() * 3
      c.fillStyle = '#6a4a2a90'; c.beginPath(); c.arc(x, y + .8, size, 0, 7); c.fill()
      c.fillStyle = '#d8c4a0c0'; c.beginPath(); c.arc(x, y, size * .62, 0, 7); c.fill()
    }
    for (let i = 0; i < 46; i++) blot(2 + r() * 7, '#5a4026a8')
  })
  return skin = new T.MeshStandardMaterial({ map, bumpMap: map, bumpScale: .9, roughness: .8, envMapIntensity: .2,
    vertexColors: true, emissive: '#4a3018', emissiveMap: map, emissiveIntensity: .09 })
}

const smooth = (a: number, b: number, v: number) => {
  const t = Math.min(1, Math.max(0, (v - a) / (b - a)))
  return t * t * (3 - 2 * t)
}

// One tuber, made from a rounded cube so that no pole pinches the skin. Each has its own length, girth,
// bend, shoulders, flattened side and sunken eyes. The long axis is x.
function tuber(r: () => number) {
  const steps = lightGraphics ? 6 : 9
  const geometry = new T.BoxGeometry(2, 2, 2, steps, steps, steps)
  const at = geometry.attributes.position, uv = geometry.attributes.uv
  const long = .029 + r() * .013, high = .019 + r() * .006, wide = .022 + r() * .007
  const bend = (r() - .5) * .3, taper = (r() - .5) * .26, flat = .08 + r() * .14
  const phase = [r() * 6, r() * 6, r() * 6, r() * 6]
  const direction = () => new T.Vector3(r() - .5, r() - .5, r() - .5).normalize()
  const knob = direction(), swell = .06 + r() * .14
  const eyes = Array.from({ length: 7 + Math.floor(r() * 5) }, direction)
  const tone = new T.Color(['#b48a55', '#a5784a', '#bd9862', '#9c7448', '#b0854e'][Math.floor(r() * 5)])
  const earth = new T.Color('#6e5136'), pit = new T.Color('#6b4a28'), pale = new T.Color('#cfae78')
  const colours = new Float32Array(at.count * 3), p = new T.Vector3(), c = new T.Color()
  const offset = [r(), r()]
  const directions: T.Vector3[] = []
  for (let i = 0; i < at.count; i++) {
    p.fromBufferAttribute(at, i)
    const { x, y, z } = p
    // Even spacing over the ball.
    p.set(x * Math.sqrt(1 - y * y / 2 - z * z / 2 + y * y * z * z / 3),
      y * Math.sqrt(1 - z * z / 2 - x * x / 2 + z * z * x * x / 3),
      z * Math.sqrt(1 - x * x / 2 - y * y / 2 + x * x * y * y / 3)).normalize()
    const d = p.clone()
    directions.push(d)
    let k = 1 + .075 * Math.sin(d.x * 2.6 + phase[0]) * Math.sin(d.z * 2.9 + phase[1]) +
      .05 * Math.sin(d.y * 3.8 + d.x * 2.1 + phase[2]) + .018 * Math.sin(d.x * 8 + d.y * 7 + d.z * 9 + phase[3]) +
      swell * Math.max(0, d.dot(knob)) ** 5
    let dent = 0, brow = 0
    for (const eye of eyes) {
      const away = d.distanceTo(eye)
      dent = Math.max(dent, 1 - smooth(.03, .2, away))
      // A raised brow curves over one side of each eye.
      if (away < .4 && d.y > eye.y) brow = Math.max(brow, 1 - Math.min(1, Math.abs(away - .25) / .09))
    }
    k += .03 * brow - .085 * dent
    const girth = 1 + taper * d.x
    p.set(d.x * long * k, Math.max(d.y, -1 + flat) * high * k * girth, (d.z * girth + bend * (d.x * d.x - .35)) * wide * k)
    at.setXYZ(i, p.x, p.y, p.z)
    // Skin colour: clouds of earth, a paler cheek, darker eyes.
    c.copy(tone)
    c.lerp(earth, .6 * smooth(.25, 1.1, Math.sin(d.x * 3.3 + phase[3]) + Math.sin(d.y * 4.1 + d.z * 3 + phase[0]) * .6))
    c.lerp(pale, .6 * smooth(.3, 1.2, Math.sin(d.z * 2.7 + phase[1]) + Math.sin(d.x * 4.6 + phase[2]) * .5))
    c.lerp(pit, dent * .85)
    c.lerp(pale, brow * .3)
    c.toArray(colours, i * 3)
    // The six faces of the cube each take their own patch of the grain, at one true size.
    uv.setXY(i, uv.getX(i) * .5 + offset[0] + Math.floor(i / (at.count / 6)) * .37, uv.getY(i) * .5 + offset[1])
  }
  geometry.setAttribute('color', new T.BufferAttribute(colours, 3))
  geometry.computeVertexNormals()
  // Weld the shading across the edges of the cube.
  const normal = geometry.attributes.normal, sums = new Map<string, T.Vector3>()
  const keys = directions.map(d => d.toArray().map(v => Math.round(v * 1e4)).join())
  keys.forEach((key, i) => sums.set(key, (sums.get(key) ?? new T.Vector3()).add(p.fromBufferAttribute(normal, i))))
  keys.forEach((key, i) => normal.setXYZ(i, ...p.copy(sums.get(key)!).normalize().toArray()))
  return geometry
}

// The tray, seen from the middle of its floor, in cells.
const cell = .0025, left = -.182, front = -.151, columns = Math.floor(.364 / cell) + 1, rows = Math.floor(.292 / cell) + 1

// The under and upper side of a turned tuber in each cell it covers, found from its triangles.
function outline(geometry: T.BufferGeometry) {
  const at = geometry.attributes.position, index = geometry.index!
  const cells = new Map<string, { i: number, j: number, low: number, high: number }>()
  const note = (x: number, y: number, z: number) => {
    const i = Math.round(x / cell), j = Math.round(z / cell), key = i + ',' + j
    const found = cells.get(key)
    if (!found) cells.set(key, { i, j, low: y, high: y })
    else { found.low = Math.min(found.low, y); found.high = Math.max(found.high, y) }
  }
  const a = new T.Vector3(), b = new T.Vector3(), c = new T.Vector3(), p = new T.Vector3()
  for (let f = 0; f < index.count; f += 3) {
    a.fromBufferAttribute(at, index.getX(f)); b.fromBufferAttribute(at, index.getX(f + 1)); c.fromBufferAttribute(at, index.getX(f + 2))
    // Sampled more finely than the cells, so none under a face is missed.
    const n = Math.ceil(Math.max(a.distanceTo(b), b.distanceTo(c), c.distanceTo(a)) / cell * 2)
    for (let u = 0; u <= n; u++) for (let v = 0; u + v <= n; v++) {
      p.copy(a).multiplyScalar(1 - (u + v) / n).addScaledVector(b, u / n).addScaledVector(c, v / n)
      note(p.x, p.y, p.z)
    }
  }
  return [...cells.values()]
}

// A round thing that lies on the heap: its middle from the tray's, its radius and the height of its underside.
export type Cover = { x: number, z: number, radius: number, under: number }

// Lets tubers fall one at a time into the lowest of many places, so each rests on the floor or on
// others without passing into them, the tray's walls and corner posts, or anything lying on top.
function pile(r: () => number, cover?: Cover) {
  const top = new Float32Array(columns * rows), pieces: T.BufferGeometry[] = []
  const under = new Float32Array(columns * rows).fill(1)
  for (let n = 0; n < 58; n++) {
    const geometry = tuber(r)
    geometry.applyMatrix4(new T.Matrix4().makeRotationFromEuler(new T.Euler((r() - .5) * .9, r() * 6.3, (r() - .5) * .5, 'YXZ')))
    const shape = outline(geometry)
    let best: { i: number, j: number, y: number, score: number } | undefined
    for (let attempt = 0; attempt < 260; attempt++) {
      const i = Math.floor(r() * columns), j = Math.floor(r() * rows)
      let y = -1, peak = -1, fits = true
      for (const s of shape) {
        const x = i + s.i, z = j + s.j, wx = left + x * cell, wz = front + z * cell
        if (x < 0 || z < 0 || x >= columns || z >= rows || Math.abs(wx) > .16 && (wz > .114 || wz < -.126)) { fits = false; break }
        y = Math.max(y, top[z * columns + x] - s.low)
      }
      if (!fits) continue
      for (const s of shape) {
        const wx = left + (i + s.i) * cell, wz = front + (j + s.j) * cell
        const limit = cover && Math.hypot(wx - cover.x, wz - cover.z) < cover.radius ? cover.under : .128
        if (y + s.high > limit) { fits = false; break }
        peak = Math.max(peak, y + s.high)
      }
      // Low places fill first; the heap leans up toward the back of the tray.
      const score = y - (front + j * cell) * .08 + peak * .2
      if (fits && (!best || score < best.score)) best = { i, j, y, score }
    }
    if (!best) { geometry.dispose(); continue }
    const y = best.y + .0007
    for (const s of shape) {
      const k = (best.j + s.j) * columns + best.i + s.i
      top[k] = Math.max(top[k], y + s.high)
      under[k] = Math.min(under[k], y + s.low)
    }
    geometry.translate(left + best.i * cell, y, front + best.j * cell)
    pieces.push(geometry)
  }
  return { pieces, top, under }
}

// Darkens skin that lies deep among its neighbours or near the boards, where little light reaches.
function shade(geometry: T.BufferGeometry, top: Float32Array) {
  const at = geometry.attributes.position, colour = geometry.attributes.color
  for (let v = 0; v < at.count; v++) {
    const i = Math.round((at.getX(v) - left) / cell), j = Math.round((at.getZ(v) - front) / cell)
    let around = 0, count = 0
    for (let a = -6; a <= 6; a += 3) for (let b = -6; b <= 6; b += 3) {
      const x = i + a, z = j + b
      if (x >= 0 && z >= 0 && x < columns && z < rows) { around += top[z * columns + x]; count++ }
    }
    const deep = smooth(.004, .05, around / Math.max(1, count) - at.getY(v)), floor = 1 - smooth(0, .014, at.getY(v))
    const light = 1 - .6 * deep - .3 * floor
    colour.setXYZ(v, colour.getX(v) * light, colour.getY(v) * light, colour.getZ(v) * light)
  }
}

// Crumbs of earth shaken off onto the boards, where no tuber sits.
function crumbs(r: () => number, under: Float32Array) {
  const lumps: number[] = []
  const shape = new T.TetrahedronGeometry(1).attributes.position, p = new T.Vector3()
  const turn = new T.Quaternion(), axis = new T.Vector3()
  for (let n = 0; n < 260; n++) {
    const i = 1 + Math.floor(r() * (columns - 2)), j = 1 + Math.floor(r() * (rows - 2)), size = .0009 + r() * r() * .0032
    if ([-1, 0, 1].some(a => [-1, 0, 1].some(b => under[(j + b) * columns + i + a] < size * 2 + .001))) continue
    turn.setFromAxisAngle(axis.set(r() - .5, r() - .5, r() - .5).normalize(), r() * 6.3)
    for (let v = 0; v < shape.count; v++) {
      p.fromBufferAttribute(shape, v).applyQuaternion(turn).multiplyScalar(size)
      lumps.push(p.x + left + i * cell, p.y * .6 + size * .62, p.z + front + j * cell)
    }
  }
  const geometry = new T.BufferGeometry()
  geometry.setAttribute('position', new T.Float32BufferAttribute(lumps, 3))
  geometry.computeVertexNormals()
  return geometry
}

// A heap of potatoes in one tray, with crumbs of soil under it. `at` is just above the tray floor; the tray is
// .398 by .325 m, its middle 4 mm toward -z, and its front board faces -z.
export function potatoHeap(g: T.Group, x: number, y: number, z: number, cover?: Cover) {
  const r = random(8087), { pieces, top, under } = pile(r, cover)
  for (const geometry of pieces) {
    shade(geometry, top)
    geometry.computeBoundingBox()
    const middle = geometry.boundingBox!.getCenter(new T.Vector3())
    geometry.translate(-middle.x, -middle.y, -middle.z)
    const piece = new T.Mesh(geometry, skinMaterial())
    piece.position.set(x + middle.x, y + middle.y, z + middle.z)
    g.add(piece)
  }
  const soil = new T.Mesh(crumbs(r, under), new T.MeshLambertMaterial({ color: '#4a3422' }))
  soil.position.set(x, y, z)
  g.add(soil)
  // The price card's stick stands against the front board, held by a turn of wire.
  const card = priceCard('\u85af\u4ed4', '$1.5 \u65a4', .085, .062)
  card.position.set(x - .1, y + .056, z - .1712)
  card.rotation.y = Math.PI
  g.add(card)
  wire(g, [[x - .11, y + .072, z - .1684], [x - .1, y + .072, z - .1748], [x - .09, y + .072, z - .1684]], .0007, '#6a665c')
}

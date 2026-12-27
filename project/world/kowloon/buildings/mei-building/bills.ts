// Pasted bills for the 7 / F clinic, beside its door. The wording is composed
// (tools-project/textures/clinic-bills.py, docs-project/research/unlicensed-medicine.md).
import * as T from 'three'
import { about } from '../../../../../engine/tag'
import { still } from './flat-shell'
import { floorY, stair } from './plan'
import { landing } from './rooms/landing'
import latePeriod from '../../../../components/signs/clinic-bills/late-period.webp'
import overdue from '../../../../components/signs/clinic-bills/overdue.webp'

const paper = (url: string, shade = '#ffffff') => {
  const map = new T.TextureLoader().load(url)
  map.colorSpace = T.SRGBColorSpace
  map.anisotropy = 8
  return new T.MeshStandardMaterial({ map, color: shade, alphaTest: .5, roughness: .95 })
}

const noise = (a: number, b: number) => { const n = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return n - Math.floor(n) }
// Value noise, for blotches that shade smoothly across a sheet.
const cloud = (x: number, y: number, seed: number) => {
  const i = Math.floor(x), j = Math.floor(y), ease = T.MathUtils.smoothstep
  const at = (a: number, b: number) => noise(a + seed * 13, b)
  return T.MathUtils.lerp(T.MathUtils.lerp(at(i, j), at(i + 1, j), ease(x - i, 0, 1)),
    T.MathUtils.lerp(at(i, j + 1), at(i + 1, j + 1), ease(x - i, 0, 1)), ease(y - j, 0, 1))
}
const w = .3, h = .45
// The landing's south wall face, which the clinic's door is in.
const wallZ = stair.south + .12 + landing.depth - .004

// Ridges left by slanting brush strokes of paste under the paper: at most 2.6 mm.
const relief = (x: number, y: number, seed: number) =>
  .001 * (1 + Math.sin(x * 95 + y * 38 + seed * 7 + Math.sin(y * 31 + seed))) + .0006 * cloud(x * 70, y * 70, seed)

// Lay a flat shape over the pasted sheet's ridges, 'lift' clear of them.
function drape(shape: T.BufferGeometry, seed: number, lift: number) {
  const at = shape.attributes.position
  for (let i = 0; i < at.count; i++) at.setZ(i, relief(at.getX(i), at.getY(i), seed) + lift)
  shape.computeVertexNormals()
  return shape
}

// A pasted sheet, and one upper corner come unstuck and folded forward, its blank side out. The printed pictures
// have lost a lower corner, so only an upper one has paper to fold.
function pasted(seed: number, side: number, fold: number) {
  const sheet = new T.PlaneGeometry(w, h, 24, 36), at = sheet.attributes.position, tint: number[] = []
  const cx = side * w / 2, cy = h / 2
  for (let i = 0; i < at.count; i++) {
    let x = at.getX(i), y = at.getY(i)
    // Paste soaked through in brown patches, more at the edges and along the damp foot.
    const edge = Math.min(w / 2 - Math.abs(x), h / 2 - Math.abs(y))
    const soak = Math.min(1, Math.max(0, cloud(x * 22, y * 22, seed + 3) - .52) * 1.6 + Math.max(0, 1 - edge / .035) * .45 +
      Math.max(0, -y / h - .25) * cloud(x * 40, y * 12, seed) * 1.2)
    // The troughs between brush ridges hold the most paste.
    const trough = 1 - relief(x, y, seed) / .0026
    tint.push(1 - soak * .16 - trough * .04, 1 - soak * .25 - trough * .06, 1 - soak * .42 - trough * .08)
    // What lies beyond the fold is drawn back on to it.
    const over = fold - Math.abs(x - cx) - Math.abs(y - cy)
    if (over > 0) { x -= side * over / 2; y -= over / 2 }
    at.setXY(i, x, y)
  }
  sheet.setAttribute('color', new T.Float32BufferAttribute(tint, 3))
  drape(sheet, seed, 0)

  // The folded corner: from the crease to its tip, curling further off the sheet as it goes.
  const n = 10, points: number[] = [], index: number[] = []
  const a = new T.Vector2(cx - side * fold, cy), b = new T.Vector2(cx, cy - fold)
  const tip = new T.Vector2(cx - side * fold * .9, cy - fold * .84)
  for (let j = 0; j <= n; j++) for (let i = 0; i <= n; i++) {
    const t = j / n, p = a.clone().lerp(b, i / n).lerp(tip, t)
    // The torn edges are not ruled lines.
    if (j && j < n && (i === 0 || i === n)) p.x += (noise(seed, j + i * 3) - .5) * .004
    points.push(p.x, p.y, relief(p.x, p.y, seed) + .0002 + .016 * t * t)
    if (i === n || j === n) continue
    const k = j * (n + 1) + i, up = k + n + 1
    if (side > 0) index.push(k, up, k + 1, k + 1, up, up + 1)
    else index.push(k, k + 1, up, k + 1, up + 1, up)
  }
  const flap = new T.BufferGeometry()
  flap.setAttribute('position', new T.Float32BufferAttribute(points, 3))
  flap.setIndex(index)
  flap.computeVertexNormals()
  return { sheet, flap, tip }
}

// A ragged scrap left of an older bill, a piece of the same printing, under the new one.
function scrap(seed: number) {
  const shape = new T.Shape(), n = 34
  const rx = .03 + noise(seed, 4) * .05, ry = .022 + noise(seed, 5) * .042
  for (let i = 0; i < n; i++) {
    const a = i / n * Math.PI * 2, r = .72 + noise(seed, i + 6) * .3 + .25 * Math.sin(a * 3 + seed)
    shape[i ? 'lineTo' : 'moveTo'](Math.cos(a) * rx * r, Math.sin(a) * ry * r)
  }
  const torn = new T.ShapeGeometry(shape), at = torn.attributes.position, uv = torn.attributes.uv
  for (let i = 0; i < at.count; i++) uv.setXY(i, .15 + noise(seed, 7) * .6 + at.getX(i) / w, .15 + noise(seed, 8) * .6 + at.getY(i) / h)
  return torn
}

// Soft dark under the lifted corner.
function shade() {
  const c = document.createElement('canvas')
  c.width = c.height = 64
  const x = c.getContext('2d')!, fade = x.createRadialGradient(32, 32, 2, 32, 32, 31)
  fade.addColorStop(0, 'rgba(0,0,0,.45)')
  fade.addColorStop(1, 'rgba(0,0,0,0)')
  x.fillStyle = fade
  x.fillRect(0, 0, 64, 64)
  return new T.MeshBasicMaterial({ map: new T.CanvasTexture(c), transparent: true, depthWrite: false })
}

// The wall round one bill, in metres: wider than the sheet, and longer below it for the runs.
const around = { wide: .44, high: .7, down: .07 }

// Dried flour paste: what the brush carried past the paper, a darker line where each wet edge dried, flicked drops,
// and runs from the foot. Painted at a millimetre to the pixel. The brush follows the sheet; the runs hang plumb.
function stain(seed: number, tilt: number) {
  const canvas = document.createElement('canvas')
  canvas.width = around.wide * 1000; canvas.height = around.high * 1000
  const c = canvas.getContext('2d')!, hw = w * 500, hh = h * 500
  const paint = (alpha: number) => `rgba(112,78,30,${alpha})`
  let k = 0
  const r = () => noise(seed * 17, ++k)
  c.translate(canvas.width / 2, (around.high / 2 - around.down / 2) * 1000)
  c.save()
  c.rotate(-tilt)
  // A point so far round the sheet's edge, and the way out from it.
  const rim = (s: number, out: number): [number, number] => {
    let d = s * 4 * (hw + hh)
    if (d < 2 * hw) return [d - hw, -hh - out]
    d -= 2 * hw
    if (d < 2 * hh) return [hw + out, d - hh]
    d -= 2 * hh
    if (d < 2 * hw) return [hw - d, hh + out]
    return [-hw - out, hh - (d - 2 * hw)]
  }
  c.beginPath()
  for (let i = 0; i < 120; i++) c.lineTo(...rim(i / 120, 3 + cloud(i / 7, 0, seed) * 22 + r() * 3))
  c.closePath()
  c.fillStyle = paint(.17)
  c.fill()
  c.strokeStyle = paint(.34)
  c.lineWidth = 1.6
  c.stroke()
  // Bristle marks where the brush swept off the paper.
  c.lineCap = 'round'
  for (let i = 0; i < 22; i++) {
    const s = r(), [x, y] = rim(s, -6), [u, v] = rim(s + (r() - .5) * .05, 12 + r() * 26)
    for (let j = 0; j < 6; j++) {
      const dx = (j - 2.5) * 2.4 + r() * 2, dy = (j - 2.5) * 1.3
      c.strokeStyle = paint(.07 + r() * .17)
      c.lineWidth = .7 + r() * 2
      c.beginPath()
      c.moveTo(x + dx, y + dy)
      c.quadraticCurveTo((x + u) / 2 + dx + (r() - .5) * 14, (y + v) / 2 + dy + (r() - .5) * 14, u + dx, v + dy)
      c.stroke()
    }
  }
  for (let i = 0; i < 70; i++) {
    const [x, y] = rim(r(), 14 + r() ** 2 * 40)
    c.fillStyle = paint(.14 + r() * .28)
    c.beginPath(); c.ellipse(x, y, .6 + r() ** 3 * 4, .8 + r() ** 3 * 4.5, 0, 0, 7); c.fill()
  }
  c.restore()
  // Runs: thin, a little crooked, each ending in the bead where the paste stopped and dried thick.
  for (let i = 0; i < 6; i++) {
    const u = (i / 5 - .5) * hw * 1.8 + (r() - .5) * 22, long = 22 + r() ** 1.6 * 95, wide = 1.8 + r() * 2.6
    const x = u * Math.cos(tilt) + hh * Math.sin(tilt), y = hh * Math.cos(tilt) - u * Math.sin(tilt) - 3
    const bend = (r() - .5) * 7, end = x + (r() - .5) * 5
    const fill = c.createLinearGradient(0, y, 0, y + long)
    fill.addColorStop(0, paint(.34)); fill.addColorStop(.6, paint(.2)); fill.addColorStop(1, paint(.42))
    c.fillStyle = fill
    c.beginPath()
    c.moveTo(x - wide * 1.7, y)
    c.quadraticCurveTo(x + bend - wide * .5, y + long * .4, end - wide * .6, y + long)
    c.lineTo(end + wide * .6, y + long)
    c.quadraticCurveTo(x + bend + wide * .5, y + long * .4, x + wide * 1.7, y)
    c.fill()
    c.fillStyle = paint(.48)
    c.beginPath(); c.ellipse(end, y + long, wide * .85, wide * 1.25, 0, 0, 7); c.fill()
  }
  const map = new T.CanvasTexture(canvas)
  map.colorSpace = T.SRGBColorSpace
  map.anisotropy = 8
  // Smoother than the limewash, so the tube catches it.
  return new T.MeshStandardMaterial({ map, transparent: true, depthWrite: false, roughness: .45, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 })
}

export function clinicBills(g: T.Group) {
  const bills = [paper(latePeriod), paper(overdue)]
  for (const bill of bills) bill.vertexColors = true
  // Older bills, weathered brown and grey; and the blank back of each paper.
  const remains = [paper(overdue, '#b9b2a2'), paper(latePeriod, '#9b9282'), paper(overdue, '#a58c70'), paper(latePeriod, '#7d776c')]
  const back = ['#c9ba8a', '#c6c0ac'].map(color => new T.MeshStandardMaterial({ color, roughness: .9 }))
  const shadow = shade()
  // Where each is pasted: along the wall, how high, which design, how crooked, and the corner that has lifted.
  const paste = (x: number, y: number, design: number, tilt: number, side: number, fold: number) => {
    const seed = design + 1, { sheet, flap, tip } = pasted(seed, side, fold)
    const spot = new T.Group()
    spot.position.set(x, y, wallZ)
    spot.rotation.y = Math.PI
    const bill = new T.Group()
    bill.rotation.z = tilt
    bill.position.z = .0016
    const under = drape(new T.PlaneGeometry(fold * 1.6, fold * 1.3, 8, 8).translate(tip.x, tip.y - .012, 0), seed, .0001)
    bill.add(still(new T.Mesh(sheet, bills[design])), still(new T.Mesh(under, shadow)), still(new T.Mesh(flap, back[design])))
    // The two stains overlap, so each has its own depth.
    const halo = still(new T.Mesh(new T.PlaneGeometry(around.wide, around.high), stain(seed, tilt)))
    halo.position.set(0, -around.down / 2, .0003 + design * .0001)
    spot.add(halo, bill)
    for (let i = 0; i < 4; i++) {
      // Scraps lie round the edges, where the newer sheet does not cover them, and dimmer in the lane.
      const side = noise(seed, i + 30) > .5 ? 1 : -1, piece = still(new T.Mesh(scrap(seed * 9 + i), remains[(seed + i) % 4]))
      const beside = i < 2
      piece.position.set(beside ? side * (w / 2 + .012) : (noise(seed, i + 40) - .5) * .24,
        beside ? (noise(seed, i + 50) - .5) * .34 : side * (h / 2 + .008), .0006 + i * .0001 + design * .00005)
      piece.rotation.z = noise(seed, i + 60) * 3
      spot.add(piece)
    }
    g.add(spot)
  }
  about(g, 'home-clinic-bill', () => {
    // Only beside the clinic's own door on 7 / F.
    paste(-3.45, floorY(7) + 1.48, 0, -.025, -1, .075)
    paste(-3.1, floorY(7) + 1.44, 1, .04, 1, .048)
  })
}

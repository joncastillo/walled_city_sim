// Pasted bills for the 7 / F clinic on the lane, the stair landings and beside its door. The wording is composed
// (tools-project/textures/clinic-bills.py, docs-project/research/unlicensed-medicine.md).
import * as T from 'three'
import { about } from '../../../../engine/tag'
import { floorY, inner, lot, stair } from './plan'
import latePeriod from '../../../../components/signs/clinic-bills/late-period.webp'
import overdue from '../../../../components/signs/clinic-bills/overdue.webp'

const paper = (url: string, shade = '#ffffff') => {
  const map = new T.TextureLoader().load(url)
  map.colorSpace = T.SRGBColorSpace
  map.anisotropy = 8
  return new T.MeshStandardMaterial({ map, color: shade, alphaTest: .5, roughness: .95 })
}

const noise = (a: number, b: number) => { const n = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return n - Math.floor(n) }
const w = .3, h = .45

// A pasted sheet: paste ridges and blisters, and one corner come unstuck and folded back over, its blank side out.
function pasted(seed: number) {
  const sheet = new T.PlaneGeometry(w, h, 24, 36), at = sheet.attributes.position
  const sx = noise(seed, 1) > .5 ? 1 : -1, sy = noise(seed, 2) > .35 ? -1 : 1, fold = .05 + noise(seed, 3) * .045
  // Brush strokes of paste run slantwise under the paper.
  const relief = (x: number, y: number) => .0022 * (1 + Math.sin(x * 95 + y * 38 + seed * 7 + Math.sin(y * 31 + seed))) + .0012 * noise(Math.round(x * 80), Math.round(y * 80) + seed)
  for (let i = 0; i < at.count; i++) {
    let x = at.getX(i), y = at.getY(i)
    const over = fold - Math.abs(x - sx * w / 2) - Math.abs(y - sy * h / 2)
    // What lies beyond the fold is drawn back on to it.
    if (over > 0) { x -= sx * over / 2; y -= sy * over / 2 }
    at.setXYZ(i, x, y, relief(x, y))
  }
  sheet.computeVertexNormals()
  const cx = sx * w / 2, cy = sy * h / 2
  const a = new T.Vector3(cx - sx * fold, cy, .006), b = new T.Vector3(cx, cy - sy * fold, .006), tip = new T.Vector3(cx - sx * fold * .93, cy - sy * fold * .86, .028)
  const flap = new T.BufferGeometry().setFromPoints(sx * sy > 0 ? [a, tip, b] : [a, b, tip])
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
  fade.addColorStop(0, 'rgba(0,0,0,.55)')
  fade.addColorStop(1, 'rgba(0,0,0,0)')
  x.fillStyle = fade
  x.fillRect(0, 0, 64, 64)
  return new T.MeshBasicMaterial({ map: new T.CanvasTexture(c), transparent: true, depthWrite: false })
}

export function clinicBills(g: T.Group) {
  // The lane's copies are duller: the lane gets little light, and these are not in its baked light.
  const bills = [paper(latePeriod), paper(overdue), paper(latePeriod, '#8a857a'), paper(overdue, '#8a857a')]
  // Older bills, weathered brown and grey; and the blank back of the paper.
  const remains = [paper(overdue, '#b9b2a2'), paper(latePeriod, '#9b9282'), paper(overdue, '#a58c70'), paper(latePeriod, '#7d776c')]
  const back = [new T.MeshStandardMaterial({ color: '#c9bc97', roughness: .95 }), new T.MeshStandardMaterial({ color: '#6d6655', roughness: .95 })]
  const shadow = shade(), dark = new T.PlaneGeometry(.11, .11)
  const brush = document.createElement('canvas')
  brush.width = 128; brush.height = 192
  const ink = brush.getContext('2d')!
  ink.filter = 'blur(4px)'
  ink.fillStyle = 'rgba(70,52,24,.4)'
  ink.fillRect(12, 16, 104, 156)
  for (let i = 0; i < 60; i++) {
    const side = i % 4, a = noise(i, 71)
    ink.beginPath()
    ink.ellipse(side < 2 ? 14 + a * 100 : side === 2 ? 14 : 114, side === 0 ? 18 : side === 1 ? 170 : 18 + a * 150, 3 + noise(i, 72) * 8, 3 + noise(i, 73) * 9, 0, 0, 7)
    ink.fill()
  }
  for (let i = 0; i < 6; i++) ink.fillRect(20 + noise(i, 74) * 88, 168, 3, 8 + noise(i, 75) * 16)
  const paste_ = new T.MeshStandardMaterial({ map: new T.CanvasTexture(brush), transparent: true, depthWrite: false, roughness: .5 })
  // Where each is pasted: the point on the wall, the way it faces, which design, and how crooked.
  let count = 0
  const paste = (x: number, y: number, z: number, face: number, design: number, tilt: number) => {
    const seed = ++count, { sheet, flap, tip } = pasted(seed)
    const spot = new T.Group()
    spot.position.set(x, y, z)
    spot.rotation.y = face
    const bill = new T.Mesh(sheet, bills[design])
    bill.rotation.z = tilt
    bill.position.z = .001
    const under = new T.Mesh(dark, shadow)
    under.position.set(tip.x, tip.y - .012, 0)
    under.rotation.z = tilt
    const dogEar = new T.Mesh(flap, back[design > 1 ? 1 : 0])
    dogEar.rotation.z = tilt
    dogEar.position.z = .001
    spot.add(bill, under, dogEar)
    // Paste brushed past the edges has dried to a yellow-brown stain, with runs below.
    const stain = new T.Mesh(new T.PlaneGeometry(w * 1.3, h * 1.3), paste_)
    stain.position.z = -.0042
    stain.rotation.z = tilt
    spot.add(stain)
    for (let i = 0; i < 4; i++) {
      // Scraps lie round the edges, where the newer sheet does not cover them, and dimmer in the lane.
      const side = noise(seed, i + 30) > .5 ? 1 : -1, piece = new T.Mesh(scrap(seed * 9 + i), remains[design > 1 ? 1 + i % 2 * 2 : (seed + i) % 4])
      const beside = i < 2
      piece.position.set(beside ? side * (w / 2 + .012) : (noise(seed, i + 40) - .5) * .24,
        beside ? (noise(seed, i + 50) - .5) * .34 : side * (h / 2 + .008), -.0035 + i * .0004)
      piece.rotation.z = noise(seed, i + 60) * 3
      spot.add(piece)
    }
    g.add(spot)
  }
  const north = 0, south = Math.PI, east = Math.PI / 2
  about(g, 'home-clinic-bill', () => {
    // The lane, by the street door.
    paste(lot.east + .006, 1.55, -2.0, east, 2, .03)
    paste(lot.east + .006, 1.48, .4, east, 3, -.04)
    // The stair: entry landings and half landings, on the north wall.
    for (const [n, x] of [[2, -2.25], [4, -2.05], [6, -2.3]]) paste(x, floorY(n) + 1.5, inner.north + .006, north, n % 4 ? 1 : 0, (n - 4) * .02)
    for (const [n, design] of [[3, 0], [5, 1], [6, 0]]) paste(stair.turn - .55, (floorY(n) + floorY(n + 1)) / 2 + 1.45, inner.north + .006, north, design, .05 - n * .015)
    // Beside the clinic's own door on 7 / F.
    paste(-3.45, floorY(7) + 1.48, -.536, south, 0, -.025)
    paste(-3.1, floorY(7) + 1.44, -.536, south, 1, .04)
  })
}

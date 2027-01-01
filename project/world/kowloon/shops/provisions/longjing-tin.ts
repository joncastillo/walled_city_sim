import * as T from 'three'
import { random } from '../../../../../engine/objects'
import { canvasMap } from '../../../../materials/canvas-map'
import { shopPicture } from './picture'

// A square tea caddy of litho-printed tinplate: the label on all four faces, rolled seams top and
// bottom, a shoulder drawn in to a round neck and a slip lid rubbed bright where fingers pull it.
// The wear is inferred: paint chipped at the corners and foot, rust in the damp, scratches. Origin at its foot.

// One row of the shell: half width, corner radius and height. A radius equal to the half width is a circle.
type Row = [half: number, corner: number, y: number]

// Sweep the rows round a rounded square. u runs round the tin, v from the first row to the last.
const steps = 14
const quarter = 36
const segments = 4 * quarter

function shell(rows: Row[], cornersOnly = false) {
  const position: number[] = [], uv: number[] = [], index: number[] = []
  const across = segments + 1
  const [half, corner] = [.07, .008], arc = corner * Math.PI / 2, side = 2 * (half - corner)
  rows.forEach(([h, r, y], j) => {
    for (let i = 0; i < across; i++) {
      const at = i % segments, k = Math.floor(at / quarter), s = at % quarter
      // Subdivide the flats too, keeping the middle of each corner on the diagonal at the neck.
      const t = Math.min(1, s / steps), span = Math.max(0, s - steps) / (quarter - steps)
      const turn = k * Math.PI / 2
      const a = h === r ? (at - steps / 2) / segments * Math.PI * 2 : turn + t * Math.PI / 2
      const x = (h - r) * (Math.sign(Math.sin(turn + Math.PI / 4)) - 2 * span * Math.sin(turn))
      const z = (h - r) * (Math.sign(Math.cos(turn + Math.PI / 4)) - 2 * span * Math.cos(turn))
      position.push(x + Math.sin(a) * r, y, z + Math.cos(a) * r)
      const u = (k + (t * arc + span * side) / (arc + side)) / 4
      uv.push(i === segments ? 1 : u, j / (rows.length - 1))
      if (i && j && (!cornersOnly || (s > 0 && s <= steps))) {
        const d = j * across + i, c = d - 1, b = d - across, first = b - 1
        index.push(first, b, c, b, d, c)
      }
    }
  })
  const geometry = new T.BufferGeometry()
  geometry.setAttribute('position', new T.Float32BufferAttribute(position, 3))
  geometry.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  geometry.setIndex(index)
  geometry.computeVertexNormals()
  // The texture wraps here. Both ends share a tangent on the closed rings.
  if (!cornersOnly) {
    const normals = geometry.attributes.normal
    rows.forEach((_, row) => {
      const start = row * across, end = start + segments
      const n = new T.Vector3().fromBufferAttribute(normals, start)
      n.add(new T.Vector3().fromBufferAttribute(normals, end)).normalize()
      for (const i of [start, end]) normals.setXYZ(i, n.x, n.y, n.z)
    })
  }
  return geometry
}

// Paint a colour and, stroke for stroke, how rough (green) and how metallic (blue) it is.
function skin(w: number, h: number, draw: (mark: (color: string, rough: number, metal: number, path: (c: CanvasRenderingContext2D) => void) => void) => void) {
  const strokes: [string, string, (c: CanvasRenderingContext2D) => void][] = []
  draw((color, rough, metal, path) => strokes.push([color, `rgb(0,${Math.round(rough * 255)},${Math.round(metal * 255)})`, path]))
  const lay = (which: 0 | 1) => canvasMap(w, h, c => {
    for (const stroke of strokes) {
      c.fillStyle = c.strokeStyle = stroke[which]
      c.lineWidth = 1
      stroke[2](c)
    }
  })
  const map = lay(0), finish = lay(1)
  finish.colorSpace = T.NoColorSpace
  return new T.MeshStandardMaterial({ map, roughnessMap: finish, metalnessMap: finish, roughness: 1, metalness: 1,
    envMapIntensity: .8, emissive: '#ffffff', emissiveMap: map, emissiveIntensity: .07 })
}

const fill = (x: number, y: number, w: number, h: number) => (c: CanvasRenderingContext2D) => c.fillRect(x, y, w, h)

// A ragged spot: a chip, a rust freckle or a smear.
function blot(r: () => number, x: number, y: number, size: number) {
  const edge = Array.from({ length: 9 }, (_, i) => {
    const a = i / 9 * Math.PI * 2, far = size * (.45 + r() * .8)
    return [x + Math.cos(a) * far, y + Math.sin(a) * far]
  })
  return (c: CanvasRenderingContext2D) => {
    c.beginPath()
    for (const [u, v] of edge) c.lineTo(u, v)
    c.fill()
  }
}

const scratch = (x: number, y: number, dx: number, dy: number) => (c: CanvasRenderingContext2D) => {
  c.beginPath(); c.moveTo(x, y); c.lineTo(x + dx, y + dy); c.stroke()
}

// The painted body: 768 round by 256 up, with the foot at the bottom of the canvas.
function bodyPaint() {
  const r = random(8861)
  return skin(768, 256, mark => {
    mark('#254a31', .42, .25, fill(0, 0, 768, 256))
    for (let i = 0; i < 900; i++) mark(i % 2 ? 'rgba(12,30,18,.22)' : 'rgba(92,116,78,.14)', .5, .2, blot(r, r() * 768, r() * 256, 1 + r() * 7))
    // Grime creeping up from the foot.
    for (let i = 0; i < 260; i++) mark('rgba(52,38,18,.2)', .7, .1, blot(r, r() * 768, 256 - r() ** 2.5 * 70, 3 + r() * 9))
    for (let i = 0; i < 90; i++) mark('rgba(176,190,156,.3)', .25, .4, scratch(r() * 768, r() * 256, (r() - .5) * 42, (r() - .5) * 9))
    // Chips down the four corners, to bare tin with a little rust round some.
    const corner = .0126 / 2, pitch = .0126 + .124
    for (let k = 0; k < 4; k++) for (let i = 0; i < 46; i++) {
      const x = (corner + k * pitch) / (4 * pitch) * 768 + (r() - .5) * 17, y = i % 3 ? r() * 256 : 256 - r() ** 2 * 55, size = .7 + r() ** 3 * 5
      if (i % 4 === 0) mark('#6a3a18', .85, .15, blot(r, x, y, size * 1.6))
      mark('#a9a38e', .34, .8, blot(r, x, y, size))
    }
    for (let i = 0; i < 70; i++) {
      const x = r() * 768, y = 256 - r() ** 3 * 30, size = 1 + r() * 4
      mark('rgba(126,68,26,.75)', .85, .15, blot(r, x, y, size))
      mark('#4a2410', .9, .1, blot(r, x, y, size * .4))
    }
  })
}

// Gold lacquer on the seams, shoulder and lid. `rubbed` is the height up the part, 0 to 1, that hands have polished.
function goldPaint(seed: number, rubbed: number) {
  const r = random(seed)
  return skin(512, 128, mark => {
    mark('#ad9655', .34, .6, fill(0, 0, 512, 128))
    for (let i = 0; i < 520; i++) mark(i % 3 ? 'rgba(92,70,28,.24)' : 'rgba(214,196,132,.2)', i % 3 ? .55 : .28, .5, blot(r, r() * 512, r() * 128, 1 + r() * 8))
    // Lacquer worn through to the tinplate where it is handled.
    for (let i = 0; i < 240; i++) mark('rgba(192,188,170,.75)', .22, .85, blot(r, r() * 512, (1 - rubbed) * 128 + (r() - .5) * 16, .6 + r() * 3))
    for (let i = 0; i < 60; i++) mark('rgba(232,222,180,.4)', .2, .75, scratch(r() * 512, r() * 128, 4 + r() * 30, (r() - .5) * 3))
    for (let i = 0; i < 45; i++) mark('rgba(108,54,20,.7)', .85, .15, blot(r, r() * 512, r() * 128, .6 + r() ** 2 * 4))
  })
}

// The printed faces keep their picture, with a finger-smeared gloss and fine scuffs.
function labelFace() {
  const r = random(3307), made = shopPicture('longjing-tin', .1, { roughness: .38, metalness: .15 }).clone()
  const gloss = canvasMap(256, 384, c => {
    c.fillStyle = 'rgb(0,96,0)'; c.fillRect(0, 0, 256, 384)
    for (let i = 0; i < 240; i++) {
      c.fillStyle = i % 2 ? 'rgba(0,170,0,.2)' : 'rgba(0,55,0,.22)'
      blot(r, r() * 256, r() * 384, 3 + r() * 18)(c)
    }
    c.strokeStyle = 'rgba(0,180,0,.7)'
    for (let i = 0; i < 55; i++) scratch(r() * 256, r() * 384, (r() - .5) * 40, (r() - .5) * 14)(c)
  })
  gloss.colorSpace = T.NoColorSpace
  made.roughness = 1
  made.roughnessMap = gloss
  return made
}

// The printing is on the sheet itself. Leave its edges straight where they meet the rolled corners.
function panel(side: number) {
  const sheet = new T.PlaneGeometry(.124, .186, 12, 18)
  const { position, uv } = sheet.attributes
  const r = random(3307 + side)
  const x = .22 + .56 * r(), y = .18 + .64 * r()
  for (let i = 0; i < position.count; i++) {
    const u = uv.getX(i), v = uv.getY(i)
    const crease = Math.exp(-(((u - x) / .17) ** 2 + ((v - y) / .09) ** 2))
    const taper = Math.sin(Math.PI * u) * Math.sin(Math.PI * v)
    position.setZ(i, taper * (.00048 - .0016 * crease))
  }
  sheet.computeVertexNormals()
  return sheet
}

// Project from above so wear stays the same size all the way to the centre.
function stamping(mesh: T.BufferGeometry, width: number) {
  const { position, uv } = mesh.attributes
  for (let i = 0; i < position.count; i++) uv.setXY(i, .5 + position.getX(i) / width, .5 + position.getZ(i) / width)
  return mesh
}

function pressedGold(lid: boolean) {
  const r = random(lid ? 1931 : 517)
  return skin(512, 512, mark => {
    mark('#a68c50', .39, .58, fill(0, 0, 512, 512))
    for (let i = 0; i < 2400; i++) {
      const color = i % 2 ? 'rgba(92,64,24,.09)' : 'rgba(218,200,142,.12)'
      mark(color, .36 + r() * .13, .55, blot(r, r() * 512, r() * 512, .5 + r() * 5))
    }
    // Short arcs left by turning the cap, with tarnish sheltered below its edge.
    for (let i = 0; i < 480; i++) {
      const radius = lid ? 15 + r() * 222 : 158 + r() * 51
      const start = r() * Math.PI * 2, end = start + .02 + r() ** 3 * .55
      mark(i % 3 ? 'rgba(76,49,23,.15)' : 'rgba(240,224,179,.3)', .32, .7, c => {
        c.beginPath()
        c.arc(256, 256, radius, start, end)
        c.stroke()
      })
    }
    if (!lid) mark('rgba(54,36,16,.52)', .65, .36, c => {
      const shade = c.createRadialGradient(256, 256, 155, 256, 256, 194)
      shade.addColorStop(0, String(c.fillStyle))
      shade.addColorStop(1, 'transparent')
      c.fillStyle = shade
      c.fillRect(0, 0, 512, 512)
    })
  })
}

// Lid profiles in millimetres. Use the same pitch as the neck at the return.
function turned(rows: number[][]) {
  return new T.LatheGeometry(rows.map(([x, y]) => new T.Vector2(x / 1000, y / 1000)), segments)
}

// Shallow pressed grips fade into the smooth rolled edges.
function grip() {
  const rows = [
    [50.5, 1.2], [52.2, 0], [53.6, 1.2], [53.7, 3.2], [52.2, 4.6], [52, 7],
    [52, 9], [52, 21], [52, 23], [51.9, 24.5], [51.2, 27.2], [49.2, 29], [46, 29.3]
  ]
  const mesh = turned(rows)
  const p = mesh.attributes.position
  for (let i = 0; i < p.count; i++) {
    const row = i % rows.length, column = Math.floor(i / rows.length)
    if (row !== 6 && row !== 7) continue
    const scale = 1 - .006 * (1 - Math.cos(column * Math.PI / 2))
    p.setXYZ(i, p.getX(i) * scale, p.getY(i), p.getZ(i) * scale)
  }
  mesh.computeVertexNormals()
  return mesh
}

export function longjingTin() {
  const g = new T.Group()
  const add = (geometry: T.BufferGeometry, material: T.Material) => {
    const mesh = new T.Mesh(geometry, material)
    g.add(mesh)
    return mesh
  }
  const paint = bodyPaint(), gold = goldPaint(517, .7), lidGold = goldPaint(1931, .47)
  const bare = new T.MeshStandardMaterial({ color: '#b9b4a2', roughness: .38, metalness: .8, envMapIntensity: .8 })
  add(shell([[.07, .008, .009], [.07, .008, .195]], true), paint)
  // Fold the foot back under the tin, just clear of the counter.
  add(shell([
    [.066, .008, .002], [.068, .008, .0005], [.0698, .0086, .0003], [.0711, .0091, .0012],
    [.0719, .0096, .0045], [.0716, .0094, .0072], [.0705, .0086, .0083], [.07, .008, .009]
  ]), gold)
  // Rolled seam at the top, the groove inside it, and the shoulder closing from square to round.
  add(shell([
    [.07, .008, .195], [.0706, .0086, .1956], [.0718, .0095, .1975], [.0718, .0095, .2005],
    [.0708, .0088, .2026], [.069, .008, .203], [.0677, .008, .2015]
  ]), gold)
  const shoulder = shell([
    [.0677, .008, .2015], [.0666, .0082, .2016], [.0655, .0085, .2022],
    [.063, .01, .2045], [.058, .017, .2078], [.051, .03, .2099], [.046, .046, .2105]
  ])
  add(stamping(shoulder, .15), pressedGold(false))
  // Return the lip underneath the slip lid to meet the neck without an open gap.
  add(shell([
    [.046, .046, .2105], [.0457, .0457, .2112], [.0457, .0457, .2142], [.0505, .0505, .2142]
  ]), bare)
  add(grip(), lidGold).position.y = .213
  const crown = turned([
    [46, 29.3], [44.8, 28.4], [43.6, 28.5], [42.4, 30.6], [41, 31.6],
    [39, 31.9], [38, 31.4], [37, 31.6], [36, 32.7], [34, 33.35], [0, 33.35]
  ])
  add(stamping(crown, .1), pressedGold(true)).position.y = .213
  const label = labelFace()
  for (let side = 0; side < 4; side++) {
    const a = side * Math.PI / 2, face = add(panel(side), label)
    face.position.set(Math.sin(a) * .07, .102, Math.cos(a) * .07)
    face.rotation.y = a
  }
  return g
}

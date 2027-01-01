import { T, canvasMap, random } from './kit'
import { artImage } from './art'

// The painted name and address on the P28 pier. The lettering is the flat guide of the photograph's
// (art/sign-wall.webp); the brush edges, relief, flakes and pasted scraps are inferred.
// Panel coordinates, metres: x -.47 to .84, y .35 to 2.06, with the foot rising to the right.
// FOOT and HIGH only frame the picture; the outline below sets the painted edge.
const LEFT = -.47, FOOT = .34, WIDE = 1.31, HIGH = 1.72, W = 1280, H = 1680
// The wear is laid out on a 1024 x 1344 sheet, whatever size the sheet is painted.
const SW = 1024, SH = 1344
// The outline's four sides: along x for the foot and head, along y for the two edges.
const foot: [number, number][] = [[-.47, .352], [-.1, .348], [.28, .35], [.61, .374], [.72, .43], [.84, .6]]
const head: [number, number][] = [[-.47, 2.05], [-.2, 2.062], [.3, 2.052], [.842, 2.058]]
const nearSide: [number, number][] = [[.352, -.47], [1.2, -.462], [2.05, -.468]]
const farSide: [number, number][] = [[.6, .84], [1.3, .835], [2.058, .842]]
// Where the paint has curled off its render: x, y, radius and how far the loose edge stands out.
const flakes = [[-.43, .53, .03, .006], [-.33, .41, .024, .004], [-.435, 1.02, .022, .005], [.05, .405, .026, .0045],
  [.69, .64, .03, .006], [.79, 1.9, .02, .0035], [-.425, 1.94, .027, .005], [.36, .43, .018, .0035]] as const

const sheetX = (x: number) => (x - LEFT) / WIDE * SW, sheetY = (y: number) => (FOOT + HIGH - y) / HIGH * SH

function along(line: [number, number][], at: number) {
  let i = 1
  while (i < line.length - 1 && line[i][0] < at) i++
  const [a, b] = line[i - 1], [c, d] = line[i]
  return b + (d - b) * Math.min(1, Math.max(0, (at - a) / (c - a)))
}

// Hand-laid render is never true: the face wanders a few millimetres.
const surface = (x: number, y: number) => -.0008 + .0014 * Math.sin(x * 9.1 + y * 3.7) * Math.sin(y * 7.3 - x * 2.1) + .0006 * Math.sin(x * 31) * Math.sin(y * 27)

// Smooth noise from a seeded lattice, 0 to 1.
function noise(seed: number, cell: number) {
  const r = random(seed), size = 128, lattice = Float32Array.from({ length: size * size }, r)
  const get = (i: number, j: number) => lattice[(j % size) * size + i % size]
  return (x: number, y: number) => {
    const u = x / cell, v = y / cell, i = Math.floor(u), j = Math.floor(v), a = u - i, b = v - j
    return (get(i, j) * (1 - a) + get(i + 1, j) * a) * (1 - b) + (get(i, j + 1) * (1 - a) + get(i + 1, j + 1) * a) * b
  }
}

function sheet() {
  const canvas = document.createElement('canvas')
  canvas.width = W
  canvas.height = H
  return { canvas, c: canvas.getContext('2d', { willReadFrequently: true })! }
}

// The lettering alone. The guide is soft when stretched over the wall, so the edge of each red stroke is drawn tight
// again, broken as a loaded brush leaves it on coarse render. `feel` holds relief in red and roughness in green.
function lettering() {
  const art = artImage('sign-wall') as HTMLImageElement
  const base = sheet(), feel = sheet(), c = base.c
  const px = (x: number) => (x - LEFT) / WIDE * W
  // The guide is drawn 768 x 1536 and fills the panel from x -.38. The photograph stands the two left columns
  // further left than the guide has them, clear of the pipe, so those are set across by the column.
  const x0 = px(-.38), k = (W - x0) / 768
  const set = (sx: number, wide: number, to: number, drawn = wide) =>
    c.drawImage(art, sx / 768 * art.width, 0, wide / 768 * art.width, art.height, x0 + to * k, 0, drawn * k, H)
  // Blank ground first, from the guide's empty top right corner.
  c.drawImage(art, art.width * .56, 0, art.width * .4, art.height * .27, 0, 0, W, H)
  // Keep both crops whole. Leave a six-unit gutter between them and room for the
  // widest pipe collar on the tilted panel, including the shop's half-width scale.
  set(0, 290, -44, 256)
  set(292, 98, 218, 77)
  set(391, 377, 402, 366)

  const picture = c.getImageData(0, 0, W, H), relief = feel.c.createImageData(W, H)
  const ragged = noise(2831, 5), thin = noise(2832, 17), bristle = noise(2833, 3), grain = noise(2834, 2.5), lumps = noise(2835, 22)
  const p = picture.data, h = relief.data
  // Keep the original pigment mask separate as the colour pixels change below.
  // Tighten only stroke edges, leaving the guide's variation within each stroke.
  const pigment = new Uint8ClampedArray(W * H)
  for (let j = 0; j < pigment.length; j++) {
    const i = j * 4
    pigment[j] = (p[i] - (p[i + 1] + p[i + 2]) / 2 - 45) * 255 / 80
  }
  for (let y = 0, j = 0; y < H; y++) for (let x = 0; x < W; x++, j++) {
    const i = j * 4, red = pigment[j] / 255
    let edge = red
    if (red > 0 && red < 1 && x >= 2 && x < W - 2 && y >= 2 && y < H - 2) {
      const around = pigment[j - 2] + pigment[j + 2] + pigment[j - 2 * W] + pigment[j + 2 * W]
      edge += .65 * (red - around / (4 * 255))
    }
    const g = grain(x, y)
    let paint = Math.min(1, Math.max(0, (edge + (ragged(x, y) - .5) * .5 * (red > .04 ? 1 : 0) - .32) / .36))
    paint *= paint * (3 - 2 * paint)
    // Dry bristles drag the colour thin, and the high grains of the render wear through it.
    paint *= 1 - Math.max(0, thin(x, y) - .55) * 1.3 * bristle(x * 4, y / 5)
    if (g > .78) paint *= 1 - (g - .78) * 3
    const d = paint - red
    p[i] += d * -55
    p[i + 1] += d * -165
    p[i + 2] += d * -132
    h[i] = 112 + paint * 22 + g * 34 + lumps(x, y) * 30
    h[i + 1] = 238 - paint * 92 + (g - .5) * 30
    h[i + 3] = 255
  }
  c.putImageData(picture, 0, 0)
  feel.c.putImageData(relief, 0, 0)
  return { base: base.canvas, feel: feel.canvas }
}

// The wear over the lettering. `h` takes the matching relief where paint has cracked or come off.
function paint(base: HTMLCanvasElement, lit: boolean, h?: CanvasRenderingContext2D) {
  const map = canvasMap(W, H, c => {
    const r = random(2828), W = SW, H = SH, px = sheetX, py = sheetY
    c.scale(base.width / SW, base.height / SH)
    c.drawImage(base, 0, 0, W, H)

    const blob = (x: number, y: number, rx: number, ry: number, colour: string, seed: number, dy = 0, on = c) => {
      const s = random(seed)
      on.fillStyle = colour
      on.beginPath()
      for (let k = 0; k < 13; k++) {
        const a = k / 13 * 6.283, d = .55 + s() * .7
        on.lineTo(x + Math.cos(a) * rx * d, y + dy + Math.sin(a) * ry * d)
      }
      on.fill()
    }
    // Render grain under the paint, then orange damp up the foot and down the left edge.
    for (let i = 0; i < 16000; i++) {
      c.fillStyle = i % 2 ? '#fff6dc26' : '#4a341c2c'
      c.fillRect(r() * W, r() * H, 1 + r() * 3, 1 + r() * 3)
    }
    for (let i = 0; i < 520; i++) {
      const x = i % 2 ? r() ** 2.4 * W : r() * W, y = i % 2 ? r() * H : H - r() ** 2.6 * H * .5
      blob(x, y, 4 + r() * 22, 4 + r() * 34, i % 3 ? '#8a461016' : '#3a220e18', i + 11)
    }
    // Rain runs from the pipes above, and rust weeping under the hooks and clips.
    const run = (x: number, y: number, w: number, long: number, colour: string) => {
      const fade = c.createLinearGradient(0, y, 0, y + long)
      fade.addColorStop(0, colour)
      fade.addColorStop(1, colour.slice(0, 7) + '00')
      c.fillStyle = fade
      c.fillRect(x, y, w, long)
    }
    for (let i = 0; i < 46; i++) run(r() * W, 0, 2 + r() * 12, 100 + r() ** 2 * 800, i % 3 ? '#4a321c4c' : '#2a20183c')
    for (const x of [-.11, -.02]) run(px(x), py(1.4), 5 + r() * 8, 140 + r() * 220, '#7a360ca0')
    // Lower pipe bracket at (.16, .62), mapped back through the panel tilt and scale.
    const clipX = px(.158), clipY = py(.621)
    blob(clipX, clipY, 21, 12, '#42281760', 2870)
    blob(clipX, clipY, 14, 8, '#22180ec0', 2871)
    run(clipX - 9, clipY + 3, 3 + r() * 2, 95 + r() * 75, '#81360899')
    run(clipX + 5, clipY + 2, 2, 76, '#62310c88')
    run(px(.52), py(1.46), 5 + r() * 8, 140 + r() * 220, '#7a360ca0')
    // Inferred seepage. Nearby stains follow the same hollows in the render.
    const hollow = noise(2846, 36), pores = noise(2847, 7)
    for (let i = 0; i < 46; i++) {
      const x = r() ** 1.5 * W, y = r() * H, size = 26 + r() ** 2 * 120
      const rx = size * (.65 + r() * .5), ry = size * (1 + r() * .6)
      const rim = new Path2D()
      for (let k = 0; k < size * 2; k++) {
        const a = k * Math.PI / size, dx = rx * Math.cos(a), dy = ry * Math.sin(a)
        // Offset the samples so even the longest run stays inside the positive lattice.
        const u = x + dx + 256, v = y + dy + 256
        const reach = .36 + .64 * hollow(u, v) + .25 * pores(u, v)
        rim.lineTo(dx * reach, dy * reach)
      }
      rim.closePath()
      // Successive washes leave a broken tide line and a softer centre.
      c.save()
      c.translate(x, y)
      for (let layer = 0; layer < 12; layer++) {
        c.fillStyle = layer < 3 ? '#54280c0c' : i % 4 ? '#c45c1408' : '#ecce9608'
        c.fill(rim)
        c.scale(.91, .93)
      }
      c.restore()
    }
    // Cracks with a lit edge.
    for (let i = 0; i < 7; i++) {
      let x = r() * W, y = i < 3 ? 0 : r() * H
      const path: [number, number][] = [[x, y]]
      for (let k = 0; k < 22; k++) path.push([x += (r() - .5) * 26, y += 6 + r() * 20])
      const trace = (on: CanvasRenderingContext2D, dx: number, colour: string, gauge: number) => {
        on.strokeStyle = colour
        on.lineWidth = gauge
        on.beginPath()
        for (const [a, b] of path) on.lineTo(a + dx, b)
        on.stroke()
      }
      trace(c, 2, '#fff4d870', 1.4)
      trace(c, 0, '#2e2216b0', 1.6)
      if (h) trace(h, 0, 'rgb(40,250,0)', 2.6)
    }
    // Paint flaked to grey render, thickest along the edges and foot.
    for (let i = 0; i < 150; i++) {
      const side = i % 4, x = side === 0 ? r() * 60 : side === 1 ? W - r() * 60 : r() * W
      const y = side === 2 ? H - r() ** 2 * 80 : side === 3 && i % 8 === 3 ? r() * H : r() * H * (side === 3 ? .12 : 1)
      const size = 3 + r() ** 3 * 24
      blob(x, y, size, size * 1.3, '#f4e6c4', 900 + i, 3)
      blob(x, y, size, size * 1.3, i % 5 ? '#766a56' : '#4a3a2a', 900 + i)
      if (h) blob(x, y, size, size * 1.3, 'rgb(62,248,0)', 900 + i, 0, h)
    }
    // The bare render showing under the loose edge of each curled flake.
    for (const [i, [x, y, size]] of flakes.entries()) {
      const rx = size / WIDE * SW, ry = size / HIGH * SH
      blob(px(x), py(y - size), rx, ry * .5, '#2e2418', 1700 + i)
      blob(px(x), py(y - size), rx * .8, ry * .36, '#7a6e5a', 1700 + i, 2)
      if (h) blob(px(x), py(y - size), rx, ry * .5, 'rgb(52,250,0)', 1700 + i, 0, h)
    }
    // Drips, soot and hand dirt.
    for (let i = 0; i < 260; i++) blob(r() * W, r() * H, 1 + r() ** 3 * 8, 1 + r() ** 3 * 10, '#2a1c1060', 3000 + i)
    // An older label, bleached past reading, beside the address, and the seam where the second leaf meets the first.
    c.save()
    c.translate(px(.46), py(1.34))
    c.rotate(-.05)
    c.fillStyle = '#b9a888b0'
    c.fillRect(-34, -22, 68, 44)
    c.fillStyle = '#6a3a2448'
    for (let i = 0; i < 26; i++) c.fillRect(-28 + r() * 50, -16 + Math.floor(r() * 3) * 13, 3 + r() * 10, 3)
    c.restore()
    c.fillStyle = '#2a1c1078'
    c.fillRect(px(.155), 0, 4, H)
    c.fillStyle = '#fff2d448'
    c.fillRect(px(.155) + 4, 0, 2, H)
    if (h) {
      h.fillStyle = 'rgb(70,245,0)'
      h.fillRect(px(.155), 0, 4, H)
    }

    // The pier turns into shadow to the right and at the foot.
    const fall = c.createLinearGradient(W * .1, 0, W, H * .2)
    fall.addColorStop(0, '#0e0a0600')
    fall.addColorStop(.6, '#0e0a0630')
    fall.addColorStop(1, '#0e0a0690')
    c.fillStyle = fall
    c.fillRect(0, 0, W, H)
    const low = c.createLinearGradient(0, H * .93, 0, H)
    low.addColorStop(0, '#14100a00')
    low.addColorStop(1, '#14100a80')
    c.fillStyle = low
    c.fillRect(0, H * .93, W, H * .07)
    if (!lit) return
    // Orange light from the lane lamp on the left.
    c.globalCompositeOperation = 'multiply'
    const lamp = c.createRadialGradient(0, H * .5, 40, 0, H * .5, W * 1.05)
    lamp.addColorStop(0, '#ff8c2e')
    lamp.addColorStop(.55, '#bc6a30')
    lamp.addColorStop(1, '#58402c')
    c.fillStyle = lamp
    c.fillRect(0, 0, W, H)
  })
  map.anisotropy = 8
  return map
}

function mesh(positions: number[], uvs: number[], index: number[], material: T.Material) {
  const geometry = new T.BufferGeometry()
  geometry.setAttribute('position', new T.Float32BufferAttribute(positions, 3))
  geometry.setAttribute('uv', new T.Float32BufferAttribute(uvs, 2))
  geometry.setIndex(index)
  geometry.computeVertexNormals()
  return new T.Mesh(geometry, material)
}

// The painted face itself: a fine grid that follows the uneven render, its edge broken where the paint has given up.
function face(material: T.Material) {
  const across = 40, up = 56, r = random(2840)
  const positions: number[] = [], uvs: number[] = [], index: number[] = []
  for (let j = 0; j <= up; j++) for (let i = 0; i <= across; i++) {
    const u = i / across, v = j / up, guess = LEFT + u * WIDE
    let y = along(foot, guess) + v * (along(head, guess) - along(foot, guess))
    let x = along(nearSide, y) + u * (along(farSide, y) - along(nearSide, y))
    // Bites are only ever taken inwards, so the paint stays on its pier and above the plinth.
    if (i === 0) x += r() * .009
    if (i === across) x -= r() * .009
    if (j === 0) y += r() * .007
    if (j === up) y -= r() * .009
    positions.push(x, y, surface(x, y))
    uvs.push((x - LEFT) / WIDE, (y - FOOT) / HIGH)
    if (i < across && j < up) {
      const a = j * (across + 1) + i, b = a + across + 1
      index.push(a, a + 1, b + 1, a, b + 1, b)
    }
  }
  return mesh(positions, uvs, index, material)
}

// A ragged scrap of rings round a centre, lying on the render `clear` of it. `lift` raises a part of it further.
function scrap(x: number, y: number, rx: number, ry: number, clear: number, seed: number, lift: (dx: number, dy: number) => number,
  map: (x: number, y: number, dx: number, dy: number) => [number, number], material: T.Material) {
  const r = random(seed), rim = Array.from({ length: 17 }, () => .7 + r() * .5), rings = 4
  const positions: number[] = [], uvs: number[] = [], index: number[] = []
  const corner = (dx: number, dy: number) => {
    const vx = x + dx * rx, vy = y + dy * ry
    positions.push(vx, vy, surface(vx, vy) + clear + lift(dx, dy))
    uvs.push(...map(vx, vy, dx, dy))
  }
  corner(0, 0)
  for (let ring = 1; ring <= rings; ring++) for (const [i, reach] of rim.entries()) {
    const a = i / rim.length * Math.PI * 2, d = ring / rings * reach
    corner(Math.cos(a) * d, Math.sin(a) * d)
  }
  for (let i = 0; i < rim.length; i++) {
    const next = (i + 1) % rim.length
    index.push(0, 1 + i, 1 + next)
    for (let ring = 1; ring < rings; ring++) {
      const a = 1 + (ring - 1) * rim.length, b = a + rim.length
      index.push(a + i, b + i, b + next, a + i, b + next, a + next)
    }
  }
  return mesh(positions, uvs, index, material)
}

// Old grey paper pasted over the paint: fibres, paste stains, creases and a little left of what was printed.
function paper(tone: string, seed: number) {
  const map = canvasMap(256, 256, c => {
    const r = random(seed)
    c.fillStyle = tone
    c.fillRect(0, 0, 256, 256)
    for (let i = 0; i < 2600; i++) {
      c.fillStyle = i % 2 ? '#e8e0cc24' : '#0c0a0830'
      c.fillRect(r() * 256, r() * 256, 1 + r() * 4, 1)
    }
    for (let i = 0; i < 26; i++) {
      c.fillStyle = i % 3 ? '#5a3c1c2c' : '#c8bc9c20'
      c.beginPath()
      c.ellipse(r() * 256, r() * 256, 6 + r() * 36, 4 + r() * 22, r() * 3, 0, 6.3)
      c.fill()
    }
    for (let i = 0; i < 9; i++) {
      c.strokeStyle = i % 2 ? '#f0e8d448' : '#08060450'
      c.lineWidth = 1 + r() * 2
      c.beginPath()
      c.moveTo(r() * 256, r() * 256)
      c.lineTo(r() * 256, r() * 256)
      c.stroke()
    }
    c.fillStyle = '#14100c60'
    for (let i = 0; i < 40; i++) c.fillRect(60 + r() * 130, 60 + Math.floor(r() * 5) * 28, 4 + r() * 16, 4)
  })
  return new T.MeshStandardMaterial({ map, bumpMap: map, bumpScale: .8, roughness: .9 })
}

export function paintedPanel() {
  const { base, feel } = lettering()
  let day!: T.Texture
  const relief = canvasMap(W / 2, H / 2, h => {
    h.drawImage(feel, 0, 0, W / 2, H / 2)
    h.scale(W / 2 / SW, H / 2 / SH)
    day = paint(base, false, h)
  })
  // Heights and roughness are numbers, not colours.
  relief.colorSpace = T.NoColorSpace
  const material = new T.MeshStandardMaterial({ map: day, bumpMap: relief, bumpScale: 1.3, roughnessMap: relief, roughness: 1,
    color: '#cfc2b4', emissive: '#ffffff', emissiveMap: paint(base, true), emissiveIntensity: .16 })
  base.width = base.height = feel.width = feel.height = 0

  const g = new T.Group()
  g.add(face(material))
  // Curled flakes still hanging by their top edges, carrying the paint that was on them.
  for (const [i, [x, y, size, out]] of flakes.entries())
    g.add(scrap(x, y, size, size, .0012, 2900 + i, (_, dy) => out * Math.max(0, (.8 - dy) / 1.8) ** 2,
      (vx, vy) => [(vx - LEFT) / WIDE, (vy - FOOT) / HIGH], material))
  // Grey paper patches pasted over the paint, one across the small column and one between 士 and 多.
  for (const [x, y, rx, ry, seed, clear, tone] of [[.178, 1.74, .03, .08, 1, .0012, '#4c5052'], [.205, 1.8, .048, .07, 2, .0028, '#565a5a'], [-.19, .545, .068, .06, 3, .0012, '#34332f']] as const) {
    // A lower corner has come unstuck, except on the first, which the second is pasted over.
    g.add(scrap(x, y, rx, ry, clear, seed + 4400, (dx, dy) => seed === 1 ? 0 : .008 * Math.max(0, (dx - dy) / 1.6 - .3) ** 2,
      (_, __, dx, dy) => [.5 + dx * .4, .5 + dy * .4], paper(tone, 90 + seed)))
  }
  return g
}

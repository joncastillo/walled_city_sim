import { T, random, place, canvasMap } from './kit'

// What is left of bills pasted on a stair wall and scraped off: the paper only, with no readable words,
// as none are recorded for this wall.

type Ctx = CanvasRenderingContext2D
// A sheet in canvas pixels: centre, size and tilt.
export type Bill = [x: number, y: number, wide: number, high: number, turn: number]

// A torn edge: it wanders in long slow bites with a fine fray on them, never a star.
function tear(c: Ctx, r: () => number, x: number, y: number, rx: number, ry: number, ragged = .35) {
  const waves = [2, 3, 5].map(n => [n, r() * 6.3, r()])
  c.beginPath()
  for (let k = 0; k < 90; k++) {
    const a = k / 90 * Math.PI * 2
    const d = 1 - ragged * (waves.reduce((sum, [n, turn, deep]) => sum + Math.sin(a * n + turn) * deep, 0) / 4 + .3)
    c.lineTo(x + Math.cos(a) * rx * d + (r() - .5) * 3, y + Math.sin(a) * ry * d + (r() - .5) * 3)
  }
  c.closePath()
  c.fill()
}

// One printed sheet, then scraped: bites from the edges and long strokes of the blade, which runs mostly down.
function sheet(seed: number, wide: number, high: number) {
  const r = random(seed), paper = document.createElement('canvas')
  paper.width = wide
  paper.height = high
  const c = paper.getContext('2d')!
  c.fillStyle = ['#8f8c7c', '#827a66', '#7a6258', '#8a866f', '#6f756e'][seed % 5]
  c.fillRect(2, 2, wide - 4, high - 4)
  // Print: a ruled border, a heading and columns of brush-sized marks.
  const ink = seed % 5 === 2 ? '#2a140e' : r() < .4 ? '#4e241c' : '#1f211d'
  c.strokeStyle = c.fillStyle = ink
  c.globalAlpha = .6
  c.lineWidth = 2
  c.strokeRect(9, 9, wide - 18, high - 18)
  const mark = (x: number, y: number, size: number) => {
    c.lineWidth = Math.max(1, size * .11)
    for (let k = 0; k < 9; k++) {
      const flat = r() < .55, ax = x + r() * size * .5, ay = y + r() * size * .8
      c.beginPath()
      c.moveTo(ax, ay)
      c.lineTo(ax + (flat ? size * (.3 + r() * .5) : (r() - .5) * size * .3), ay + (flat ? (r() - .6) * 3 : size * (.2 + r() * .3)))
      c.stroke()
    }
  }
  const head = Math.min(wide / 4, 40)
  for (let x = 16; x < wide - head; x += head * 1.1) mark(x, 18, head)
  for (let x = wide - 30; x > 14; x -= 18) for (let y = head + 30; y < high - 24; y += 14) if (r() < .86) mark(x, y, 12)
  c.globalAlpha = 1
  // Paste stains and fading.
  for (let i = 0; i < 24; i++) {
    c.fillStyle = i % 3 ? '#5a3a1420' : '#d8d4c024'
    tear(c, r, r() * wide, r() * high, 6 + r() * wide * .3, 6 + r() * high * .25)
  }
  for (let i = 0; i < 700; i++) {
    c.fillStyle = i % 2 ? '#e8e0c840' : '#2a201440'
    c.fillRect(r() * wide, r() * high, 1 + r() * 2, 1 + r() * 2)
  }
  c.globalCompositeOperation = 'destination-out'
  c.fillStyle = c.strokeStyle = '#000'
  for (let i = 0; i < 11; i++) {
    const side = i % 4
    tear(c, r, side === 0 ? 0 : side === 1 ? wide : r() * wide, side === 2 ? 0 : side === 3 ? high : r() * high,
      wide * (.08 + r() * .24), high * (.06 + r() * .2), .5)
  }
  for (let i = 0; i < 3; i++) tear(c, r, r() * wide, r() * high, wide * (.05 + r() * .18), high * (.1 + r() * .2), .6)
  for (let i = 0; i < 38; i++) {
    const x = r() * wide, y = r() * high, long = 8 + r() ** 2 * high * .35
    c.lineWidth = .8 + r() ** 2 * 5
    c.beginPath()
    c.moveTo(x, y)
    c.lineTo(x + (r() - .5) * long * .3, y + long)
    c.stroke()
  }
  return paper
}

// The same shape in one flat colour, for the shadow under the paper and the pale fibres at its torn edge.
function silhouette(of: HTMLCanvasElement, colour: string) {
  const out = document.createElement('canvas')
  out.width = of.width
  out.height = of.height
  const c = out.getContext('2d')!
  c.drawImage(of, 0, 0)
  c.globalCompositeOperation = 'source-in'
  c.fillStyle = colour
  c.fillRect(0, 0, out.width, out.height)
  return out
}

export function pasteBills(c: Ctx, bills: Bill[]) {
  for (const [i, [x, y, wide, high, turn]] of bills.entries()) {
    const paper = sheet(2900 + i, wide, high), under = silhouette(paper, '#10181a'), fibre = silhouette(paper, '#a9ac9e')
    c.save()
    c.translate(x, y)
    c.rotate(turn)
    // The old paste leaves the shape of the sheet on the wash, torn or not.
    c.fillStyle = '#b8a87c20'
    c.fillRect(-wide / 2, -high / 2, wide, high)
    c.globalAlpha = .6
    c.drawImage(under, -wide / 2 + 2, -high / 2 + 4)
    c.globalAlpha = .9
    c.drawImage(fibre, -wide / 2 - 1.5, -high / 2 - 1)
    c.globalAlpha = .93
    c.drawImage(paper, -wide / 2, -high / 2)
    c.restore()
    for (const used of [paper, under, fibre]) used.width = used.height = 0
  }
}

// The back and face of a lifted scrap: pale, blotched with the paste that held it.
function fibres(seed: number) {
  return canvasMap(64, 96, c => {
    const r = random(seed + 17)
    c.fillStyle = '#e8e6dc'
    c.fillRect(0, 0, 64, 96)
    c.fillStyle = '#5a3a1428'
    for (let i = 0; i < 9; i++) tear(c, r, r() * 64, r() * 96, 5 + r() * 18, 5 + r() * 22)
    for (let i = 0; i < 500; i++) {
      c.fillStyle = i % 2 ? '#ffffff60' : '#20181050'
      c.fillRect(r() * 64, r() * 96, 1, 1 + r() * 2)
    }
  })
}

// A loose corner lifting off the wall: a real curled piece that catches the lamp. It faces +Z, hinged at its top,
// and every point stands at least `clear` in front of the origin plane.
export function looseCorner(g: T.Object3D, x: number, y: number, seed: number, clear = .002) {
  const r = random(seed), wide = .045 + r() * .035, high = .07 + r() * .04
  const flap = new T.PlaneGeometry(wide, high, 6, 8), at = flap.attributes.position
  for (let i = 0; i < at.count; i++) {
    const px = at.getX(i), py = at.getY(i), down = .5 - py / high
    // Ragged sides, and a free end torn to a slant.
    const nx = px * (1 - .45 * down) + Math.sin(py * 190 + seed + px * 40) * .004
    const ny = py + (down > .9 ? (px / wide) * .03 + Math.sin(px * 260 + seed) * .005 : 0)
    at.setXYZ(i, nx, ny, clear + down ** 2 * (.012 + px / wide * .008))
  }
  flap.computeVertexNormals()
  const paper = new T.MeshStandardMaterial({ color: ['#8f8c7c', '#827a66', '#8a866f'][seed % 3], map: fibres(seed), roughness: .85, side: T.DoubleSide })
  return place(g, new T.Mesh(flap, paper), x, y, 0, 0)
}

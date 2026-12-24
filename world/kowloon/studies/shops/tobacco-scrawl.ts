import { T, box, rod, wire, canvasMap, random, plaster, place } from './kit'
import { artImage } from './art'

// The limewashed masonry plinth under the Kent cabinet, with the keeper's numbers written on its face.
// The handwriting is lifted from the P15 redraw; the tallies, stains and marker pen are inferred.
const W = 768, H = 1264

// Only the dark strokes of the picture: a pixel is ink where it is well below its blurred surroundings.
function ink(width: number, height: number) {
  const sheet = () => {
    const c = document.createElement('canvas')
    c.width = width
    c.height = height
    return c.getContext('2d', { willReadFrequently: true })!
  }
  const sharp = sheet(), soft = sheet()
  sharp.drawImage(artImage('scrawl'), 0, 0, width, height)
  soft.filter = `blur(${width / 45}px)`
  soft.drawImage(sharp.canvas, 0, 0)
  const out = sharp.getImageData(0, 0, width, height), around = soft.getImageData(0, 0, width, height).data, px = out.data
  for (let y = 0; y < height; y++) for (let x = 0; x < width; x++) {
    const i = (y * width + x) * 4
    const drop = 1 - (px[i] + px[i + 1] + px[i + 2] + 3) / (around[i] + around[i + 1] + around[i + 2] + 3)
    // The dark arc at the lower right of the picture is not writing.
    const corner = x > width * .6 && y > height * Math.max(.5, 1.18 - x / width * .82)
    // Strokes cut off by the picture's edges fade out instead of ending square.
    const edge = Math.min(1, Math.min(x, width - x, y * 2, (height - y) * 2) / (width / 40))
    px[i] = 24; px[i + 1] = 18; px[i + 2] = 17
    px[i + 3] = corner ? 0 : Math.max(0, Math.min(1, (drop - .13) * 5.5)) * edge * 232
  }
  sharp.putImageData(out, 0, 0)
  return sharp.canvas
}

function face() {
  return canvasMap(W, H, c => {
    const r = random(1915)
    c.fillStyle = '#b4a58a'
    c.fillRect(0, 0, W, H)
    const blot = (x: number, y: number, rx: number, ry: number, colour: string) => {
      const fade = c.createRadialGradient(0, 0, 0, 0, 0, 1)
      fade.addColorStop(0, colour)
      fade.addColorStop(1, colour.slice(0, 7) + '00')
      c.save()
      c.translate(x, y)
      c.scale(rx, ry)
      c.fillStyle = fade
      c.fillRect(-1, -1, 2, 2)
      c.restore()
    }
    for (let i = 0; i < 170; i++) blot(r() * W, r() * H, 20 + r() * 90, 20 + r() * 120, i % 3 ? '#6a543622' : '#e2d6ba2c')
    for (let i = 0; i < 9000; i++) {
      c.fillStyle = i % 3 ? '#3a2c1a30' : '#efe6cc40'
      c.fillRect(r() * W, r() * H, 1 + r() * 2.5, 1 + r() * 2.5)
    }
    // Hands wipe the wall round the numbers.
    blot(150, 250, 200, 90, '#4a321c55')
    blot(640, 90, 150, 110, '#4a321c3a')
    c.drawImage(ink(W - 56, (W - 56) / 4), 30, 44)
    // Stock tallies in the five-stroke character, in the same pen and in blue ball-point.
    const tally = (x: number, y: number, strokes: number, colour: string, gauge: number) => {
      const lines = [[0, 0, 34, -1], [18, 0, 17, 36], [18, 18, 31, 17], [5, 16, 4, 36], [-4, 37, 39, 35]]
      c.strokeStyle = colour
      c.lineWidth = gauge
      c.lineCap = 'round'
      for (const [a, b, d, e] of lines.slice(0, strokes)) {
        c.beginPath()
        c.moveTo(x + a + r() * 3, y + b + r() * 3)
        c.quadraticCurveTo(x + (a + d) / 2 + r() * 5 - 2, y + (b + e) / 2 + r() * 5 - 2, x + d + r() * 3, y + e + r() * 3)
        c.stroke()
      }
    }
    for (let i = 0; i < 6; i++) tally(62 + i * 52, 244 + r() * 6, i < 5 ? 5 : 3, '#1c1516d8', 4.5)
    for (let i = 0; i < 3; i++) tally(470 + i * 48, 262 + r() * 5, i < 2 ? 5 : 2, '#283a70b8', 3)
    // One sum is struck through in red.
    c.strokeStyle = '#8a2418c0'
    c.lineWidth = 4
    c.beginPath()
    c.moveTo(148, 190)
    c.quadraticCurveTo(230, 172, 318, 168)
    c.stroke()
    // Chips through to grey cement, each with a lit lower lip.
    for (let i = 0; i < 34; i++) {
      const x = r() < .5 ? (r() < .5 ? r() * 40 : W - r() * 40) : r() * W, y = i < 22 ? 330 + r() ** .6 * (H - 340) : r() * H
      if (y < 300 && x > 30 && x < W - 30) continue
      const size = 4 + r() ** 2 * 26, turn = r() * 6
      for (const [dy, colour] of [[3, '#e8dcc0'], [0, i % 4 ? '#6e665a' : '#7a4a34']] as const) {
        c.fillStyle = colour
        c.beginPath()
        for (let k = 0; k < 9; k++) {
          const a = turn + k * .7, d = size * (.55 + random(i * 17 + k)() * .7)
          c.lineTo(x + Math.cos(a) * d, y + dy + Math.sin(a) * d * .7)
        }
        c.fill()
      }
    }
    // Shade under the cabinet, then damp and kicked dirt rising from the floor.
    const top = c.createLinearGradient(0, 0, 0, 80)
    top.addColorStop(0, '#120c06b0')
    top.addColorStop(1, '#120c0600')
    c.fillStyle = top
    c.fillRect(0, 0, W, 80)
    const foot = c.createLinearGradient(0, H * .6, 0, H)
    foot.addColorStop(0, '#1e160c00')
    foot.addColorStop(1, '#1e160ce0')
    c.fillStyle = foot
    c.fillRect(0, H * .6, W, H * .4)
    for (let i = 0; i < 40; i++) blot(r() * W, H - r() * 150, 14 + r() * 50, 30 + r() * 100, '#241a1066')
  })
}

// Origin on the floor under the middle of the written face, which looks along +Z.
export function scrawlPlinth(width: number, height: number, depth: number) {
  const g = new T.Group(), render = plaster('#8e7f6a', 4, 4)
  box(g, [0, height / 2, -depth / 2 - .002], [width, height, depth], render)
  const map = face()
  place(g, new T.Mesh(new T.PlaneGeometry(width, height), new T.MeshStandardMaterial({ map, bumpMap: map, bumpScale: .6, roughness: .82 })), 0, height / 2, 0)
  // Rounded arrises where the render turns the corner.
  for (const s of [-1, 1]) rod(g, [s * (width / 2 - .004), 0, -.004], [s * (width / 2 - .004), height, -.004], .006, render, 10)
  // The marker hangs on its string from a nail beside the sums.
  const x = width / 2 - .035, top = height - .045
  rod(g, [x, top, 0], [x, top + .002, .014], .0025, '#4a4038', 8)
  wire(g, [[x, top, .012], [x + .016, top - .05, .015], [x + .004, top - .095, .012]], .0009, '#c8b898')
  const pen = (from: number, to: number, radius: number, colour: string) =>
    rod(g, [x + .004 + from * .02, top - .095 - from, .012], [x + .004 + to * .02, top - .095 - to, .012], radius, colour, 12)
  pen(0, .022, .0078, '#17161a')
  pen(.022, .092, .0068, '#d8d2c0')
  pen(.092, .102, .005, '#8a8a84')
  pen(.102, .11, .0022, '#17161a')
  // Skirt of grit where the plinth meets the floor.
  const grit = random(77)
  for (let i = 0; i < 40; i++)
    box(g, [(grit() - .5) * width, .004 + grit() * .006, .004 + grit() * .03], [.008 + grit() * .022, .008 + grit() * .01, .008 + grit() * .016], ['#2a2218', '#4a3e30', '#6a5c48'][i % 3]).rotation.y = grit() * 3
  return g
}

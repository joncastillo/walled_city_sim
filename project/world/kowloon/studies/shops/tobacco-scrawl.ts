import { T, rod, wire, canvasMap, random, plaster, place } from './kit'
import { ink } from './tobacco-ink'

// The limewashed masonry plinth under the Kent cabinet, with the keeper's numbers written on its face.
// The handwriting is lifted from the P15 redraw; the tallies, stains and marker pen are inferred.
const W = 768, H = 1264
// Canvas pixels per drawing unit, so the pen strokes stay sharp at arm's length.
const S = 1.5

// Use the same breaks in the limewash for both exposed cement and surface depth.
function chips(c: CanvasRenderingContext2D, bump: boolean) {
  const r = random(9301)
  for (let i = 0; i < 34; i++) {
    const x = r() < .5 ? (r() < .5 ? r() * 40 : W - r() * 40) : r() * W
    const y = i < 22 ? 330 + r() ** .6 * (H - 340) : r() * H
    if (y < 300 && x > 30 && x < W - 30) continue
    const size = 4 + r() ** 2 * 26, turn = r() * 6
    c.fillStyle = bump ? '#383838' : i % 4 ? '#776f61' : '#805d49'
    c.strokeStyle = bump ? '#606060' : '#97876e'
    c.lineWidth = 2
    c.beginPath()
    for (let k = 0; k < 15; k++) {
      const a = turn + k * Math.PI * 2 / 15, d = size * (.55 + r() * .7)
      c.lineTo(x + Math.cos(a) * d, y + Math.sin(a) * d * .7)
    }
    c.closePath()
    c.stroke()
    c.fill()
  }
}

function face() {
  return canvasMap(W * S, H * S, c => {
    c.scale(S, S)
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
    // Keep the last strokes clear of the hanging marker and just above the freezer lid.
    c.drawImage(ink(1008, 252), 24, 35, 672, 168)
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
    chips(c, false)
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

// The render's own relief: trowel swells and sand. The pen leaves none, so the writing is not in it.
function relief() {
  const map = canvasMap(384, 632, c => {
    const r = random(2291)
    c.fillStyle = '#808080'
    c.fillRect(0, 0, 384, 632)
    for (let i = 0; i < 90; i++) {
      c.fillStyle = i % 2 ? '#ffffff12' : '#00000012'
      c.beginPath()
      c.ellipse(r() * 384, r() * 632, 14 + r() * 50, 5 + r() * 16, (r() - .5) * 1.2, 0, 7)
      c.fill()
    }
    c.save()
    c.scale(.5, .5)
    chips(c, true)
    c.restore()
    for (let i = 0; i < 7000; i++) {
      c.fillStyle = i % 2 ? '#ffffff50' : '#00000050'
      c.fillRect(r() * 384, r() * 632, 1 + r() * 1.8, 1 + r() * 1.8)
    }
  })
  map.colorSpace = T.NoColorSpace
  return map
}

// Bend the outer three columns of the front into quarter rounds. The top and bottom
// share their outline, so there is no gap behind the writing or separate corner trim.
function masonry(width: number, height: number, depth: number) {
  const body = new T.BoxGeometry(width, height, depth, 30, 40, 1)
  const { position, uv, normal } = body.attributes
  const radius = .006, half = width / 2
  for (let i = 0; i < position.count; i++) {
    const x = position.getX(i), y = position.getY(i)
    if (position.getZ(i) < 0) {
      position.setZ(i, -depth)
      continue
    }
    const column = Math.round(Math.abs(x) * 15 / half)
    const angle = Math.max(0, column - 12) * Math.PI / 6
    const flat = Math.min(1, column / 12) * (half - radius)
    const u = Math.sign(x) * (flat + radius * Math.sin(angle))
    const edge = Math.max(0, Math.min(1, (half - radius - Math.abs(u)) / .04, (height / 2 - Math.abs(y)) / .04))
    const swell = .0015 + .0009 * Math.sin(u * 23 + y * 9) + .0006 * Math.sin(y * 31 - u * 17)
    position.setXYZ(i, u, y, edge * swell + radius * (Math.cos(angle) - 1))
    if (normal.getZ(i) > 0) uv.setX(i, .5 + Math.sign(x) * (flat + radius * angle) / (width + radius * (Math.PI - 2)))
  }
  body.computeVertexNormals()
  // BoxGeometry orders the sides +X, -X, +Y, -Y, +Z, -Z.
  for (const group of body.groups) group.materialIndex = group.materialIndex === 4 ? 1 : 0
  return body
}

// Origin on the floor under the middle of the written face, which looks along +Z.
export function scrawlPlinth(width: number, height: number, depth: number) {
  const g = new T.Group(), render = plaster('#8e7f6a', 4, 4)
  const map = face(), bumpMap = relief()
  for (const texture of [map, bumpMap]) texture.wrapS = texture.wrapT = T.ClampToEdgeWrapping
  const writing = new T.MeshStandardMaterial({ map, bumpMap, bumpScale: .8, roughness: .84 })
  place(g, new T.Mesh(masonry(width, height, depth), [render, writing]), 0, height / 2, 0)
  // The marker hangs on its string from a nail beside the sums.
  const x = width / 2 - .035, top = height - .045
  rod(g, [x, top, .0007], [x, top, .014], .0025, '#4a4038', 8)
  wire(g, [[x, top - .0029, .012], [x + .016, top - .05, .015], [x + .004, top - .0946, .012]], .0009, '#c8b898')
  // One turned profile keeps the shoulders between the cap, barrel and nib free of overlapping end faces.
  const profile = [
    [0, -110], [1, -110], [2, -109], [2, -102], [3, -102], [5, -94], [5, -92],
    [6.8, -91], [6.8, -22], [7.8, -22], [7.8, -2], [7, 0], [0, 0],
  ]
  const pen = new T.LatheGeometry(profile.map(([r, y]) => new T.Vector2(r / 1000, y / 1000)), 14)
  const colours = ['#17161a', '#8a8a84', '#d8d2c0'].map(value => new T.Color(value))
  const tint = new T.BufferAttribute(new Float32Array(pen.attributes.position.count * 3), 3)
  for (let i = 0; i < tint.count; i++) {
    const row = i % profile.length
    const color = colours[row < 4 || row > 8 ? 0 : row < 7 ? 1 : 2]
    tint.setXYZ(i, color.r, color.g, color.b)
  }
  pen.setAttribute('color', tint)
  const plastic = new T.MeshStandardMaterial({ vertexColors: true, roughness: .52 })
  place(g, new T.Mesh(pen, plastic), x + .004, top - .095, .012).rotation.z = .02
  // Skirt of grit where the plinth meets the floor.
  const grit = random(77)
  const crumb = new T.IcosahedronGeometry(1, 0)
  const stone = ['#2a2218', '#4a3e30', '#6a5c48'].map(color => new T.MeshStandardMaterial({ color, roughness: 1, flatShading: true }))
  for (let i = 0; i < 40; i++) {
    const size = .003 + grit() ** 2 * .0038
    // One to each slot along the foot, so no two run into each other.
    const along = ((i + .5) / 40 - .5) * (width - .02)
    const bit = place(g, new T.Mesh(crumb, stone[i % 3]), along, size * .5 + .001, .014 + grit() * .022, grit() * 3)
    bit.scale.set(size, size * .5, size)
  }
  return g
}

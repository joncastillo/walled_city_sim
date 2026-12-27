import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { T, box, rod, canvasMap, random, place } from './kit'
import { artImage } from './art'

// The dark lacquered door post of P28 with the shop's name painted red inside a pale outline. The three
// characters are lifted from the sign beside it (art/sign-wall.webp), so the shop keeps one hand.
const W = 384, H = 2100

// Characters from..to of the three as a white-on-clear mask, stacked down the face.
function name(from: number, to: number) {
  const c = document.createElement('canvas')
  c.width = W
  c.height = H
  const g = c.getContext('2d', { willReadFrequently: true })!, art = artImage('sign-wall') as HTMLImageElement
  // The placed shop is squeezed to half its width, so each character is drawn twice as wide as in the street.
  const wide = 344, tall = 250
  // Source rectangles in the guide's own 768 x 1536.
  for (const [sx, sy, sw, sh, y] of [[54, 56, 218, 250, 380], [56, 452, 214, 262, 900], [48, 820, 228, 270, 1380]].slice(from, to)) {
    const piece = document.createElement('canvas')
    piece.width = wide
    piece.height = tall
    const p = piece.getContext('2d', { willReadFrequently: true })!
    p.drawImage(art, sx / 768 * art.width, sy / 1536 * art.height, sw / 768 * art.width, sh / 1536 * art.height, 0, 0, wide, tall)
    const data = p.getImageData(0, 0, wide, tall), px = data.data
    for (let i = 0; i < px.length; i += 4) {
      const red = Math.max(0, Math.min(1, (px[i] - px[i + 1] - 45) / 45))
      px[i] = px[i + 1] = px[i + 2] = 255
      px[i + 3] = red * 255
    }
    p.putImageData(data, 0, 0)
    g.drawImage(piece, (W - wide) / 2, y - tall / 2)
  }
  return c
}

function tinted(mask: HTMLCanvasElement, colour: string) {
  const c = document.createElement('canvas')
  c.width = W
  c.height = H
  const g = c.getContext('2d')!
  g.drawImage(mask, 0, 0)
  g.globalCompositeOperation = 'source-in'
  g.fillStyle = colour
  g.fillRect(0, 0, W, H)
  return c
}

function face() {
  // 齋 has almost faded out: no pale line, and only a dark trace of its red.
  const mask = name(0, 2), faded = name(2, 3)
  const height = canvasMap(W, H, c => {
    c.fillStyle = '#b0b0b0'
    c.fillRect(0, 0, W, H)
    c.filter = 'blur(3px)'
    c.drawImage(tinted(mask, '#202020'), 0, 0)
  })
  height.colorSpace = T.NoColorSpace
  const map = canvasMap(W, H, c => {
    const r = random(1928)
    c.fillStyle = '#17191a'
    c.fillRect(0, 0, W, H)
    // Grain under the lacquer, crazing and dust.
    for (let i = 0; i < 130; i++) {
      c.fillStyle = i % 3 ? '#00000050' : '#6a5a4a1c'
      c.fillRect(r() * W, r() * H, 1 + r() * 4, 40 + r() * 320)
    }
    c.strokeStyle = '#8a847060'
    c.lineWidth = 1
    for (let i = 0; i < 420; i++) {
      let x = r() * W, y = r() * H
      c.beginPath()
      c.moveTo(x, y)
      for (let k = 0; k < 3; k++) c.lineTo(x += (r() - .5) * 22, y += (r() - .5) * 30)
      c.stroke()
    }
    // A pale line painted round each character, then the red.
    const pale = tinted(mask, '#b4a890')
    for (let k = 0; k < 12; k++) c.drawImage(pale, Math.cos(k * .524) * 11, Math.sin(k * .524) * 6)
    c.drawImage(tinted(mask, '#8e2014'), 0, 0)
    c.drawImage(tinted(faded, '#4a140e'), 0, 0)
    // Filling flaked out of the cuts.
    c.save()
    c.globalCompositeOperation = 'source-atop'
    for (let i = 0; i < 1100; i++) {
      c.fillStyle = i % 3 ? '#3a0c0670' : '#17191a'
      c.fillRect(r() * W, 150 + r() * 1400, 1 + r() ** 3 * 14, 1 + r() ** 3 * 9)
    }
    c.restore()
    // Chalk notes on the right edge: a few short lines, one above another, half rubbed out.
    c.textAlign = 'center'
    c.save()
    c.translate(W - 70, 1090)
    c.scale(1.7, 1)
    c.font = '50px "Noto Sans CJK TC",cursive'
    for (const [i, line] of ['KW', '8', '25', '16'].entries()) {
      c.fillStyle = '#c8c6bc'
      c.fillText(line, (r() - .5) * 6, i * 66)
      c.fillRect(-24, i * 66 + 14, 48, 3)
    }
    c.restore()
    for (let i = 0; i < 500; i++) {
      c.fillStyle = '#17191a'
      c.fillRect(W - 130 + r() * 120, 1040 + r() * 270, 1 + r() * 3, 1 + r() * 3)
    }
    // Chips to bare wood down the arrises and thickest at the foot.
    for (let i = 0; i < 190; i++) {
      const foot = i % 2, x = foot ? r() * W : r() < .5 ? r() * 16 : W - r() * 16
      const y = foot ? H - r() ** 2.6 * 420 : r() * H, size = 3 + r() ** 3 * 22
      c.fillStyle = i % 5 ? '#4a3420' : '#7a6448'
      c.beginPath()
      for (let k = 0; k < 9; k++) c.lineTo(x + Math.cos(k * .7) * size * (.4 + r() * .8), y + Math.sin(k * .7) * size * (.6 + r()))
      c.fill()
    }
    // A shoulder-height shine where people brush past, and mud splashed up from the lane.
    for (let i = 0; i < 700; i++) {
      c.fillStyle = i % 2 ? '#8a7a5c50' : '#3a3022a0'
      c.fillRect(r() * W, H - r() ** 3 * 460, 1 + r() * 7, 1 + r() * 5)
    }
    const worn = c.createLinearGradient(0, H * .42, 0, H * .66)
    worn.addColorStop(0, '#9a8c7000')
    worn.addColorStop(.5, '#9a8c701c')
    worn.addColorStop(1, '#9a8c7000')
    c.fillStyle = worn
    c.fillRect(0, H * .42, W * .3, H * .24)
  })
  return new T.MeshStandardMaterial({ map, bumpMap: height, bumpScale: 2.2, roughness: .34, metalness: .08, emissive: '#ffffff',
    emissiveMap: canvasMap(W, H, c => {
      c.fillStyle = '#000'
      c.fillRect(0, 0, W, H)
      // A little of the whole face, so the crazing and chips still read in the dark, and more of the red.
      c.globalAlpha = .55
      c.drawImage(map.image as CanvasImageSource, 0, 0, W, H)
      c.globalAlpha = 1
      c.drawImage(tinted(mask, '#8a2010'), 0, 0)
    }), emissiveIntensity: .22 })
}

// Origin on the floor under the middle of the post; the lettered face looks along +Z.
export function namePost() {
  const g = new T.Group()
  const lacquer = new T.MeshStandardMaterial({ color: '#17191a', roughness: .38 })
  const stone = new T.MeshStandardMaterial({ color: '#55504a', roughness: .85 })
  place(g, new T.Mesh(new RoundedBoxGeometry(.38, 2.08, .2, 3, .016), lacquer), 0, 1.12, -.1)
  place(g, new T.Mesh(new T.PlaneGeometry(.344, 1.9), face()), 0, 1.13, .0006)
  // A granite block keeps the timber out of the wet, and a moulded cap meets the lintel.
  place(g, new T.Mesh(new RoundedBoxGeometry(.41, .11, .23, 2, .014), stone), 0, .055, -.1)
  box(g, [0, 2.15, -.096], [.4, .03, .212], lacquer)
  const iron = new T.MeshStandardMaterial({ color: '#6a5a44', roughness: .5, metalness: .6 })
  for (const y of [.2, 2.11]) for (const x of [-.15, .15]) rod(g, [x, y, 0], [x, y, .006], .008, iron, 10)
  // A thin metal angle runs down the lane-side arris.
  const angle = new T.MeshStandardMaterial({ color: '#8c8a80', roughness: .45, metalness: .6 })
  box(g, [-.19, 1.14, .006], [.012, 1.94, .008], angle)
  return g
}

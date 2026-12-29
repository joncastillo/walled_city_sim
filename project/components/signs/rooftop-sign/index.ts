import * as T from 'three'
import { box, random, rod, wire } from '../../../../engine/objects'
import { canvasMap } from '../../../materials/canvas-map'

// A practice's name in separate painted iron panels, one character each, bolted to an angle frame on a roof so it
// can be read from across the road (P60). Chinese signs of the time read right to left. The feet are at y 0, the
// painted faces look toward +Z and the frame is braced back toward -Z.
const boltX = .245, boltY = .32
const WIDE = .55, HIGH = .71, PITCH = .6

function enamel(char: string, seed: number) {
  const map = canvasMap(256, 320, c => {
    const r = random(seed)
    c.fillStyle = '#e6e1d6'; c.fillRect(0, 0, 256, 320)
    c.textAlign = 'center'; c.textBaseline = 'middle'
    c.font = '900 220px "SignBrush", "DFKai-SB", "KaiTi", serif'
    c.fillStyle = c.strokeStyle = '#b8271c'; c.lineWidth = 3; c.lineJoin = 'round'
    // Fallback fonts put the ink at different heights relative to the baseline.
    const ink = c.measureText(char)
    const width = ink.actualBoundingBoxLeft + ink.actualBoundingBoxRight
    const height = ink.actualBoundingBoxAscent + ink.actualBoundingBoxDescent
    c.save()
    c.translate(128, 160)
    c.scale(218 / (width + c.lineWidth), 254 / (height + c.lineWidth))
    c.translate((ink.actualBoundingBoxLeft - ink.actualBoundingBoxRight) / 2,
      (ink.actualBoundingBoxAscent - ink.actualBoundingBoxDescent) / 2)
    c.fillText(char, 0, 0)
    c.strokeText(char, 0, 0)
    c.restore()
    // The red has chalked unevenly, grime has washed down the sheet and rust has started at the edges and bolts.
    for (let i = 0; i < 1800; i++) {
      c.fillStyle = i % 4 ? '#fff4dc20' : '#64422c18'
      c.fillRect(r() * 256, r() * 320, .5 + r() * 2, .5 + r() * 2)
    }
    for (const dx of [-boltX, boltX]) for (const dy of [-boltY, boltY]) {
      const x = 256 * (.5 + dx / WIDE), y = 320 * (.5 - dy / HIGH)
      const halo = c.createRadialGradient(x, y, 4, x, y, 12)
      halo.addColorStop(0, '#662e13cf')
      halo.addColorStop(1, '#a9592000')
      c.fillStyle = halo
      c.fillRect(x - 12, y - 12, 24, 24)
      for (let k = 0; k < 7; k++) {
        const start = x + (r() - .5) * 10, length = 16 + r() * 80
        const bleed = c.createLinearGradient(start, y, start, y + length)
        bleed.addColorStop(0, '#88411c70')
        bleed.addColorStop(1, '#aa662000')
        c.fillStyle = bleed
        c.fillRect(start, y, 1 + r() * 2, length)
      }
    }
    // Chips collect along the bottom lip where water sits.
    for (let i = 0; i < 55; i++) {
      const edge = i % 5, along = r()
      for (let k = 0; k < 12; k++) {
        const inset = r() * r() * (edge < 2 ? 9 : 4)
        const offset = along + (r() - .5) * .054
        const x = edge < 3 ? offset * 256 : edge === 3 ? inset : 256 - inset
        const y = edge < 2 ? 320 - inset : edge === 2 ? inset : offset * 320
        c.fillStyle = ['#7a3e18ad', '#4a2410c0', '#9a622e70'][k % 3]
        c.fillRect(x, y, .6 + r() * 2, .5 + r() * 2)
      }
    }
  })
  map.wrapS = map.wrapT = T.ClampToEdgeWrapping
  map.anisotropy = 8
  return new T.MeshStandardMaterial({ map, roughness: .6, metalness: .1 })
}

const zinc = new T.MeshStandardMaterial({ color: '#74746c', roughness: .6, metalness: .45 })
const rust = new T.MeshStandardMaterial({ color: '#5a3a28', roughness: .8, metalness: .3 })
const pale = new T.MeshStandardMaterial({ color: '#8e8a7e', roughness: .65, metalness: .4 })

// `lift` is the height of the panels' lower edge over the roof; `braced` sets the back stays.
export function rooftopSign(text: string, { lift = 1.05, braced = true, seed = 60 } = {}) {
  const g = new T.Group(), r = random(seed), chars = [...text].reverse()
  const half = (chars.length - 1) * PITCH / 2, mid = lift + HIGH / 2, top = lift + HIGH
  for (const [i, char] of chars.entries()) {
    const panel = new T.Group()
    box(panel, [0, 0, -.02], [WIDE + .01, HIGH + .01, .03], zinc)
    const face = new T.Mesh(new T.PlaneGeometry(WIDE, HIGH), enamel(char, seed * 10 + i))
    face.position.z = -.003
    panel.add(face)
    for (const x of [-boltX, boltX]) for (const y of [-boltY, boltY]) {
      rod(panel, [x, y, -.0025], [x, y, 0], .014, pale, 12)
      rod(panel, [x, y, .0005], [x, y, .009], .009, rust, 6)
    }
    panel.position.set(-half + i * PITCH, mid + (r() - .5) * .012, 0)
    // Wind has worked a few loose.
    panel.rotation.z = (r() - .5) * .028
    g.add(panel)
  }
  const end = half + WIDE / 2 + .04
  // Rails, posts and crossing straps occupy separate depths behind the sheets.
  for (const y of [mid - boltY, mid + boltY, lift - .1]) {
    box(g, [0, y, -.048], [2 * end, .046, .024], rust)
  }
  const posts = [-end + .04, ...chars.slice(1).map((_, i) => -half + (i + .5) * PITCH), end - .04]
  for (const x of posts) {
    box(g, [x, .013, -.079], [.12, .024, .12], rust)
    box(g, [x, (top + .066) / 2, -.079], [.036, top + .014, .036], rust)
    for (const dx of [-.04, .04]) rod(g, [x + dx, .026, -.079], [x + dx, .036, -.079], .01, pale, 6)
  }
  for (let i = 0; i < posts.length - 1; i += 2) {
    const left = posts[i], right = posts[i + 1]
    const rise = lift - .16, span = right - left
    for (const side of [-1, 1]) {
      const z = side < 0 ? -.102 : -.111
      const strap = box(g, [(left + right) / 2, .06 + rise / 2, z], [Math.hypot(span, rise), .022, .007], pale)
      strap.rotation.z = side * Math.atan2(rise, span)
    }
  }
  if (braced) for (const x of [posts[0], posts[posts.length - 1]]) {
    rod(g, [x, top - .1, -.116], [x, .034, -.85], .018, rust)
    box(g, [x, .013, -.85], [.14, .024, .14], rust)
  }
  // Bend the lamp arms over the panel edges and terminate at the back of the housing.
  const arms = half ? [-half * .66, 0, half * .66] : [0]
  for (const x of arms) {
    wire(g, [[x, mid + boltY + .024, -.048], [x, top + .108, -.048],
      [x, top + .16, -.008], [x, top + .16, .154]], .008, zinc)
  }
  const lampEnd = end * .85
  box(g, [0, top + .16, .2], [2 * lampEnd, .03, .09], zinc)
  for (const x of [-lampEnd + .02, lampEnd - .02]) {
    box(g, [x, top + .122, .2], [.038, .044, .054], pale)
  }
  const tube = new T.MeshStandardMaterial({ color: '#d8ddd8', roughness: .29 })
  rod(g, [-lampEnd + .04, top + .122, .2], [lampEnd - .04, top + .122, .2], .016, tube, 16)
  return g
}

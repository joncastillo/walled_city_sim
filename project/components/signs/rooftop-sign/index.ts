import * as T from 'three'
import { box, random, rod, type XYZ } from '../../../../engine/objects'
import { canvasMap } from '../../../materials/canvas-map'

// A practice's name in separate painted iron panels, one character each, bolted to an angle frame on a roof so it
// can be read from across the road (P60). Chinese signs of the time read right to left. The feet are at y 0, the
// painted faces look toward +Z and the frame is braced back toward -Z.
const WIDE = .55, HIGH = .71, PITCH = .6

function enamel(char: string, seed: number) {
  const map = canvasMap(256, 320, c => {
    const r = random(seed)
    c.fillStyle = '#e6e1d6'; c.fillRect(0, 0, 256, 320)
    c.textAlign = 'center'; c.textBaseline = 'middle'
    c.font = '900 220px "SignBrush", "DFKai-SB", "KaiTi", serif'
    c.fillStyle = c.strokeStyle = '#b8271c'; c.lineWidth = 8; c.lineJoin = 'round'
    c.save(); c.translate(128, 168); c.scale(.98, 1.2)
    c.fillText(char, 0, 0, 236); c.strokeText(char, 0, 0, 236)
    c.restore()
    // The red has chalked unevenly, grime has washed down the sheet and rust has started at the edges and bolts.
    for (let i = 0; i < 380; i++) { c.fillStyle = 'rgba(236,230,214,' + r() * .22 + ')'; c.fillRect(r() * 256, r() * 320, 2 + r() * 9, 2 + r() * 5) }
    for (let i = 0; i < 46; i++) {
      const x = r() * 256, y = r() * 200, long = 30 + r() * 130, run = c.createLinearGradient(0, y, 0, y + long)
      run.addColorStop(0, i % 3 ? 'rgba(70,62,48,.2)' : 'rgba(124,64,28,.34)'); run.addColorStop(1, 'rgba(70,62,48,0)')
      c.fillStyle = run; c.fillRect(x, y, 1 + r() * 5, long)
    }
    for (const [x, y] of [[14, 14], [242, 14], [14, 306], [242, 306]]) {
      const bleed = c.createLinearGradient(0, y, 0, y + 60)
      bleed.addColorStop(0, 'rgba(120,56,20,.85)'); bleed.addColorStop(1, 'rgba(120,56,20,0)')
      c.fillStyle = bleed; c.fillRect(x - 4, y, 8, 60)
      c.fillStyle = '#4a2c18'; c.beginPath(); c.arc(x, y, 6, 0, 7); c.fill()
    }
    for (let i = 0; i < 420; i++) {
      const side = i % 4, edge = r() * r() * 16, x = side < 2 ? r() * 256 : side === 2 ? edge : 256 - edge
      const y = side === 0 ? edge : side === 1 ? 320 - edge : r() * 320
      c.fillStyle = ['#7a3e18c0', '#4a2410d0', '#9a622e80'][i % 3]
      c.beginPath(); c.ellipse(x, y, 1 + r() * 5, 1 + r() * 4, r() * 3, 0, 7); c.fill()
    }
  })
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
    for (const dx of [-1, 1]) for (const dy of [-1, 1]) rod(panel, [dx * .245, dy * .32, -.004], [dx * .245, dy * .32, .006], .012, rust, 8)
    panel.position.set(-half + i * PITCH, mid + (r() - .5) * .012, 0)
    // Wind has worked a few loose.
    panel.rotation.z = (r() - .5) * .028
    g.add(panel)
  }
  const end = half + WIDE / 2 + .04
  const angle = (from: XYZ, to: XYZ, size: number, material = rust) => rod(g, from, to, size, material, 6)
  for (const y of [lift + .12, top - .12]) angle([-end, y, -.06], [end, y, -.06], .022)
  const posts = [-end + .04, ...chars.slice(1).map((_, i) => -half + (i + .5) * PITCH), end - .04]
  for (const x of posts) {
    angle([x, 0, -.09], [x, top + .04, -.09], .022)
    box(g, [x, .012, -.09], [.12, .024, .12], rust)
  }
  angle([-end, lift - .1, -.09], [end, lift - .1, -.09], .014)
  // Cross bracing under the panels.
  for (let i = 0; i < posts.length - 1; i += 2) {
    angle([posts[i], .06, -.1], [posts[i + 1], lift - .12, -.1], .009, pale)
    angle([posts[i + 1], .06, -.11], [posts[i], lift - .12, -.11], .009, pale)
  }
  if (braced) for (const x of [posts[0], posts[posts.length - 1]]) {
    angle([x, top - .1, -.09], [x, .02, -.85], .018)
    angle([x, .03, -.09], [x, .03, -.85], .016)
    box(g, [x, .012, -.85], [.14, .024, .14], rust)
  }
  // The tube that lit it at night, on three goose necks over the top.
  for (const x of [-half * .66, 0, half * .66]) {
    angle([x, top - .02, -.05], [x, top + .17, .02], .008, zinc)
    angle([x, top + .17, .02], [x, top + .15, .2], .008, zinc)
  }
  box(g, [0, top + .16, .2], [end * 1.7, .03, .09], zinc)
  box(g, [0, top + .135, .2], [end * 1.65, .024, .03], '#d8ddd8')
  return g
}

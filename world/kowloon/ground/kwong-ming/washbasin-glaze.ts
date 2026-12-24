import * as T from 'three'
import { random } from '../../../../engine/objects'
import { artWash } from '../../../../materials/art-wash'
import { canvasMap } from '../../../../materials/surfaces'

const W = 1024, H = 512

// The picture wraps once round the basin. u = 0 is the wall side, .25 the tap end and .5 the lane front.
// From the bottom up: the underside, the outer wall, the rim at mid height, then the bowl to its waste.
export function basinGlaze() {
  const map = canvasMap(W, H, c => {
    const r = random(171), at = (v: number) => (1 - v) * H
    const glaze = c.createLinearGradient(0, H, 0, 0)
    for (const [v, tone] of [[0, '#6f6650'], [.2, '#9b9379'], [.34, '#bcb59c'], [.5, '#d6d1bb'], [.62, '#c6c0a7'], [.74, '#c9c4ac'], [.9, '#a9a288'], [1, '#877d62']] as const)
      glaze.addColorStop(v, tone)
    c.fillStyle = glaze
    c.fillRect(0, 0, W, H)
    const dot = (x: number, y: number, rx: number, ry: number, fill: string) => {
      c.fillStyle = fill
      for (const dx of [-W, 0, W]) {
        c.beginPath()
        c.ellipse(x + dx, y, rx, ry, 0, 0, 7)
        c.fill()
      }
    }
    for (let i = 0; i < 5000; i++) dot(r() * W, r() * H, .6 + r(), .6 + r(), i % 3 ? 'rgba(84,72,44,.2)' : 'rgba(250,246,226,.25)')
    // Crazing: the glaze has cracked into fine brown lines.
    c.strokeStyle = 'rgba(96,74,40,.3)'
    c.lineWidth = .8
    for (let i = 0; i < 190; i++) {
      let x = r() * W, y = r() * H, a = r() * 7
      c.beginPath()
      c.moveTo(x, y)
      for (let j = 0; j < 7; j++) {
        a += (r() - .5) * 1.5
        c.lineTo(x += Math.cos(a) * 9, y += Math.sin(a) * 6)
      }
      c.stroke()
    }
    // A grey scum line where water stands, and soap dirt round the waste.
    for (let x = 0; x < W; x += 3) {
      dot(x, at(.82) + Math.sin(x * .021) * 4 + r() * 9, 3, 1.5 + r() * 2, 'rgba(108,100,70,.13)')
      if (x % 2) dot(x, at(.965) + r() * 12, 2 + r() * 5, 2 + r() * 6, 'rgba(92,82,52,.2)')
    }
    // Runs down the outside from the rim, and down the bowl below the tap.
    const run = (x: number, y: number, long: number, wide: number, rgb: string, down: 1 | -1) => {
      const fade = c.createLinearGradient(0, y, 0, y + long * down)
      fade.addColorStop(0, `rgba(${rgb},.34)`)
      fade.addColorStop(1, `rgba(${rgb},0)`)
      c.fillStyle = fade
      c.fillRect(x, Math.min(y, y + long * down), wide, long)
    }
    for (let i = 0; i < 70; i++) run(r() * W, at(.46) + r() * 8, 18 + r() ** 2 * 100, 1 + r() * 3.5, i % 4 ? '92,74,40' : '126,64,28', 1)
    // Green and rust from the dripping spout run from the tap end toward the waste.
    for (let i = 0; i < 26; i++) run(W * .09 + r() * W * .11, at(.57) + r() * 10, 40 + r() * 110, 1.5 + r() * 4, i % 3 ? '138,96,44' : '74,110,78', -1)
    // Knocks have broken the glaze on the rim and front edge, down to the dark body.
    const flake = (x: number, y: number, size: number, fill: string) => {
      c.fillStyle = fill
      c.beginPath()
      for (let k = 0; k < 7; k++) {
        const a = k / 7 * 6.283, d = size * (.45 + r() * .75)
        c.lineTo(x + Math.cos(a) * d * 1.3, y + Math.sin(a) * d * .8)
      }
      c.fill()
    }
    for (let i = 0; i < 24; i++) {
      const x = i < 9 ? W * (.4 + r() * .2) : r() * W, y = at(.46 + r() * .08), s = 1.5 + r() ** 3 * 8
      flake(x, y, s * 1.5, 'rgba(146,100,50,.34)')
      flake(x, y, s, '#8a8474')
      flake(x, y, s * .55, '#453b2c')
    }
    // Algae in the damp underside.
    for (const [u, size] of [[.02, 34], [.3, 22], [.71, 27], [.93, 20]]) for (let i = 0; i < 240; i++) {
      const a = r() * 6.283, d = r() ** 1.6 * size
      dot(u * W + Math.cos(a) * d * 1.8, at(.2) + Math.sin(a) * d * .7, .8 + r() * 2.4, .8 + r() * 2, 'rgba(52,62,34,.45)')
    }
  })
  // A standard material takes the scene's light as its neighbours do; the crazed glaze is painted over the wear.
  const glaze = new T.MeshStandardMaterial({ map, color: '#cbc7b8', roughness: .2, metalness: 0, emissive: '#ffffff', emissiveMap: map, emissiveIntensity: .025, side: T.DoubleSide })
  artWash(glaze, { name: 'basinglaze', tile: .42, mean: [.749, .727, .698], amount: .5 })
  return glaze
}

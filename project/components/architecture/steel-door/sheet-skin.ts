import * as T from 'three'
import { random } from '../../../../engine/objects'
import { lightGraphics, tier } from '../../../../engine/quality'
import { canvasMap } from '../../../materials/canvas-map'

// The bare sheet fittings screwed onto the leaf: the kick plate and the letter box. The wear is invented.
const made = new Map<string, T.MeshStandardMaterial>()

export function sheetSkin(kind: 'kick' | 'tin') {
  const known = made.get(kind)
  if (known) return known
  const kick = kind === 'kick'
  const w = lightGraphics ? 128 : tier === 'high' ? 512 : 256, h = Math.round(w * (kick ? .64 : .68))
  let relief!: CanvasRenderingContext2D
  // In the relief picture red is height, green roughness and blue metal.
  const rough = canvasMap(w, h, r => { relief = r; r.fillStyle = kick ? 'rgb(128,150,110)' : 'rgb(128,135,70)'; r.fillRect(0, 0, w, h) }, true)
  const map = canvasMap(w, h, c => {
    const next = random(kick ? 4107 : 977)
    c.fillStyle = kick ? '#77756b' : '#84867b'; c.fillRect(0, 0, w, h)
    const speck = (x: number, y: number, radius: number, fill: string, on = c) => {
      on.fillStyle = fill; on.beginPath()
      for (let i = 0; i < 9; i++) {
        const a = i / 9 * Math.PI * 2, far = radius * (.4 + next())
        on.lineTo(x + Math.cos(a) * far, y + Math.sin(a) * far)
      }
      on.fill()
    }
    // Zinc spangle and grime.
    for (let i = 0; i < 1300; i++) speck(next() * w, next() * h, w * (.004 + next() * .011), next() < .5 ? 'rgba(190,192,182,.09)' : 'rgba(52,48,38,.11)')
    // Mop water and mud dry on it in broad cloudy patches.
    for (let i = 0; i < 40; i++) {
      const x = next() * w, y = next() * h, far = w * (.04 + next() * .12), cloud = c.createRadialGradient(x, y, 0, x, y, far)
      cloud.addColorStop(0, next() < .7 ? 'rgba(66,54,36,.3)' : 'rgba(168,160,138,.16)'); cloud.addColorStop(1, 'rgba(66,54,36,0)')
      c.fillStyle = cloud; c.fillRect(x - far, y - far, far * 2, far * 2)
    }
    // Rust breaks out in colonies, thickest at the foot and the edges.
    for (let k = 0; k < (kick ? 46 : 16); k++) {
      const edge = next() < .4
      const x = edge ? (next() < .5 ? next() * .08 : 1 - next() * .08) * w : next() * w
      const y = (kick ? 1 - next() ** 2.2 : edge ? next() : 1 - next() ** 3) * h
      const spread = w * (.012 + next() ** 2 * (kick ? .075 : .035))
      for (let i = 0; i < 34; i++) {
        const a = next() * Math.PI * 2, d = next() ** .7 * spread, size = w * (.002 + next() ** 3 * .014)
        const px = x + Math.cos(a) * d, py = y + Math.sin(a) * d * .7
        speck(px, py, size, ['rgba(94,52,30,.7)', 'rgba(56,34,22,.8)', 'rgba(124,76,42,.5)'][i % 3])
        speck(px, py, size, 'rgb(112,232,10)', relief)
      }
    }
    // Water creeps under the lapped edges and rusts them in a broken band.
    for (let i = 0; i < (kick ? 420 : 180); i++) {
      const along = next(), in_ = next() ** 3 * w * .03, side = i % 4
      const px = side < 2 ? along * w : side === 2 ? in_ : w - in_, py = side === 0 ? in_ : side === 1 ? h - in_ * 2.4 : along * h
      const size = w * (.002 + next() ** 2 * .009)
      speck(px, py, size, i % 2 ? 'rgba(68,40,24,.8)' : 'rgba(112,66,34,.65)')
      speck(px, py, size, 'rgb(116,226,20)', relief)
    }
    // Thin weeps, each wandering and fading out.
    c.lineCap = 'round'
    for (let i = 0; i < (kick ? 16 : 9); i++) {
      const x = next() * w, y = next() * h * .6, long = h * (.08 + next() ** 2 * .4)
      const g = c.createLinearGradient(0, y, 0, y + long)
      g.addColorStop(0, 'rgba(96,50,22,.5)'); g.addColorStop(1, 'rgba(96,50,22,0)')
      c.strokeStyle = g; c.lineWidth = w * (.003 + next() * .008); c.beginPath(); c.moveTo(x, y)
      c.quadraticCurveTo(x + (next() - .5) * w * .03, y + long * .5, x + (next() - .5) * w * .02, y + long); c.stroke()
    }
    // Shoes, crates and keys have scraped it to bright metal.
    for (let i = 0; i < (kick ? 150 : 60); i++) {
      const x = next() * w, y = kick ? h * (.35 + next() * .6) : next() * h, dx = (next() - .5) * w * .11, dy = (next() - .5) * h * .05
      c.strokeStyle = next() < .55 ? 'rgba(205,203,190,.4)' : 'rgba(34,28,20,.45)'
      c.lineWidth = Math.max(.6, w * (.0012 + next() * .002))
      c.beginPath(); c.moveTo(x, y); c.lineTo(x + dx, y + dy); c.stroke()
    }
    if (!kick) {
      // A rubbed lower lip and rust trailing from the ends of the punched slot.
      const lip = h * (.5 - .025 / .17)
      for (const on of [c, relief]) {
        on.fillStyle = on === c ? 'rgba(210,204,183,.65)' : 'rgb(148,86,186)'
        on.fillRect(.17 * w, lip, .66 * w, h * .009)
      }
      for (const side of [.16, .84]) for (let i = 0; i < 70; i++) {
        const fall = next() ** 3
        const x = w * (side + (next() - .5) * .04 * (1 - fall))
        const y = lip + h * (fall * .22 - .018)
        const size = w * (.002 + next() * .006) * (1 - fall)
        speck(x, y, size, 'rgba(93,48,24,.55)')
        speck(x, y, size, 'rgb(115,218,22)', relief)
      }
    }
    if (kick) {
      const g = c.createLinearGradient(0, h, 0, h * .55)
      g.addColorStop(0, 'rgba(42,28,16,.8)'); g.addColorStop(1, 'rgba(42,28,16,0)')
      c.fillStyle = g; c.fillRect(0, h * .55, w, h * .45)
    }
  }, true)
  rough.colorSpace = T.NoColorSpace
  for (const texture of [map, rough]) texture.wrapS = texture.wrapT = T.ClampToEdgeWrapping
  const skin = new T.MeshStandardMaterial({ map, bumpMap: rough, bumpScale: 1.6, roughnessMap: rough, roughness: 1, metalnessMap: rough, metalness: .8, envMapIntensity: .45 })
  made.set(kind, skin)
  return skin
}

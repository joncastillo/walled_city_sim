import * as T from 'three'
import { random } from '../../../../../../engine/objects'
import { canvasMap } from '../../../../../materials/canvas-map'

// Surfaces of the clinic's washing post. All wear is inferred. `grain` is the width of one tile in metres.
type Brush = (c: CanvasRenderingContext2D, r: () => number) => void

// Soft-edged patch, repeated across the seams so the tile wraps.
function patch(c: CanvasRenderingContext2D, x: number, y: number, size: number, tone: string, alpha: number) {
  for (const dx of [-256, 0, 256]) for (const dy of [-256, 0, 256]) {
    const s = c.createRadialGradient(x + dx, y + dy, 0, x + dx, y + dy, size)
    s.addColorStop(0, `rgba(${tone},${alpha})`); s.addColorStop(.6, `rgba(${tone},${alpha * .7})`); s.addColorStop(1, `rgba(${tone},0)`)
    c.fillStyle = s; c.fillRect(x + dx - size, y + dy - size, size * 2, size * 2)
  }
}
// A ragged stain built from many small patches, so no circle shows.
function stain(c: CanvasRenderingContext2D, r: () => number, spread: number, tone: string, alpha: number) {
  let x = r() * 256, y = r() * 256
  for (let i = 0; i < 14; i++) {
    patch(c, x, y, 2 + r() * spread, tone, alpha)
    x = (x + (r() - .5) * spread * 1.8 + 256) % 256; y = (y + (r() - .5) * spread * 1.8 + 256) % 256
  }
}
function speckle(c: CanvasRenderingContext2D, r: () => number, count: number, tones: string[]) {
  for (let i = 0; i < count; i++) {
    c.fillStyle = tones[i % tones.length]
    const s = .4 + r() ** 3 * 1.5
    c.beginPath(); c.ellipse(r() * 256, r() * 256, s, s * (.5 + r() * .6), r() * 3, 0, 7); c.fill()
  }
}

function surface(seed: number, base: string, draw: Brush, set: T.MeshStandardMaterialParameters, bump: number, grain: number) {
  const map = canvasMap(256, 256, c => {
    c.fillStyle = base; c.fillRect(0, 0, 256, 256)
    draw(c, random(seed))
  })
  return new T.MeshStandardMaterial({ map, bumpMap: map, bumpScale: bump, ...set, userData: { grain } })
}

export function standpipeFinishes() {
  return {
    // Galvanising gone dull: zinc spangle, chalky bloom and rust breaking through.
    zinc: surface(5521, '#858a84', (c, r) => {
      for (let i = 0; i < 46; i++) stain(c, r, 12, i % 2 ? '176,182,172' : '70,76,70', .16)
      for (let i = 0; i < 16; i++) stain(c, r, 8, '122,62,26', .34)
      speckle(c, r, 1400, ['rgba(52,50,44,.45)', 'rgba(205,208,198,.35)', 'rgba(128,66,24,.5)'])
    }, { roughness: .52, metalness: .5 }, .5, .22),
    // Screwed joints and clips, where the zinc was cut through and the iron rusts.
    rust: surface(5524, '#5e3d2a', (c, r) => {
      for (let i = 0; i < 40; i++) stain(c, r, 14, ['138,74,32', '44,30,24', '112,108,98'][i % 3], .34)
      speckle(c, r, 2200, ['rgba(28,18,12,.55)', 'rgba(170,98,44,.5)'])
    }, { roughness: .78, metalness: .35 }, 1.4, .12),
    // Cast brass browned by handling, green in the joints and crusted with lime.
    brass: surface(5525, '#8a6d3c', (c, r) => {
      for (let i = 0; i < 30; i++) stain(c, r, 16, i % 3 ? '62,44,22' : '184,152,88', .28)
      for (let i = 0; i < 12; i++) stain(c, r, 9, '74,122,96', .42)
      for (let i = 0; i < 6; i++) stain(c, r, 7, '206,202,182', .34)
      speckle(c, r, 700, ['rgba(34,24,12,.5)', 'rgba(222,194,126,.4)'])
    }, { roughness: .42, metalness: .62 }, .35, .12),
    // The valve wheel's red paint, chipped to the iron.
    red: surface(5526, '#86291c', (c, r) => {
      for (let i = 0; i < 24; i++) stain(c, r, 14, i % 2 ? '52,18,12' : '160,62,40', .3)
      for (let i = 0; i < 18; i++) stain(c, r, 6, '74,48,32', .75)
      speckle(c, r, 600, ['rgba(30,16,10,.6)', 'rgba(150,82,40,.55)'])
    }, { roughness: .56, metalness: .3 }, 1, .1),
    // Wet concrete of the post's cap: grit showing, lime tide marks and algae where water stands.
    stone: surface(5522, '#857f70', (c, r) => {
      for (let i = 0; i < 34; i++) stain(c, r, 22, ['55,49,38', '170,163,143', '68,66,44'][i % 3], .17)
      for (let i = 0; i < 9; i++) stain(c, r, 12, '54,72,34', .26)
      speckle(c, r, 3200, ['rgba(40,36,28,.5)', 'rgba(204,197,176,.45)', 'rgba(116,88,60,.45)', 'rgba(72,72,68,.5)'])
      c.strokeStyle = 'rgba(38,32,22,.55)'; c.lineWidth = 1
      for (let i = 0; i < 4; i++) {
        let x = r() * 256, y = r() * 256
        c.beginPath(); c.moveTo(x, y)
        for (let k = 0; k < 8; k++) { x += 4 + r() * 9; y += (r() - .5) * 14; c.lineTo(x, y) }
        c.stroke()
      }
    }, { roughness: .66 }, 1.8, .4),
  }
}

// Rust washed down the post from an iron fixing: clear at the sides and fading out below.
export function rustRun() {
  const map = canvasMap(64, 256, c => {
    const r = random(5527)
    // Many faint, soft, broken dribbles that gather under the middle of the fixing.
    c.filter = 'blur(1.5px)'
    for (let i = 0; i < 150; i++) {
      const x = 32 + (r() - .5) * (r() + .3) * 34, y = r() ** 2.4 * 190, long = 8 + r() ** 2 * 80
      const fall = c.createLinearGradient(0, y, 0, y + long)
      fall.addColorStop(0, `rgba(${i % 3 ? '104,54,22' : '138,82,36'},${.08 + r() * .22})`); fall.addColorStop(1, 'rgba(104,54,22,0)')
      c.fillStyle = fall
      c.beginPath(); c.ellipse(x + Math.sin(y * .07) * 2, y + long / 2, .8 + r() * 3.2, long / 2, 0, 0, 7); c.fill()
    }
  })
  return new T.MeshLambertMaterial({ map, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 })
}

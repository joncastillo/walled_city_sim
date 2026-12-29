import * as T from 'three'
import { random } from '../../../../engine/objects'
import { canvasMap } from '../../../materials/canvas-map'

// Surfaces for a catching grille and what lies on it: rusted wire, torn paper, film and cloth, old timber.

type Ctx = CanvasRenderingContext2D
type Rand = () => number

// Soft round stains, faded to nothing at their edge.
function blots(c: Ctx, r: Rand, w: number, h: number, count: number, far: number, tone: string) {
  for (let i = 0; i < count; i++) {
    const x = r() * w, y = r() * h, size = 2 + r() * r() * far
    const soft = c.createRadialGradient(x, y, 0, x, y, size)
    soft.addColorStop(0, `rgba(${tone},${.2 + r() * .45})`); soft.addColorStop(1, `rgba(${tone},0)`)
    c.fillStyle = soft; c.fillRect(x - size, y - size, size * 2, size * 2)
  }
}

// Galvanising gone dull, with rust broken through it.
export function rustIron(seed: number) {
  const map = canvasMap(256, 256, c => {
    const r = random(seed)
    c.fillStyle = '#77756d'; c.fillRect(0, 0, 256, 256)
    blots(c, r, 256, 256, 260, 26, '108,58,28')
    blots(c, r, 256, 256, 120, 16, '45,28,18')
    blots(c, r, 256, 256, 80, 8, '164,100,48')
    for (let i = 0; i < 1400; i++) { c.fillStyle = r() < .5 ? 'rgba(30,20,12,.5)' : 'rgba(196,188,170,.35)'; c.fillRect(r() * 256, r() * 256, 1 + r() * 2, 1 + r() * 2) }
  })
  // Rust scatters the light. Only the remaining grey zinc catches a narrow highlight.
  const finish = canvasMap(256, 256, c => {
    c.drawImage(map.image, 0, 0)
    const pixels = c.getImageData(0, 0, 256, 256)
    const data = pixels.data
    for (let i = 0; i < data.length; i += 4) {
      const zinc = T.MathUtils.smoothstep(data[i + 2], 45, 120)
      data[i + 1] = 238 - 124 * zinc
      data[i + 2] = 12 + 174 * zinc
    }
    c.putImageData(pixels, 0, 0)
  })
  finish.colorSpace = T.NoColorSpace
  return new T.MeshStandardMaterial({
    map, bumpMap: map, bumpScale: .23, roughnessMap: finish, metalnessMap: finish, metalness: 1,
  })
}

// A torn outline: everything drawn after this stays inside it.
function torn(c: Ctx, r: Rand, size: number) {
  const mid = size / 2, phase = r() * 7
  c.beginPath()
  for (let i = 0; i < 46; i++) {
    const a = i / 46 * Math.PI * 2
    const far = mid * (.7 + .16 * Math.sin(a * 2 + phase) + .09 * Math.sin(a * 5 + phase * 3) + (r() - .5) * .16)
    c.lineTo(mid + Math.cos(a) * far, mid + Math.sin(a) * far)
  }
  c.closePath(); c.clip()
}

export type Scraps = 'paper' | 'film' | 'cloth'
type Skin = Scraps | 'mulch'

// Thin things pass some of the sky through, so from the lane their undersides are not black.
export function scrapSkin(kind: Skin, seed: number) {
  const map = canvasMap(256, 256, c => {
    const r = random(seed)
    torn(c, r, 256)
    c.fillStyle = { paper: '#c2b99f', film: '#c4c6bd', cloth: '#a8a294', mulch: '#3d362a' }[kind]
    c.fillRect(0, 0, 256, 256)
    // A few broad water stains and some grime; many small dots would read as a pattern.
    blots(c, r, 256, 256, 7, 130, '120,92,50')
    blots(c, r, 256, 256, 5, 34, '48,38,26')
    // Dirt worked into the torn edge, where it has lain in the run-off.
    const rim = c.createRadialGradient(128, 128, 60, 128, 128, 122)
    rim.addColorStop(0, 'rgba(52,40,26,0)'); rim.addColorStop(1, 'rgba(52,40,26,.5)')
    c.fillStyle = rim; c.fillRect(0, 0, 256, 256)
    for (let i = 0; i < 500; i++) { c.fillStyle = 'rgba(34,26,16,.45)'; c.fillRect(r() * 256, r() * 256, 1 + r() * r() * 4, 1 + r() * r() * 3) }
    if (kind === 'mulch') {
      // Matted fibre, straw and flakes of pulp.
      for (let i = 0; i < 700; i++) {
        const x = r() * 256, y = r() * 256, a = r() * 7, far = 5 + r() * 26
        c.strokeStyle = ['rgba(20,15,9,.7)', 'rgba(118,100,68,.6)', 'rgba(150,142,120,.45)'][i % 3]; c.lineWidth = 1 + r() * 2
        c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x + Math.cos(a) * far, y + Math.sin(a) * far, x + Math.cos(a + .7) * far * 1.7, y + Math.sin(a + .7) * far * 1.7); c.stroke()
      }
    }
    if (kind === 'paper') {
      // Columns of print, too faded and soaked to read.
      c.fillStyle = 'rgba(48,42,34,.24)'
      for (let col = 0; col < 3; col++) for (let y = 44; y < 214; y += 7) c.fillRect(46 + col * 58, y, 26 + r() * 22, 2)
    }
    if (kind === 'cloth') {
      for (let i = 0; i < 256; i += 3) { c.fillStyle = 'rgba(30,26,20,.22)'; c.fillRect(i, 0, 1, 256); c.fillRect(0, i, 256, 1) }
    } else if (kind !== 'mulch') {
      // Creases: a shadowed side and a lit side.
      c.lineWidth = kind === 'film' ? 3 : 1.5
      for (let i = 0; i < 34; i++) {
        const x = r() * 256, y = r() * 256, dx = (r() - .5) * 120, dy = (r() - .5) * (kind === 'film' ? 220 : 120)
        for (const [shift, tone] of [[0, 'rgba(40,34,24,.3)'], [2.5, 'rgba(255,255,250,.45)']] as const) {
          c.strokeStyle = tone
          c.beginPath(); c.moveTo(x + shift, y); c.quadraticCurveTo(x + dx / 2 + (r() - .5) * 30, y + dy / 2, x + dx + shift, y + dy); c.stroke()
        }
      }
    }
    // Small holes worn or torn through.
    c.globalCompositeOperation = 'destination-out'
    for (let i = 0; i < (kind === 'mulch' ? 46 : 4); i++) { c.beginPath(); c.ellipse(50 + r() * 156, 50 + r() * 156, 2 + r() * 9, 2 + r() * 5, r() * 3, 0, 7); c.fill() }
  })
  const glow = { paper: .09, film: .07, cloth: .04, mulch: .02 }[kind]
  return new T.MeshStandardMaterial({ map, alphaTest: .5, side: T.DoubleSide, roughness: kind === 'film' ? .3 : kind === 'mulch' ? .6 : .82, emissive: '#ffffff', emissiveMap: map, emissiveIntensity: glow })
}

// Weathered offcut timber: long grain, splits from the ends and old nail stains.
export function oldTimber(seed: number) {
  const map = canvasMap(512, 128, c => {
    const r = random(seed)
    c.fillStyle = '#6a5641'; c.fillRect(0, 0, 512, 128)
    for (let i = 0; i < 240; i++) {
      const y = r() * 128
      c.strokeStyle = r() < .65 ? 'rgba(36,24,14,.4)' : 'rgba(170,150,120,.3)'; c.lineWidth = .5 + r() * 2
      c.beginPath(); c.moveTo(r() * 200 - 60, y); c.bezierCurveTo(170, y + (r() - .5) * 9, 340, y + (r() - .5) * 9, 340 + r() * 240, y + (r() - .5) * 6); c.stroke()
    }
    blots(c, r, 512, 128, 40, 44, '28,22,16')
    blots(c, r, 512, 128, 9, 9, '96,44,18')
    c.fillStyle = 'rgba(18,12,8,.8)'
    for (let i = 0; i < 7; i++) c.fillRect(i % 2 ? 0 : 512 - 70 * r(), r() * 128, 20 + r() * 50, 1.5)
  })
  return new T.MeshStandardMaterial({ map, bumpMap: map, bumpScale: 1.2, roughness: .86, emissive: '#ffffff', emissiveMap: map, emissiveIntensity: .03 })
}

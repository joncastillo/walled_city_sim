// Small tiling textures for parts too fine for the photo scans: rubber, braided flex, cloth tape, porcelain, paper,
// leaves and lamp glass. Pale grounds with detail, so a material's colour tints them.
import * as T from 'three'
import { random } from '../../engine/objects'
import { canvasMap } from './canvas-map'

export type FineKind = 'rubber' | 'braid' | 'tape' | 'china' | 'paper' | 'leaf' | 'glass' | 'tube'

// Metres of surface to one picture.
export const fineSpan: Record<FineKind, number> = { rubber: .14, braid: .024, tape: .03, china: .09, paper: .09, leaf: .045, glass: .2, tube: 1 }

const made = new Map<FineKind, T.Texture>()

export function fine(kind: FineKind) {
  let map = made.get(kind)
  if (map) return map
  map = canvasMap(256, 256, c => {
    const r = random(kind.length * 977 + kind.charCodeAt(0))
    const dot = (n: number, size: number, dark: number, light = 0) => {
      for (let i = 0; i < n; i++) {
        c.fillStyle = r() < light ? `rgba(255,250,235,${.1 + r() * .35})` : `rgba(35,28,18,${r() * dark})`
        c.beginPath()
        c.arc(r() * 256, r() * 256, .5 + r() * r() * size, 0, 7)
        c.fill()
      }
    }
    const line = (n: number, color: () => string, width: number, long: number, turn: () => number) => {
      for (let i = 0; i < n; i++) {
        const x = r() * 256, y = r() * 256, a = turn(), l = long * (.3 + r())
        c.strokeStyle = color()
        c.lineWidth = .5 + r() * width
        c.beginPath()
        c.moveTo(x, y)
        c.quadraticCurveTo(x + Math.cos(a) * l * .5 + (r() - .5) * l * .3, y + Math.sin(a) * l * .5, x + Math.cos(a) * l, y + Math.sin(a) * l)
        c.stroke()
      }
    }
    c.fillStyle = '#d8d5cc'
    c.fillRect(0, 0, 256, 256)
    if (kind === 'tube') {
      // A fluorescent tube's glass: across is once round it (seen straight from below at three quarters), up is along it,
      // the length lying in the middle third (tools-project/blender/b1/lamps.py). The top fifth is the batten's lit inside.
      const round = c.createLinearGradient(0, 0, 256, 0)
      for (const [at, grey] of [[0, 188], [.25, 150], [.5, 188], [.62, 232], [.75, 255], [.88, 232], [1, 188]]) round.addColorStop(at, `rgb(${grey},${grey},${grey - 4})`)
      c.fillStyle = round
      c.fillRect(0, 0, 256, 256)
      // Blackened by the filaments at both ends, one worse than the other.
      for (const [end, way, deep] of [[256 / 3, 1, .8], [512 / 3, -1, .55]]) {
        const y = 256 - end, soot = c.createLinearGradient(0, y, 0, y - way * 13)
        soot.addColorStop(0, `rgba(22,14,8,${.3 + deep * .85})`)
        soot.addColorStop(.5, `rgba(66,50,32,${deep * .85})`)
        soot.addColorStop(1, 'rgba(92,74,52,0)')
        c.fillStyle = soot
        c.fillRect(0, Math.min(y, y - way * 13), 256, 13)
        for (let i = 0; i < 40; i++) { c.fillStyle = `rgba(40,30,20,${r() * .45})`; c.fillRect(r() * 256, y - way * r() * 9, 1 + r() * 5, 1) }
      }
      // Dust settled on the upper side and fly specks.
      for (let i = 0; i < 260; i++) { c.fillStyle = `rgba(104,88,60,${r() * .2})`; c.fillRect(r() * 128, 85 + r() * 86, 1 + r() * 9, 1) }
      for (let i = 0; i < 46; i++) { c.fillStyle = `rgba(36,26,16,${.35 + r() * .5})`; c.fillRect(r() * 256, 88 + r() * 80, 1 + r() * 2, 1) }
      const inside = c.createLinearGradient(0, 0, 0, 51)
      for (const [at, grey] of [[0, 34], [.3, 70], [.5, 104], [.7, 70], [1, 34]]) inside.addColorStop(at, `rgb(${grey},${grey},${grey - 8})`)
      c.fillStyle = inside
      c.fillRect(0, 0, 256, 51)
      for (let i = 0; i < 500; i++) { c.fillStyle = `rgba(30,20,10,${r() * .35})`; c.fillRect(r() * 256, r() * 51, 1 + r() * 4, 1) }
      return
    }
    if (kind === 'rubber') {
      // Dust caught along the top, old whitewash splashes and fine cracks.
      dot(60, 34, .3, .3)
      dot(2600, 3, .55, .35)
      line(260, () => `rgba(30,22,14,${.2 + r() * .4})`, 1.4, 14, () => Math.PI / 2 + (r() - .5))
      line(70, () => `rgba(240,232,210,${.15 + r() * .3})`, 3, 40, () => (r() - .5) * .4)
    } else if (kind === 'braid' || kind === 'tape') {
      const step = kind === 'braid' ? 16 : 9
      for (let x = -256; x < 512; x += step) {
        c.strokeStyle = 'rgba(30,22,14,.42)'
        c.lineWidth = step * .32
        for (const way of [1, -1]) {
          if (kind === 'tape' && way < 0) continue
          c.beginPath()
          c.moveTo(x, 0)
          c.lineTo(x + way * 256, 256)
          c.stroke()
        }
      }
      if (kind === 'tape') for (let y = 0; y < 256; y += step) { c.fillStyle = 'rgba(30,22,14,.3)'; c.fillRect(0, y, 256, 2) }
      for (const y of [0, 128]) { c.fillStyle = 'rgba(20,14,8,.22)'; c.fillRect(0, y, 256, 26) }
      dot(1400, 4, .5, .2)
    } else if (kind === 'china') {
      dot(70, 60, .5)
      for (let y = 0; y < 256; y += 64) { c.fillStyle = 'rgba(96,70,36,.34)'; c.fillRect(0, y, 256, 22) }
      line(90, () => `rgba(70,52,28,${.25 + r() * .35})`, .8, 36, () => r() * 7)
      dot(500, 3, .6)
    } else if (kind === 'paper') {
      dot(60, 46, .42, .35)
      line(900, () => `rgba(120,104,76,${.1 + r() * .2})`, .8, 7, () => r() * 7)
      // Columns of print and a few hard creases.
      for (let y = 24; y < 232; y += 13) for (let x = 14; x < 240; x += 6) if (r() < .68) { c.fillStyle = `rgba(30,26,22,${.45 + r() * .4})`; c.fillRect(x, y + r() * 2, 2 + r() * 3, 6) }
      line(16, () => 'rgba(60,46,28,.45)', 1.5, 190, () => r() * 7)
      line(16, () => 'rgba(255,252,240,.55)', 1.5, 190, () => r() * 7)
    } else if (kind === 'leaf') {
      dot(900, 9, .4, .25)
      for (let y = 0; y <= 256; y += 128) {
        line(1, () => 'rgba(50,36,14,.8)', 0, 0, () => 0)
        c.fillStyle = 'rgba(50,36,14,.75)'
        c.fillRect(0, y - 3, 256, 6)
        for (let x = 0; x < 256; x += 32) for (const side of [-1, 1]) {
          c.strokeStyle = 'rgba(60,44,18,.6)'
          c.lineWidth = 2.5
          c.beginPath()
          c.moveTo(x, y)
          c.quadraticCurveTo(x + 26, y + side * 16, x + 52, y + side * 60)
          c.stroke()
        }
      }
    } else {
      c.fillStyle = '#ffffff'
      c.fillRect(0, 0, 256, 256)
      dot(50, 30, .1)
      dot(700, 2.4, .35)
    }
  })
  map.colorSpace = T.SRGBColorSpace
  map.wrapS = map.wrapT = T.RepeatWrapping
  map.anisotropy = 8
  if (kind === 'tube') { map.wrapS = T.RepeatWrapping; map.repeat.set(.5, 1) }
  made.set(kind, map)
  return map
}

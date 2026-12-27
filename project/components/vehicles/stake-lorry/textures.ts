import * as T from 'three'
import { random } from '../../../../engine/objects'
import { canvasMap } from '../../../materials/canvas-map'

// Small painted pictures for the bed, the load and the running gear.
const made = new Map<string, T.CanvasTexture>()
function once(key: string, w: number, h: number, draw: (c: CanvasRenderingContext2D) => void) {
  let map = made.get(key)
  if (!map) made.set(key, map = canvasMap(w, h, draw))
  return map
}

// A ground colour broken by soft blotches and specks.
export function mottled(ground: string, seed: number, inks: string[], count = 160) {
  return once('mottled' + ground + seed, 256, 256, c => {
    const r = random(seed)
    c.fillStyle = ground
    c.fillRect(0, 0, 256, 256)
    for (let i = 0; i < count; i++) {
      const ink = inks[i % inks.length], x = r() * 256, y = r() * 256, size = 3 + r() * r() * 34
      const fade = c.createRadialGradient(x, y, 0, x, y, size)
      fade.addColorStop(0, ink); fade.addColorStop(1, ink.slice(0, 7) + '00')
      c.fillStyle = fade
      c.fillRect(x - size, y - size, size * 2, size * 2)
    }
    for (let i = 0; i < 900; i++) {
      c.fillStyle = inks[i % inks.length]
      c.fillRect(r() * 256, r() * 256, 1 + r() * 2, 1 + r() * 2)
    }
  })
}

export function weave(ground: string, step: number) {
  return once('weave' + ground + step, 256, 256, c => {
    c.fillStyle = ground
    c.fillRect(0, 0, 256, 256)
    const r = random(step)
    for (let at = 0; at < 256; at += step) {
      c.fillStyle = 'rgba(40,28,10,' + (.18 + r() * .2) + ')'
      c.fillRect(at, 0, step * .35, 256)
      c.fillStyle = 'rgba(255,244,210,' + (.08 + r() * .12) + ')'
      c.fillRect(0, at, 256, step * .4)
    }
  })
}

// Eight weathered boards, one under another: grain, knots, silvered ends and dark round the old fixings.
export function boards() {
  return once('boards', 1024, 1024, c => {
    const r = random(377), tones = ['#76583a', '#6b5036', '#806447', '#665443', '#745236', '#7d6a52', '#5f4a35', '#715a40']
    tones.forEach((tone, row) => {
      const top = row * 128
      c.save()
      c.beginPath(); c.rect(0, top, 1024, 128); c.clip()
      c.fillStyle = tone
      c.fillRect(0, top, 1024, 128)
      for (let i = 0; i < 110; i++) {
        c.strokeStyle = i % 4 ? 'rgba(40,24,10,' + (.14 + r() * .32) + ')' : 'rgba(216,196,160,.24)'
        c.lineWidth = .6 + r() * 2
        const y = top + r() * 128, x = r() * 1200 - 100, far = 90 + r() * 420
        c.beginPath(); c.moveTo(x, y); c.bezierCurveTo(x + far * .3, y + r() * 8 - 4, x + far * .7, y + r() * 8 - 4, x + far, y); c.stroke()
      }
      for (let i = 0; i < 3; i++) {
        const x = r() * 1024, y = top + 20 + r() * 88
        c.fillStyle = 'rgba(38,22,10,.8)'; c.beginPath(); c.ellipse(x, y, 5 + r() * 9, 3 + r() * 4, 0, 0, 7); c.fill()
        c.strokeStyle = 'rgba(52,32,16,.6)'; c.lineWidth = 2; c.beginPath(); c.ellipse(x, y, 15, 9, 0, 0, 7); c.stroke()
      }
      for (let i = 0; i < 26; i++) {
        const x = r() * 1024, y = top + r() * 128, size = 16 + r() * 74, fade = c.createRadialGradient(x, y, 0, x, y, size)
        fade.addColorStop(0, i % 3 ? 'rgba(146,142,130,.42)' : 'rgba(26,18,10,.45)'); fade.addColorStop(1, 'rgba(120,112,98,0)')
        c.fillStyle = fade; c.fillRect(x - size, y - size, size * 2, size * 2)
      }
      // Splits from the ends, and dirt along both edges.
      c.strokeStyle = 'rgba(20,12,6,.8)'; c.lineWidth = 2
      for (const [x, way] of [[0, 1], [1024, -1]]) {
        const y = top + 30 + r() * 70
        c.beginPath(); c.moveTo(x, y); c.lineTo(x + way * (30 + r() * 110), y + r() * 14 - 7); c.stroke()
      }
      c.fillStyle = 'rgba(24,16,8,.45)'
      c.fillRect(0, top, 1024, 7); c.fillRect(0, top + 121, 1024, 7)
      c.restore()
    })
  })
}

// Proofed canvas: weave, creases from folding worn pale along the ridge, seams, patches and roped wear.
export function sheetMap(color: string) {
  return once('sheet' + color, 1024, 1024, c => {
    const r = random(911)
    c.fillStyle = color
    c.fillRect(0, 0, 1024, 1024)
    for (let i = 0; i < 130; i++) {
      const x = r() * 1024, y = r() * 1024, s = 20 + r() * 110, fade = c.createRadialGradient(x, y, 0, x, y, s)
      fade.addColorStop(0, i % 3 ? 'rgba(60,48,30,.34)' : 'rgba(196,196,162,.3)'); fade.addColorStop(1, 'rgba(90,74,48,0)')
      c.fillStyle = fade; c.fillRect(x - s, y - s, s * 2, s * 2)
    }
    for (let x = 0; x < 1024; x += 3) { c.fillStyle = x % 2 ? 'rgba(10,12,6,.07)' : 'rgba(255,250,225,.04)'; c.fillRect(x, 0, 1, 1024) }
    for (let y = 0; y < 1024; y += 3) { c.fillStyle = y % 2 ? 'rgba(10,12,6,.07)' : 'rgba(255,250,225,.04)'; c.fillRect(0, y, 1024, 1) }
    for (let i = 0; i < 120; i++) {
      const x = r() * 1024, y = r() * 1024, a = r() * Math.PI, far = 30 + r() * 130
      c.lineWidth = 1 + r() * 2
      for (const [shift, ink] of [[0, 'rgba(212,212,180,.28)'], [3, 'rgba(8,10,4,.3)']] as const) {
        c.strokeStyle = ink; c.beginPath(); c.moveTo(x, y + shift); c.lineTo(x + Math.cos(a) * far, y + Math.sin(a) * far + shift); c.stroke()
      }
    }
    // The wear the three ropes have rubbed into it.
    for (const u of [.14, .5, .85]) {
      c.fillStyle = 'rgba(190,184,150,.26)'; c.fillRect(u * 1024 - 12, 0, 24, 1024)
      c.fillStyle = 'rgba(30,24,14,.3)'; c.fillRect(u * 1024 - 22, 0, 8, 1024)
    }
    c.setLineDash([7, 5]); c.lineWidth = 2; c.strokeStyle = 'rgba(206,196,160,.55)'
    for (const x of [268, 700]) {
      c.fillStyle = 'rgba(20,22,12,.3)'; c.fillRect(x, 0, 10, 1024)
      for (const d of [2, 8]) { c.beginPath(); c.moveTo(x + d, 0); c.lineTo(x + d, 1024); c.stroke() }
    }
    for (const [x, y, w, h, ink] of [[330, 420, 90, 110, '#6f6a46'], [760, 640, 62, 120, '#4d5c4c']] as const) {
      c.fillStyle = ink; c.fillRect(x, y, w, h); c.strokeRect(x + 5, y + 5, w - 10, h - 10)
    }
    c.setLineDash([])
    for (const y of [0, 1000]) {
      c.fillStyle = 'rgba(16,18,10,.4)'; c.fillRect(0, y, 1024, 24)
      for (let x = 20; x < 1024; x += 64) {
        c.fillStyle = '#8f7b45'; c.beginPath(); c.arc(x, y + 12, 6, 0, 7); c.fill()
        c.fillStyle = '#15160f'; c.beginPath(); c.arc(x, y + 12, 3, 0, 7); c.fill()
      }
    }
    // Road dust settled along both hems.
    for (const [from, to] of [[1024, 820], [0, 204]]) {
      const dust = c.createLinearGradient(0, from, 0, to)
      dust.addColorStop(0, 'rgba(120,102,72,.5)'); dust.addColorStop(1, 'rgba(120,102,72,0)')
      c.fillStyle = dust; c.fillRect(0, Math.min(from, to), 1024, Math.abs(to - from))
    }
  })
}

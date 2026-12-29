import * as T from 'three'
import { random } from '../../../../engine/objects'
import { canvasMap } from '../../../materials/canvas-map'

// The bicycle's own skins: chipped stove enamel, a treaded tyre with a paler side wall, and dulled chrome.
const made = new Map<string, T.MeshStandardMaterial>()

/**
 * The enamel map runs once round a tube (across) and ENAMEL_RUN metres along it (down), so whoever uses it lays
 * its UVs that way. Each tube takes a different stretch of the run, so the same chips do not come round again.
 */
export const ENAMEL_RUN = 1.2

export function frameEnamel(color: string) {
  let paint = made.get(color)
  if (paint) return paint
  const seed = parseInt(color.slice(1), 16) % 99991
  // Faded by years of daylight, a little greyer than the paint as sold.
  const faded = '#' + new T.Color(color).lerp(new T.Color('#77756c'), .08).getHexString()
  // A pixel is about half a millimetre round the tube and one along it, so marks are drawn half as tall as wide.
  const chips = (() => {
    const r = random(seed)
    return Array.from({ length: 46 }, (_, i) => ({ x: 12 + r() * 232, y: r() * 1024, s: .8 + r() ** 4 * 6, turn: r() * 3, bare: i % 5 === 0 }))
  })()
  const spot = (c: CanvasRenderingContext2D, x: number, y: number, w: number, turn: number, fill: string) => {
    c.fillStyle = fill
    c.beginPath(); c.ellipse(x, y, w, w * .6, turn, 0, Math.PI * 2); c.fill()
  }
  const map = canvasMap(256, 1024, c => {
    const r = random(seed + 1)
    c.fillStyle = faded
    c.fillRect(0, 0, 256, 1024)
    // Uneven fading and road film.
    for (let i = 0; i < 90; i++) spot(c, r() * 256, r() * 1024, 10 + r() * 34, r() * 3, i % 2 ? '#b8ae960a' : '#120e0a12')
    // Fine scratches from kerbs, walls and other handlebars.
    for (let i = 0; i < 160; i++) {
      c.fillStyle = i % 3 ? '#d8d2c024' : '#0a080640'
      c.fillRect(r() * 256, r() * 1024, 1, 3 + r() * 16)
    }
    // Small chips down to primer or bare steel, only some with a faint run of rust below.
    for (const [i, { x, y, s, turn, bare }] of chips.entries()) {
      if (i % 3 === 0) spot(c, x, y + s * .5, s * 1.7, turn, '#7a40202e')
      spot(c, x, y, s, turn, bare ? '#8b877c' : '#4a2815')
      if (s > 3) spot(c, x + s * .2, y, s * .45, turn, '#7d4a26')
    }
    for (let i = 0; i < 1800; i++) {
      c.fillStyle = i % 5 ? '#a2957824' : '#5a3a1c40'
      c.fillRect(r() * 256, r() * 1024, 1 + r() * 2, 1)
    }
  })
  // Sound enamel still shines; chips and rust do not.
  const roughnessMap = canvasMap(256, 1024, c => {
    const r = random(seed + 2)
    c.fillStyle = '#5c5c5c'
    c.fillRect(0, 0, 256, 1024)
    for (let i = 0; i < 120; i++) spot(c, r() * 256, r() * 1024, 8 + r() * 30, r() * 3, i % 2 ? '#a0a0a030' : '#30303030')
    for (const { x, y, s, turn, bare } of chips) spot(c, x, y, s, turn, bare ? '#707070' : '#e0e0e0')
  })
  roughnessMap.colorSpace = T.NoColorSpace
  paint = new T.MeshStandardMaterial({ map, roughnessMap, roughness: 1, metalness: .15, envMapIntensity: .55, emissive: '#ffffff', emissiveMap: map, emissiveIntensity: .045 })
  made.set(color, paint)
  return paint
}

export function tyre() {
  let rubber = made.get('tyre')
  if (rubber) return rubber
  const r = random(911)
  // Across the map runs round the wheel; down it runs round the tyre's section, tread at top and bottom edges.
  const map = canvasMap(1024, 64, c => {
    c.fillStyle = '#2b2b28'
    c.fillRect(0, 0, 1024, 64)
    // The side walls are greyer and ribbed.
    for (const y of [12, 40]) {
      c.fillStyle = '#4d4a42'
      c.fillRect(0, y, 1024, 12)
      c.fillStyle = '#2f2e2a'
      for (const d of [3, 8]) c.fillRect(0, y + d, 1024, 1.5)
    }
    c.strokeStyle = '#0c0c0b'
    c.lineWidth = 2.5
    for (let x = 0; x < 1024; x += 10) for (const [y, lean] of [[0, 7], [64, -7]]) {
      c.beginPath(); c.moveTo(x, y); c.lineTo(x + 5, y + lean); c.stroke()
    }
    for (let i = 0; i < 1500; i++) {
      c.fillStyle = i % 3 ? '#8a7c6238' : '#00000050'
      c.fillRect(r() * 1024, r() * 64, 1 + r() * 4, 1 + r() * 2)
    }
  })
  rubber = new T.MeshStandardMaterial({ map, bumpMap: map, bumpScale: 1.5, roughness: .86, envMapIntensity: .2 })
  made.set('tyre', rubber)
  return rubber
}

export function chrome() {
  let metal = made.get('chrome')
  if (metal) return metal
  // Hairline scuffs and small dull pits break up the reflections on plated steel.
  const roughnessMap = canvasMap(256, 128, c => {
    const r = random(147)
    c.fillStyle = '#525252'
    c.fillRect(0, 0, 256, 128)
    for (let i = 0; i < 450; i++) {
      c.fillStyle = i % 3 ? '#ffffff26' : '#12121250'
      c.fillRect(r() * 256, r() * 128, 1 + r() * 26, .6)
    }
    c.fillStyle = '#bcbcbc'
    for (let i = 0; i < 120; i++) c.fillRect(r() * 256, r() * 128, 1 + r(), 1)
  })
  roughnessMap.colorSpace = T.NoColorSpace
  metal = new T.MeshStandardMaterial({
    color: '#c3c2ba', roughnessMap, roughness: 1, metalness: .72, envMapIntensity: .75,
    emissive: '#c3c2ba', emissiveIntensity: .03,
  })
  made.set('chrome', metal)
  return metal
}

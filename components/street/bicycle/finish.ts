import * as T from 'three'
import { random } from '../../../engine/objects'
import { canvasMap } from '../../../materials/canvas-map'

// The bicycle's own skins: chipped stove enamel, a treaded tyre with a paler side wall, and dulled chrome.
const made = new Map<string, T.MeshStandardMaterial>()

export function frameEnamel(color: string) {
  let paint = made.get(color)
  if (paint) return paint
  const r = random(parseInt(color.slice(1), 16) % 99991)
  // Faded by years of daylight, a little lighter than the paint as sold.
  const faded = '#' + new T.Color(color).lerp(new T.Color('#6f6e66'), .08).multiplyScalar(.5).getHexString()
  const map = canvasMap(256, 256, c => {
    c.fillStyle = faded
    c.fillRect(0, 0, 256, 256)
    for (let i = 0; i < 220; i++) {
      const x = r() * 256, y = r() * 256
      c.fillStyle = i % 3 ? '#b9b0980e' : '#14100c22'
      c.fillRect(x, y, 2 + r() * 9, 6 + r() * 36)
    }
    // Chips down to primer, each with rust spreading from it.
    for (let i = 0; i < 130; i++) {
      const x = r() * 256, y = r() * 256, s = .8 + r() ** 3 * 7
      c.fillStyle = '#8a48207a'
      c.beginPath(); c.ellipse(x, y + s * .3, s * 1.5, s * 1.9, 0, 0, Math.PI * 2); c.fill()
      c.fillStyle = i % 6 ? '#3d2112' : '#6d6a60'
      c.beginPath(); c.ellipse(x, y, s * .7, s, r() * 3, 0, Math.PI * 2); c.fill()
    }
    for (let i = 0; i < 1400; i++) {
      c.fillStyle = i % 5 ? '#a2957838' : '#5a3a1c60'
      c.fillRect(r() * 256, r() * 256, 1 + r() * 2, 1 + r() * 2)
    }
  })
  paint = new T.MeshStandardMaterial({ map, roughness: .5, metalness: .15, envMapIntensity: .12, emissive: '#ffffff', emissiveMap: map, emissiveIntensity: .02 })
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
  if (!metal) made.set('chrome', metal = new T.MeshStandardMaterial({ color: '#a9a79c', roughness: .34, metalness: .7, envMapIntensity: .3 }))
  return metal
}

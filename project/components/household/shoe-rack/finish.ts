import * as T from 'three'
import { canvasMap } from '../../../materials/canvas-map'
import { random } from '../../../../engine/objects'

// Surfaces of the shoe rack and what stands on it. Each map is painted once, near white where a colour tints it.
type Draw = (c: CanvasRenderingContext2D, r: () => number) => void
const made = new Map<string, T.MeshStandardMaterial>()
const kept = (key: string, make: () => T.MeshStandardMaterial) => made.get(key) ?? made.set(key, make()).get(key)!
const maps = new Map<string, T.Texture>()
const map = (key: string, w: number, h: number, seed: number, draw: Draw) =>
  maps.get(key) ?? maps.set(key, canvasMap(w, h, c => draw(c, random(seed)))).get(key)!

function speck(c: CanvasRenderingContext2D, r: () => number, w: number, h: number, count: number, inks: string[], long = 3, wide = 1.5) {
  for (let i = 0; i < count; i++) {
    c.fillStyle = inks[i % inks.length]
    c.beginPath()
    c.ellipse(r() * w, r() * h, .4 + r() ** 3 * long, .4 + r() * wide, r() * 3, 0, 7)
    c.fill()
  }
}

// Old bamboo: long fibres, yellowed to brown in blotches, with black flecks and scuffs.
const cane = () => map('cane', 512, 128, 17, (c, r) => {
  c.fillStyle = '#b08a4c'
  c.fillRect(0, 0, 512, 128)
  speck(c, r, 512, 128, 70, ['#6e4a2240', '#d9b97840', '#8a5a2838'], 46, 16)
  for (let i = 0; i < 420; i++) {
    c.fillStyle = i % 3 ? '#5c3c1a45' : '#e8cd9240'
    c.fillRect(r() * 512, r() * 128, 14 + r() * 120, .6 + r())
  }
  speck(c, r, 512, 128, 500, ['#2e1c0c90', '#f0dcae50'], 3, 1)
})
export const bamboo = () => kept('bamboo', () => new T.MeshStandardMaterial({ map: cane(), roughness: .46, bumpMap: cane(), bumpScale: .4 }))
export const node = () => kept('node', () => new T.MeshStandardMaterial({ map: cane(), color: '#8a6a48', roughness: .55 }))

// Creased leather or vinyl: pores, cracks and the pale bloom of dust.
const hide = () => map('hide', 256, 256, 29, (c, r) => {
  c.fillStyle = '#e9e6e2'
  c.fillRect(0, 0, 256, 256)
  speck(c, r, 256, 256, 2600, ['#00000030', '#ffffff80', '#00000018'], 1.6, 1.2)
  c.lineWidth = .7
  for (let i = 0; i < 240; i++) {
    const x = r() * 256, y = r() * 256
    c.strokeStyle = i % 4 ? '#00000040' : '#ffffff'
    c.beginPath()
    c.moveTo(x, y)
    c.quadraticCurveTo(x + r() * 14 - 7, y + r() * 8 - 4, x + r() * 26 - 13, y + r() * 10 - 5)
    c.stroke()
  }
})
export const leather = (color: string, roughness = .38) => kept('leather' + color + roughness, () =>
  new T.MeshStandardMaterial({ map: hide(), bumpMap: hide(), bumpScale: .5, color, roughness, vertexColors: true }))

// Plain weave canvas, greyed by washing.
const weave = () => map('weave', 256, 256, 41, (c, r) => {
  c.fillStyle = '#e6e3da'
  c.fillRect(0, 0, 256, 256)
  for (let i = 0; i < 256; i += 3) {
    c.fillStyle = '#00000022'
    c.fillRect(i, 0, 1, 256)
    c.fillRect(0, i, 256, 1)
  }
  speck(c, r, 256, 256, 90, ['#6a5a3a14', '#4a3a2010'], 22, 16)
  speck(c, r, 256, 256, 900, ['#4a3a2038', '#ffffff90'], 1.8, 1)
})
export const cloth = (color: string) => kept('cloth' + color, () =>
  new T.MeshStandardMaterial({ map: weave(), bumpMap: weave(), bumpScale: 1.2, color, roughness: .88, vertexColors: true }))

const grit = () => map('grit', 256, 256, 61, (c, r) => {
  c.fillStyle = '#e4dfd6'
  c.fillRect(0, 0, 256, 256)
  speck(c, r, 256, 256, 1500, ['#2a201450', '#ffffff60', '#5a4a3040'], 3, 2)
})
export const rubber = (color: string, roughness = .8) => kept('rubber' + color + roughness, () =>
  new T.MeshStandardMaterial({ map: grit(), color, roughness }))

// The footbed of a worn shoe or sandal, heel at the foot of the picture: heel, ball and five toes pressed dark.
export const footbed = (color: string) => kept('bed' + color, () => new T.MeshStandardMaterial({
  color, roughness: .72, map: map('footbed', 128, 256, 73, (c, r) => {
    c.fillStyle = '#e2ded6'
    c.fillRect(0, 0, 128, 256)
    // Soft edged, so that wear fades into the sole and never reads as a printed spot.
    const press = (x: number, y: number, rx: number, ry: number, ink: number) => {
      c.save()
      c.translate(x, y)
      c.scale(rx, ry)
      const fade = c.createRadialGradient(0, 0, 0, 0, 0, 1)
      fade.addColorStop(0, `rgba(70,52,32,${ink})`)
      fade.addColorStop(.55, `rgba(70,52,32,${ink * .7})`)
      fade.addColorStop(1, 'rgba(70,52,32,0)')
      c.fillStyle = fade
      c.fillRect(-1, -1, 2, 2)
      c.restore()
    }
    press(64, 210, 38, 40, .34)
    press(60, 92, 50, 36, .3)
    press(66, 150, 24, 50, .14)
    for (let i = 0; i < 5; i++) press(30 + i * 17, 44 + i * i * 2.4, 10 - i * .7, 13 - i, .34)
    speck(c, r, 128, 256, 700, ['#3a2a1a40', '#ffffff50'], 2, 1.5)
  }),
}))

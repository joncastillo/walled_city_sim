// The almirah's surfaces, drawn once and shared by every copy. A tiling map covers .8 m.
import * as T from 'three'
import { random } from '../../../../engine/objects'
import { canvasMap } from '../../../materials/canvas-map'

type Draw = (c: CanvasRenderingContext2D, r: () => number) => void
const size = 512

// Repeats a mark across the edges, so the tile shows no join.
function wrapped(c: CanvasRenderingContext2D, x: number, y: number, mark: (x: number, y: number) => void) {
  for (const dx of [-size, 0, size]) for (const dy of [-size, 0, size]) {
    c.save(); mark(x + dx, y + dy); c.restore()
  }
}
function blot(c: CanvasRenderingContext2D, x: number, y: number, radius: number, ink: string, strength: number) {
  const g = c.createRadialGradient(x, y, 0, x, y, radius)
  g.addColorStop(0, `rgba(${ink},${strength})`); g.addColorStop(1, `rgba(${ink},0)`)
  c.fillStyle = g; c.fillRect(x - radius, y - radius, radius * 2, radius * 2)
}

// Old brushed enamel over timber: brush lines and grain showing through, uneven fading, grime specks and scratches.
const timber = (base: string, grain: number): Draw => (c, r) => {
  c.fillStyle = base; c.fillRect(0, 0, size, size)
  for (let i = 0; i < 70; i++) {
    const x = r() * size, y = r() * size, far = 18 + r() * r() * 90, pale = r() < .4, strength = .04 + r() * .11
    wrapped(c, x, y, (px, py) => blot(c, px, py, far, pale ? '226,214,170' : '28,22,10', strength))
  }
  for (let i = 0; i < 900; i++) {
    const x = r() * size, y = r() * size, long = 20 + r() * 110
    const ink = r() < .55 ? `rgba(20,16,6,${.04 + r() * .09})` : `rgba(240,230,190,${.03 + r() * .06})`
    wrapped(c, x, y, (px, py) => { c.fillStyle = ink; c.fillRect(px, py, .7 + r() * .3, long) })
  }
  for (let i = 0; i < grain; i++) {
    const x = r() * size, bend = r() * 24 - 12
    c.strokeStyle = `rgba(16,10,2,${.07 + r() * .13})`; c.lineWidth = .8 + r() * 1.8
    c.beginPath(); c.moveTo(x, 0); c.bezierCurveTo(x + bend, size * .33, x - bend, size * .66, x, size); c.stroke()
  }
  for (let i = 0; i < 700; i++) {
    c.fillStyle = r() < .75 ? 'rgba(24,18,8,.2)' : 'rgba(222,210,170,.2)'
    c.fillRect(r() * size, r() * size, 1, 1 + r())
  }
  for (let i = 0; i < 45; i++) {
    const x = r() * size, y = r() * size
    c.strokeStyle = `rgba(214,200,160,${.12 + r() * .2})`; c.lineWidth = .8
    c.beginPath(); c.moveTo(x, y); c.lineTo(x + r() * 40 - 20, y + r() * 14 - 7); c.stroke()
  }
}
// Gloss worn unevenly: rough where handled and dusty, smoother in streaks.
const sheen: Draw = (c, r) => {
  c.fillStyle = '#a8a8a8'; c.fillRect(0, 0, size, size)
  for (let i = 0; i < 120; i++) {
    const x = r() * size, y = r() * size, far = 10 + r() * 70, ink = r() < .5 ? '255,255,255' : '80,80,80'
    wrapped(c, x, y, (px, py) => blot(c, px, py, far, ink, .5))
  }
  for (let i = 0; i < 600; i++) { c.fillStyle = r() < .5 ? 'rgba(60,60,60,.3)' : 'rgba(240,240,240,.3)'; c.fillRect(r() * size, r() * size, 1, 10 + r() * 60) }
}
// Flakes down to the pale undercoat and, in their middles, to bare wood. Clear elsewhere.
const flakes: Draw = (c, r) => {
  const flake = (x: number, y: number, far: number, ink: string) => {
    c.fillStyle = ink; c.beginPath()
    for (let k = 0; k < 11; k++) {
      const a = k / 11 * Math.PI * 2, d = far * (.35 + r() * .9)
      c.lineTo(x + Math.cos(a) * d, y + Math.sin(a) * d * 1.3)
    }
    c.fill()
  }
  for (let i = 0; i < 34; i++) {
    // Bunched towards the middle of the patch, thinning to its ends.
    const x = size / 2 + (r() - r()) * size * .42, y = size / 2 + (r() - r()) * size * .42, far = 4 + r() * r() * 34
    flake(x, y, far, 'rgba(146,140,104,.75)')
    if (r() < .75) flake(x, y, far * .72, r() < .5 ? 'rgba(84,58,34,.9)' : 'rgba(58,40,24,.9)')
  }
}
const dirt: Draw = (c, r) => {
  for (let i = 0; i < 46; i++) blot(c, size / 2 + (r() - r()) * size * .28, size / 2 + (r() - r()) * size * .28, 30 + r() * 100, '24,16,6', .05 + r() * .1)
  for (let i = 0; i < 260; i++) { c.fillStyle = 'rgba(20,12,4,.3)'; c.fillRect(size / 2 + (r() - r()) * size * .42, size / 2 + (r() - r()) * size * .42, 2 + r() * 3, 2 + r() * 3) }
}
// A thin printed cotton, its small sprigs faded.
const sprigs: Draw = (c, r) => {
  c.fillStyle = '#b7a88a'; c.fillRect(0, 0, size, size)
  for (let y = 16; y < size; y += 42) for (let x = 16 + (y % 84 ? 21 : 0); x < size; x += 42) {
    c.fillStyle = '#6f7656'; c.fillRect(x - 2, y + 3, 3, 13)
    c.fillStyle = r() < .7 ? '#94584a' : '#a5793f'
    for (let k = 0; k < 5; k++) { c.beginPath(); c.arc(x + Math.cos(k * 1.26) * 6, y + Math.sin(k * 1.26) * 6, 4, 0, Math.PI * 2); c.fill() }
  }
  for (let i = 0; i < 60; i++) blot(c, r() * size, r() * size, 20 + r() * 60, '70,54,30', .14)
}

function map(draw: Draw, seed: number, data = false) {
  const texture = canvasMap(size, size, c => draw(c, random(seed)))
  if (data) texture.colorSpace = T.NoColorSpace
  return texture
}
let gloss: T.Texture | undefined
function painted(base: string, seed: number, grain: number, roughness: number) {
  gloss ??= map(sheen, 71, true)
  return new T.MeshStandardMaterial({ map: map(timber(base, grain), seed), roughnessMap: gloss, bumpMap: gloss, bumpScale: .35, roughness })
}
const plain = (color: string, roughness: number, metalness = 0) => new T.MeshStandardMaterial({ color, roughness, metalness, side: T.DoubleSide })
const overlay = (draw: Draw, seed: number) => new T.MeshStandardMaterial({ map: map(draw, seed), roughness: .85, transparent: true,
  depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 })

const recipes = {
  paint: () => painted('#66714a', 11, 8, .72),
  panel: () => painted('#59382a', 23, 40, .62),
  wood: () => painted('#4a2e1b', 37, 45, .66),
  leather: () => painted('#6e3b2a', 41, 0, .8),
  vinyl: () => painted('#3d5560', 43, 0, .6),
  canvas: () => painted('#8a7448', 47, 0, .95),
  card: () => painted('#9a7b52', 53, 0, 1),
  inside: () => plain('#17110c', .95),
  brass: () => plain('#9c8146', .42, .75),
  iron: () => plain('#4b453d', .55, .6),
  rust: () => plain('#5c3520', .85, .2),
  red: () => plain('#8c2119', .8),
  cord: () => plain('#b59f6c', .95),
  curtain: () => new T.MeshStandardMaterial({ map: map(sprigs, 61), roughness: .95, side: T.DoubleSide }),
  glass: () => new T.MeshStandardMaterial({ color: '#c3d2c8', roughness: .12, metalness: .2, transparent: true, opacity: .2, depthWrite: false }),
  chips: () => overlay(flakes, 67),
  grime: () => overlay(dirt, 73),
}
export type Finish = keyof typeof recipes

const made = new Map<Finish, T.Material>()
export function finish(name: Finish) {
  let material = made.get(name)
  if (!material) {
    made.set(name, material = recipes[name]())
    material.name = 'almirah-' + name
  }
  return material
}

import * as T from 'three'
import { random } from '../../../../engine/objects'
import { canvasMap } from '../../../materials/canvas-map'
import type { Parts } from '.'

// The surfaces of stored things. Each picture is near white, so the object's own colour tints it: woven and
// faded cloth, chipped enamel, grained and knocked timber, plaited straw and smudged tin.
export type Surface = 'cloth' | 'enamel' | 'wood' | 'straw' | 'tin'

const draw: Record<Surface, (c: CanvasRenderingContext2D, r: () => number) => void> = {
  cloth(c, r) {
    for (let i = 0; i < 128; i += 2) {
      c.fillStyle = `rgba(60,40,30,${.05 + r() * .1})`
      c.fillRect(i, 0, 1, 128)
      c.fillStyle = `rgba(60,40,30,${.05 + r() * .1})`
      c.fillRect(0, i, 128, 1)
    }
    // Creases and the fold line, a shade with a worn light edge.
    for (let i = 0; i < 7; i++) {
      const y = r() * 128
      c.fillStyle = 'rgba(40,24,18,.2)'
      c.fillRect(0, y, 128, 2 + r() * 3)
      c.fillStyle = 'rgba(255,255,255,.55)'
      c.fillRect(r() * 60, y + 4, 30 + r() * 80, 1.5)
    }
  },
  enamel(c, r) {
    for (let i = 0; i < 260; i++) {
      c.fillStyle = 'rgba(120,90,50,.18)'
      c.fillRect(r() * 128, r() * 128, 1, 1 + r() * 3)
    }
    // Chips down to the black iron, each with a rusty lip.
    for (let i = 0; i < 9; i++) {
      const x = r() * 128, y = i % 2 ? r() * 24 : 104 + r() * 24, size = 1.2 + r() * 3
      for (const [colour, scale] of [['rgba(140,80,36,.8)', 1.7], ['#2a2622', 1]] as const) {
        c.fillStyle = colour
        c.beginPath()
        c.ellipse(x, y, size * scale, size * scale * .7, r() * 3, 0, 7)
        c.fill()
      }
    }
  },
  wood(c, r) {
    for (let i = 0; i < 70; i++) {
      const y = r() * 128
      c.strokeStyle = `rgba(36,20,8,${.12 + r() * .3})`
      c.lineWidth = .6 + r() * 1.8
      c.beginPath()
      c.moveTo(0, y)
      c.bezierCurveTo(40, y + r() * 8 - 4, 88, y + r() * 8 - 4, 128, y)
      c.stroke()
    }
    for (let i = 0; i < 40; i++) {
      c.fillStyle = 'rgba(255,238,200,.5)'
      c.fillRect(r() * 128, r() * 128, 1 + r() * 9, 1)
    }
  },
  straw(c, r) {
    for (let y = 0; y < 128; y += 8) for (let x = 0; x < 128; x += 8) {
      const across = (x + y) % 16 === 0
      c.fillStyle = `rgba(80,52,16,${.2 + r() * .25})`
      for (let k = 1; k < 8; k += 3) c.fillRect(across ? x : x + k, across ? y + k : y, across ? 8 : 1.4, across ? 1.4 : 8)
    }
  },
  tin(c, r) {
    for (let i = 0; i < 90; i++) {
      const x = r() * 128, y = r() * 128, size = 2 + r() * 10, smudge = c.createRadialGradient(x, y, 0, x, y, size)
      smudge.addColorStop(0, i % 4 ? 'rgba(50,44,34,.28)' : 'rgba(150,88,36,.5)')
      smudge.addColorStop(1, 'rgba(50,44,34,0)')
      c.fillStyle = smudge
      c.fillRect(x - size, y - size, size * 2, size * 2)
    }
  },
}

const maps = new Map<Surface, T.Texture>()
const made = new Map<string, T.MeshStandardMaterial>()

export function finish(colour: string, surface: Surface): T.Material {
  if (colour === SHADE) return shadow()
  const key = colour + surface
  let material = made.get(key)
  if (material) return material
  let map = maps.get(surface)
  if (!map) {
    map = canvasMap(128, 128, c => {
      const r = random(surface.length * 131 + surface.charCodeAt(0))
      c.fillStyle = '#f4f2ee'
      c.fillRect(0, 0, 128, 128)
      draw[surface](c, r)
      // Dust mottles everything that stands on a shelf.
      for (let i = 0; i < 160; i++) {
        c.fillStyle = i % 3 ? 'rgba(96,80,56,.16)' : 'rgba(255,250,236,.3)'
        c.beginPath()
        c.arc(r() * 128, r() * 128, .5 + r() * 2.4, 0, 7)
        c.fill()
      }
    })
    map.wrapS = map.wrapT = T.RepeatWrapping
    maps.set(surface, map)
  }
  material = new T.MeshStandardMaterial({ color: colour, map, roughness: surface === 'enamel' ? .32 : surface === 'tin' ? .42 : .92, metalness: surface === 'tin' ? .35 : 0 })
  made.set(key, material)
  return material
}

// Paper labels, pasted on or tied to what is stored: tea, medicine, odds and ends, winter things.
export const labels = ['茶葉', '藥材', '雜物', '冬衣']
let paper: T.MeshLambertMaterial | undefined
export function labelShape(index: number, w: number, h: number) {
  const shape = new T.PlaneGeometry(w, h), uv = shape.attributes.uv
  for (let i = 0; i < uv.count; i++) uv.setX(i, (index + uv.getX(i)) / labels.length)
  return shape
}
export function labelPaper() {
  return paper ??= new T.MeshLambertMaterial({ map: canvasMap(512, 96, c => {
    const r = random(29)
    labels.forEach((word, i) => {
      const x = i * 128
      c.fillStyle = i % 2 ? '#d9c9a0' : '#b8392c'
      c.fillRect(x, 0, 128, 96)
      c.strokeStyle = i % 2 ? '#8e2a20' : '#e2c272'
      c.lineWidth = 5
      c.strokeRect(x + 6, 6, 116, 84)
      c.fillStyle = i % 2 ? '#2c241a' : '#f0dc9c'
      c.font = 'bold 46px "Noto Serif CJK TC", serif'
      c.textAlign = 'center'
      c.fillText(word, x + 64, 64)
      for (let k = 0; k < 130; k++) {
        c.fillStyle = 'rgba(80,54,26,.3)'
        c.fillRect(x + r() * 128, r() * 96, 1 + r() * 3, 1 + r() * 2)
      }
    })
  }) })
}

// The soft shade a shelf throws down the plaster, which seats it on the wall.
export const SHADE = 'shade'
let soft: T.Material | undefined
function shadow() {
  return soft ??= new T.MeshBasicMaterial({ color: '#140e08', transparent: true, depthWrite: false, map: canvasMap(128, 64, c => {
    c.clearRect(0, 0, 128, 64)
    for (let x = 0; x < 128; x++) {
      const end = Math.min(1, Math.min(x, 127 - x) / 10)
      const fall = c.createLinearGradient(0, 0, 0, 64)
      fall.addColorStop(0, `rgba(255,255,255,${.5 * end})`)
      fall.addColorStop(.45, `rgba(255,255,255,${.22 * end})`)
      fall.addColorStop(1, 'rgba(255,255,255,0)')
      c.fillStyle = fall
      c.fillRect(x, 0, 1, 64)
    }
  }) })
}

export function shade(parts: Parts, place: (parts: Parts, colour: string, shape: T.BufferGeometry, at: [number, number, number]) => void, x: number, y: number, width: number, height: number) {
  place(parts, SHADE, new T.PlaneGeometry(width, height), [x, y, .003])
  // Its picture runs once across the plane, not in metres.
  const made = parts.get(SHADE)!.at(-1)!
  made.setAttribute('uv', new T.PlaneGeometry(width, height).toNonIndexed().attributes.uv)
}

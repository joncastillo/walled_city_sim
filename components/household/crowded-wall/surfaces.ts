import * as T from 'three'
import { random } from '../../../engine/objects'
import { canvasMap } from '../../../materials/canvas-map'
import type { Parts } from '.'

// Each colour of the wall takes the surface of what it paints: woven cloth, grained wood, chipped enamel, plaited
// straw or scratched metal. The pictures are near white, so one serves every colour of its kind.
type Kind = 'cloth' | 'wood' | 'enamel' | 'straw' | 'metal'
const kinds: Record<string, Kind> = {
  '#6e4a30': 'wood', '#352a20': 'wood', '#8a6440': 'wood', '#a87d52': 'wood', '#5a4030': 'wood',
  '#ddd5c0': 'enamel', '#cfd4cc': 'enamel', '#2f4a72': 'enamel', '#c4a466': 'straw', '#9aa09a': 'metal', '#8b8c84': 'metal',
  '#56704a': 'enamel', '#7a4a30': 'enamel', '#3f5a70': 'enamel', '#8c3b2c': 'enamel',
}

function blots(c: CanvasRenderingContext2D, r: () => number, count: number, size: number, colour: string) {
  c.fillStyle = colour
  for (let i = 0; i < count; i++) {
    c.beginPath()
    c.ellipse(r() * 256, r() * 256, size * (.2 + r() * r()), size * (.15 + r() * r() * .7), r() * 3, 0, 7)
    c.fill()
  }
}

const pictures = new Map<Kind, T.Texture>()
function picture(kind: Kind) {
  let map = pictures.get(kind)
  if (map) return map
  map = canvasMap(256, 256, c => {
    const r = random(kind.length * 977 + kind.charCodeAt(0))
    c.fillStyle = '#ebe8e0'
    c.fillRect(0, 0, 256, 256)
    if (kind === 'cloth') {
      for (let i = 0; i < 256; i += 3) {
        c.fillStyle = `rgba(40,30,20,${.07 + r() * .12})`
        c.fillRect(i, 0, 1, 256)
        c.fillStyle = `rgba(40,30,20,${.05 + r() * .1})`
        c.fillRect(0, i, 256, 1)
      }
      blots(c, r, 40, 30, '#46362016')
      blots(c, r, 30, 20, '#ffffff20')
    } else if (kind === 'wood') {
      for (let i = 0; i < 120; i++) {
        c.strokeStyle = r() < .65 ? '#3a220f36' : '#fff2da30'
        c.lineWidth = .6 + r() * 2.6
        const y = r() * 256, sway = (r() - .5) * 14
        c.beginPath()
        c.moveTo(0, y)
        c.bezierCurveTo(80, y + sway, 170, y - sway, 256, y)
        c.stroke()
      }
      blots(c, r, 26, 16, '#24140a30')
    } else if (kind === 'enamel') {
      blots(c, r, 30, 36, '#8a70421a')
      blots(c, r, 240, 2, '#4a321c80')
      // Chips show the black iron under a rusty ring.
      for (let i = 0; i < 9; i++) {
        const x = r() * 256, y = r() * 256, size = 2 + r() * 5
        for (const [grow, colour] of [[2, '#9a5a2a90'], [.6, '#1c1612']] as const) {
          c.fillStyle = colour
          c.beginPath()
          c.ellipse(x, y, size + grow, size * .6 + grow, r() * 3, 0, 7)
          c.fill()
        }
      }
    } else if (kind === 'straw') {
      for (let y = 0; y < 256; y += 8) for (let x = (y / 8 % 2) * 8; x < 256; x += 16) {
        c.fillStyle = `rgba(90,62,20,${.12 + r() * .22})`
        c.fillRect(x, y, 8, 7)
        c.fillStyle = '#fff6d440'
        c.fillRect(x + 8, y + 1, 7, 2)
      }
    } else {
      blots(c, r, 36, 30, '#5a4a3426')
      blots(c, r, 120, 4, '#7a3e1860')
      for (let i = 0; i < 130; i++) {
        c.fillStyle = r() < .5 ? '#ffffff70' : '#1c181450'
        c.fillRect(r() * 256, r() * 256, 4 + r() * 24, 1)
      }
    }
  })
  map.wrapS = map.wrapT = T.RepeatWrapping
  pictures.set(kind, map)
  return map
}

const finishes = new Map<string, T.Material>()
export function finish(colour: string) {
  if (colour === SHADE) return shadow()
  let material = finishes.get(colour)
  if (material) return material
  const kind = kinds[colour] ?? 'cloth', map = picture(kind)
  material = kind === 'enamel' || kind === 'metal'
    ? new T.MeshPhongMaterial({ color: colour, map, shininess: kind === 'enamel' ? 48 : 30, specular: kind === 'enamel' ? '#3a3a36' : '#55544c' })
    : new T.MeshLambertMaterial({ color: colour, map })
  finishes.set(colour, material)
  return material
}

// The soft shade a shelf throws down the plaster, which seats it on the wall.
const SHADE = 'shade'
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

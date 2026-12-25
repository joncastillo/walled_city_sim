import * as T from 'three'
import { canvasMap } from './canvas-map'
import { random } from '../engine/objects'
import { lightGraphics } from '../engine/quality'

// The damp compacted fill under paving, seen only down joints, broken edges and gaps: black silt with
// grit and chips of old concrete bedded in it. No source shows this layer, so all of it is inferred.
// It stays dark, so that a fine crack in the floor above still reads as a shadowed joint.
const tile = 2.4 // metres covered by one copy of the maps
const size = 512

// Draws a shape again across each edge it overlaps, so that the maps repeat without a seam.
function wrapped(x: number, y: number, reach: number, draw: (x: number, y: number) => void) {
  for (const dx of [-size, 0, size]) for (const dy of [-size, 0, size])
    if (x + dx > -reach && x + dx < size + reach && y + dy > -reach && y + dy < size + reach) draw(x + dx, y + dy)
}

type Grain = { x: number, y: number, corners: [number, number][], tone: string, height: number }

// Many fine grains, fewer chips. Colour and relief are drawn from one list, so they line up.
function grains(): Grain[] {
  const r = random(1907), tones = ['#24211b', '#2d2a23', '#100f0c', '#35322a', '#2a2119']
  return Array.from({ length: 5200 }, (_, i) => {
    const chip = i % 40 === 0
    const radius = chip ? 4 + r() * r() * 9 : .8 + r() * r() * 3
    const turn = r() * 7
    return {
      x: r() * size, y: r() * size,
      corners: Array.from({ length: 6 }, (_, k) => {
        const a = turn + k / 6 * Math.PI * 2, far = radius * (.55 + r() * .6)
        return [Math.cos(a) * far, Math.sin(a) * far * .75]
      }),
      tone: chip ? ['#3c3a33', '#46423a', '#37302a'][Math.floor(r() * 3)] : tones[Math.floor(r() * tones.length)],
      height: chip ? 190 + r() * 50 : 105 + r() * 70,
    }
  })
}

// Soft patches where water has stayed in the fill.
function patches(c: CanvasRenderingContext2D, seed: number, ink: string) {
  const r = random(seed)
  for (let i = 0; i < 26; i++) {
    const x = r() * size, y = r() * size, reach = 24 + r() * r() * 90
    wrapped(x, y, reach, (px, py) => {
      const blot = c.createRadialGradient(px, py, 0, px, py, reach)
      blot.addColorStop(0, `rgba(${ink},.75)`)
      blot.addColorStop(1, `rgba(${ink},0)`)
      c.fillStyle = blot
      c.fillRect(px - reach, py - reach, reach * 2, reach * 2)
    })
  }
}

function lay(c: CanvasRenderingContext2D, list: Grain[], colour: (grain: Grain) => string) {
  for (const grain of list) {
    c.fillStyle = colour(grain)
    wrapped(grain.x, grain.y, 14, (x, y) => {
      c.beginPath()
      for (const [dx, dy] of grain.corners) c.lineTo(x + dx, y + dy)
      c.closePath()
      c.fill()
    })
  }
}

let made: T.MeshStandardMaterial | undefined
export function subgrade() {
  if (made) return made
  const list = grains()
  const map = canvasMap(size, size, c => {
    c.fillStyle = '#191712'
    c.fillRect(0, 0, size, size)
    lay(c, list, grain => grain.tone)
    patches(c, 31, '9,9,7')
  })
  made = new T.MeshStandardMaterial({ map, roughness: .95, metalness: 0 })
  // box() lays the maps at true scale from this width.
  made.userData.grain = tile
  // Phones keep the colour alone.
  if (lightGraphics) return made
  const relief = canvasMap(size, size, c => {
    c.fillStyle = '#606060'
    c.fillRect(0, 0, size, size)
    lay(c, list, ({ height }) => `rgb(${height},${height},${height})`)
  })
  // The wet patches lie where the colour is darkened, and are the only part that shines.
  const gloss = canvasMap(size, size, c => {
    c.fillStyle = '#f2f2f2'
    c.fillRect(0, 0, size, size)
    patches(c, 31, '70,70,70')
  })
  relief.colorSpace = gloss.colorSpace = T.NoColorSpace
  made.bumpMap = relief
  made.bumpScale = 2
  made.roughnessMap = gloss
  return made
}

// The instrument cupboard's own finishes: old gloss paint mapped at true scale with brush marks and chips in relief,
// and the flat overlays for hand grime, rust runs, dusty glass and the shade it throws on the wall.
import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { random } from '../../../../engine/objects'
import { canvasMap } from '../../../materials/canvas-map'
import { age, material, type Parts, texture, type XYZ } from '../../props/parts'
import { lifted } from './finishes'

// Metres covered by one repeat of the paint picture.
const tile = .5

// The colour and the relief are drawn from the same random numbers, so every chip sits in its own hollow.
function coat(c: CanvasRenderingContext2D, w: number, h: number, relief: boolean) {
  const r = random(211)
  c.fillStyle = relief ? '#909090' : '#f4f2e8'
  c.fillRect(0, 0, w, h)
  // Brush strokes dragged along the grain.
  for (let i = 0; i < 2200; i++) {
    const x = r() * w, y = r() * h, long = 40 + r() * 220, light = r() < .5, strength = r()
    c.fillStyle = relief ? `rgba(${light ? '255,255,255' : '0,0,0'},${.05 + strength * .12})`
      : light ? `rgba(255,253,240,${strength * .18})` : `rgba(96,80,44,${strength * .07})`
    for (const dx of [0, -w]) c.fillRect(x + dx, y, long, 1 + strength * 1.6)
  }
  // Chips: brown primer round the edge, bare dark timber in the middle. Most are pin heads.
  for (let i = 0; i < 34; i++) {
    const x = r() * w, y = r() * h, size = 1.2 + r() * r() * r() * 17, turn = (r() - .5) * .7
    const edge = Array.from({ length: 11 }, () => .55 + r() * .75)
    const blot = (grow: number, ink: string) => {
      c.fillStyle = ink
      c.beginPath()
      edge.forEach((k, j) => {
        const a = j / edge.length * Math.PI * 2, u = Math.cos(a) * (size * k * 1.7 + grow), v = Math.sin(a) * (size * k * .7 + grow)
        c.lineTo(x + u * Math.cos(turn) - v * Math.sin(turn), y + u * Math.sin(turn) + v * Math.cos(turn))
      })
      c.fill()
    }
    blot(1.6, relief ? '#6a6a6a' : 'rgba(160,132,88,.7)')
    blot(0, relief ? '#383838' : size > 5 ? '#80603e' : '#6a5338')
  }
  // Fine cracks across a film gone hard.
  c.lineWidth = 1
  c.strokeStyle = relief ? 'rgba(0,0,0,.4)' : 'rgba(84,66,36,.3)'
  for (let i = 0; i < 90; i++) {
    let x = r() * w, y = r() * h
    c.beginPath(); c.moveTo(x, y)
    for (let k = 0; k < 5; k++) c.lineTo(x += r() * 14 - 7, y += r() * 22 - 8)
    c.stroke()
  }
}

export const oldPaint = (colour: string) => material('or-cupboard-paint' + colour, () => {
  const map = texture(1024, 1024, 223, (c, r, w, h) => { coat(c, w, h, false); age(c, r, w, h, .3) })
  const bumpMap = canvasMap(1024, 1024, c => coat(c, 1024, 1024, true))
  bumpMap.colorSpace = T.NoColorSpace
  bumpMap.anisotropy = 8
  return lifted(new T.MeshStandardMaterial({ color: colour, map, bumpMap, bumpScale: .9, roughness: .34 }), .12)
})

// A board with softened arrises whose paint picture runs along its length at true size, on every face.
export function board(p: Parts, finish: T.Material, size: XYZ, at: XYZ, soft = .003) {
  const rounded = new RoundedBoxGeometry(...size, 2, Math.min(soft, Math.min(...size) * .45))
  const shape = rounded.index ? rounded.toNonIndexed() : rounded
  const position = shape.attributes.position, uv = shape.attributes.uv, long = size.indexOf(Math.max(...size))
  const a = new T.Vector3(), b = new T.Vector3(), c = new T.Vector3()
  for (let i = 0; i < position.count; i += 3) {
    a.fromBufferAttribute(position, i); b.fromBufferAttribute(position, i + 1).sub(a); c.fromBufferAttribute(position, i + 2).sub(a)
    const normal = b.cross(c).toArray().map(Math.abs), face = normal.indexOf(Math.max(...normal))
    const [first, second] = [0, 1, 2].filter(n => n !== face)
    const u = second === long ? second : first, v = u === first ? second : first
    // Shifted by where the board stands, so no two show the same chips.
    for (let k = i; k < i + 3; k++) uv.setXY(k, (position.getComponent(k, u) + at[u] + at[v] * 3.7) / tile, (position.getComponent(k, v) + at[v] + at[u] * 1.3) / tile)
  }
  p.add(finish, shape, at)
}

type Mark = 'hands' | 'rust' | 'dust' | 'shade'
const marks: Record<Mark, (c: CanvasRenderingContext2D, r: () => number, w: number, h: number) => void> = {
  // Where fingers have caught the doors day after day.
  hands(c, r, w, h) {
    const soil = (x: number, y: number, d: number, strength: number) => {
      const g = c.createRadialGradient(x, y, 0, x, y, d)
      g.addColorStop(0, `rgba(66,46,22,${strength})`); g.addColorStop(1, 'rgba(66,46,22,0)')
      c.fillStyle = g; c.fillRect(x - d, y - d, d * 2, d * 2)
    }
    soil(w / 2, h / 2, w * .42, .34)
    for (let i = 0; i < 46; i++) soil(w * (.22 + r() * .56), h * (.22 + r() * .56), 4 + r() * 11, .1 + r() * .18)
  },
  // Water off an iron screw, running down and fading.
  rust(c, r, w, h) {
    for (let i = 0; i < 26; i++) {
      const x = w / 2 + (r() - .5) * w * .34, long = h * (.2 + r() * r() * .75), g = c.createLinearGradient(0, 0, 0, long)
      g.addColorStop(0, `rgba(122,62,20,${.22 + r() * .3})`); g.addColorStop(1, 'rgba(122,62,20,0)')
      c.fillStyle = g; c.fillRect(x, 0, 1 + r() * 3, long)
    }
  },
  // A wiped pane: dust left along the putty, thickest in the lower corners.
  dust(c, r, w, h) {
    for (const [x, y, d, strength] of [[0, h, w * .85, .5], [w, h, w * .7, .42], [0, 0, w * .4, .22], [w, 0, w * .35, .18]]) {
      const g = c.createRadialGradient(x, y, 0, x, y, d)
      g.addColorStop(0, `rgba(150,136,104,${strength})`); g.addColorStop(1, 'rgba(150,136,104,0)')
      c.fillStyle = g; c.fillRect(0, 0, w, h)
    }
    for (let i = 0; i < 500; i++) {
      c.fillStyle = `rgba(190,178,146,${r() * .4})`
      c.fillRect(r() * w, h * (1 - r() * r()), 1 + r(), 1 + r())
    }
    // The faint long streak of light across the glass.
    c.strokeStyle = 'rgba(235,244,236,.09)'; c.lineWidth = w * .12
    c.beginPath(); c.moveTo(w * .1, h * .7); c.lineTo(w * .75, 0); c.stroke()
  },
  // Soft-edged shade, its middle hidden by the case.
  shade(c, _r, w, h) {
    for (let i = 0; i < 18; i++) {
      c.fillStyle = 'rgba(14,10,6,.026)'
      c.beginPath(); c.roundRect(i * 2.2, i * 2.6, w - i * 4.4, h - i * 5.2, 26); c.fill()
    }
  },
}

// A flat overlay facing the room. It stays out of the light bake.
export function overlay(g: T.Group, mark: Mark, wide: number, high: number, at: XYZ) {
  const finish = material('or-cupboard-mark' + mark, () => new T.MeshStandardMaterial({ map: texture(256, 256, 227 + mark.length, marks[mark]),
    transparent: true, depthWrite: false, roughness: mark === 'dust' ? .5 : .9 }))
  const mesh = new T.Mesh(new T.PlaneGeometry(wide, high), finish)
  mesh.position.set(...at)
  mesh.userData.excludeFromBake = true
  g.add(mesh)
}

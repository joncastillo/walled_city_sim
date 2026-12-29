import * as T from 'three'
import { canvasMap } from '../../../materials/canvas-map'
import { random } from '../../../../engine/objects'

type Draw = CanvasRenderingContext2D
type Random = () => number

// Old grey green paint on pressed steel: sun and damp blotches, fine scratches and small clusters of flaked paint.
function base(c: Draw, r: Random, w: number, h: number, chips: number) {
  c.fillStyle = '#6f7e73'
  c.fillRect(0, 0, w, h)
  const amount = w * h / 131072
  for (let i = 0; i < 150 * amount; i++) {
    const x = r() * w, y = r() * h, rad = 5 + r() * r() * 50, g = c.createRadialGradient(x, y, 0, x, y, rad)
    g.addColorStop(0, ['rgba(52,46,32,.3)', 'rgba(200,206,188,.2)', 'rgba(96,74,48,.2)'][i % 3])
    g.addColorStop(1, 'rgba(90,80,60,0)')
    c.fillStyle = g
    c.fillRect(x - rad, y - rad, rad * 2, rad * 2)
  }
  for (let i = 0; i < 260 * amount; i++) {
    c.fillStyle = i % 2 ? 'rgba(40,34,24,.22)' : 'rgba(214,218,204,.18)'
    c.fillRect(r() * w, r() * h, 4 + r() * 30, .7)
  }
  let cx = 0, cy = 0
  for (let i = 0; i < chips * amount; i++) {
    if (i % 8 === 0) { cx = r() * w; cy = r() * h }
    flake(c, r, cx + (r() - .5) * r() * 50, cy + (r() - .5) * r() * 24, .5 + r() ** 3 * 3.5)
  }
}

// One flake: a ragged patch of pale primer with darker rust showing inside it.
function flake(c: Draw, r: Random, x: number, y: number, rad: number) {
  for (const [color, size] of [['#878a7b', 1.25], ['#6b4327', 1], ['#3c2518', .45]] as const) {
    c.fillStyle = color
    c.beginPath()
    for (let a = 0; a < 9; a++) { const d = rad * size * (.6 + r() * .7); c.lineTo(x + Math.cos(a * .7) * d * 1.3, y + Math.sin(a * .7) * d) }
    c.fill()
  }
}

// A rust weep running down from a point.
function weep(c: Draw, x: number, y: number, long: number, wide: number) {
  const run = c.createLinearGradient(0, y, 0, y + long)
  run.addColorStop(0, 'rgba(112,56,24,.6)')
  run.addColorStop(1, 'rgba(112,56,24,0)')
  c.fillStyle = run
  c.fillRect(x - wide / 2, y, wide, long)
}

// A darkening or lightening that fades from one edge of a band to the other.
function band(c: Draw, w: number, from: number, to: number, color: string, alpha: number) {
  const g = c.createLinearGradient(0, from, 0, to)
  g.addColorStop(0, `rgba(${color},${alpha})`)
  g.addColorStop(1, `rgba(${color},0)`)
  c.fillStyle = g
  c.fillRect(0, Math.min(from, to), w, Math.abs(to - from))
}

function finish(w: number, h: number, draw: (c: Draw) => void, repeat = false) {
  const map = canvasMap(w, h, draw)
  if (!repeat) map.wrapS = map.wrapT = T.ClampToEdgeWrapping
  return new T.MeshStandardMaterial({ map, bumpMap: map, bumpScale: .5, roughness: .52, metalness: .3 })
}

// The paint of small parts, repeated.
export function shutterPaint(seed: number) {
  const r = random(seed + 1)
  return finish(512, 512, c => base(c, r, 512, 512, 60), true)
}

// The sheets below are laid once over their part, so each mark is where use would put it.
// Across is the run of the opening; the canvas top is the top of the part.

// The hood: soot under the ceiling and weeps from the screws of the middle lap.
export function hoodPaint(seed: number) {
  const r = random(seed + 2)
  return finish(1024, 256, c => {
    base(c, r, 1024, 256, 34)
    band(c, 1024, 0, 150, '34,30,22', .55)
    for (const x of [30, 494, 530, 994]) for (const y of [96, 172]) weep(c, x + (r() - .5) * 5, y, 25 + r() * 60, 3 + r() * 4)
    // Drips gather along the turned lip.
    band(c, 1024, 256, 226, '98,56,28', .55)
    for (let i = 0; i < 40; i++) flake(c, r, r() * 1024, 236 + r() * 18, .8 + r() * 2.5)
  })
}

// The hanging courses: dirt in every joint, rust where the ends rub in the channels and hand grease above
// the two handles. `marks` are the handles' places as fractions of the width.
export function curtainPaint(seed: number, courses: number, marks: number[]) {
  const r = random(seed + 3)
  return finish(1024, 256, c => {
    base(c, r, 1024, 256, 24)
    const step = 256 / courses
    for (let i = 0; i < courses; i++) {
      const y = i * step
      band(c, 1024, y, y + step * .3, '30,26,18', .6)
      band(c, 1024, y + step, y + step * .72, '30,26,18', .4)
      // The crown of each course is rubbed where it passes under the hood.
      c.fillStyle = 'rgba(190,196,182,.18)'
      for (let k = 0; k < 90; k++) c.fillRect(r() * 1024, y + step * (.4 + r() * .2), 3 + r() * 22, 1.2)
      for (let k = 0; k < 7; k++) {
        const x = r() * 1024
        flake(c, r, x, y + 4, .8 + r() * 2.2)
        if (k < 2) weep(c, x, y + 4, step * (.5 + r()), 2 + r() * 3)
      }
    }
    for (const x of [0, 1024]) for (let k = 0; k < 70; k++) flake(c, r, x + (r() - .5) * 60, r() * 256, 1 + r() * 3)
    c.filter = 'blur(9px)'
    for (const at of marks) for (let k = 0; k < 90; k++) {
      c.fillStyle = 'rgba(38,30,20,.05)'
      c.beginPath()
      c.ellipse(at * 1024 + (r() - .5) * 90, 256 - r() ** 2 * 120, 5 + r() * 9, 9 + r() * 20, (r() - .5) * .7, 0, 7)
      c.fill()
    }
    c.filter = 'none'
  })
}

// A channel flange, floor at the bottom of the sheet: rust creeping up from the wet floor and weeps below the screws.
export function channelPaint(seed: number, screws: number[]) {
  const r = random(seed + 4)
  const paint = finish(196, 1024, c => {
    base(c, r, 196, 1024, 50)
    for (const v of screws) weep(c, 40, (1 - v) * 1024, 30 + r() * 50, 5)
    band(c, 196, 1024, 850, '104,52,22', .78)
    for (let i = 0; i < 280; i++) flake(c, r, r() * 196, 1024 - r() ** 2.6 * 250, .6 + r() * 2.6)
    // Dirt stays in the fold. The sliding rail scours the rounded mouth in broken streaks.
    const dirt = c.createLinearGradient(50, 0, 146, 0)
    dirt.addColorStop(0, 'rgba(26,21,15,0)')
    dirt.addColorStop(.25, 'rgba(26,21,15,.68)')
    dirt.addColorStop(.75, 'rgba(26,21,15,.68)')
    dirt.addColorStop(1, 'rgba(26,21,15,0)')
    c.fillStyle = dirt
    c.fillRect(50, 0, 96, 1024)
    for (let i = 0; i < 190; i++) {
      c.fillStyle = i % 4 ? 'rgba(206,205,188,.23)' : 'rgba(53,43,31,.38)'
      c.fillRect((i % 2 ? 0 : 186) + r() * 10, r() * 975, .5 + r(), 4 + r() * 92)
    }
    band(c, 196, 0, 140, '34,30,22', .5)
  })
  paint.bumpScale = .12
  return paint
}

const tile = .6
// Lay the paint by height and run of the opening, so round courses and flat rails share one scale.
export function paintUpright(mesh: T.Mesh) {
  mesh.updateMatrix()
  const { position, uv } = mesh.geometry.attributes, at = new T.Vector3()
  for (let i = 0; i < uv.count; i++) {
    at.fromBufferAttribute(position, i).applyMatrix4(mesh.matrix)
    uv.setXY(i, at.z / tile, (at.y + at.x * .7) / tile)
  }
}

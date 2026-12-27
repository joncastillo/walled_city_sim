import * as T from 'three'
import { random } from '../../../../engine/objects'
import { canvasMap } from '../../../materials/canvas-map'

// The cab's paint after some years on the road: chalked by the sun on top, road film low down, rust where water
// sits at the seams and chips where things knock it. The picture holds four views of the cab, and the numbers below
// match paint_uv in model/geo.py. Places are in the model's metres.
type Draw = CanvasRenderingContext2D
const up = (y: number) => (1 - (y - .4) / 1.95) * 1024
const side = (x: number, y: number): [number, number] => [(x - 1.05) / 1.9 * 1024, up(y)]
// Across the nose, seen from in front; `z` runs to the lorry's right.
const front = (z: number, y: number): [number, number] => [1024 + (1 - (z + 1.05) / 2.1) * 1024, up(y)]

const cache = new Map<string, { color: T.Texture, rough: T.Texture }>()

export function cabMaps(color: string) {
  let maps = cache.get(color)
  if (maps) return maps
  maps = { color: canvasMap(2048, 2048, c => paint(c, color)), rough: canvasMap(512, 512, rough) }
  maps.color.flipY = maps.rough.flipY = false
  maps.rough.colorSpace = T.NoColorSpace
  cache.set(color, maps)
  return maps
}

function blot(c: Draw, x: number, y: number, size: number, ink: string) {
  const fade = c.createRadialGradient(x, y, 0, x, y, size)
  fade.addColorStop(0, ink)
  fade.addColorStop(1, ink.slice(0, ink.lastIndexOf(',')) + ',0)')
  c.fillStyle = fade
  c.fillRect(x - size, y - size, size * 2, size * 2)
}

// A chip down to primer, its rusted heart and the streak it leaves.
function chip(c: Draw, r: () => number, x: number, y: number, size: number) {
  c.fillStyle = 'rgba(150,142,124,.8)'
  c.beginPath(); c.ellipse(x, y, size * 1.4, size, r() * 3, 0, 7); c.fill()
  c.fillStyle = 'rgba(92,44,18,.92)'
  c.beginPath(); c.ellipse(x, y, size * .9, size * .6, r() * 3, 0, 7); c.fill()
  if (r() > .55) {
    const run = c.createLinearGradient(0, y, 0, y + size * 14)
    run.addColorStop(0, 'rgba(122,66,26,.4)'); run.addColorStop(1, 'rgba(122,66,26,0)')
    c.fillStyle = run
    c.fillRect(x - size * .4, y, size * .8, size * 14)
  }
}

function paint(c: Draw, color: string) {
  const r = random(1987)
  c.fillStyle = color
  c.fillRect(0, 0, 2048, 2048)
  // Years of polishing and weather never leave one tone.
  for (let i = 0; i < 500; i++) blot(c, r() * 2048, r() * 2048, 30 + r() * 150, i % 2 ? 'rgba(235,238,228,.05)' : 'rgba(20,24,28,.06)')
  // Sun fade over the upper half of the views from the side, front and back.
  for (const [top, high] of [[0, 1024], [1024, 1024]]) {
    const x = top ? 1024 : 0, width = top ? 1024 : 2048
    const sun = c.createLinearGradient(0, top, 0, top + high * .55)
    sun.addColorStop(0, 'rgba(212,214,200,.34)'); sun.addColorStop(1, 'rgba(212,214,200,0)')
    c.fillStyle = sun
    c.fillRect(x, top, width, high * .55)
  }
  // The roof takes it worst: chalked, patchy, with rust round the swaged ribs.
  c.fillStyle = 'rgba(214,214,198,.3)'
  c.fillRect(0, 1024, 1024, 1024)
  for (let i = 0; i < 160; i++) blot(c, r() * 1024, 1024 + r() * 1024, 10 + r() * 70, i % 4 ? 'rgba(232,230,214,.22)' : 'rgba(78,60,40,.2)')
  for (let i = 0; i < 90; i++) chip(c, r, r() * 1024, 1024 + r() * 1024, 1 + r() * r() * 7)
  grimeAtGaps(c)
  // Road film: splash climbing from the foot, thickest behind the front wheel.
  for (const [x, width] of [[0, 1024], [1024, 1024]]) {
    const film = c.createLinearGradient(0, up(.55), 0, up(1.3))
    film.addColorStop(0, 'rgba(96,80,56,.74)'); film.addColorStop(.45, 'rgba(104,90,66,.3)'); film.addColorStop(1, 'rgba(104,90,66,0)')
    c.fillStyle = film
    c.fillRect(x, up(1.3), width, 1024 - up(1.3))
  }
  for (let i = 0; i < 2600; i++) {
    const behind = i % 3 === 0, x = behind ? side(1.1 + r() * .35, 0)[0] : r() * 2048
    const y = up(.62 + r() * r() * (behind ? .75 : .55))
    c.fillStyle = r() < .72 ? 'rgba(78,62,40,.42)' : 'rgba(170,154,122,.35)'
    c.beginPath(); c.ellipse(x, y, .8 + r() * 2.6, .8 + r() * 2.2, 0, 0, 7); c.fill()
  }
  // Rain has run down from the drip rail and the screen.
  for (let i = 0; i < 190; i++) {
    const x = r() * 2048, y = up(i % 2 ? 2.05 : 1.38) + r() * 30, long = 40 + r() * 220
    const run = c.createLinearGradient(0, y, 0, y + long)
    run.addColorStop(0, 'rgba(52,44,30,.2)'); run.addColorStop(1, 'rgba(52,44,30,0)')
    c.fillStyle = run
    c.fillRect(x, y, 1 + r() * 4, long)
  }
  // Chips: along the foot, round the wheel opening, at the drip rail and where the door is pulled.
  for (let i = 0; i < 130; i++) chip(c, r, r() * 2048, up(.67 + r() * r() * .2), 1 + r() * r() * 5)
  for (let i = 0; i < 70; i++) {
    const a = r() * Math.PI, far = .485 + r() * r() * .08
    chip(c, r, ...side(1.74 + Math.cos(a) * far, .39 + Math.sin(a) * far), 1 + r() * r() * 5)
  }
  for (let i = 0; i < 40; i++) chip(c, r, ...side(1.15 + r() * 1.6, 2.075 + r() * .03), 1 + r() * r() * 5)
  for (let i = 0; i < 30; i++) chip(c, r, ...side(1.7 + r() * .2, 1.2 + r() * .14), .8 + r() * 2)
  for (let i = 0; i < 50; i++) chip(c, r, ...front(-.9 + r() * 1.8, .72 + r() * .6), .7 + r() * r() * 3)
  // Rust blooming from the corner of the screen and the foot of the doors.
  for (const [x, y] of [front(.86, 1.38), front(-.84, 1.39), side(2.62, .8), side(1.24, .74), side(2.3, .77)]) {
    for (let i = 0; i < 26; i++) blot(c, x + (r() - .5) * 90, y + (r() - .5) * 34, 3 + r() * 14, 'rgba(116,58,22,.55)')
    for (let i = 0; i < 8; i++) chip(c, r, x + (r() - .5) * 60, y + (r() - .5) * 20, 1 + r() * 4)
  }
}

// Dirt collects in and below every gap: round the door, the front lid and the openings.
function grimeAtGaps(c: Draw) {
  const line = (points: [number, number][]) => {
    for (const [wide, ink] of [[26, 'rgba(48,40,28,.1)'], [11, 'rgba(48,40,28,.2)']] as const) {
      c.strokeStyle = ink; c.lineWidth = wide; c.lineJoin = 'round'
      c.beginPath(); c.moveTo(...points[0])
      for (const p of points.slice(1)) c.lineTo(...p)
      c.stroke()
    }
  }
  line([[1.66, .93], [1.66, 1.94], [1.76, 2.045], [2.46, 2.045], [2.56, 1.95], [2.66, 1.38], [2.67, 1], [2.58, .755], [2.3, .76]].map(([x, y]) => side(x, y)))
  line([[1.72, 1.4], [2.6, 1.4]].map(([x, y]) => side(x, y)))
  line([[1.22, .72], [1.22, 2.06]].map(([x, y]) => side(x, y)))
  line([[.72, 1.14], [.72, 1.33], [-.72, 1.33], [-.72, 1.14], [.72, 1.14]].map(([z, y]) => front(z, y)))
  line([[.9, 1.385], [-.9, 1.385]].map(([z, y]) => front(z, y)))
}

// How dull the paint is: glossy where it is sheltered, rough where dirt and chalk lie.
function rough(c: Draw) {
  const r = random(5)
  c.fillStyle = 'rgb(108,108,108)'
  c.fillRect(0, 0, 512, 512)
  c.fillStyle = 'rgb(165,165,165)'
  c.fillRect(0, 256, 256, 256)
  const film = c.createLinearGradient(0, up(.6) / 4, 0, up(1.35) / 4)
  film.addColorStop(0, 'rgba(235,235,235,1)'); film.addColorStop(1, 'rgba(235,235,235,0)')
  c.fillStyle = film
  c.fillRect(0, up(1.35) / 4, 512, 256 - up(1.35) / 4)
  for (let i = 0; i < 260; i++) blot(c, r() * 512, r() * 512, 4 + r() * 30, i % 2 ? 'rgba(200,200,200,.3)' : 'rgba(70,70,70,.25)')
}

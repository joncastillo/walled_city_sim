// Age and weather painted in code: the bodywork atlas and the dirt on the glass. No shader noise.
import * as T from 'three'
import { random } from '../../../../engine/objects'
import { canvasMap } from '../../../materials/canvas-map'

// The atlas covers x -2.4..2.4 along the car. Its lower half is the side view (road level to 1.6 m), which both
// flanks and both ends share. Its upper half is the view from above (z -0.9..0.9), for bonnet, boot and roof.
const W = 2048, H = 1024, HALF = H / 2
export const atlasUV = (x: number, y: number, z: number, flat: boolean): [number, number] =>
  [(x + 2.4) / 4.8, flat ? .5 + (z + .9) / 3.6 : y / 3.2]

const px = (x: number) => (x + 2.4) / 4.8 * W
const py = (y: number) => H - y / 1.6 * HALF
// Road level heights of the two axles' arches, for spray and rust.
const axles = [-1.26, 1.47]

function spot(c: CanvasRenderingContext2D, x: number, y: number, rx: number, ry: number, ink: string) {
  c.fillStyle = ink
  c.beginPath()
  c.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2)
  c.fill()
}

// A soft patch: full in the middle, gone at the rim.
function cloud(c: CanvasRenderingContext2D, x: number, y: number, rx: number, ry: number, rgb: string, alpha: number) {
  c.save()
  c.translate(x, y)
  c.scale(rx, ry)
  const fade = c.createRadialGradient(0, 0, 0, 0, 0, 1)
  fade.addColorStop(0, `rgba(${rgb},${alpha})`)
  fade.addColorStop(1, `rgba(${rgb},0)`)
  c.fillStyle = fade
  c.fillRect(-1, -1, 2, 2)
  c.restore()
}

// A chip through the paint: a rust edge, a pale primer flake, and sometimes a run below it.
function chip(c: CanvasRenderingContext2D, r: () => number, x: number, y: number, size: number) {
  spot(c, x, y, size * 1.7, size * 1.25, 'rgba(116,58,24,.75)')
  spot(c, x + size * .3, y - size * .2, size * .8, size * .6, r() < .5 ? '#3d2415' : '#a59d8c')
  if (r() < .25) {
    const long = 8 + r() * 30, run = c.createLinearGradient(0, y, 0, y + long)
    run.addColorStop(0, 'rgba(126,66,28,.5)')
    run.addColorStop(1, 'rgba(126,66,28,0)')
    c.fillStyle = run
    c.fillRect(x - 1, y, 2, long)
  }
}

export function bodywork(color: string, seed: number) {
  const map = canvasMap(W, H, c => {
    const r = random(seed)
    c.fillStyle = color
    c.fillRect(0, 0, W, H)

    // Above: sun fade, chalky where the lacquer has gone, with dried water marks and dust in the channels.
    for (let i = 0; i < 70; i++) cloud(c, r() * W, r() * HALF, 40 + r() * 190, 25 + r() * 90, '255,206,180', .03 + r() * .05)
    for (let i = 0; i < 260; i++) {
      c.strokeStyle = 'rgba(225,215,195,.16)'
      c.lineWidth = 1
      c.beginPath()
      c.arc(r() * W, r() * HALF, 1.5 + r() * r() * 7, 0, Math.PI * 2)
      c.stroke()
    }
    for (let i = 0; i < 2600; i++) spot(c, r() * W, r() * HALF, .5 + r() * 1.3, .5 + r() * 1.3, r() < .6 ? 'rgba(92,80,62,.35)' : 'rgba(240,232,214,.22)')

    // Side: rain streaks from the belt and the gutters.
    for (let i = 0; i < 230; i++) {
      const x = r() * W, y = py(.93 - r() * r() * .12), long = 20 + r() * 110
      const run = c.createLinearGradient(0, y, 0, y + long)
      run.addColorStop(0, `rgba(78,62,44,${.08 + r() * .14})`)
      run.addColorStop(1, 'rgba(78,62,44,0)')
      c.fillStyle = run
      c.fillRect(x, y, 1 + r() * 3, long)
    }
    // Road film up to the rubbing strip, thick on the sills and fanned out behind each wheel.
    const film = c.createLinearGradient(0, py(.2), 0, py(.66))
    film.addColorStop(0, 'rgba(112,96,72,.82)')
    film.addColorStop(.35, 'rgba(112,96,72,.4)')
    film.addColorStop(1, 'rgba(112,96,72,0)')
    c.fillStyle = film
    c.fillRect(0, py(.66), W, H - py(.66))
    for (const a of axles) cloud(c, px(a - .52), py(.36), 120, 130, '108,90,64', .55)
    for (let i = 0; i < 5200; i++) {
      const behind = i % 3 ? r() * W : px(axles[i % 2] - .4 - r() * r() * .7)
      const low = .22 + r() * r() * (i % 3 ? .3 : .5)
      spot(c, behind, py(low), .6 + r() * r() * 3.2, .6 + r() * 2, r() < .72 ? 'rgba(84,68,46,.42)' : 'rgba(178,160,128,.34)')
    }
    // Chips and rust: along the sills, round the arches, on door edges and at the foot of the ends.
    for (let i = 0; i < 70; i++) chip(c, r, px(-2.25 + r() * 4.5), py(.245 + r() * r() * .09), .8 + r() * r() * 3.6)
    for (const a of axles) for (let i = 0; i < 26; i++) {
      const t = r() * Math.PI, d = .395 + r() * r() * .045
      chip(c, r, px(a + Math.cos(t) * d), py(.318 + Math.sin(t) * d), .6 + r() * r() * 2.6)
    }
    for (const x of [.975, -.17, -1.2]) for (let i = 0; i < 9; i++) chip(c, r, px(x) + r() * 8 - 4, py(.28 + r() * r() * .6), .5 + r() * 1.8)
    // Parking knocks and long key scratches.
    for (let i = 0; i < 26; i++) {
      const x = r() * W, y = py(.42 + r() * .42)
      c.strokeStyle = r() < .5 ? 'rgba(232,224,206,.35)' : 'rgba(40,30,24,.3)'
      c.lineWidth = .6 + r()
      c.beginPath()
      c.moveTo(x, y)
      c.lineTo(x + 14 + r() * 70, y + r() * 8 - 4)
      c.stroke()
    }
  })
  map.anisotropy = 8
  return map
}

// How glossy each part of the atlas is: washed paint shines, road film and faded lacquer do not.
let gloss: T.Texture | undefined
export function glossMap() {
  if (gloss) return gloss
  gloss = canvasMap(512, 256, c => {
    const r = random(5)
    // Roughness is read from the green channel; .2 where the paint is good.
    c.fillStyle = '#003c00'
    c.fillRect(0, 0, 512, 256)
    for (let i = 0; i < 60; i++) cloud(c, r() * 512, r() * 128, 8 + r() * 45, 5 + r() * 22, '0,150,0', .5)
    const film = c.createLinearGradient(0, 256 - .2 / 1.6 * 128, 0, 256 - .66 / 1.6 * 128)
    film.addColorStop(0, 'rgba(0,210,0,1)')
    film.addColorStop(1, 'rgba(0,210,0,0)')
    c.fillStyle = film
    c.fillRect(0, 256 - .66 / 1.6 * 128, 512, 128)
  })
  gloss.colorSpace = T.NoColorSpace
  return gloss
}

// Dust and traffic haze on a pane. The windscreen's two wipers have cleared their fans out of it.
export function paneDirt(screen: boolean) {
  const map = canvasMap(512, 256, c => {
    const r = random(screen ? 17 : 23)
    c.fillStyle = 'rgba(74,86,84,.16)'
    c.fillRect(0, 0, 512, 256)
    const foot = c.createLinearGradient(0, 256, 0, 150)
    foot.addColorStop(0, 'rgba(150,138,112,.42)')
    foot.addColorStop(1, 'rgba(150,138,112,0)')
    c.fillStyle = foot
    c.fillRect(0, 0, 512, 256)
    for (const x of [0, 512]) cloud(c, x, 180, 90, 190, '150,138,112', .35)
    for (let i = 0; i < 900; i++) spot(c, r() * 512, r() * 256, .4 + r() * 1.1, .4 + r() * 1.1, 'rgba(188,178,156,.3)')
    if (!screen) return
    // Each wiper pivots at the foot of the screen and sweeps a fan.
    const pivots = [[98, 262], [286, 262]]
    c.save()
    c.globalCompositeOperation = 'destination-out'
    for (const [x, y] of pivots) {
      c.fillStyle = 'rgba(0,0,0,.7)'
      c.beginPath()
      c.arc(x, y, 190, -Math.PI * .97, -Math.PI * .06)
      c.arc(x, y, 34, -Math.PI * .06, -Math.PI * .97, true)
      c.fill()
    }
    c.restore()
    for (const [x, y] of pivots) for (const radius of [190, 186, 120]) {
      c.strokeStyle = 'rgba(182,170,146,.17)'
      c.lineWidth = radius === 190 ? 2.5 : 1
      c.beginPath()
      c.arc(x, y, radius, -Math.PI * .97, -Math.PI * .06)
      c.stroke()
    }
  })
  map.anisotropy = 8
  map.flipY = false
  return map
}

// The flutes moulded into a lamp lens.
export function flutes(tint: string, clear: boolean) {
  const map = canvasMap(128, 128, c => {
    c.clearRect(0, 0, 128, 128)
    c.fillStyle = tint
    c.fillRect(0, 0, 128, 128)
    for (let x = 0; x < 128; x += 8) {
      c.fillStyle = clear ? 'rgba(255,255,255,.34)' : 'rgba(255,255,255,.16)'
      c.fillRect(x, 0, 2, 128)
      c.fillStyle = 'rgba(20,16,12,.2)'
      c.fillRect(x + 4, 0, 2, 128)
    }
    for (let y = 14; y < 128; y += 26) {
      c.fillStyle = 'rgba(20,16,12,.16)'
      c.fillRect(0, y, 128, 2)
    }
    const dust = c.createLinearGradient(0, 128, 0, 70)
    dust.addColorStop(0, 'rgba(116,100,74,.4)')
    dust.addColorStop(1, 'rgba(116,100,74,0)')
    c.fillStyle = dust
    c.fillRect(0, 0, 128, 128)
  })
  map.flipY = false
  return map
}

// One revolution around the parked tyre. Stagger the cuts on adjacent ribs.
export function treadMap() {
  const map = canvasMap(1024, 128, c => {
    const r = random(104)
    c.fillStyle = '#ededed'
    c.fillRect(0, 0, 1024, 128)
    c.strokeStyle = '#666666'
    for (const side of [-1, 1]) {
      for (let x = -16; x <= 1024; x += 16) {
        const start = x + (side > 0 ? 8 : 0)
        c.lineWidth = 2.4
        c.beginPath()
        c.moveTo(start, 64 + side * 27)
        c.lineTo(start + 3, 64 + side * 39)
        c.lineTo(start + 7, 64 + side * 47)
        c.stroke()
        c.lineWidth = 1.3
        c.beginPath()
        c.moveTo(start + 4, 64 + side * 3)
        c.lineTo(start, 64 + side * 24)
        c.stroke()
      }
    }
    for (let i = 0; i < 6000; i++) {
      const y = r() * 128
      c.fillStyle = r() < .5 ? '#ffffff' : '#bcbcbc'
      c.fillRect(r() * 1024, y, 1 + r() * 2, 1)
    }
  })
  map.colorSpace = T.NoColorSpace
  return map
}

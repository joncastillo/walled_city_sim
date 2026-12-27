import * as T from 'three'
import { random } from '../../../../engine/objects'
import { canvasMap } from '../../../materials/canvas-map'
import { streetReflection } from '../../../materials/shop-reflection'
import sideUrl from './art/side-lettering.png?url'
import signUrl from './art/sign.png?url'
import routeUrl from './art/card-route.png?url'
import fareUrl from './art/card-fare.png?url'

// Every surface of the light bus, keyed by the mesh names of model.py. Painted once and shared by every bus.
// The paint picture's strips match `projected` in model.py: 320 px a metre along, 245 px a metre up the flanks.

const picture = async (url: string) => {
  const image = new Image()
  image.src = url
  await image.decode()
  return image
}
export const loadArt = async () => {
  const [side, sign, route, fare] = await Promise.all([sideUrl, signUrl, routeUrl, fareUrl].map(picture))
  return { side, sign, route, fare }
}
export type Art = Awaited<ReturnType<typeof loadArt>>

const CREAM = '#d8cda2', AXLES = [1.96, -1.27]
const X = (x: number) => (x + 3.2) * 320, Y = (y: number) => (2.75 - y) / 2.45 * 600

// The painted lettering as white on nothing, whatever ground the picture file has.
function lifted(image: HTMLImageElement) {
  const c = document.createElement('canvas')
  c.width = image.width; c.height = image.height
  const g = c.getContext('2d', { willReadFrequently: true })!
  g.drawImage(image, 0, 0)
  const data = g.getImageData(0, 0, c.width, c.height), d = data.data
  for (let i = 0; i < d.length; i += 4) {
    d[i + 3] = T.MathUtils.clamp((d[i + 1] - 70) * 1.7, 0, 235)
    d[i] = 236; d[i + 1] = 230; d[i + 2] = 214
  }
  g.putImageData(data, 0, 0)
  return c
}

type Brush = CanvasRenderingContext2D

function soft(c: Brush, x: number, y: number, rx: number, ry: number, colour: string, alpha: number) {
  c.save()
  c.translate(x, y)
  c.scale(rx, ry)
  const fade = c.createRadialGradient(0, 0, 0, 0, 0, 1)
  fade.addColorStop(0, colour)
  fade.addColorStop(1, colour.slice(0, 7) + '00')
  c.globalAlpha = alpha
  c.fillStyle = fade
  c.fillRect(-1, -1, 2, 2)
  c.restore()
}

// A run of dirty or rusty water down the paint.
function run(c: Brush, x: number, y: number, long: number, wide: number, colour: string, alpha: number) {
  const fade = c.createLinearGradient(0, y, 0, y + long)
  fade.addColorStop(0, colour)
  fade.addColorStop(1, colour.slice(0, 7) + '00')
  c.globalAlpha = alpha
  c.fillStyle = fade
  c.fillRect(x, y, wide, long)
  c.globalAlpha = 1
}

function chip(c: Brush, r: () => number, x: number, y: number, size: number) {
  c.fillStyle = '#b9ab85'
  c.beginPath(); c.ellipse(x, y, size * 1.5, size * 1.1, r() * 3, 0, 7); c.fill()
  c.fillStyle = r() < .7 ? '#6e3b1d' : '#3d342a'
  c.beginPath(); c.ellipse(x + r() - .5, y + r() - .5, size, size * .65, r() * 3, 0, 7); c.fill()
  if (r() < .3) run(c, x - 1, y, 8 + r() * 26, 1 + r() * 1.5, '#8a4a20', .5)
}

// A pressed joint between two panels: a dark line with a catch of light beside it.
function joint(c: Brush, x0: number, y0: number, x1: number, y1: number) {
  c.lineWidth = 2
  c.strokeStyle = '#3a30209a'
  c.beginPath(); c.moveTo(x0, y0); c.lineTo(x1, y1); c.stroke()
  c.lineWidth = 1.2
  c.strokeStyle = '#fff6d870'
  c.beginPath(); c.moveTo(x0 + 2, y0 + 1.5); c.lineTo(x1 + 2, y1 + 1.5); c.stroke()
}

function paintPicture(art: Art, green: boolean) {
  const roof = green ? '#2c6a4a' : '#a9211c', words = lifted(art.side)
  return canvasMap(2048, 2048, c => {
    const r = random(41)
    c.fillStyle = CREAM
    c.fillRect(0, 0, 2048, 2048)
    // Panels that have faded or been touched up each a little differently.
    for (let i = 0; i < 260; i++) soft(c, r() * 2048, r() * 2048, 30 + r() * 160, 20 + r() * 90, i % 2 ? '#f4ecca' : '#b5a474', .12)

    // The two flanks. The near one, with the door, is seen nose to the left.
    for (const near of [true, false]) {
      c.save()
      c.translate(0, near ? 0 : 600)
      c.beginPath(); c.rect(0, 0, 2048, 600); c.clip()
      const u = (x: number) => near ? 2048 - X(x) : X(x)
      c.fillStyle = roof
      c.fillRect(0, 0, 2048, Y(2.142))
      soft(c, 1024, Y(2.42), 1200, 40, '#e8a79a', .35)
      c.fillStyle = '#5b130f'
      c.fillRect(0, Y(2.142), 2048, 3)
      // Road film: thick at the sill, gone by the belt, thrown highest behind each wheel.
      const low = c.createLinearGradient(0, Y(1.02), 0, Y(.4))
      low.addColorStop(0, '#73634400'); low.addColorStop(.55, '#73634448'); low.addColorStop(1, '#5c4e38a8')
      c.fillStyle = low
      c.fillRect(0, Y(1.02), 2048, Y(.3) - Y(1.02))
      for (const a of AXLES) {
        soft(c, u(a - .66), Y(.62), 130, 110, '#66553a', .55)
        soft(c, u(a + .5), Y(.55), 60, 70, '#66553a', .35)
        for (let i = 0; i < 1100; i++) {
          c.fillStyle = r() < .7 ? '#54432c50' : '#a9987240'
          const back = a - .4 - r() * r() * 1.2
          c.beginPath(); c.arc(u(back), Y(.43 + r() * r() * .6), .4 + r() * 1.3, 0, 7); c.fill()
        }
      }
      // Rain streaks from the gutter and from the corners of the windows.
      for (let i = 0; i < 90; i++) run(c, r() * 2048, Y(2.14), 20 + r() * 90, 1 + r() * 4, '#6b5a3a', .14 + r() * .12)
      for (const x of near ? [2.68, 1.26, .2, -1.26, -1.38, -2.74] : [2.74, 1.8, 1.66, .36, .22, -1.14, -1.28, -2.72]) {
        for (let k = 0; k < 3; k++) run(c, u(x) + (r() - .5) * 18, Y(1.45), 40 + r() * 150, 2 + r() * 5, '#6b5a3a', .2)
        if (r() < .6) run(c, u(x), Y(1.45), 30 + r() * 60, 2, '#8a4a20', .55)
      }
      // Panel joints, and rust that has started along them.
      for (const x of near ? [1.22, -1.32, -2.86] : [-1.21, -2.86, .29]) {
        joint(c, u(x), Y(2.14), u(x), Y(.45))
        for (let i = 0; i < 12; i++) chip(c, r, u(x) + (r() - .5) * 6, Y(.45 + r() * r() * .5), .8 + r() * 2)
      }
      joint(c, 0, Y(1.36), u(near ? 1.26 : 1.8), Y(1.36))
      // Chips: along the sill, round the arches and at the corners people knock.
      for (let i = 0; i < 150; i++) chip(c, r, r() * 2048, Y(.44 + r() * r() * .13), .6 + r() * 2.2)
      for (const a of AXLES) for (let i = 0; i < 50; i++) {
        const t = r() * Math.PI, far = .47 + r() * r() * .08
        chip(c, r, u(a + Math.cos(t) * far), Y(.375 + Math.sin(t) * far), .5 + r() * 1.1)
      }
      if (near) for (let i = 0; i < 60; i++) chip(c, r, u(r() < .5 ? .34 : 1.11) + (r() - .5) * 14, Y(.5 + r() * .8), .6 + r() * 1.6)
      // Hands on the door.
      if (near) soft(c, u(.74), Y(1.05), 70, 60, '#5d4c31', .3)
      // Lettering along the roof side, English first from the left on both sides.
      c.globalAlpha = .93
      c.drawImage(words, 1024 - 560, Y(2.318), 1150, Y(2.198) - Y(2.318))
      c.globalAlpha = 1
      if (near) {
        c.fillStyle = '#9d2419'
        c.textAlign = 'center'
        c.font = 'bold 12px "Noto Sans CJK TC",sans-serif'
        c.fillText('PUSH \u2192', u(1.28), Y(.76))
        c.fillText('ENGINE STOP', u(1.28), Y(.6), 84)
        c.fillText('\u7dca\u6025\u505c\u6a5f', u(1.28), Y(.52), 84)
        c.fillText('\u592a\u5e73\u9580 EXIT', u(.52), Y(.98))
      }
      c.restore()
    }

    // The roof: chalky and pink where the sun has had it, dirt lying in the low places and streaks to the gutters.
    c.save()
    c.beginPath(); c.rect(0, 1200, 2048, 480); c.clip()
    c.fillStyle = roof
    c.fillRect(0, 1200, 2048, 480)
    for (let i = 0; i < 160; i++) soft(c, r() * 2048, 1300 + r() * 280, 30 + r() * 150, 16 + r() * 60, green ? '#b8cdb8' : '#e2a494', .14 + r() * .12)
    soft(c, 960, 1440, 1100, 180, green ? '#cfe0cc' : '#eeb8a6', .3)
    for (let i = 0; i < 240; i++) soft(c, r() * 2048, (i % 2 ? 1255 : 1625) + (r() - .5) * 60, 4 + r() * 30, 3 + r() * 12, '#4a3a2a', .25)
    for (let i = 0; i < 1600; i++) {
      c.fillStyle = r() < .6 ? '#3a2e2250' : '#e8ddc840'
      c.fillRect(r() * 2048, 1200 + r() * 480, 1 + r() * 3, 1 + r() * 2)
    }
    for (let x = -2.4; x < 2; x += 1.1) joint(c, X(x), 1200, X(x), 1680)
    c.restore()

    // Nose and tail: red above the windows, grime and stone chips low down.
    for (const [from, seed] of [[0, 5], [800, 9]]) {
      const q = random(seed), v = (y: number) => 1696 + (2.75 - y) / 2.45 * 352
      c.save()
      c.beginPath(); c.rect(from, 1696, 800, 352); c.clip()
      c.fillStyle = roof
      c.fillRect(from, 1696, 800, v(2.142) - 1696)
      const low = c.createLinearGradient(0, v(1.15), 0, v(.45))
      low.addColorStop(0, '#73634400'); low.addColorStop(1, '#5c4e3894')
      c.fillStyle = low
      c.fillRect(from, v(1.15), 800, 120)
      for (let i = 0; i < 40; i++) run(c, from + q() * 800, v(q() < .5 ? 1.4 : .9), 20 + q() * 60, 1 + q() * 4, '#6b5a3a', .2)
      for (let i = 0; i < 200; i++) {
        c.fillStyle = q() < .8 ? '#3d301f50' : '#f4ecd060'
        c.fillRect(from + q() * 800, v(.6 + q() * q() * .65), 1 + q() * 1.5, 1 + q())
      }
      for (let i = 0; i < 16; i++) chip(c, q, from + q() * 800, v(.5 + q() * .2), .5 + q())
      // Soot above the exhaust at the tail.
      if (from) soft(c, from + (.62 + 1.1) / 2.2 * 800, v(.55), 80, 45, '#1b1712', .38)
      c.restore()
    }
  })
}

// Glass: a faint green tint, and what the weather left on it. Alpha is how much it hides.
function glassPicture(seed: number, screen: boolean) {
  const W = screen ? 1024 : 2048, H = screen ? 452 : 256
  return canvasMap(W, H, c => {
    const r = random(seed)
    c.fillStyle = '#1d2b2a' + '52'
    c.fillRect(0, 0, W, H)
    const low = c.createLinearGradient(0, H * .55, 0, H)
    low.addColorStop(0, '#8d7e6000'); low.addColorStop(1, '#8d7e6070')
    c.fillStyle = low
    c.fillRect(0, 0, W, H)
    const film = () => {
      for (let i = 0; i < 4200; i++) {
        c.fillStyle = r() < .5 ? '#a8997830' : '#d6cfba20'
        c.beginPath(); c.arc(r() * W, H - r() * r() * H, .3 + r() * r() * 1.3, 0, 7); c.fill()
      }
      for (let i = 0; i < 90; i++) run(c, r() * W, r() * H * .6, 20 + r() * 110, 1 + r() * 2, '#b3a687', .09)
    }
    film()
    if (!screen) return
    // Over the whole screen lies a skin of dust; the two blades have cleared their fans.
    c.fillStyle = '#9c8d6c1e'
    c.fillRect(0, 0, W, H)
    const at = (z: number, y: number): [number, number] => [(.85 - z) / 1.7 * W, (2.15 - y) / .75 * H]
    const per = W / 1.7
    for (const [z0, z1] of [[-.52, -.08], [.16, .6]]) {
      const [px, py] = at(z0, 1.375), [ex, ey] = at(z1, 1.54)
      const reach = Math.hypot(ex - px, ey - py), rest = Math.atan2(ey - py, ex - px)
      c.save()
      c.globalCompositeOperation = 'destination-out'
      c.fillStyle = 'rgba(0,0,0,.35)'
      c.beginPath()
      c.arc(px, py, reach + .2 * per, rest, rest - Math.sign(z0 - z1) * 1.9, z0 < z1)
      c.arc(px, py, reach * .35, rest - Math.sign(z0 - z1) * 1.9, rest, z0 > z1)
      c.fill()
      c.restore()
      // The ridge of dirt the blade leaves at the end of its sweep.
      c.strokeStyle = '#a0906c60'
      c.lineWidth = 3
      c.beginPath(); c.arc(px, py, reach + .2 * per, rest, rest - Math.sign(z0 - z1) * 1.9, z0 < z1); c.stroke()
    }
  })
}

function drawn(image: HTMLImageElement, w: number, h: number, seed: number, dirt = 1) {
  return canvasMap(w, h, c => {
    const r = random(seed)
    c.drawImage(image, 0, 0, w, h)
    for (let i = 0; i < 40 * dirt; i++) soft(c, r() * w, r() * h, 10 + r() * 80, 6 + r() * 30, '#6c5a3c', .12)
    for (let i = 0; i < 14 * dirt; i++) run(c, r() * w, 0, h * (.2 + r() * .7), 2 + r() * 4, '#6c5a3c', .18)
    for (let i = 0; i < 260 * dirt; i++) {
      c.fillStyle = '#3c2f1e55'
      c.fillRect(r() * w, h - r() * r() * h, 1 + r() * 3, 1 + r() * 2)
    }
  })
}

function plateMap(text: string, front: boolean) {
  return canvasMap(512, front ? 126 : 290, c => {
    const h = c.canvas.height, r = random(front ? 13 : 14)
    c.fillStyle = front ? '#e6e4da' : '#dcae2c'
    c.fillRect(0, 0, 512, h)
    c.strokeStyle = '#1a1712'; c.lineWidth = 6; c.strokeRect(8, 8, 496, h - 16)
    c.fillStyle = '#17140f'; c.textAlign = 'center'; c.textBaseline = 'middle'
    // One line in front; the tail plate stands in two.
    const lines = front ? [text] : text.split(' ')
    c.font = 'bold ' + (front ? 92 : 112) + 'px "Arial Narrow",Arial,sans-serif'
    lines.forEach((line, i) => c.fillText(line, 256, h * (i + .5) / lines.length + 4, 440))
    for (let i = 0; i < 320; i++) {
      c.fillStyle = '#4b3b2440'
      c.fillRect(r() * 512, h - r() * r() * h, 1 + r() * 4, 1 + r() * 3)
    }
    for (const x of [30, 482]) { c.fillStyle = '#6d6a60'; c.beginPath(); c.arc(x, h / 2, 6, 0, 7); c.fill() }
  })
}

const cache = new Map<string, T.Material>()
const share = (key: string, make: () => T.Material) => {
  let m = cache.get(key)
  if (!m) cache.set(key, m = make())
  return m
}
// The model's texture coordinates count down the picture, as glTF does.
const upright = (map: T.CanvasTexture) => { map.flipY = false; return map }

const plain = (color: string, roughness: number, metalness = 0, env = 0) => () => new T.MeshStandardMaterial({
  color, roughness, metalness, ...(env ? { envMap: streetReflection(), envMapIntensity: env } : {}) })
// The street caught in the pane is added whole, while the dirt and tint hide only as much as their alpha says.
const glazing = (map: T.CanvasTexture) => new T.MeshStandardMaterial({ map: upright(map), transparent: true,
  depthWrite: false, roughness: .05, metalness: .25, envMap: streetReflection(), envMapIntensity: 1.3,
  blending: T.CustomBlending, blendSrc: T.OneFactor, blendDst: T.OneMinusSrcAlphaFactor })
const printed = (map: T.CanvasTexture, roughness = .5) => new T.MeshStandardMaterial({ map: upright(map), roughness })

const recipes: Record<string, () => T.Material> = {
  lining: plain('#a9a48c', .85),
  alloy: plain('#a9aaa2', .36, .9, .9),
  chrome: plain('#c0c1ba', .22, 1, 1),
  mirror: plain('#eef1ee', .16, 1, 1.8),
  rubber: plain('#1b1b19', .86),
  black: plain('#0e0e0d', .8),
  tyre: plain('#34322e', .86),
  rim: plain('#bdb28c', .48, .25, .35),
  hub: plain('#6d685a', .5, .6, .5),
  chassis: plain('#191816', .7, .3),
  rust: plain('#4a3426', .82, .35),
  floor: plain('#3b3731', .7),
  vinyl: plain('#2c473c', .42, 0, .25),
  cover: plain('#c9c2a9', .92),
  dash: plain('#2a2a27', .6),
  bulb: plain('#f4efd8', .2, .3, 1),
  bumper: plain('#c4bb95', .55, .1, .25),
  red: plain('#8c130d', .2, .1, .7),
  lens: () => new T.MeshStandardMaterial({ color: '#dfe8e6', roughness: .04, metalness: .6, transparent: true,
    opacity: .22, depthWrite: false, envMap: streetReflection(), envMapIntensity: 1.8 }),
  amber: () => new T.MeshStandardMaterial({ color: '#d8780f', roughness: .08, metalness: .45, transparent: true,
    opacity: .86, envMap: streetReflection(), envMapIntensity: 1.1 }),
  badge: () => new T.MeshStandardMaterial({ roughness: .3, metalness: .7, envMap: streetReflection(), map: upright(canvasMap(256, 48, c => {
    c.fillStyle = '#23231f'; c.fillRect(0, 0, 256, 48)
    c.fillStyle = '#d5d4cb'; c.textAlign = 'center'; c.textBaseline = 'middle'
    c.font = 'bold 36px Arial,sans-serif'
    c.fillText('TOYOTA', 128, 26, 236)
  })) }),
}

export function finishFor(name: string, art: Art, green: boolean, number: string): T.Material {
  if (name === 'paint') return share('paint' + green, () => new T.MeshPhysicalMaterial({
    map: upright(paintPicture(art, green)), roughness: .4, metalness: .08, clearcoat: .55, clearcoatRoughness: .14,
    envMap: streetReflection(), envMapIntensity: .55 }))
  if (name === 'glass') return share('glass', () => glazing(glassPicture(23, false)))
  if (name === 'screen') return share('screen', () => glazing(glassPicture(31, true)))
  if (name === 'sign') return share('sign', () => printed(drawn(art.sign, 1024, 320, 3, .6), .25))
  if (name === 'card-route') return share(name, () => printed(drawn(art.route, 300, 100, 4, .3), .7))
  if (name === 'card-fare') return share(name, () => printed(drawn(art.fare, 128, 144, 6, .3), .7))
  if (name === 'plate-front' || name === 'plate-rear')
    return share(name + number, () => printed(plateMap(number, name === 'plate-front'), .35))
  const recipe = recipes[name]
  if (!recipe) throw Error('No finish for the minibus part ' + name)
  return share(name, recipe)
}

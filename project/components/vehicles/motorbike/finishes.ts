import * as T from 'three'
import { random } from '../../../../engine/objects'
import { canvasMap } from '../../../materials/canvas-map'
import { streetReflection } from '../../../materials/shop-reflection'
import { chip, run, soft, type Brush } from './wear'
import { shieldFinish } from './shield'
import tankUrl from './art/tank-marks.png?url'
import cgUrl from './art/cg-cover.png?url'
import cubUrl from './art/cub-cover.png?url'

// Every surface of the two motorbikes, keyed by the mesh names of build/model.py. Painted once and shared.
// The paint picture's strips match `projected` in model.py: the left flank over the right flank, 1024 px a metre
// along and 667 px a metre up, with the faces seen from above in a strip at the foot.

export type Model = 'cg125' | 'cub'

const picture = async (url: string) => {
  const image = new Image()
  image.src = url
  await image.decode()
  return image
}
export const loadArt = async () => {
  const [tank, cg, cub] = await Promise.all([tankUrl, cgUrl, cubUrl].map(picture))
  return { tank, cg, cub }
}
export type Art = Awaited<ReturnType<typeof loadArt>>

// The pale markings lifted off their black ground.
function lifted(image: HTMLImageElement) {
  const c = document.createElement('canvas')
  c.width = image.width; c.height = image.height
  const g = c.getContext('2d', { willReadFrequently: true })!
  g.drawImage(image, 0, 0)
  const data = g.getImageData(0, 0, c.width, c.height), d = data.data
  for (let i = 0; i < d.length; i += 4) d[i + 3] = T.MathUtils.clamp((Math.max(d[i], d[i + 1], d[i + 2]) - 22) * 3, 0, 255)
  g.putImageData(data, 0, 0)
  return c
}

const Y = (y: number) => (1.2 - y) / 1.2 * 800
// Where the wheels stand, for the splash behind and below them.
const AXLES: Record<Model, number[]> = { cg125: [.615, -.6], cub: [.615, -.57] }

// A marking given by its place on the bike, on both flanks, reading the right way on each.
function marking(c: Brush, image: HTMLCanvasElement, from: number[], [x0, x1, y0, y1]: number[], mirror = false) {
  const [sx, sy, sw, sh] = from
  for (const left of [true, false]) {
    const u = left ? (1 - x1) / 2 * 2048 : (x0 + 1) / 2 * 2048, w = (x1 - x0) / 2 * 2048
    const top = (left ? 0 : 800) + Y(y1), h = Y(y0) - Y(y1)
    c.save()
    c.translate(u + w / 2, top)
    // A swept band follows the nose, so it turns round on the left flank. Lettering does not.
    if (left && mirror) c.scale(-1, 1)
    c.drawImage(image, sx, sy, sw, sh, -w / 2, 0, w, h)
    c.restore()
  }
}

function paintPicture(model: Model, base: string, art: Art) {
  return canvasMap(2048, 2048, c => {
    const r = random(model === 'cg125' ? 83 : 57)
    c.fillStyle = base
    c.fillRect(0, 0, 2048, 2048)
    // Uneven ageing of the enamel.
    for (let i = 0; i < 240; i++) soft(c, r() * 2048, r() * 2048, 20 + r() * 120, 12 + r() * 60, i % 2 ? '#e8dcc8' : '#14100c', .07)
    if (model === 'cg125') {
      marking(c, lifted(art.tank), [0, 108, 800, 182], [-.075, .265, .718, .79], true)
      marking(c, lifted(art.tank), [320, 28, 340, 70], [.035, .195, .796, .828])
      marking(c, lifted(art.cg), [0, 0, 512, 192], [-.325, -.14, .638, .702])
    } else marking(c, lifted(art.cub), [0, 0, 512, 192], [-.47, -.19, .588, .66])
    for (const top of [0, 800]) {
      c.save()
      c.beginPath(); c.rect(0, top, 2048, 800); c.clip()
      c.translate(0, top)
      const u = (x: number) => top ? (x + 1) / 2 * 2048 : (1 - x) / 2 * 2048
      // Sun has taken the colour from whatever faces the sky.
      const sky = c.createLinearGradient(0, Y(1.05), 0, Y(.66))
      sky.addColorStop(0, model === 'cub' ? '#ead9c814' : '#ead9c830'); sky.addColorStop(1, '#ead9c800')
      c.fillStyle = sky
      c.fillRect(0, 0, 2048, Y(.66))
      const low = c.createLinearGradient(0, Y(.66), 0, Y(.18))
      low.addColorStop(0, '#7a6a4a00'); low.addColorStop(1, '#6a5a3ea6')
      c.fillStyle = low
      c.fillRect(0, Y(.66), 2048, 800 - Y(.66))
      for (const a of AXLES[model]) for (let i = 0; i < 700; i++) {
        const far = r() * r() * .3, ang = r() * 6.3
        c.fillStyle = r() < .65 ? '#4d3d2866' : '#b09d7650'
        c.beginPath(); c.arc(u(a + Math.cos(ang) * (.1 + far)), Y(.34 + Math.sin(ang) * (.1 + far)), .5 + r() * 2.2, 0, 7); c.fill()
      }
      for (let i = 0; i < 110; i++) run(c, r() * 2048, Y(.3 + r() * .65), 16 + r() * 60, 1 + r() * 2.5, '#5a4a30', .2)
      // Petrol that has run from the filler, and the gloss worn off where knees and boots go.
      if (model === 'cg125') {
        for (let i = 0; i < 5; i++) run(c, u(.13 + (r() - .5) * .07), Y(.85), 30 + r() * 55, 2 + r() * 3, '#2a1c0c', .35)
      }
      for (let i = 0; i < 300; i++) {
        c.strokeStyle = r() < .6 ? '#d8ccb855' : '#1c130c55'
        c.lineWidth = .7 + r()
        const x = u(-.25 + (r() - .5) * .7), y = Y(.62 + (r() - .5) * .34)
        c.beginPath(); c.moveTo(x, y); c.lineTo(x + (r() - .5) * 40, y + (r() - .5) * 10); c.stroke()
      }
      for (let i = 0; i < 130; i++) chip(c, r, r() * 2048, Y(.2 + r() * r() * .75), .4 + r() * r() * 2.6)
      c.restore()
    }
    // From above: chalked, dusty, scuffed.
    for (let i = 0; i < 90; i++) soft(c, r() * 2048, 1600 + r() * 448, 30 + r() * 140, 20 + r() * 70, '#eadfd0', .1)
    for (let i = 0; i < 2600; i++) {
      c.fillStyle = r() < .65 ? '#6a5a4060' : '#efe6d650'
      c.fillRect(r() * 2048, 1600 + r() * 448, 1 + r() * 2.5, 1 + r() * 2)
    }
    for (let i = 0; i < 40; i++) chip(c, r, r() * 2048, 1600 + r() * 448, .7 + r() * 1.8)
  })
}

// A repeating skin of dirt on a plain colour: film, speckles and, where asked, rust.
function grimy(base: string, seed: number, rust = 0, dust = 1) {
  return canvasMap(256, 256, c => {
    const r = random(seed)
    c.fillStyle = base
    c.fillRect(0, 0, 256, 256)
    for (let i = 0; i < 50 * dust; i++) soft(c, r() * 256, r() * 256, 6 + r() * 40, 4 + r() * 24, r() < .6 ? '#6d5c40' : '#c9bfa8', .16)
    for (let i = 0; i < 700 * dust; i++) {
      c.fillStyle = r() < .6 ? '#3a2e2070' : '#b7a88a55'
      c.fillRect(r() * 256, r() * 256, 1 + r() * 1.6, 1 + r() * 1.6)
    }
    for (let i = 0; i < 90 * rust; i++) {
      const x = r() * 256, y = r() * 256
      soft(c, x, y, 2 + r() * 9, 1.5 + r() * 6, r() < .5 ? '#7a3f16' : '#4e2b12', .55)
    }
  })
}

function seatPicture() {
  return canvasMap(256, 256, c => {
    const r = random(29)
    c.fillStyle = '#191714'
    c.fillRect(0, 0, 256, 256)
    // Ribs across the vinyl, then cracks, then the dust in the seams.
    for (let x = 0; x < 256; x += 19) {
      c.fillStyle = '#050504'; c.fillRect(x, 0, 2, 256)
      c.fillStyle = '#4a453d55'; c.fillRect(x + 2, 0, 2, 256)
    }
    for (let i = 0; i < 60; i++) {
      let x = r() * 256, y = r() * 256
      c.strokeStyle = '#8b806a66'; c.lineWidth = .8
      c.beginPath(); c.moveTo(x, y)
      for (let k = 0; k < 4; k++) c.lineTo(x += (r() - .5) * 16, y += (r() - .5) * 12)
      c.stroke()
    }
    for (let i = 0; i < 30; i++) soft(c, r() * 256, r() * 256, 8 + r() * 30, 5 + r() * 18, '#8a7b60', .14)
  })
}

function dialPicture() {
  return canvasMap(256, 256, c => {
    c.fillStyle = '#10100f'; c.fillRect(0, 0, 256, 256)
    c.translate(128, 128)
    c.strokeStyle = c.fillStyle = '#e4e0d0'
    c.textAlign = 'center'; c.textBaseline = 'middle'
    c.font = 'bold 20px Arial,sans-serif'
    for (let v = 0; v <= 120; v += 10) {
      const a = Math.PI * (.8 + v / 120 * 1.4)
      c.lineWidth = v % 20 ? 2 : 4
      c.beginPath(); c.moveTo(Math.cos(a) * 112, Math.sin(a) * 112); c.lineTo(Math.cos(a) * (v % 20 ? 102 : 94), Math.sin(a) * (v % 20 ? 102 : 94))
      c.stroke()
      if (!(v % 20)) c.fillText(String(v), Math.cos(a) * 74, Math.sin(a) * 74)
    }
    c.fillText('km/h', 0, 38)
    c.fillStyle = '#c9c5b5'; c.fillRect(-32, 58, 64, 20)
    c.fillStyle = '#10100f'; c.fillText('23847', 0, 69)
    c.strokeStyle = '#d4471c'; c.lineWidth = 5
    c.beginPath(); c.moveTo(0, 0); c.lineTo(Math.cos(Math.PI * .8) * 96, Math.sin(Math.PI * .8) * 96); c.stroke()
    c.fillStyle = '#55544e'; c.beginPath(); c.arc(0, 0, 11, 0, 7); c.fill()
  })
}

// The rear plate of a Hong Kong motorcycle, in two lines: letters over figures.
function plateMap(text: string) {
  return canvasMap(256, 186, c => {
    const r = random(text.length * 31 + text.charCodeAt(text.length - 1))
    c.fillStyle = '#d9a92b'; c.fillRect(0, 0, 256, 186)
    c.strokeStyle = '#1a1712'; c.lineWidth = 4; c.strokeRect(5, 5, 246, 176)
    c.fillStyle = '#17140f'; c.textAlign = 'center'; c.textBaseline = 'middle'
    c.font = 'bold 82px "Arial Narrow",Arial,sans-serif'
    text.split(' ').forEach((line, i) => c.fillText(line, 128, 53 + i * 84, 220))
    for (let i = 0; i < 260; i++) {
      c.fillStyle = '#4b3b2450'
      c.fillRect(r() * 256, 186 - r() * r() * 186, 1 + r() * 4, 1 + r() * 3)
    }
    for (let i = 0; i < 8; i++) chip(c, r, r() < .5 ? r() * 256 : 8 + r() * 6, r() * 186, .8 + r() * 1.5)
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
const dirty = (color: string, roughness: number, metalness: number, env: number, seed: number, rust = 0, dust = 1) => () =>
  new T.MeshStandardMaterial({ map: upright(grimy(color, seed, rust, dust)), roughness, metalness,
    envMap: streetReflection(), envMapIntensity: env })
const enamel = (map: T.CanvasTexture) => new T.MeshPhysicalMaterial({ map: upright(map), roughness: .36, metalness: .1,
  clearcoat: .6, clearcoatRoughness: .14, envMap: streetReflection(), envMapIntensity: .7 })
const tinted = (color: string, opacity: number, env: number) => () => new T.MeshStandardMaterial({ color, roughness: .08,
  metalness: .35, transparent: true, opacity, envMap: streetReflection(), envMapIntensity: env })

const recipes: Record<string, () => T.Material> = {
  chrome: dirty('#bdbfb8', .1, 1, 1.7, 3, .25, .45),
  steel: dirty('#a9a99f', .34, .92, 1, 5, .3),
  rim: dirty('#bcbdb4', .26, .95, 1.15, 7, .5),
  exhaust: dirty('#bdb8a8', .25, .95, 1.1, 11, 1.2),
  alloy: dirty('#a7a9a1', .46, .82, .9, 13, .1),
  engine: dirty('#83857d', .52, .7, .7, 17, .15, 1.3),
  fin: dirty('#8e9087', .48, .75, .7, 19, .2, 1.3),
  chain: plain('#40362b', .6, .7, .5),
  black: dirty('#151514', .38, .25, .55, 23, 0, .5),
  frame: dirty('#171716', .42, .35, .5, 31, .25, .7),
  tyre: dirty('#2a2926', .9, 0, .12, 37),
  groove: plain('#0b0b0a', 1),
  rubber: plain('#1b1b19', .84),
  grip: plain('#171615', .74),
  cable: plain('#0f0f0f', .48, 0, .4),
  cord: plain('#5d2118', .78),
  seat: () => new T.MeshStandardMaterial({ map: upright(seatPicture()), roughness: .46, envMap: streetReflection(), envMapIntensity: .35 }),
  helmet: dirty('#d6d0b8', .24, 0, .5, 41, 0, .8),
  mirror: plain('#eef1ee', .08, 1, 1.7),
  bulb: plain('#f4efd8', .2, .3, 1),
  lens: () => new T.MeshStandardMaterial({ color: '#e6ecea', roughness: .03, metalness: .6, transparent: true,
    opacity: .2, depthWrite: false, envMap: streetReflection(), envMapIntensity: 2 }),
  amber: tinted('#d67a10', .9, 1.3),
  red: tinted('#8e120c', .93, 1.1),
  dial: () => new T.MeshStandardMaterial({ map: upright(dialPicture()), roughness: .5 }),
}

export function finishFor(name: string, art: Art, model: Model, color: string, number: string): T.Material {
  if (name === 'paint') return share('paint' + model + color, () => enamel(paintPicture(model, color, art)))
  if (name === 'shield') return share('shield', shieldFinish)
  if (name === 'plate') return share('plate' + number, () => new T.MeshStandardMaterial({ map: upright(plateMap(number)), roughness: .38 }))
  const recipe = recipes[name]
  if (!recipe) throw Error('No finish for the motorbike part ' + name)
  return share(name, recipe)
}

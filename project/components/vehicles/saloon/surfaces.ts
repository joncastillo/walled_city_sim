import * as T from 'three'
import { saloonTyre } from './tyre'
import { random } from '../../../../engine/objects'
import { canvasMap } from '../../../materials/canvas-map'
import { streetReflection } from '../../../materials/shop-reflection'

// Surfaces of the two private cars. The paint is one picture per colour, laid on in three flat views: the flanks
// (rows 0 to 560 of 1024), the flat tops (560 to 864) and the nose and tail (864 to 1024). Metres throughout.
export type Body = { axles: number[], arch: number, tyre: number }

export const paintUV = (x: number, y: number, z: number, nx: number, ny: number): [number, number] => {
  const clamp = T.MathUtils.clamp
  if (ny > .62) return [(x + 2.2) / 4.4, 1 - clamp(560 + (z + .85) / 1.7 * 304, 562, 862) / 1024]
  if (Math.abs(nx) > .75) return [(z + .85) / 1.7, 1 - clamp(864 + (1.1 - y) / .9 * 160, 866, 1022) / 1024]
  return [(x + 2.2) / 4.4, 1 - clamp((1.5 - y) / 1.5 * 560, 2, 558) / 1024]
}

const W = 2048, H = 1024
const col = (x: number) => (x + 2.2) / 4.4 * W
const row = (y: number) => (1.5 - y) / 1.5 * 560

function soft(c: CanvasRenderingContext2D, x: number, y: number, rx: number, ry: number, color: string) {
  c.save()
  c.translate(x, y)
  c.scale(rx, ry)
  const g = c.createRadialGradient(0, 0, 0, 0, 0, 1)
  g.addColorStop(0, color); g.addColorStop(1, color.slice(0, 7) + '00')
  c.fillStyle = g
  c.fillRect(-1, -1, 2, 2)
  c.restore()
}

// Colour and roughness are drawn together, so dirt and chips are dull where they show.
function weathering(color: string, body: Body, seed: number, rough: boolean) {
  return (c: CanvasRenderingContext2D) => {
    const s = c.canvas.width / W, r = random(seed)
    c.scale(s, c.canvas.height / H)
    const tone = (paint: string, gloss: number) => rough ? `rgb(${gloss},${gloss},${gloss})` : paint
    c.fillStyle = tone(color, 70)
    c.fillRect(0, 0, W, H)
    // Sun fade: the roof, bonnet and lid have gone chalky in patches.
    c.save()
    c.beginPath(); c.rect(0, 560, W, 304); c.clip()
    c.fillStyle = rough ? '#80808070' : '#e6e2d61c'
    c.fillRect(0, 560, W, 304)
    for (let i = 0; i < 46; i++) soft(c, r() * W, 560 + r() * 304, 30 + r() * 190, 14 + r() * 80, rough ? '#a0a0a090' : '#eae6da22')
    for (let i = 0; i < 700; i++) {
      c.fillStyle = tone(r() < .5 ? '#5b50402c' : '#d8d2c030', 150)
      const size = 1 + r() * r() * 4
      c.fillRect(r() * W, 560 + r() * 304, size, size * .8)
    }
    c.restore()
    // Flanks: the upper edge of each panel is faded too, and rain has run down from the window line.
    const fade = c.createLinearGradient(0, row(1.02), 0, row(.7))
    fade.addColorStop(0, rough ? '#90909080' : '#e8e4d820'); fade.addColorStop(1, rough ? '#90909000' : '#e8e4d800')
    c.fillStyle = fade
    c.fillRect(0, row(1.05), W, row(.7) - row(1.05))
    for (let i = 0; i < 170; i++) {
      const x = r() * W, y = row(.98 - r() * .12), long = 20 + r() * 130
      const run = c.createLinearGradient(0, y, 0, y + long)
      run.addColorStop(0, rough ? '#b0b0b070' : '#5a4e3c2e'); run.addColorStop(1, rough ? '#b0b0b000' : '#5a4e3c00')
      c.fillStyle = run
      c.fillRect(x, y, 1 + r() * 2.5, long)
    }
    // Road film: thick along the sills, thrown up behind each wheel and on the tail.
    for (const [top, foot, at] of [[.62, .2, 0], [.66, .25, 864]] as const) {
      const y0 = at ? at + (1.1 - top) / .9 * 160 : row(top), y1 = at ? at + (1.1 - foot) / .9 * 160 : row(foot)
      const film = c.createLinearGradient(0, y0, 0, y1)
      film.addColorStop(0, rough ? '#d0d0d000' : '#76684e00'); film.addColorStop(1, rough ? '#d0d0d0d8' : '#76684eb0')
      c.fillStyle = film
      c.fillRect(0, y0, W, (at ? 1024 : 560) - y0)
    }
    for (const x of body.axles) soft(c, col(x - body.arch - .08), row(.42), 90, 120, rough ? '#d8d8d8a0' : '#7a6a4c80')
    for (let i = 0; i < 2600; i++) {
      const behind = i % 3 ? r() * W : col(body.axles[i % 2] - body.arch - r() * r() * .5)
      c.fillStyle = tone(r() < .7 ? '#5a4a3270' : '#94846448', 210)
      c.beginPath()
      c.ellipse(behind, row(.2 + r() * r() * .5), .6 + r() * 2.2, .6 + r() * 1.6, 0, 0, 7)
      c.fill()
    }
    // Chips down to primer and rust: round the arches, along the sills and where doors are slammed.
    const chip = (x: number, y: number, size: number, rusty: boolean) => {
      c.fillStyle = tone(rusty ? '#6e3416e0' : '#8f897cc0', 190)
      c.beginPath(); c.ellipse(x, y, size, size * (.5 + r() * .6), r() * 3, 0, 7); c.fill()
      if (rusty && !rough) soft(c, x, y + size * 3, size * 1.4, size * 5, '#8a4a2055')
    }
    for (const x of body.axles) for (let i = 0; i < 38; i++) {
      const a = r() * Math.PI, far = body.arch + .012 + r() * r() * .05
      chip(col(x + Math.cos(a) * far), row(body.tyre + Math.sin(a) * far), .8 + r() * r() * 4, r() < .6)
    }
    for (let i = 0; i < 80; i++) chip(r() * W, row(.23 + r() * r() * .12), .8 + r() * r() * 3.5, r() < .75)
    for (let i = 0; i < 18; i++) chip(r() * W, row(.45 + r() * .45), .5 + r() * 1.1, r() < .5)
    // Two places where the car has been knocked at the kerb and scraped.
    c.strokeStyle = tone('#d5d0c448', 170); c.lineWidth = 1.1
    for (const [x, y] of [[col(1.82), row(.62)], [col(-1.75), row(.58)]]) for (let i = 0; i < 9; i++) {
      c.beginPath()
      const dy = r() * 26
      c.moveTo(x + r() * 40, y + dy); c.lineTo(x + 60 + r() * 90, y + dy + r() * 8 - 4); c.stroke()
    }
  }
}

const made = new Map<string, T.Material>()
function share<M extends T.Material>(key: string, make: () => M) {
  let m = made.get(key) as M | undefined
  if (!m) made.set(key, m = make())
  return m
}

export function paintFinish(color: string, body: Body, low: boolean) {
  return share('paint' + color + body.axles[0], () => {
    const seed = parseInt(color.slice(1), 16) % 977 + 5, size = low ? 1024 : 2048
    const rough = canvasMap(size / 2, size / 4, weathering(color, body, seed, true))
    rough.colorSpace = T.NoColorSpace
    // The light colours are solid paint, the greys and blues have a little metal flake.
    const flake = color === '#7d8791' || color === '#2f3f58' || color === '#8b9296'
    return new T.MeshPhysicalMaterial({ map: canvasMap(size, size / 2, weathering(color, body, seed, false)),
      roughnessMap: rough, roughness: 1.25, metalness: flake ? .45 : .08, clearcoat: .7, clearcoatRoughness: .09,
      envMap: streetReflection(), envMapIntensity: flake ? .85 : .6 })
  })
}

// Glass that adds the street's reflection at full strength and only dims what lies behind it.
function pane(color: string, metalness: number, opacity: number, strength: number, map?: T.Texture) {
  return new T.MeshStandardMaterial({ color, roughness: .03, metalness, envMap: streetReflection(),
    envMapIntensity: strength, map, transparent: true, opacity, depthWrite: false, blending: T.CustomBlending,
    blendSrc: T.OneFactor, blendDst: T.OneMinusSrcAlphaFactor })
}

// The film on the windscreen, with the two fans the wipers keep clear. u runs across the car, v up the glass.
function dust() {
  return canvasMap(512, 256, c => {
    const r = random(91)
    c.fillStyle = 'rgba(128,114,88,.17)'
    c.fillRect(0, 0, 512, 256)
    for (let i = 0; i < 2200; i++) {
      c.fillStyle = r() < .5 ? 'rgba(170,158,130,.4)' : 'rgba(90,78,56,.3)'
      c.fillRect(r() * 512, r() * 256, 1 + r() * 2, 1 + r() * 2)
    }
    c.globalCompositeOperation = 'destination-out'
    for (const [x, from, to] of [[372, 3.3, 5.9], [196, 3.4, 6.0]]) {
      c.fillStyle = 'rgba(0,0,0,.8)'
      c.beginPath(); c.arc(x, 270, 205, from, to); c.arc(x, 270, 52, to, from, true); c.fill()
      // The ridge of dirt left at the end of each stroke.
      c.globalCompositeOperation = 'source-over'
      c.strokeStyle = 'rgba(110,96,70,.16)'; c.lineWidth = 2
      c.beginPath(); c.arc(x, 270, 207, from, to); c.stroke()
      c.globalCompositeOperation = 'destination-out'
    }
  })
}

// The flutes moulded into a headlamp glass.
function ribs() {
  return canvasMap(256, 8, c => {
    for (let x = 0; x < 256; x += 8) {
      c.fillStyle = '#e4e8e9'; c.fillRect(x, 0, 4, 8)
      c.fillStyle = '#bcc2c4'; c.fillRect(x + 4, 0, 4, 8)
    }
  })
}

function weave(ground: string, seed: number) {
  return canvasMap(128, 128, c => {
    const r = random(seed)
    c.fillStyle = ground
    c.fillRect(0, 0, 128, 128)
    for (let i = 0; i < 128; i += 3) { c.fillStyle = 'rgba(0,0,0,.14)'; c.fillRect(i, 0, 1, 128); c.fillRect(0, i, 128, 1) }
    for (let i = 0; i < 900; i++) { c.fillStyle = r() < .5 ? 'rgba(255,255,255,.07)' : 'rgba(0,0,0,.12)'; c.fillRect(r() * 128, r() * 128, 2, 2) }
  })
}

const std = (color: string, roughness: number, metalness = 0, reflect = 0) => new T.MeshStandardMaterial({
  color, roughness, metalness, ...(reflect ? { envMap: streetReflection(), envMapIntensity: reflect } : {}) })
const lens = (color: string) => new T.MeshPhysicalMaterial({ color, roughness: .18, clearcoat: 1, clearcoatRoughness: .04,
  envMap: streetReflection(), envMapIntensity: .9 })

// Everything but the paint, by the material name build.py gives each part.
const recipes: Record<string, (hatch: boolean) => T.Material> = {
  glass: () => pane('#05090b', 0, .36, 3.2),
  lens: () => pane('#7f888b', .35, .16, 1.3, ribs()),
  dust: () => new T.MeshStandardMaterial({ map: dust(), transparent: true, depthWrite: false, roughness: 1 }),
  mirror: () => std('#aab4b8', .03, 1, 1.2),
  chrome: () => std('#b4b5ad', .24, .95, .95),
  reflector: () => std('#e6e6de', .12, .9, 1.5),
  bulb: () => std('#b9b7a4', .2, .4, .8),
  rim: () => std('#8e8f88', .42, .65, .5),
  gap: () => std('#141412', .9),
  trim: () => std('#191a19', .48, 0, .35),
  bumper: hatch => std(hatch ? '#4a4c4b' : '#262827', .6, 0, .3),
  rubber: () => std('#111110', .82),
  // Old tyres turn grey-brown with road dust.
  tyre: hatch => hatch ? std('#232220', .93) : saloonTyre(),
  under: () => new T.MeshStandardMaterial({ color: '#0f0e0c', roughness: .95, side: T.DoubleSide }),
  rust: () => std('#46352a', .8, .35),
  lamp_red: () => lens('#8a1208'),
  lamp_amber: () => lens('#c4670c'),
  lamp_white: () => lens('#bfc0b6'),
  dash: () => std('#1d1c1a', .62, 0, .15),
  card: () => new T.MeshStandardMaterial({ color: '#443d36', roughness: .75, side: T.DoubleSide }),
  seat: hatch => new T.MeshStandardMaterial({ map: weave(hatch ? '#362f35' : '#383a42', 7), roughness: .95 }),
  carpet: () => std('#1b1917', 1),
  lining: () => std('#b9b3a2', .9),
  wheel: () => std('#131312', .5, 0, .2),
  tissue: () => std('#d9b4ac', .7),
}
export function finishFor(name: string, hatch: boolean) {
  const separate = name === 'bumper' || name === 'seat' || name === 'tyre'
  return share(name + (separate ? hatch : ''), () => (recipes[name] ?? recipes.trim)(hatch))
}

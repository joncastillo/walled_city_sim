// The lorry's finishes, one for each material name in the model. Everything is a painted picture or a flat value:
// no shader noise. Glass and lenses add their reflection over what is behind them, so they stay bright when clear.
import * as T from 'three'
import { random } from '../../../../engine/objects'
import { canvasMap } from '../../../materials/canvas-map'
import { streetReflection } from '../../../materials/shop-reflection'
import boxSide from './art/box-side.webp?url'
import headboard from './art/headboard.webp?url'
import doorLettering from './art/door-lettering.webp?url'

type Ctx = CanvasRenderingContext2D

function picture(url: string, colour = true) {
  const map = new T.TextureLoader().load(url)
  if (colour) map.colorSpace = T.SRGBColorSpace
  map.anisotropy = 8
  return map
}

function blot(c: Ctx, x: number, y: number, rx: number, ry: number, rgb: string, a: number) {
  c.save()
  c.translate(x, y)
  c.scale(rx, ry)
  const g = c.createRadialGradient(0, 0, 0, 0, 0, 1)
  g.addColorStop(0, 'rgba(' + rgb + ',' + a + ')')
  g.addColorStop(1, 'rgba(' + rgb + ',0)')
  c.fillStyle = g
  c.fillRect(-1, -1, 2, 2)
  c.restore()
}

// A mottled coat for the small parts: a base colour with patches and specks of two others.
function mottled(base: string, dust: string, dark: string, seed: number, amount = .6) {
  const map = canvasMap(256, 256, c => {
    const r = random(seed)
    c.fillStyle = base
    c.fillRect(0, 0, 256, 256)
    for (let i = 0; i < 90; i++) blot(c, r() * 256, r() * 256, 8 + r() * 36, 6 + r() * 28, i % 3 ? dust : dark, .22 * amount)
    for (let i = 0; i < 1400 * amount; i++) {
      c.fillStyle = 'rgba(' + (i % 3 ? dust : dark) + ',.22)'
      c.fillRect(r() * 256, r() * 256, 1 + r() * 2, 1 + r() * 2)
    }
  })
  map.wrapS = map.wrapT = T.RepeatWrapping
  return map
}

// The cab's paint and its roughness, drawn on the atlas the model's UVs use: the two sides on the left half, the
// front and back on the right, the roof along the top. Positions are in the model's metres.
function cabPaint() {
  const W = 2048, H = 1024
  const draw = (rough: boolean) => canvasMap(W, H, c => {
    const r = random(57)
    // Side view (x along, y up), front view (z across, y up) and roof (x, z) to canvas pixels.
    const sx = (x: number) => (x - 1) / 2 * W / 2
    const fz = (z: number) => W / 2 + (z + 1) / 2 * W / 2
    const sy = (y: number) => H - (y - .4) / 2 * .75 * H
    const px = W / 4 // pixels a metre across
    c.fillStyle = rough ? '#5c5c5c' : '#96231b'
    c.fillRect(0, 0, W, H)
    // Sun fade: the roof has gone chalky and the upper panels have lost their depth.
    const roof = H * .25
    c.fillStyle = rough ? '#9a9a9a' : '#a94a3c'
    c.fillRect(0, 0, W / 2, roof - 8)
    for (let i = 0; i < 260; i++) blot(c, r() * W / 2, r() * roof * .9, 12 + r() * 60, 8 + r() * 30, rough ? '190,190,190' : i % 4 ? '196,128,108' : '118,34,26', .3)
    const fade = c.createLinearGradient(0, sy(2.3), 0, sy(1.5))
    fade.addColorStop(0, rough ? 'rgba(150,150,150,.8)' : 'rgba(184,96,76,.42)')
    fade.addColorStop(1, rough ? 'rgba(150,150,150,0)' : 'rgba(184,96,76,0)')
    c.fillStyle = fade
    c.fillRect(0, sy(2.4), W, sy(1.5) - sy(2.4))
    for (let i = 0; i < 160; i++) blot(c, r() * W, sy(.7 + r() * 1.5), 14 + r() * 70, 10 + r() * 46, rough ? '140,140,140' : i % 2 ? '70,12,10' : '178,84,62', .13)
    // Road film: thickest at the sill, thinning up the panels.
    const film = c.createLinearGradient(0, sy(.5), 0, sy(1.2))
    film.addColorStop(0, rough ? 'rgba(235,235,235,.85)' : 'rgba(104,88,64,.74)')
    film.addColorStop(.45, rough ? 'rgba(220,220,220,.4)' : 'rgba(108,92,68,.3)')
    film.addColorStop(1, 'rgba(108,92,68,0)')
    c.fillStyle = film
    c.fillRect(0, sy(1.2), W, sy(.3) - sy(1.2))
    for (let i = 0; i < 5200; i++) {
      const x = r() * W, y = .52 + r() * r() * r() * .8
      c.fillStyle = rough ? 'rgba(230,230,230,.6)' : i % 3 ? 'rgba(96,80,56,.5)' : 'rgba(160,142,112,.45)'
      c.beginPath()
      c.arc(x, sy(y), .5 + r() * r() * 3, 0, 7)
      c.fill()
    }
    // Spray thrown forward and back off the front wheel.
    for (let i = 0; i < 1800; i++) {
      const a = .15 + r() * 2.85, d = .47 + r() * r() * .22
      c.fillStyle = rough ? 'rgba(235,235,235,.6)' : 'rgba(92,76,52,.45)'
      c.beginPath()
      c.arc(sx(1.92 + Math.cos(a) * d), sy(.37 + Math.sin(a) * d), .6 + r() * r() * 3.4, 0, 7)
      c.fill()
    }
    // A chip: primer round the edge, rust in the middle, sometimes a brown tear below it.
    const chip = (x: number, y: number, size: number) => {
      const at = y
      c.fillStyle = rough ? '#c8c8c8' : 'rgba(150,112,92,.5)'
      c.beginPath(); c.ellipse(x + r() * 2 - 1, at + r() * 2 - 1, size * (.9 + r() * .5), size * .8, r() * 3, 0, 7); c.fill()
      c.fillStyle = rough ? '#e8e8e8' : r() < .5 ? '#5d2e14' : '#7c451f'
      c.beginPath(); c.ellipse(x + r() - .5, at + r() - .5, size, size * .65, r() * 3, 0, 7); c.fill()
      if (!rough && r() < .22) {
        const long = 8 + r() * 40, g = c.createLinearGradient(0, at, 0, at + long)
        g.addColorStop(0, 'rgba(92,44,16,.5)'); g.addColorStop(1, 'rgba(92,44,16,0)')
        c.fillStyle = g
        c.fillRect(x - size * .4, at, size * .8, long)
      }
    }
    const along = (x0: number, y0: number, x1: number, y1: number, count: number, spread: number, size: number) => {
      for (let i = 0; i < count; i++) {
        const t = r()
        chip(x0 + (x1 - x0) * t + (r() - .5) * spread, y0 + (y1 - y0) * t + (r() - .5) * spread, .6 + r() * r() * size)
      }
    }
    // Sides: round the door, along the sill and the arch, under the drip rail and round the handle.
    along(sx(1.35), sy(.66), sx(1.35), sy(2.1), 34, 8, 3.6)
    along(sx(2.6), sy(.85), sx(2.6), sy(1.6), 22, 7, 3)
    along(sx(1.18), sy(.6), sx(1.5), sy(.6), 40, 14, 7)
    along(sx(2.38), sy(.6), sx(2.86), sy(.6), 40, 14, 6)
    for (let i = 0; i < 70; i++) {
      const a = .3 + r() * 2.55, d = .47 + r() * .025
      chip(sx(1.92 + Math.cos(a) * d), sy(.37 + Math.sin(a) * d), .6 + r() * r() * 5)
    }
    along(sx(1.2), sy(2.14), sx(2.6), sy(2.15), 26, 4, 3)
    along(sx(1.46), sy(1.21), sx(1.66), sy(1.2), 16, 12, 2)
    // Front: the lower edge over the bumper, the panel seams and stone chips on the nose. Back: its foot.
    along(fz(-.95), sy(.7), fz(.95), sy(.7), 70, 10, 5.5)
    along(fz(-.85), sy(1.02), fz(.85), sy(1.02), 24, 4, 3)
    along(fz(-.85), sy(1.37), fz(.85), sy(1.37), 18, 3, 2.4)
    for (let i = 0; i < 120; i++) chip(fz((r() - .5) * 1.8), sy(.72 + r() * r() * .6), .5 + r() * r() * 2)
    if (!rough) {
      // Rain streaks: from the drip rail, the screen's lower corners and the mirror bolts.
      const run = (x: number, y: number, long: number, wide: number, a: number) => {
        const g = c.createLinearGradient(0, y, 0, y + long)
        g.addColorStop(0, 'rgba(58,32,20,' + a + ')'); g.addColorStop(1, 'rgba(58,32,20,0)')
        c.fillStyle = g
        c.fillRect(x, y, wide, long)
      }
      for (let i = 0; i < 46; i++) run(sx(1.2 + r() * 1.4), sy(2.13), (.1 + r() * .6) * px, 2 + r() * 4, .28)
      for (const z of [-.8, -.66, .66, .8]) run(fz(z) + r() * 6, sy(1.42), (.12 + r() * .25) * px, 4 + r() * 6, .36)
      for (let i = 0; i < 24; i++) run(fz((r() - .5) * 1.8), sy(1.36), (.05 + r() * .2) * px, 2 + r() * 3, .22)
      for (const x of [2.68, 2.7]) run(sx(x), sy(1.45), .3 * px, 4, .34)
    }
  })
  const map = draw(false), roughnessMap = draw(true)
  roughnessMap.colorSpace = T.NoColorSpace
  map.anisotropy = roughnessMap.anisotropy = 8
  return { map, roughnessMap }
}

// A pane that only adds light: what is behind shows through by 1 - opacity, and the reflection is laid on top.
function pane(o: T.MeshStandardMaterialParameters) {
  return new T.MeshStandardMaterial({ envMap: streetReflection(), transparent: true, depthWrite: false,
    blending: T.CustomBlending, blendSrc: T.OneFactor, blendDst: T.OneMinusSrcAlphaFactor, metalness: 0, ...o })
}

// The screen: a film of dust everywhere the two wipers do not reach.
function screenGlass() {
  const W = 1024, H = 384, low = 1.43, tall = .65
  // Follow the narrowing screen_map in red-lorry.py, including the wrapped corners.
  const u = (z: number, y: number) => (.5 + z / (2 * (.925 - .075 * (y - 1.36)))) * W
  const v = (y: number) => H - (y - low) / tall * H
  const draw = (alpha: boolean) => canvasMap(W, H, c => {
    const r = random(61)
    c.fillStyle = alpha ? '#989898' : '#15140f'
    c.fillRect(0, 0, W, H)
    for (let i = 0; i < 2600; i++) {
      c.fillStyle = alpha ? 'rgba(200,200,200,.3)' : 'rgba(70,64,50,.4)'
      c.fillRect(r() * W, H - r() * r() * H, 1 + r() * 2, 1 + r() * 2)
    }
    // Rotate both ends of each parked blade about its spindle. The turn
    // angle is estimated. Leave the unswept patch around each pivot dusty.
    for (const pivot of [.62, -.12]) {
      const trace = (t: number, reverse = false) => {
        const dz = -.13 - .45 * t, dy = .06 + .085 * t
        for (let i = 0; i <= 48; i++) {
          const a = 1.94 * (reverse ? 48 - i : i) / 48
          const z = pivot + dz * Math.cos(a) + dy * Math.sin(a)
          const y = 1.41 + dy * Math.cos(a) - dz * Math.sin(a)
          c.lineTo(u(z, y), v(y))
        }
      }
      c.beginPath()
      trace(1)
      trace(0, true)
      c.closePath()
      c.strokeStyle = alpha ? '#bcbcbc' : '#292419'
      c.lineWidth = 4
      c.stroke()
      c.fillStyle = alpha ? '#414141' : '#030403'
      c.fill()
      c.strokeStyle = alpha ? 'rgba(160,160,160,.14)' : 'rgba(48,43,33,.17)'
      for (let i = 0; i < 34; i++) {
        c.beginPath()
        trace(r())
        c.lineWidth = .5 + r() * 1.3
        c.stroke()
      }
    }
    const foot = c.createLinearGradient(0, H, 0, H - 60)
    foot.addColorStop(0, alpha ? 'rgba(190,190,190,.9)' : 'rgba(100,90,68,.9)'); foot.addColorStop(1, 'rgba(100,90,68,0)')
    c.fillStyle = foot
    c.fillRect(0, H - 60, W, 60)
  })
  const map = draw(false), alphaMap = draw(true)
  alphaMap.colorSpace = T.NoColorSpace
  // Dust also softens the reflected street outside the blade tracks.
  return pane({ map, alphaMap, roughnessMap: alphaMap, roughness: .38, envMapIntensity: 2 })
}

// A flat painted piece on its own picture: the plates and the maker's name. It takes the street's reflection like
// the paint round it, or it reads as a black patch at night.
export function sign(w: number, h: number, pixels: number, draw: (c: Ctx, w: number, h: number) => void) {
  const map = canvasMap(pixels, Math.round(pixels * h / w), c => draw(c, c.canvas.width, c.canvas.height))
  const plane = new T.PlaneGeometry(w, h)
  plane.userData.keepUV = true
  return { plane, material: new T.MeshStandardMaterial({ map, roughness: .4, metalness: .12, envMap: streetReflection(),
    envMapIntensity: .5, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 }) }
}

export function lorryMaterials(): Record<string, T.Material> {
  const envMap = streetReflection()
  const std = (o: T.MeshStandardMaterialParameters) => new T.MeshStandardMaterial(o)
  const metal = (o: T.MeshStandardMaterialParameters) => new T.MeshStandardMaterial({ envMap, ...o })
  const lensRibs = canvasMap(64, 64, c => {
    c.fillStyle = '#d8d8d8'; c.fillRect(0, 0, 64, 64)
    c.fillStyle = '#ffffff'
    for (let i = 0; i < 64; i += 8) c.fillRect(i, 0, 3, 64)
  })
  lensRibs.wrapS = lensRibs.wrapT = T.RepeatWrapping
  lensRibs.repeat.set(9, 9)
  const lens = (color: string) => new T.MeshPhysicalMaterial({ color, map: lensRibs, roughness: .12, clearcoat: 1,
    clearcoatRoughness: .08, envMap, envMapIntensity: .9 })
  const chassis = mottled('#22211e', '96,82,60', '6,6,5', 71)
  const boxGrime = mottled('#b3ae9b', '112,98,74', '72,60,42', 72, .35)
  return {
    cabpaint: new T.MeshPhysicalMaterial({ ...cabPaint(), roughness: 1, metalness: .04, clearcoat: .4,
      clearcoatRoughness: .16, envMap, envMapIntensity: .55 }),
    lining: std({ color: '#4a2420', roughness: .7 }),
    under: std({ map: chassis, roughness: .82, metalness: .25 }),
    rubber: std({ color: '#262523', roughness: .86 }),
    tyre: std({ map: mottled('#232220', '104,94,76', '10,10,9', 73), vertexColors: true, roughness: .86 }),
    flap: std({ map: mottled('#24231f', '110,94,68', '10,10,9', 74, 1.6), roughness: .9 }),
    gap: std({ color: '#100d0b', roughness: .9 }),
    screen: screenGlass(),
    glass: pane({ color: '#14140f', roughness: .03, opacity: .28, envMapIntensity: 2.8 }),
    lens: pane({ color: '#000000', roughness: .02, opacity: .08, envMapIntensity: 5 }),
    chrome: metal({ color: '#c2c3bc', roughness: .2, metalness: 1, envMapIntensity: 1.25 }),
    reflector: metal({ color: '#e4e4de', roughness: .12, metalness: 1, envMapIntensity: 1.6 }),
    mirror: metal({ color: '#cfd4d4', roughness: .03, metalness: 1, envMapIntensity: 1.3 }),
    bulb: std({ color: '#f3ead0', roughness: .15 }),
    badge: metal({ color: '#c9cac2', roughness: .22, metalness: 1 }),
    steel: metal({ map: mottled('#777970', '104,88,62', '38,30,22', 75), roughness: .5, metalness: .6, envMapIntensity: .7 }),
    rim: metal({ map: mottled('#a19f92', '100,84,60', '52,38,26', 76, 1.2), roughness: .55, metalness: .35, envMapIntensity: .6 }),
    nut: metal({ color: '#5a4636', roughness: .6, metalness: .6 }),
    rust: std({ map: mottled('#4a3022', '124,76,42', '24,18,14', 77, 1.5), roughness: .85, metalness: .3 }),
    bumper: metal({ map: mottled('#4a4c49', '116,104,80', '24,22,20', 78), roughness: .55, metalness: .3, envMapIntensity: .5 }),
    amber: lens('#c8720f'),
    redlens: lens('#8c130d'),
    seat: std({ map: mottled('#3c342d', '120,104,84', '18,15,12', 79, .7), roughness: .55 }),
    seatseam: std({ color: '#211c18', roughness: .7 }),
    cloth: std({ color: '#cfc8b2', roughness: .95 }),
    dash: std({ color: '#23211e', roughness: .5 }),
    gauge: std({ color: '#8d928c', roughness: .15, metalness: .5 }),
    flask: metal({ color: '#8f3a2a', roughness: .3, metalness: .3, envMapIntensity: .5 }),
    paper: std({ color: '#c6c1ae', roughness: .9 }),
    strap: std({ color: '#76623f', roughness: .95 }),
    boxside: metal({ map: picture(boxSide), roughness: .55, metalness: .12, envMapIntensity: .35 }),
    boxskin: std({ map: boxGrime, roughness: .65, metalness: .15 }),
    rolldoor: metal({ map: mottled('#a7a798', '108,92,66', '60,48,34', 80, .4), roughness: .55, metalness: .3, envMapIntensity: .35 }),
    rail: metal({ map: mottled('#9a9d96', '108,90,64', '94,48,22', 81), roughness: .45, metalness: .35, envMapIntensity: .6 }),
    headboard: metal({ map: picture(headboard), roughness: .45, metalness: .12, envMapIntensity: .5 }),
    // The lettering's picture is its shape: white is paint, black is bare door.
    doorpaint: metal({ color: '#d8d1bb', alphaMap: picture(doorLettering, false), transparent: true, depthWrite: false,
      roughness: .45, metalness: .12, polygonOffset: true, polygonOffsetFactor: -2 }),
  }
}

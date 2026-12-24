import * as T from 'three'
import { lampLevel } from '../../../../../../components/street/lamp-post'
import { poolGain } from '../../../../../../engine-project/lighting/look'
import { canvasMap } from '../../../../../../materials/canvas-map'
import { seeded } from './canvas-lorry-kit'
import { BRUSH, withBrush } from './canvas-lorry-skins'

// Painted pictures for the street lamp. All drawn in code; the wording of the plate, the lamp's number and the
// pasted bills are invented.
type Ctx = CanvasRenderingContext2D
const std = (name: string, map: T.Texture, roughness: number, metalness = 0, more: T.MeshStandardMaterialParameters = {}) => new T.MeshStandardMaterial({ name, map, roughness, metalness, ...more })

function speckle(c: Ctx, w: number, h: number, r: () => number, n: number, tones: string[], size = 4) {
  for (let i = 0; i < n; i++) { c.fillStyle = tones[Math.floor(r() * tones.length)]; c.globalAlpha = .04 + r() * .12; c.fillRect(r() * w, r() * h, 1 + r() * size, 1 + r() * size) }
  c.globalAlpha = 1
}

// The foot of the column, 512 x 1024: once round and from the pavement (bottom of the picture) up 1.5 m.
// Grey paint over older green, rust creeping up from the ground, hand grime, and the remains of pasted bills.
function basePaint() {
  const draw = (c: Ctx) => {
    const r = seeded(101), W = 512, H = 1024, y = (m: number) => H - m / 1.5 * H
    c.fillStyle = '#8b908d'; c.fillRect(0, 0, W, H)
    speckle(c, W, H, r, 5000, ['#3c403e', '#c9cdc8', '#5d625f'])
    // Flaked patches showing the old dark green coat and red lead under it.
    // Mostly low down, where bumpers, trolleys and mops knock it.
    for (let i = 0; i < 34; i++) {
      const x = r() * W, yy = y(r() * r() * r() * 1.3), s = 2 + r() * r() * 11
      c.fillStyle = r() < .65 ? '#46524a' : '#6b4634'
      c.beginPath(); for (let k = 0; k < 11; k++) { const a = k / 11 * 6.283, d = s * (.35 + r() * .9); c.lineTo(x + Math.cos(a) * d, yy + Math.sin(a) * d * 1.5) } c.fill()
      c.strokeStyle = 'rgba(204,208,202,.35)'; c.lineWidth = .8; c.stroke()
    }
    // Rain runs and rust weeping from every chip.
    for (let i = 0; i < 70; i++) {
      const x = r() * W, yy = r() * H, long = 40 + r() * 200, g = c.createLinearGradient(0, yy, 0, yy + long), tone = r() < .5 ? '96,58,30' : '40,44,42'
      g.addColorStop(0, 'rgba(' + tone + ',' + (.1 + r() * .22) + ')'); g.addColorStop(1, 'rgba(' + tone + ',0)')
      c.fillStyle = g; c.fillRect(x, yy, 2 + r() * 7, long)
    }
    // Bills: the paste's pale ghost, torn paper, and one newer bill for a removals lorry (wording invented).
    for (const [x, m, w, h] of [[196, 1.3, 110, 150], [70, 1.36, 90, 100], [440, 1.2, 66, 96]] as const) {
      c.fillStyle = 'rgba(214,208,186,.3)'; c.fillRect(x - 6, y(m) - 6, w + 12, h + 12)
      // What is left of the paper: ragged scraps, each with a torn pale edge.
      for (let k = 0; k < 16; k++) {
        const px = x + r() * w * .8, py = y(m) + r() * h * .85, s = 6 + r() * 16
        c.fillStyle = k % 3 ? '#cfc7ac' : '#b9b196'
        c.beginPath(); for (let n = 0; n < 9; n++) { const a = n / 9 * 6.283, d = s * (.5 + r() * .8); c.lineTo(px + Math.cos(a) * d, py + Math.sin(a) * d) } c.fill()
      }
    }
    c.save(); c.translate(52, y(1.05)); c.rotate(.03)
    c.fillStyle = '#d9cf9c'; c.fillRect(0, 0, 104, 150)
    c.fillStyle = '#a3251d'; c.textAlign = 'center'; c.textBaseline = 'middle'
    c.font = '700 40px ' + BRUSH; c.fillText('\u{8ca8}\u{8eca}', 52, 34); c.fillText('\u{904b}\u{8f38}', 52, 80)
    c.fillStyle = '#1d1b18'; c.font = '700 17px sans-serif'; c.fillText('3-817264', 52, 122)
    c.fillStyle = '#868b88'; for (let k = 0; k < 9; k++) c.fillRect(r() * 90, 120 + r() * 30, 8 + r() * 24, 5 + r() * 14)
    c.restore()
    // Hands and shoulders polish and dirty a band at about a metre.
    const grime = c.createLinearGradient(0, y(1.3), 0, y(.7))
    grime.addColorStop(0, 'rgba(40,36,30,0)'); grime.addColorStop(.5, 'rgba(40,36,30,.2)'); grime.addColorStop(1, 'rgba(40,36,30,0)')
    c.fillStyle = grime; c.fillRect(0, y(1.3), W, y(.7) - y(1.3))
    // The foot: rust through the paint, splashed dirt, and the dark stain dogs and mops leave.
    // Rust comes in scabs that join up toward the ground, each with a darker pitted middle.
    for (let i = 0; i < 420; i++) {
      const m = r() * r() * .46, x = r() * W, s = (3 + r() * 13) * (1.2 - m * 1.6)
      c.fillStyle = 'rgba(' + (r() < .5 ? '104,62,36' : '84,50,30') + ',' + (.35 + r() * .4) + ')'
      c.beginPath(); for (let k = 0; k < 9; k++) { const a = k / 9 * 6.283, d = s * (.5 + r() * .8); c.lineTo(x + Math.cos(a) * d, y(m) + Math.sin(a) * d * 1.2) } c.fill()
      c.fillStyle = 'rgba(40,26,18,.5)'; c.fillRect(x - s * .2, y(m) - s * .2, s * .4, s * .4)
    }
    const foot = c.createLinearGradient(0, y(.16), 0, H)
    foot.addColorStop(0, 'rgba(44,36,28,0)'); foot.addColorStop(1, 'rgba(36,30,24,.85)')
    c.fillStyle = foot; c.fillRect(0, y(.16), W, H - y(.16))
    for (let i = 0; i < 300; i++) { c.fillStyle = 'rgba(150,140,120,.3)'; c.fillRect(r() * W, y(r() * r() * .3), 1 + r() * 3, 1 + r() * 2) }
    // The tube's welded seam, on the road side.
    c.fillStyle = 'rgba(40,44,42,.3)'; c.fillRect(254, 0, 2, H); c.fillStyle = 'rgba(220,224,218,.25)'; c.fillRect(257, 0, 1.5, H)
  }
  const map = canvasMap(512, 1024, draw, true)
  withBrush(map, () => draw((map.image as HTMLCanvasElement).getContext('2d')!))
  return std('lamp-base', map, .66, .25)
}

// The shaft and arm: weathered grey paint over galvanising, one repeat every 0.8 m of length.
function shaftPaint() {
  return std('lamp-shaft', canvasMap(256, 512, c => {
    const r = seeded(111)
    c.fillStyle = '#838885'; c.fillRect(0, 0, 256, 512)
    speckle(c, 256, 512, r, 2600, ['#454947', '#cfd3ce', '#6a6f6c'])
    for (let i = 0; i < 40; i++) {
      const x = r() * 256, y = r() * 512, long = 60 + r() * 260, g = c.createLinearGradient(0, y, 0, y + long), tone = r() < .3 ? '110,66,34' : '44,48,46'
      g.addColorStop(0, 'rgba(' + tone + ',' + (.08 + r() * .16) + ')'); g.addColorStop(1, 'rgba(' + tone + ',0)')
      c.fillStyle = g; c.fillRect(x, y, 2 + r() * 8, long)
      c.fillRect(x, y - 512, 2, long)
    }
    for (let i = 0; i < 22; i++) { c.fillStyle = 'rgba(112,62,30,.6)'; c.beginPath(); c.ellipse(r() * 256, r() * 512, 1 + r() * 3, 1 + r() * 4, 0, 0, 6.3); c.fill() }
  }), .6, .3)
}

// The lantern's cast aluminium canopy: dull grey, chalky on top, streaked by birds, sooty round the vents.
function canopyPaint() {
  return std('lamp-canopy', canvasMap(256, 256, c => {
    const r = seeded(121)
    c.fillStyle = '#9a9e9a'; c.fillRect(0, 0, 256, 256)
    speckle(c, 256, 256, r, 2200, ['#50544f', '#dadcd6', '#74786f'], 5)
    for (let i = 0; i < 9; i++) {
      const x = r() * 256, y = r() * 120, long = 20 + r() * 80, g = c.createLinearGradient(0, y, 0, y + long)
      g.addColorStop(0, 'rgba(236,234,224,.85)'); g.addColorStop(1, 'rgba(236,234,224,0)')
      c.fillStyle = g; c.fillRect(x, y, 3 + r() * 7, long)
      c.fillStyle = 'rgba(240,238,228,.9)'; c.beginPath(); c.ellipse(x + 3, y, 6 + r() * 5, 4 + r() * 3, 0, 0, 6.3); c.fill()
    }
    const soot = c.createLinearGradient(0, 150, 0, 256); soot.addColorStop(0, 'rgba(40,38,34,0)'); soot.addColorStop(1, 'rgba(40,38,34,.4)')
    c.fillStyle = soot; c.fillRect(0, 150, 256, 106)
  }), .7, .35)
}

// The clear plastic bowl, 256 square with see-through alpha: fine prisms across it, yellowed, with dust and dead
// insects gathered along the bottom (the middle of the picture's height).
function bowlPlastic() {
  return std('lamp-bowl', canvasMap(256, 256, c => {
    const r = seeded(131)
    c.clearRect(0, 0, 256, 256)
    c.fillStyle = 'rgba(214,210,186,.34)'; c.fillRect(0, 0, 256, 256)
    for (let x = 0; x < 256; x += 6) { c.fillStyle = 'rgba(250,250,240,.4)'; c.fillRect(x, 0, 1.5, 256); c.fillStyle = 'rgba(90,90,80,.25)'; c.fillRect(x + 3, 0, 1.5, 256) }
    const dirt = c.createLinearGradient(0, 60, 0, 196)
    dirt.addColorStop(0, 'rgba(70,60,44,0)'); dirt.addColorStop(.5, 'rgba(70,60,44,.55)'); dirt.addColorStop(1, 'rgba(70,60,44,0)')
    c.fillStyle = dirt; c.fillRect(0, 60, 256, 136)
    for (let i = 0; i < 150; i++) { c.fillStyle = 'rgba(26,22,16,' + (.3 + r() * .5) + ')'; c.fillRect(r() * 256, 128 + (r() - .5) * r() * 90, 1 + r() * 3, 1 + r() * 2) }
  }), .25, .05, { transparent: true, depthWrite: false, side: T.DoubleSide })
}

// The plates, 512 square. Left: the yellow waiting plate (256 x 384) and below it the lamp's number.
// Right: the bare back of a plate and the lamp tube's glass.
export const lampCells = { plate: [0, 0, 256, 384], number: [0, 384, 160, 128], back: [256, 0, 128, 192], concrete: [256, 192, 256, 256], dark: [384, 0, 128, 192] }
export const lampCell = (name: keyof typeof lampCells) => { const [x, y, w, h] = lampCells[name]; return [(x + 1.5) / 512, 1 - (y + h - 1.5) / 512, (x + w - 1.5) / 512, 1 - (y + 1.5) / 512] }
function plates() {
  return std('lamp-plates', canvasMap(512, 512, c => {
    const r = seeded(141)
    // A yellow plate of the kind that stood with kerb lines: when waiting is not allowed. The hours are invented.
    c.fillStyle = '#d9b322'; c.fillRect(0, 0, 256, 384)
    c.strokeStyle = '#191817'; c.lineWidth = 7; c.strokeRect(10, 10, 236, 364)
    c.fillStyle = '#191817'; c.textAlign = 'center'; c.textBaseline = 'middle'
    c.font = '700 44px sans-serif'; c.fillText('No', 128, 62); c.fillText('waiting', 128, 112)
    c.font = '700 34px sans-serif'; c.fillText('7 am - 7 pm', 128, 170)
    c.fillRect(34, 204, 188, 4)
    c.font = '700 42px "Noto Sans CJK TC", "PingFang HK", "Microsoft JhengHei", sans-serif'
    c.fillText('\u{4e0d}\u{51c6}\u{505c}\u{8eca}', 128, 252); c.fillText('\u{7b49}\u{5019}', 128, 304)
    c.font = '700 22px sans-serif'; c.fillText('\u{4e0a}\u{5348}7\u{6642} - \u{4e0b}\u{5348}7\u{6642}', 128, 348)
    speckle(c, 256, 384, r, 500, ['#5a3a1a', '#f4e9b0', '#2a2620'], 5)
    for (let i = 0; i < 10; i++) { const x = r() * 256, y = r() * 300, g = c.createLinearGradient(0, y, 0, y + 80); g.addColorStop(0, 'rgba(96,60,28,.35)'); g.addColorStop(1, 'rgba(96,60,28,0)'); c.fillStyle = g; c.fillRect(x, y, 2 + r() * 5, 80) }
    for (const [x, y] of [[128, 26], [128, 362]]) { c.fillStyle = '#6a6c68'; c.beginPath(); c.arc(x, y, 6, 0, 6.3); c.fill(); c.fillStyle = 'rgba(96,60,28,.5)'; c.fillRect(x - 2, y, 4, 22) }
    // The lamp's number, black on a white painted panel.
    c.fillStyle = '#d6d3c6'; c.fillRect(0, 384, 160, 128)
    c.fillStyle = '#181716'; c.font = '700 50px sans-serif'; c.fillText('K', 80, 420); c.fillText('4172', 80, 474)
    speckle(c, 160, 512, r, 300, ['#5a4a34', '#2a2620'], 4)
    // Bare aluminium back.
    c.fillStyle = '#8e918c'; c.fillRect(256, 0, 128, 192)
    for (let i = 0; i < 300; i++) { c.fillStyle = r() < .5 ? 'rgba(210,214,208,.2)' : 'rgba(60,62,58,.2)'; c.fillRect(256 + r() * 128, r() * 192, 2 + r() * 12, 1) }
    // Dark fittings: bolts, gaps, gaskets.
    c.fillStyle = '#242422'; c.fillRect(384, 0, 128, 192)
    for (let i = 0; i < 200; i++) { c.fillStyle = 'rgba(120,80,44,' + (.1 + r() * .3) + ')'; c.fillRect(384 + r() * 128, r() * 192, 1 + r() * 4, 1 + r() * 3) }
    // Cement mortar of the collar at the foot: grey, pitted, stained.
    c.fillStyle = '#6f6b61'; c.fillRect(256, 192, 256, 256)
    for (let i = 0; i < 1500; i++) { c.fillStyle = r() < .5 ? 'rgba(40,38,32,.3)' : 'rgba(210,206,190,.25)'; c.fillRect(256 + r() * 256, 192 + r() * 256, 1 + r() * 3, 1 + r() * 3) }
    for (let i = 0; i < 26; i++) { c.fillStyle = 'rgba(40,32,24,.3)'; c.beginPath(); c.ellipse(256 + r() * 256, 192 + r() * 256, 8 + r() * 30, 5 + r() * 16, r() * 3, 0, 6.3); c.fill() }
  }), .6, .1)
}

// Things that light at night follow the shared lamp level (0 by day, 1 at night), as the road's other lamps do.
function follow(material: T.MeshBasicMaterial, day: number) {
  material.onBeforeCompile = shader => {
    shader.uniforms.lamp = lampLevel
    shader.uniforms.poolGain = poolGain
    shader.fragmentShader = 'uniform float lamp; uniform float poolGain;\n' + shader.fragmentShader.replace('#include <map_fragment>',
      '#include <map_fragment>\n diffuseColor.rgb = mix(diffuseColor.rgb * ' + day.toFixed(3) + ', diffuseColor.rgb, lamp);\n' + (material.transparent ? ' diffuseColor.a *= lamp * poolGain;\n' : ''))
  }
  return material
}

// The low-pressure sodium tube: a clear outer glass with the bent arc tube inside. By day it is a dull grey-amber.
function tube() {
  return follow(new T.MeshBasicMaterial({ name: 'lamp-tube', color: '#ffb14a', map: canvasMap(128, 32, c => {
    c.fillStyle = '#f4ecd8'; c.fillRect(0, 0, 128, 32)
    c.fillStyle = '#c9b68a'; c.fillRect(0, 6, 128, 5); c.fillRect(0, 21, 128, 5)
    c.fillStyle = '#6a5a40'; c.fillRect(0, 0, 10, 32); c.fillRect(118, 0, 10, 32)
  }) }), .34)
}

// The pool of orange light the lantern throws on the road at night: a decal, so it costs no light.
function pool() {
  return follow(new T.MeshBasicMaterial({ name: 'lamp-pool', transparent: true, depthWrite: false, blending: T.AdditiveBlending, fog: false, map: canvasMap(128, 128, c => {
    const g = c.createRadialGradient(64, 64, 4, 64, 64, 62)
    g.addColorStop(0, '#ffb45ac8'); g.addColorStop(.45, '#ff973a70'); g.addColorStop(1, '#ff8a3a00')
    c.fillStyle = g; c.fillRect(0, 0, 128, 128)
  }) }), 0)
}

let made: ReturnType<typeof make> | null = null
const make = () => ({ base: basePaint(), shaft: shaftPaint(), canopy: canopyPaint(), bowl: bowlPlastic(), plates: plates(), tube: tube(), pool: pool() })
export const lampSkins = () => made ??= make()

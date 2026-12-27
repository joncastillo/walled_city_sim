import * as T from 'three'
import { lampLevel } from '../../../../../../components/street/lamp-post'
import { poolGain } from '../../../../../../engine-project/lighting/look'
import { canvasMap } from '../../../../../../materials/canvas-map'
import { seeded } from './canvas-lorry-kit'
import billPicture from '../assets/street-lamp/bill.webp?url'

// Painted pictures for the street lamp. All drawn in code but the handbill; the wording of the plate, the lamp's
// number and the bill are invented.
type Ctx = CanvasRenderingContext2D
const std = (name: string, map: T.Texture, roughness: number, metalness = 0, more: T.MeshStandardMaterialParameters = {}) => new T.MeshStandardMaterial({ name, map, roughness, metalness, ...more })

function speckle(c: Ctx, w: number, h: number, r: () => number, n: number, tones: string[], size = 4) {
  for (let i = 0; i < n; i++) { c.fillStyle = tones[Math.floor(r() * tones.length)]; c.globalAlpha = .04 + r() * .12; c.fillRect(r() * w, r() * h, 1 + r() * size, 1 + r() * size) }
  c.globalAlpha = 1
}

// The foot of the column, 512 x 1024: once round and from the pavement (bottom of the picture) up 1.5 m.
// Grey paint over older green, rust creeping up from the ground, hand grime, and the remains of pasted bills.
// It is painted twice with the same shapes: once in colour, and once as relief, where red is height (128 is the
// face of the paint), green is roughness and blue is how metallic the surface is. So a chip is a real step down
// through the coats, a rust scab stands up with a pit in it, and paper lies on top of the paint.
function footPaint(c: Ctx, relief: boolean) {
  const r = seeded(101), W = 512, H = 1024, y = (m: number) => H - m / 1.5 * H
  // One ink for each picture: the colour, or the height, roughness and metal of the same thing.
  const ink = (colour: string, height: number, rough: number, metal: number, alpha = 1) => relief ? 'rgba(' + height + ',' + Math.round(rough * 255) + ',' + Math.round(metal * 255) + ',' + alpha + ')' : colour
  const none = 'rgba(0,0,0,0)'
  c.fillStyle = ink('#8b908d', 128, .58, .22); c.fillRect(0, 0, W, H)
  // Brush marks and grit in the paint.
  if (relief) for (let i = 0; i < 5000; i++) { c.fillStyle = 'rgba(' + (116 + Math.floor(r() * 24)) + ',' + (130 + Math.floor(r() * 50)) + ',76,.5)'; c.fillRect(r() * W, r() * H, 1 + r() * 4, 1 + r() * 4) }
  else speckle(c, W, H, r, 5000, ['#3c403e', '#c9cdc8', '#5d625f'])
  // Flaked patches showing the old dark green coat and red lead under it, the paint's broken edge lifting.
  // Mostly low down, where bumpers, trolleys and mops knock it.
  for (let i = 0; i < 34; i++) {
    const x = r() * W, yy = y(r() * r() * r() * 1.3), s = 2 + r() * r() * 11, green = r() < .65
    c.fillStyle = ink(green ? '#46524a' : '#6b4634', green ? 98 : 80, green ? .7 : .86, green ? .2 : .05)
    c.beginPath(); for (let k = 0; k < 11; k++) { const a = k / 11 * 6.283, d = s * (.35 + r() * .9); c.lineTo(x + Math.cos(a) * d, yy + Math.sin(a) * d * 1.5) } c.closePath(); c.fill()
    c.strokeStyle = ink('rgba(204,208,202,.35)', 168, .5, .3, .9); c.lineWidth = relief ? 1.6 : .8; c.stroke()
  }
  // Rain runs and rust weeping from every chip: stains, with no height of their own.
  for (let i = 0; i < 70; i++) {
    const x = r() * W, yy = r() * H, long = 40 + r() * 200, g = c.createLinearGradient(0, yy, 0, yy + long), rusty = r() < .5, tone = rusty ? '96,58,30' : '40,44,42', strength = .1 + r() * .22
    g.addColorStop(0, relief ? 'rgba(128,' + (rusty ? 225 : 190) + ',40,' + strength * 2 + ')' : 'rgba(' + tone + ',' + strength + ')'); g.addColorStop(1, relief ? 'rgba(128,190,60,0)' : 'rgba(' + tone + ',0)')
    c.fillStyle = g; c.fillRect(x, yy, 2 + r() * 7, long)
  }
  // Bills: the paste's pale ghost and torn paper.
  for (const [x, m, w, h] of [[196, 1.3, 110, 150], [70, 1.36, 90, 100], [440, 1.2, 66, 96]] as const) {
    c.fillStyle = ink('rgba(214,208,186,.3)', 134, .8, .05, .8); c.fillRect(x - 6, y(m) - 6, w + 12, h + 12)
    // What is left of the paper: ragged scraps, each a layer thick.
    for (let k = 0; k < 16; k++) {
      const px = x + r() * w * .8, py = y(m) + r() * h * .85, s = 6 + r() * 16
      c.fillStyle = ink(k % 3 ? '#cfc7ac' : '#b9b196', k % 3 ? 158 : 148, .95, 0)
      c.beginPath(); for (let n = 0; n < 9; n++) { const a = n / 9 * 6.283, d = s * (.5 + r() * .8); c.lineTo(px + Math.cos(a) * d, py + Math.sin(a) * d) } c.fill()
    }
  }
  // Under the newest bill (a separate sheet of paper, see bill() in street-lamp.ts) there is only its paste.
  c.fillStyle = ink('rgba(214,208,186,.45)', 132, .85, .03, .8); c.fillRect(50, y(1.05) - 2, 108, 154)
  // Hands and shoulders polish and dirty a band at about a metre.
  const grime = c.createLinearGradient(0, y(1.3), 0, y(.7))
  grime.addColorStop(0, relief ? 'rgba(128,96,80,0)' : 'rgba(40,36,30,0)'); grime.addColorStop(.5, relief ? 'rgba(128,96,80,.35)' : 'rgba(40,36,30,.2)'); grime.addColorStop(1, relief ? 'rgba(128,96,80,0)' : 'rgba(40,36,30,0)')
  c.fillStyle = grime; c.fillRect(0, y(1.3), W, y(.7) - y(1.3))
  // The foot: rust through the paint, splashed dirt, and the dark stain dogs and mops leave.
  // Rust comes in scabs that join up toward the ground. Each is a cluster of soft blisters swollen proud of the
  // paint, with a stain round it and a few dark pits where the scale has dropped out.
  for (let i = 0; i < 420; i++) {
    const m = r() * r() * .46, x = r() * W, s = (3 + r() * 13) * (1.2 - m * 1.6), dark = r() < .5, strength = .3 + r() * .3, tone = dark ? '70,40,24' : '104,60,34'
    const blob = (bx: number, by: number, size: number, inner: string, outer: string) => {
      const g = c.createRadialGradient(bx, by, size * .15, bx, by, size)
      g.addColorStop(0, inner); g.addColorStop(.45, inner); g.addColorStop(1, outer)
      // Drawn once more a picture's width away, so that scabs carry on across the seam of the wrap.
      for (const shift of [0, bx < W / 2 ? W : -W]) { c.save(); c.translate(shift, 0); c.fillStyle = g; c.fillRect(bx - size, by - size, size * 2, size * 2); c.restore() }
    }
    if (!relief) blob(x, y(m) + s * .5, s * 1.7, 'rgba(120,74,40,.16)', 'rgba(120,74,40,0)')
    for (let k = 0; k < 16; k++) {
      const bx = x + (r() - .5) * s * 1.7, by = y(m) + (r() - .5) * s * 2.1, size = s * (.1 + r() * r() * .42), lift = 160 + Math.floor(r() * 60)
      blob(bx, by, size, relief ? 'rgba(' + lift + ',250,0,' + (strength + .15) + ')' : 'rgba(' + tone + ',' + strength + ')', relief ? 'rgba(128,235,20,0)' : 'rgba(' + tone + ',0)')
    }
    for (let k = 0; k < 3; k++) {
      const bx = x + (r() - .5) * s, by = y(m) + (r() - .5) * s * 1.2, size = .7 + r() * s * .07
      blob(bx, by, size, ink('rgba(40,24,16,.5)', 70, 1, 0, .8), ink('rgba(40,24,16,0)', 128, 1, 0, 0))
    }
  }
  const foot = c.createLinearGradient(0, y(.16), 0, H)
  foot.addColorStop(0, relief ? 'rgba(128,240,0,0)' : 'rgba(44,36,28,0)'); foot.addColorStop(1, relief ? none : 'rgba(36,30,24,.85)')
  c.fillStyle = foot; if (!relief) c.fillRect(0, y(.16), W, H - y(.16))
  // Scale and grit over the rusted foot: fine dark and bright flecks, thicker toward the ground.
  for (let i = 0; i < 2600; i++) {
    const m = r() * r() * .3, bright = r() < .4
    c.fillStyle = relief ? 'rgba(' + (bright ? 190 : 84) + ',250,0,.5)' : bright ? 'rgba(150,92,50,.35)' : 'rgba(36,22,14,.35)'
    c.fillRect(r() * W, y(m), 1 + r() * 2, 1 + r() * 2)
  }
  // Splashed mud dried on in specks.
  for (let i = 0; i < 300; i++) { c.fillStyle = ink('rgba(150,140,120,.3)', 150, 1, 0, .6); c.fillRect(r() * W, y(r() * r() * .3), 1 + r() * 3, 1 + r() * 2) }
  // The tube's welded seam, on the road side: a low ridge under the paint.
  c.fillStyle = ink('rgba(40,44,42,.3)', 150, .58, .3, .7); c.fillRect(254, 0, 2, H); c.fillStyle = ink('rgba(220,224,218,.25)', 168, .58, .3, .8); c.fillRect(relief ? 255.5 : 257, 0, relief ? 2.5 : 1.5, H)
}

function basePaint() {
  const map = canvasMap(512, 1024, c => footPaint(c, false), true)
  const relief = canvasMap(512, 1024, c => footPaint(c, true), true)
  relief.colorSpace = T.NoColorSpace
  heights = relief.image as HTMLCanvasElement
  // Roughness and metal come wholly from the relief picture, and fine height as a bump; the column's foot is
  // also shaped by the same heights (footRelief).
  return std('lamp-base', map, 1, 1, { bumpMap: relief, bumpScale: 3, roughnessMap: relief, metalnessMap: relief })
}

// How far the surface of the foot stands out from (or in from) the face of the paint, in metres, at a place in
// the base picture: u once round, v from the pavement up over 1.5 m. Scabs swell about two millimetres.
let heights: HTMLCanvasElement | null = null, pixels: ImageData | null = null
export function footRelief(u: number, v: number) {
  lampSkins()
  if (!heights) return 0
  pixels ??= heights.getContext('2d', { willReadFrequently: true })!.getImageData(0, 0, heights.width, heights.height)
  const w = pixels.width, h = pixels.height, x = ((u % 1) + 1) % 1 * w - .5, y = (1 - v) * h - .5
  const x0 = Math.floor(x), y0 = Math.floor(y), fx = x - x0, fy = y - y0
  const at = (px: number, py: number) => pixels!.data[(Math.min(Math.max(py, 0), h - 1) * w + ((px % w) + w) % w) * 4]
  const red = (at(x0, y0) * (1 - fx) + at(x0 + 1, y0) * fx) * (1 - fy) + (at(x0, y0 + 1) * (1 - fx) + at(x0 + 1, y0 + 1) * fx) * fy
  return (red - 128) / 128 * .003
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

// The clear plastic bowl, 256 square with see-through alpha: yellowed and scratched, with dust and dead insects
// gathered along the bottom (the middle of the picture's height). Its prisms are modelled, not painted.
function bowlPlastic() {
  return std('lamp-bowl', canvasMap(256, 256, c => {
    const r = seeded(131)
    c.clearRect(0, 0, 256, 256)
    c.fillStyle = 'rgba(214,210,186,.34)'; c.fillRect(0, 0, 256, 256)
    for (let i = 0; i < 260; i++) { c.fillStyle = r() < .5 ? 'rgba(250,250,240,.22)' : 'rgba(90,90,80,.16)'; c.fillRect(r() * 256, r() * 256, 4 + r() * 26, .7) }
    // Rain dries in a tide line along each rim (the top and bottom of the picture).
    for (const y of [0, 236]) { const g = c.createLinearGradient(0, y, 0, y + 20); g.addColorStop(y ? 1 : 0, 'rgba(120,112,92,.5)'); g.addColorStop(y ? 0 : 1, 'rgba(120,112,92,0)'); c.fillStyle = g; c.fillRect(0, y, 256, 20) }
    const dirt = c.createLinearGradient(0, 60, 0, 196)
    dirt.addColorStop(0, 'rgba(70,60,44,0)'); dirt.addColorStop(.5, 'rgba(70,60,44,.55)'); dirt.addColorStop(1, 'rgba(70,60,44,0)')
    c.fillStyle = dirt; c.fillRect(0, 60, 256, 136)
    for (let i = 0; i < 150; i++) { c.fillStyle = 'rgba(26,22,16,' + (.3 + r() * .5) + ')'; c.fillRect(r() * 256, 128 + (r() - .5) * r() * 90, 1 + r() * 3, 1 + r() * 2) }
  }), .25, .05, { transparent: true, depthWrite: false, side: T.DoubleSide })
}

// The plates, 512 square. Left: the yellow waiting plate (256 x 384) and below it the lamp's number.
// Right: the bare back of a plate, dark fittings, cement. Bottom: the white enamel inside the lantern.
export const lampCells = { plate: [0, 0, 256, 384], number: [0, 384, 160, 128], back: [256, 0, 128, 192], concrete: [256, 192, 256, 256], dark: [384, 0, 128, 192], white: [256, 448, 128, 64] }
export const lampCell = (name: keyof typeof lampCells) => { const [x, y, w, h] = lampCells[name]; return [(x + 1.5) / 512, 1 - (y + h - 1.5) / 512, (x + w - 1.5) / 512, 1 - (y + 1.5) / 512] }
function platesPaint(c: Ctx) {
  {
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
    // White stove enamel inside the canopy, yellowed by heat, flyblown.
    c.fillStyle = '#d2cfc0'; c.fillRect(256, 448, 256, 64)
    for (let i = 0; i < 240; i++) { c.fillStyle = r() < .7 ? 'rgba(120,104,70,.18)' : 'rgba(30,26,20,.5)'; c.fillRect(256 + r() * 128, 448 + r() * 64, 1 + r() * 3, 1 + r() * 2) }
  }
}
const plates = () => std('lamp-plates', canvasMap(512, 512, platesPaint), .6, .1)

// Things that light at night follow the shared lamp level (0 by day, 1 at night), as the road's other lamps do.
// grey: by day show the picture's own greys, not the lit colour.
function follow(material: T.MeshBasicMaterial, day: number, grey = false) {
  material.onBeforeCompile = shader => {
    shader.uniforms.lamp = lampLevel
    shader.uniforms.poolGain = poolGain
    shader.fragmentShader = 'uniform float lamp; uniform float poolGain;\n' + shader.fragmentShader.replace('#include <map_fragment>',
      '#include <map_fragment>\n diffuseColor.rgb = mix(' + (grey ? 'vec3(dot(diffuseColor.rgb, vec3(.5, .6, .9))) * vec3(.62, .64, .6)' : 'diffuseColor.rgb * ' + day.toFixed(3)) + ', diffuseColor.rgb, lamp);\n' + (material.transparent ? ' diffuseColor.a *= lamp * poolGain;\n' : ''))
  }
  return material
}

// The low-pressure sodium arc tube: by day clear glass over a grey film of sodium, dimpled along its length and
// dark at the electrodes; at night the whole of it burns orange. u runs round the tube, v along it.
function tube() {
  return follow(new T.MeshBasicMaterial({ name: 'lamp-tube', color: '#ffb14a', map: canvasMap(32, 128, c => {
    const round = c.createLinearGradient(0, 0, 32, 0)
    round.addColorStop(0, '#b9b3a2'); round.addColorStop(.25, '#fbf7ea'); round.addColorStop(.6, '#cfc9b6'); round.addColorStop(1, '#b9b3a2')
    c.fillStyle = round; c.fillRect(0, 0, 32, 128)
    for (let y = 8; y < 128; y += 12) { c.fillStyle = 'rgba(120,112,96,.45)'; c.fillRect(0, y, 32, 2); c.fillStyle = 'rgba(255,255,250,.5)'; c.fillRect(0, y + 2, 32, 1) }
    c.fillStyle = 'rgba(70,60,46,.7)'; c.fillRect(0, 0, 32, 7); c.fillRect(0, 121, 32, 7)
  }) }), .34, true)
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
// The handbill pasted on the column: thin printed paper, 13 cm by 22 cm. A printed sheet is a job for a painted
// picture (docs-project/scene-workflow.md, "Choose the surface"); the file in the repo is the flat guide drawn by
// ../assets/street-lamp/bill-guide.mjs until the owner's PC repaints it. Its wording is invented.
function billPaper() {
  const map = new T.TextureLoader().load(billPicture)
  map.colorSpace = T.SRGBColorSpace
  map.anisotropy = 8
  return std('lamp-bill', map, .92)
}

// The lamp's clear outer glass.
const glass = () => new T.MeshStandardMaterial({ name: 'lamp-glass', color: '#dfe6e2', roughness: .08, metalness: 0, transparent: true, opacity: .22, depthWrite: false })

const make = () => ({ glass: glass(), bill: billPaper(), base: basePaint(), shaft: shaftPaint(), canopy: canopyPaint(), bowl: bowlPlastic(), plates: plates(), tube: tube(), pool: pool() })
export const lampSkins = () => made ??= make()

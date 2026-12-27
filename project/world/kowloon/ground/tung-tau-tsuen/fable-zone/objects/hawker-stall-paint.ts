import * as T from 'three'
import { canvasMap } from '../../../../../../materials/canvas-map'
import { rng } from './lot-1-kit'
import { atlas, blotches, BRUSH, finishes, runs, speckle, type Draw } from './lot-1-paint'

// Painted maps for the hawker's cart. Every one is drawn in code. No photograph of this cart exists: it is the
// common cooked-food barrow of 1980s Kowloon pavements, and its wording, labels and colours are invented.
type C2 = CanvasRenderingContext2D

// Galvanised sheet, 0.6 m square: zinc spangle, white bloom, grease held along the bottom, rust at old scratches.
function tinDraw(c: C2) {
  const s = 512, r = rng(611)
  c.fillStyle = '#b3b8b8'; c.fillRect(0, 0, s, s)
  for (let i = 0; i < 1500; i++) {
    const x = r() * s, y = r() * s, a = 6 + r() * 16, turn = r() * 3
    c.fillStyle = r() < .5 ? 'rgba(236,240,240,' + (.05 + r() * .12) + ')' : 'rgba(70,78,82,' + (.05 + r() * .1) + ')'
    c.beginPath()
    for (let k = 0; k < 5; k++) c.lineTo(x + Math.cos(turn + k * 1.3) * a * (.5 + r() * .5), y + Math.sin(turn + k * 1.3) * a * (.5 + r() * .5))
    c.fill()
  }
  blotches(c, s, s, 30, 613, ['rgba(244,246,244,.2)', 'rgba(86,80,66,.2)', 'rgba(120,96,60,.14)', 'rgba(60,62,60,.14)'], .14)
  runs(c, s, 0, 46, 617, 380, '62,48,28', .3)
  runs(c, s, 0, 10, 619, 300, '124,62,24', .36)
  for (let i = 0; i < 70; i++) {
    c.strokeStyle = r() < .4 ? 'rgba(120,60,24,.4)' : 'rgba(240,244,244,.3)'; c.lineWidth = .6 + r()
    const x = r() * s, y = r() * s, a = r() * 6
    c.beginPath(); c.moveTo(x, y); c.lineTo(x + Math.cos(a) * (8 + r() * 50), y + Math.sin(a) * (8 + r() * 50)); c.stroke()
  }
  speckle(c, s, s, 12000, 623, .12, 1.5)
}

// Old deal, 0.5 m square, grain running up: bare where hands and pots rub, grey elsewhere.
function woodDraw(c: C2) {
  const s = 256, r = rng(631)
  c.fillStyle = '#b89c76'; c.fillRect(0, 0, s, s)
  for (let i = 0; i < 420; i++) {
    c.fillStyle = r() < .55 ? 'rgba(70,48,26,' + (.05 + r() * .16) + ')' : 'rgba(236,216,180,' + (.04 + r() * .1) + ')'
    const x = r() * s
    c.fillRect(x, r() * s, .6 + r() * 1.6, 30 + r() * 200)
  }
  for (let i = 0; i < 5; i++) { const x = r() * s, y = r() * s; c.strokeStyle = 'rgba(60,40,22,.5)'; for (let k = 1; k < 4; k++) { c.beginPath(); c.ellipse(x, y, k * 2, k * 4, 0, 0, 7); c.stroke() } }
  blotches(c, s, s, 18, 633, ['rgba(40,34,28,.24)', 'rgba(110,112,104,.2)'], .2)
  speckle(c, s, s, 5000, 637, .12, 1.4)
}

// Umbrella canvas, one gore wide: a plain weave, sun-bleached toward the rim, mildew and bird lime, rust at the ribs.
function clothDraw(c: C2) {
  const s = 512, r = rng(641)
  c.fillStyle = '#e9e5da'; c.fillRect(0, 0, s, s)
  for (let i = 0; i < s; i += 2) { c.fillStyle = 'rgba(40,36,30,.07)'; c.fillRect(i, 0, 1, s); c.fillRect(0, i, s, 1) }
  const bleach = c.createLinearGradient(0, 0, 0, s)
  bleach.addColorStop(0, 'rgba(255,252,240,.3)'); bleach.addColorStop(.5, 'rgba(255,252,240,0)'); bleach.addColorStop(1, 'rgba(60,50,36,.25)')
  c.fillStyle = bleach; c.fillRect(0, 0, s, s)
  blotches(c, s, s, 34, 643, ['rgba(70,74,56,.2)', 'rgba(250,246,232,.24)', 'rgba(96,76,50,.16)'], .12)
  runs(c, s, 40, 60, 647, 420, '70,60,44', .28)
  // Rust where the cloth is tied to each rib (the gore's two edges).
  for (const x of [0, s - 10]) { const g = c.createLinearGradient(x, 0, x + 10, 0); g.addColorStop(x ? 1 : 0, 'rgba(120,64,28,.5)'); g.addColorStop(x ? 0 : 1, 'rgba(120,64,28,0)'); c.fillStyle = g; c.fillRect(x, 0, 10, s) }
  for (let i = 0; i < 9; i++) { c.fillStyle = 'rgba(244,244,236,.75)'; c.beginPath(); c.ellipse(r() * s, r() * s, 3 + r() * 5, 5 + r() * 10, 0, 0, 7); c.fill() }
  speckle(c, s, s, 9000, 649, .12, 1.6)
}

const paper = (tone: string, seed: number): Draw => (c, w, h) => {
  c.fillStyle = tone; c.fillRect(0, 0, w, h)
  blotches(c, w, h, 10, seed, ['rgba(90,70,40,.14)', 'rgba(255,250,236,.16)'], .22)
  speckle(c, w, h, w * h / 50, seed + 1, .1, 1.6)
}

// The price card: red and black brush on white card, tacked to a board. Fish siu mai, fresh, five for a dollar.
// The wording is invented and is held to characters the project's brush faces carry (fish ball has none).
const card: Draw = (c, w, h) => {
  paper('#ece6d4', 651)(c, w, h)
  c.textAlign = 'center'; c.textBaseline = 'middle'
  c.fillStyle = '#b3261e'; c.font = '700 ' + h * .36 + 'px ' + BRUSH
  ;[...'魚肉燒賣'].forEach((sign, i) => c.fillText(sign, w * (.14 + i * .24), h * .3))
  c.fillStyle = '#1d1b19'; c.font = '700 ' + h * .26 + 'px ' + BRUSH
  ;[...'每元五件'].forEach((sign, i) => c.fillText(sign, w * (.38 + i * .17), h * .74))
  c.fillStyle = '#b3261e'; c.font = '700 ' + h * .2 + 'px ' + BRUSH
  ;[...'新鮮'].forEach((sign, i) => c.fillText(sign, w * .12, h * (.64 + i * .2)))
  runs(c, w, 0, 14, 653, h, '90,70,40', .22)
  for (const [x, y] of [[.04, .08], [.96, .08], [.04, .92], [.96, .92]]) { c.fillStyle = '#6a5a4a'; c.beginPath(); c.arc(x * w, y * h, 3, 0, 7); c.fill() }
}

// The stall's name on a strip of enamelled sheet: Shun Kee (invented), read from the right.
const name: Draw = (c, w, h) => {
  c.fillStyle = '#e4e0d0'; c.fillRect(0, 0, w, h)
  c.strokeStyle = '#a3281f'; c.lineWidth = 5; c.strokeRect(7, 7, w - 14, h - 14)
  c.fillStyle = '#a3281f'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = '700 ' + h * .62 + 'px ' + BRUSH
  ;[...'記順'].forEach((sign, i) => c.fillText(sign, w * (.3 + i * .4), h * .54))
  blotches(c, w, h, 8, 657, ['rgba(110,60,26,.4)', 'rgba(40,36,30,.2)'], .1)
  runs(c, w, 0, 16, 659, h, '100,56,26', .3)
  speckle(c, w, h, 900, 661, .16, 2)
}

// Curry in the pot seen from above: ochre sauce, oil in orange pools, scum at the wall.
const curry: Draw = (c, w, h) => {
  const r = rng(663)
  c.fillStyle = '#b67a22'; c.fillRect(0, 0, w, h)
  blotches(c, w, h, 40, 665, ['rgba(214,128,30,.5)', 'rgba(140,84,20,.4)', 'rgba(236,180,70,.3)', 'rgba(170,60,20,.3)'], .12)
  for (let i = 0; i < 110; i++) {
    const x = r() * w, y = r() * h, a = 2 + r() * 7
    c.fillStyle = 'rgba(232,120,34,.5)'; c.beginPath(); c.ellipse(x, y, a, a * (.6 + r() * .4), r() * 3, 0, 7); c.fill()
    c.fillStyle = 'rgba(255,236,170,.5)'; c.beginPath(); c.arc(x - a * .3, y - a * .3, a * .22, 0, 7); c.fill()
  }
  const rim = c.createRadialGradient(w / 2, h / 2, w * .36, w / 2, h / 2, w * .5)
  rim.addColorStop(0, 'rgba(60,34,10,0)'); rim.addColorStop(1, 'rgba(60,34,10,.7)')
  c.fillStyle = rim; c.fillRect(0, 0, w, h)
}

// The skin of a fried fish ball (pale gold, browned in patches); tinted for siu mai and for sauce on top.
const ball: Draw = (c, w, h) => {
  c.fillStyle = '#e6c57c'; c.fillRect(0, 0, w, h)
  blotches(c, w, h, 46, 667, ['rgba(176,110,40,.5)', 'rgba(244,224,160,.4)', 'rgba(140,80,30,.34)'], .1)
  speckle(c, w, h, 1600, 669, .2, 2.4)
}

// A bottle label: a red or yellow panel with black characters. Brands invented (Wo Kee soy, Fuk Hing chilli).
const label = (ground: string, ink: string, text: string, seed: number): Draw => (c, w, h) => {
  c.fillStyle = ground; c.fillRect(0, 0, w, h)
  c.strokeStyle = ink; c.lineWidth = 3; c.strokeRect(5, 5, w - 10, h - 10)
  c.fillStyle = ink; c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = '700 ' + h * .4 + 'px ' + BRUSH
  ;[...text].forEach((sign, i) => c.fillText(sign, w / 2, h * (.28 + i * .44)))
  blotches(c, w, h, 6, seed, ['rgba(70,40,20,.3)', 'rgba(255,255,255,.14)'], .2)
  runs(c, w, 0, 6, seed + 1, h, '60,30,14', .4)
}

// Kraft paper of the small bags, gone clear where oil has soaked in.
const bag: Draw = (c, w, h) => {
  const r = rng(671)
  paper('#b9945e', 673)(c, w, h)
  for (let i = 0; i < 26; i++) { c.strokeStyle = i % 2 ? 'rgba(255,240,200,.2)' : 'rgba(60,40,20,.2)'; c.lineWidth = 1; const x = r() * w, y = r() * h; c.beginPath(); c.moveTo(x, y); c.lineTo(x + (r() - .5) * 90, y + (r() - .5) * 90); c.stroke() }
  for (let i = 0; i < 7; i++) { const x = r() * w, y = h * (.45 + r() * .5), a = 8 + r() * 26, g = c.createRadialGradient(x, y, 1, x, y, a); g.addColorStop(0, 'rgba(96,62,22,.55)'); g.addColorStop(1, 'rgba(96,62,22,0)'); c.fillStyle = g; c.fillRect(x - a, y - a, a * 2, a * 2) }
}

// White enamel with a blue rim line, chipped to black iron and rusted at the chips.
const enamel: Draw = (c, w, h) => {
  const r = rng(677)
  c.fillStyle = '#ebe9e0'; c.fillRect(0, 0, w, h)
  blotches(c, w, h, 14, 679, ['rgba(150,110,50,.22)', 'rgba(255,255,255,.2)'], .2)
  for (let i = 0; i < 22; i++) {
    const x = r() * w, y = r() * h, a = 2 + r() * 6
    c.fillStyle = 'rgba(120,60,24,.6)'; c.beginPath(); c.ellipse(x, y, a + 2, a * .8 + 2, r() * 3, 0, 7); c.fill()
    c.fillStyle = '#1e1c1a'; c.beginPath(); c.ellipse(x, y, a, a * .7, r() * 3, 0, 7); c.fill()
  }
  speckle(c, w, h, 2400, 681, .12, 1.6)
}

// A sewn patch: plain cloth with a hem and a line of big stitches all round. Tinted by the caller.
const patch: Draw = (c, w, h) => {
  c.fillStyle = '#e4e0d4'; c.fillRect(0, 0, w, h)
  for (let i = 0; i < w; i += 3) { c.fillStyle = 'rgba(40,36,30,.1)'; c.fillRect(i, 0, 1, h); c.fillRect(0, i, w, 1) }
  c.fillStyle = 'rgba(40,34,26,.22)'; c.fillRect(0, 0, w, 14); c.fillRect(0, h - 14, w, 14); c.fillRect(0, 0, 14, h); c.fillRect(w - 14, 0, 14, h)
  c.strokeStyle = '#f4f0e4'; c.lineWidth = 3; c.setLineDash([9, 7]); c.strokeRect(9, 9, w - 18, h - 18); c.setLineDash([])
  blotches(c, w, h, 8, 683, ['rgba(70,64,50,.2)'], .2)
}

// Red, white and blue woven sheet, the stuff of every bag and awning in the colony: used here for one gore.
const tarp: Draw = (c, w, h) => {
  const bands = ['#c9c6ba', '#b5372f', '#c9c6ba', '#2f4f93', '#c9c6ba', '#c9c6ba', '#b5372f', '#c9c6ba']
  bands.forEach((tone, i) => { c.fillStyle = tone; c.fillRect(i * w / 8, 0, w / 8 + 1, h) })
  for (let i = 0; i < w; i += 4) { c.fillStyle = 'rgba(255,255,255,.12)'; c.fillRect(i, 0, 1, h); c.fillStyle = 'rgba(20,20,30,.1)'; c.fillRect(0, i, w, 1) }
  blotches(c, w, h, 12, 687, ['rgba(60,56,44,.22)', 'rgba(250,246,230,.2)'], .2)
}

// Soft puffs for steam: white, see-through at their edges, drawn so the picture repeats upward without a seam.
function steamDraw(c: C2) {
  const r = rng(691)
  c.clearRect(0, 0, 128, 256)
  for (let i = 0; i < 30; i++) {
    const y = r() * 256, x = 64 + (r() - .5) * 56, a = 12 + r() * 20, light = .07 + r() * .13
    for (const wrap of [-256, 0, 256]) {
      const g = c.createRadialGradient(x, y + wrap, 1, x, y + wrap, a)
      g.addColorStop(0, 'rgba(255,255,255,' + light + ')'); g.addColorStop(1, 'rgba(255,255,255,0)')
      c.fillStyle = g; c.fillRect(x - a, y + wrap - a, a * 2, a * 2)
    }
  }
}
// One steam material for every pot on this stretch (the hawker's curry, the noodle shop's congee). The picture
// climbs the sheet and sways, thickest just over the pot and gone by the top. A sheet seen edge on would show as a
// bright line, so each sheet also fades out as it turns its edge to the eye.
let vapour: T.MeshBasicMaterial | undefined
export function steam() {
  if (vapour) return vapour
  const map = canvasMap(128, 256, steamDraw), clock = { value: 0 }
  map.wrapT = T.RepeatWrapping
  vapour = new T.MeshBasicMaterial({ name: 'hawker-steam', map, transparent: true, depthWrite: false, opacity: .8, side: T.DoubleSide })
  vapour.onBeforeCompile = shader => {
    shader.uniforms.steamTime = clock
    shader.vertexShader = 'varying float vFace;\n' + shader.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvFace = abs(normalize(normalMatrix * normal).z);')
    shader.fragmentShader = 'varying float vFace;\nuniform float steamTime;\n' + shader.fragmentShader.replace('#include <map_fragment>', `
      float rise = vMapUv.y;
      vec2 drift = vec2(vMapUv.x + sin(rise * 5. + steamTime * .8) * .05 * rise, rise * .7 - steamTime * .11);
      vec2 slow = vec2(vMapUv.x * .8 + .1 - sin(rise * 3. - steamTime * .5) * .04 * rise, rise * .5 - steamTime * .07 + .37);
      float cloud = texture2D(map, drift).a + texture2D(map, slow).a;
      diffuseColor.a *= cloud * smoothstep(0., .1, rise) * (1. - smoothstep(.35, 1., rise)) * smoothstep(0., .3, vMapUv.x) * smoothstep(1., .7, vMapUv.x) * .62;
      diffuseColor.a *= smoothstep(.15, .7, vFace);`)
  }
  vapour.onBeforeRender = () => { clock.value = performance.now() / 1000 % 3600 }
  return vapour
}

function make() {
  const f = finishes()
  const sheet = atlas(1024, {
    card: [0, 0, 512, 320, card], name: [512, 0, 384, 160, name], curry: [0, 320, 256, 256, curry], ball: [256, 320, 128, 128, ball],
    soy: [384, 320, 96, 128, label('#c22f25', '#f1e6c0', '和記', 701)], chilli: [480, 320, 96, 128, label('#e4b93a', '#7a1712', '福興', 705)],
    sweet: [576, 320, 96, 128, label('#e9e4d2', '#1d4a2c', '美味', 709)], bag: [0, 576, 256, 256, bag], enamel: [256, 576, 256, 256, enamel],
    patch: [512, 576, 192, 192, patch], tarp: [704, 576, 256, 256, tarp], card2: [512, 160, 384, 160, paper('#d9c9a2', 711)],
  }, true)
  return {
    rect: sheet.rect,
    iron: f.iron, plain: f.plain, glass: f.glass,
    tin: new T.MeshStandardMaterial({ name: 'hawker-tin', map: canvasMap(512, 512, tinDraw), roughness: .46, metalness: .3, vertexColors: true }),
    wood: new T.MeshStandardMaterial({ name: 'hawker-wood', map: canvasMap(256, 256, woodDraw), roughness: .86, vertexColors: true }),
    sheet: new T.MeshStandardMaterial({ name: 'hawker-pictures', map: sheet.map, roughness: .78, vertexColors: true, side: T.DoubleSide }),
    cloth: new T.MeshStandardMaterial({ name: 'hawker-canvas', map: canvasMap(512, 512, clothDraw), roughness: .95, vertexColors: true, side: T.DoubleSide }),
    steam: steam(),
  }
}
export type Skins = ReturnType<typeof make>
let made: Skins | undefined
export const skins = () => made ??= make()

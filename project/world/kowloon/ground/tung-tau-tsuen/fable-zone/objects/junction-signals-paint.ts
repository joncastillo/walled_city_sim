import * as T from 'three'
import { canvasMap } from '../../../../../../materials/canvas-map'
import type { Rect } from './lot-5-kit'
import { chips, mottle, runs, specks, type Ctx } from './lot-5-paint'

// The one painted map of the junction signals, and a second map that says which parts of it give light.
// Colours and wear are painted from general knowledge of Hong Kong's British-pattern signals of the 1980s; the
// brief's photograph (scene database P03) is not on this machine.
export const SIG = {
  black: [0, 0, 256, 256] as Rect,
  grey: [256, 0, 256, 256] as Rect,
  board: [512, 0, 384, 640] as Rect,
  zinc: [0, 256, 256, 256] as Rect,
  red: [256, 256, 128, 128] as Rect,
  amber: [384, 256, 128, 128] as Rect,
  green: [256, 384, 128, 128] as Rect,
  redMan: [384, 384, 128, 128] as Rect,
  greenMan: [0, 512, 128, 128] as Rect,
  button: [128, 512, 128, 192] as Rect,
  wait: [256, 512, 128, 64] as Rect,
  plate: [256, 576, 128, 64] as Rect,
  yellow: [0, 704, 256, 256] as Rect,
  rust: [256, 704, 256, 256] as Rect,
  concrete: [512, 704, 256, 256] as Rect,
  bill: [384, 512, 128, 192] as Rect,
  caseGrey: [768, 704, 256, 256] as Rect,
  dark: [896, 0, 128, 128] as Rect,
  glowRed: [896, 128, 128, 256] as Rect,
}

// A signal lens: moulded glass with rings of small prisms. Lit, it burns from a pale core; dark, it shows the sky.
function lens(c: Ctx, rect: Rect, lit: string | null, dark: string) {
  const [x, y, w] = rect, mid = w / 2
  c.fillStyle = '#0c0c0b'; c.fillRect(x, y, w, w)
  c.save(); c.beginPath(); c.arc(x + mid, y + mid, mid - 3, 0, 7); c.clip()
  const body = c.createRadialGradient(x + mid, y + mid, 2, x + mid, y + mid, mid)
  if (lit) { body.addColorStop(0, '#fff1d8'); body.addColorStop(.18, lit); body.addColorStop(.8, lit); body.addColorStop(1, 'rgba(60,0,0,1)') }
  else { body.addColorStop(0, dark); body.addColorStop(1, '#0d0d0c') }
  c.fillStyle = body; c.fillRect(x, y, w, w)
  // Prisms: staggered rows of small lozenges catching light on one edge.
  for (let j = 0; j < w; j += 7) for (let i = (j / 7) % 2 * 3.5; i < w; i += 7) {
    c.fillStyle = lit ? 'rgba(255,220,180,.16)' : 'rgba(255,255,255,.05)'; c.fillRect(x + i, y + j, 3, 1.5)
    c.fillStyle = 'rgba(0,0,0,.22)'; c.fillRect(x + i, y + j + 3.5, 5, 1.5)
  }
  if (!lit) {
    // The sky in the upper curve of a dark lens.
    const sky = c.createLinearGradient(0, y, 0, y + w * .6)
    sky.addColorStop(0, 'rgba(200,214,222,.34)'); sky.addColorStop(1, 'rgba(200,214,222,0)')
    c.fillStyle = sky; c.beginPath(); c.ellipse(x + mid, y + w * .2, mid * .8, w * .2, 0, 0, 7); c.fill()
  }
  c.restore()
  c.strokeStyle = '#050505'; c.lineWidth = 5; c.beginPath(); c.arc(x + mid, y + mid, mid - 3, 0, 7); c.stroke()
}

// The standing and the walking man, as cut in the mask in front of the lamp.
function man(c: Ctx, rect: Rect, walking: boolean, colour: string) {
  const [x, y] = rect
  c.fillStyle = '#0a0a09'; c.fillRect(x, y, 128, 128)
  c.save(); c.translate(x + 64, y + 64)
  c.fillStyle = colour; c.strokeStyle = colour; c.lineCap = 'round'
  c.beginPath(); c.arc(walking ? 3 : 0, -41, 10, 0, 7); c.fill()
  if (!walking) {
    c.fillRect(-13, -28, 26, 38)
    c.fillRect(-21, -27, 6, 34); c.fillRect(15, -27, 6, 34)
    c.fillRect(-12, 10, 10, 42); c.fillRect(2, 10, 10, 42)
  } else {
    c.lineWidth = 19; c.beginPath(); c.moveTo(2, -22); c.lineTo(-1, 8); c.stroke()
    c.lineWidth = 13
    c.beginPath(); c.moveTo(-1, 8); c.lineTo(15, 28); c.lineTo(17, 50); c.moveTo(-1, 8); c.lineTo(-12, 28); c.lineTo(-26, 46); c.stroke()
    c.lineWidth = 9
    c.beginPath(); c.moveTo(4, -22); c.lineTo(20, -8); c.lineTo(27, 4); c.moveTo(0, -22); c.lineTo(-15, -6); c.lineTo(-21, 6); c.stroke()
  }
  c.restore()
  // The lamp's own grain through the mask, and dust on the glass.
  for (let j = 0; j < 128; j += 4) { c.fillStyle = 'rgba(0,0,0,.2)'; c.fillRect(x, y + j, 128, 1.2) }
  specks(c, rect, x + y, 50, ['rgba(160,160,150,.14)'], .5, 2)
}

function paintColour(c: Ctx) {
  const fill = (rect: Rect, colour: string) => { c.fillStyle = colour; c.fillRect(...rect) }
  c.fillStyle = '#2a2a28'; c.fillRect(0, 0, 1024, 1024)
  // Black stove enamel on the heads: dust on every upward face, chips to bare alloy, rain marks.
  fill(SIG.black, '#1a1a19')
  mottle(c, SIG.black, 1, 10, 12, 5)
  runs(c, SIG.black, 2, 34, 'rgba(150,146,130,.3)', 170, 4)
  chips(c, SIG.black, 3, 9, '#5d5f5b', 'rgba(50,50,48,.8)', 3)
  specks(c, SIG.black, 4, 300, ['rgba(170,166,150,.16)'], .4, 1.6)
  // Grey gloss on the pole: brush drag, chips to zinc and rust, grime, the ghost of torn-off bills.
  fill(SIG.grey, '#8c908d')
  mottle(c, SIG.grey, 5, 12, 16, 4, -.05, 3)
  runs(c, SIG.grey, 6, 40, 'rgba(40,38,32,.4)', 200, 4)
  chips(c, SIG.grey, 7, 34, '#6a4a34', 'rgba(190,194,190,.7)', 7)
  specks(c, SIG.grey, 8, 200, ['rgba(40,38,34,.35)', 'rgba(220,222,216,.3)'], .4, 2)
  for (const [bx, by] of [[40, 60], [150, 130], [90, 190]]) { c.fillStyle = 'rgba(214,208,190,.3)'; c.fillRect(256 + bx, by, 46, 34); c.fillStyle = 'rgba(214,208,190,.5)'; c.fillRect(256 + bx, by, 46, 5) }
  // The backing board, whole: yellow as the brief gives it, a black edge, faded, rust weeping from its four bolts.
  {
    const [x, y, w, h] = SIG.board
    fill(SIG.board, '#111110')
    c.fillStyle = '#e2b526'; c.fillRect(x + 12, y + 12, w - 24, h - 24)
    mottle(c, SIG.board, 9, 12, 26, 4, .25)
    const fade = c.createLinearGradient(0, y, 0, y + h)
    fade.addColorStop(0, 'rgba(255,244,200,.22)'); fade.addColorStop(.5, 'rgba(0,0,0,0)'); fade.addColorStop(1, 'rgba(60,44,20,.25)')
    c.fillStyle = fade; c.fillRect(x, y, w, h)
    runs(c, SIG.board, 10, 70, 'rgba(60,50,30,.4)', 320, 5)
    for (const [bx, by] of [[40, 60], [w - 40, 60], [40, h - 80], [w - 40, h - 80]]) {
      runs(c, [x + bx - 10, y + by, 20, 180], 11 + bx + by, 6, 'rgba(120,60,22,.8)', 170, 5)
      c.fillStyle = '#3a2c20'; c.beginPath(); c.arc(x + bx, y + by, 7, 0, 7); c.fill()
      c.fillStyle = 'rgba(190,190,180,.5)'; c.beginPath(); c.arc(x + bx - 2, y + by - 2, 2.5, 0, 7); c.fill()
    }
    chips(c, SIG.board, 12, 60, '#6a5a3a', 'rgba(240,220,140,.5)', 8)
    chips(c, [x, y, 18, h], 13, 40, '#7a4a2a', 'rgba(0,0,0,0)', 9)
    chips(c, [x + w - 18, y, 18, h], 14, 40, '#7a4a2a', 'rgba(0,0,0,0)', 9)
  }
  // Galvanised steel for the back of the board, brackets and bands.
  fill(SIG.zinc, '#8f9391')
  mottle(c, SIG.zinc, 15, 16, 26, 9, -.06)
  specks(c, SIG.zinc, 16, 200, ['rgba(226,228,224,.3)', 'rgba(60,62,60,.3)'], 1, 5)
  runs(c, SIG.zinc, 17, 20, 'rgba(120,70,36,.6)', 150, 3)
  lens(c, SIG.red, '#e3261a', '#3a100c')
  lens(c, SIG.amber, null, '#4a3008')
  lens(c, SIG.green, null, '#0c3a2a')
  man(c, SIG.redMan, false, '#3d1410')
  man(c, SIG.greenMan, true, '#4df09a')
  // The push button unit's face: black plate, instructions in white, a steel button in a ring.
  {
    const [x, y] = SIG.button
    fill(SIG.button, '#161615')
    c.fillStyle = '#e4e2d6'; c.textAlign = 'center'; c.textBaseline = 'middle'
    c.font = '700 15px Arial, sans-serif'; c.fillText('PEDESTRIANS', x + 64, y + 22)
    c.font = '700 11px Arial, sans-serif'; c.fillText('push button and', x + 64, y + 42); c.fillText('wait for signal', x + 64, y + 56); c.fillText('opposite', x + 64, y + 70)
    c.strokeStyle = '#e4e2d6'; c.lineWidth = 3; c.beginPath(); c.arc(x + 64, y + 128, 34, 0, 7); c.stroke()
    mottle(c, SIG.button, 18, 8, 10, 3)
    chips(c, SIG.button, 19, 12, '#8b8d88', 'rgba(60,60,58,.8)', 4)
  }
  // The WAIT window, lit: white letters on black.
  {
    const [x, y] = SIG.wait
    fill(SIG.wait, '#0e0e0d')
    c.fillStyle = '#f4f0d8'; c.font = '900 36px Arial, sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('WAIT', x + 64, y + 34)
  }
  // The pole's number plate: invented number, white on black.
  {
    const [x, y] = SIG.plate
    fill(SIG.plate, '#141413')
    c.strokeStyle = '#d8d6ca'; c.lineWidth = 2; c.strokeRect(x + 5, y + 5, 118, 54)
    c.fillStyle = '#e4e2d6'; c.font = '700 26px Arial, sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('K 2417', x + 64, y + 33)
    chips(c, SIG.plate, 20, 8, '#8b8d88', 'rgba(60,60,58,.8)', 4)
  }
  // Yellow for the button unit's case; rust for bolts and the foot; concrete for the footing.
  fill(SIG.yellow, '#d2a321')
  mottle(c, SIG.yellow, 21, 12, 22, 4, .25)
  chips(c, SIG.yellow, 22, 44, '#5a4a36', 'rgba(250,236,170,.5)', 7)
  runs(c, SIG.yellow, 23, 26, 'rgba(50,40,24,.45)', 150, 4)
  fill(SIG.rust, '#6a3a22')
  mottle(c, SIG.rust, 24, 36, 34, 6, .5)
  specks(c, SIG.rust, 25, 700, ['rgba(160,84,34,.6)', 'rgba(50,26,16,.6)', 'rgba(30,18,12,.5)'], .6, 3.2)
  fill(SIG.concrete, '#8b887f')
  mottle(c, SIG.concrete, 26, 30, 28, 5, .1)
  specks(c, SIG.concrete, 27, 500, ['rgba(40,38,34,.4)', 'rgba(200,196,186,.3)'], .5, 3)
  // The cabinet's grey: the same gloss as the pole but sprayed, with no bills: chalked, rain-run, rust at chips.
  fill(SIG.caseGrey, '#8a8f8d')
  mottle(c, SIG.caseGrey, 32, 14, 30, 4, -.04, 3)
  runs(c, SIG.caseGrey, 33, 26, 'rgba(40,38,32,.3)', 220, 3)
  runs(c, SIG.caseGrey, 34, 10, 'rgba(226,228,222,.22)', 180, 5)
  chips(c, SIG.caseGrey, 35, 16, '#6a4a34', 'rgba(190,194,190,.7)', 6)
  specks(c, SIG.caseGrey, 36, 260, ['rgba(40,38,34,.3)', 'rgba(220,222,216,.25)'], .4, 2)
  // The dark behind the cabinet's louvre and in its door gap: near black, dust lying in it.
  fill(SIG.dark, '#0d0d0c')
  specks(c, SIG.dark, 29, 120, ['rgba(120,116,104,.25)'], .5, 2)
  // The lining of the burning lamp's hood: the same black enamel, reddened toward the lens (the swatch's foot).
  fill(SIG.glowRed, '#1a1a19')
  mottle(c, SIG.glowRed, 30, 10, 12, 5)
  hoodGlow(c, .55)
  specks(c, SIG.glowRed, 31, 120, ['rgba(170,166,150,.16)'], .4, 1.6)
  // What is left of a pasted bill: torn paper, a strip of tape, nothing legible.
  {
    const [x, y] = SIG.bill
    fill(SIG.bill, '#8c908d')
    c.fillStyle = '#d9d2bc'; c.beginPath(); c.moveTo(x + 10, y + 14); c.lineTo(x + 112, y + 8); c.lineTo(x + 118, y + 96); c.lineTo(x + 84, y + 118); c.lineTo(x + 60, y + 104); c.lineTo(x + 30, y + 150); c.lineTo(x + 8, y + 120); c.fill()
    for (let i = 0; i < 6; i++) { c.fillStyle = 'rgba(40,36,30,.5)'; c.fillRect(x + 20, y + 28 + i * 13, 70 + (i * 17) % 24, 4) }
    c.fillStyle = 'rgba(160,40,30,.7)'; c.fillRect(x + 20, y + 14, 60, 9)
    mottle(c, SIG.bill, 28, 12, 22, 3, .25)
  }
}

// Red light thrown back by a hood's lining: strongest by the lens at the foot of the swatch, gone at the lip.
function hoodGlow(c: Ctx, strength: number) {
  const [x, y, w, h] = SIG.glowRed, fall = c.createLinearGradient(0, y + h, 0, y)
  fall.addColorStop(0, `rgba(226,44,26,${strength})`); fall.addColorStop(.35, `rgba(200,30,18,${strength * .4})`); fall.addColorStop(1, 'rgba(160,20,10,0)')
  c.fillStyle = fall; c.fillRect(x, y, w, h)
}

// The same layout in black, with only the burning red lens, the green man and the WAIT window left bright.
function paintLight(c: Ctx) {
  c.fillStyle = '#000000'; c.fillRect(0, 0, 1024, 1024)
  lens(c, SIG.red, '#e3261a', '#000000')
  hoodGlow(c, .5)
  man(c, SIG.greenMan, true, '#4df09a')
  c.fillStyle = '#f4f0d8'; c.font = '900 36px Arial, sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('WAIT', SIG.wait[0] + 64, SIG.wait[1] + 34)
}

let made: T.MeshStandardMaterial | undefined
export function signalFinish() {
  if (made) return made
  const map = canvasMap(1024, 1024, paintColour), glow = canvasMap(1024, 1024, paintLight)
  for (const m of [map, glow]) { m.wrapS = m.wrapT = T.ClampToEdgeWrapping; m.anisotropy = 8 }
  // Both faces are drawn so the hoods, which are single sheets, show their insides.
  made = new T.MeshStandardMaterial({ map, bumpMap: map, bumpScale: .5, emissiveMap: glow, emissive: '#ffffff', emissiveIntensity: 1.3, roughness: .5, metalness: .15, vertexColors: true, side: T.DoubleSide })
  made.name = 'signals'
  return made
}
